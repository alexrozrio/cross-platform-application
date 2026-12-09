import { readFileSync, writeFileSync, copyFileSync } from "node:fs";

const file = "src/pages/portal.tsx";
const lines = readFileSync(file, "utf8").split("\n");

const CAT_ORDER = ["number", "word", "memory", "tiles", "sliding", "connect", "sorting", "arcade", "quiz"];
const CAT_LABEL = {
  number: "Number Games",
  word: "Word Games",
  memory: "Memory & Focus",
  tiles: "Tile Classics",
  sliding: "Sliding Puzzles",
  connect: "Connect & Flow",
  sorting: "Sort & Stack",
  arcade: "Arcade Classics",
  quiz: "Quiz & Aptitude",
};
const ID_TO_CAT = {};
for (const id of ["sudoku", "game-2048", "maths-operator"]) ID_TO_CAT[id] = "number";
for (const id of ["word-search", "jumble"]) ID_TO_CAT[id] = "word";
for (const id of ["memory", "memory-order", "odd-images"]) ID_TO_CAT[id] = "memory";
for (const id of ["jigsaw", "mahjong"]) ID_TO_CAT[id] = "tiles";
for (const id of ["slide-puzzle", "traffic-jam", "animal-escape"]) ID_TO_CAT[id] = "sliding";
for (const id of ["pipe-connect", "light-connect", "color-loops"]) ID_TO_CAT[id] = "connect";
for (const id of ["box-push", "liquid-tube", "ring-sort", "bolt-sort"]) ID_TO_CAT[id] = "sorting";
for (const id of ["minesweeper", "snake", "rubiks"]) ID_TO_CAT[id] = "arcade";
ID_TO_CAT["aptitude"] = "quiz";
ID_TO_CAT["quiz"] = "quiz";

function hrefToId(text) {
  const m = text.match(/setLocation\("([^"]+)"\)/) || text.match(/setLocation\(`([^`]+)`\)/);
  if (!m) return null;
  const href = m[1];
  if (href === "/daily-challenge") return "sudoku";
  if (href.startsWith("/quiz-challenge")) return "quiz";
  const c = href.match(/\/([a-z0-9-]+?)(?:-challenge|\?|\/|$)/);
  if (!c) return null;
  let id = c[1];
  if (id.endsWith("-challenge")) id = id.slice(0, -10);
  return id;
}

function classify(text) {
  if (text.includes("QUIZ_SUBJECTS")) return "quiz";
  const mm = text.match(/matchesGame\("([^"]+)"\)/);
  if (mm) return mm[1];
  if (text.includes("sudokuGamePath") || text.includes("Resume Sudoku")) return "sudoku";
  if (text.includes("Resume Memory")) return "memory";
  if (text.includes("Resume Jigsaw")) return "jigsaw";
  const id = hrefToId(text);
  return id ?? "???";
}

// ---- locate regions ----
const mobBoxOpen = lines.findIndex((l) => l.includes('{gameView === "box" ? ('));
const mobFragOpen = lines.findIndex((l, i) => i > mobBoxOpen && l.trim() === "<>");
const mobEnd = lines.findIndex((l, i) => i > mobFragOpen && l.includes('PortalGameEntries view="box"'));

const deskBoxOpen = lines.findIndex((l, i) => i > mobEnd && l.includes('{gameView === "box" ? ('));
const deskGridOpen = lines.findIndex((l, i) => i > deskBoxOpen && l.includes("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"));
const deskEnd = lines.findIndex((l, i) => i > deskGridOpen && l.includes('PortalGameEntries view="box"'));

console.log("mobile:", mobFragOpen + 1, "->", mobEnd);
console.log("desktop:", deskGridOpen + 1, "->", deskEnd);

if (mobBoxOpen < 0 || mobFragOpen < 0 || mobEnd <= mobFragOpen) throw new Error("mobile anchors");
if (deskBoxOpen < 0 || deskGridOpen <= deskBoxOpen || deskEnd <= deskGridOpen) throw new Error("desktop anchors");
if (!(mobEnd < deskBoxOpen)) throw new Error("order");

copyFileSync(file, file + ".bak-box-group");

function getBlocks(start, end, indent) {
  // top-level block starters: comment, JSX element with matchesGame, or { expression
  const re = new RegExp(`^ {${indent}}(\\{/\\*|<div |<section |<button|\\{)`);
  const closeRe = new RegExp(`^ {${indent}}</`);
  const starts = [];
  for (let i = start; i < end; i++) {
    if (re.test(lines[i]) && !closeRe.test(lines[i])) starts.push(i);
  }
  const raw = [];
  for (let k = 0; k < starts.length; k++) {
    const s = starts[k];
    const e = k + 1 < starts.length ? starts[k + 1] : end;
    raw.push({ start: s, end: e, text: lines.slice(s, e).join("\n") });
  }
  // merge lone comments and unclosed openers into the next block
  const out = [];
  for (let k = 0; k < raw.length; k++) {
    let b = raw[k];
    for (;;) {
      const t = b.text.trim();
      const loneComment = !t.includes("\n") && /^\{\/\*[^]*\*\/\}$/.test(t);
      const opener = t.endsWith("(") || t.endsWith("{");
      if ((loneComment || opener) && k + 1 < raw.length) {
        const nxt = raw[k + 1];
        b = { start: b.start, end: nxt.end, text: b.text + "\n" + nxt.text };
        k++;
        continue;
      }
      break;
    }
    out.push(b);
  }
  return out;
}

function headerBlock(cat, indent, colSpan) {
  const pad = " ".repeat(indent);
  const span = colSpan ? "col-span-full " : "";
  return `${pad}<p className={\`px-1 pt-3 ${span}text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground \${portalCategoryVisible.get("${cat}") ? "" : "hidden"}\`}>${CAT_LABEL[cat]}</p>`;
}

function regroup(start, end, indent, colSpan) {
  const blocks = getBlocks(start, end, indent);
  for (const b of blocks) {
    b.id = classify(b.text);
    if (b.id === "???" || !ID_TO_CAT[b.id]) {
      throw new Error(`unclassified block at line ${b.start + 1}: ${lines[b.start].trim().slice(0, 100)}`);
    }
  }
  const rank = (b) => CAT_ORDER.indexOf(ID_TO_CAT[b.id]);
  const sorted = [...blocks].sort((a, b) => rank(a) - rank(b));
  const result = [];
  let lastCat = null;
  for (const b of sorted) {
    const cat = ID_TO_CAT[b.id];
    if (cat !== lastCat) {
      result.push(headerBlock(cat, indent, colSpan));
      lastCat = cat;
    }
    result.push(b.text.replace(/\s+$/, ""));
  }
  return result.join("\n\n");
}

// desktop first (higher line numbers)
const deskContent = regroup(deskGridOpen + 1, deskEnd, 12, true);
const mobContent = regroup(mobFragOpen + 1, mobEnd, 8, false);

const out = [];
out.push(...lines.slice(0, mobFragOpen + 1));
out.push(mobContent);
out.push(...lines.slice(mobEnd, deskGridOpen + 1));
out.push(deskContent);
out.push(...lines.slice(deskEnd));
writeFileSync(file, out.join("\n"));
console.log("done");
