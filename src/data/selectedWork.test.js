import { describe, expect, it } from "vitest";
import { projects } from "./portfolio";
import { groupByOrientation, workGroups } from "./selectedWork";

describe("Selected films", () => {
  it("omits empty groups", () => {
    expect(groupByOrientation(projects.slice(0, 1))).toEqual([
      { id: "landscape", title: "横屏作品", projects: [projects[0]] },
    ]);
    expect(groupByOrientation([])).toEqual([]);
  });

  it("preserves the order of each format in a mixed collection", () => {
    const [wide, tall] = workGroups;
    expect(workGroups.map(({ id }) => id)).toEqual(["landscape", "portrait"]);
    expect(wide.projects).toHaveLength(19);
    expect(tall.projects).toEqual(projects.filter((item) => item.orientation === "portrait"));
    expect(wide.projects).toEqual(projects.filter((item) => item.orientation === "landscape"));
    expect(wide.projects.map(({ title }) => title)).toEqual([
      "戏中人", "缘字诀", "薰儿", "你我皆是戏中人", "镜花水月",
      "一触即蓝", "风格探索", "旋风少女", "我来同你玩", "发丝微乱",
      "黑色高跟鞋", "回到那个夏天", "紫色韵味", "慢调升格", "消我泱泱三千恨",
      "紫萝兰", "美剧探索", "EX  saber！", "钢琴转场",
    ]);
    expect(tall.projects.map(({ title }) => title)).toEqual([
      "飞鸟与鱼", "学功夫，练武术！", "戏中面具", "随性舞蹈", "自然测试",
    ]);
  });
});
