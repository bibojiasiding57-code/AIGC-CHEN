import covers from "./data/covers.json";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import StaticPortfolio from "./StaticPortfolio";
import { heroProject, projects } from "./data/portfolio";

it("offers a working cover and all films in order without JavaScript", () => {
  const page = new DOMParser().parseFromString(renderToStaticMarkup(<StaticPortfolio />), "text/html");
  expect(page.querySelector(".hero__film").getAttribute("href")).toBe(heroProject.src);
  expect(page.querySelector(".hero__film img").getAttribute("src")).toBe(covers[heroProject.id].preview);
  const films = [...page.querySelectorAll("#works li a")];
  expect(films.map((a) => [a.textContent, a.getAttribute("href")])).toEqual(
    projects.map((film) => [film.title, film.src]),
  );
  expect(page.querySelectorAll("video, script")).toHaveLength(0);
});
