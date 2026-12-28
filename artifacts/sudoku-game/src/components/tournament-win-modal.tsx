import React from "react";
import { Confetti } from "@/components/confetti";
import { Gem, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { customFetch } from "@workspace/api-client-react";

interface BadgeRow {
  id: number;
  badgeType: string;
  tournamentPeriod: string;
  totalPoints: number;
  awardedAt: string;
}

const PLACE_CONFIG: Record<string, { emoji: string; label: string; color: string; bg: string; border: string }> = {
  weekly_1st:  { emoji: "🥇", label: "1st Place", color: "text-amber-600 dark:text-amber-400",  bg: "bg-amber-50 dark:bg-amber-950/40",  border: "border-amber-300 dark:border-amber-700" },
  weekly_2nd:  { emoji: "🥈", label: "2nd Place", color: "text-slate-500 dark:text-slate-300",   bg: "bg-slate-50 dark:bg-slate-900/40",   border: "border-slate-300 dark:border-slate-600" },
  weekly_3rd:  { emoji: "🥉", label: "3rd Place", color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-950/40", border: "border-orange-300 dark:border-orange-700" },
  monthly_1st: { emoji: "🥇", label: "1st Place", color: "text-amber-600 dark:text-amber-400",  bg: "bg-amber-50 dark:bg-amber-950/40",  border: "border-amber-300 dark:border-amber-700" },
  monthly_2nd: { emoji: "🥈", label: "2nd Place", color: "text-slate-500 dark:text-slate-300",   bg: "bg-slate-50 dark:bg-slate-900/40",   border: "border-slate-300 dark:border-slate-600" },
  monthly_3rd: { emoji: "🥉", label: "3rd Place", color: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-950/40", border: "border-orange-300 dark:border-orange-700" },
  festive_1st: { emoji: "🎊", label: "Festival Champion", color: "text-fuchsia-600 dark:text-fuchsia-400", bg: "bg-fuchsia-50 dark:bg-fuchsia-950/40", border: "border-fuchsia-300 dark:border-fuchsia-700" },
  festive_2nd: { emoji: "🎉", label: "2nd Place", color: "text-violet-600 dark:text-violet-400",   bg: "bg-violet-50 dark:bg-violet-950/40",   border: "border-violet-300 dark:border-violet-700" },
  festive_3rd: { emoji: "✨", label: "3rd Place", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-950/40", border: "border-amber-300 dark:border-amber-700" },
};

const GEM_REWARDS: Record<string, number> = {
  weekly_1st: 20, weekly_2nd: 10, weekly_3rd: 5,
  monthly_1st: 25, monthly_2nd: 15, monthly_3rd: 10,
};

function formatPeriod(period: string): string {
  if (period.startsWith("festive|")) {
    const endIso = period.split("|")[2];
    const end = endIso ? new Date(endIso) : null;
    return end && !isNaN(end.getTime())
      ? `Festival · ended ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
      : "Festival Event";
  }
  if (period.includes("-W")) {
    const [yearStr, weekStr] = period.split("-W");
    return `Week ${parseInt(weekStr)}, ${yearStr}`;
  }
  const [yearStr, monthStr] = period.split("-");
  const date = new Date(parseInt(yearStr), parseInt(monthStr) - 1, 1);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

interface Props {
  badges: BadgeRow[];
  onDismiss: (id: number) => void;
  nonBlocking?: boolean;
}

export function TournamentWinModal({ badges, onDismiss, nonBlocking = false }: Props) {
  const [, setLocation] = useLocation();

  // Festive gem prizes are configured per-event in admin settings, so they
  // can't live in the static GEM_REWARDS table — fetch the event config.
  const isFestiveBadge = badges[0]?.badgeType.startsWith("festive") === true;
  const { data: festiveStatus } = useQuery<{ event: { gems: number[] } | null }>({
    queryKey: ["/api/festive/status"],
    queryFn: () => customFetch<{ event: { gems: number[] } | null }>("/api/festive/status"),
    enabled: isFestiveBadge,
    staleTime: 60_000,
  });

  if (badges.length === 0) return null;

  const badge = badges[0]; // show one at a time
  const isMonthly = badge.badgeType.startsWith("monthly");
  const isFestive = badge.badgeType.startsWith("festive");
  const cfg = PLACE_CONFIG[badge.badgeType] ?? {
    emoji: "🏆", label: "Top Finish",
    color: "text-primary", bg: "bg-primary/10", border: "border-primary/30",
  };
  const festivePlace = badge.badgeType.endsWith("_1st") ? 0 : badge.badgeType.endsWith("_2nd") ? 1 : 2;
  const gems = isFestive
    ? (festiveStatus?.event?.gems?.[festivePlace] ?? 0)
    : (GEM_REWARDS[badge.badgeType] ?? 0);
  const period = formatPeriod(badge.tournamentPeriod);
  const remaining = badges.length - 1;

  return (
    <>
      {/* Confetti rains above everything */}
      <Confetti count={120} />

      {/* Modal backdrop */}
      <div className={[
        nonBlocking
          ? "tournament-win-backdrop tournament-win-backdrop-nonblocking fixed inset-x-2 bottom-[calc(5.5rem+max(env(safe-area-inset-bottom,0px),var(--native-safe-area-inset-bottom,0px)))] z-[90] flex justify-center p-0 pointer-events-none sm:inset-x-auto sm:left-auto sm:right-6 sm:bottom-6 sm:w-96"
          : "tournament-win-backdrop fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300 pointer-events-auto",
      ].join(" ")}>
        <div className={[
          "tournament-win-card pointer-events-auto relative flex w-full max-w-sm max-h-[calc(100dvh-2rem)] flex-col bg-card border-2 border-primary/30 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300",
        ].join(" ")}>

          {/* Top decorative band */}
          <div className="h-2 w-full shrink-0 bg-gradient-to-r from-amber-400 via-primary to-violet-500" />

          <button
            type="button"
            aria-label="Close"
            onClick={() => onDismiss(badge.id)}
            className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-black/10 text-foreground/70 transition-colors hover:bg-black/20 hover:text-foreground dark:bg-white/10 dark:hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="tournament-win-body min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 space-y-3 text-center sm:p-6 sm:space-y-5">

            {/* Big medal */}
            <div className="flex justify-center">
              <span className="text-6xl sm:text-8xl leading-none drop-shadow-lg select-none" role="img" aria-label={cfg.label}>
                {cfg.emoji}
              </span>
            </div>

            {/* Title */}
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                {isMonthly ? "Monthly Tournament" : isFestive ? "Festival Tournament" : "Weekly Tournament"}
              </p>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight">
                You Won! 🎉
              </h2>
              <p className="text-sm text-muted-foreground">{period}</p>
            </div>

            {/* Place badge */}
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full border-2 font-bold text-base sm:text-lg ${cfg.color} ${cfg.bg} ${cfg.border}`}>
              <span>{cfg.emoji}</span>
              <span>{cfg.label}</span>
            </div>

            {/* Gems row */}
            {gems > 0 && (
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 px-4 py-2.5 sm:px-5 sm:py-3">
                <Gem className="w-5 h-5 text-cyan-500 shrink-0" />
                <span className="text-sm sm:text-base font-bold text-cyan-700 dark:text-cyan-300">
                  +{gems} gems awarded!
                </span>
              </div>
            )}

            {/* Total points */}
            <p className="text-sm text-muted-foreground">
              Total score: <span className="font-semibold text-foreground">{badge.totalPoints.toLocaleString()} pts</span>
            </p>
          </div>

          {/* Actions */}
          <div className="tournament-win-actions shrink-0 border-t border-border/60 px-4 pb-4 pt-3 space-y-2 text-center sm:px-6 sm:pb-6">
            <Button
              className="w-full text-base font-bold py-4 sm:py-5 gap-2"
              onClick={() => onDismiss(badge.id)}
            >
              Claim your glory! 🎊
            </Button>
            <button
              onClick={() => { onDismiss(badge.id); setLocation("/profile"); }}
              className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors underline-offset-2 hover:underline"
            >
              View badge on profile
            </button>

            {/* More wins pending */}
            {remaining > 0 && (
              <p className="text-xs text-muted-foreground">
                +{remaining} more win{remaining > 1 ? "s" : ""} waiting…
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
