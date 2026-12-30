import { useEffect } from "react";
import { useChallengeDate } from "@/hooks/use-challenge-date";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useSearch } from "wouter";
import { CalendarDays, Clock3, Flame, HelpCircle, Trophy } from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { usePageMeta } from "@/components/page-meta";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChallengeDateNav } from "@/components/challenge-date-nav";
import { QUIZ_SUBJECTS, quizSubject, type QuizLevel, type QuizSubject } from "@/lib/quiz";
import { ChallengeBreadcrumb } from "@/components/challenge-breadcrumb";

type DailyConfig = { date: string; subject: QuizSubject; level: QuizLevel; questions: number; seed: number };
type DailyEntry = { rank: number; profileId: number; username: string; avatar: string | null; points: number; elapsedSeconds: number; correct: number; questions: number };

function QuizDailyChallengeHub() {
  return (
    <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-6xl space-y-6 px-4 pb-12 pt-3">
      <div className="space-y-2 rounded-2xl border bg-card px-5 py-4">
        <ChallengeBreadcrumb gameHref="/quiz" gameName="Quiz" />
        <h1 className="flex items-center gap-2 font-serif text-3xl font-bold"><Flame className="h-7 w-7 text-violet-600" /> Daily Quiz Challenges</h1>
        <p className="text-sm text-muted-foreground">Choose Science, Maths, or GK — one shared quiz for everyone, refreshed at 00:00 UTC.</p>
      </div>
      <div className="grid gap-3">
        {Object.values(QUIZ_SUBJECTS).map((subject) => (
          <Link key={subject.id} href={`/quiz-challenge/${subject.id}`} className={`flex items-center gap-3 rounded-2xl border ${subject.theme.border} bg-gradient-to-br ${subject.gradient} ${subject.gradientDark} px-4 py-4 shadow-sm transition hover:brightness-105`}>
            <span className={`grid h-11 w-11 place-items-center rounded-xl ${subject.theme.soft} text-xl`}>{subject.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{subject.name}</span>
              <span className="block text-xs text-muted-foreground">{subject.tagline}</span>
            </span>
            <span className={`text-sm font-semibold ${subject.theme.text}`}>Play →</span>
          </Link>
        ))}
      </div>
    </main>
  );
}

export default function QuizDailyChallengePage({ subject: subjectSlug }: { subject?: string }) {
  const { profileId } = useAuth();
  const search = useSearch();
  const [, setLocation] = useLocation();
  const querySubject = new URLSearchParams(search).get("subject");
  const requested = subjectSlug ?? querySubject ?? null;
  const subject = quizSubject(requested ?? "science");
  const isHub = requested === null;
  const canonicalPath = isHub ? "/quiz-challenge" : `/quiz-challenge/${subject.id}`;
  const title = isHub
    ? "Daily Quiz Challenges | Science, Maths & GK | Play Brain Games . Online"
    : `Daily ${subject.name} Challenge | Play Brain Games . Online`;
  const description = isHub
    ? "Choose today's shared Science, Maths, or GK quiz challenge. Everyone gets the same questions and level each day."
    : `Answer today's shared ${subject.name.toLowerCase()} quiz and compare your score with other players.`;
  usePageMeta({ title, description, path: canonicalPath });
  const [challengeDate, setChallengeDate] = useChallengeDate();
  const dateQuery = challengeDate ? `&date=${challengeDate}` : "";
  const configQuery = useQuery({ queryKey: ["/api/quiz-daily-challenge", subject.id, challengeDate], queryFn: () => customFetch<DailyConfig>(`/api/quiz-daily-challenge?subject=${subject.id}${dateQuery}`), staleTime: 60_000, enabled: !isHub });
  const leaderboardQuery = useQuery({ queryKey: ["/api/quiz-daily-challenge/leaderboard", subject.id, challengeDate], queryFn: () => customFetch<{ date: string; entries: DailyEntry[] }>(`/api/quiz-daily-challenge/leaderboard?subject=${subject.id}${dateQuery}`), staleTime: 30_000, enabled: !isHub });
  const statusQuery = useQuery({ queryKey: [`/api/quiz-daily-challenge/status/${profileId}`, subject.id, challengeDate], queryFn: () => customFetch<{ completed: boolean; attempts: number; bestPoints: number | null }>(`/api/quiz-daily-challenge/status/${profileId}?subject=${subject.id}${dateQuery}`), enabled: !isHub && Boolean(profileId) });
  useEffect(() => {
    const dateSuffix = challengeDate ? `?date=${challengeDate}` : "";
    if (subjectSlug === undefined && querySubject) {
      setLocation(`/quiz-challenge/${subject.id}${dateSuffix}`);
      return;
    }
    if (subjectSlug !== undefined && subjectSlug !== subject.id) {
      setLocation(`/quiz-challenge/${subject.id}${dateSuffix}`);
    }
  }, [challengeDate, querySubject, setLocation, subject.id, subjectSlug]);
  if (isHub) return <QuizDailyChallengeHub />;
  if (subjectSlug === undefined && querySubject) return null;
  if (subjectSlug !== undefined && subjectSlug !== subject.id) return null;
  const config = configQuery.data;
  const completed = statusQuery.data?.completed ?? false;
  const startHref = config ? `/quiz/${subject.id}?start=1&dailyDate=${config.date}&level=${config.level}&seed=${config.seed}` : `/quiz/${subject.id}`;
  return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-6xl space-y-6 px-4 pb-12 pt-3">
    <div className="space-y-2 rounded-2xl border bg-card px-5 py-4">
      <ChallengeBreadcrumb gameHref={`/quiz/${subject.id}`} gameName={subject.name} />
      <div className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays size={16} />{config ? new Date(`${config.date}T00:00:00Z`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : <Skeleton className="h-4 w-32" />}<input type="date" aria-label="Challenge date" title="Pick a past date to replay that day's challenge" value={challengeDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setChallengeDate(e.target.value)} className="h-8 rounded-lg border border-input bg-background px-2 text-sm" />{challengeDate && <button type="button" onClick={() => setChallengeDate("")} className="text-xs font-medium text-primary hover:underline">Today</button>}<ChallengeDateNav value={challengeDate} onChange={setChallengeDate} /></div>
      <h1 className="flex items-center gap-2 font-serif text-3xl font-bold"><Flame className={`h-7 w-7 ${subject.theme.text}`} /> Daily {subject.name}</h1>
      <p className="text-sm text-muted-foreground">One shared quiz for everyone, refreshed at 00:00 UTC.</p>
    </div>
    <Card className={`border ${subject.theme.border} bg-gradient-to-br ${subject.gradient} ${subject.gradientDark} shadow-md`}><CardContent className="space-y-4 pb-5 pt-6">
      {configQuery.isLoading ? <Skeleton className="h-12 w-full" /> : config ? <>
        <div className="flex items-center justify-between gap-3"><div className="space-y-1"><p className="text-sm font-medium text-muted-foreground">Shared quiz</p><p className="font-semibold">{subject.levels[config.level].label} · {config.questions} questions</p><p className="text-xs text-muted-foreground">Seed {config.seed}</p>{completed && <p className="mt-1 flex items-center gap-1 text-xs font-medium text-green-600"><Trophy size={13} /> Challenge completed</p>}{statusQuery.data?.bestPoints != null && <p className="text-xs text-muted-foreground">Your best: {statusQuery.data.bestPoints.toLocaleString()} points</p>}</div><Button asChild className={`shrink-0 gap-2 ${subject.theme.btn}`}><Link href={startHref}><HelpCircle size={16} /> {completed ? "Play again" : "Play"}</Link></Button></div>
        <div className={`flex items-center gap-1.5 border-t pt-3 text-xs text-muted-foreground ${subject.theme.border}`}><Clock3 size={13} /> Refreshes at 00:00 UTC each day</div>
      </> : <p className="text-sm text-destructive">Challenge could not be loaded. Please try again.</p>}
    </CardContent></Card>
    <section className="space-y-3"><h2 className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-base font-semibold shadow-sm"><Trophy className={`h-4 w-4 ${subject.theme.text}`} /> Leaderboard</h2><Card><CardContent className="divide-y p-3">{leaderboardQuery.data?.entries[0] && <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3"><span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{challengeDate ? "Leader" : "Today's leader"}</span><span className="text-sm font-bold">{leaderboardQuery.data.entries[0].username} · {leaderboardQuery.data.entries[0].points.toLocaleString()} pts</span></div>}{leaderboardQuery.data?.entries.length ? leaderboardQuery.data.entries.map((entry) => <div key={entry.profileId} className={`flex items-center gap-3 py-3 ${entry.profileId === profileId ? "rounded-lg bg-primary/5 px-2" : ""}`}><span className={`grid h-9 w-9 place-items-center rounded-full text-sm font-bold ${subject.theme.soft}`}>{entry.rank}</span><div className="min-w-0 flex-1"><Link href={`/player/${entry.profileId}`} className="truncate text-sm font-semibold hover:underline">{entry.username}{entry.profileId === profileId ? " (you)" : ""}</Link><p className="text-xs text-muted-foreground">{entry.correct}/{entry.questions} correct · {Math.floor(entry.elapsedSeconds / 60)}:{String(entry.elapsedSeconds % 60).padStart(2, "0")}</p></div><div className="text-right"><p className="font-mono text-sm font-bold">{entry.points.toLocaleString()}</p><p className="text-xs text-muted-foreground">points</p></div></div>) : <p className="py-6 text-center text-sm text-muted-foreground">No completions yet. Be the first!</p>}</CardContent></Card></section>
  </main>;
}
