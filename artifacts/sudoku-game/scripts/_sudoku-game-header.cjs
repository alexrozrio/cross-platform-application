const fs = require('fs');
const p = 'src/pages/game.tsx';
const lines = fs.readFileSync(p, 'utf8').split('\n');

const replacement = `      {/* Top controls — single line */}
      <div className="flex flex-nowrap items-center gap-1 overflow-x-auto justify-center rounded-xl border border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-indigo-100 px-2 py-1.5 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-indigo-950/60 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3">
        <GameSoundToggle sounds={sounds} />

        {!isDailyChallengeGame && (
          <>
            <Select
              value={game.puzzle?.difficulty ?? "easy"}
              onValueChange={(v) => handleQuickDifficultyChange(v as "easy" | "medium" | "hard" | "expert")}
              disabled={quickDifficultyLoading}
            >
              <SelectTrigger className="h-8 w-[4.5rem] shrink-0 px-1.5 text-[11px] font-semibold sm:w-auto sm:px-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {visibleDiffs.map((d) => (
                  <SelectItem key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={String(gridSize)}
              onValueChange={(v) => {
                const s = Number(v) as 3 | 4 | 6 | 9 | 16;
                setNewSize(s);
                void handleNewGame(s, newDiff);
              }}
              disabled={newGameLoading}
            >
              <SelectTrigger className="h-8 w-[6.25rem] shrink-0 px-1.5 text-[11px] font-semibold sm:w-auto sm:px-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {visibleSizes.map((s) => (
                  <SelectItem key={s} value={String(s)}>{GRID_LABELS[s] ?? \`\${s}×\${s}\`}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        )}

        {availableModes.length > 1 && (
          <div className="flex items-center gap-0.5 rounded-lg border border-border bg-muted/40 p-0.5 shrink-0">
            {availableModes.map((m) => (
              <button
                key={m}
                onClick={() => switchMode(m)}
                className={[
                  "flex items-center justify-center w-7 h-7 rounded text-[10px] font-bold transition-all",
                  mode === m
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                ].join(" ")}
                title={m === "number" ? "Numbers" : m === "alpha" ? "Letters" : "Images"}
              >
                {m === "number" ? "123" : m === "alpha" ? "ABC" : "\\u{1F5BC}"}
              </button>
            ))}
          </div>
        )}

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={() => setShowResetDialog(true)}
          aria-label="Reset puzzle"
          title="Reset puzzle"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={() => setIsPaused((p) => !p)}
          aria-label={isPaused ? "Resume" : "Pause"}
          title={isPaused ? "Resume" : "Pause"}
        >
          {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={() => setShowLeaveDialog(true)}
          aria-label="Leave game"
          title="Leave game"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
      </div>

      {/* Leave-game confirmation dialog */}
      <Dialog open={showLeaveDialog} onOpenChange={setShowLeaveDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Leave this game?</DialogTitle>
            <DialogDescription>
               Leaving abandons this game. You won’t be able to resume it from the game screen.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" className="flex-1" onClick={() => setShowLeaveDialog(false)}>
              Keep Playing
            </Button>
            <Button className="flex-1" onClick={() => {
              // Mark locally as abandoned so the home screen suppresses
              // the resume banner even if the API call hasn't landed yet.
              try { sessionStorage.setItem('sudoku-abandoned-game-id', String(gameId)); } catch {}
              // Fire abandon in the background — don't await so navigation
              // is instant on mobile. Home screen will retry if it fails.
              if (!offlineMode) customFetch(\`/api/sudoku-games/\${gameId}/abandon\`, { method: "POST" }).catch(() => {});
              setLocation("/sudoku");
            }}>
              Leave Game
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset confirmation dialog */}
      <AlertDialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <AlertDialogContent className="max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Reset this puzzle?</AlertDialogTitle>
            <AlertDialogDescription>
               Your filled numbers and notes will be cleared, and this same puzzle will start over.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Playing</AlertDialogCancel>
            <AlertDialogAction onClick={handleReset}>Reset</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>`;

// sanity anchors (1-based lines 1895..2119 -> idx 1894..2118)
if (!lines[1894].includes('{/* Header */}')) throw new Error('start anchor: ' + lines[1894]);
if (lines[2118].trim() !== ')}') throw new Error('end anchor: ' + JSON.stringify(lines[2118]));
if (!lines[2120].includes('Two-column layout')) throw new Error('post anchor: ' + lines[2120]);

lines.splice(1894, 2119 - 1894, ...replacement.split('\n'));
fs.writeFileSync(p, lines.join('\n'));
console.log('done');
