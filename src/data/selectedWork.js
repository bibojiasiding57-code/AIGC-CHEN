import { projects } from "./portfolio";

export function groupByOrientation(items) {
  const landscape = [];
  const portrait = [];
  for (const item of items) {
    if (item.orientation === "portrait") portrait.push(item);
    else landscape.push(item);
  }

  return [
    { id: "landscape", title: "横屏作品", projects: landscape },
    { id: "portrait", title: "竖屏作品", projects: portrait },
  ].filter((group) => group.projects.length > 0);
}

export const workGroups = groupByOrientation(projects);
