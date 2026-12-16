// One lane for artwork. A film always takes the entire lane, even while stalled.
export function createCoverQueue() {
  const visible = new Map();
  const loaded = new Map();
  let paused = false;
  let active = null;
  let timer;

  function schedule(delay = 60) {
    clearTimeout(timer);
    if (paused || active) return;
    const next = [...visible.values()].find(item =>
      !loaded.has(item.url) && !item.retry && item.failures <= 2
    );
    if (next) timer = setTimeout(() => download(next), delay);
  }

  async function download(item) {
    if (paused || active || visible.get(item.url) !== item) return;
    const controller = new AbortController();
    active = { item, controller };
    let timedOut = false;
    // Release the queue on a dead connection, but let a slow transfer keep making progress.
    let timeout;
    const heartbeat = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 12000);
    };
    heartbeat();
    let pendingSrc;
    try {
      const response = await fetch(item.url, { signal: controller.signal, priority: "auto" });
      if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) {
        await response.body?.cancel();
        throw new Error("Cover unavailable");
      }
      let data;
      if (response.body?.getReader) {
        const reader = response.body.getReader();
        const chunks = [];
        while (true) {
          heartbeat();
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
        }
        data = new Blob(chunks, { type: response.headers.get("content-type") });
      } else {
        data = await response.blob();
      }
      clearTimeout(timeout);
      if (controller.signal.aborted || visible.get(item.url) !== item) return;
      if (!data.size) throw new Error("Empty cover");
      pendingSrc = URL.createObjectURL(data);
      const image = new Image();
      if (image.decode) {
        image.src = pendingSrc;
        await image.decode();
      }
      if (controller.signal.aborted || visible.get(item.url) !== item) return;
      const src = pendingSrc;
      loaded.set(item.url, src);
      pendingSrc = null;
      for (const show of item.listeners) show(src);
    } catch {
      // Playback and scrolling cancellations do not count as network failures.
      if ((!controller.signal.aborted || timedOut) && visible.get(item.url) === item) {
        item.failures++;
        if (item.failures <= 2) {
          item.retry = setTimeout(() => {
            item.retry = null;
            schedule();
          }, item.failures * 1200);
        }
      }
    } finally {
      clearTimeout(timeout);
      if (pendingSrc) URL.revokeObjectURL(pendingSrc);
      active = null;
      schedule(0);
    }
  }

  function watch(url, show) {
    if (loaded.has(url)) {
      show(loaded.get(url));
      return () => {};
    }
    const item = visible.get(url) || { url, listeners: new Set(), failures: 0 };
    item.listeners.add(show);
    visible.set(url, item);
    schedule();
    return () => {
      item.listeners.delete(show);
      if (item.listeners.size || visible.get(url) !== item) return;
      visible.delete(url);
      clearTimeout(item.retry);
      if (active?.item === item) active.controller.abort();
      schedule();
    };
  }

  function reconnect() {
    for (const item of visible.values()) {
      clearTimeout(item.retry);
      item.failures = 0;
      item.retry = null;
    }
    schedule();
  }

  return {
    watch,
    reconnect,
    get: url => loaded.get(url),
    pause() {
      paused = true;
      clearTimeout(timer);
      active?.controller.abort();
    },
    resume() {
      paused = false;
      schedule();
    },
    dispose() {
      clearTimeout(timer);
      active?.controller.abort();
      for (const item of visible.values()) clearTimeout(item.retry);
      visible.clear();
      for (const src of loaded.values()) URL.revokeObjectURL(src);
      loaded.clear();
    },
  };
}
