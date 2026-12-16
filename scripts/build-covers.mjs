// The gallery uses the exact curated WebP files. Only the URL changes for caching.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { projects } from "../src/data/portfolio.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const manifest = {};
for (const { id, poster } of projects) {
  const image = readFileSync(join(root, "public", poster));
  const hash = createHash("sha256").update(image).digest("hex").slice(0, 12);
  manifest[id] = { src: `/media/covers/${id}.${hash}.webp` };
}
for (const id of ["fashion", "cyber"]) {
  manifest[id] = { src: `/media/${id}-editorial.jpg` };
}
writeFileSync(join(root, "src/data/covers.json"), JSON.stringify(manifest, null, 2) + "\n");
