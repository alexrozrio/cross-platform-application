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
import { MAZE_LEVELS, type MazeDifficulty } from "@/lib/maze";
import { ChallengeBreadcrumb } from "@/components/challenge-breadcrumb";

type DailyConfig = { date: string; difficulty: MazeDifficulty; seed: number };
type DailyEntry = { rank: number; profileId: number; username: string; avatar: string | null; points: number; score: number; elapsedSeconds: number };

export default function MazeDailyChallengePage() {
  const { profileId } = useAuth();
  const [challengeDate, setChallengeDate] = useChallengeDate();
  const dateQuery = challengeDate ? `?date=${challengeDate}` : "";
  usePageMeta({
    title: "Daily Maze Challenge | Play Brain Games",
    description: "Find the exit in today's shared maze and compare your score with other players.",
    path: "/maze-challenge",
  });
  const configQuery = useQuery({
    queryKey: ["/api/maze-daily-challenge", challengeDate],
    queryFn: () => customFetch<DailyConfig>(`/api/maze-daily-challenge${dateQuery}`),
    staleTime: 60_000,
  });
  const leaderboardQuery = useQuery({
    queryKey: ["/api/maze-daily-challenge/leaderboard", challengeDate],
    queryFn: () => customFetch<{ date: string; entries: DailyEntry[] }>(`/api/maze-daily-challenge/leaderboard${dateQuery}`),
    staleTime: 30_000,
  });
  const statusQuery = useQuery({
    queryKey: [`/api/maze-daily-challenge/status/${profileId}`, challengeDate],
    queryFn: () => customFetch<{ completed: boolean; attempts: number; bestPoints: number | null }>(`/api/maze-daily-challenge/status/${profileId}${dateQuery}`),
    enabled: Boolean(profileId),
  });
  const config = configQuery.data;
  const level = config ? MAZE_LEVELS[config.difficulty] : null;
  const startHref = config ? `/maze?start=1&dailyDate=${config.date}&difficulty=${config.difficulty}&seed=${config.seed}` : "/maze";
  const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return <main className="mx-auto w-full max-w-4xl space-y-6 px-4 pb-12 pt-3">
    <div className="space-y-3 rounded-2xl border bg-card px-5 py-4">
      <ChallengeBreadcrumb gameHref="/maze" gameName="Maze" />
      <div className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays size={16} />{config ? new Date(`${config.date}T00:00:00Z`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : <Skeleton className="h-4 w-32" />}</div>
      <div className="flex flex-wrap items-center gap-2">
        <input type="date" aria-label="Challenge date" title="Pick a past date to replay its maze" value={challengeDate} max={new Date().toISOString().slice(0, 10)} onChange={(event) => setChallengeDate(event.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-sm" />
        {challengeDate && <button type="button" onClick={() => setChallengeDate("")} className="text-xs font-medium text-primary hover:underline">Today</button>}
        <ChallengeDateNav value={challengeDate} onChange={setChallengeDate} />
      </div>
      <h1 className="flex items-center gap-2 font-serif text-3xl font-bold"><Flag className="h-7 w-7 text-teal-600" /> Daily Maze</h1>
      <p className="text-sm text-muted-foreground">Everyone gets the same maze layout for each UTC day.</p>
    </div>
    <Card className="border-teal-200/60 bg-gradient-to-br from-teal-50 to-emerald-50 shadow-md dark:border-teal-800/50 dark:from-teal-950/40 dark:to-emerald-950/30">
      <CardContent className="space-y-4 pb-5 pt-6">
        {configQuery.isLoading ? <Skeleton className="h-12 w-full" /> : configQuery.isError ? <p className="text-sm text-destructive">The daily maze could not be loaded. Please try again.</p> : config ? <>
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Shared maze</p>
              <p className="font-semibold">{level?.label} · {level?.size}×{level?.size}</p>
              {statusQuery.data?.completed && <p className="flex items-center gap-1 text-xs font-medium text-teal-700"><Trophy size={13} /> Challenge completed · best {statusQuery.data.bestPoints?.toLocaleString()} points</p>}
            </div>
            <Button asChild className="shrink-0 gap-2 bg-teal-700 text-white hover:bg-teal-800"><Link href={startHref}><Flag size={16} /> {statusQuery.data?.completed ? "Play again" : "Play"}</Link></Button>
          </div>
          <div className="flex items-center gap-1.5 border-t border-teal-200/70 pt-3 text-xs text-muted-foreground dark:border-teal-800/50"><Clock3 size={13} /> Refreshes at 00:00 UTC</div>
        </> : <p className="text-sm text-destructive">The daily maze could not be loaded. Please try again.</p>}
      </CardContent>
    </Card>
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-base font-semibold shadow-sm"><Trophy className="h-4 w-4 text-teal-600" /> Daily leaderboard</h2>
      <Card><CardContent className="divide-y p-3">
        {leaderboardQuery.data?.entries[0] && <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3"><span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{challengeDate ? "Leader" : "Today's leader"}</span><span className="text-sm font-bold">{leaderboardQuery.data.entries[0].username} · {leaderboardQuery.data.entries[0].points.toLocaleString()} pts</span></div>}{leaderboardQuery.isError ? <p className="py-6 text-center text-sm text-destructive">The daily leaderboard could not be loaded. Please try again.</p> : leaderboardQuery.data?.entries.length ? leaderboardQuery.data.entries.map((entry) => <div key={entry.profileId} className={`flex items-center gap-3 py-3 ${entry.profileId === profileId ? "rounded-lg bg-primary/5 px-2" : ""}`}>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-teal-100 text-sm font-bold text-teal-800 dark:bg-teal-900/40 dark:text-teal-200">{entry.rank}</span>
          <div className="min-w-0 flex-1"><Link href={`/player/${entry.profileId}`} className="truncate text-sm font-semibold hover:underline">{entry.username}{entry.profileId === profileId ? " (you)" : ""}</Link><p className="text-xs text-muted-foreground"><Check size={11} className="mr-0.5 inline" />{entry.score.toLocaleString()} score · {formatTime(entry.elapsedSeconds)}</p></div>
          <div className="text-right"><p className="font-mono text-sm font-bold">{entry.points.toLocaleString()}</p><p className="text-xs text-muted-foreground">points</p></div>
        </div>) : <p className="py-6 text-center text-sm text-muted-foreground">No completions yet. Be the first!</p>}
      </CardContent></Card>
    </section>
  </main>;
}
