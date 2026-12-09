import { readFileSync, writeFileSync } from "node:fs";

const file = "src/pages/portal.tsx";
const lines = readFileSync(file, "utf8").split("\n");
const out = [];
let fixed = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const m = line.match(/^(\s*)<FavoriteButton (gameId=\{[^}]+\}) className="shrink-0" \/>\s*$/);
  if (m && i + 1 < lines.length) {
    const next = lines[i + 1];
    // only merge when the next line is the header row containing the All-options button
    if (next.includes("All options") && next.includes("<button")) {
      const btnIdx = next.indexOf("<button");
      lines[i + 1] = next.slice(0, btnIdx) + `<FavoriteButton ${m[2]} className="shrink-0" />` + next.slice(btnIdx);
      fixed++;
      continue; // drop the standalone line
    }
  }
  out.push(line);
}

writeFileSync(file, out.join("\n"));
console.log("merged:", fixed);
