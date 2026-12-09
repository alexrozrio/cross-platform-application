const fs = require("fs");
const f = "artifacts/sudoku-game/src/pages/leaderboard.tsx";
let src = fs.readFileSync(f, "utf8");
const startMarker = "🧩 Jigsaw — base points by board size";
const endMarker = "{/* Game Modes */}";
const si = src.indexOf(startMarker);
const ei = src.indexOf(endMarker);
if (si < 0 || ei < 0 || ei < si) { console.log("markers not found", si, ei); process.exit(1); }
const divStart = src.lastIndexOf("          <div>", si);
if (divStart < 0) { console.log("div start not found"); process.exit(1); }
const replacement = `          {/* Base points — every game, grouped by tier */}
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Base points — every game
            </p>
            <p className="text-xs text-muted-foreground mb-2">
              Base points per level (progression order — games with custom
              level names show their sizes in the same order). Full formulas
              are in each game's leaderboard tab.
            </p>
            <div className="rounded-xl border overflow-x-auto text-xs">
              <div className="min-w-[560px]">
                <div className="grid grid-cols-[1.4fr_0.8fr_repeat(4,1fr)] bg-muted-foreground/15 text-[10px] font-semibold text-muted-foreground px-3 py-2">
                  <span>Game</span>
                  <span className="text-center">Tier</span>
                  <span className="text-center">①</span>
                  <span className="text-center">②</span>
                  <span className="text-center">③</span>
                  <span className="text-center">④</span>
                </div>
                {SCORE_TIER_ROWS.map((row, i) => (
                  <div key={row.game} className={\`grid grid-cols-[1.4fr_0.8fr_repeat(4,1fr)] px-3 py-1.5 text-xs \${i % 2 !== 0 ? "bg-muted/20" : ""}\`}>
                    <span className="font-semibold text-foreground">{row.game}</span>
                    <span className={\`text-center font-semibold \${TIER_META[row.tier].cls}\`}>{TIER_META[row.tier].label}</span>
                    {row.bases.map((b) => (
                      <span key={b} className="text-center font-mono">{b.toLocaleString()}</span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground mt-2">
              ①–④ = Easy → Expert for most games; board/grid/puzzle size order
              for the rest. Sudoku keeps its own scale — see the formula list.
            </p>
          </div>

          {/* Formulas at a glance */}
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Formulas at a glance
            </p>
            <div className="rounded-xl border px-4 py-3 space-y-1.5">
              {SCORE_FORMULAS.map((f) => (
                <p key={f.game} className="text-[11px] text-muted-foreground leading-relaxed">
                  <span className="font-semibold text-foreground">{f.game}</span>
                  {" — "}
                  <span className="font-mono">{f.formula}</span>
                </p>
              ))}
              <p className="text-[10px] text-muted-foreground italic pt-1">
                Every formula ends with a 10-point minimum. Time bonus = up to
                +50% for finishing under par. Daily &amp; friend challenges use
                the same formulas with shared seeds.
              </p>
            </div>
          </div>

          `;
src = src.slice(0, divStart) + replacement + src.slice(ei);
fs.writeFileSync(f, src);
console.log("spliced ok");
