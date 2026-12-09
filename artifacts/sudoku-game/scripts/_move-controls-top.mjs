// Move Undo/Reset/Paused-chip from bottom GameStatsBar children into the
// in-game top controls bar (before the Pause button) for the 6 board puzzles
// that have them. light-connect & pipe-connect have no undo/reset.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = new URL("../src/pages/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

const FILES = {
  "animal-escape": { undo: "Undo move", reset: "Reset pen", accent: "amber" },
  "box-push": { undo: "Undo move", reset: "Reset board", accent: "amber" },
  "color-loops": { undo: "Undo path", reset: "Reset board", accent: "rose" },
  "liquid-tube": { undo: "Undo pour", reset: "Reset tubes", accent: "cyan" },
  "ring-sort": { undo: "Undo move", reset: "Reset pegs", accent: "violet" },
  "traffic-jam": { undo: "Undo move", reset: "Reset traffic", accent: "rose" },
};

for (const [f, meta] of Object.entries(FILES)) {
  const path = join(DIR, f + ".tsx");
  const lines = readFileSync(path, "utf8").split("\n");

  // 1) extract the 3 child lines inside <GameStatsBar>...</GameStatsBar>
  const barStart = lines.findIndex((l) => l.includes("<GameStatsBar"));
  const barEnd = lines.findIndex((l) => l.includes("</GameStatsBar>"));
  if (barStart === -1 || barEnd === -1) { console.log("NO BAR", f); continue; }

  const childIdx = [];
  for (let i = barStart + 1; i < barEnd; i++) {
    if (/onClick=\{undoMove\}|onClick=\{resetBoard\}|\{paused && <span/.test(lines[i])) childIdx.push(i);
  }
  if (childIdx.length !== 3) { console.log("EXPECTED 3 children, got", childIdx.length, f, childIdx); continue; }

  const moved = childIdx.map((i) => lines[i]);
  // remove from bottom (desc order)
  for (const i of [...childIdx].sort((a, b) => b - a)) lines.splice(i, 1);

  // if GameStatsBar now has no children, self-close it
  const newEnd = lines.findIndex((l) => l.includes("</GameStatsBar>"));
  const newStart = lines.findIndex((l) => l.includes("<GameStatsBar"));
  const gtIdx = lines.findIndex((l, i) => i > newStart && i < newEnd && /^\s*>\s*$/.test(l));
  const hasChildren = gtIdx !== -1 && lines.slice(gtIdx + 1, newEnd).some((l) => l.trim() !== "");
  if (gtIdx !== -1 && !hasChildren) {
    lines[gtIdx] = lines[gtIdx].replace(/>\s*$/, "/>");
    lines.splice(newEnd, 1); // remove </GameStatsBar>
  }

  // 2) insert moved lines before the Pause Button in the top bar
  const pauseIdx = lines.findIndex((l) => l.includes("setPaused((p) => !p)") && l.includes("<Button"));
  if (pauseIdx === -1) { console.log("NO PAUSE BTN", f); continue; }
  const indent = lines[pauseIdx].match(/^\s*/)[0];
  lines.splice(pauseIdx, 0, ...moved.map((l) => indent + l.trim()));

  writeFileSync(path, lines.join("\n"));
  console.log("OK", f);
}
