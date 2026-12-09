import fs from "node:fs";
import path from "node:path";
const dir = path.resolve(import.meta.dirname, "../src/pages");
const files = fs.readdirSync(dir).filter((f) => f.endsWith("-challenge.tsx") && !["daily-challenge.tsx", "memory-challenge.tsx", "jigsaw-challenge.tsx", "quiz-challenge.tsx"].includes(f));
const BAD = "${dateQuery}${dateQuery}";
const GOOD = "${dateQuery}";
for (const f of files) {
  const fp = path.join(dir, f);
  const s = fs.readFileSync(fp, "utf8");
  const count = s.split(BAD).length - 1;
  if (count) fs.writeFileSync(fp, s.replaceAll(BAD, GOOD));
  console.log(f, count);
}
