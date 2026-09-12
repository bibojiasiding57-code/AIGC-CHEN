import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const stylesheet = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

describe("experience reveal stylesheet", () => {
  it("sets non-inheriting active reveal radii on the dimmer that consumes them", () => {
    expect(stylesheet).toMatch(
      /\.reveal-media\[data-reveal-active="true"\]\s+\.reveal-media__dimmer\s*\{[^}]*--reveal-core:\s*120px;[^}]*--reveal-edge:\s*240px;/s,
    );
    expect(stylesheet).toMatch(
      /@media\s*\(max-width:\s*760px\)[\s\S]*?\.reveal-media\[data-reveal-active="true"\]\s+\.reveal-media__dimmer\s*\{[^}]*--reveal-core:\s*72px;[^}]*--reveal-edge:\s*150px;/s,
    );
  });
});

describe("Hero director layout stylesheet", () => {
  it("centers the content stack and keeps the title fluid", () => {
    expect(stylesheet).toMatch(
      /\.hero__content\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*justify-content:\s*center;/s,
    );
    expect(stylesheet).toMatch(
      /\.hero h1\s*\{[^}]*font-size:\s*clamp\(40px,\s*6\.6vw,\s*112px\);[^}]*white-space:\s*nowrap;/s,
    );
    expect(stylesheet).not.toMatch(/\.hero__scroll\s*\{/);
  });

  it("keeps the single-line title inside a 360px mobile viewport", () => {
    expect(stylesheet).toMatch(
      /@media\s*\(max-width:\s*760px\)[\s\S]*?\.hero h1\s*\{[^}]*font-size:\s*clamp\(34px,\s*9\.4vw,\s*64px\);[^}]*white-space:\s*nowrap;/,
    );
  });
});

describe("Character card stylesheet", () => {
  it("uses one shared cover crop and stable Character card geometry", () => {
    expect(stylesheet).toMatch(
      /\.character-card__image img\s*\{[^}]*width:\s*100%;[^}]*height:\s*100%;[^}]*object-fit:\s*cover;/s,
    );
    expect(stylesheet).toMatch(
      /\.character-card__image img\s*\{[^}]*transform-origin:\s*var\(--character-origin,\s*50% 50%\);[^}]*transform:\s*scale\(var\(--character-zoom,\s*1\)\);/s,
    );
  });
});

describe("Interactive Experience copy layout", () => {
  it("moderately lowers and shrinks the desktop copy", () => {
    expect(stylesheet).toMatch(
      /\.experience-stage__copy\s*\{[^}]*left:\s*7%;[^}]*bottom:\s*6%;/s,
    );
    expect(stylesheet).toMatch(
      /\.experience-stage__copy h3\s*\{[^}]*font-size:\s*clamp\(36px,\s*4\.7vw,\s*76px\);/s,
    );
  });

  it("keeps the mobile copy below the media without overflow pressure", () => {
    expect(stylesheet).toMatch(
      /@media\s*\(max-width:\s*760px\)[\s\S]*?\.experience-stage__copy\s*\{[^}]*margin-top:\s*24px;/,
    );
    expect(stylesheet).toMatch(
      /@media\s*\(max-width:\s*760px\)[\s\S]*?\.experience-stage__copy h3\s*\{[^}]*font-size:\s*clamp\(32px,\s*10vw,\s*50px\);/,
    );
  });
});

describe("Contact privacy layout", () => {
  it("uses two balanced actions and leaves no phone-specific navigation styles", () => {
    expect(stylesheet).toMatch(
      /\.pill-nav\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/s,
    );
    expect(stylesheet).toMatch(
      /\.contact-actions\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*2fr\)\s+minmax\(220px,\s*1fr\);/s,
    );
    expect(stylesheet).not.toContain(".pill-nav__phone");
  });
});

describe("Video loading feedback", () => {
  it("covers videos with pointer-transparent posters without changing geometry", () => {
    expect(stylesheet).toMatch(
      /\.media-card__visual\s*>\s*\.media-card__poster,\s*\.works-dialog__media\s*>\s*\.works-dialog__poster\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*0;[^}]*object-fit:\s*cover;[^}]*transition:\s*opacity\s+220ms\s+ease;[^}]*pointer-events:\s*none;/s,
    );
    expect(stylesheet).toMatch(
      /\.media-card__visual\s*>\s*\.media-card__poster\[data-visible="false"\],\s*\.works-dialog__media\s*>\s*\.works-dialog__poster\[data-visible="false"\]\s*\{[^}]*opacity:\s*0;/s,
    );
    expect(stylesheet).toMatch(/\.media-card__play\s*\{[^}]*z-index:\s*2;/s);
  });

});
