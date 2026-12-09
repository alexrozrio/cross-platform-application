const fs = require("fs");
const path = require("path");
const dir = path.join(__dirname, "..", "src", "routes");
const files = {
  "animal-escape-games.ts": "didWin ? 1 : clientProgress",
  "bolt-sort-games.ts": "didWin ? 1 : clientProgress",
  "box-push-games.ts": "didWin ? 1 : clientProgress",
  "color-loops-games.ts": "didWin ? 1 : clientProgress",
  "light-connect-games.ts": "didWin ? 1 : clientProgress",
  "liquid-tube-games.ts": "didWin ? 1 : clientProgress",
  "pipe-connect-games.ts": "didWin ? 1 : clientProgress",
  "ring-sort-games.ts": "didWin ? 1 : clientProgress",
  "traffic-jam-games.ts": "didWin ? 1 : clientProgress",
  "aptitude-games.ts": "clientProgress",
  "jumble-games.ts": "clientProgress",
  "maths-operator-games.ts": "clientProgress",
  "snake-games.ts": "Math.min(1, safeFoodEaten / Math.max(1, targetFoods))",
  "game-2048-games.ts": "reachedTarget ? 1 : Math.min(1, Math.max(0, (Math.log2(Math.max(2, safeMaxTile)) - 1) / Math.max(1, Math.log2(TARGET_TILES[difficulty]) - 1)))",
};
const prelude = "  const progressRaw = (req.body as { progress?: unknown }).progress;\n  const clientProgress = typeof progressRaw === \"number\" && Number.isFinite(progressRaw) ? Math.min(1, Math.max(0, progressRaw)) : 1;\n";
for (const [file, expr] of Object.entries(files)) {
  const fp = path.join(dir, file);
  let src = fs.readFileSync(fp, "utf8");
  const m = src.match(/  const points = calculatePoints\(([^;]+)\);/);
  if (!m) { console.log("NO POINTS MATCH", file); continue; }
  const needsClient = expr.includes("clientProgress");
  const factorLines = (needsClient ? prelude : "") + "  const progressFactor = " + expr + ";\n";
  src = src.replace(m[0], factorLines + "  const points = Math.round(calculatePoints(" + m[1] + ") * progressFactor);");
  const xpOld = "existing.profileId ? Math.max(1, Math.round(XP_REWARDS[difficulty] * rewardFactor)) : 0";
  const gemsOld = "existing.profileId ? Math.max(1, Math.round(GEM_REWARDS[difficulty] * rewardFactor)) : 0";
  if (!src.includes(xpOld) || !src.includes(gemsOld)) { console.log("NO XP/GEMS MATCH", file); continue; }
  src = src.replace(xpOld, "existing.profileId && progressFactor > 0 ? Math.max(1, Math.round(XP_REWARDS[difficulty] * rewardFactor * progressFactor)) : 0");
  src = src.replace(gemsOld, "existing.profileId && progressFactor > 0 ? Math.max(1, Math.round(GEM_REWARDS[difficulty] * rewardFactor * progressFactor)) : 0");
  fs.writeFileSync(fp, src);
  console.log("OK", file);
}
