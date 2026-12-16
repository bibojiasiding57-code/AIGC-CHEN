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
});
