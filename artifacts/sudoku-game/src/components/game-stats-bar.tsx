import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface GameStatItem {
  key?: string;
  icon?: LucideIcon;
  value: ReactNode;
  /** Small suffix text rendered after the value, e.g. "flips" or "/ 8". */
  suffix?: ReactNode;
  title?: string;
}

const ACCENTS = {
  violet: {
    bar: "border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-fuchsia-100 dark:border-violet-800/60 dark:from-violet-950/60 dark:via-card dark:to-fuchsia-950/60",
    icon: "text-violet-600",
  },
  purple: {
    bar: "border-purple-200/80 bg-gradient-to-br from-purple-50 via-white to-violet-100 dark:border-purple-800/60 dark:from-purple-950/60 dark:via-card dark:to-violet-950/60",
    icon: "text-purple-600",
  },
  cyan: {
    bar: "border-cyan-200/80 bg-gradient-to-br from-cyan-50 via-white to-sky-100 dark:border-cyan-800/60 dark:from-cyan-950/60 dark:via-card dark:to-sky-950/60",
    icon: "text-cyan-600",
  },
  sky: {
    bar: "border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-cyan-100 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-cyan-950/60",
    icon: "text-sky-600",
  },
  emerald: {
    bar: "border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-teal-100 dark:border-emerald-800/60 dark:from-emerald-950/60 dark:via-card dark:to-teal-950/60",
    icon: "text-emerald-600",
  },
  teal: {
    bar: "border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-emerald-100 dark:border-teal-800/60 dark:from-teal-950/60 dark:via-card dark:to-emerald-950/60",
    icon: "text-teal-600",
  },
  amber: {
    bar: "border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-orange-100 dark:border-amber-800/60 dark:from-amber-950/60 dark:via-card dark:to-orange-950/60",
    icon: "text-amber-600",
  },
  orange: {
    bar: "border-orange-200/80 bg-gradient-to-br from-orange-50 via-white to-amber-100 dark:border-orange-800/60 dark:from-orange-950/60 dark:via-card dark:to-amber-950/60",
    icon: "text-orange-600",
  },
  rose: {
    bar: "border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-pink-100 dark:border-rose-800/60 dark:from-rose-950/60 dark:via-card dark:to-pink-950/60",
    icon: "text-rose-600",
  },
  pink: {
    bar: "border-pink-200/80 bg-gradient-to-br from-pink-50 via-white to-rose-100 dark:border-pink-800/60 dark:from-pink-950/60 dark:via-card dark:to-rose-950/60",
    icon: "text-pink-600",
  },
  indigo: {
    bar: "border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-white to-blue-100 dark:border-indigo-800/60 dark:from-indigo-950/60 dark:via-card dark:to-blue-950/60",
    icon: "text-indigo-600",
  },
  blue: {
    bar: "border-blue-200/80 bg-gradient-to-br from-blue-50 via-white to-indigo-100 dark:border-blue-800/60 dark:from-blue-950/60 dark:via-card dark:to-indigo-950/60",
    icon: "text-blue-600",
  },
  slate: {
    bar: "border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-gray-100 dark:border-slate-700/60 dark:from-slate-900/60 dark:via-card dark:to-gray-900/60",
    icon: "text-slate-600",
  },
  lime: {
    bar: "border-lime-200/80 bg-gradient-to-br from-lime-50 via-white to-green-100 dark:border-lime-800/60 dark:from-lime-950/60 dark:via-card dark:to-green-950/60",
    icon: "text-lime-600",
  },
} as const;

export type GameStatsAccent = keyof typeof ACCENTS;

interface GameStatsBarProps {
  accent: GameStatsAccent;
  stats: GameStatItem[];
  className?: string;
  /** Extra content rendered after the stat chips (e.g. Undo/Reset buttons). */
  children?: ReactNode;
  /** Optional 0–100 progress shown as a thin bar at the end of the bar. */
  progress?: number;
  progressLabel?: string;
  /** Extra content rendered before the stat chips (e.g. a level selector). */
  leading?: ReactNode;
}

/**
 * Shared in-game stats bar. Render below the gameplay area so live stats
 * (timer, score, moves, progress) stay visible without crowding the top
 * action bar. Scrolls horizontally on narrow screens.
 */
export function GameStatsBar({ accent, stats, className, children, progress, progressLabel, leading }: GameStatsBarProps) {
  const theme = ACCENTS[accent];
  return (
    <div
      className={cn(
        "flex flex-nowrap items-center justify-center gap-1 overflow-x-auto rounded-xl border px-2 py-1.5 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3",
        theme.bar,
        className,
      )}
    >
      {leading}
      {stats.map((stat, i) => (
        <span
          key={stat.key ?? i}
          title={stat.title}
          className="flex shrink-0 items-center gap-1 rounded-full bg-background px-2 py-1 font-bold tabular-nums sm:px-2.5"
        >
          {stat.icon && <stat.icon className={cn("h-3.5 w-3.5", theme.icon)} />}
          {stat.value}
          {stat.suffix && <span className="font-semibold text-muted-foreground">{stat.suffix}</span>}
        </span>
      ))}
      {progress !== undefined && (
        <div
          className="h-1.5 min-w-10 flex-1 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={progressLabel ?? "Progress"}
        >
          <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
        </div>
      )}
      {children}
    </div>
  );
}
