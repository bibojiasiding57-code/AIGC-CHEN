import { describe, expect, it } from "vitest";
import { projects } from "./portfolio";
import { selectedProjects, workEditorial, workGroups } from "./selectedWork";

describe("ID-bound selected works", () => {
  it("preserves every original field except public title", () => {
    expect(selectedProjects).toHaveLength(16);
    for (const project of selectedProjects) {
      const original = projects.find(({ id }) => id === project.id);
      expect({ ...project, title: original.title }).toEqual(original);
      expect(workEditorial[project.id].originalTitle).toBe(original.title);
    }
  });

  it("covers each ID exactly once and binds all nine complete statements to the intended works", () => {
    const ids = workGroups.flatMap(({ ids }) => ids);
    expect(ids).toEqual([
      "avatr-ad", "chuge", "tangxi-sword", "fs21", "pv", "vlog",
      "emotion-film", "back-to-that-time", "atmosphere-film",
      "play-study", "test-success", "japanese-style-test", "style-test", "dark-night-style", "vlog-mv", "mv-vlog",
    ]);
    expect(new Set(ids).size).toBe(16);
    expect(ids.filter((id) => workEditorial[id].statement)).toEqual(ids.slice(0, 9));
    ids.slice(0, 9).forEach((id) => {
      expect(Object.keys(workEditorial[id].statement)).toEqual(["选题与目标", "创意与前3秒钩子", "叙事与镜头结构", "我的角色"]);
      expect(Object.values(workEditorial[id].statement).every((text) => text.length > 20)).toBe(true);
    });
    expect(workEditorial["back-to-that-time"].statement["选题与目标"]).toContain("传统戏曲美学");
    expect(workEditorial.vlog.statement["选题与目标"]).toContain("花西子");
  });
});
