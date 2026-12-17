// Generated into /film-route.js with the verified MP4 manifest. No page, script
// or third-party request is intercepted. Browsers without workers use the MP4 directly.
const library = __FILM_MANIFEST__;
const transfers = new Set();
const repo = "bibojiasiding57-code/AIGC-CHEN";
const speed = new Map();
let apiReset = 0;
let apiUses = [];
let slowUntil = 0;

function apiAvailable() {
  const now = Date.now();
  apiUses = apiUses.filter(t => now - t < 3600000);
  return now >= apiReset && apiUses.length < 20;
}

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("message", event => {
  if (event.data?.type === "film-slow-start" && event.source?.id) {
    slowUntil = Date.now() + 90000;
    return;
  }
  if (event.data?.type !== "film-close" || !event.source?.id) return;
  for (const t of transfers) {
    if (t.client === event.source.id && t.path === event.data.path) t.abort();
  }
});

function choices(path) {
  const file = path.split("?")[0];
  const result = {
    site: new URL(path, self.location.origin).href,
    repo: `https://api.github.com/repos/${repo}/contents/public${file}?ref=${library.revision}`,
    raw: `https://raw.githubusercontent.com/${repo}/${library.revision}/public${file}`,
    deployment: "https://aigc-chen.vercel.app" + path,
  };
  const now = Date.now();
  if (!apiAvailable()) delete result.repo;
  const priority = name => {
    const record = speed.get(name);
    if (record && now - record.at < 180000) return record.rate;
    // On a demonstrably slow cold page the repository can read the beginning
    // while the just-used site connection drains a cancelled image.
    if (name === "repo" && now < slowUntil) return 2;
    return name === "site" ? 1 : 0;
  };
  return Object.entries(result).sort(([a], [b]) => priority(b) - priority(a));
}

async function requestBytes(name, url, start, end, film, signal) {
  const headers = { Range: `bytes=${start}-${end}` };
  if (name === "repo") {
    if (!apiAvailable()) throw new Error("Repository limit");
    apiUses.push(Date.now());
    headers.Accept = "application/vnd.github.raw+json";
  }
  const r = await fetch(url, {
    headers, signal, mode: "cors", credentials: "omit", referrerPolicy: "no-referrer",
    redirect: "error", priority: "high",
  });
  if (name === "repo") {
    const left = r.headers.get("x-ratelimit-remaining");
    if (r.status === 403 || r.status === 429 || (left !== null && Number(left) <= 10)) {
      apiReset = Math.max(Date.now() + 60000, Number(r.headers.get("x-ratelimit-reset")) * 1000);
    }
  }
  const length = Number(r.headers.get("content-length"));
  const range = r.headers.get("content-range");
  const etag = r.headers.get("etag")?.replaceAll('"', "");
  const exactRange = range === `bytes ${start}-${end}/${film.size}`;
  const exactSize = length === end - start + 1;
  // GitHub's API exposes the object's Git hash instead of Content-Range to JS.
  // The raw endpoint is pinned to the same immutable repository revision.
  if (r.status !== 206 || !r.body || (!exactRange && !exactSize) ||
    (range && !exactRange) || (length && !exactSize) ||
    (name === "repo" && etag !== film.git) ||
    (name === "site" && (!exactRange || (etag && etag !== film.md5))) ||
    (name === "deployment" && (!exactRange || etag !== film.md5 || !r.headers.get("content-type")?.startsWith("video/mp4"))) ||
    (name === "raw" && !/^(application\/octet-stream|video\/mp4)/.test(r.headers.get("content-type") || ""))) {
    await r.body?.cancel();
    throw new Error("Unexpected video response");
  }
  return r.body.getReader();
}

// Forward bytes immediately. When a backup catches up, only its unseen suffix
// crosses the shared cursor. A slow connection never makes the player seek.
function transfer(path, film, from, end, signal, send) {
  return new Promise((resolve, reject) => {
    const remaining = choices(path);
    const live = new Set();
    const targetRate = film.rate * 1.05;
    const recentlyFailed = name => {
      const record = speed.get(name);
      return record?.rate === -1 && Date.now() - record.at < 60000;
    };
    // Don't repeat the opening probe on every continuation if the site just
    // failed and the repository is already delivering the same film.
    const reuseRepo = from > 0 && end - from < 2304 * 1024 &&
      remaining[0]?.[0] === "repo" && recentlyFailed("site") &&
      speed.get("repo")?.rate >= 22000 && Date.now() - speed.get("repo").at < 60000;
    let siteProbeAt = Date.now() + 30000;
    const proven = new Set();
    let checkpoint = from, retries = 0, retryAt = 0;
    let next = from, done = false, leader, lastByte = Date.now();
    let sampleTime = lastByte, sampleStart = next, comparison = null;
    let ahead = null, splits = 0;
    const rate = r => (r.pos - r.base - r.skipped) * 1000 / Math.max(1, Date.now() - r.began);
    const cancel = r => {
      r.abort.abort();
      r.resume?.();
    };
    const stop = error => {
      if (done) return;
      done = true;
      clearInterval(timer);
      signal.removeEventListener("abort", cancelled);
      for (const r of live.values()) {
        if (error || r.pos <= r.until) cancel(r);
        else r.resume?.();
      }
      live.clear();
      if (error) reject(error);
      else resolve();
    };
    const cancelled = () => stop(new DOMException("Playback ended", "AbortError"));
    const refill = () => {
      if (remaining.length) return true;
      if (next - checkpoint >= 16384) {
        checkpoint = next;
        retries = 0;
      }
      // During a long film all routes may already have been sampled. Reuse
      // paths that delivered real bytes, but stop on a persistent outage.
      if (!proven.size || retries >= 2 || self.navigator?.onLine === false) return false;
      const available = choices(path).filter(([name]) =>
        proven.has(name) && ![...live].some(r => r.name === name));
      if (!available.length) return false;
      retries++;
      remaining.push(...available);
      return true;
    };
    const remember = (r, failed = false) => {
      if (failed || r.pos - r.base >= 32768) {
        if (!failed && rate(r) < 120000) slowUntil = Date.now() + 90000;
        speed.set(r.name, { rate: failed ? -1 : rate(r), at: Date.now() });
      }
    };
    const drop = (r, failed) => {
      if (!live.delete(r)) return;
      if (r === ahead) ahead = null;
      if (r.pos <= r.until || failed) cancel(r);
      else r.resume?.();
      remember(r, failed);
      comparison = null;
      if (live.size) leader = live.values().next().value;
      sampleTime = Date.now();
      sampleStart = next;
    };
    // Both paths have to demonstrate useful throughput before splitting work.
    // The foreground path never stops to wait for a speculative range.
    const cooperate = other => {
      if (done || !leader || other.name === leader.name || live.size !== 1 ||
          ahead || end - next < 384 * 1024 ||
          (other.name === "repo" && !apiAvailable())) return;
      const activeRate = rate(leader);
      if (activeRate > targetRate || rate(other) < activeRate * 0.24) return;
      // Gradually lengthen the windows for stable connections. Avoid a stream
      // of tiny requests, especially on the rate-limited repository API.
      const seconds = Math.min(30, 6 + splits * 3);
      const gap = leader.until < end && leader.until - next >= 65536
        ? leader.until + 1 - next
        : Math.min(1024 * 1024, Math.max(65536, Math.round(activeRate * seconds)));
      if (end - next < gap + 65536) return;
      launch(other.route, next + gap);
    };
    const deliver = (r, chunk, at) => {
      if (at > next) throw new Error("Non-contiguous video");
      if (at + chunk.byteLength <= next) return;
      send(chunk.subarray(next - at));
      next = at + chunk.byteLength;
      lastByte = Date.now();
      leader = r;
    };
    const joinRanges = () => {
      if (!ahead || next < ahead.base) return;
      const front = leader;
      const back = ahead;
      ahead = null;
      const gain = back.pos - next;
      if (gain > 0) {
        let at = back.base;
        for (const chunk of back.queue) {
          deliver(back, chunk, at);
          at += chunk.byteLength;
        }
      }
      back.queue = null;
      back.resume?.();
      back.resume = null;
      const keepFront = gain > 0 && front.pos > front.until && rate(back) < 0.60 * rate(front);
      if (back.supplement || keepFront) {
        // Use only the bytes that are ready at this range boundary. Leave
        // the established route in charge and skip the prefix just supplied.
        front.skipped += next - front.pos;
        front.pos = next;
        drop(back, !back.received);
        return;
      }
      if (gain <= 0) {
        comparison = {time:Date.now(), start:next};
        return;
      }
      drop(front, false);
      remember(back);
      splits++;
      if (next <= end) cooperate(front);
    };
    const choose = () => {
      if (!comparison || live.size !== 2) return;
      const elapsed = Date.now() - comparison.time;
      const lead = next - comparison.start;
      if (lead < 192 * 1024 && elapsed < 5000) return;
      const [a, b] = [...live.values()];
      if (a.pos === b.pos && !lead) return;
      const loser = a.pos === b.pos ? (leader === a ? b : a) : a.pos > b.pos ? b : a;
      const usable = loser.received && Date.now() - loser.last < 3200;
      drop(loser, !loser.received);
      remember(leader);
      if (usable) cooperate(loser);
    };
    const launch = async (route = remaining.shift(), base = next, supplement = 0) => {
      if (done || !route || live.size >= 2 || next > end) return;
      const [name, url] = route;
      if (name === "site") siteProbeAt = Date.now() + 30000;
      const r = { name, route, base, pos: base, skipped: 0, supplement, began: Date.now(), last: Date.now(), abort: new AbortController() };
      if (base > next) {
        r.queue = [];
        ahead = r;
      } else if (live.size && !ahead) comparison = { time: r.began, start: next };
      live.add(r);
      try {
        let reader;
        while (!done && !r.abort.signal.aborted && live.has(r)) {
          if (!reader || r.pos > r.until) {
            const progress = r.pos - r.base;
            const measured = progress ? rate(r) : 0;
            // On congested connections cancelling a huge response can stall
            // subsequent requests on that same HTTP/2 session. Let short
            // ranges finish cleanly and align the next path to the boundary.
            const weak = progress ? measured < 180000 : Date.now() < slowUntil;
            const budget = name !== "repo" || (!reuseRepo && apiUses.length < 18);
            // A path running alone should not spend a request on every small
            // fragment. Increase the window when the same path keeps winning.
            // Give a new repository request a useful head start. If it
            // succeeds, avoid spending more API calls on many tiny ranges.
            const first = !progress && r !== ahead;
            const minBlock = name === "repo" && progress && measured >= 22000 && !ahead && end - next <= 2304 * 1024
              ? 2048 : 160 + (name === "repo" ? 160 : 80) * splits;
            const block = first ? (name === "repo" && !ahead ? 224 : 96) * 1024
              : Math.min(2048, Math.max(minBlock, Math.floor(progress / 512))) * 1024;
            const limit = ahead && r !== ahead ? ahead.base - 1 : end;
            const repairing = ahead?.repaired && r !== ahead && limit - r.pos < 256 * 1024;
            r.until = supplement ? Math.min(end, base + supplement - 1)
              : weak && budget && !repairing ? Math.min(limit, r.pos + block - 1) : limit;
            reader = await requestBytes(name, url, r.pos, r.until, film, r.abort.signal);
          }
          const part = await reader.read();
          if (done || r.abort.signal.aborted) return;
          if (part.done) throw new Error("Incomplete film");
          const chunk = part.value;
          r.last = Date.now();
          r.received = true;
          const at = r.pos;
          r.pos += chunk.byteLength;
          if (r.pos > r.until + 1) throw new Error("Invalid video offset");
          if (chunk.byteLength) proven.add(r.name);
          if (r === ahead) {
            r.queue.push(chunk);
            if (r.pos > r.until || r.pos - r.base >= 1536 * 1024) {
              await new Promise(resolve => { r.resume = resolve; });
              r.last = Date.now();
            }
            continue;
          }
          deliver(r, chunk, at);
          joinRanges();
          if (next > end) {
            remember(leader);
            stop();
            return;
          }
          choose();
        }
      } catch (error) {
        if (done || r.abort.signal.aborted) return;
        drop(r, true);
        if (ahead) return repair();
        if (!live.size) {
          if (remaining.length) launch();
          else if (refill()) retryAt = Date.now() + retries * 500;
          else stop(error);
        }
      }
    };
    // If the foreground breaks, fill the hole immediately. Never let a later
    // range be mistaken for the next byte in the MP4.
    const repair = () => {
      // If the first path is unavailable, the site may already be streaming
      // the next interval. Ask that same host for the missing prefix once,
      // instead of waiting on two untested routes or discarding the interval.
      if (!ahead.repaired && (ahead.name === "site" || ahead.received) &&
          (ahead.name !== "repo" || apiAvailable())) {
        ahead.repaired = true;
        return launch(ahead.route);
      }
      if (remaining.length) return launch();
      const saved = ahead;
      drop(saved, false);
      launch(saved.route);
    };
    const timer = setInterval(() => {
      const now = Date.now();
      for (const r of live.values()) {
        const limit = r.received && live.size === 1 && !remaining.length ? 18000 : 10500;
        if (!r.resume && now - r.last > limit) drop(r, true);
      }
      if (ahead && live.size === 1) return repair();
      if (!live.size) {
        if (!refill()) stop(new Error("Video routes unavailable"));
        else if (now >= retryAt) launch();
        return;
      }
      choose();
      const age = now - sampleTime;
      if (live.size === 1 && !remaining.length && now - lastByte > 3000 && age >= 1500) refill();
      // A cancelled cover/MP4 may have blocked the first site request. On a
      // long, slow transfer give the site another chance at unused bytes only.
      if (live.size === 1 && !remaining.length && leader && live.has(leader) &&
          leader.name !== "site" && now >= siteProbeAt && now - lastByte < 1600 &&
          leader.until < end - 128 * 1024 && rate(leader) < Math.min(targetRate, 150000)) {
        const left = leader.until - next + 1;
        if (left > Math.max(128 * 1024, rate(leader) * 6)) {
          const amount = Math.min(768 * 1024, Math.ceil(left * 0.62));
          launch(["site", new URL(path, self.location.origin).href], leader.until + 1, amount);
        }
      }
      if (live.size > 1 || !remaining.length || age < 1500) return;
      const recentRate = 1000 * (next - sampleStart) / age;
      if (recentRate < 120000) slowUntil = now + 90000;
      if (now - lastByte < 1800 && recentRate > 6000 && remaining.every(([name]) => recentlyFailed(name))) return;
      // Don't probe new hosts for a small seek, a near-complete file or a
      // connection already sustaining playback. Limit a comparison to two routes.
      if (end - next >= 256 * 1024 && (now - lastByte >= 1800 ||
        (recentRate < targetRate && (live.values().next().value.name === "site" ||
          remaining[0][0] === "site" || age >= 2700)))) {
        // An already progressing, bounded request can be paired directly
        // without cancelling or duplicating it. For a silent or very slow
        // path race the exact missing byte instead.
        if (leader && live.has(leader) && leader.until < end - 65536 &&
            leader.until >= next && recentRate > 6000 && now - lastByte < 1300 &&
            (leader.until + 1 - next) / recentRate < 12) {
          launch(remaining.shift(), leader.until + 1);
        } else launch();
      } else if (age >= 3000) {
        sampleStart = next;
        sampleTime = now;
      }
    }, 300);
    if (signal.aborted) return cancelled();
    signal.addEventListener("abort", cancelled, { once: true });
    launch();
    const first = live.values().next().value;
    if (first && first.until < end - 256 * 1024 && remaining.length &&
        (speed.get(first.name)?.rate || 0) < targetRate) {
      launch(remaining.shift(), first.until + 1);
    }
  });
}

// Keep a bounded prefix for the last few requested titles. Storage is optional.
// No traffic is generated for a film until the visitor actually opens it.
let database;
// The next Range can arrive before IndexedDB commits the previous one.
// Share that same blob briefly; never keep another in-memory film library.
const pending = new Map();
const resumed = new Map();
function openStore() {
  if (!database) database = new Promise((resolve, reject) => {
    const req = indexedDB.open("aigc-played-films", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("prefixes", {keyPath:"key"});
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("Storage unavailable"));
  });
  return database;
}
async function stored(key) {
  if (pending.has(key)) return pending.get(key);
  const db = await openStore();
  return new Promise((resolve, reject) => {
    const op = db.transaction("prefixes").objectStore("prefixes").get(key);
    op.onerror = () => reject(op.error);
    op.onsuccess = () => resolve(op.result?.data);
  });
}
async function save(key, data) {
  const db = await openStore();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("prefixes", "readwrite");
    const store = tx.objectStore("prefixes");
    const op = store.getAll();
    op.onsuccess = () => {
      const rows = op.result;
      if (rows.some(row => row.key === key && row.data.size >= data.size)) return;
      for (const old of rows.filter(row=>row.key!==key).sort((a,b)=>b.at-a.at).slice(3)) {
        store.delete(old.key);
        resumed.delete(old.key);
      }
      store.put({key, data, at:Date.now()});
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

// A scrub can cancel one response just after the next media block arrived.
// Reuse that overlap on the next seek. Never write holes to the replay store
// or split a working transfer just to look for a later cached block.
const seekChunks = [];
let seekSize = 0;
function rememberSeek(key, start, bytes) {
  const budget = 2 * 1024 * 1024;
  if (!bytes.length || bytes.length > budget) return;
  while (seekChunks.length >= 96 || seekSize + bytes.length > budget) {
    seekSize -= seekChunks.shift().bytes.length;
  }
  seekChunks.push({key, start, bytes:bytes.slice()});
  seekSize += bytes.length;
}

function seekOverlap(key, offset, end) {
  const hit = seekChunks.find(c => c.key === key && c.start <= offset && c.start + c.bytes.length > offset);
  return hit?.bytes.slice(offset - hit.start, end + 1 - hit.start);
}

function respond(event, path, film, start, end, ranged) {
  const abort = new AbortController();
  const run = { client: event.clientId, path, abort: () => abort.abort() };
  const signal = abort.signal;
  const pump = async controller => {
    transfers.add(run);
    let offset = start, prefix;
    let savedAt = Date.now(), savedSize = 0, pendingSave;
    const received = [];
    const persist = () => {
      if (!received.length || offset < 32768 || offset <= savedSize) return pendingSave;
      const blob = new Blob(prefix ? [prefix, ...received] : received, {type:"video/mp4"});
      if (blob.size !== offset) return;
      savedSize = offset;
      savedAt = Date.now();
      const key = film.git;
      if ((pending.get(key)?.size || 0) < offset) pending.set(key, blob);
      pendingSave = save(key, blob).catch(() => {}).finally(() => {
        if (pending.get(key) === blob) pending.delete(key);
      });
      return pendingSave;
    };
    try {
      prefix = await Promise.race([
        stored(film.git).catch(() => null),
        new Promise(resolve => setTimeout(() => resolve(null), 150)),
      ]);
      if (prefix?.size > film.size) prefix = null;
      if (offset < prefix?.size) {
        const reader = prefix.slice(offset, end + 1).stream().getReader();
        while (!signal.aborted) {
          const {done, value} = await reader.read();
          if (done) break;
          controller.enqueue(value);
          offset += value.byteLength;
        }
      }
      const contiguous = offset === (prefix?.size || 0);
      savedSize = prefix?.size || 0;
      while (offset <= end && !signal.aborted) {
        const cached = seekOverlap(film.git, offset, end);
        if (!cached) break;
        if (contiguous) received.push(cached);
        controller.enqueue(cached);
        offset += cached.byteLength;
      }
      if (offset <= end && !signal.aborted) {
        const position = offset, started = Date.now();
        await transfer(path, film, offset, end, signal, bytes => {
          if (contiguous) received.push(bytes);
          else rememberSeek(film.git, offset, bytes);
          controller.enqueue(bytes);
          offset += bytes.byteLength;
          // Start persistence before closing a bounded response. Never hold up
          // the last byte, and retain a checkpoint on a long transfer.
          const overdue = offset - savedSize >= 512 * 1024 && Date.now() - savedAt >= 60000;
          if (contiguous && (offset > end || overdue)) persist();
        });
        if (contiguous) resumed.set(film.git, {
          at:Date.now(), to:offset, rate:(offset-position)*1000/Math.max(1, Date.now()-started),
        });
      }
      if (!signal.aborted) controller.close();
      else controller.error(new Error("Video closed"));
    } catch (e) {
      controller.error(e);
    } finally {
      transfers.delete(run);
      await persist();
    }
  };
  const stream = new ReadableStream({
    start(controller) { event.waitUntil(pump(controller)); },
    cancel() { abort.abort(); },
  });
  const headers = { "Content-Type": "video/mp4", "Accept-Ranges": "bytes",
    "Content-Length": String(end-start+1), "Cache-Control": "private, no-store" };
  if (ranged) headers["Content-Range"] = `bytes ${start}-${end}/${film.size}`;
  return new Response(stream, {status:ranged?206:200, headers});
}

// A single long response on a weak link can be terminated before the MP4
// finishes. Chromium follows a shorter 206 with the next exact open range.
// Keep explicit seeks, fast connections and other browser engines unchanged.
function windowEnd(film, start, end) {
  if (!/(?:Chrome|Chromium)\//.test(self.navigator?.userAgent || "")) return end;
  const rec = resumed.get(film.git);
  if (rec?.to === film.size) return end;
  const recent = rec && Date.now() - rec.at < 90000 && start <= rec.to;
  if (recent ? rec.rate >= 180000 : Date.now() >= slowUntil) return end;
  const unit = 65536;
  const blocks = recent ? Math.floor(rec.rate * 100 / unit) : 32;
  const last = start + Math.max(12, Math.min(32, blocks)) * unit - 1;
  return end - last < 2 * unit ? end : last;
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.destination !== "video") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname + url.search;
  const film = library.files[path];
  if (!film) return;
  const range = request.headers.get("range");
  const match = range?.match(/^bytes=(\d+)-(\d*)$/i);
  if (range && !match) return;
  const start = match ? Number(match[1]) : 0;
  let end = match?.[2] ? Math.min(Number(match[2]), film.size - 1) : film.size - 1;
  if (start > end || !Number.isSafeInteger(start)) return;
  if (match && !match[2]) end = windowEnd(film, start, end);
  event.respondWith(respond(event, path, film, start, end, !!match));
});
