import fs from "node:fs";
import path from "node:path";

const dir = path.resolve(import.meta.dirname, "../src/pages");
const files = [
  "animal-escape-challenge.tsx", "aptitude-challenge.tsx", "bolt-sort-challenge.tsx",
  "box-push-challenge.tsx", "color-loops-challenge.tsx", "game-2048-challenge.tsx",
  "jumble-challenge.tsx", "light-connect-challenge.tsx", "liquid-tube-challenge.tsx",
  "mahjong-challenge.tsx", "maths-operator-challenge.tsx", "memory-order-challenge.tsx",
  "minesweeper-challenge.tsx", "odd-images-challenge.tsx", "pipe-connect-challenge.tsx",
  "ring-sort-challenge.tsx", "slide-puzzle-challenge.tsx", "snake-challenge.tsx",
  "traffic-jam-challenge.tsx", "word-search-challenge.tsx",
];

const INPUT_LINE = `      <div className="flex items-center gap-2"><input type="date" aria-label="Challenge date" title="Pick a past date to replay that day's challenge" value={challengeDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setChallengeDate(e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-sm" />{challengeDate && <button type="button" onClick={() => setChallengeDate("")} className="text-xs font-medium text-primary hover:underline">Today</button>}</div>`;

for (const file of files) {
  const fp = path.join(dir, file);
  let src = fs.readFileSync(fp, "utf8");
  const notes = [];
  const orig = src;

  // 1. useState import
  if (!/from "react"/.test(src)) {
    src = src.replace('import { useQuery } from "@tanstack/react-query";', 'import { useState } from "react";\nimport { useQuery } from "@tanstack/react-query";');
    notes.push("react-import");
  } else if (!/\buseState\b/.test(src)) {
    src = src.replace(/import \{([^}]*)\} from "react";/, (m, g) => `import {${g.trimEnd()}, useState } from "react";`);
    notes.push("react-import2");
  }

  // 2. state + dateQuery after useAuth line
  if (!src.includes("challengeDate")) {
    src = src.replace(/(const \{ profileId \} = useAuth\(\);)/, `$1\n  const [challengeDate, setChallengeDate] = useState("");\n  const dateQuery = challengeDate ? \`?date=\${challengeDate}\` : "";`);
    notes.push("state");
  }

  // 3. customFetch URLs containing daily-challenge: quoted strings -> template+dateQuery
  src = src.replace(/customFetch(<[^>]*>)?\(\s*"([^"]*daily-challenge[^"]*)"\s*\)/g,
    (m, g, url) => `customFetch${g ?? ""}(\`${url}\${dateQuery}\`)`);
  // template literals -> append ${dateQuery} before closing backtick
  src = src.replace(/customFetch(<[^>]*>)?\(\s*(`[^`]*daily-challenge[^`]*`)\s*\)/g,
    (m, g, tpl) => `customFetch${g ?? ""}(${tpl.slice(0, -1)}\${dateQuery}\`)`);
  notes.push("fetch");

  // 4. queryKey arrays containing daily-challenge -> add challengeDate
  src = src.replace(/queryKey:\s*\[([^\]\n]*daily-challenge[^\]\n]*)\]/g, "queryKey: [$1, challengeDate]");
  notes.push("keys");

  // 5. date input after the CalendarDays display line
  const lines = src.split("\n");
  const idx = lines.findIndex((l) => l.includes("CalendarDays size={16}"));
  if (idx !== -1 && !lines[idx + 1]?.includes('type="date"')) {
    lines.splice(idx + 1, 0, INPUT_LINE);
    src = lines.join("\n");
    notes.push("input");
  } else notes.push("INPUT-FAIL");

  if (src !== orig) fs.writeFileSync(fp, src);
  console.log(`${file}: ${notes.join(",")}`);
}
