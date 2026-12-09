import { readFileSync, writeFileSync } from "node:fs";
const f = "src/pages/portal.tsx";
const lines = readFileSync(f, "utf8").split("\n");
const LABELS = ["Number Games", "Word Games", "Memory & Focus", "Puzzle Games", "Arcade Classics", "Quiz & Aptitude", "Tile Classics", "Sliding Puzzles", "Connect & Flow", "Sort & Stack"];
const out = lines.filter((l) => !(l.includes("tracking-[0.18em]") && l.trimEnd().endsWith("</p>") && LABELS.some((lb) => l.includes(`>${lb}</p>`))));
writeFileSync(f, out.join("\n"));
console.log(`removed ${lines.length - out.length} header lines`);
