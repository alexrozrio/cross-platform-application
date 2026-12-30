import { useChallengeDate } from "@/hooks/use-challenge-date";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { CalendarDays, Check, Clock3, Flag, Trophy } from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { usePageMeta } from "@/components/page-meta";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChallengeDateNav } from "@/components/challenge-date-nav";
import { COLOR_BALLS_LEVELS, type ColorBallsDifficulty } from "@/lib/color-balls";
import { ColorBalls as ColorBallsIcon } from "@/components/color-balls-icon";
import { ChallengeBreadcrumb } from "@/components/challenge-breadcrumb";

type DailyConfig = { date: string; difficulty: ColorBallsDifficulty; seed: number };
type DailyEntry = { rank: number; profileId: number; username: string; avatar: string | null; points: number; score: number; elapsedSeconds: number };

export default function ColorBallsDailyChallengePage() {
  const { profileId } = useAuth();
  const [challengeDate, setChallengeDate] = useChallengeDate();
  const dateQuery = challengeDate ? `?date=${challengeDate}` : "";
  usePageMeta({ title: "Daily Color Balls Challenge | Play Brain Games", description: "Play today's shared Color Balls board and compare your score with other players.", path: "/color-balls-challenge" });
  const configQuery = useQuery({ queryKey: ["/api/color-balls-daily-challenge", challengeDate], queryFn: () => customFetch<DailyConfig>(`/api/color-balls-daily-challenge${dateQuery}`), staleTime: 60_000 });
  const leaderboardQuery = useQuery({ queryKey: ["/api/color-balls-daily-challenge/leaderboard", challengeDate], queryFn: () => customFetch<{ date: string; entries: DailyEntry[] }>(`/api/color-balls-daily-challenge/leaderboard${dateQuery}`), staleTime: 30_000 });
  const statusQuery = useQuery({ queryKey: [`/api/color-balls-daily-challenge/status/${profileId}`, challengeDate], queryFn: () => customFetch<{ completed: boolean; attempts: number; bestPoints: number | null }>(`/api/color-balls-daily-challenge/status/${profileId}${dateQuery}`), enabled: Boolean(profileId) });
  const config = configQuery.data;
  const level = config ? COLOR_BALLS_LEVELS[config.difficulty] : null;
  const completed = statusQuery.data?.completed ?? false;
  const startHref = config ? `/color-balls?start=1&dailyDate=${config.date}&difficulty=${config.difficulty}&seed=${config.seed}` : "/color-balls";
  const fmt = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-6xl space-y-6 px-4 pb-12 pt-3">
    <div className="space-y-2 rounded-2xl border bg-card px-5 py-4">
      <ChallengeBreadcrumb gameHref="/color-balls" gameName="Color Balls" />
      <div className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays size={16} />{config ? new Date(`${config.date}T00:00:00Z`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : <Skeleton className="h-4 w-32" />}</div>
      <div className="flex items-center gap-2"><input type="date" aria-label="Challenge date" title="Pick a past date to replay that day's challenge" value={challengeDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setChallengeDate(e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-sm" />{challengeDate && <button type="button" onClick={() => setChallengeDate("")} className="text-xs font-medium text-primary hover:underline">Today</button>}<ChallengeDateNav value={challengeDate} onChange={setChallengeDate} /></div>
      <h1 className="flex items-center gap-2 font-serif text-3xl font-bold"><Flag className="h-7 w-7 text-rose-500" /> Daily Color Balls</h1>
      <p className="text-sm text-muted-foreground">One shared board seed for everyone, refreshed at 00:00 UTC.</p>
    </div>
    <Card className="border-rose-200/60 bg-gradient-to-br from-rose-50 to-amber-50 shadow-md dark:border-rose-800/50 dark:from-rose-950/40 dark:to-amber-950/30"><CardContent className="space-y-4 pb-5 pt-6">
      {configQuery.isLoading ? <Skeleton className="h-12 w-full" /> : config ? <>
        <div className="flex items-center justify-between gap-3"><div className="space-y-1"><p className="text-sm font-medium text-muted-foreground">Shared board</p><p className="font-semibold">{level?.label} · {level?.cols}×{level?.rows} · {level?.colors} colors</p><p className="text-xs text-muted-foreground">Seed {config.seed}</p>{completed && <p className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600"><Trophy size={13} /> Challenge completed</p>}{statusQuery.data?.bestPoints != null && <p className="text-xs text-muted-foreground">Your best: {statusQuery.data.bestPoints.toLocaleString()} points</p>}</div><Button asChild className="shrink-0 gap-2 bg-rose-600 text-white hover:bg-rose-700"><Link href={startHref}><ColorBallsIcon size={16} /> {completed ? "Play again" : "Play"}</Link></Button></div>
        <div className="flex items-center gap-1.5 border-t border-rose-200/70 pt-3 text-xs text-muted-foreground dark:border-rose-800/50"><Clock3 size={13} /> Refreshes at 00:00 UTC each day</div>
      </> : <p className="text-sm text-destructive">Challenge could not be loaded. Please try again.</p>}
    </CardContent></Card>
    <section className="space-y-3"><h2 className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-base font-semibold shadow-sm"><Trophy className="h-4 w-4 text-rose-500" /> Leaderboard</h2><Card><CardContent className="divide-y p-3">{leaderboardQuery.data?.entries[0] && <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3"><span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{challengeDate ? "Leader" : "Today's leader"}</span><span className="text-sm font-bold">{leaderboardQuery.data.entries[0].username} · {leaderboardQuery.data.entries[0].points.toLocaleString()} pts</span></div>}{leaderboardQuery.data?.entries.length ? leaderboardQuery.data.entries.map((entry) => <div key={entry.profileId} className={`flex items-center gap-3 py-3 ${entry.profileId === profileId ? "rounded-lg bg-primary/5 px-2" : ""}`}><span className="grid h-9 w-9 place-items-center rounded-full bg-rose-100 text-sm font-bold text-rose-800 dark:bg-rose-900/40 dark:text-rose-200">{entry.rank}</span><div className="min-w-0 flex-1"><Link href={`/player/${entry.profileId}`} className="truncate text-sm font-semibold hover:underline">{entry.username}{entry.profileId === profileId ? " (you)" : ""}</Link><p className="text-xs text-muted-foreground"><Check size={11} className="mr-0.5 inline" />{entry.score.toLocaleString()} score · {fmt(entry.elapsedSeconds)}</p></div><div className="text-right"><p className="font-mono text-sm font-bold">{entry.points.toLocaleString()}</p><p className="text-xs text-muted-foreground">points</p></div></div>) : <p className="py-6 text-center text-sm text-muted-foreground">No completions yet. Be the first!</p>}</CardContent></Card></section>
  </main>;
}
