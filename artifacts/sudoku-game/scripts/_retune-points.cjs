// One-off: retune basePoints to normalized tiers.
// Tier1 quick: 150/250/600/1300 · Tier2 standard: 250/450/800/1600 · Tier3 long: 350/600/1000/2000
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../../..");
const FE = path.join(ROOT, "artifacts/sudoku-game/src/lib");
const ZOD = path.join(ROOT, "lib/api-zod/src");
const API = path.join(ROOT, "artifacts/api-server/src/routes");

// per-file: list of [oldString, newString, expectedCount]
const jobs = [];

function bp(file, pairs) {
  // pairs: [[oldVal,newVal],...] applied to `basePoints: <old>` occurrences
  const rules = pairs.map(([o, n]) => [`basePoints: ${o}`, `basePoints: ${n}`, 0]);
  jobs.push({ file, rules });
}

// ---------- CLIENT LIBS ----------
// Tier2 arcade board games (8) + aptitude/jumble/maths: 300/650/1300/2400 -> 250/450/800/1600
const T2_BOARD = [[300, 250], [650, 450], [1300, 800], [2400, 1600]];
for (const f of ["animal-escape.ts", "traffic-jam.ts", "box-push.ts", "color-loops.ts",
  "liquid-tube.ts", "ring-sort.ts", "bolt-sort.ts", "snake.ts",
  "aptitude.ts", "jumble-words.ts", "maths-operator.ts"]) {
  bp(path.join(FE, f), T2_BOARD);
}
// Pipe/Light Connect: 250/600/1400/2600 -> 250/450/800/1600
for (const f of ["pipe-connect.ts", "light-connect.ts"]) {
  bp(path.join(FE, f), [[600, 450], [1400, 800], [2600, 1600]]);
}
// Quiz (science/maths/gk share file): 150/300/600/1200 -> 150/250/600/1300
bp(path.join(FE, "quiz.ts"), [[300, 250], [1200, 1300]]);
// 2048: 150/400/900/1800 -> 350/600/1000/2000
bp(path.join(FE, "game-2048.ts"), [[150, 350], [400, 600], [900, 1000], [1800, 2000]]);
// Slide: 120/300/700/1500 -> 350/600/1000/2000
bp(path.join(FE, "slide-puzzle.ts"), [[120, 350], [300, 600], [700, 1000], [1500, 2000]]);

// ---------- API-ZOD ----------
// quiz/index.ts QUIZ_BASE_POINTS record (keyed object, not basePoints:) — handle separately below
bp(path.join(ZOD, "odd-images.ts"), [[300, 250], [1200, 1300]]);
bp(path.join(ZOD, "memory-order.ts"), [[300, 250], [1600, 1300]]);
bp(path.join(ZOD, "mahjong.ts"), [[400, 350], [800, 600], [1600, 1000], [2800, 2000]]);

// ---------- API ROUTES (const BASE_POINTS records) ----------
const routeRepls = [
  // Tier2 arcade + aptitude/jumble/maths + snake
  ["{ easy: 300, medium: 650, hard: 1300, expert: 2400 }", "{ easy: 250, medium: 450, hard: 800, expert: 1600 }",
    ["animal-escape-games.ts", "traffic-jam-games.ts", "box-push-games.ts", "color-loops-games.ts",
     "liquid-tube-games.ts", "ring-sort-games.ts", "bolt-sort-games.ts", "snake-games.ts",
     "aptitude-games.ts", "jumble-games.ts", "maths-operator-games.ts"]],
  // Pipe/Light
  ["{ easy: 250, medium: 600, hard: 1400, expert: 2600 }", "{ easy: 250, medium: 450, hard: 800, expert: 1600 }",
    ["pipe-connect-games.ts", "light-connect-games.ts"]],
  // Word search beginner/easy/medium/hard -> 250/450/800/1600
  ["{ beginner: 120, easy: 280, medium: 650, hard: 1300 }", "{ beginner: 250, easy: 450, medium: 800, hard: 1600 }",
    ["word-search-games.ts"]],
  // Minesweeper
  ["{ beginner: 150, easy: 350, medium: 800, hard: 1600 }", "{ beginner: 250, easy: 450, medium: 800, hard: 1600 }",
    ["minesweeper-games.ts"]],
  // Rubik's 2x2/3x3/pyraminx/4x4 -> 350/600/1000/2000
  ['{ "2x2": 150, "3x3": 400, pyraminx: 600, "4x4": 1200 }', '{ "2x2": 350, "3x3": 600, pyraminx: 1000, "4x4": 2000 }',
    ["rubiks-games.ts"]],
  // 2048 3x3/4x4/5x5/6x6 -> 350/600/1000/2000
  ['{ "3x3": 150, "4x4": 400, "5x5": 900, "6x6": 1800 }', '{ "3x3": 350, "4x4": 600, "5x5": 1000, "6x6": 2000 }',
    ["game-2048-games.ts"]],
  // Slide 2x2/3x3/4x4/5x5 -> 350/600/1000/2000
  ['{ "2x2": 120, "3x3": 300, "4x4": 700, "5x5": 1500 }', '{ "2x2": 350, "3x3": 600, "4x4": 1000, "5x5": 2000 }',
    ["slide-puzzle-games.ts"]],
  // Memory match gridSize 2/4/6/8 -> 150/250/600/1300 (Tier1 — was 150/500/1600/5000)
  ["{ 2: 150, 4: 500, 6: 1600, 8: 5000 }", "{ 2: 150, 4: 250, 6: 600, 8: 1300 }",
    ["memory-games.ts"]],
];

// ---------- api-zod special records ----------
const zodRecords = [
  // QUIZ_BASE_POINTS in lib/api-zod/src/quiz/index.ts
  [path.join(ZOD, "quiz/index.ts"),
    "{ easy: 150, medium: 300, hard: 600, expert: 1200 }",
    "{ easy: 150, medium: 250, hard: 600, expert: 1300 }"],
  // JIGSAW_BASE_POINTS in lib/api-zod/src/jigsaw-scoring.ts {2:100,3:250,4:500,5:1000} -> T3
  [path.join(ZOD, "jigsaw-scoring.ts"),
    "{ 2: 100, 3: 250, 4: 500, 5: 1000 }",
    "{ 2: 350, 3: 600, 4: 1000, 5: 2000 }"],
];

let failures = 0;

for (const { file, rules } of jobs) {
  let src;
  try { src = fs.readFileSync(file, "utf8"); } catch (e) {
    console.log(`MISSING ${path.relative(ROOT, file)}`); failures++; continue;
  }
  for (const [oldS, newS] of rules) {
    const count = src.split(oldS).length - 1;
    if (count === 0) { console.log(`  MISS ${path.relative(ROOT, file)} :: ${oldS}`); failures++; continue; }
    src = src.split(oldS).join(newS);
    console.log(`  ok(${count}x) ${path.relative(ROOT, file)} :: ${oldS} -> ${newS}`);
  }
  fs.writeFileSync(file, src);
}

for (const [file, oldS, newS] of zodRecords) {
  let src = fs.readFileSync(file, "utf8");
  if (!src.includes(oldS)) { console.log(`  MISS ${path.relative(ROOT, file)} :: ${oldS}`); failures++; continue; }
  src = src.split(oldS).join(newS);
  fs.writeFileSync(file, src);
  console.log(`  ok ${path.relative(ROOT, file)} :: ${oldS} -> ${newS}`);
}

for (const [oldS, newS, files] of routeRepls) {
  for (const f of files) {
    const file = path.join(API, f);
    let src;
    try { src = fs.readFileSync(file, "utf8"); } catch { console.log(`MISSING ${f}`); failures++; continue; }
    if (!src.includes(oldS)) { console.log(`  MISS ${f} :: ${oldS}`); failures++; continue; }
    src = src.split(oldS).join(newS);
    fs.writeFileSync(file, src);
    console.log(`  ok ${f}`);
  }
}

console.log(failures ? `\n${failures} MISS/MISSING — review above` : "\nAll replacements applied");
process.exit(failures ? 1 : 0);
