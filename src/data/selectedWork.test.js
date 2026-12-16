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
    expect(new Set(tall.projects.map(({ id }) => id))).toEqual(
      new Set(["reel-04", "reel-09", "reel-16", "reel-20", "reel-21"]),
    );
  });
});
