const fs = require('fs');
const p = 'src/pages/memory.tsx';
const lines = fs.readFileSync(p, 'utf8').split('\n');

const replacement = `      {/* Top controls — single line */}
      <div className="flex flex-nowrap items-center gap-1 overflow-x-auto justify-center rounded-xl border border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-fuchsia-100 px-2 py-1.5 dark:border-violet-800/60 dark:from-violet-950/60 dark:via-card dark:to-fuchsia-950/60 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3">
        <GameSoundToggle sounds={sounds} />

        {!hasSpecialGameQuery && filteredGridOptions.length > 1 && (
          <select
            aria-label="Grid size"
            title="Changing grid size starts a new game"
            value={gridSize}
            onChange={(e) => startGame(Number(e.target.value) as GridSize)}
            className="h-8 w-[5.5rem] shrink-0 rounded-lg border border-violet-200 bg-background px-1.5 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800 sm:w-auto sm:px-2"
          >
            {filteredGridOptions.map(opt => (
              <option key={opt.size} value={opt.size}>{opt.name} · {opt.label}</option>
            ))}
          </select>
        )}

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={() => setPendingAction({ type: 'reset' })}
          aria-label="Reset game"
          title="Reset game"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>

        <HintButton
          used={tipsUsed}
          canRequest={!lockBoard && (tipsUsed < MAX_TIPS || canEarnExtraTip)}
          isShowingRewardedTip={isShowingRewardedTip}
          canShowRewardedTip={canEarnExtraTip}
          onClick={() => tipsUsed < MAX_TIPS ? handleTip() : handleRewardedTip()}
        />

        {/* Mode toggle — game-specific display option */}
        <div className="flex items-center gap-0.5 rounded-lg border border-border bg-muted/40 p-0.5 shrink-0">
          {([
            { id: 'image'  as DisplayMode, title: '\\u{1F3B4}' },
            { id: 'number' as DisplayMode, title: '123' },
            { id: 'alpha'  as DisplayMode, title: 'ABC' },
          ] as const).map(m => (
            <button
              key={m.id}
              type="button"
              onClick={() => setDisplayMode(m.id)}
              className={[
                'px-1.5 py-0.5 rounded-md text-[10px] font-bold transition-all',
                displayMode === m.id
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              ].join(' ')}
              title={m.id === 'image' ? 'Image mode' : m.id === 'number' ? 'Number mode' : 'Alpha mode'}
            >
              {m.title}
            </button>
          ))}
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={() => setShowAbandonConfirm(true)}
          aria-label="Back to setup"
          title="Back to setup"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
      </div>`;

// sanity check anchors
if (!lines[1318].includes('Header bar')) throw new Error('start anchor mismatch: ' + lines[1318]);
if (lines[1416] !== '      </div>') throw new Error('end anchor mismatch: ' + lines[1416]);
if (lines[1417] !== '') throw new Error('post anchor mismatch: ' + JSON.stringify(lines[1417]));

lines.splice(1318, 1417 - 1318, ...replacement.split('\n'));
fs.writeFileSync(p, lines.join('\n'));
console.log('done');
