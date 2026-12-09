import { generateLiquidTubePuzzle, LIQUID_TUBE_LEVELS, LIQUID_TUBE_DIFFICULTIES, isLiquidTubeWon, canPour, pourAmount } from "./src/lib/liquid-tube.ts";
const levels = LIQUID_TUBE_DIFFICULTIES;
for (const d of levels) {
  const lvl = LIQUID_TUBE_LEVELS[d];
  let minMixed = 99, maxMixed = 0, fails = 0;
  const t0 = Date.now();
  for (let s = 0; s < 200; s++) {
    const tubes = generateLiquidTubePuzzle(d, s * 7919 + 13);
    const mixed = tubes.filter((t) => t.length > 0 && !t.every((c) => c === t[0])).length;
    minMixed = Math.min(minMixed, mixed); maxMixed = Math.max(maxMixed, mixed);
    if (isLiquidTubeWon({ difficulty: d, tubes, moves: 0, history: [], startedAt: 0, finishedAt: null, won: false })) fails++;
  }
  console.log(d, "colors", lvl.colors, "tubes", lvl.tubes, "mixed", minMixed + "-" + maxMixed, "alreadyWon", fails, "ms", Date.now() - t0);
}
// pour rule check
const t = [[0,0,1,1],[1,0,0,1],[],[]];
console.log("pour", canPour(t, 4, 0, 2), pourAmount(t, 4, 0, 2), JSON.stringify(t));
