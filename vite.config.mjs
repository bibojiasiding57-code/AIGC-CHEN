import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { projects } from "./src/data/portfolio.js";

// Keep the original footage on disk, but deploy only media used by the portfolio.
const portfolioAssets = {
  name: "portfolio-assets",
  apply: "build",
  writeBundle({ dir }) {
    const publicDir = fileURLToPath(new URL("./public/", import.meta.url));
    const files = [
      "/favicon.svg",
      "/media/fashion-editorial.jpg",
      "/media/cyber-editorial.jpg",
      ...projects.flatMap(({ src, poster }) => [src, poster]),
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
