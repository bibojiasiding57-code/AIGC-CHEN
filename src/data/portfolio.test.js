import { describe, expect, it } from "vitest";
import { navItems, projects, resolveVideoSrc } from "./portfolio";
import filmOrigins from "./filmOrigins.json";

describe("Portfolio navigation", () => {
  it("keeps the navigation in the same order as the numbered sections", () => {
    expect(navItems).toEqual([
      { label: "精选作品", href: "#works" },
      { label: "互动体验", href: "#experience" },
    ]);
  });
});

describe("Works project data", () => {
  it("matches every 30 fps video URL to a single versioned media entry", () => {
    expect(Object.keys(filmOrigins.files).sort()).toEqual(projects.map(p => p.src).sort());
    expect(filmOrigins.revision).toMatch(/^[0-9a-f]{40}$/);
    for (const {src} of projects) {
      const entry = filmOrigins.files[src];
      expect(entry.git).toMatch(/^[0-9a-f]{40}$/);
      expect(entry.md5).toMatch(/^[0-9a-f]{32}$/);
      expect(entry.size).toBeGreaterThan(0);
      expect(entry.size).toBeLessThan(50_000_000);
    }
  });

  it("keeps Saber in position 18 with the existing source and poster", () => {
    expect(projects).toHaveLength(24);
    expect(projects[17]).toMatchObject({
      id: "test-success",
      title: "EX  saber！",
      orientation: "landscape",
      type: "video",
      year: "2026",
      src: resolveVideoSrc("/videos/test-success.mp4"),
      poster: "/media/works/posters/test-success.webp",
    });
  });

  it("provides a distinct title, MP4 and WebP for every project", () => {
    for (const key of ["id", "title", "poster", "src"]) {
      expect(new Set(projects.map((project) => project[key])).size).toBe(projects.length);
    }
    for (const project of projects) {
      const source = new URL(project.src, "https://aigcchen.cn");
      expect(source.pathname).toBe(`/videos/${project.id}.mp4`);
      expect(source.searchParams.get("v")).toBe("cfr30-20261218");
      const file = project.id === "reel-07" ? "reel-07-preview" : project.id;
      expect(project.poster).toBe(`/media/works/posters/${file}.webp`);
      expect(project.title).not.toMatch(/\.mp4|reel-\d+/i);
    }
  });
});
