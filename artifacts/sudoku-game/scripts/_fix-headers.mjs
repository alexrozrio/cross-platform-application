import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const DIR = new URL("../src/pages/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

for (const file of readdirSync(DIR).filter((f) => f.endsWith(".tsx"))) {
  const path = join(DIR, file);
  let src = readFileSync(path, "utf8");
  if (!src.includes("<GamePageHeader")) continue;

  const start = src.indexOf("<GamePageHeader");
  const end = src.indexOf("/>", start);
  if (end === -1) { console.log(`SKIP ${file}: no close`); continue; }
  let block = src.slice(start, end + 2);
  const orig = block;

  // onBack={() => (() => X)}  ->  onBack={X}
  block = block.replace(/onBack=\{\(\) => \((\(\) => .*)\)\}/, "onBack={$1}");
  // title={Plain Text} -> title={"Plain Text"}
  block = block.replace(/title=\{([^{}]+)\}/, (m, inner) =>
    /^[A-Za-z0-9 '&.,!?-]+$/.test(inner.trim()) ? `title={"${inner.trim()}"}` : m);
  // subtitle={{X}} -> subtitle={X}
  block = block.replace(/subtitle=\{\{(.*)\}\}/, "subtitle={$1}");
  // backLabel={Home} -> backLabel={"Home"}  (bare identifier only)
  block = block.replace(/backLabel=\{([A-Za-z]+)\}/, 'backLabel={"$1"}');

  if (block !== orig) {
    src = src.slice(0, start) + block + src.slice(end + 2);
    writeFileSync(path, src);
    console.log(`FIXED ${file}`);
  }
}
