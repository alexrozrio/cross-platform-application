import { useQuery } from "@tanstack/react-query";
import { useChallengeDate } from "@/hooks/use-challenge-date";
import { Link } from "wouter";
import { CalendarDays, Clock3, Flame, Palette, Trophy } from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { usePageMeta } from "@/components/page-meta";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChallengeDateNav } from "@/components/challenge-date-nav";
import { COLOR_CONNECT_LEVELS, type ColorConnectDifficulty } from "@/lib/color-connect";
import { ChallengeBreadcrumb } from "@/components/challenge-breadcrumb";

type DailyConfig = { date: string; difficulty: ColorConnectDifficulty; seed: number };
type DailyEntry = { rank: number; profileId: number; username: string; avatar: string | null; points: number; elapsedSeconds: number };

export default function ColorConnectDailyChallengePage() {
  const { profileId } = useAuth();
  const [challengeDate, setChallengeDate] = useChallengeDate();
  const dateQuery = challengeDate ? `?date=${challengeDate}` : "";
  usePageMeta({ title: "Daily Color Connect Challenge | Play Brain Games", description: "Link every matching color pair on today's shared free-style connect board and compare your score with other players.", path: "/color-connect-challenge" });
  const configQuery = useQuery({ queryKey: ["/api/color-connect-daily-challenge", challengeDate], queryFn: () => customFetch<DailyConfig>(`/api/color-connect-daily-challenge${dateQuery}`), staleTime: 60_000 });
  const leaderboardQuery = useQuery({ queryKey: ["/api/color-connect-daily-challenge/leaderboard", challengeDate], queryFn: () => customFetch<{ date: string; entries: DailyEntry[] }>(`/api/color-connect-daily-challenge/leaderboard${dateQuery}`), staleTime: 30_000 });
  const statusQuery = useQuery({ queryKey: [`/api/color-connect-daily-challenge/status/${profileId}`, challengeDate], queryFn: () => customFetch<{ completed: boolean; attempts: number; bestPoints: number | null }>(`/api/color-connect-daily-challenge/status/${profileId}${dateQuery}`), enabled: Boolean(profileId) });
  const config = configQuery.data;
  const completed = statusQuery.data?.completed ?? false;
  const startHref = config ? `/color-connect?start=1&dailyDate=${config.date}&difficulty=${config.difficulty}&seed=${config.seed}` : "/color-connect";
  const level = config ? COLOR_CONNECT_LEVELS[config.difficulty] : null;
  return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-6xl space-y-6 px-4 pb-12 pt-3">
    <div className="space-y-2 rounded-2xl border bg-card px-5 py-4">
      <ChallengeBreadcrumb gameHref="/color-connect" gameName="Color Connect" />
      <div className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays size={16} />{config ? new Date(`${config.date}T00:00:00Z`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : <Skeleton className="h-4 w-32" />}</div>
      <div className="flex items-center gap-2"><input type="date" aria-label="Challenge date" title="Pick a past date to replay that day's challenge" value={challengeDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setChallengeDate(e.target.value)} className="h-9 rounded-lg border border-input bg-background px-2 text-sm" />{challengeDate && <button type="button" onClick={() => setChallengeDate("")} className="text-xs font-medium text-primary hover:underline">Today</button>}<ChallengeDateNav value={challengeDate} onChange={setChallengeDate} /></div>
      <h1 className="flex items-center gap-2 font-serif text-3xl font-bold"><Flame className="h-7 w-7 text-purple-500" /> Daily Color Connect</h1>
      <p className="text-sm text-muted-foreground">One shared free-style color-connect puzzle for everyone, refreshed at 00:00 UTC.</p>
    </div>
    <Card className="border-purple-200/60 bg-gradient-to-br from-purple-50 to-fuchsia-50 shadow-md dark:border-purple-800/50 dark:from-purple-950/40 dark:to-fuchsia-950/30"><CardContent className="space-y-4 pb-5 pt-6">
      {configQuery.isLoading ? <Skeleton className="h-12 w-full" /> : config && level ? <>
        <div className="flex items-center justify-between gap-3"><div className="space-y-1"><p className="text-sm font-medium text-muted-foreground">Shared puzzle</p><p className="font-semibold">{level.label}</p><p className="text-xs text-muted-foreground">{level.description}</p>{completed && <p className="mt-1 flex items-center gap-1 text-xs font-medium text-green-600"><Trophy size={13} /> Challenge completed</p>}{statusQuery.data?.bestPoints != null && <p className="text-xs text-muted-foreground">Your best: {statusQuery.data.bestPoints.toLocaleString()} points</p>}</div><Button asChild className="shrink-0 gap-2 bg-purple-600 text-white hover:bg-purple-700"><Link href={startHref}><Palette size={16} /> {completed ? "Play again" : "Play"}</Link></Button></div>
        <div className="flex items-center gap-1.5 border-t border-purple-200/70 pt-3 text-xs text-muted-foreground dark:border-purple-800/50"><Clock3 size={13} /> Refreshes at 00:00 UTC each day</div>
      </> : <p className="text-sm text-destructive">Challenge could not be loaded. Please try again.</p>}
    </CardContent></Card>
    <section className="space-y-3"><h2 className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-base font-semibold shadow-sm"><Trophy className="h-4 w-4 text-purple-500" /> Leaderboard</h2><Card><CardContent className="divide-y p-3">{leaderboardQuery.data?.entries[0] && <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3"><span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{challengeDate ? "Leader" : "Today's leader"}</span><span className="text-sm font-bold">{leaderboardQuery.data.entries[0].username} · {leaderboardQuery.data.entries[0].points.toLocaleString()} pts</span></div>}{leaderboardQuery.data?.entries.length ? leaderboardQuery.data.entries.map((entry) => <div key={entry.profileId} className={`flex items-center gap-3 py-3 ${entry.profileId === profileId ? "rounded-lg bg-primary/5 px-2" : ""}`}><span className="grid h-9 w-9 place-items-center rounded-full bg-purple-100 text-sm font-bold text-purple-800 dark:bg-purple-900/40 dark:text-purple-200">{entry.rank}</span><div className="min-w-0 flex-1"><Link href={`/player/${entry.profileId}`} className="truncate text-sm font-semibold hover:underline">{entry.username}{entry.profileId === profileId ? " (you)" : ""}</Link><p className="text-xs text-muted-foreground">{Math.floor(entry.elapsedSeconds / 60)}:{String(entry.elapsedSeconds % 60).padStart(2, "0")}</p></div><div className="text-right"><p className="font-mono text-sm font-bold">{entry.points.toLocaleString()}</p><p className="text-xs text-muted-foreground">points</p></div></div>) : <p className="py-6 text-center text-sm text-muted-foreground">No completions yet. Be the first!</p>}</CardContent></Card></section>
  </main>;
}
