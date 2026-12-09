import fs from "node:fs";
import path from "node:path";

const fp = path.resolve(import.meta.dirname, "../src/pages/portal.tsx");
const lines = fs.readFileSync(fp, "utf8").split("\n");

// Mobile quick-launch box view lives between the MOBILE and DESKTOP banners.
const start = lines.findIndex((l) => l.includes("MOBILE QUICK LAUNCH"));
const end = lines.findIndex((l, i) => i > start && l.includes("DESKTOP"));
if (start < 0 || end < 0) { console.log("markers not found", start, end); process.exit(1); }
console.log(`scoping lines ${start + 1}..${end}`);

const segment = lines.slice(start, end).join("\n");
const counts = {};
const bump = (key, n) => { counts[key] = (counts[key] ?? 0) + n; };

let s = segment;
const rep = (from, to) => {
  const n = s.split(from).length - 1;
  s = s.split(from).join(to);
  bump(`${from.slice(0, 40)} -> ${to.slice(0, 30)}`, n);
};

// Tighter card padding (regular + featured cards)
rep("p-4 shadow-xl", "p-3 shadow-xl");
rep("p-4 space-y-3 shadow-xl", "p-3 space-y-2 shadow-xl");
// Smaller cover thumbnails in card headers
rep("h-10 w-10 shrink-0 rounded-xl", "h-9 w-9 shrink-0 rounded-xl");
// Slightly smaller titles
rep("text-xl font-black leading-tight", "text-lg font-black leading-tight");
rep("text-xl font-bold leading-tight", "text-lg font-bold leading-tight");
// Compact level buttons
rep("min-h-[58px]", "min-h-[46px]");
rep("px-1 py-2 shadow-sm transition-all", "px-1 py-1 shadow-sm transition-all");
// Tighter level grid spacing
rep("mt-2 grid gap-1.5", "mt-1.5 grid gap-1");
// Tighter gaps between cards/sections in the mobile column
rep('className="md:hidden space-y-3 mb-6"', 'className="md:hidden space-y-2 mb-6"');

lines.splice(start, end - start, ...s.split("\n"));
fs.writeFileSync(fp, lines.join("\n"));
console.log(counts);
