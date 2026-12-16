import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CoverContext } from "../hooks/useCover";
import covers from "../data/covers.json";
import MediaCard from "./MediaCard";

const project = {
  id: "reel-19", title: "缘字诀", category: "AIGC / PERIOD", year: "2026",
  type: "video", src: "/videos/reel-19.mp4", poster: "/media/works/posters/reel-19.webp", tone: "amber",
};
const cover = covers[project.id];

describe("MediaCard bandwidth ownership", () => {
  let play;
  let pause;
  let load;

  beforeEach(() => {
    play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    load = vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("defers a distant poster but never loads its video on scroll", () => {
    let notify;
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback) { notify = callback; }
      observe() {}
      disconnect() {}
    });
    const stop = vi.fn();
    const queue = { get: vi.fn(), watch: vi.fn(() => stop) };
    const { container } = render(
      <CoverContext.Provider value={queue}><MediaCard project={project} /></CoverContext.Provider>,
    );
    const poster = container.querySelector(".media-card__poster");
    expect(poster).toHaveAttribute("src", cover.preview);
    expect(queue.watch).not.toHaveBeenCalled();
    act(() => notify([{ isIntersecting: true }]));
    expect(queue.watch).toHaveBeenCalledWith(cover.src, expect.any(Function));
    act(() => queue.watch.mock.calls[0][1]("blob:downloaded"));
    expect(poster).toHaveAttribute("src", "blob:downloaded");
    act(() => notify([{ isIntersecting: false }]));
    expect(stop).toHaveBeenCalledOnce();
    expect(container.querySelector("video")).toBeNull();
  });

  it("displays the inline image without starting another request on hover", () => {
    const { container } = render(<MediaCard project={project} />);
    const visual = container.querySelector(".media-card__visual");
    expect(visual).toHaveAttribute("data-video-src", project.src);
    expect(visual.querySelector("img")).toHaveAttribute("src", cover.preview);
    fireEvent.pointerEnter(visual);
    expect(play).not.toHaveBeenCalled();
    expect(container.querySelector("video, .video-loading")).toBeNull();
  });

  it("opens the project from double click and the play button", () => {
    const onOpen = vi.fn();
    const { container } = render(<MediaCard project={project} onOpen={onOpen} />);

    fireEvent.doubleClick(container.querySelector(".media-card__visual"));
    expect(onOpen).toHaveBeenCalledWith(project);
    fireEvent.click(container.querySelector(".media-card__play"));
    expect(onOpen).toHaveBeenCalledTimes(2);
  });
});
