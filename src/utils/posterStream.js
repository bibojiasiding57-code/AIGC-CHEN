// Every entry is an independent AVIF. Publish each one as its last byte arrives.
// The fingerprint in the original URL prevents an old preview being paired with a new cover.
export function createPosterStream(url, entries, covers) {
  const bytes = new Uint8Array(entries.at(-1).end);
  let cursor = 0;
  let received = 0;
  let failures = 0;
  let finished = false;
  const previews = new Map();
  const subscribers = new Map();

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
    get pending() { return !finished && failures < 2; },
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
      await decodeReady(signal);
      if (signal.aborted || finished) return;
      const r = await fetch(url, {
        signal, priority: "high",
        headers: received ? { Range: `bytes=${received}-` } : {},
      });
      if (r.status === 200) received = 0;
      else if (r.status !== 206 ||
        r.headers.get("content-range") !== `bytes ${received}-${bytes.length - 1}/${bytes.length}`) {
        received = 0;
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
          await decodeReady(signal);
          if (!reader) break;
        }
        if (!finished && !signal.aborted) throw new Error("Incomplete poster stream");
      } finally {
        if (received < bytes.length && finished) await reader?.cancel();
      }
    },
    failed() { failures++; },
    reconnect() { failures = 0; },
    dispose() {
      for (const url of previews.values()) URL.revokeObjectURL(url);
      subscribers.clear();
      previews.clear();
      received = cursor = failures = 0;
      finished = false;
    },
  };
}
