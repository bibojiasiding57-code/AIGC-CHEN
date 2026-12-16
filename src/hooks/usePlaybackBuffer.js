import { useEffect, useRef, useState } from "react";

// Never count data on the other side of a gap as immediately playable.
export function secondsAhead(video) {
  const { buffered, currentTime } = video;
  for (let i = 0; i < buffered.length; i++) {
    if (buffered.start(i) <= currentTime + 0.03 && buffered.end(i) >= currentTime) {
      return buffered.end(i) - currentTime;
    }
  }
  return 0;
}

export default function usePlaybackBuffer(ref, src) {
  const [status, setStatus] = useState(null);
  const resumeRef = useRef(null);

  useEffect(() => {
    const video = ref.current;
    setStatus(null);
    if (!video || !src) return;
    let timer, watchdog;
    let stalls = 0;
    let holding = false;
    let started = !video.paused && video.readyState >= 3;

    function clear() {
      clearTimeout(timer);
      clearTimeout(watchdog);
      holding = false;
      setStatus(null);
    }
    function resume() {
      clear();
      if (video.error) video.load();
      video.play()?.catch?.(() => {
        if (ref.current === video && video.paused && !video.error) {
          setStatus({ message: "原片已就绪", action: "播放" });
        }
      });
    }
    function progress() {
      if (!holding) return;
      const ahead = secondsAhead(video);
      const remaining = video.duration - video.currentTime;
      const target = Math.min(stalls === 1 ? 3 : 6, remaining);
      if (ahead + 0.05 >= target) {
        resume();
        return;
      }
      setStatus({ message: `原画缓冲中 · 已缓存 ${ahead.toFixed(1)} 秒`, action: "立即播放" });
      // Browsers can suspend downloads while paused. Return control to the
      // native player if no more bytes arrive, rather than waiting indefinitely.
      clearTimeout(watchdog);
      watchdog = setTimeout(resume, 8000);
    }
    function waiting() {
      if (holding || video.seeking || video.ended) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (video.readyState >= 3 || video.error || video.ended) return;
        if (!started || video.currentTime < 0.05) {
          setStatus({ message: "正在加载原画…" });
          return;
        }
        if (video.paused || video.seeking) return;
        stalls++;
        holding = true;
        video.pause();
        progress();
      }, started ? 450 : 1500);
    }
    function failed() {
      clear();
      setStatus({ message: "原片加载失败", action: "重试" });
    }
    const handlers = {
      waiting, progress, error: failed,
      playing: () => { started = true; clear(); },
      play: () => { if (holding) clear(); },
      pause: () => { if (!holding) clear(); },
      seeking: () => { if (holding) resume(); else clear(); },
      suspend: () => { if (holding && secondsAhead(video) > 0) resume(); },
      ended: clear,
    };
    resumeRef.current = resume;
    for (const [name, fn] of Object.entries(handlers)) video.addEventListener(name, fn);
    if (video.error) failed();
    else if (!started) waiting();
    return () => {
      clearTimeout(timer);
      clearTimeout(watchdog);
      resumeRef.current = null;
      for (const [name, fn] of Object.entries(handlers)) video.removeEventListener(name, fn);
    };
  }, [ref, src]);
  return { status, resume: () => resumeRef.current?.() };
}
