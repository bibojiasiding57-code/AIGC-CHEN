import { useEffect, useRef, useState } from "react";
import { X } from "@phosphor-icons/react";

export default function WorksVideoDialog({ project, onClose }) {
  const dialogRef = useRef(null);
  const videoRef = useRef(null);
  const [status, setStatus] = useState(null);

  const startPlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.error) video.load();
    video.play()?.catch?.((error) => {
      if (error.name === "NotAllowedError" && videoRef.current === video) setStatus("blocked");
    });
  };

  const requestClose = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    else onClose?.();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    setStatus(null);
    if (!dialog) return undefined;

    if (!project) {
      if (dialog.open) dialog.close();
      return undefined;
    }

    if (!dialog.open) dialog.showModal();
    startPlayback();
  }, [project?.src]);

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
              onWaiting={() => setStatus("waiting")}
              onPlaying={() => setStatus(null)}
              onCanPlay={() => setStatus(current => current === "waiting" ? null : current)}
              onPause={() => setStatus(current => current === "waiting" ? null : current)}
              onError={() => setStatus("error")}
              muted
              loop
              playsInline
              webkit-playsinline="true"
              preload="auto"
              aria-label={`${project.title} 大尺寸视频`}
            />
            {status && (
              <div className="works-dialog__buffer">
                {status === "waiting" ? (
                  <span role="status">正在加载原画…</span>
                ) : (
                  <button type="button" onClick={startPlayback}>
                    {status === "error" ? "重新加载" : "播放原画"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
