import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const DIR = new URL("../src/pages/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const OUT = [];
const files = readdirSync(DIR).filter((f) => f.endsWith(".tsx") && !f.includes("-challenge") && !f.includes("challenge"));
for (const f of files.sort()) {
  const src = readFileSync(join(DIR, f), "utf8");
  const lines = src.split("\n");
  // find all candidate control bars
  const bars = [];
  lines.forEach((l, i) => {
    if (/overflow-x-auto/.test(l) && /justify-center/.test(l)) bars.push(i);
  });
  if (!bars.length) { OUT.push(`\n########## ${f}: NO shared bar`); continue; }
  for (const b of bars) {
    // capture until a line that is just </div> at same-ish indent, max 25 lines
    let chunk = [];
    for (let i = b; i < Math.min(b + 25, lines.length); i++) {
      chunk.push(`${i + 1}: ${lines[i]}`);
      if (i > b && /^\s*<\/div>\s*$/.test(lines[i])) break;
    }
    OUT.push(`\n########## ${f} bar@${b + 1}\n` + chunk.join("\n"));
  }
}
writeFileSync(join(DIR, "..", "..", "scripts", "_bars-dump.txt"), OUT.join("\n"));
console.log("wrote", OUT.length, "sections");
