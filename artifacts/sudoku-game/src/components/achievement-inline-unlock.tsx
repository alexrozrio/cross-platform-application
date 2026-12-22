import { useEffect, useRef } from "react";
import { Link } from "wouter";
import { Trophy, X } from "lucide-react";
import { useAchievementInline } from "@/components/achievement-inline-context";
import type { AchievementMeta } from "@/lib/achievement-utils";

const GAME_LABELS: Record<AchievementMeta["game"], string> = {
  sudoku: "Sudoku",
  memory: "Memory",
  jigsaw: "Jigsaw",
  "word-search": "Word Search",
  minesweeper: "Minesweeper",
  "slide-puzzle": "Slide Puzzle",
  "game-2048": "2048",
  jumble: "Jumble",
  snake: "Snake",
  "pipe-connect": "Pipe Connect",
  "ball-roll": "Ball Roll",
  maze: "Maze",
  "maths-operator": "Maths Operator",
  "light-connect": "Light Connect",
  aptitude: "Aptitude",
  "box-push": "Box Push",
  "liquid-tube": "Liquid Tube",
  "ball-sort": "Ball Sort",
  "number-sums": "Number Sums",
  nonogram: "Nonogram",
  "find-number": "Find Number",
  solitaire: "Solitaire",
  spider: "Spider",
  freecell: "FreeCell",
  pyramid: "Pyramid",
  tripeaks: "Tripeaks",
  crescent: "Crescent",
  "color-loops": "Color Loops",
  "color-fill": "Color Fill",
  "color-balls": "Color Balls",
  tens: "Tens",
  shikaku: "Shikaku",
  crossword: "Crossword",
  "number-search": "Number Search",
  "number-path": "Number Path",
  "color-connect": "Color Connect",
  mastermind: "Mastermind",
  "typing-rush": "Typing Rush",
  "ring-sort": "Ring Sort",
  "bolt-sort": "Bolt Sort",
  "traffic-jam": "Traffic Jam",
  "parking-lot": "Parking Lot",
  "animal-escape": "Animal Escape",
  "odd-images": "Odd Images",
  "memory-order": "Memory Order",
  mahjong: "Mahjong",
  "science-quiz": "Science Quiz",
  "maths-quiz": "Maths Quiz",
  "gk-quiz": "GK Quiz",
};

export function AchievementUnlockInline() {
  const ctx = useAchievementInline();
  const dismissRef = useRef(ctx?.dismiss);
  dismissRef.current = ctx?.dismiss;

  // Clear pending unlocks when the result screen unmounts (play again, navigate
  // away) so they can't reappear stale on a later game's result screen.
  useEffect(() => () => dismissRef.current?.(), []);

  const items = ctx?.items ?? [];
  if (!ctx || items.length === 0) return null;

  const isSingle = items.length === 1;

  return (
    <section
      className="relative overflow-hidden rounded-2xl border border-amber-300/70 bg-gradient-to-br from-amber-50 via-yellow-50 to-amber-50 p-4 shadow-sm dark:border-amber-700/50 dark:from-amber-950/40 dark:via-yellow-950/20 dark:to-amber-950/40"
      aria-live="polite"
    >
      <button
        type="button"
        aria-label="Dismiss achievements"
        onClick={ctx.dismiss}
        className="absolute right-2.5 top-2.5 z-10 grid h-7 w-7 place-items-center rounded-full text-amber-700/70 transition hover:bg-amber-200/60 hover:text-amber-900 dark:text-amber-300/70 dark:hover:bg-amber-800/40 dark:hover:text-amber-100"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-center gap-2.5 pr-8">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 text-white shadow">
          <Trophy className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-amber-900 dark:text-amber-200">
            {isSingle ? "Achievement Unlocked!" : `${items.length} Achievements Unlocked!`}
          </h2>
          <p className="text-xs text-amber-700/80 dark:text-amber-300/70">
            {isSingle ? "You've reached a new milestone!" : "You've reached multiple milestones!"}
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {items.map((a) => (
          <div
            key={a.id}
            className="flex items-center gap-3 rounded-xl border border-amber-200/70 bg-card/90 p-3 shadow-sm dark:border-amber-800/50"
          >
            <div className="text-2xl leading-none shrink-0">{a.emoji}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-foreground leading-tight">{a.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{a.description}</p>
            </div>
            <span className="shrink-0 rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300">
              {GAME_LABELS[a.game] ?? "Sudoku"}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <Link
          href="/profile?section=achievements"
          onClick={ctx.dismiss}
          className="text-xs font-semibold text-amber-700 underline-offset-2 hover:underline dark:text-amber-300"
        >
          View all achievements →
        </Link>
        <button
          type="button"
          onClick={ctx.dismiss}
          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-200/60 dark:text-amber-200 dark:hover:bg-amber-800/40"
        >
          Dismiss
        </button>
      </div>
    </section>
  );
}
