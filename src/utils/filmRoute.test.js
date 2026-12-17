import { afterEach, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync("scripts/film-route.js", "utf8");
const original = Uint8Array.from({length: 1753109}, (_, i) => (17 * i + (i >> 9) + (i >> 16)) % 251);
const path = "/videos/test.mp4?v=1";
const film = {size:original.length, rate:1400000, md5:"site-md5", git:"git-hash"};

// Use a deterministic network clock. Check the actual worker code rather than
// a duplicate of its routing logic. A rate is bytes per 100 ms.
function testNetwork(behavior, slowPage = false) {
  vi.useFakeTimers();
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const requests = [];
  const names = {
    "film.example":"site", "api.github.com":"repo",
    "raw.githubusercontent.com":"raw", "aigc-chen.vercel.app":"deployment",
  };
  let active = 0, maximum = 0, delivered = 0;
  async function fetch(url, {headers, signal}) {
    const name = names[new URL(url).hostname];
    const [, a, b] = headers.Range.match(/bytes=(\d+)-(\d+)/);
    const task = {name, start:+a, end:+b, delivered, bytes:0};
    requests.push(task);
    maximum = Math.max(maximum, ++active);
    let ended = false;
    const finish = () => { if (!ended) active--; ended = true; };
    signal.addEventListener("abort", finish, {once:true});
    const {tick=0, delay=150, cut, stall, invalid, status=206} = behavior(task, requests);
    await pause(delay);
    let offset = +a;
    const response = new Headers({
      "content-length":String(+b - offset + 1),
      "content-type":"video/mp4",
      etag:invalid ? '"wrong"' : name === "repo" ? '"git-hash"' : '"site-md5"',
    });
    if (name === "site" || name === "deployment") {
      response.set("content-range", `bytes ${a}-${b}/${film.size}`);
    }
    const reader = {async read() {
      await pause(100);
      if (signal.aborted || task.bytes >= cut) throw new Error("Connection cut");
      if (!tick || task.bytes >= stall) return new Promise(() => {});
      const value = original.subarray(offset, Math.min(+b + 1, offset + tick));
      offset += value.length;
      task.bytes += value.length;
      if (offset > +b) finish();
      return {done:!value.length, value};
    }};
    return {status, headers:response, body:{cancel(){}, getReader:()=>reader}};
  }
  const events = {};
  const self = {location:{origin:"https://film.example"}, addEventListener(name, fn){ events[name] = fn; }};
  const {transfer} = runInNewContext(source.replace("__FILM_MANIFEST__", "{}") + "\n({transfer})", {
    self, URL, Date, AbortController, DOMException, setInterval, clearInterval, fetch,
  });
  if (slowPage) events.message({source:{id:"control"}, data:{type:"film-slow-start"}});
  return async (from=0, end=film.size-1, abortAt=0, expected="ok") => {
    delivered = from;
    const data = new Uint8Array(end - from + 1);
    const cancel = new AbortController();
    if (abortAt) setTimeout(() => cancel.abort(), abortAt);
    const start = Date.now();
    let result;
    transfer(path, film, from, end, cancel.signal, chunk => {
      data.set(chunk, delivered - from);
      delivered += chunk.length;
    }).then(() => { result = "ok"; }, e => { result = e.name; });
    for (let i=0; i<160 && !result; i++) await vi.advanceTimersByTimeAsync(1000);
    const duration = Date.now() - start;
    expect(result).toBe(abortAt ? "AbortError" : expected);
    expect(maximum).toBeLessThanOrEqual(2);
    if (!abortAt && expected === "ok") expect(delivered).toBe(end+1);
    const actual = Buffer.from(data.subarray(0, delivered-from));
    expect(actual.equals(Buffer.from(original.subarray(from, delivered)))).toBe(true);
    return {requests, duration, delivered};
  };
}

afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });

it("replays a partial overlapping seek by content ID, with bounded space and no shared buffers", () => {
  const self = {addEventListener() {}};
  const {rememberSeek, seekOverlap} = runInNewContext(source.replace("__FILM_MANIFEST__", "{}") +
    "\n({rememberSeek,seekOverlap})", {self});
  const chunk = Uint8Array.from([10, 11, 12, 13, 14]);
  rememberSeek("v1", 65536, chunk);
  chunk[2] = 99;
  expect(seekOverlap("v2", 65538, 65539)).toBeUndefined();
  expect(seekOverlap("v1", 65535, 65540)).toBeUndefined();
  expect(seekOverlap("v1", 65541, 65545)).toBeUndefined();
  const part = seekOverlap("v1", 65538, 65539);
  expect([...part]).toEqual([12,13]);
  part[0] = 0;
  expect([...seekOverlap("v1", 65538, 80000)]).toEqual([12,13,14]);
  rememberSeek("v2", 1, new Uint8Array(2 * 1024 * 1024));
  expect(seekOverlap("v1", 65538, 65539)).toBeUndefined();
  expect(seekOverlap("v2", 3, 3)).toHaveLength(1);
});

it("sends a cached seek immediately, then fetches only the missing suffix", async () => {
  const handlers = {};
  const self = {
    location:{origin:"https://film.example"},
    addEventListener(name, fn) { handlers[name] = fn; },
  };
  const reads = [];
  const fetch = async (_, {headers}) => {
    reads.push(headers.Range);
    const [,a,b] = headers.Range.match(/^bytes=(\d+)-(\d+)$/);
    return new Response(original.slice(+a, +b+1), {status:206,headers:{
      "Content-Range":"bytes "+a+"-"+b+"/"+film.size, ETag:film.md5,
    }});
  };
  const {rememberSeek} = runInNewContext(source.replace("__FILM_MANIFEST__",
    JSON.stringify({files:{[path]:film}})) + "\n({rememberSeek})", {
    self, fetch, URL, Date, Blob, AbortController, DOMException, ReadableStream,
    // Convert the worker VM's response options to the host web API's realm.
    Response: class extends Response {
      constructor(stream, init) { super(stream, {status:init.status, headers:{...init.headers}}); }
    },
    setTimeout, setInterval, clearInterval,
  });
  const read = async (start, end) => {
    let reply, complete;
    handlers.fetch({
      request:{url:self.location.origin+path, method:"GET", destination:"video",
        headers:{ get:key => key === "range" ? "bytes="+start+"-"+end : null }},
      respondWith(response) { reply=response; }, waitUntil(work) { complete=work; },
    });
    expect(reply.status).toBe(206);
    expect(reply.headers.get("Content-Range")).toBe("bytes "+start+"-"+end+"/"+film.size);
    expect(Buffer.from(await reply.arrayBuffer()).equals(Buffer.from(original.slice(start,end+1)))).toBe(true);
    await complete;
  };
  rememberSeek(film.git, 300000, original.subarray(300000,390000));
  rememberSeek(film.git, 390000, original.subarray(390000,410000));
  await read(302020,399999);
  expect(reads).toEqual([]);
  await read(335000,490999);
  expect(reads).toEqual(["bytes=410000-490999"]);
  await read(400000,490999);
  expect(reads).toHaveLength(1);
});

it("bounds slow open video ranges and keeps full responses for fast or cached plays", () => {
  const handlers = {};
  const self = {
    navigator:{userAgent:"Chrome/131.0"},
    location:{origin:"https://film.example"},
    addEventListener(name, fn) { handlers[name] = fn; },
  };
  const {windowEnd, resumed} = runInNewContext(source.replace("__FILM_MANIFEST__", "{}") +
    "\n({windowEnd,resumed})", {self,Date,URL});
  const last = 10 * 1024 * 1024 - 1;
  const large = {...film,size:last+1};
  expect(windowEnd(large, 0, last)).toBe(last);
  handlers.message({source:{id:"active"}, data:{type:"film-slow-start"}});
  expect(windowEnd(large, 0, last)).toBe(2097151);
  resumed.set(large.git, {to:2097152,rate:9000,at:Date.now()});
  expect(windowEnd(large, 2097152, last)).toBe(2097152+13*65536-1);
  expect(windowEnd(large, last-350000, last)).toBe(last);
  resumed.set(large.git, {to:large.size,rate:9000,at:Date.now()});
  expect(windowEnd(large, 0, last)).toBe(last);
  resumed.clear();
  self.navigator.userAgent = "Version/17.1 Mobile Safari/605.1";
  expect(windowEnd(large, 0, last)).toBe(last);
});

it("uses a single fast source for a normal play and a short range seek", async () => {
  const run = testNetwork(() => ({tick:256000}));
  const {requests} = await run();
  expect(requests.map(r=>r.name)).toEqual(["site"]);
  await run(271043, 402107);
  expect(requests[1]).toMatchObject({start:271043, end:402107});
});

it("uses at most two repository calls per short window on a stable slow link", async () => {
  const run = testNetwork(({name}) => name === "repo" ? {tick:4357} : {status:503}, true);
  const {requests} = await run();
  expect(requests.filter(r => r.name === "repo")).toHaveLength(2);
});

it("keeps the working route on the next window without probing failed hosts again", async () => {
  const run = testNetwork(({name}) => name === "repo" ? {tick:5000} : {status:503}, true);
  const {requests} = await run(0, 899999);
  const count = requests.length;
  await run(900000);
  expect(requests.slice(count).map(r=>r.name)).toEqual(["repo"]);
});

it("combines two slow paths without holes, duplicate bytes, or waiting for the slower one", async () => {
  const run = testNetwork(({name}) => ({tick:name === "site" ? 1699 : 2431}));
  const {requests, duration} = await run();
  expect(requests.some(r=>r.start > r.delivered)).toBe(true);
  expect(duration).toBeLessThan(62000);
});

it("pairs non-overlapping ranges on a measured slow page and keeps the two-request ceiling", async () => {
  const run = testNetwork(({name}) => ({tick:name==="site" ? 1633 : 2361}), true);
  const {requests, duration} = await run();
  expect(requests[1].start).toBe(requests[0].end + 1);
  expect(requests[0].end).toBeLessThan(262144);
  expect(duration).toBeLessThan(65000);
});

it("immediately fills the missing first range from the site when the repository is unavailable", async () => {
  const run = testNetwork(({name}) => name === "repo" ? {status:429} :
    name === "site" ? {tick:4337} : {tick:0}, true);
  const {requests} = await run();
  expect(requests.slice(0,3).map(r=>r.name)).toEqual(["repo","site","site"]);
  expect(requests[2].start).toBe(0);
  expect(requests[2].end).toBe(requests[1].start - 1);
});

it.each(["cut", "stall"])("repairs a foreground %s during a split", async issue => {
  const run = testNetwork(({name}, list) => {
    if (list.length === 1) return {tick:3117, [issue]:245000};
    return {tick:name === "repo" ? 1961 : 2117};
  });
  const {requests} = await run();
  expect(requests.some(r=>r.start > r.delivered)).toBe(true);
  expect(requests.some((r,i)=>i>2 && r.start === r.delivered)).toBe(true);
});

it("does not keep waiting for an unresponsive range ahead", async () => {
  const run = testNetwork(({name, start, delivered}) => ({
    tick:start > delivered ? 0 : name === "site" ? 2951 : 3799,
  }));
  expect((await run()).duration).toBeLessThan(75000);
});

it("keeps serving from the foreground when the repository rejects a request", async () => {
  const run = testNetwork(({name}) => name === "repo" ? {status:429} : {tick:6321});
  const {requests} = await run();
  expect(requests.filter(r=>r.name === "repo")).toHaveLength(1);
});

it("continues past multiple outages even after every other path has failed", async () => {
  const run = testNetwork(({name}) => name === "site"
    ? {tick:7309, cut:201911} : {status:503});
  const {requests, delivered} = await run();
  const primary = requests.filter(r => r.name === "site");
  expect(primary.length).toBeGreaterThan(4);
  expect(primary.every(r => r.start === r.delivered)).toBe(true);
  expect(delivered).toBe(film.size);
});

it("uses a recovered site ahead of a slow repository without restarting the film", async () => {
  let attempts = 0;
  const run = testNetwork(({name}) => name === "repo" ? {tick:1234} :
    name === "site" && ++attempts > 1 ? {tick:1145} : {status:503}, true);
  const {requests, duration} = await run();
  const site = requests.filter(r=>r.name==="site");
  expect(site.length).toBeGreaterThan(1);
  expect(site[1].start).toBeGreaterThan(site[1].delivered);
  expect(site[1].bytes).toBeGreaterThan(0);
  expect(duration).toBeLessThan(140000);
});

it("limits retries when every endpoint stays offline", async () => {
  const run = testNetwork((_, list) => list.length === 1
    ? {tick:26191, cut:81239} : {status:503});
  const {requests, delivered} = await run(0,film.size-1,0,"Error");
  expect(delivered).toBeLessThan(200000);
  expect(requests.length).toBeLessThanOrEqual(6);
});

it("never splices the wrong revision and never continues after close", async () => {
  const run = testNetwork(({name}) => {
    if (name === "site") return {tick:2721, cut:168000};
    if (name === "repo") return {tick:100000, invalid:true};
    return {tick:2791};
  });
  const {requests, delivered} = await run(1000, film.size-1, 10000);
  expect(requests.find(r=>r.name === "repo").bytes).toBe(0);
  expect(delivered).toBeGreaterThan(168000);
  expect(delivered).toBeLessThan(film.size);
});
