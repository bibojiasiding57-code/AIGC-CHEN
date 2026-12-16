// Run locally with Node and FFmpeg after changing a poster. Commit the generated
// manifest and content-addressed WebPs so production builds need no encoder.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { projects, heroProject } from "../src/data/portfolio.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = join(root, "public/media/covers");
mkdirSync(output, { recursive: true });
const manifest = {};

function encode(input, edge, quality) {
  return execFileSync(process.env.FFMPEG || "ffmpeg", [
    "-nostdin", "-v", "error", "-i", join(root, "public", input),
    "-vf", `scale=${edge}:${edge}:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos`,
    "-frames:v", "1", "-c:v", "libwebp", "-quality", String(quality),
    "-compression_level", "6", "-f", "webp", "pipe:1",
  ], { windowsHide: true });
}

function preview(input, hero = false) {
  const data = encode(input, hero ? 384 : 64, hero ? 63 : 35);
  return "data:image/webp;base64," + data.toString("base64");
}

for (const { id, poster } of projects) {
  const hero = id === heroProject.id;
  const image = encode(poster, hero ? 1024 : 720, hero ? 79 : 72);
  const hash = createHash("sha256").update(image).digest("hex").slice(0, 12);
  const file = `${id}.${hash}.webp`;
  writeFileSync(join(output, file), image);
  manifest[id] = { src: "/media/covers/" + file, preview: preview(poster, hero) };
}
for (const id of ["fashion", "cyber"]) {
  const src = `/media/${id}-editorial.jpg`;
  manifest[id] = { src, preview: preview(src) };
}
writeFileSync(join(root, "src/data/covers.json"), JSON.stringify(manifest, null, 2) + "\n");
