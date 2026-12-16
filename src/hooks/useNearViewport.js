import { useEffect, useState } from "react";

// Start fetching each item once, just before it scrolls into view.
export default function useNearViewport(ref, margin = 800) {
  const [ready, setReady] = useState(() => typeof IntersectionObserver !== "function");
  useEffect(() => {
    if (ready || !ref.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setReady(true);
      },
      { rootMargin: `${margin}px 0px` },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ready, ref, margin]);
  return ready;
}
