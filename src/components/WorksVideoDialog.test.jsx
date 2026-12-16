import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WorksVideoDialog from "./WorksVideoDialog";
import { secondsAhead } from "../hooks/usePlaybackBuffer";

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
    vi.useRealTimers();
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
    expect(modal).toHaveAttribute("autoplay");
    expect(modal.load).not.toHaveBeenCalled();
    expect(container.querySelectorAll("video[src]")).toHaveLength(1);
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("stops the only network request and cancels buffering on close", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    const { container } = renderDialog(onClose);
    const video = container.querySelector("video");

    fireEvent.click(container.querySelector(".works-dialog__header button"));
    expect(container.querySelector(".works-dialog__video")).not.toHaveAttribute("src");
    expect(video.pause).toHaveBeenCalled();
    expect(video.load).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  function runToStall() {
    vi.useFakeTimers();
    const { container } = renderDialog();
    const video = container.querySelector("video");
    let end = 1.1;
    video.currentTime = 1;
    Object.defineProperties(video, {
      paused: { value: false, configurable: true },
      duration: { value: 10, configurable: true },
      buffered: { value: { length: 1, start: () => 0, end: () => end }, configurable: true },
    });
    fireEvent.playing(video);
    fireEvent.waiting(video);
    return { video, loadTo(t) { end = t; fireEvent.progress(video); } };
  }

  it("ignores brief stalls, then waits for a continuous buffer without replacing the source", () => {
    const { video, loadTo } = runToStall();
    act(() => vi.advanceTimersByTime(200));
    fireEvent.playing(video);
    act(() => vi.advanceTimersByTime(500));
    expect(video.pause).not.toHaveBeenCalled();
    fireEvent.waiting(video);
    act(() => vi.advanceTimersByTime(500));
    expect(video.pause).toHaveBeenCalledOnce();
    loadTo(3.5);
    expect(video.play).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("2.5 秒");
    loadTo(4.1);
    expect(video.play).toHaveBeenCalledOnce();
    expect(video).toHaveAttribute("src", project.src);
    expect(video.load).not.toHaveBeenCalled();
  });

  it("resumes immediately when requested and cancels the pending timer", () => {
    const { video } = runToStall();
    act(() => vi.advanceTimersByTime(500));
    fireEvent.click(screen.getByRole("button", { name: "立即播放" }));
    act(() => vi.advanceTimersByTime(9000));
    expect(video.play).toHaveBeenCalledOnce();
  });

  it("does not stay paused if the browser stops downloading", () => {
    const { video } = runToStall();
    act(() => vi.advanceTimersByTime(9000));
    expect(video.play).toHaveBeenCalledOnce();
  });

  it("does not count buffered data beyond a seek gap", () => {
    const buffered = { length: 2, start: i => [0, 7][i], end: i => [3, 9][i] };
    expect(secondsAhead({ currentTime: 1, buffered })).toBe(2);
    expect(secondsAhead({ currentTime: 4, buffered })).toBe(0);
  });
});
