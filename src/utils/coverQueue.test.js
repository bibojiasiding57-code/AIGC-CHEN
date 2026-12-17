import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createCoverQueue } from "./coverQueue";
import { createPosterStream } from "./posterStream";

let queue, request, revoke;
const advance = ms => vi.advanceTimersByTimeAsync(ms);
const image = () => ({
  ok: true,
  headers: new Headers({ "content-type": "image/webp" }),
  blob: async () => new Blob(["webp"]),
});

beforeEach(() => {
  vi.useFakeTimers();
  queue = createCoverQueue();
  request = vi.fn().mockImplementation(async () => image());
  revoke = vi.fn();
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("URL", { createObjectURL: vi.fn(() => "blob:cover"), revokeObjectURL: revoke });
});

afterEach(() => {
  queue.dispose();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("aborts a partially received cover and defers all other art until close", async () => {
  request.mockImplementationOnce(async (_, { signal }) => ({
    ...image(),
    blob: () => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason))),
  }));
  const show = vi.fn();
  queue.watch("a", show);
  queue.watch("b", show);
  await advance(500);
  expect(request).toHaveBeenCalledOnce();
  queue.pause();
  expect(request.mock.calls[0][1].signal.aborted).toBe(true);
  await advance(30000);
  expect(request).toHaveBeenCalledOnce();
  expect(show).not.toHaveBeenCalled();
  queue.resume();
  await advance(500);
  expect(request.mock.calls.map(([url]) => url)).toEqual(["a", "a", "b"]);
  expect(show).toHaveBeenCalledTimes(2);
});

it("deduplicates shared artwork and reuses the finished blob until unmount", async () => {
  const first = vi.fn(), second = vi.fn();
  const leave = queue.watch("a", first);
  queue.watch("a", second);
  leave();
  await advance(300);
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledWith("blob:cover");
  queue.watch("a", first);
  expect(first).toHaveBeenCalledWith(queue.get("a"));
  expect(request).toHaveBeenCalledOnce();
  queue.dispose();
  expect(revoke).toHaveBeenCalledOnce();
});

it("does not resurrect a delayed retry during playback or after scrolling away", async () => {
  request.mockResolvedValueOnce({ ok: false });
  const leave = queue.watch("a", vi.fn());
  await advance(300);
  queue.pause();
  await advance(2000);
  expect(request).toHaveBeenCalledOnce();
  leave();
  queue.resume();
  await advance(2000);
  expect(request).toHaveBeenCalledOnce();
});

it("limits retries, lets other visible cards through, and recovers when online", async () => {
  request.mockImplementation(async url => (url === "a" ? { ok: false } : image()));
  const show = vi.fn();
  queue.watch("a", show);
  queue.watch("b", vi.fn());
  await advance(15000);
  expect(request.mock.calls.map(([url]) => url)).toEqual(["a", "b", "a", "a"]);
  request.mockResolvedValueOnce(image());
  queue.reconnect();
  await advance(200);
  expect(show).toHaveBeenCalledWith("blob:cover");
});

it("skips an unresponsive cover then retries it without blocking other cards", async () => {
  request.mockImplementationOnce((_, { signal }) =>
    new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason))));
  queue.watch("a", vi.fn());
  queue.watch("b", vi.fn());
  await advance(12200);
  expect(request.mock.calls.map(([url]) => url)).toEqual(["a", "b"]);
  expect(queue.get("a")).toBeUndefined();
  await advance(1300);
  expect(queue.get("a")).toBe("blob:cover");
});

it("releases damaged artwork instead of caching it as a valid cover", async () => {
  const decode = vi.fn().mockRejectedValueOnce(new Error("Bad image")).mockResolvedValue(undefined);
  vi.stubGlobal("Image", class { decode = decode; });
  const show = vi.fn();
  queue.watch("a", show);
  await advance(500);
  expect(show).not.toHaveBeenCalled();
  expect(revoke).toHaveBeenCalledOnce();
  await advance(1400);
  expect(show).toHaveBeenCalledOnce();
  expect(request).toHaveBeenCalledTimes(2);
});

it("shows previews outside the viewport, resumes the unread bytes, and upgrades the visible image", async () => {
  const index = [
    { id: "one", original: "abc", end: 3 }, { id: "two", original: "def", end: 6 },
  ];
  const covers = { one: { src: "abc.webp" }, two: { src: "def.webp" } };
  queue = createCoverQueue(createPosterStream("cards.bin", index, covers));
  let count = 0;
  URL.createObjectURL = () => "blob:" + ++count;
  vi.stubGlobal("Image", class { async decode() {} });
  request.mockImplementationOnce(async (_, { signal }) => new Response(new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array([1, 2, 3, 4]));
      signal.addEventListener("abort", () => controller.error(signal.reason));
    },
  })));
  request.mockImplementationOnce(async () =>
    new Response(new Uint8Array([5, 6]), { status: 206, headers: { "Content-Range": "bytes 4-5/6" } }));
  const a = vi.fn(), b = vi.fn();
  queue.subscribe("abc.webp", a);
  queue.subscribe("def.webp", b);
  const leave = queue.watch("abc.webp", a);
  await advance(500);
  expect(a).toHaveBeenCalledWith("blob:1");
  expect(b).not.toHaveBeenCalled();
  leave();
  expect(request.mock.calls[0][1].signal.aborted).toBe(false);
  queue.pause();
  expect(request.mock.calls[0][1].signal.aborted).toBe(true);
  await advance(1000);
  expect(request).toHaveBeenCalledOnce();
  queue.watch("def.webp", b);
  queue.resume();
  await advance(500);
  expect(request.mock.calls[1][1].headers.Range).toEqual("bytes=4-");
  expect(b).toHaveBeenCalledWith("blob:2");
  expect(b).toHaveBeenLastCalledWith("blob:3");
  expect(queue.get("def.webp")).toBe("blob:3");
  expect(request.mock.calls.map(([url]) => url)).toEqual(["cards.bin", "cards.bin", "def.webp"]);
});

it("retains received HD cover bytes through interrupted scrolling", async () => {
  request.mockImplementationOnce(async (_, { signal }) => new Response(new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array([1, 2]));
      signal.addEventListener("abort", () => controller.error(signal.reason));
    },
  }), { headers: { "Content-Type": "image/webp" } }));
  request.mockImplementationOnce(async () => new Response(new Uint8Array([3, 4]), {
    status: 206, headers: { "Content-Range": "bytes 2-3/4", "Content-Type": "image/webp" },
  }));
  const show = vi.fn();
  const leave = queue.watch("a", show);
  await advance(100);
  leave();
  await advance(100);
  queue.watch("a", show);
  await advance(100);
  expect(request.mock.calls[1][1].headers.Range).toBe("bytes=2-");
  expect(URL.createObjectURL.mock.calls[0][0].size).toBe(4);
  expect(show).toHaveBeenCalledOnce();
});

it("continues a preview prefix after reload and reuses a completed roll without a request", async () => {
  const index = [{id:"one",original:"abc",end:3},{id:"two",original:"def",end:5}];
  const covers = {one:{src:"abc.webp"},two:{src:"def.webp"}};
  vi.stubGlobal("Image", class { async decode() {} });
  const storage = new Map([["set.bin",new Uint8Array([1,2,3])]]);
  const cache = async (url, data) => data ? storage.set(url, data) : storage.get(url);
  const create = () => createPosterStream("set.bin",index,covers,null,cache);
  request.mockResolvedValueOnce(new Response(new Uint8Array([4,5]), {
    status:206, headers:{"Content-Range":"bytes 3-4/5"},
  }));
  const one = create();
  await one.read(new AbortController().signal, () => {});
  expect(request.mock.calls[0][1].headers.Range).toBe("bytes=3-");
  expect(Array.from(storage.get("set.bin"))).toEqual([1,2,3,4,5]);
  one.dispose();
  const restored = create();
  await restored.read(new AbortController().signal, () => {});
  expect(restored.pending).toBe(false);
  expect(restored.get("def.webp")).toBe("blob:cover");
  expect(request).toHaveBeenCalledOnce();
  restored.dispose();
});

it("continues preview delivery when persistent storage is unavailable or blocked", async () => {
  vi.stubGlobal("Image", class { async decode() {} });
  const cache = (url, data) => data ? Promise.reject(new Error("Full")) : new Promise(() => {});
  const stream = createPosterStream("set.bin", [{id:"one",original:"abc",end:2}],
    {one:{src:"abc.webp"}},null,cache);
  request.mockResolvedValueOnce(new Response(new Uint8Array([1,2])));
  queue = createCoverQueue(stream);
  const show = vi.fn();
  queue.subscribe("abc.webp", show);
  await advance(250);
  expect(show).toHaveBeenCalledOnce();
  expect(request).toHaveBeenCalledOnce();
});

it("resumes a failed bundle from the verified original repository, then retries the site if the mirror is stale", async () => {
  const index = [{id:"one", original:"abc", end:3}];
  const fallback = {url:"https://api.github.com/preview",git:"expected"};
  queue = createCoverQueue(createPosterStream("set.bin", index, {one:{src:"abc.webp"}},fallback));
  vi.stubGlobal("Image", class { async decode() {} });
  request.mockResolvedValueOnce(new Response(new Uint8Array([1,2])))
    .mockResolvedValueOnce(new Response(new Uint8Array([5]),{
      status:206,headers:{"Content-Length":"1",ETag:'"wrong"'},
    }))
    .mockResolvedValueOnce(new Response(new Uint8Array([3]),{
      status:206, headers:{"Content-Range":"bytes 2-2/3"},
    }));
  const show = vi.fn();
  queue.subscribe("abc.webp", show);
  await advance(800);
  expect(show).not.toHaveBeenCalled();
  expect(request.mock.calls[1][0]).toBe(fallback.url);
  expect(request.mock.calls[1][1].headers.Range).toBe("bytes=2-2");
  await advance(1200);
  expect(request.mock.calls[2][1].headers.Range).toBe("bytes=2-");
  expect(show).toHaveBeenCalledOnce();
});
