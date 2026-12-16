import { useEffect, useRef } from "react";
import { X } from "@phosphor-icons/react";
import usePlaybackBuffer from "../hooks/usePlaybackBuffer";

export default function WorksVideoDialog({ project, onClose }) {
  const dialogRef = useRef(null);
  const videoRef = useRef(null);
  const { status, resume } = usePlaybackBuffer(videoRef, project?.src);

  const requestClose = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    else onClose?.();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (!project) {
      if (dialog.open) dialog.close();
      return undefined;
    }

    if (!dialog.open) dialog.showModal();
  }, [project]);

  return (
    <dialog
      ref={dialogRef}
      className="works-dialog"
      data-orientation={project?.orientation}
      aria-label={project ? `${project.title} 大尺寸播放器` : "作品大尺寸播放器"}
      onClose={() => {
        const video = videoRef.current;
        if (video?.hasAttribute("src")) {
          video.pause();
          video.removeAttribute("src");
          video.load();
        }
        onClose?.();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) requestClose();
      }}
    >
      {project ? (
        <div className="works-dialog__panel">
          <div className="works-dialog__header">
            <div>
              <p>{project.category}</p>
              <h2 id="works-dialog-title">{project.title}</h2>
            </div>
            <button type="button" onClick={requestClose} aria-label="关闭大尺寸播放器">
              <X aria-hidden="true" />
            </button>
          </div>
          <div className="works-dialog__media">
            <video
              key={project.id}
              ref={videoRef}
              src={project.src}
              className="works-dialog__video"
              poster={project.poster}
              controls={true}
              autoPlay
              muted
              loop
              playsInline
              webkit-playsinline="true"
              preload="auto"
              aria-label={`${project.title} 大尺寸视频`}
            />
            {status && (
              <div className="works-dialog__buffer">
                <span role="status">{status.message}</span>
                {status.action && <button type="button" onClick={resume}>{status.action}</button>}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
