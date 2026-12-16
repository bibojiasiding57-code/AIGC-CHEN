import { createContext, useContext, useEffect, useState } from "react";
import covers from "../data/covers.json";

export const CoverContext = createContext(null);

// Only a data URL or an already downloaded object URL may reach an image element.
export function currentCover(queue, id) {
  const cover = covers[id];
  return cover && (queue?.get(cover.src) || cover.preview);
}

export default function useCover(id, ref) {
  const queue = useContext(CoverContext);
  const [src, setSrc] = useState(() => currentCover(queue, id));
  useEffect(() => {
    const cover = covers[id];
    if (!queue || !cover || !ref.current) return;
    const watch = () => queue.watch(cover.src, setSrc);
    if (typeof IntersectionObserver !== "function") return watch();
    let unsubscribe;
    const observer = new IntersectionObserver(entries => {
      if (entries[entries.length - 1].isIntersecting) {
        unsubscribe ??= watch();
      } else {
        unsubscribe?.();
        unsubscribe = undefined;
      }
    }, { rootMargin: "48px 0px" });
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      unsubscribe?.();
    };
  }, [id, queue, ref]);
  return src;
}
