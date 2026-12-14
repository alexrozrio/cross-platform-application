import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { customFetch } from "@workspace/api-client-react";

const DAY_MS = 86400000;

export function shiftISODate(date: string, days: number): string {
  return new Date(new Date(`${date}T00:00:00Z`).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function formatChallengeDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

type DailyChallengePlayNavProps = {
  /** The dailyDate of the run just completed (YYYY-MM-DD). */
  dailyDate: string;
  /** Daily config endpoint, e.g. "/api/aptitude-daily-challenge". */
  endpoint: string;
  /** Builds the in-game play URL from that date's daily config (date = target YYYY-MM-DD). */
  hrefFor: (config: any, date: string) => string;
};

/**
 * Result-screen strip for daily-challenge runs: shows the challenge date and
 * lets the player instantly launch the previous/next day's challenge by
 * fetching that date's shared config and navigating to its play URL.
 */
export function DailyChallengePlayNav({ dailyDate, endpoint, hrefFor }: DailyChallengePlayNavProps) {
  const [loadingDate, setLoadingDate] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  const playDate = async (date: string) => {
    if (loadingDate) return;
    setLoadingDate(date);
    setError(false);
    try {
      const sep = endpoint.includes("?") ? "&" : "?";
      const config = await customFetch<any>(`${endpoint}${sep}date=${date}`, { signal: AbortSignal.timeout(30000) });
      // Guard against stale API builds that ignore the date param and echo
      // today back — navigating then would silently replay the wrong day.
      const echoedDate = config?.date ?? config?.daily?.period;
      if (echoedDate !== date) throw new Error("Daily config did not match the requested date");
      // Full navigation, not SPA routing: game pages parse the daily params
      // once on mount and guard auto-start with once-only refs, so changing
      // only the search string on the same route would keep the old puzzle.
      window.location.assign(hrefFor(config, date));
    } catch {
      setError(true);
      setLoadingDate(null);
    }
  };

  const prevDate = shiftISODate(dailyDate, -1);
  const nextDate = shiftISODate(dailyDate, 1);
  const btn = "inline-flex h-8 items-center gap-1 rounded-lg border border-input bg-background px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200/70 bg-indigo-50/60 px-3 py-2 dark:border-indigo-800/50 dark:bg-indigo-950/30">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-800 dark:text-indigo-200">
        <CalendarDays size={14} className="shrink-0" />
        Daily challenge · {formatChallengeDate(dailyDate)}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <button type="button" className={btn} disabled={loadingDate !== null} onClick={() => void playDate(prevDate)}>
          {loadingDate === prevDate ? <Loader2 size={13} className="animate-spin" /> : <ChevronLeft size={13} />}
          {formatChallengeDate(prevDate)}
        </button>
        <button type="button" className={btn} disabled={loadingDate !== null || nextDate > today} onClick={() => void playDate(nextDate)} title={nextDate > today ? "No future challenges yet" : undefined}>
          {loadingDate === nextDate ? <Loader2 size={13} className="animate-spin" /> : null}
          {formatChallengeDate(nextDate)}
          {loadingDate !== nextDate && <ChevronRight size={13} />}
        </button>
      </span>
      {error && <p className="w-full text-[11px] font-medium text-red-600">Could not load that day&apos;s challenge. Try again.</p>}
    </div>
  );
}
