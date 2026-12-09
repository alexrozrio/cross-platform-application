import { readFileSync, writeFileSync } from "node:fs";

const file = "src/pages/portal.tsx";
let src = readFileSync(file, "utf8");
const lines = src.split("\n");

const indentOf = (l) => l.match(/^\s*/)[0];

// Find gameId expression for a card by scanning backwards for GameCover/matchesGame
function findGameId(beforeIdx) {
  for (let i = beforeIdx; i >= Math.max(0, beforeIdx - 120); i--) {
    const l = lines[i];
    let m = l.match(/GameCover game=\{quizGameId\(id\)\}/);
    if (m) return { expr: "quizGameId(id)", dynamic: true };
    m = l.match(/GameCover game="([^"]+)"/);
    if (m) return { expr: `"${m[1]}"`, dynamic: false };
    m = l.match(/matchesGame\(quizGameId\(id\)\)/);
    if (m) return { expr: "quizGameId(id)", dynamic: true };
    m = l.match(/matchesGame\("([^"]+)"\)/);
    if (m) return { expr: `"${m[1]}"`, dynamic: false };
  }
  return null;
}

const btnText = (id) => `<FavoriteButton gameId={${id.expr}} className="shrink-0" />`;

// ---------- PASS A: mobile "All options" buttons ----------
// Collect anchors first (bottom-up to keep indices valid)
const anchors = [];
for (let i = 0; i < lines.length; i++) {
  if (!lines[i].includes("All options")) continue;
  if (i > 1400) break; // mobile region only
  // find the <button opener: same line or walk up
  let btnLine = -1, btnCol = -1;
  const same = lines[i].indexOf("<button");
  if (same >= 0) { btnLine = i; btnCol = same; }
  else {
    for (let j = i - 1; j >= Math.max(0, i - 8); j--) {
      const c = lines[j].indexOf("<button");
      if (c >= 0) { btnLine = j; btnCol = c; break; }
    }
  }
  if (btnLine < 0) { console.log("NO BUTTON for All options at line", i + 1); continue; }
  // skip if already has FavoriteButton nearby
  const window = lines.slice(Math.max(0, btnLine - 1), i + 1).join("\n");
  if (window.includes("FavoriteButton")) { console.log("already has fav at", i + 1); continue; }
  const g = findGameId(btnLine);
  if (!g) { console.log("NO GAMEID for All options at line", i + 1); continue; }
  anchors.push({ btnLine, btnCol, g });
}

// apply bottom-up
for (const a of anchors.sort((x, y) => y.btnLine - x.btnLine)) {
  const ins = btnText(a.g);
  if (a.btnLine === anchors.find(o => o.btnLine === a.btnLine && o.btnCol === a.btnCol) && lines[a.btnLine].includes("All options")) {
    // same-line case: splice before <button
    const line = lines[a.btnLine];
    const idx = line.indexOf("<button", a.btnCol);
    lines[a.btnLine] = line.slice(0, idx) + ins + line.slice(idx);
  } else {
    const ind = indentOf(lines[a.btnLine]);
    lines.splice(a.btnLine, 0, ind + ins);
  }
}
console.log("mobile insertions:", anchors.length);

// ---------- PASS B: desktop dots ----------
// recompute line array after pass A
const src2 = lines.join("\n");
const lines2 = src2.split("\n");

const dotAnchors = [];
for (let i = 0; i < lines2.length; i++) {
  if (!lines2[i].includes("absolute top-3 right-3")) continue;
  if (i < 1400) continue; // desktop only
  // find the <div opener above the className line
  let divLine = -1;
  for (let j = i; j >= Math.max(0, i - 6); j--) {
    if (lines2[j].includes("<div")) { divLine = j; break; }
  }
  if (divLine < 0) { console.log("NO DIV for dot at", i + 1); continue; }
  // skip if FavoriteButton already adjacent
  const win = lines2.slice(Math.max(0, divLine - 2), i + 2).join("\n");
  if (win.includes("FavoriteButton")) { console.log("already has fav dot at", i + 1); continue; }
  // find gameId scanning backwards
  let g = null;
  for (let k = divLine; k >= Math.max(0, divLine - 150); k--) {
    const l = lines2[k];
    let m = l.match(/matchesGame\(quizGameId\(id\)\)/);
    if (m) { g = { expr: "quizGameId(id)" }; break; }
    m = l.match(/matchesGame\("([^"]+)"\)/);
    if (m) { g = { expr: `"${m[1]}"` }; break; }
  }
  if (!g) { console.log("NO GAMEID for dot at", i + 1); continue; }
  dotAnchors.push({ divLine, g });
}

for (const a of dotAnchors.sort((x, y) => y.divLine - x.divLine)) {
  const ind = indentOf(lines2[a.divLine]);
  lines2.splice(a.divLine, 0, `${ind}<FavoriteButton gameId={${a.g.expr}} className="absolute right-8 top-3 z-20" />`);
}
console.log("desktop insertions:", dotAnchors.length);

writeFileSync(file, lines2.join("\n"));
console.log("done");
