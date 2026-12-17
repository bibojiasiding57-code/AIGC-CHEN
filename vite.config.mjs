import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import covers from "./src/data/covers.json";
import posterIndex from "./src/data/posterIndex.json";
import filmOrigins from "./src/data/filmOrigins.json";
import { projects } from "./src/data/portfolio.js";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import StaticPortfolio from "./src/StaticPortfolio.jsx";

// Keep the original footage on disk, but deploy only media used by the portfolio.
const portfolioAssets = {
  name: "portfolio-assets",
  apply: "build",
  transformIndexHtml(html) {
    const first = posterIndex[0];
    const firstPoster = projects[0].id === first.id && covers[first.id].src.includes(first.original)
      ? "data:image/avif;base64," + readFileSync(new URL("./src/assets/hero-compact.avif", import.meta.url)).toString("base64")
      : null;
    const initialPage = renderToStaticMarkup(createElement(StaticPortfolio, { firstPoster }));
    // The network helper can install while the main JS is still in flight.
    // Regular MP4 links remain available even if registration is disabled.
    const early = `<script>if(location.protocol!=="file:"&&"serviceWorker" in navigator){window.filmRegistration=navigator.serviceWorker.register("/film-route.js",{updateViaCache:"none"}).catch(()=>{window.filmRegistration=null})}</script>`;
    return html.replace("</title>", () => "</title>" + early)
      .replace('<div id="root"></div>', () => `<div id="root">${initialPage}</div>`);
  },
  writeBundle({ dir }) {
    const publicDir = fileURLToPath(new URL("./public/", import.meta.url));
    const files = [
      "/favicon.svg",
      "/media/fashion-editorial.jpg",
      "/media/cyber-editorial.jpg",
      "/media/works/posters/reel-07.webp",
      ...projects.flatMap(({ src, poster }) => [src.split("?")[0], poster]),
    ];
    const coverDir = join(dir, "media/covers");
    mkdirSync(coverDir, { recursive: true });
    for (const { id, poster } of projects) {
      copyFileSync(join(publicDir, poster), join(dir, covers[id].src));
    }
    for (const file of files) {
      const output = join(dir, file);
      mkdirSync(dirname(output), { recursive: true });
      copyFileSync(join(publicDir, file), output);
    }
    // Changed or new films keep normal same-origin playback until explicitly
    // matched to a repository revision. Never splice different encodes together.
    const verified = {};
    for (const {src} of projects) {
      const info = filmOrigins.files[src];
      if (!info) continue;
      const bytes = readFileSync(join(publicDir, src.split("?")[0]));
      const git = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
      if (info.git === git && info.size === bytes.length) verified[src] = info;
    }
    const worker = readFileSync(new URL("./scripts/film-route.js", import.meta.url), "utf8");
    writeFileSync(join(dir, "film-route.js"), worker.replace("__FILM_MANIFEST__",
      JSON.stringify({ revision: filmOrigins.revision, files: verified })));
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
  plugins: [
    react(),
    portfolioAssets,
    {
      name: "original-covers-dev",
      configureServer(server) {
        const aliases = new Map(projects.map(({ id, poster }) => [covers[id].src, poster]));
        server.middlewares.use((req, _res, next) => {
          if (aliases.has(req.url)) req.url = aliases.get(req.url);
          next();
        });
      },
    },
  ],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.js"],
  },
});
