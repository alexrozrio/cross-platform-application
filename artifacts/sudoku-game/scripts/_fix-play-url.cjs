// Fix: starting a game from the setup screen navigated to "?play=1" (no level
// params), which re-triggered the direct-start effect and restarted the game
// at the first (easy) level. Two changes per file:
//  1. Mark directStartHandledRef inside startGame so self-navigations don't
//     re-fire the effect.
//  2. Include level/difficulty+seed params in the bare "?play=1" URL so
//     reload/back to a play URL restarts the correct level.
const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "src", "pages");

// Files whose startGame writes a bare "/x?play=1" URL -> add level params.
const PARAM_FILES = [
  ["animal-escape.tsx", "/animal-escape", "difficulty"],
  ["aptitude.tsx", "/aptitude", "difficulty"],
  ["bolt-sort.tsx", "/bolt-sort", "difficulty"],
  ["box-push.tsx", "/box-push", "difficulty"],
  ["color-loops.tsx", "/color-loops", "difficulty"],
  ["game-2048.tsx", "/game-2048", "difficulty"],
  ["jumble.tsx", "/jumble", "difficulty"],
  ["light-connect.tsx", "/light-connect", "difficulty"],
  ["liquid-tube.tsx", "/liquid-tube", "difficulty"],
  ["maths-operator.tsx", "/maths-operator", "difficulty"],
  ["pipe-connect.tsx", "/pipe-connect", "difficulty"],
  ["ring-sort.tsx", "/ring-sort", "difficulty"],
  ["snake.tsx", "/snake", "difficulty"],
  ["traffic-jam.tsx", "/traffic-jam", "difficulty"],
];

// All files that need the handled-ref marked inside startGame.
const REF_FILES = [
  ...PARAM_FILES.map(([f]) => f),
  "quiz.tsx",
  "mahjong.tsx",
  "odd-images.tsx",
  "memory-order.tsx",
];

function patchRefMark(file) {
  const fp = path.join(DIR, file);
  let src = fs.readFileSync(fp, "utf8");
  if (src.includes("directStartHandledRef.current = true;\n    const savedAt")) {
    console.log(`skip(ref already) ${file}`);
    return;
  }
  // Insert the mark right after `sounds.click();` inside startGame.
  const re = /(const startGame = \(level:[\s\S]*?=> \{\s*\n\s*sounds\.click\(\);)/;
  if (!re.test(src)) {
    console.log(`FAIL(ref pattern) ${file}`);
    return;
  }
  src = src.replace(re, "$1\n    directStartHandledRef.current = true;");
  fs.writeFileSync(fp, src);
  console.log(`ok(ref) ${file}`);
}

function patchParams(file, route, paramName) {
  const fp = path.join(DIR, file);
  let src = fs.readFileSync(fp, "utf8");
  const needle = `: "${route}?play=1"`;
  if (!src.includes(needle)) {
    console.log(`FAIL(param needle) ${file}`);
    return;
  }
  const replacement = `: \`${route}?play=1&${paramName}=\${level}&seed=\${boardSeed}\``;
  src = src.split(needle).join(replacement);
  fs.writeFileSync(fp, src);
  console.log(`ok(param) ${file}`);
}

for (const f of REF_FILES) patchRefMark(f);
for (const [f, route, p] of PARAM_FILES) patchParams(f, route, p);

// quiz.tsx — uses `level` param and gameSeed; its play URL is a template literal.
{
  const fp = path.join(DIR, "quiz.tsx");
  let src = fs.readFileSync(fp, "utf8");
  const needle = ": `/quiz/${subjectId}?play=1`";
  if (src.includes(needle)) {
    src = src.split(needle).join(": `/quiz/${subjectId}?play=1&level=${level}&seed=${gameSeed}`");
    fs.writeFileSync(fp, src);
    console.log("ok(param) quiz.tsx");
  } else {
    console.log("FAIL(param needle) quiz.tsx");
  }
}
