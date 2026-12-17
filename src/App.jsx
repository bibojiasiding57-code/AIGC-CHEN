import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import Hero from "./components/Hero";
import MediaCard from "./components/MediaCard";
import ClickSpark from "./components/ClickSpark";
import RevealMedia from "./components/RevealMedia";
import SectionHeading from "./components/SectionHeading";
import WorksVideoDialog from "./components/WorksVideoDialog";
import { navItems, projects } from "./data/portfolio";
import { workGroups } from "./data/selectedWork";
import useLaserFlowEnabled from "./hooks/useLaserFlowEnabled";
import useCover, { CoverContext, currentCover } from "./hooks/useCover";
import { createCoverQueue } from "./utils/coverQueue";
import { createPosterStream } from "./utils/posterStream";
import posterURL from "./assets/poster-roll.bin?url";
import posterIndex from "./data/posterIndex.json";
import artwork from "./data/covers.json";
import useNearViewport from "./hooks/useNearViewport";
import { getSectionId } from "./utils/ui";

// The optional effect must not take down the portfolio if its chunk fails to load.
const LaserFlow = lazy(() => import("./components/LaserFlow").catch(() => ({ default: () => null })));
const experienceProject = projects.find(({ id }) => id === "test-success");
const posterFallback = {
  url: "https://api.github.com/repos/bibojiasiding57-code/AIGC-CHEN/contents/src/assets/poster-roll.bin?ref=69a3d6a757deb730f35fa3fca067cc01721731b1",
  git: "afe94716de023c208140666e5cb10e979c112669",
};

const moods = [
  { id: "immersive", label: "沉浸", caption: "Deep / Cinematic" },
  { id: "soft", label: "柔光", caption: "Soft / Dreamlike" },
  { id: "pulse", label: "脉冲", caption: "Pulse / Electric" },
];

function ExperienceImage({ coverId, ...props }) {
  const ref = useRef(null);
  const src = useCover(coverId, ref);
  return <RevealMedia {...props} src={src} mediaRef={ref} />;
}

export default function App({ initialCover }) {
  const [mood, setMood] = useState("immersive");
  const [selectedProject, setSelectedProject] = useState(null);
  const [covers] = useState(() => createCoverQueue(
    createPosterStream(posterURL, posterIndex, artwork, posterFallback), initialCover
  ));

  useEffect(() => {
    window.addEventListener("online", covers.reconnect);
    return () => {
      window.removeEventListener("online", covers.reconnect);
      covers.dispose();
    };
  }, [covers]);

  function openFilm(project) {
    // Abort the image transfer synchronously, before React mounts the MP4.
    covers.pause();
    const worker = navigator.serviceWorker?.controller;
    if (worker && performance.getEntriesByType) {
      // An uncached slow page download is a useful hint before the first film.
      // Only send a boolean to this site's worker, never the timing history.
      const asset = performance.getEntriesByType("resource").filter(entry =>
        entry.name.startsWith(location.origin + "/assets/") &&
        entry.transferSize > 20000 && entry.encodedBodySize > 20000 && entry.duration > 0
      ).at(-1);
      // On a return visit the fingerprinted assets can come entirely from
      // disk. Only consider actual network time for the HTML in that case.
      const last = asset || performance.getEntriesByType("navigation")[0];
      const elapsed = asset ? asset.duration : last?.responseEnd - last?.requestStart;
      if (last && last.transferSize > 20000 && last.encodedBodySize > 20000 &&
          performance.now() - last.responseEnd < 90000 &&
          elapsed > 900 && last.encodedBodySize / elapsed < 150) {
        worker.postMessage({ type: "film-slow-start" });
      }
    }
    setSelectedProject({ ...project, poster: currentCover(covers, project.id) });
  }

  function closeFilm() {
    setSelectedProject(null);
    covers.resume();
  }

  const laserFlowEnabled = useLaserFlowEnabled();
  const experienceRef = useRef(null);
  const nearExperience = useNearViewport(experienceRef, 240);
  const [experienceReady, setExperienceReady] = useState(false);
  const experienceRafRef = useRef(null);
  const pendingPointerRef = useRef(null);
  const singleFilm = projects.length === 1;

  // Defer the first load during playback, then keep the existing media layers mounted.
  useEffect(() => {
    if (nearExperience && !selectedProject) setExperienceReady(true);
  }, [nearExperience, selectedProject]);

  useEffect(() => {
    const sectionId = getSectionId(window.location.hash);
    if (!["works", "works-landscape", "works-portrait", "experience"].includes(sectionId)) return;
    let frameId;
    const focusSection = () => {
      frameId = window.requestAnimationFrame(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "instant" });
      });
    };
    if (document.readyState === "complete") focusSection();
    else window.addEventListener("pageshow", focusSection, { once: true });
    return () => {
      window.removeEventListener("pageshow", focusSection);
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    const nodes = document.querySelectorAll("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const handleNav = (event, href) => {
    event.preventDefault();
    document.getElementById(getSectionId(href))?.scrollIntoView({ behavior: "smooth" });
  };

  const clearExperienceReveal = useCallback(() => {
    if (experienceRafRef.current !== null) {
      window.cancelAnimationFrame(experienceRafRef.current);
      experienceRafRef.current = null;
    }
    pendingPointerRef.current = null;

    const stage = experienceRef.current;
    if (!stage) return;

    stage.querySelectorAll("[data-reveal-media]").forEach((node) => {
      node.removeAttribute("data-reveal-active");
      node.style.setProperty("--reveal-x", "-9999px");
      node.style.setProperty("--reveal-y", "-9999px");
    });
  }, []);

  const handlePointerMove = (event) => {
    pendingPointerRef.current = { clientX: event.clientX, clientY: event.clientY };
    if (experienceRafRef.current !== null) return;

    experienceRafRef.current = window.requestAnimationFrame(() => {
      experienceRafRef.current = null;
      const stage = experienceRef.current;
      const pointer = pendingPointerRef.current;
      if (!stage || !pointer) return;

      const stageRect = stage.getBoundingClientRect();
      const media = Array.from(stage.querySelectorAll("[data-reveal-media]"), node =>
        [node, node.getBoundingClientRect()]
      );
      // Measure all layers before mutating styles, once per frame.
      stage.style.setProperty("--pointer-x", `${pointer.clientX - stageRect.left - stageRect.width / 2}px`);
      stage.style.setProperty("--pointer-y", `${pointer.clientY - stageRect.top - stageRect.height / 2}px`);

      media.forEach(([node, rect]) => {
        node.style.setProperty("--reveal-x", `${pointer.clientX - rect.left}px`);
        node.style.setProperty("--reveal-y", `${pointer.clientY - rect.top}px`);
        if (!node.hasAttribute("data-reveal-active")) node.setAttribute("data-reveal-active", "true");
      });
    });
  };

  useEffect(() => {
    window.addEventListener("blur", clearExperienceReveal);
    return () => {
      window.removeEventListener("blur", clearExperienceReveal);
      clearExperienceReveal();
      if (experienceRafRef.current !== null) {
        window.cancelAnimationFrame(experienceRafRef.current);
      }
    };
  }, [clearExperienceReveal]);

  return (
    <CoverContext.Provider value={covers}>
    <ClickSpark
      sparkColor="#dffbff"
      sparkSize={12}
      sparkRadius={22}
      sparkCount={8}
      duration={460}
    >
    <main className="site-shell" id="top">
      <nav className="pill-nav" aria-label="主导航">
        <div className="pill-nav__links">
          {navItems.map((item) => (
            <a key={item.href} href={item.href} onClick={(event) => handleNav(event, item.href)}>
              {item.label}
            </a>
          ))}
        </div>
      </nav>
      <Hero onOpen={openFilm} />

      <div className="category-line" aria-hidden="true">
        <span>DESIGN PROJECT</span>
        <span>DIGITAL MEDIA</span>
        <span>AI VISUAL WORKFLOW</span>
      </div>

      <section className="section section--works" id="works" aria-labelledby="works-title">
        <SectionHeading
          eyebrow="01 / SELECTED WORK"
          title="精选作品"
          titleId="works-title"
          description="用光影和动作刻画角色的情绪。"
        />

        <div className={singleFilm ? "works-titleline works-titleline--single" : "works-titleline"}>
          <h3>{singleFilm ? "SELECTED PROJECT" : "SELECTED PROJECTS"}</h3>
          <span>{projects.length} {singleFilm ? "PROJECT" : "PROJECTS"} / 2026</span>
        </div>

        {workGroups.map((group) => (
          <section className="work-group" key={group.id} id={`works-${group.id}`} aria-label={group.title}>
            {workGroups.length > 1 && (
              <header className="work-group__heading">
                <h3>{group.title}</h3>
                <span>{group.projects.length} 部</span>
                {group.id === "landscape" ? (
                  <a href="#works-portrait">看竖屏 <span aria-hidden="true">↓</span></a>
                ) : (
                  <a href="#works-landscape">回横屏 <span aria-hidden="true">↑</span></a>
                )}
              </header>
            )}
            <div className={`project-grid project-grid--balanced project-grid--${group.id}`}>
              {group.projects.map((project) => (
                <MediaCard
                  key={project.id}
                  project={project}
                  statement={project.statement}
                  onOpen={openFilm}
                />
              ))}
            </div>
          </section>
        ))}
        <WorksVideoDialog project={selectedProject} onClose={closeFilm} />
      </section>

      <section className="section section--experience" id="experience" aria-labelledby="experience-title">
        <SectionHeading
          eyebrow="02 / PLAYGROUND"
          title="互动体验"
          titleId="experience-title"
          description="移动光标，切换情绪，感受同一个视觉世界在不同能量中的变化。"
          light
        />

        <div
          className="experience-stage"
          data-mood={mood}
          data-testid="experience-stage"
          ref={experienceRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={clearExperienceReveal}
          onPointerCancel={clearExperienceReveal}
          onPointerUp={(event) => {
            if (event.pointerType === "touch") clearExperienceReveal();
          }}
        >
          {experienceReady && laserFlowEnabled ? (
            <Suspense fallback={null}>
              <div className="experience-stage__laser" aria-hidden="true">
                <LaserFlow pointerTargetRef={experienceRef} paused={Boolean(selectedProject)} color="#F6A04D" dpr={1.5} />
              </div>
            </Suspense>
          ) : null}
          {experienceReady && (
            <div className="experience-stage__media">
              <ExperienceImage
                className="experience-media experience-media--fashion"
                coverId="fashion"
                alt="红黑时尚编辑视觉"
                loading="lazy"
              />
              <ExperienceImage
                className="experience-media experience-media--cyber"
                coverId="cyber"
                alt="赛博角色编辑视觉"
                loading="lazy"
              />
              <ExperienceImage
                className="experience-media experience-media--video"
                coverId={experienceProject.id}
                alt={`${experienceProject.title}作品封面`}
                loading="lazy"
              />
            </div>
          )}
          <div className="experience-stage__copy">
            <p>LIVE VISUAL FIELD</p>
            <h3>MOVE THE LIGHT.<br />CHANGE THE FEELING.</h3>
            <span>每一次移动，都是对画面氛围的一次重新导演。</span>
          </div>
          <div className="mood-switcher" aria-label="体验情绪">
            {moods.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMood(item.id)}
                aria-pressed={mood === item.id}
              >
                <span>{item.label}</span>
                <small>{item.caption}</small>
              </button>
            ))}
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <strong>AIGC-CHEN</strong>
        <span>AIGC编导 · 全流程视频制作 / CHINA</span>
        <span>© 2026 ALL VISUALS RESERVED</span>
      </footer>
    </main>
    </ClickSpark>
    </CoverContext.Provider>
  );
}
