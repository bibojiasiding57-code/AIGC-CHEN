import { useRef } from "react";
import { ArrowUpRight, Play } from "@phosphor-icons/react";
import useNearViewport from "../hooks/useNearViewport";
import DirectorNote from "./DirectorNote";

export default function MediaCard({ project, featured = false, onOpen, statement }) {
  const openProject = () => onOpen?.(project);
  const cardRef = useRef(null);
  const nearViewport = useNearViewport(cardRef, 160);

  return (
    <article
      ref={cardRef}
      className={`media-card media-card--${project.tone}${featured ? " media-card--featured" : ""}`}
      data-reveal
      data-project-id={project.id}
    >
      <div className="media-card__topline">
        <span>{project.year}</span>
        <span className="media-card__category">{project.category}</span>
      </div>

      <div
        className="media-card__visual"
        data-video-src={project.src}
        onClick={openProject}
        onDoubleClick={openProject}
      >
        <video
          className="media-card__poster"
          poster={nearViewport ? project.poster : undefined}
          preload="none"
          muted
          loop
          playsInline
          webkit-playsinline="true"
          aria-label={`${project.title} 项目封面`}
        />
        {project.type === "video" ? (
          <button
            className="media-card__play"
            type="button"
            aria-label={`大尺寸播放 ${project.title}`}
            onClick={(event) => {
              event.stopPropagation();
              openProject();
            }}
            onDoubleClick={(event) => event.stopPropagation()}
          >
            <Play weight="fill" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="media-card__footer">
        <h3>{project.title}</h3>
        <button type="button" className="media-card__arrow" onClick={openProject} aria-label={`打开 ${project.title}`}>
          <ArrowUpRight aria-hidden="true" />
        </button>
      </div>
      {statement ? <DirectorNote projectId={project.id} statement={statement} /> : null}
    </article>
  );
}
