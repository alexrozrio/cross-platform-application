import { readFileSync, writeFileSync } from "node:fs";
const f = "src/pages/portal.tsx";
let s = readFileSync(f, "utf8");
const map = {
  jigsaw: "tiles",
  "slide-puzzle": "sliding",
  "pipe-connect": "connect",
  "light-connect": "connect",
  "box-push": "sorting",
  "liquid-tube": "sorting",
  "color-loops": "connect",
  "ring-sort": "sorting",
  "bolt-sort": "sorting",
  "traffic-jam": "sliding",
  "animal-escape": "sliding",
  mahjong: "tiles",
};
for (const [id, cat] of Object.entries(map)) {
  const re = new RegExp(`(id: "${id}", category: ")puzzle(")`, "g");
  s = s.replace(re, `$1${cat}$2`);
}
writeFileSync(f, s);
console.log((s.match(/category: "(puzzle|tiles|sliding|connect|sorting)"/g) || []).join("\n"));
