import { describe, expect, it } from "vitest";
import { characters, contact, projects, resolveVideoSrc } from "./portfolio";

const expectedCharacters = [
  ["neo-youth-icon", "YOUTH CULTURE / POP AESTHETICS", "Neo-Youth Icon", "新世代青春图鉴"],
  ["valkyrie-ascendant", "CINEMATIC FANTASY / GAME IP", "Valkyrie Ascendant", "史诗幻想女主角"],
  ["desert-maverick", "OUTDOOR LIFESTYLE / AUTOMOTIVE", "Desert Maverick", "旷野风尚探索者"],
  ["ethereal-muse", "BEAUTY & LUXURY / HIGH FASHION", "Ethereal Muse", "高定纯净美学"],
  ["midnight-elegance", "HIGH LUXURY / PRESTIGE BRAND", "Midnight Elegance", "黑金奢华美学形象"],
  ["urban-vanguard", "EDITORIAL / MODERN FASHION", "Urban Vanguard", "都会摩登风尚图鉴"],
];

const expectedTitles = [
  "啊维塔广告",
  "棠溪宝剑",
  "情绪纪影",
  "氛围短片",
  "做着玩的",
  "fs21",
  "pv",
  "测试成功",
  "好想回到那个时候",
  "日系风格测试",
  "风格测试",
  "暗夜风格",
  "vlog.mv",
  "vlog",
  "mv.vlog",
];

describe("Works project data", () => {
  it("keeps all 15 projects in the confirmed reading order", () => {
    expect(projects.map(({ title }) => title)).toEqual(expectedTitles);
    expect(projects).toHaveLength(15);
    expect(new Set(projects.map(({ id }) => id)).size).toBe(15);
    expect(projects.some(({ id }) => id === "car-ad" || id === "realistic-short-drama")).toBe(false);
    expect(projects.every(({ type }) => type === "video")).toBe(true);
  });

  it("binds the Tangxi sword metadata at the second grid position", () => {
    expect(projects[1]).toMatchObject({
      id: "tangxi-sword",
      title: "棠溪宝剑",
      category: "AI FILM / COMMERCIAL",
      year: "2026",
      type: "video",
      posterAlt: "棠溪宝剑商业AI影片",
      src: "/videos/tangxi-sword.mp4",
      poster: "/media/works/posters/tangxi-sword.webp",
    });
  });

  it("keeps the emotion film metadata immediately after Tangxi sword", () => {
    expect(projects[2]).toMatchObject({
      id: "emotion-film",
      title: "情绪纪影",
      category: "AI FILM / EMOTION",
      year: "2026",
      src: "/videos/emotion-film.mp4",
      poster: "/media/works/posters/emotion-film.webp",
    });
  });

  it("keeps the vlog-like sources unambiguous", () => {
    expect(projects.slice(12).map(({ src }) => src)).toEqual([
      "/videos/vlog-mv.mp4",
      "/videos/vlog.mp4",
      "/videos/mv-vlog.mp4",
    ]);
  });

  it("binds one stable WebP poster to every project", () => {
    expect(projects).toHaveLength(15);
    expect(
      projects.every(({ id, poster }) => poster === `/media/works/posters/${id}.webp`),
    ).toBe(true);
    expect(new Set(projects.map(({ poster }) => poster)).size).toBe(15);
  });

  it("uses only Vercel-local optimized MP4 paths", () => {
    expect(projects.every(({ src }) => /^\/videos\/[a-z0-9-]+\.mp4$/.test(src))).toBe(true);
    expect(resolveVideoSrc("/videos/example.mp4")).toBe("/videos/example.mp4");
  });
});

describe("Character data", () => {
  it("keeps the approved six-card order and three-level copy", () => {
    expect(characters.map(({ id, discipline, name, title }) => [id, discipline, name, title]))
      .toEqual(expectedCharacters);
    expect(new Set(characters.map(({ id }) => id)).size).toBe(6);
  });

  it("binds the supplied images only to cards five and six", () => {
    expect(characters.slice(4).map(({ image }) => image)).toEqual([
      "/media/characters/midnight-elegance.png",
      "/media/characters/urban-vanguard.png",
    ]);
    expect(characters.slice(4).map(({ zoom, origin }) => [zoom, origin])).toEqual([
      [1.12, "50% 0%"],
      [1.18, "50% 0%"],
    ]);
    expect(characters.every(({ position }) => /^\d+% \d+%$/.test(position))).toBe(true);
  });
});

describe("Contact data", () => {
  it("keeps only the approved public email", () => {
    expect(contact).toEqual({ email: "3845498804@qq.com" });
  });
});
