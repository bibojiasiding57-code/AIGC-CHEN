import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WorksVideoDialog from "./WorksVideoDialog";

const project = {
  id: "avatr-ad",
  title: "Avatr Ad",
  category: "AI FILM / AUTOMOTIVE",
  year: "2026",
  type: "video",
  src: "/videos/avatr-ad.mp4",
  poster: "/media/works/posters/avatr-ad.webp",
  tone: "amber",
};

describe("WorksVideoDialog", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal() {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function close() {
      this.open = false;
      this.dispatchEvent(new Event("close"));
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  function renderDialog(onClose = vi.fn()) {
    return render(<WorksVideoDialog project={project} onClose={onClose} />);
  }

  function fail(video, code = 2) {
    Object.defineProperty(video, "error", { configurable: true, value: { code } });
    video.load.mockImplementation(() => {
      Object.defineProperty(video, "error", { configurable: true, value: null });
      video.currentTime = 0;
    });
    fireEvent.error(video);
  }

  it("lets the native player start one original source without restarting the load", () => {
    const { container } = renderDialog();
    const modal = container.querySelector(".works-dialog__video");

    expect(modal).toHaveAttribute("src", project.src);
    expect(modal).toHaveAttribute("controls");
    expect(modal).toHaveAttribute("preload", "auto");
    expect(modal.play).toHaveBeenCalledOnce();
    expect(modal.load).not.toHaveBeenCalled();
    expect(container.querySelectorAll("video[src]")).toHaveLength(1);
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("stops the only network request and cancels buffering on close", () => {
    const onClose = vi.fn();
    const { container } = renderDialog(onClose);
    const video = container.querySelector("video");

    fireEvent.click(container.querySelector(".works-dialog__header button"));
    expect(container.querySelector(".works-dialog__video")).not.toHaveAttribute("src");
    expect(video.pause).toHaveBeenCalled();
    expect(video.load).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("leaves native playback running through stalls with no extra wait or reload", () => {
    const { container } = renderDialog();
    const video = container.querySelector("video");
    fireEvent.playing(video);
    video.currentTime = 1.5;
    for (let i = 0; i < 3; i++) {
      fireEvent.waiting(video);
      expect(screen.getByRole("status")).toHaveTextContent("正在加载原画");
      fireEvent.canPlay(video);
      expect(screen.queryByRole("status")).toBeNull();
      fireEvent.playing(video);
    }
    expect(video.pause).not.toHaveBeenCalled();
    expect(video.play).toHaveBeenCalledOnce();
    expect(video.load).not.toHaveBeenCalled();
    expect(video.currentTime).toBe(1.5);
    expect(video).toHaveAttribute("src", project.src);
  });

  it("displays the real buffered prefix only while waiting without counting gaps after a seek", () => {
    const {container} = renderDialog();
    const video = container.querySelector("video");
    Object.defineProperties(video, {
      duration:{value:10},
      buffered:{value:{length:2, start:i=>[0,8][i], end:i=>[2.5,10][i]}, configurable:true},
    });
    fireEvent.waiting(video);
    expect(screen.getByRole("status")).toHaveTextContent("已缓冲至 25%");
    video.currentTime = 7;
    fireEvent.seeking(video);
    expect(screen.getByRole("status")).not.toHaveTextContent("%");
    video.currentTime = 1;
    fireEvent.seeking(video);
    expect(screen.getByRole("status")).toHaveTextContent("已缓冲至 25%");
    Object.defineProperty(video, "buffered", {value:{length:1, start:()=>8, end:()=>10}});
    fireEvent.progress(video);
    expect(screen.getByRole("status")).not.toHaveTextContent("%");
    fireEvent.playing(video);
    expect(screen.queryByRole("status")).toBeNull();
    expect(video.pause).not.toHaveBeenCalled();
    expect(video.load).not.toHaveBeenCalled();
  });

  it("respects a user pause when the network recovers", () => {
    const { container } = renderDialog();
    const video = container.querySelector("video");
    fireEvent.waiting(video);
    fireEvent.pause(video);
    fireEvent.canPlay(video);
    fireEvent.canPlayThrough(video);
    expect(screen.queryByRole("status")).toBeNull();
    expect(video.play).toHaveBeenCalledOnce();
  });

  it("recovers once from a network error and seeks before restarting playback", () => {
    const { container } = renderDialog();
    const video = container.querySelector("video");
    video.currentTime = 4.25;
    fail(video);
    expect(video.load).toHaveBeenCalledOnce();
    expect(video.play).toHaveBeenCalledOnce();
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(4.25);
    expect(video.play).toHaveBeenCalledTimes(2);
    video.currentTime = 6;
    fail(video);
    expect(video.load).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "重新加载" }));
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(6);
    expect(video.play).toHaveBeenCalledTimes(3);
  });

  it("can recover a later independent outage after playback actually advances", () => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(1000);
    const { container } = renderDialog();
    const video = container.querySelector("video");
    video.currentTime = 1.25;
    fail(video);
    fireEvent.loadedMetadata(video);
    fireEvent.playing(video);
    clock.mockReturnValue(55000);
    video.currentTime = 3.75;
    fail(video);
    expect(video.load).toHaveBeenCalledTimes(2);
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(3.75);
    clock.mockReturnValue(111000);
    fail(video);
    expect(video.load).toHaveBeenCalledTimes(2);
  });

  it("keeps the seek target if the automatic attempt fails before metadata arrives", () => {
    const { container } = renderDialog();
    const video = container.querySelector("video");
    video.currentTime = 7.5;
    fail(video);
    fail(video);
    fireEvent.waiting(video);
    expect(video.load).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "重新加载" }));
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(7.5);
    expect(video.load).toHaveBeenCalledTimes(2);
  });

  it.each([1, 3, 4])("does not retry non-network media error %i automatically", (code) => {
    const { container } = renderDialog();
    const video = container.querySelector("video");
    fail(video, code);
    fireEvent(window, new Event("online"));
    expect(video.load).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "重新加载" })).toBeVisible();
  });

  it("does not restart a paused film when a fatal network error arrives", () => {
    const { container } = renderDialog();
    const video = container.querySelector("video");
    fireEvent.pause(video);
    fail(video);
    fireEvent(window, new Event("online"));
    expect(video.load).not.toHaveBeenCalled();
    expect(video.play).toHaveBeenCalledOnce();
  });

  it("retries on reconnect only once, respecting a pause before metadata", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const { container } = renderDialog();
    const video = container.querySelector("video");
    video.currentTime = 2;
    fail(video);
    expect(video.load).not.toHaveBeenCalled();
    fireEvent(window, new Event("online"));
    fireEvent(window, new Event("online"));
    expect(video.load).toHaveBeenCalledOnce();
    fireEvent.pause(video);
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(2);
    expect(video.play).toHaveBeenCalledOnce();
  });

  it.each(["close", "switch", "unmount"])("cancels offline recovery on %s", action => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const { container, rerender, unmount } = renderDialog();
    const video = container.querySelector("video");
    fail(video);
    if (action === "close") fireEvent.click(container.querySelector(".works-dialog__header button"));
    if (action === "switch") rerender(<WorksVideoDialog project={{ ...project, id: "next", src: "/next.mp4" }} />);
    if (action === "unmount") unmount();
    video.load.mockClear();
    video.play.mockClear();
    fireEvent(window, new Event("online"));
    fireEvent.loadedMetadata(video);
    expect(video.load).not.toHaveBeenCalled();
    expect(video.play).not.toHaveBeenCalled();
  });
});
