import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const dir = process.argv[2] ?? "../artifacts/sudoku-game/public/images";
const quality = Number(process.argv[3] ?? 82);

let totalIn = 0;
let totalOut = 0;

for (const file of readdirSync(dir)) {
  if (!file.toLowerCase().endsWith(".png")) continue;
  const input = join(dir, file);
  const output = input.replace(/\.png$/i, ".webp");
  const result = await sharp(input).webp({ quality }).toFile(output);
  const inSize = statSync(input).size;
  totalIn += inSize;
  totalOut += result.size;
  console.log(`${file} -> ${file.replace(/\.png$/i, ".webp")}  ${(inSize / 1024).toFixed(0)}KB -> ${(result.size / 1024).toFixed(1)}KB`);
}

console.log(`\nTotal: ${(totalIn / 1024).toFixed(0)}KB -> ${(totalOut / 1024).toFixed(0)}KB`);
