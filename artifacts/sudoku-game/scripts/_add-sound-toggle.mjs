// One-off: insert <GameSoundToggle sounds={sounds} /> as first child of each
// game's in-game top controls bar, and add the import.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = new URL("../src/pages/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

const FILES = [
  "animal-escape", "aptitude", "bolt-sort", "box-push", "color-loops",
  "game-2048", "jumble", "light-connect", "liquid-tube", "mahjong",
  "maths-operator", "minesweeper", "odd-images", "pipe-connect", "ring-sort",
  "slide-puzzle", "snake", "traffic-jam", "word-search",
];

for (const f of FILES) {
  const path = join(DIR, f + ".tsx");
  let src = readFileSync(path, "utf8");
  if (src.includes("GameSoundToggle")) { console.log("SKIP", f); continue; }
  if (!/const sounds = useSound/.test(src)) { console.log("NO sounds in", f); continue; }

  const re = /(\n([ \t]*)<div className="[^"]*overflow-x-auto justify-center[^"]*">)/;
  const m = src.match(re);
  if (!m) { console.log("NO BAR", f); continue; }

  const indent = m[2] + "  ";
  src = src.replace(re, `$1\n${indent}<GameSoundToggle sounds={sounds} />`);

  if (src.includes('from "@/components/game-page-header"')) {
    src = src.replace(/(import \{ GamePageHeader \} from "@\/components\/game-page-header";)/,
      `$1\nimport { GameSoundToggle } from "@/components/game-sound-toggle";`);
  } else if (src.includes("from '@/components/game-page-header'")) {
    src = src.replace(/(import \{ GamePageHeader \} from '@\/components\/game-page-header';)/,
      `$1\nimport { GameSoundToggle } from '@/components/game-sound-toggle';`);
  } else {
    console.log("NO header import anchor in", f);
    continue;
  }

  writeFileSync(path, src);
  console.log("OK", f);
}
