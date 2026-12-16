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
      "扇底一羽光", "一池夏，一叶秋", "一伞入青冥", "红袖扫千山", "蝶宿朱门",
      "指尖小剧场", "午夜跳色", "红盔下的晴天", "白昼失真", "鱼群游过黄昏",
      "长廊起风时", "衔一茎夏天", "杯底的霓虹", "万花筒的眼睛", "一线寒潮",
      "玫瑰园的黄昏", "烛光之外的来客", "saber拟人化", "晚餐变奏曲",
    ]);
    expect(tall.projects.map(({ title }) => title)).toEqual([
      "半面入戏", "寸光起势", "珠翠惊梦", "薄荷节拍", "晚安以前",
    ]);
  });
});
