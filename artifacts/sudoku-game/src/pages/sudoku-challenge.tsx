import React from 'react';
import { useLocation, useSearch } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { usePageMeta } from '@/components/page-meta';
import { useCreateGame, customFetch } from '@workspace/api-client-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ChallengeDateNav } from '@/components/challenge-date-nav';
import { Trophy, Medal, Award, CalendarDays, Play, Clock, Flame, Zap, Star } from 'lucide-react';
import { ChallengeBreadcrumb } from '@/components/challenge-breadcrumb';

interface DailyChallenge {
  puzzleId: number;
  date: string;
  difficulty: string;
  gridSize: number;
  grid: string;
  solution: string;
}

interface LeaderboardEntry {
  rank: number;
  profileId: number;
  username: string;
  avatar: string | null;
  elapsedSeconds: number;
  mistakeCount: number;
  completedAt: string;
}

interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastChallengeDate: string | null;
  completedToday: boolean;
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

function formatShortDate(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <div className="w-9 h-9 rounded-full flex items-center justify-center bg-yellow-100 text-yellow-700 ring-1 ring-yellow-300 shrink-0"><Trophy className="w-4 h-4" /></div>;
  if (rank === 2) return <div className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-100 text-slate-600 ring-1 ring-slate-300 shrink-0"><Medal className="w-4 h-4" /></div>;
  if (rank === 3) return <div className="w-9 h-9 rounded-full flex items-center justify-center bg-orange-100 text-orange-700 ring-1 ring-orange-300 shrink-0"><Award className="w-4 h-4" /></div>;
  return <div className="w-9 h-9 rounded-full flex items-center justify-center bg-secondary text-secondary-foreground font-bold text-sm shrink-0">{rank}</div>;
}

function StreakDisplay({
  streak,
  selectedLabel,
  selectedCompleted,
}: {
  streak: StreakData;
  selectedLabel: string;
  selectedCompleted: boolean;
}) {
  const flames = Math.min(streak.currentStreak, 7);
  return (
    <div className="flex items-stretch gap-3">
      <div className="flex-1 rounded-xl border bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/40 dark:to-amber-950/30 border-orange-200/70 dark:border-orange-800/50 p-4 text-center">
        <div className="flex items-center justify-center gap-1 mb-1">
          {Array.from({ length: Math.max(flames, 1) }, (_, i) => (
            <Flame
              key={i}
              className={`w-4 h-4 ${i < streak.currentStreak ? 'text-orange-500' : 'text-muted-foreground/20'}`}
            />
          ))}
        </div>
        <div className="text-2xl font-black text-orange-600">{streak.currentStreak}</div>
        <div className="text-xs text-muted-foreground font-medium">day streak</div>
      </div>
      <div className="flex-1 rounded-xl border bg-card p-4 text-center">
        <div className="flex items-center justify-center mb-1">
          <Star className="w-4 h-4 text-yellow-500 fill-yellow-400" />
        </div>
        <div className="text-2xl font-black text-foreground">{streak.longestStreak}</div>
        <div className="text-xs text-muted-foreground font-medium">best streak</div>
      </div>
      <div className="flex-1 rounded-xl border bg-card p-4 text-center">
        <div className={`text-xs font-bold px-2 py-0.5 rounded-full inline-block mb-1 ${selectedCompleted ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400' : 'bg-muted text-muted-foreground'}`}>
          {selectedCompleted ? '✓ Done' : 'Pending'}
        </div>
        <div className="text-xs text-muted-foreground font-medium mt-1">{selectedLabel}</div>
      </div>
    </div>
  );
}

export default function DailyChallenge() {
  usePageMeta({
    title: "Daily Sudoku Challenge | Play Today's Puzzle Online",
    description:
      "Solve today's shared 9×9 Sudoku challenge, compare your time and mistakes, and build a daily solving streak with other players.",
    path: "/daily-challenge",
  });
  const [, setLocation] = useLocation();
  const { profileId } = useAuth();
  const createGame = useCreateGame();
  const search = useSearch();
  const [challengeDate, setChallengeDateState] = React.useState(() => {
    const d = new URLSearchParams(search).get('date');
    return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
  });
  const setChallengeDate = React.useCallback((value: string) => {
    const next = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
    setChallengeDateState(next);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (next) url.searchParams.set('date', next);
      else url.searchParams.delete('date');
      window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);
  const dateQuery = challengeDate ? `?date=${challengeDate}` : '';

  const { data: challenge, isLoading: challengeLoading } = useQuery<DailyChallenge>({
    queryKey: ['daily-challenge', challengeDate],
    queryFn: () => customFetch<DailyChallenge>(`/api/sudoku-daily-challenge${dateQuery}`),
    staleTime: 5 * 60 * 1000,
  });

  const { data: rawLeaderboard, isLoading: lbLoading } = useQuery<LeaderboardEntry[]>({
    queryKey: ['daily-challenge-leaderboard', challengeDate],
    queryFn: () => customFetch<LeaderboardEntry[]>(`/api/sudoku-daily-challenge/leaderboard${dateQuery}`),
    refetchInterval: 30_000,
  });
  const leaderboard: LeaderboardEntry[] = Array.isArray(rawLeaderboard) ? rawLeaderboard : [];

  const { data: streak, isLoading: streakLoading } = useQuery<StreakData>({
    queryKey: ['daily-challenge-streak', profileId],
    queryFn: () => customFetch<StreakData>(`/api/sudoku-daily-challenge/streak/${profileId}`),
    enabled: !!profileId,
    refetchInterval: 30_000,
  });

  const {
    data: dayStatus,
    isLoading: statusLoading,
  } = useQuery<{
    date: string;
    completed: boolean;
    best: { elapsedSeconds: number; mistakeCount: number; completedAt: string | null } | null;
  }>({
    queryKey: ['daily-challenge-status', profileId, challengeDate],
    queryFn: () => customFetch(`/api/sudoku-daily-challenge/status/${profileId}${dateQuery}`),
    enabled: !!profileId,
  });

  const completedSelected =
    dayStatus?.completed ??
    leaderboard.some((e) => e.profileId === profileId);

  const handlePlay = async () => {
    if (!profileId || !challenge) return;
    try {
      const game = await createGame.mutateAsync({
        data: { profileId, puzzleId: challenge.puzzleId, difficulty: challenge.difficulty as any },
      });
      setLocation(`/game/${game.id}?dailyDate=${challenge.date}`);
    } catch {
      // keep the user on the challenge page if creating the game fails
    }
  };

  return (
    <div className="max-w-lg md:max-w-2xl lg:max-w-6xl mx-auto w-full space-y-6 animate-in fade-in duration-500">
      <div className="space-y-1 bg-card rounded-2xl px-5 py-4 border border-border">
        <div className="mb-2">
          <ChallengeBreadcrumb gameHref="/sudoku" gameName="Sudoku" />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays className="w-4 h-4" />
          {challenge ? formatDate(challenge.date) : <Skeleton className="h-4 w-40" />}
          <input type="date" aria-label="Challenge date" title="Pick a past date to replay that day's challenge" value={challengeDate} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setChallengeDate(e.target.value)} className="h-8 rounded-lg border border-input bg-background px-2 text-sm" />
          {challengeDate && <button type="button" onClick={() => setChallengeDate('')} className="text-xs font-medium text-primary hover:underline">Today</button>}
          <ChallengeDateNav value={challengeDate} onChange={setChallengeDate} />
        </div>
        <h1 className="text-3xl font-serif font-bold tracking-tight flex items-center gap-2">
          <Flame className="w-7 h-7 text-orange-500" />
          Daily Challenge
        </h1>
        <p className="text-muted-foreground text-sm">
          One 9×9 Medium puzzle — the same for everyone, refreshed at 00:00 UTC each day.
        </p>
      </div>

      {/* Streak stats */}
      {profileId && (
        <div>
          {streakLoading ? (
            <div className="flex gap-3">
              <Skeleton className="flex-1 h-24 rounded-xl" />
              <Skeleton className="flex-1 h-24 rounded-xl" />
              <Skeleton className="flex-1 h-24 rounded-xl" />
            </div>
          ) : streak ? (
            <StreakDisplay
              streak={streak}
              selectedLabel={challengeDate ? formatShortDate(challengeDate) : 'today'}
              selectedCompleted={challengeDate ? completedSelected : streak.completedToday || completedSelected}
            />
          ) : null}
        </div>
      )}

      {/* Play card */}
      <Card className="shadow-md border-orange-200/60 dark:border-orange-800/50 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/40 dark:to-amber-950/30">
        <CardContent className="pt-6 pb-5 space-y-4">
          {challengeLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-5 w-24" />
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-sm font-medium text-muted-foreground">
                  {challengeDate ? `Puzzle for ${formatDate(challenge?.date ?? challengeDate)}` : "Today's puzzle"}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold capitalize bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">
                    {challenge?.difficulty}
                  </span>
                  <span className="text-sm text-muted-foreground">9×9 Classic</span>
                </div>
                {completedSelected && !statusLoading && (
                  <div className="text-xs text-green-600 font-medium flex items-center gap-1 mt-1">
                    <Trophy className="w-3 h-3" /> You've completed this challenge!
                  </div>
                )}
              </div>
              <Button
                onClick={handlePlay}
                disabled={!profileId || !challenge || createGame.isPending}
                className="gap-2 bg-orange-500 hover:bg-orange-600 text-white shrink-0"
              >
                <Play className="w-4 h-4" />
                {createGame.isPending ? 'Starting…' : completedSelected ? 'Play Again' : 'Play'}
              </Button>
            </div>
          )}

          <div className="text-xs text-muted-foreground border-t border-orange-100 dark:border-orange-800/40 pt-3 flex items-center gap-1.5">
            <Clock className="w-3 h-3" />
            Refreshes at 00:00 UTC · Complete it daily to build your streak
          </div>
        </CardContent>
      </Card>

      {/* Leaderboard */}
      <div className="space-y-3">
        <h2 className="font-semibold text-base flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2 shadow-sm">
          <Trophy className="w-4 h-4 text-yellow-500" />
          {challengeDate ? `Leaderboard — ${formatDate(challenge?.date ?? challengeDate)}` : "Today's Leaderboard"}
          <span className="text-xs text-muted-foreground font-normal ml-auto">{leaderboard.length} completion{leaderboard.length !== 1 ? 's' : ''}</span>
        </h2>

        <Card className="shadow-md border-primary/10">
          {lbLoading ? (
            <CardContent className="pt-4 pb-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="w-9 h-9 rounded-full shrink-0" />
                  <div className="flex-1 space-y-1">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-4 w-14" />
                </div>
              ))}
            </CardContent>
          ) : leaderboard.length === 0 ? (
            <CardContent className="pt-8 pb-8 text-center">
              <Trophy className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm font-medium text-muted-foreground">
                {challengeDate ? 'No completions yet for this day' : 'No completions yet today'}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">Be the first to finish!</p>
            </CardContent>
          ) : (
            <CardContent className="pt-2 pb-2 divide-y divide-border">
              {leaderboard[0] && <div className="flex items-center justify-between gap-3 pb-3"><span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{challengeDate ? "Leader" : "Today's leader"}</span><span className="text-sm font-bold">{leaderboard[0].username} · {formatTime(leaderboard[0].elapsedSeconds)}</span></div>}
              {leaderboard.map((entry) => (
                <div key={entry.rank} className={`flex items-center gap-3 py-3 ${entry.profileId === profileId ? 'bg-primary/5 -mx-6 px-6 rounded-lg' : ''}`}>
                  <RankBadge rank={entry.rank} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">
                      {entry.username}
                      {entry.profileId === profileId && <span className="text-primary text-xs ml-1">(you)</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {entry.mistakeCount > 0 ? `${entry.mistakeCount} mistake${entry.mistakeCount !== 1 ? 's' : ''}` : 'No mistakes'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono font-bold text-sm">{formatTime(entry.elapsedSeconds)}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          )}
        </Card>
      </div>

      <div className="bg-card border border-border rounded-xl px-4 py-3 text-center">
        <button
          onClick={() => setLocation('/leaderboard/sudoku/')}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2"
        >
          View all-time leaderboard →
        </button>
      </div>
    </div>
  );
}
