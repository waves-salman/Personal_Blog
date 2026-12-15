#!/usr/bin/env node
// Usage: node .agents/skills/publish-post/scripts/optimize-media.mjs <inputPath> <outputDir>
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const [inputPath, outputDir] = process.argv.slice(2);
if (!inputPath || !outputDir) {
  console.error("Usage: node optimize-media.mjs <inputPath> <outputDir>");
  process.exit(1);
}

const MAX_BYTES = 500 * 1024;
fs.mkdirSync(outputDir, { recursive: true });

const ext = path.extname(inputPath).toLowerCase();
const baseSlug = path
  .basename(inputPath, ext)
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "");

if (ext === ".svg") {
  const dest = path.join(outputDir, `${baseSlug}.svg`);
  fs.copyFileSync(inputPath, dest);
  console.log(JSON.stringify({ output: dest, action: "copied-svg" }));
  process.exit(0);
}

const size = fs.statSync(inputPath).size;
// Calling sharp() without .withMetadata() strips EXIF/GPS/ICC metadata by default.
if (size > MAX_BYTES || ext === ".webp") {
  const dest = path.join(outputDir, `${baseSlug}.webp`);
  await sharp(inputPath).webp({ lossless: true, effort: 6 }).toFile(dest);
  console.log(
    JSON.stringify({
      output: dest,
      action: "converted-lossless-webp-exif-stripped",
      originalBytes: size,
      finalBytes: fs.statSync(dest).size,
    })
  );
} else {
  const dest = path.join(outputDir, `${baseSlug}${ext}`);
  await sharp(inputPath).toFile(dest);
  console.log(
    JSON.stringify({
      output: dest,
      action: "exif-stripped",
      originalBytes: size,
      finalBytes: fs.statSync(dest).size,
    })
  );
}
