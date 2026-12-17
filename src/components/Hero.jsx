import React, { useRef } from "react";
import useCover from "../hooks/useCover";
import { Play, Sparkle } from "@phosphor-icons/react";
import { heroProject } from "../data/portfolio";

// Render the same cover as a native film link until the interactive player is ready.
export default function Hero({ onOpen, firstPoster }) {
  const coverRef = useRef(null);
  const cover = useCover(heroProject.id, coverRef);
  const Film = onOpen ? "button" : "a";
  const action = onOpen
    ? { type: "button", onClick: () => onOpen(heroProject) }
    : { href: heroProject.src };

  return (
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
          {onOpen ? (
            <h1 id="hero-title" className="hero__title split-parent" aria-label="AIGC-CHEN">
              {Array.from("AIGC-CHEN", (letter, i) => (
                <span key={i} className="split-char" aria-hidden="true"
                  style={{ animationDelay: `${i * 38}ms` }}>{letter}</span>
              ))}
            </h1>
          ) : (
            <h1 id="hero-title" className="hero__title">AIGC-CHEN</h1>
          )}
          <p className="hero__intro">
            从选题、剧本、分镜到AI生成与成片，一个人完成一支片的完整创作
          </p>
          <p className="hero__english">
            From concept &amp; script to AI production &amp; final cut — fully self-directed.
          </p>
        </div>
        <Film className="hero__film" aria-label={`播放${heroProject.title}作品`} {...action}>
          {firstPoster ? (
            <picture>
              <source type="image/avif" srcSet={firstPoster} />
              <img src={cover} alt={`${heroProject.title}作品封面`} />
            </picture>
          ) : <img ref={coverRef} src={cover} alt={`${heroProject.title}作品封面`} />}
          <span className="hero__play" aria-hidden="true"><Play weight="fill" /></span>
        </Film>
      </div>
    </section>
  );
}
