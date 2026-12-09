import { readFileSync } from "node:fs";
import { join } from "node:path";
const DIR = new URL("../src/pages/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const files = ["animal-escape","aptitude","box-push","color-loops","game-2048","jumble","light-connect","liquid-tube","mahjong","maths-operator","minesweeper","odd-images","pipe-connect","quiz","ring-sort","slide-puzzle","snake","traffic-jam","word-search","jigsaw","memory","bolt-sort"];
for (const f of files) {
  const src = readFileSync(join(DIR, f + ".tsx"), "utf8");
  const body = src.replace(/import[\s\S]*?from\s+['"][^'"]+['"];?/g, "");
  const unused = ["ArrowLeft", "Volume2", "VolumeX", "FavoriteButton", "Button"].filter(
    (id) => !new RegExp(`\\b${id}\\b`).test(body),
  );
  if (unused.length) console.log(f, "UNUSED:", unused.join(", "));
}
console.log("done");
