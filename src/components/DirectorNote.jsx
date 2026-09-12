import { useLayoutEffect, useRef, useState } from "react";
import { CaretDown } from "@phosphor-icons/react";

export default function DirectorNote({ projectId, statement }) {
  const [expanded, setExpanded] = useState(false);
  const [height, setHeight] = useState(0);
  const contentRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = `director-note-${projectId}`;

  useLayoutEffect(() => {
    const content = contentRef.current;
    const measure = () => setHeight(content.getBoundingClientRect().height);
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    setExpanded((value) => !value);
    buttonRef.current.closest(".media-card")?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="director-note">
      <button
        ref={buttonRef}
        type="button"
        className="director-note__toggle"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={toggle}
      >
        <strong>导演阐述</strong>
        <span>{expanded ? "收起" : "阅读阐述"}<CaretDown aria-hidden="true" /></span>
      </button>
      <div
        id={panelId}
        className="director-note__panel"
        style={{ height: expanded ? height : 0 }}
        aria-hidden={!expanded}
        inert={!expanded}
      >
        <dl ref={contentRef} className="director-note__content">
          {Object.entries(statement).map(([label, text]) => (
            <div key={label}><dt>{label}</dt><dd>{text}</dd></div>
          ))}
        </dl>
      </div>
    </div>
  );
}
