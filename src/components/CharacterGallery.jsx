import { useEffect, useRef, useState } from "react";
import { ArrowsOut, X } from "@phosphor-icons/react";
import { characters } from "../data/portfolio";
import SectionHeading from "./SectionHeading";
import TargetCursor from "./TargetCursor";

export default function CharacterGallery() {
  const [selected, setSelected] = useState(null);
  const sectionRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!selected) return undefined;
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [selected]);

  const close = () => dialogRef.current?.close();

  return (
    <section className="section stage-four-panel section--characters" id="character-visual" aria-label="角色视觉" ref={sectionRef}>
      <SectionHeading eyebrow="06 / CHARACTER VISUAL" title="角色视觉" />
      <TargetCursor scopeRef={sectionRef} cursorColor="#A855F7" cursorColorOnTarget="#9779b3" />
      <div className="character-gallery">
        {characters.map((character) => (
          <article className="character-card" key={character.id}>
            <button
              type="button"
              className="character-gallery__open cursor-target"
              aria-label={`放大查看 ${character.name}`}
              aria-haspopup="dialog"
              onClick={() => setSelected(character)}
            >
              <span className="character-card__image">
                <img
                  src={character.image}
                  alt={`${character.name} — ${character.title}`}
                  loading="lazy"
                  style={{
                    objectPosition: character.position,
                    "--character-zoom": character.zoom ?? 1,
                    "--character-origin": character.origin ?? "50% 50%",
                  }}
                />
              </span>
              <span className="character-gallery__expand" aria-hidden="true"><ArrowsOut /></span>
            </button>
            <div className="character-card__body">
              <p>{character.discipline}</p>
              <h3>{character.name}</h3>
              <span>{character.title}</span>
            </div>
          </article>
        ))}
      </div>
      <dialog
        ref={dialogRef}
        className="character-dialog"
        aria-label={selected ? `${selected.name} — ${selected.title}` : "角色大图"}
        onClose={() => setSelected(null)}
        onClick={(event) => { if (event.target === dialogRef.current) close(); }}
      >
        {selected ? (
          <div className="character-dialog__panel">
            <button type="button" className="character-dialog__close" onClick={close} aria-label="关闭角色大图"><X /></button>
            <img src={selected.image} alt={`${selected.name} — ${selected.title}`} />
            <p>{selected.name}<span>{selected.title}</span></p>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
