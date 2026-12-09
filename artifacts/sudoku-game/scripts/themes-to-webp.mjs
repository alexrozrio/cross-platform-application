import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("../../../node_modules/.pnpm/sharp@0.35.6_@types+node@25.9.5/node_modules/sharp");

const ROOT = path.resolve(import.meta.dirname, "../public/themes");

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith(".png") ? [path.join(dir, e.name)] : [],
  );
}

const files = walk(ROOT);
let before = 0, after = 0, done = 0;
for (const fp of files) {
  const out = fp.replace(/\.png$/i, ".webp");
  await sharp(fp).webp({ quality: 80 }).toFile(out);
  before += fs.statSync(fp).size;
  after += fs.statSync(out).size;
  fs.unlinkSync(fp);
  done++;
  if (done % 64 === 0) console.log(`${done}/${files.length}`);
}
console.log(`converted ${done} files: ${(before / 1048576).toFixed(1)}MB -> ${(after / 1048576).toFixed(1)}MB`);
