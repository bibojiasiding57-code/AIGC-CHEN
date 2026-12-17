import React from "react";
import Hero from "./components/Hero";
import { workGroups } from "./data/selectedWork";

// Build-time content only. The browser can open every film even if the JS request fails.
export default function StaticPortfolio({ firstPoster }) {
  return (
    <main className="site-shell" id="top">
      <nav className="pill-nav" aria-label="主导航">
        <div className="pill-nav__links">
          {workGroups.map(({ id, title }) => (
            <a key={id} href={`#works-${id}`}>{title}</a>
          ))}
        </div>
      </nav>
      <Hero firstPoster={firstPoster} />
      <div id="works">
        {workGroups.map(({ id, title, projects }) => (
          <section key={id} className="film-index" id={`works-${id}`}>
            <h2>{title}</h2>
            <ol>
              {projects.map((project) => (
                <li key={project.id}><a href={project.src}>{project.title}</a></li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </main>
  );
}
