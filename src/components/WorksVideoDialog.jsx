import { useEffect, useRef, useState } from "react";
import { X } from "@phosphor-icons/react";

export default function WorksVideoDialog({ project, onClose }) {
  const dialogRef = useRef(null);
  const videoRef = useRef(null);
  const sessionRef = useRef(null);
  const [status, setStatus] = useState(null);
  const [buffered, setBuffered] = useState(0);

  // Show the continuous playable prefix, never a timer or an estimate based
  // on bitrate. A seek to an isolated later range must not imply completion.
  const showProgress = video => {
    const ranges = video.buffered;
    if (!ranges.length || ranges.start(0) > 0.05 || !(video.duration > 0) ||
        video.currentTime > ranges.end(0) + 0.05) return setBuffered(0);
    setBuffered(Math.min(100, Math.floor(100 * ranges.end(0) / video.duration)));
  };

  const startPlayback = () => {
    const session = sessionRef.current;
    if (!session) return;
    session.wantsPlay = true;
    if (session.position !== null) return session.reload();
    session.video.play()?.catch?.((error) => {
      if (error.name === "NotAllowedError" && sessionRef.current === session && session.position === null) {
        session.wantsPlay = false;
        setStatus("blocked");
      }
    });
  };

  const handleError = ({ currentTarget: video }) => {
    const session = sessionRef.current;
    if (session?.video !== video || !video.error) return;
    const now = Date.now();
    const previous = session.recovery;
    // A later interruption after genuine playback progress is a new outage.
    // Never loop on an immediate failure or reload for an ordinary stall.
    const recovered = !previous || (session.position === null &&
      now - previous.at >= 30000 && video.currentTime >= previous.position + 0.4);
    // A failed reload may report time zero. Keep the original seek target.
    session.position ??= video.currentTime;
    setStatus("error");
    if (video.error.code !== 2 /* MEDIA_ERR_NETWORK */ || !recovered || !session.wantsPlay) return;
    session.recovery = { at: now, position: session.position };
    if (navigator.onLine === false) window.addEventListener("online", session.reload, { once: true });
    else session.reload();
  };

  const restorePosition = ({ currentTarget: video }) => {
    const session = sessionRef.current;
    if (session?.video !== video || session.position === null || video.error) return;
    if (session.position > 0) video.currentTime = session.position;
    session.position = null;
    if (session.wantsPlay) startPlayback();
  };

  const requestClose = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    else onClose?.();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    setStatus(null);
    setBuffered(0);
    if (!dialog) return undefined;

    if (!project) {
      if (dialog.open) dialog.close();
      return undefined;
    }

    if (!dialog.open) dialog.showModal();
    const session = {
      video: videoRef.current,
      position: null,
      recovery: null,
      wantsPlay: true,
      reload() {
        window.removeEventListener("online", session.reload);
        if (sessionRef.current !== session || !dialog.open || !session.wantsPlay) return;
        setStatus("waiting");
        setBuffered(0);
        // A stalled request may have outlived the worker that timed it.
        // Send the slow-link hint before the new request, without delaying play.
        if (session.recovery) navigator.serviceWorker?.controller?.postMessage({ type:"film-slow-start" });
        session.video.load();
      },
      dispose() {
        window.removeEventListener("online", session.reload);
        navigator.serviceWorker?.controller?.postMessage({ type: "film-close", path: project.src });
        if (sessionRef.current === session) sessionRef.current = null;
      },
    };
    sessionRef.current = session;
    startPlayback();
    return session.dispose;
  }, [project?.id, project?.src]);

  return (
    <dialog
      ref={dialogRef}
      className="works-dialog"
      data-orientation={project?.orientation}
      aria-label={project ? `${project.title} 大尺寸播放器` : "作品大尺寸播放器"}
      onClose={() => {
        sessionRef.current?.dispose();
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
              onWaiting={({currentTarget}) => {
                showProgress(currentTarget);
                setStatus(current => current === "error" ? current : "waiting");
              }}
              onProgress={({currentTarget}) => {
                if (status === "waiting") showProgress(currentTarget);
              }}
              onSeeking={({currentTarget}) => {
                if (status === "waiting") showProgress(currentTarget);
              }}
              onLoadedMetadata={restorePosition}
              onPlay={() => {
                if (sessionRef.current) sessionRef.current.wantsPlay = true;
              }}
              onPlaying={() => setStatus(null)}
              onCanPlay={() => setStatus(current => current === "waiting" ? null : current)}
              onPause={() => {
                if (sessionRef.current) sessionRef.current.wantsPlay = false;
                setStatus(current => current === "waiting" ? null : current);
              }}
              onError={handleError}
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
                  <span role="status">正在加载原画…{buffered > 0 && <span aria-hidden="true"> 已缓冲至 {buffered}%</span>}</span>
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
