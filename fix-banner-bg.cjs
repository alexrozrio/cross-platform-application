const fs = require("fs");
const path = require("path");
const dir = "artifacts/sudoku-game/src/pages";
const files = ["animal-escape","aptitude","bolt-sort","box-push","color-loops","game-2048","jumble","light-connect","liquid-tube","maths-operator","minesweeper","pipe-connect","ring-sort","slide-puzzle","snake","traffic-jam"];
for (const f of files) {
  const p = path.join(dir, f + ".tsx");
  let s = fs.readFileSync(p, "utf8");
  const before = s;
  s = s.split("\n").map((l) =>
    l.includes("-challenge") && l.includes("50/60")
      ? l.replace(/bg-([a-z]+)-50\/60/g, "bg-$1-50").replace(/dark:bg-([a-z]+)-950\/20/g, "dark:bg-$1-950/40")
      : l
  ).join("\n");
  if (s !== before) { fs.writeFileSync(p, s); console.log(f, "updated"); }
  else console.log(f, "NO MATCH");
}
