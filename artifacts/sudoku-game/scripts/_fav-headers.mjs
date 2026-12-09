import { readFileSync, writeFileSync } from "node:fs";

// file -> gameId
const files = {
  "animal-escape.tsx": "animal-escape",
  "aptitude.tsx": "aptitude",
  "bolt-sort.tsx": "bolt-sort",
  "box-push.tsx": "box-push",
  "color-loops.tsx": "color-loops",
  "game-2048.tsx": "game-2048",
  "jumble.tsx": "jumble",
  "light-connect.tsx": "light-connect",
  "liquid-tube.tsx": "liquid-tube",
  "mahjong.tsx": "mahjong",
  "maths-operator.tsx": "maths-operator",
  "memory-order.tsx": "memory-order",
  "minesweeper.tsx": "minesweeper",
  "odd-images.tsx": "odd-images",
  "pipe-connect.tsx": "pipe-connect",
  "ring-sort.tsx": "ring-sort",
  "slide-puzzle.tsx": "slide-puzzle",
  "snake.tsx": "snake",
  "traffic-jam.tsx": "traffic-jam",
  "word-search.tsx": "word-search",
};

const PATTERN = 'aria-label={sounds.enabled ? "Mute sounds" : "Enable sounds"} onClick={sounds.toggle}';

for (const [file, gameId] of Object.entries(files)) {
  const path = `src/pages/${file}`;
  let src = readFileSync(path, "utf8");
  const lines = src.split("\n");
  let inserted = 0;
  const out = [];
  for (const line of lines) {
    if (line.includes(PATTERN) && line.includes("<Button") && !out.join("\n").slice(-400).includes("FavoriteButton")) {
      const indent = line.match(/^\s*/)[0];
      out.push(`${indent}<FavoriteButton gameId={"${gameId}"} className="relative z-10 shrink-0" />`);
      inserted++;
    }
    out.push(line);
  }
  if (inserted === 0) { console.log(`${file}: NO MATCH`); continue; }
  src = out.join("\n");
  // add import after the last existing import line
  if (!src.includes('from "@/components/favorite-button"') && !src.includes("from '@/components/favorite-button'")) {
    const importRe = /^import .*$/gm;
    let last = null, m;
    while ((m = importRe.exec(src))) last = m;
    if (last) {
      const insertAt = last.index + last[0].length;
      src = src.slice(0, insertAt) + `\nimport { FavoriteButton } from "@/components/favorite-button";` + src.slice(insertAt);
    } else {
      console.log(`${file}: NO IMPORT ANCHOR`);
      continue;
    }
  }
  writeFileSync(path, src);
  console.log(`${file}: ${inserted} insertion(s)`);
}
