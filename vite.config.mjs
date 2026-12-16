import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import covers from "./src/data/covers.json";
import { projects } from "./src/data/portfolio.js";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import StaticPortfolio from "./src/StaticPortfolio.jsx";

// Keep the original footage on disk, but deploy only media used by the portfolio.
const portfolioAssets = {
  name: "portfolio-assets",
  apply: "build",
  transformIndexHtml(html) {
    const initialPage = renderToStaticMarkup(createElement(StaticPortfolio));
    return html.replace('<div id="root"></div>', () => `<div id="root">${initialPage}</div>`);
  },
  writeBundle({ dir }) {
    const publicDir = fileURLToPath(new URL("./public/", import.meta.url));
    const files = [
      "/favicon.svg",
      "/media/fashion-editorial.jpg",
      "/media/cyber-editorial.jpg",
      "/media/works/posters/reel-07.webp",
      ...projects.flatMap(({ id, src, poster }) => [src, poster, covers[id].src]),
    ];
    for (const file of files) {
      const output = join(dir, file);
      mkdirSync(dirname(output), { recursive: true });
      copyFileSync(join(publicDir, file), output);
    }
  },
};

export default defineConfig({
  build: { copyPublicDir: false },
  optimizeDeps: {
    include: ["react", "react-dom/client"],
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: ["terminal.local"],
    warmup: {
      clientFiles: ["./src/main.jsx"],
    },
  },
  plugins: [react(), portfolioAssets],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.js"],
  },
});
