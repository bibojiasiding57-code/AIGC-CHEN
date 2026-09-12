import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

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

vi.mock("./components/TargetCursor", () => ({
  default: () => <span data-testid="target-cursor" />,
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
  it("places stage four sections in order and connects the new text sections to navigation", () => {
    const { container } = render(<App />);
    expect([...container.querySelectorAll("main > section[id]")].map(s => s.id)).toEqual([
      "workflow", "works", "director-demo", "experience", "about", "character-visual", "contact",
    ]);
    expect([...container.querySelectorAll("main > section > .section-heading > .section-heading__eyebrow")].map(p => p.textContent)).toEqual([
      "01 / DIRECTOR'S WORKFLOW", "02 / SELECTED WORK", "03 / IF I WERE THE DIRECTOR", "04 / PLAYGROUND",
      "05 / ABOUT", "06 / CHARACTER VISUAL", "07 / CONTACT",
    ]);
    const demo = container.querySelector("#director-demo");
    expect([...demo.querySelectorAll(".director-demo-card h3")].map(h => h.textContent)).toEqual(["汽车", "美妆", "数码3C"]);
    expect(demo.querySelectorAll("li")).toHaveLength(9);
    expect(demo.querySelectorAll("em")).toHaveLength(9);
    expect(demo.querySelectorAll("img, video")).toHaveLength(0);
    const about = container.querySelector("#about");
    expect(about.querySelectorAll(".about-copy > p")).toHaveLength(4);
    expect(about.querySelector(".about-copy > p:first-child strong")).toBeInTheDocument();
    expect(about.querySelectorAll("img, video")).toHaveLength(0);
    for (const [label, target] of [["创作演示", demo], ["关于我", about]]) {
      target.scrollIntoView = vi.fn();
      fireEvent.click(screen.getByRole("link", { name: label }));
      expect(target.scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });
    }
  });

  it("opens the selected original character image and removes the enlarged image after closing", () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function () { this.open = true; });
    HTMLDialogElement.prototype.close = vi.fn(function () {
      this.open = false;
      this.dispatchEvent(new Event("close"));
    });
    const { container } = render(<App />);
    const gallery = container.querySelector("#character-visual");
    expect(gallery).toBeInTheDocument();
    expect(gallery.querySelectorAll(".character-gallery img")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "放大查看 Neo-Youth Icon" }));
    expect(screen.getByRole("dialog", { name: "Neo-Youth Icon — 新世代青春图鉴" })).toBeVisible();
    expect(gallery.querySelector("dialog img")).toHaveAttribute("src", "/media/character-sailor.jpg");
    fireEvent.click(screen.getByRole("button", { name: "关闭角色大图" }));
    expect(gallery.querySelector("dialog img")).toBeNull();
    expect(gallery.querySelectorAll("img")).toHaveLength(6);
  });

  it("groups all works and independently toggles ten ID-bound director statements without changing media sources", () => {
    const { container } = render(<App />);
    const groups = [...container.querySelectorAll(".work-group")];
    expect(groups.map((group) => group.querySelector("h3").textContent)).toEqual([
      "品牌商业短片", "剧情与情感叙事", "风格化与实验",
    ]);
    expect(groups.map((group) => group.querySelectorAll(".media-card").length)).toEqual([7, 3, 6]);
    expect(container.querySelectorAll(".director-note")).toHaveLength(10);
    expect(groups[2].querySelectorAll(".director-note")).toHaveLength(0);
    const avatr = container.querySelector('[data-project-id="avatr-ad"]');
    const button = avatr.querySelector(".director-note__toggle");
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(panel).toHaveAttribute("inert");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(button).toHaveTextContent("收起");
    expect(panel).not.toHaveAttribute("inert");
    expect([...panel.querySelectorAll("dt")].map((node) => node.textContent)).toEqual([
      "选题与目标", "创意与前3秒钩子", "叙事与镜头结构", "我的角色",
    ]);
    expect(panel).toHaveTextContent("为阿维塔打造去硬广化的品牌TVC");
    expect(container.querySelectorAll('[aria-expanded="true"]')).toHaveLength(1);
    expect(avatr.querySelector(".media-card__visual")).toHaveAttribute("data-video-src", "/videos/avatr-ad.mp4");
    expect(avatr.querySelector("video")).toHaveAttribute("poster", "/media/works/posters/avatr-ad.webp");
    expect(avatr.querySelector("video")).not.toHaveAttribute("src");
    fireEvent.click(button);
    expect(button).toHaveTextContent("阅读阐述");
    expect(panel).toHaveAttribute("inert");
  });

  it("places the complete director workflow after the Hero and connects its navigation", () => {
    const { container } = render(<App />);
    const workflow = screen.getByRole("region", { name: "编导能力" });
    expect([...workflow.querySelectorAll("ol h3")].map((node) => node.textContent)).toEqual([
      "选题洞察", "创意构思", "剧本文案", "分镜设计", "AI生成", "剪辑包装", "成片交付",
    ]);
    expect(workflow.querySelectorAll("ol li")).toHaveLength(7);
    expect(workflow.querySelectorAll("dl > div")).toHaveLength(4);
    expect([...workflow.querySelectorAll("dd")].map((node) => node.textContent)).toEqual(["80+", "80+", "4+", "100%"]);
    expect(container.querySelector(".hero").compareDocumentPosition(workflow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(workflow.compareDocumentPosition(container.querySelector("#works")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const scrollIntoView = vi.fn();
    workflow.scrollIntoView = scrollIntoView;
    fireEvent.click(screen.getByRole("link", { name: "编导能力" }));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });
  });

  it("mounts the global and locally scoped visual effects", () => {
    const { container } = render(<App />);
    const sparkRoot = screen.getByTestId("click-spark-root");
    const characterSection = container.querySelector(".section--characters");
    const projectGrid = container.querySelector(".section--works");

    expect(sparkRoot.querySelector("main.site-shell")).toBeInTheDocument();
    expect(characterSection).toContainElement(screen.getByTestId("target-cursor"));
    expect(characterSection.querySelectorAll(".cursor-target")).toHaveLength(6);
    expect(projectGrid.querySelectorAll(".project-grid > .media-card")).toHaveLength(16);
    expect(container.querySelector(".border-glow-card")).not.toBeInTheDocument();
    expect(container.querySelector(".bento-grid")).not.toBeInTheDocument();
  });

  it("renders the approved email, removes telephone UI, and copies the canonical address", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    const { container } = render(<App />);
    const emailLink = screen.getByRole("link", { name: /3845498804@qq\.com/i });

    expect(emailLink).toHaveAttribute("href", "mailto:3845498804@qq.com");
    expect(container.querySelector('a[href^="tel:"]')).not.toBeInTheDocument();
    expect(screen.queryByText(/\+86/)).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "如果你需要一个能从选题脚本一路做到成片交付的AIGC编导，欢迎随时联系，看到即回。",
      ),
    ).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "复制邮箱" }));
    expect(writeText).toHaveBeenCalledWith("3845498804@qq.com");
    expect(await screen.findByText("邮箱已复制")).toBeVisible();
  });

  it("opens the existing Avatr dialog from a poster-only Hero", () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal() {
      this.open = true;
    });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const { container } = render(<App />);
    expect(container.querySelector(".hero video")).toBeNull();
    expect(screen.getByAltText("阿维塔作品封面")).toHaveAttribute("src", "/media/works/posters/avatr-ad.webp");
    fireEvent.click(screen.getByRole("button", { name: "播放阿维塔作品" }));
    expect(screen.getByRole("dialog", { name: "阿维塔·品牌TVC 大尺寸播放器" })).toBeVisible();
    expect(screen.getByLabelText("阿维塔·品牌TVC 大尺寸视频")).toHaveAttribute("src", "/videos/avatr-ad.mp4");
    expect(screen.queryByRole("link", { name: "SCROLL" })).not.toBeInTheDocument();
  });

  it("shows only the five director navigation destinations", () => {
    render(<App />);
    const links = [...screen.getByRole("navigation", { name: "主导航" }).querySelectorAll("a")];
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["编导能力", "#workflow"], ["精选作品", "#works"], ["创作演示", "#director-demo"],
      ["关于我", "#about"], ["联系", "#contact"],
    ]);
  });

  it("binds the test-success experience video and preserves the right magazine cards", () => {
    render(<App />);

    const video = screen.getByLabelText("测试成功动态影像");
    expect(video).toHaveAttribute("src", "/videos/test-success.mp4");
    expect(video).toHaveAttribute("poster", "/media/works/posters/test-success.webp");
    expect(video).toHaveAttribute("preload", "metadata");

    expect(screen.getByAltText("红黑时尚编辑视觉")).toHaveAttribute(
      "src",
      "/media/fashion-editorial.jpg",
    );
    expect(screen.getByAltText("赛博角色编辑视觉")).toHaveAttribute(
      "src",
      "/media/cyber-editorial.jpg",
    );
  });

  it("renders the final 16 works in the confirmed DOM order", () => {
    const expectedTitles = [
      "阿维塔·品牌TVC", "出格", "棠溪宝剑", "吉利FS21", "概念宣传片PV", "花西子广告", "名爵MG07",
      "情绪纪影", "游园惊梦", "氛围短片", "saber拟人化", "情绪风格实验",
      "氛围实验", "暗夜风格", "VLOG·MV01", "VLOG·MV02",
    ];
    const { container } = render(<App />);
    const titles = [...container.querySelectorAll(".project-grid .media-card h3")].map(
      (heading) => heading.textContent,
    );

    expect(screen.getByText("16 PROJECTS / 2026")).toBeVisible();
    expect(titles).toEqual(expectedTitles);
  });

  it("keeps the Chuge card source-free and opens it in the existing dialog", () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function showModal() {
      this.open = true;
    });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const { container } = render(<App />);
    const card = container.querySelectorAll(".project-grid > .media-card")[1];
    const visual = card.querySelector(".media-card__visual");
    const video = card.querySelector("video");

    expect(card.querySelector("h3")).toHaveTextContent("出格");
    expect(visual).toHaveAttribute("data-video-src", "/videos/chuge.mp4");
    expect(video).not.toHaveAttribute("src");
    expect(video).toHaveAttribute("preload", "none");
    expect(video).toHaveAttribute("poster", "/media/works/posters/chuge.webp");
    expect(card.querySelector(".media-card__play")).toHaveAccessibleName("大尺寸播放 出格");

    fireEvent.click(card.querySelector(".media-card__play"));
    const dialog = screen.getByRole("dialog", { name: "出格 大尺寸播放器" });
    const dialogVideo = screen.getByLabelText("出格 大尺寸视频");
    expect(dialog).toBeVisible();
    expect(dialogVideo).toHaveAttribute("src", "/videos/chuge.mp4");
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
    expect(screen.getByRole("dialog", { name: "阿维塔·品牌TVC 大尺寸播放器" })).toBeVisible();
  });

  it("preserves the animated hero title semantics", () => {
    render(<App />);
    const heading = screen.getByRole("heading", { level: 1, name: "AIGC-CHEN" });
    expect(heading).toHaveAttribute("id", "hero-title");
    expect(heading).toHaveClass("hero__title", "split-parent");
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

  it("renders the required portfolio sections", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "关于我" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "角色视觉" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "精选作品" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "互动体验" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "联系方式" })).toBeTruthy();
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

  it("renders all six characters in order with the preserved three-level hierarchy", () => {
    const { container } = render(<App />);
    const cards = [...container.querySelectorAll(".character-card")];

    expect(cards).toHaveLength(6);
    expect(cards.map((card) => card.querySelector("h3")?.textContent)).toEqual([
      "Neo-Youth Icon",
      "Valkyrie Ascendant",
      "Desert Maverick",
      "Ethereal Muse",
      "Midnight Elegance",
      "Urban Vanguard",
    ]);
    cards.forEach((card) => {
      const body = card.querySelector(".character-card__body");
      expect([...body.children].map(({ tagName }) => tagName)).toEqual(["P", "H3", "SPAN"]);
      expect(card).not.toHaveAttribute("style");
    });
    expect(cards[4].querySelector("img")).toHaveStyle({ "--character-zoom": "1.12" });
    expect(cards[5].querySelector("img")).toHaveStyle({ "--character-zoom": "1.18" });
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

  it("keeps one video instance inside the interactive media layer", () => {
    render(<App />);
    const stage = screen.getByTestId("experience-stage");
    expect(stage.querySelectorAll(".experience-stage__media video")).toHaveLength(1);
  });
});
