import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { projects } from "./data/portfolio";

vi.mock("./components/LaserFlow", () => ({
  default: () => <div data-testid="laser-flow" />,
}));

vi.mock("./components/SplitText", () => ({
  default: ({ tag: Tag = "p", text, className = "", ...props }) => {
    const {
      delay,
      duration,
      ease,
      splitType,
      from,
      to,
      threshold,
      rootMargin,
      textAlign,
      ...elementProps
    } = props;
    return (
      <Tag {...elementProps} className={["split-parent", className].filter(Boolean).join(" ")}>
        {text}
      </Tag>
    );
  },
}));

vi.mock("./components/ClickSpark", () => ({
  default: ({ children }) => <div data-testid="click-spark-root">{children}</div>,
}));

function installExperienceMatchMedia({ desktop, motion }) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query) => ({
      matches: query.includes("min-width") ? desktop : motion,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AIGC-CHEN portfolio", () => {
  it("shows only the two numbered portfolio sections in order", () => {
    const { container } = render(<App />);
    const sections = [...container.querySelectorAll("main > section[id]")];
    expect(sections.map(({ id }) => id)).toEqual(["works", "experience"]);
    expect(sections.map((section) => section.querySelector(".section-heading__eyebrow").textContent)).toEqual([
      "01 / SELECTED WORK", "02 / PLAYGROUND",
    ]);
    for (const section of sections) expect(section).toBeVisible();
    expect(container.querySelector('a[href^="mailto:"]')).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "复制邮箱" })).not.toBeInTheDocument();
    for (const id of ["workflow", "director-demo", "about", "character-visual", "contact"]) {
      expect(container.querySelector(`#${id}`)).not.toBeInTheDocument();
      expect(container.querySelector(`a[href="#${id}"]`)).not.toBeInTheDocument();
    }
  });

  it("groups the films by orientation in their curated order and shows both counts", () => {
    const { container } = render(<App />);
    const groups = container.querySelectorAll("#works .work-group");
    expect(groups).toHaveLength(2);
    expect(screen.getByRole("link", { name: "看竖屏" })).toHaveAttribute("href", `#${groups[1].id}`);
    expect(screen.getByRole("link", { name: "回横屏" })).toHaveAttribute("href", `#${groups[0].id}`);
    const expectedGroups = [
      { orientation: "landscape", title: "横屏作品", count: 19 },
      { orientation: "portrait", title: "竖屏作品", count: 5 },
    ];
    expectedGroups.forEach(({ orientation, title, count }, index) => {
      const group = groups[index];
      const header = within(group.querySelector(".work-group__heading"));
      expect(header.getByRole("heading", { name: title })).toBeVisible();
      expect(header.getByText(`${count} 部`)).toBeVisible();
      const cards = [...group.querySelectorAll(".media-card")];
      expect(cards).toHaveLength(count);
      expect(cards.map((card) => card.dataset.projectId)).toEqual(
        projects.filter((project) => project.orientation === orientation).map(({ id }) => id),
      );
    });
    expect(groups[0].querySelector(".media-card")).toHaveAttribute("data-project-id", "reel-07");
    expect(groups[0].querySelectorAll(".media-card")[17]).toHaveAttribute("data-project-id", "test-success");
  });

  it("places selected works directly after the hero and scrolls to both navigation targets", () => {
    const { container } = render(<App />);
    expect(container.querySelector("main > section + .category-line + section")).toHaveAttribute("id", "works");
    expect(screen.queryByText("编导能力")).not.toBeInTheDocument();
    for (const name of ["精选作品", "互动体验"]) {
      const section = screen.getByRole("region", { name });
      const scrollIntoView = vi.fn();
      section.scrollIntoView = scrollIntoView;
      fireEvent.click(screen.getByRole("link", { name }));
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });
    }
  });

  it("mounts the global click effect and the selected project grid", () => {
    const { container } = render(<App />);
    const sparkRoot = screen.getByTestId("click-spark-root");
    const projectGrid = container.querySelector(".section--works");

    expect(sparkRoot.querySelector("main.site-shell")).toBeInTheDocument();
    expect(projectGrid.querySelectorAll(".project-grid > .media-card")).toHaveLength(24);
    expect(container.querySelector(".border-glow-card")).not.toBeInTheDocument();
    expect(container.querySelector(".bento-grid")).not.toBeInTheDocument();
  });

  it("opens 戏中人 from its poster in the hero", () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal() {
      this.open = true;
    });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const { container } = render(<App />);
    expect(container.querySelector(".hero video")).toBeNull();
    const hero = within(container.querySelector(".hero"));
    expect(hero.getByAltText("戏中人作品封面")).toHaveAttribute("src", "/media/works/posters/reel-07-preview.webp");
    fireEvent.click(hero.getByRole("button", { name: "播放戏中人作品" }));
    expect(screen.getByRole("dialog", { name: "戏中人 大尺寸播放器" })).toBeVisible();
    expect(screen.getByLabelText("戏中人 大尺寸视频")).toHaveAttribute("src", "/videos/reel-07.mp4");
    expect(screen.queryByRole("link", { name: "SCROLL" })).not.toBeInTheDocument();
  });

  it("links the main navigation to the two remaining sections", () => {
    render(<App />);
    const links = [...screen.getByRole("navigation", { name: "主导航" }).querySelectorAll("a")];
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["精选作品", "#works"], ["互动体验", "#experience"],
    ]);
  });

  it("uses the Saber poster in the experience and preserves the right magazine cards", () => {
    render(<App />);

    const stage = screen.getByTestId("experience-stage");
    const poster = within(stage).getByAltText("EX saber！作品封面");
    expect(poster).toHaveAttribute("src", "/media/works/posters/test-success.webp");
    expect(poster).toHaveAttribute("loading", "lazy");
    expect(poster.parentElement).toHaveAttribute("data-reveal-media");
    expect(stage.querySelector("video")).toBeNull();

    expect(screen.getByAltText("红黑时尚编辑视觉")).toHaveAttribute(
      "src",
      "/media/fashion-editorial.jpg",
    );
    expect(screen.getByAltText("赛博角色编辑视觉")).toHaveAttribute(
      "src",
      "/media/cyber-editorial.jpg",
    );
  });

  it("shows all 24 films with the correct posters and defers every card's video request", () => {
    const { container } = render(<App />);
    expect(screen.getByText("24 PROJECTS / 2026")).toBeVisible();
    const cards = [...container.querySelectorAll("#works .media-card")];
    const reelIds = Array.from({ length: 23 }, (_, index) => "reel-" + String(index + 1).padStart(2, "0"));
    expect(new Set(cards.map((card) => card.dataset.projectId))).toEqual(new Set(["test-success", ...reelIds]));
    for (const card of cards) {
      const project = projects.find(({ id }) => id === card.dataset.projectId);
      expect(card.querySelector("h3").textContent).toBe(project.title);
      const poster = card.querySelector("video");
      expect(poster).toHaveAttribute("poster", project.poster);
      expect(poster).toHaveAttribute("preload", "none");
      expect(poster).not.toHaveAttribute("src");
      expect(poster.querySelector("source[src]")).toBeNull();
      expect(card.querySelector(".media-card__visual")).toHaveAttribute("data-video-src", project.src);
    }
  });

  it("closes a landscape film and plays a newly selected portrait film in the same dialog", () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function () { this.open = true; });
    HTMLDialogElement.prototype.close = vi.fn(function () {
      this.open = false;
      this.dispatchEvent(new Event("close"));
    });
    const { container } = render(<App />);
    const dialog = container.querySelector("#works dialog");
    for (const orientation of ["landscape", "portrait"]) {
      const project = projects.find((item) => item.orientation === orientation && item.id !== "test-success");
      const card = container.querySelector(`[data-project-id="${project.id}"]`);
      fireEvent.click(within(card).getByRole("button", { name: `大尺寸播放 ${project.title}` }));
      expect(screen.getByRole("dialog", { name: `${project.title} 大尺寸播放器` })).toBe(dialog);
      expect(dialog).toHaveAttribute("data-orientation", orientation);
      const player = dialog.querySelector("video");
      expect(player).toHaveAttribute("src", project.src);
      expect(player).toHaveAttribute("poster", project.poster);
      expect(player).toHaveAttribute("controls");
      expect(container.querySelectorAll("#works video[src]")).toHaveLength(1);
      fireEvent.click(within(dialog).getByRole("button", { name: "关闭大尺寸播放器" }));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(container.querySelector("#works video[src]")).toBeNull();
    }
  });

  it("keeps the Saber card source-free and opens it in the existing dialog", () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal() {
      this.open = true;
    });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const { container } = render(<App />);
    const card = container.querySelector('.project-grid > [data-project-id="test-success"]');
    const visual = card.querySelector(".media-card__visual");
    const video = card.querySelector("video");

    expect(card.querySelector("h3").textContent).toBe("EX  saber！");
    expect(visual).toHaveAttribute("data-video-src", "/videos/test-success.mp4");
    expect(video).not.toHaveAttribute("src");
    expect(video).toHaveAttribute("preload", "none");
    expect(video).toHaveAttribute("poster", "/media/works/posters/test-success.webp");
    expect(card.querySelector(".media-card__play")).toHaveAccessibleName("大尺寸播放 EX saber！");

    fireEvent.click(card.querySelector(".media-card__play"));
    const dialog = screen.getByRole("dialog", { name: "EX saber！ 大尺寸播放器" });
    const dialogVideo = screen.getByLabelText("EX saber！ 大尺寸视频");
    expect(dialog).toBeVisible();
    expect(dialogVideo).toHaveAttribute("src", "/videos/test-success.mp4");
    expect(dialogVideo).toHaveAttribute("controls");
  });

  it("opens the large player when a work visual is double clicked", () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal() {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const { container } = render(<App />);

    fireEvent.doubleClick(container.querySelector(".project-grid .media-card__visual"));
    expect(screen.getByRole("dialog", { name: "戏中人 大尺寸播放器" })).toBeVisible();
  });

  it("preserves the animated hero title semantics", () => {
    render(<App />);
    const heading = screen.getByRole("heading", { level: 1, name: "AIGC-CHEN" });
    expect(heading).toHaveAttribute("id", "hero-title");
    expect(heading).toHaveClass("hero__title", "split-parent");
  });

  it("defers nearby experience images and the laser until the open film is closed", async () => {
    installExperienceMatchMedia({ desktop: true, motion: true });
    HTMLDialogElement.prototype.showModal = vi.fn(function () { this.open = true; });
    HTMLDialogElement.prototype.close = vi.fn(function () {
      this.open = false;
      this.dispatchEvent(new Event("close"));
    });
    let stageObserver;
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback, options) {
        this.callback = callback;
        this.options = options;
      }
      observe(target) {
        if (target.classList.contains("experience-stage")) stageObserver = this;
      }
      disconnect = vi.fn();
    });
    render(<App />);
    const stage = screen.getByTestId("experience-stage");
    expect(stageObserver.options.rootMargin).toBe("240px 0px");
    const intersect = (isIntersecting) => act(() => stageObserver.callback([{ target: stage, isIntersecting }]));
    intersect(false);
    expect(stage.querySelector("img")).toBeNull();
    expect(stage.querySelector(".experience-stage__laser")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "播放戏中人作品" }));
    intersect(true);
    expect(screen.getByLabelText("戏中人 大尺寸视频")).toHaveAttribute("src", "/videos/reel-07.mp4");
    expect(stage.querySelector("img")).toBeNull();
    expect(stage.querySelector(".experience-stage__laser")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "关闭大尺寸播放器" }));
    const poster = within(stage).getByAltText("EX saber！作品封面");
    const laser = await within(stage).findByTestId("laser-flow");
    expect(stageObserver.disconnect).toHaveBeenCalledOnce();
    intersect(false);
    expect(within(stage).getByAltText("EX saber！作品封面")).toBe(poster);
    expect(within(stage).getByTestId("laser-flow")).toBe(laser);
  });

  it("loads LaserFlow on desktop when motion is allowed", async () => {
    installExperienceMatchMedia({ desktop: true, motion: true });
    render(<App />);
    expect(await screen.findByTestId("laser-flow")).toBeVisible();
  });

  it.each([
    { desktop: false, motion: true },
    { desktop: true, motion: false },
  ])("does not load LaserFlow for lightweight mode", async (matches) => {
    installExperienceMatchMedia(matches);
    render(<App />);
    expect(screen.queryByTestId("laser-flow")).not.toBeInTheDocument();
  });

  it("retains the portfolio headings for works and experience", () => {
    render(<App />);
    for (const name of ["精选作品", "互动体验"]) {
      expect(screen.getByRole("heading", { name })).toBeVisible();
    }
  });

  it("switches the interactive mood", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /柔光/ }));
    expect(screen.getByTestId("experience-stage").dataset.mood).toBe("soft");
  });

  it("marks the selected mood button as pressed", () => {
    render(<App />);
    const button = screen.getByRole("button", { name: /脉冲/ });
    fireEvent.click(button);
    expect(button.getAttribute("aria-pressed")).toBe("true");
  });

  it("updates local reveal coordinates and clears them on leave", () => {
    let nextFrame;
    vi.stubGlobal("requestAnimationFrame", (callback) => {
      nextFrame = callback;
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    vi.stubGlobal("PointerEvent", MouseEvent);

    render(<App />);
    const stage = screen.getByTestId("experience-stage");
    const media = screen.getAllByTestId("reveal-media");

    media.forEach((node, index) => {
      vi.spyOn(node, "getBoundingClientRect").mockReturnValue({
        left: 20 + index * 10,
        top: 30 + index * 10,
        right: 320,
        bottom: 330,
        width: 300,
        height: 300,
        x: 20,
        y: 30,
        toJSON: () => ({}),
      });
    });

    fireEvent.pointerMove(stage, { clientX: 180, clientY: 210 });
    act(() => nextFrame(16));

    expect(media[0].style.getPropertyValue("--reveal-x")).toBe("160px");
    expect(media[0].style.getPropertyValue("--reveal-y")).toBe("180px");
    expect(media[0]).toHaveAttribute("data-reveal-active", "true");

    fireEvent.pointerLeave(stage);
    expect(media[0]).not.toHaveAttribute("data-reveal-active");
    expect(media[0].style.getPropertyValue("--reveal-x")).toBe("-9999px");
  });

  it("cancels pending reveal work when the pointer leaves", () => {
    let nextFrame;
    const cancelAnimationFrame = vi.fn();
    vi.stubGlobal("requestAnimationFrame", (callback) => {
      nextFrame = callback;
      return 7;
    });
    vi.stubGlobal("cancelAnimationFrame", cancelAnimationFrame);
    vi.stubGlobal("PointerEvent", MouseEvent);

    render(<App />);
    const stage = screen.getByTestId("experience-stage");
    const media = screen.getAllByTestId("reveal-media");

    fireEvent.pointerMove(stage, { clientX: 180, clientY: 210 });
    fireEvent.pointerLeave(stage);

    expect(cancelAnimationFrame).toHaveBeenCalledWith(7);

    act(() => nextFrame(16));
    expect(media[0]).not.toHaveAttribute("data-reveal-active");
    expect(media[0].style.getPropertyValue("--reveal-x")).toBe("-9999px");
  });

  it("keeps all three interactive layers static with no background video requests", () => {
    const { container } = render(<App />);
    const stage = screen.getByTestId("experience-stage");
    expect(stage.querySelectorAll(".experience-stage__media img")).toHaveLength(3);
    expect(container.querySelector("video[src], video source[src]")).toBeNull();
  });
});
