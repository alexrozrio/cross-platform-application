import { readFileSync, writeFileSync } from "node:fs";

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
  const id = hrefToId(text);
  return id ?? "???";
}

// ---- locate the two daily-challenge lists ----
// mobile: CollapsibleContent.space-y-2 (first occurrence after line ~1200)
// desktop: div.grid.grid-cols-2.gap-3.lg:grid-cols-3 inside Daily Challenges (desktop)
const mobContentOpen = lines.findIndex((l) => l.includes('CollapsibleContent className="space-y-2 pt-3"'));
const mobContentClose = lines.findIndex((l, i) => i > mobContentOpen && l.includes("</CollapsibleContent>"));

// desktop: find the daily challenges collapsible (second Collapsible with Daily Challenges), then its grid div
const deskCollapsible = lines.findIndex((l, i) => i > 2000 && l.includes("Daily Challenges (desktop)"));
const gridOpen = lines.findIndex((l, i) => i > deskCollapsible && l.includes("grid grid-cols-2 gap-3 lg:grid-cols-3"));
const deskContentClose = lines.findIndex((l, i) => i > gridOpen && l.includes("</CollapsibleContent>"));
let deskClose = deskContentClose - 1;
while (deskClose > gridOpen && lines[deskClose].trim() === "") deskClose--;

console.log("mobile daily content:", mobContentOpen + 1, "->", mobContentClose + 1);
console.log("desktop daily grid:", gridOpen + 1, "->", deskClose + 1);

if (mobContentOpen < 0 || mobContentClose <= mobContentOpen) throw new Error("mobile daily anchors not found");
if (deskCollapsible < 0 || gridOpen <= deskCollapsible || deskClose <= gridOpen) throw new Error("desktop daily anchors not found");
if (!lines[deskClose].includes("</div>")) throw new Error(`deskClose not a </div>: ${deskClose + 1} ${lines[deskClose]}`);
if (!(mobContentClose < deskCollapsible)) throw new Error("anchor order wrong");

import { copyFileSync } from "node:fs";
copyFileSync(file, file + ".bak-daily-group");

function getBlocks(start, end, indent) {
  const re = new RegExp(`^ {${indent}}(<button|\\{)`);
  const starts = [];
  for (let i = start; i < end; i++) if (re.test(lines[i])) starts.push(i);
  const raw = [];
  for (let k = 0; k < starts.length; k++) {
    const s = starts[k];
    const e = k + 1 < starts.length ? starts[k + 1] : end;
    raw.push({ start: s, end: e, text: lines.slice(s, e).join("\n") });
  }
  // merge lone comment lines and unclosed openers into next block
  const out = [];
  for (let k = 0; k < raw.length; k++) {
    let b = raw[k];
    for (;;) {
      const t = b.text.trim();
      const loneComment = !t.includes("\n") && /^\{\/\*[^]*\*\/\}$/.test(t);
      const opener = t.endsWith("(") || t.endsWith("{");
      if ((loneComment || opener) && k + 1 < raw.length) {
        const nxt = raw[k + 1];
        b = { start: b.start, end: nxt.end, text: b.text + (b.text.endsWith("\n") ? "" : "\n") + nxt.text };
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
  const inner = " ".repeat(indent + 2);
  const cls = colSpan
    ? "col-span-full px-1 pt-1 text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground"
    : "px-1 pt-1 text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground";
  return `${pad}<p className="${cls}">${CAT_LABEL[cat]}</p>`;
}

function regroup(start, end, indent, colSpan) {
  const blocks = getBlocks(start, end, indent);
  for (const b of blocks) {
    b.id = classify(b.text);
    if (b.id === "???") throw new Error(`unclassified block at line ${b.start + 1}: ${lines[b.start].trim().slice(0, 80)}`);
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
const deskContent = regroup(gridOpen + 1, deskClose, 14, true);
const mobContent = regroup(mobContentOpen + 1, mobContentClose, 12, false);

const out = [];
out.push(...lines.slice(0, mobContentOpen + 1));
out.push(mobContent);
out.push(...lines.slice(mobContentClose, gridOpen + 1));
out.push(deskContent);
out.push(...lines.slice(deskClose));
writeFileSync(file, out.join("\n"));
console.log("done");
