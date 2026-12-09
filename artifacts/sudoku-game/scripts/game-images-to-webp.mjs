import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("../../../node_modules/.pnpm/sharp@0.35.6_@types+node@25.9.5/node_modules/sharp");

const DIR = path.resolve(import.meta.dirname, "../public/images");

// numbered PNG -> existing unnumbered webp name used by GAME_IMAGES
const MAP = {
  "01_sudoku": "sudoku",
  "02_memory_match": "memory_match",
  "03_jigsaw_puzzle": "jigsaw_puzzle",
  "04_word_search": "word_search",
  "05_minesweeper": "minesweeper",
  "06_slide_puzzle": "slide_puzzle",
  "07_2048": "2048",
  "08_jumble_words": "jumble_words",
  "09_snake": "snake",
  "10_odd_images": "odd_images",
  "11_memory_order": "memory_order",
  "12_mahjong_solitaire": "mahjong_solitaire",
  "13_gk_quiz": "gk_quiz",
  "14_science_quiz": "science_quiz",
  "15_maths_quiz": "maths_quiz",
  "16_pipe_connect": "pipe_connect",
  "17_maths_operator": "maths_operator",
  "18_light_connect": "light_connect",
  "19_aptitude": "aptitude",
  "20_box_push": "box_push",
  "21_liquid_tube": "liquid_tube",
  "22_color_loops": "color_loops",
  "23_ring_sort": "ring_sort",
  "24_traffic_jam": "traffic_jam",
  "25_animal_escape": "animal_escape",
};

let before = 0, after = 0;
const aspects = {};
for (const [src, dest] of Object.entries(MAP)) {
  const fp = path.join(DIR, `${src}.png`);
  if (!fs.existsSync(fp)) { console.log(`skip ${src} (no png)`); continue; }
  const out = path.join(DIR, `${dest}.webp`);
  const img = sharp(fp);
  const meta = await img.metadata();
  await img.webp({ quality: 80 }).toFile(out);
  before += fs.statSync(fp).size;
  after += fs.statSync(out).size;
  aspects[dest] = `${meta.width}x${meta.height}`;
  fs.unlinkSync(fp);
  console.log(`${src}.png -> ${dest}.webp  ${meta.width}x${meta.height}  ${(fs.statSync(out).size / 1024).toFixed(0)}KB`);
}
console.log(`total: ${(before / 1048576).toFixed(1)}MB -> ${(after / 1048576).toFixed(1)}MB`);
console.log("ASPECTS", JSON.stringify(aspects));
