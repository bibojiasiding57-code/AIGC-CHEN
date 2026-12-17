// A cancelled Range request is rarely reusable in the HTTP cache. Retain one
// prefix of the fingerprinted roll (under 180 kB), never an unversioned URL.
let posterDB;
async function posterPrefix(url, data) {
  if (!globalThis.indexedDB || !url.includes("/poster-roll-")) return;
  if (!posterDB) posterDB = new Promise((resolve, reject) => {
    const req = indexedDB.open("aigc-artwork", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("previews");
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => { db.close(); posterDB = undefined; };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("Preview storage unavailable"));
  });
  const db = await posterDB;
  return new Promise((resolve, reject) => {
    const tx = db.transaction("previews", data ? "readwrite" : "readonly");
    const store = tx.objectStore("previews");
    const req = store.get("current");
    req.onsuccess = () => {
      const saved = req.result?.url === url ? req.result.data : null;
      if (!data) return resolve(saved);
      if (!(saved?.length >= data.length)) store.put({ url, data }, "current");
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

// Every entry is an independent AVIF. Publish each one as its last byte arrives.
// The fingerprint in the original URL prevents an old preview being paired with a new cover.
export function createPosterStream(url, entries, covers, fallback, storage = posterPrefix) {
  const bytes = new Uint8Array(entries.at(-1).end);
  let cursor = 0;
  let received = 0;
  let failures = 0;
  let finished = false;
  let tryRepo = false;
  let repoUses = 0;
  let restored = false;
  let checkpoint = 0;
  const previews = new Map();
  const subscribers = new Map();

  function keepProgress() {
    if (received <= checkpoint || !received) return;
    checkpoint = received;
    storage(url, bytes.slice(0, received)).catch(() => {});
  }

  function publish(key, src) {
    previews.set(key, src);
    for (const show of subscribers.get(key) || []) show(src);
  }

  async function decodeReady(signal) {
    while (cursor < entries.length && entries[cursor].end <= received) {
      if (signal.aborted) return;
      const { id, original, end } = entries[cursor];
      const key = covers[id]?.src;
      const start = cursor ? entries[cursor - 1].end : 0;
      if (!key?.includes(original) || previews.has(key)) {
        cursor++;
        continue;
      }
      const src = URL.createObjectURL(new Blob([bytes.subarray(start, end)], { type: "image/avif" }));
      try {
        const image = new Image();
        image.src = src;
        await image.decode();
        if (signal.aborted) {
          URL.revokeObjectURL(src);
          return;
        }
        publish(key, src);
      } catch {
        URL.revokeObjectURL(src);
        if (signal.aborted) return;
        // Older browsers can still fetch each original WebP.
        if (!previews.size && cursor === 0) {
          finished = true;
          return;
        }
      }
      cursor++;
    }
    if (cursor === entries.length) finished = true;
  }

  return {
    get: key => previews.get(key),
    get pending() { return !finished; },
    get failures() { return failures; },
    watch(key, show) {
      const listeners = subscribers.get(key) || new Set();
      subscribers.set(key, listeners);
      listeners.add(show);
      if (previews.has(key)) show(previews.get(key));
      return () => {
        listeners.delete(show);
        if (!listeners.size) subscribers.delete(key);
      };
    },
    async read(signal, heartbeat) {
      if (!restored) {
        // Private browsing, an unavailable disk or blocked IDB must never hold
        // the first image indefinitely. Ignore a late result after cancellation.
        const saved = await Promise.race([
          storage(url).catch(() => null),
          new Promise(resolve => setTimeout(() => resolve(null), 120)),
        ]);
        if (signal.aborted) return;
        restored = true;
        if (saved instanceof Uint8Array && saved.length <= bytes.length) {
          bytes.set(saved);
          received = checkpoint = saved.length;
        }
      }
      await decodeReady(signal);
      if (signal.aborted || finished) return;
      const useRepo = fallback && tryRepo && repoUses < 2;
      const started = Date.now();
      const base = received;
      tryRepo = false;
      if (useRepo) repoUses++;
      const r = await fetch(useRepo ? fallback.url : url, {
        signal, priority: "high", credentials: "omit", referrerPolicy: "no-referrer",
        headers: useRepo ? {
          Accept: "application/vnd.github.raw+json",
          Range: `bytes=${received}-${bytes.length-1}`,
        } : received ? { Range: `bytes=${received}-` } : {},
      });
      if (useRepo) {
        if (r.status !== 206 || r.headers.get("etag") !== `"${fallback.git}"` ||
            Number(r.headers.get("content-length")) !== bytes.length-received) {
          await r.body?.cancel();
          throw new Error("Unexpected repository preview version");
        }
      } else if (r.headers.get("content-type")?.startsWith("text/")) {
        await r.body?.cancel();
        throw new Error("Unexpected preview format");
      } else if (r.status === 200) received = 0;
      else if (r.status !== 206 ||
        r.headers.get("content-range") !== `bytes ${received}-${bytes.length - 1}/${bytes.length}`) {
        if (r.status === 416) received = 0;
        await r.body?.cancel();
        throw new Error("Invalid poster range");
      }
      const reader = r.body?.getReader();
      try {
        while (!signal.aborted && !finished) {
          heartbeat();
          const part = reader ? await reader.read() : { value: new Uint8Array(await r.arrayBuffer()) };
          if (part.done || signal.aborted) break;
          bytes.set(part.value, received);
          received += part.value.length;
          if (received === bytes.length || received - checkpoint >= 32768) keepProgress();
          await decodeReady(signal);
          if (!reader) break;
        }
        if (!finished && !signal.aborted) throw new Error("Incomplete poster stream");
      } finally {
        keepProgress();
        // A cancelled MP4 can stall this HTTP/2 connection for tens of seconds.
        // Only move the remaining bytes elsewhere when the connection was slow.
        const elapsed = Date.now() - started;
        if (!useRepo && !finished && elapsed > 500 && received-base < 120 * elapsed) tryRepo = true;
        if (received < bytes.length && finished) await reader?.cancel();
      }
    },
    failed() { failures++; tryRepo = repoUses === 0; },
    reconnect() { failures = 0; },
    dispose() {
      for (const url of previews.values()) URL.revokeObjectURL(url);
      subscribers.clear();
      previews.clear();
      received = cursor = failures = 0;
      restored = false;
      checkpoint = 0;
      tryRepo = false;
      repoUses = 0;
      finished = false;
    },
  };
}
