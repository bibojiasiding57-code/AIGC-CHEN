import { createContext, useContext, useEffect, useState } from "react";
import covers from "../data/covers.json";

export const CoverContext = createContext(null);

// The player uses already downloaded artwork only. Never enlarge a placeholder.
export function currentCover(queue, id) {
  const cover = covers[id];
  return cover && (queue ? queue.get(cover.src) : cover.src);
}

export default function useCover(id, ref) {
  const queue = useContext(CoverContext);
  const [src, setSrc] = useState(() => currentCover(queue, id));
  useEffect(() => {
    const cover = covers[id];
    if (!queue || !cover || !ref.current) return;
    // Scrolling may cancel a full-size upgrade but must not lose the card preview.
    const unlisten = queue.subscribe?.(cover.src, setSrc);
    const watch = () => queue.watch(cover.src, setSrc);
    if (typeof IntersectionObserver !== "function") {
      const unwatch = watch();
      return () => { unwatch(); unlisten?.(); };
    }
    const element = ref.current;
    let unsubscribe;
    const observer = new IntersectionObserver(entries => {
      const near = entries[entries.length - 1].isIntersecting;
      element.toggleAttribute("data-cover-near", near);
      if (near) {
        unsubscribe ??= watch();
      } else {
        unsubscribe?.();
        unsubscribe = undefined;
      }
    }, { rootMargin: "140px 0px" });
    observer.observe(element);
    return () => {
      observer.disconnect();
      unlisten?.();
      element.removeAttribute("data-cover-near");
      unsubscribe?.();
    };
  }, [id, queue, ref]);
  return src;
}
