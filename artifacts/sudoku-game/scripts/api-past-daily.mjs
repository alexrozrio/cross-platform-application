import fs from "node:fs";
import path from "node:path";

const dir = path.resolve(import.meta.dirname, "../../api-server/src/routes");
const files = [
  "animal-escape-games.ts", "aptitude-games.ts", "bolt-sort-games.ts", "box-push-games.ts",
  "color-loops-games.ts", "game-2048-games.ts", "jumble-games.ts", "light-connect-games.ts",
  "liquid-tube-games.ts", "mahjong-games.ts", "maths-operator-games.ts", "memory-order-games.ts",
  "minesweeper-games.ts", "odd-image-games.ts", "pipe-connect-games.ts", "quiz-games.ts",
  "ring-sort-games.ts", "rubiks-games.ts", "slide-puzzle-games.ts", "snake-games.ts",
  "traffic-jam-games.ts", "word-search-games.ts", "jigsaw-games.ts",
];

const INJECT = `\n  const parsedChallengeDate = challengeDateFrom(req.query.date);\n  if (parsedChallengeDate === null) { res.status(400).json({ error: "Invalid challenge date" }); return; }\n  const challengeDate = parsedChallengeDate ?? todayUtc();`;
const INJECT_POST = `\n  const parsedDailyDate = dailyDate === undefined ? undefined : challengeDateFrom(dailyDate);\n  if (parsedDailyDate === null) { res.status(400).json({ error: "Daily challenge date is invalid or is in the future" }); return; }\n  const challengeDate = parsedDailyDate ?? null;`;

function sliceToNextRouter(src, startIdx) {
  const next = src.indexOf("\nrouter.", startIdx + 1);
  return { start: startIdx, end: next === -1 ? src.length : next, text: src.slice(startIdx, next === -1 ? src.length : next) };
}

const report = [];
for (const file of files) {
  const fp = path.join(dir, file);
  let src = fs.readFileSync(fp, "utf8");
  const notes = [];
  const orig = src;

  // 1. import
  if (!src.includes('utils/daily-date')) {
    const importLines = [...src.matchAll(/^import .*$/gm)];
    const last = importLines[importLines.length - 1];
    src = src.slice(0, last.index + last[0].length) + `\nimport { challengeDateFrom } from "../utils/daily-date";` + src.slice(last.index + last[0].length);
  }

  // 2. config GET — route path ending in daily-challenge" (no sub-path)
  {
    const re = /router\.get\("([^"]*daily-challenge)",/g;
    let m;
    while ((m = re.exec(src))) {
      const p = m[1];
      if (/\/(status|leaderboard|history)/.test(p)) continue;
      const sl = sliceToNextRouter(src, m.index);
      let t = sl.text.replace(/\(_req, res\)/, "(req, res)");
      const braceIdx = t.indexOf("=> {");
      if (braceIdx !== -1 && t.includes("todayUtc()")) {
        t = t.slice(0, braceIdx + 4) + INJECT + t.slice(braceIdx + 4).replaceAll("todayUtc()", "challengeDate");
        notes.push("config");
      }
      src = src.slice(0, sl.start) + t + src.slice(sl.end);
      break;
    }
  }

  // 3. status GET
  {
    const idx = src.indexOf("status/:profileId");
    if (idx !== -1) {
      const routeStart = src.lastIndexOf("router.get(", idx);
      const sl = sliceToNextRouter(src, routeStart);
      let t = sl.text;
      const braceIdx = t.indexOf("=> {");
      if (braceIdx !== -1 && t.includes("todayUtc()")) {
        t = t.slice(0, braceIdx + 4) + INJECT + t.slice(braceIdx + 4).replaceAll("todayUtc()", "challengeDate");
        notes.push("status");
      }
      src = src.slice(0, sl.start) + t + src.slice(sl.end);
    }
  }

  // 4. leaderboard GET
  {
    const idx = src.indexOf("daily-challenge/leaderboard");
    if (idx !== -1) {
      const routeStart = src.lastIndexOf("router.get(", idx);
      const sl = sliceToNextRouter(src, routeStart);
      let t = sl.text.replace(/\(_req, res\)/, "(req, res)");
      const braceIdx = t.indexOf("=> {");
      if (braceIdx !== -1 && t.includes("todayUtc()")) {
        t = t.slice(0, braceIdx + 4) + INJECT + t.slice(braceIdx + 4).replaceAll("todayUtc()", "challengeDate");
        notes.push("leaderboard");
      }
      src = src.slice(0, sl.start) + t + src.slice(sl.end);
    }
  }

  // 5. create POST — the post route whose slice contains dailyDate + db.insert
  {
    const postRe = /router\.post\(/g;
    let m;
    while ((m = postRe.exec(src))) {
      const sl = sliceToNextRouter(src, m.index);
      if (!sl.text.includes("dailyDate") || !sl.text.includes("db.insert")) continue;
      let t = sl.text;
      // inject after destructure line containing dailyDate ... req.body
      const lines = t.split("\n");
      let injIdx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (/req\.body/.test(lines[i]) && /dailyDate/.test(lines[i])) { injIdx = i; break; }
      }
      if (injIdx === -1) {
        // fallback: before first dailyDate === todayUtc() or body.dailyDate usage
        for (let i = 0; i < lines.length; i++) {
          if (/dailyDate === todayUtc\(\)|body\.dailyDate/.test(lines[i])) { injIdx = i - 1; break; }
        }
      }
      // remove the not-current guard line
      const filtered = lines.filter((l) => !/dailyDate !== undefined && dailyDate !== todayUtc\(\)/.test(l));
      if (injIdx !== -1) {
        // recompute injIdx after filter (line numbers shifted if guard was before)
        let idx2 = -1;
        for (let i = 0; i < filtered.length; i++) {
          if (/req\.body/.test(filtered[i]) && /dailyDate/.test(filtered[i])) { idx2 = i; break; }
        }
        if (idx2 === -1) {
          for (let i = 0; i < filtered.length; i++) {
            if (/dailyDate === todayUtc\(\)|body\.dailyDate/.test(filtered[i])) { idx2 = i - 1; break; }
          }
        }
        if (idx2 !== -1) {
          filtered.splice(idx2 + 1, 0, ...INJECT_POST.trim().split("\n"));
          notes.push("post");
        } else notes.push("POST-INJECT-FAIL");
      } else notes.push("POST-INJECT-FAIL");

      let t2 = filtered.join("\n");
      t2 = t2.replaceAll("dailyDate: dailyDate === todayUtc() ? todayUtc() : null", "dailyDate: challengeDate");
      t2 = t2.replaceAll("dailyDate === todayUtc()", "challengeDate !== null");
      t2 = t2.replaceAll("todayUtc()", "challengeDate");
      src = src.slice(0, sl.start) + t2 + src.slice(sl.end);
      break;
    }
  }

  if (src !== orig) fs.writeFileSync(fp, src);
  report.push(`${file}: ${notes.join(",") || "NOCHANGE"}`);
}
console.log(report.join("\n"));
