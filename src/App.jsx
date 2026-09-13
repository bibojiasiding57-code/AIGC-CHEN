import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  EnvelopeSimple,
  Play,
  Sparkle,
} from "@phosphor-icons/react";
import MediaCard from "./components/MediaCard";
import DirectorWorkflow from "./components/DirectorWorkflow";
import DirectorDemo from "./components/DirectorDemo";
import AboutDirector from "./components/AboutDirector";
import CharacterGallery from "./components/CharacterGallery";
import ClickSpark from "./components/ClickSpark";
import ExperienceVideo from "./components/ExperienceVideo";
import RevealMedia from "./components/RevealMedia";
import SectionHeading from "./components/SectionHeading";
import SplitText from "./components/SplitText";
import WorksVideoDialog from "./components/WorksVideoDialog";
import { VideoBandwidthProvider } from "./video/VideoBandwidthContext";
import { contact, navItems, resolveVideoSrc } from "./data/portfolio";
import { selectedProjects, workEditorial, workGroups } from "./data/selectedWork";
import useLaserFlowEnabled from "./hooks/useLaserFlowEnabled";
import { getCopyFeedback, getSectionId } from "./utils/ui";

const LaserFlow = lazy(() => import("./components/LaserFlow"));

const moods = [
  { id: "immersive", label: "沉浸", caption: "Deep / Cinematic" },
  { id: "soft", label: "柔光", caption: "Soft / Dreamlike" },
  { id: "pulse", label: "脉冲", caption: "Pulse / Electric" },
];

function AppContent() {
  const [mood, setMood] = useState("immersive");
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const laserFlowEnabled = useLaserFlowEnabled();
  const experienceRef = useRef(null);
  const experienceRafRef = useRef(null);
  const pendingPointerRef = useRef(null);
  const heroProject = selectedProjects.find(({ id }) => id === "avatr-ad");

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
      stage.style.setProperty("--pointer-x", `${pointer.clientX - stageRect.left}px`);
      stage.style.setProperty("--pointer-y", `${pointer.clientY - stageRect.top}px`);

      stage.querySelectorAll("[data-reveal-media]").forEach((node) => {
        const rect = node.getBoundingClientRect();
        node.style.setProperty("--reveal-x", `${pointer.clientX - rect.left}px`);
        node.style.setProperty("--reveal-y", `${pointer.clientY - rect.top}px`);
        node.setAttribute("data-reveal-active", "true");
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

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      setCopyFailed(false);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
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
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__brandbar">
          <a href="#top" className="hero__logo" aria-label="AIGC-CHEN 首页">
            AIGC-CHEN
          </a>
          <span>PORTFOLIO / 2026</span>
        </div>

        <div className="hero__layout">
        <div className="hero__content">
          <p className="hero__kicker">
            <Sparkle weight="fill" aria-hidden="true" />
            <span>AIGC编导 · 全流程视频制作 / AIGC DIRECTOR &amp; END-TO-END VIDEO</span>
          </p>
          <SplitText
            id="hero-title"
            aria-label="AIGC-CHEN"
            tag="h1"
            className="hero__title"
            text="AIGC-CHEN"
            splitType="chars"
            delay={38}
            duration={0.85}
            ease="power3.out"
            from={{ opacity: 0, y: "0.42em" }}
            to={{ opacity: 1, y: 0 }}
            threshold={0.1}
            rootMargin="-100px"
            textAlign="left"
          />
          <p className="hero__intro">
            从选题、剧本、分镜到AI生成与成片，一个人完成一支片的完整创作
          </p>
          <p className="hero__english">
            From concept &amp; script to AI production &amp; final cut — fully self-directed.
          </p>
        </div>
        <button
          className="hero__film"
          type="button"
          aria-label="播放阿维塔作品"
          onClick={() => setSelectedProject(heroProject)}
        >
          <img src={heroProject.poster} alt="阿维塔作品封面" fetchPriority="high" />
          <span className="hero__play" aria-hidden="true"><Play weight="fill" /></span>
        </button>
        </div>

      </section>

      <div className="category-line" aria-hidden="true">
        <span>DESIGN PROJECT</span>
        <span>DIGITAL MEDIA</span>
        <span>AI VISUAL WORKFLOW</span>
      </div>

      <DirectorWorkflow />


      <section className="section section--works" id="works" aria-labelledby="works-title">
        <SectionHeading
          eyebrow="02 / SELECTED WORK"
          title="精选作品"
          description="基于内容维度归档：以商业化落地与影像叙事为核心，兼顾 AIGC 前沿视觉实验。"
        />

        <div className="works-titleline">
          <h3 id="works-title">SELECTED PROJECTS</h3>
          <span>16 PROJECTS / 2026</span>
        </div>

        {workGroups.map((group, index) => (
          <section className="work-group" key={group.id} aria-labelledby={`work-group-${group.id}`}>
            <header className="work-group__heading">
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <h3 id={`work-group-${group.id}`}>{group.title}</h3>
            </header>
            <div className={`project-grid${group.id === "brand" ? " project-grid--balanced" : ""}`}>
              {group.projects.map((project) => (
                <MediaCard
                  key={project.id}
                  project={project}
                  statement={workEditorial[project.id].statement}
                  onOpen={setSelectedProject}
                />
              ))}
            </div>
          </section>
        ))}
        <WorksVideoDialog project={selectedProject} onClose={() => setSelectedProject(null)} />
      </section>

      <DirectorDemo />

      <section className="section section--experience" id="experience" aria-labelledby="experience-title">
        <SectionHeading
          eyebrow="04 / PLAYGROUND"
          title="互动体验"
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
          {laserFlowEnabled ? (
            <Suspense fallback={null}>
              <div className="experience-stage__laser" aria-hidden="true">
                <LaserFlow pointerTargetRef={experienceRef} color="#F6A04D" dpr={1.5} />
              </div>
            </Suspense>
          ) : null}
          <div className="experience-stage__media">
            <RevealMedia
              className="experience-media experience-media--fashion"
              src="/media/fashion-editorial.jpg"
              alt="红黑时尚编辑视觉"
              loading="lazy"
            />
            <RevealMedia
              className="experience-media experience-media--cyber"
              src="/media/cyber-editorial.jpg"
              alt="赛博角色编辑视觉"
              loading="lazy"
            />
            <ExperienceVideo
              className="experience-media experience-media--video"
              src={resolveVideoSrc("/videos/test-success.mp4")}
              poster="/media/works/posters/test-success.webp"
              ariaLabel="测试成功动态影像"
            />
          </div>
          <div className="experience-stage__copy">
            <p>LIVE VISUAL FIELD</p>
            <h3 id="experience-title">MOVE THE LIGHT.<br />CHANGE THE FEELING.</h3>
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

      <AboutDirector />

      <CharacterGallery />

      <section className="section section--contact" id="contact" aria-labelledby="contact-title">
        <SectionHeading eyebrow="07 / CONTACT" title="联系方式" titleId="contact-title" description="AVAILABLE FOR SELECTED PROJECTS" />
        <p>如果你需要一个能从选题脚本一路做到成片交付的AIGC编导，欢迎随时联系，看到即回。</p>

        <div className="contact-actions">
          <a href={`mailto:${contact.email}`}>
            <EnvelopeSimple aria-hidden="true" />
            <span>{contact.email}</span>
            <ArrowUpRight aria-hidden="true" />
          </a>
          <button type="button" onClick={copyEmail}>
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            <span>{getCopyFeedback(copied, copyFailed)}</span>
          </button>
        </div>

        <footer className="site-footer">
          <strong>AIGC-CHEN</strong>
          <span>AIGC编导 · 全流程视频制作 / CHINA</span>
          <span>© 2026 ALL VISUALS RESERVED</span>
        </footer>
      </section>
    </main>
    </ClickSpark>
  );
}

export default function App() {
  return (
    <VideoBandwidthProvider>
      <AppContent />
    </VideoBandwidthProvider>
  );
}
