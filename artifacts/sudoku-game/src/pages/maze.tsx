import React from "react";
import { useLocation, useSearch } from "wouter";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Check, Clock3, Flag, Keyboard, LayoutGrid, Pause, RotateCcw, Share2, Trophy, Undo2, X } from "lucide-react";
import { customFetch, useGetProfile } from "@workspace/api-client-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useSound } from "@/hooks/use-sound";
import { usePageMeta } from "@/components/page-meta";
import { GamePageHeader } from "@/components/game-page-header";
import { GameActionBar, GameStatsBar } from "@/components/game-stats-bar";
import { GameSoundToggle } from "@/components/game-sound-toggle";
import { GameResultEarned } from "@/components/game-result-earned";
import { HintButton } from "@/components/hint-button";
import { Confetti } from "@/components/confetti";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { GameCover } from "@/components/game-cover";
import { DailyChallengePlayNav } from "@/components/daily-challenge-play-nav";
import { LevelTierIcon } from "@/components/level-tier-icon";
import { useInterstitialAfterGame } from "@/lib/interstitial-ads";
import { useGameHint } from "@/lib/game-hints";
import { appShareUrlForPath } from "@/lib/app-links";
import { shareOrDownloadShareCard } from "@/lib/share-card";
import { ACHIEVEMENT_COMPLETION_EVENT } from "@/lib/achievement-events";
import { toast } from "sonner";
import { createMazeGame, mazeCanMove, mazeDailySeed, mazeScore, mazeSolutionPath, moveMazePlayer, undoMazeMove, MAZE_DIFFICULTIES, MAZE_LEVELS, type MazeDirection, type MazeDifficulty, type MazeGameState } from "@/lib/maze";
import { getMazeHistory, recordMazeCompletion } from "@/lib/maze-stats";

const SAVE_KEY = "brain-games-maze-session";
const WALLS = { north: 1, east: 2, south: 4, west: 8 } as const;
const KEY_DIRECTIONS: Record<string, MazeDirection> = {
  ArrowUp: "north", w: "north",
  ArrowRight: "east", d: "east",
  ArrowDown: "south", s: "south",
  ArrowLeft: "west", a: "west",
};

type MazeSession = {
  difficulty: MazeDifficulty;
  seed: number;
  state: MazeGameState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  hintsUsed: number;
};
type MazeReward = { points: number; xpEarned: number; gemsEarned: number; score: number; moves: number; won: boolean; isPersonalBest?: boolean; offline?: boolean };
type MazeStats = { totalGames: number; wins: number; bestScore: number };

function isDifficulty(value: unknown): value is MazeDifficulty {
  return typeof value === "string" && MAZE_DIFFICULTIES.includes(value as MazeDifficulty);
}

function loadSaved(): MazeSession | null {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
    if (!raw || typeof raw !== "object") return null;
    const saved = raw as Partial<MazeSession>;
    if (!isDifficulty(saved.difficulty) || !Number.isInteger(saved.seed) || !saved.seed || !saved.state || !Array.isArray(saved.state.path)) return null;
    let state = createMazeGame(saved.difficulty, saved.seed);
    for (const cell of saved.state.path.slice(1)) {
      const delta = cell - state.player;
      const direction: MazeDirection | null = delta === -state.puzzle.size ? "north"
        : delta === 1 ? "east"
          : delta === state.puzzle.size ? "south"
            : delta === -1 ? "west" : null;
      if (!direction || !mazeCanMove(state.puzzle, state.player, direction)) return null;
      state = moveMazePlayer(state, direction);
      if (state.won) return null;
    }
    return {
      difficulty: saved.difficulty,
      seed: saved.seed,
      state,
      elapsed: Number.isFinite(saved.elapsed) ? Math.max(0, saved.elapsed!) : 0,
      savedAt: Number.isFinite(saved.savedAt) ? saved.savedAt! : Date.now(),
      ...(Number.isInteger(saved.gameId) ? { gameId: saved.gameId } : {}),
      ...(typeof saved.dailyDate === "string" ? { dailyDate: saved.dailyDate } : {}),
      hintsUsed: Number.isFinite(saved.hintsUsed) ? Math.max(0, Math.floor(saved.hintsUsed!)) : 0,
    };
  } catch {
    return null;
  }
}

export default function MazePage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const statsQuery = useQuery({
    queryKey: [`/api/maze-games/stats/${profileId}`],
    queryFn: () => customFetch<MazeStats>(`/api/maze-games/stats/${profileId}`),
    enabled: Boolean(profileId),
    staleTime: 30_000,
  });
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = MAZE_DIFFICULTIES.filter((difficulty) =>
    gameMode === "children" ? MAZE_LEVELS[difficulty].mode === "baby" :
      gameMode === "adult" ? MAZE_LEVELS[difficulty].mode === "adult" : true,
  );
  const [session, setSession] = React.useState<MazeSession | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [started, setStarted] = React.useState(false);
  const [paused, setPaused] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  const [reward, setReward] = React.useState<MazeReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [showRules, setShowRules] = React.useState(false);
  const [showEndConfirm, setShowEndConfirm] = React.useState(false);
  const [hintPath, setHintPath] = React.useState<Set<number> | null>(null);
  const hintTimer = React.useRef<number | null>(null);
  const directStartHandled = React.useRef(false);
  const finishedRef = React.useRef(false);
  const activeSessionRef = React.useRef(session);
  activeSessionRef.current = session;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  useInterstitialAfterGame(Boolean(session && runFinished), Boolean(session && started && !runFinished));

  usePageMeta({
    title: "Maze Game | Play Brain Games",
    description: "Find the route through a fresh maze. Navigate from start to finish with four difficulty levels and daily challenges.",
    path: "/maze",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      setSession(saved);
      setElapsed(saved.elapsed);
      setStarted(saved.state.moves > 0);
    }
    // Load the browser save once; resume state is encoded in the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (session && !runFinished) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...session, elapsed }));
        setHasSavedGame(true);
      } catch {
        // Saving a local resume point is optional.
      }
    }
  }, [session, elapsed, runFinished]);

  React.useEffect(() => {
    if (!session || !started || paused || runFinished) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [session?.savedAt, started, paused, runFinished]);

  React.useEffect(() => () => { if (hintTimer.current) window.clearTimeout(hintTimer.current); }, []);

  const completeGame = async (completed: MazeSession, score: number, won: boolean, elapsedSeconds: number) => {
    setRewardLoading(true);
    setRewardError(null);
    try {
      const pending = pendingGameRef.current;
      let gameId = completed.gameId ?? (pending?.savedAt === completed.savedAt ? await pending.promise : null);
      if (!gameId) throw new Error("Maze game could not be saved.");
      const result = await customFetch<MazeReward>(`/api/maze-games/${gameId}/complete`, {
        method: "POST",
        body: JSON.stringify({
          elapsedSeconds,
          moves: completed.state.moves,
          shortestMoves: Math.max(1, mazeSolutionPath(completed.state.puzzle).length - 1),
          score,
          won,
        }),
      });
      if (activeSessionRef.current?.savedAt === completed.savedAt) setReward(result);
      if (profileId) {
        queryClient.invalidateQueries({ queryKey: [`/api/profiles/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/stats/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/maze-games/stats/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["/api/maze-games/leaderboard"] });
        queryClient.invalidateQueries({ queryKey: [`/api/maze-daily-challenge/status/${profileId}`] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Maze] Could not save completion rewards:", error);
      if (activeSessionRef.current?.savedAt === completed.savedAt) {
        setReward({
          points: 0,
          xpEarned: 0,
          gemsEarned: 0,
          score,
          moves: completed.state.moves,
          won,
          offline: true,
        });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeSessionRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const finishRound = (completed: MazeSession, won: boolean) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setShowEndConfirm(false);
    const elapsedSeconds = elapsed;
    const shortestMoves = Math.max(1, mazeSolutionPath(completed.state.puzzle).length - 1);
    const score = mazeScore(completed.difficulty, elapsedSeconds, completed.state.moves, shortestMoves, won);
    const finalSession = { ...completed, state: { ...completed.state, won } };
    setSession(finalSession);
    setRunFinished(true);
    setPaused(false);
    if (won) {
      setShowConfetti(true);
      window.setTimeout(() => setShowConfetti(false), 3000);
    }
    recordMazeCompletion(profileId, {
      difficulty: completed.difficulty,
      moves: completed.state.moves,
      elapsedSeconds,
      score,
      won,
    });
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (error) {
      console.warn("[Maze] Could not clear the local resume point:", error);
    }
    setHasSavedGame(false);
    void completeGame(finalSession, score, won, elapsedSeconds);
  };

  const startGame = (
    difficulty: MazeDifficulty,
    dailyDate?: string,
    seed?: number,
    existingGameId?: number,
  ) => {
    sounds.click();
    directStartHandled.current = true;
    finishedRef.current = false;
    const savedAt = Date.now();
    const gameSeed = seed ?? Math.floor(Math.random() * 2_147_483_646) + 1;
    const nextSession: MazeSession = {
      difficulty,
      seed: gameSeed,
      state: createMazeGame(difficulty, gameSeed),
      elapsed: 0,
      savedAt,
      hintsUsed: 0,
      ...(dailyDate ? { dailyDate } : {}),
      ...(existingGameId ? { gameId: existingGameId } : {}),
    };
    setSession(nextSession);
    setElapsed(0);
    setStarted(false);
    setPaused(false);
    setRunFinished(false);
    setReward(null);
    setRewardError(null);
    setRewardLoading(false);
    setHintPath(null);
    setLocation(dailyDate
      ? `/maze?play=1&dailyDate=${dailyDate}&difficulty=${difficulty}&seed=${gameSeed}`
      : `/maze?play=1&difficulty=${difficulty}&seed=${gameSeed}`);

    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = customFetch<{ id: number }>("/api/maze-games", {
      method: "POST",
      body: JSON.stringify({ profileId, difficulty, seed: gameSeed, ...(dailyDate ? { dailyDate } : {}) }),
    }).then(({ id }) => {
      setSession((current) => current?.savedAt === savedAt ? { ...current, gameId: id } : current);
      return id;
    }).catch((error: unknown) => {
      console.error("[Maze] Could not create game record:", error);
      return null;
    });
    pendingGameRef.current = { savedAt, promise };
  };

  React.useEffect(() => {
    if ((query.get("start") !== "1" && query.get("play") !== "1") || directStartHandled.current || profileLoading) return;
    const difficultyQuery = query.get("difficulty");
    const dateQuery = query.get("dailyDate");
    const dailyDate = dateQuery && /^\d{4}-\d{2}-\d{2}$/.test(dateQuery) ? dateQuery : undefined;
    const difficulty = dailyDate && isDifficulty(difficultyQuery)
      ? difficultyQuery
      : availableDifficulties.find((id) => id === difficultyQuery) ?? availableDifficulties[0];
    if (!difficulty) return;
    const seed = Number(query.get("seed"));
    startGame(
      difficulty,
      dailyDate,
      Number.isInteger(seed) && seed > 0 && seed <= 2_147_483_647 ? seed : undefined,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileLoading, profile?.gameMode, search]);

  const move = React.useCallback((direction: MazeDirection) => {
    const current = activeSessionRef.current;
    if (!current || runFinished || paused) return;
    const nextState = moveMazePlayer(current.state, direction);
    if (nextState === current.state) return;
    sounds.click();
    setStarted(true);
    const nextSession = { ...current, state: nextState };
    activeSessionRef.current = nextSession;
    setSession(nextSession);
    if (nextState.won) {
      sounds.note();
      finishRound(nextSession, true);
    }
  }, [runFinished, paused, sounds, profileId, elapsed, finishRound]);

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const direction = KEY_DIRECTIONS[event.key];
      if (!direction || !activeSessionRef.current || runFinished || paused) return;
      event.preventDefault();
      move(direction);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [move, runFinished, paused]);

  const undo = () => {
    const current = activeSessionRef.current;
    if (!current || paused || runFinished) return;
    const nextState = undoMazeMove(current.state);
    if (nextState === current.state) return;
    sounds.click();
    const nextSession = { ...current, state: nextState };
    activeSessionRef.current = nextSession;
    setSession(nextSession);
  };

  const reset = () => {
    const current = activeSessionRef.current;
    if (!current || paused || runFinished) return;
    sounds.click();
    const nextSession = { ...current, state: createMazeGame(current.difficulty, current.seed), hintsUsed: 0 };
    activeSessionRef.current = nextSession;
    setSession(nextSession);
    setElapsed(0);
    setStarted(false);
    setHintPath(null);
  };

  const showHint = React.useCallback((_earnedViaAd: boolean) => {
    if (!session || paused || runFinished) return;
    const route = mazeSolutionPath(session.state.puzzle);
    setHintPath(new Set(route));
    setSession((current) => current ? { ...current, hintsUsed: current.hintsUsed + 1 } : current);
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHintPath(null), 3000);
  }, [session, paused, runFinished]);
  const hint = useGameHint(session?.hintsUsed ?? 0, showHint);

  const shareResult = async () => {
    if (!session) return;
    const score = mazeScore(
      session.difficulty,
      elapsed,
      session.state.moves,
      Math.max(1, mazeSolutionPath(session.state.puzzle).length - 1),
      session.state.won,
    );
    const text = `${MAZE_LEVELS[session.difficulty].label} Maze: ${session.state.won ? "found the exit" : "run ended"} in ${elapsed}s and ${session.state.moves} moves — ${score.toLocaleString()} points.`;
    try {
      const result = await shareOrDownloadShareCard({
        title: "Maze result",
        lines: [text, "Play Brain Games . Online", appShareUrlForPath("/maze")],
        shareText: text,
        shareUrl: appShareUrlForPath("/maze"),
        accent: "#0f766e",
        filename: "maze-result.png",
      });
      if (result === "downloaded") toast.success("Result link copied.");
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        toast.success("Result text copied.");
      } catch {
        toast.error("Could not share the result.");
      }
    }
  };

  const formatTime = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
  const cfg = session ? MAZE_LEVELS[session.difficulty] : null;
  const state = session?.state ?? null;
  const shortestMoves = state ? Math.max(1, mazeSolutionPath(state.puzzle).length - 1) : 1;
  const progress = state ? Math.round((state.path.length / (shortestMoves + 1)) * 100) : 0;
  const history = getMazeHistory(profileId);
  const bestScore = history.reduce((best, item) => Math.max(best, item.score), 0);
  const playedCount = statsQuery.data?.totalGames ?? history.length;
  const winCount = statsQuery.data?.wins ?? history.filter((item) => item.won).length;
  const displayedBestScore = statsQuery.data?.bestScore ?? bestScore;

  return <main className="mx-auto w-full max-w-4xl space-y-4 px-3 py-3 sm:px-6 sm:py-8">
    {showConfetti && <Confetti />}
    <GamePageHeader
      title="Maze"
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Find your way from start to finish"}
      backLabel={session ? "Back" : "Home"}
      onBack={() => session ? setSession(null) : setLocation("/")}
      gameId="maze"
      className="border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-emerald-50 shadow-teal-500/10 dark:border-teal-800/60 dark:from-teal-950/60 dark:via-card dark:to-emerald-950/50"
      onHelp={() => setShowRules(true)}
    />

    {!session ? <section className="space-y-4">
      {hasSavedGame && <button type="button" onClick={() => setLocation("/maze?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-teal-300/60 bg-card px-4 py-3 text-left hover:bg-teal-50 dark:border-teal-800/50 dark:hover:bg-teal-950/30">
        <RotateCcw className="h-5 w-5 text-teal-600" /><span className="flex-1"><span className="block font-semibold">Resume Maze</span><span className="text-xs text-muted-foreground">{loadSaved()?.state.moves ?? 0} moves so far</span></span><ArrowRight className="h-4 w-4" />
      </button>}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border-2 border-teal-200/70 bg-gradient-to-br from-white via-teal-50 to-emerald-50 p-4 shadow-lg dark:border-teal-800/50 dark:from-card dark:via-teal-950/30 dark:to-emerald-950/30 sm:p-6">
          <div className="mb-4 flex items-center gap-3"><GameCover game="maze" className="h-12 w-12 rounded-xl bg-teal-100 p-2 dark:bg-teal-950/50" /><div><h2 className="font-serif text-xl font-bold">Find the exit</h2><p className="text-sm text-muted-foreground">Navigate the maze from the green start to the red finish.</p></div></div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-300">Choose a level</p>
          <div className="grid grid-cols-2 gap-3">
            {availableDifficulties.map((difficulty) => {
              const level = MAZE_LEVELS[difficulty];
              return <button key={difficulty} type="button" onClick={() => startGame(difficulty)} className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-teal-200 bg-white/80 p-3 text-center transition hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md dark:border-teal-800/60 dark:bg-slate-950/30">
                <LevelTierIcon label={level.label} /><span className="font-bold">{level.label}</span><span className="text-xs text-muted-foreground">{level.description}</span>
              </button>;
            })}
          </div>
        </section>
        <aside className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border bg-card p-3 text-center"><p className="text-2xl font-black">{playedCount}</p><p className="text-xs text-muted-foreground">Played</p></div>
            <div className="rounded-xl border bg-card p-3 text-center"><p className="text-2xl font-black">{winCount}</p><p className="text-xs text-muted-foreground">Wins</p></div>
            <div className="rounded-xl border bg-card p-3 text-center"><p className="text-2xl font-black">{displayedBestScore.toLocaleString()}</p><p className="text-xs text-muted-foreground">Best score</p></div>
          </div>
          {statsQuery.isError && <p className="text-xs text-destructive">Synced Maze stats are unavailable; showing this device's history.</p>}
          <Button variant="outline" className="w-full justify-start gap-2" onClick={() => setLocation("/maze-challenge")}><Flag className="h-4 w-4 text-teal-600" /> Daily Maze</Button>
          <Button variant="outline" className="w-full justify-start gap-2" onClick={() => setLocation("/leaderboard/maze")}><Trophy className="h-4 w-4 text-teal-600" /> Leaderboard</Button>
          <div className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
            <h3 className="mb-2 font-semibold text-foreground">How to play</h3>
            <p>Move through open passages from the green start to the red exit. Use the arrow keys, WASD, or the on-screen controls. Find the shortest route for a better score.</p>
          </div>
        </aside>
      </div>
    </section> : runFinished ? <section className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-800 p-6 text-center text-white shadow-lg">
        <div className="mx-auto mb-2 grid h-14 w-14 place-items-center rounded-full bg-white/15 text-3xl">{state?.won ? "🏆" : "🚪"}</div>
        <p className="text-xs font-bold uppercase tracking-[.2em] text-white/75">{session.dailyDate ? "Daily Maze" : "Maze"} {state?.won ? "complete" : "ended"}</p>
        <h1 className="mt-1 font-serif text-3xl font-bold">{state?.won ? "You found the exit!" : "Run ended"}</h1>
        <p className="mt-2 text-sm text-white/85">{cfg?.label} · {formatTime(elapsed)} · {state?.moves ?? 0} moves · Score {mazeScore(session.difficulty, elapsed, state?.moves ?? 0, shortestMoves, Boolean(state?.won)).toLocaleString()}</p>
        <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="mt-3" />
        <Button variant="secondary" className="mt-3 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4" /> Share result</Button>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <Button onClick={() => startGame(session.difficulty, session.dailyDate, session.seed)} className="gap-2"><RotateCcw className="h-4 w-4" /> Play again</Button>
        <Button variant="outline" onClick={() => setLocation("/maze-challenge")} className="gap-2"><Flag className="h-4 w-4" /> Daily Maze</Button>
        <Button variant="outline" onClick={() => setLocation("/leaderboard/maze")} className="gap-2"><Trophy className="h-4 w-4" /> Leaderboard</Button>
      </div>
      {session.dailyDate && <DailyChallengePlayNav dailyDate={session.dailyDate} endpoint="/api/maze-daily-challenge" hrefFor={(item) => `/maze?start=1&dailyDate=${item.date}&difficulty=${item.difficulty}&seed=${item.seed}`} />}
    </section> : <section className="space-y-3 rounded-3xl border border-border bg-card p-3 shadow-sm sm:p-5">
      <GameActionBar placement="primary" className="mb-2 border-teal-200/80 bg-teal-50 dark:border-teal-800/60 dark:bg-teal-950/30">
        <Button variant="outline" size="sm" className="gap-1" onClick={undo} disabled={!state || state.moves === 0 || paused}><Undo2 className="h-4 w-4" /> Undo</Button>
        <Button variant="outline" size="sm" className="gap-1" onClick={reset} disabled={paused}><RotateCcw className="h-4 w-4" /> Reset</Button>
        <HintButton used={session.hintsUsed} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
        {paused && <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs font-bold text-amber-800"><Pause className="h-3.5 w-3.5" />Paused</span>}
        <Button variant="outline" size="sm" className="gap-1" onClick={() => setPaused((value) => !value)}><Pause className="h-4 w-4" />{paused ? "Resume" : "Pause"}</Button>
        <GameSoundToggle sounds={sounds} />
      </GameActionBar>

      {state && <div className="mx-auto w-full max-w-[640px]">
        <div className="mb-1 flex justify-between text-xs font-bold"><span className="text-emerald-700 dark:text-emerald-300">START</span><span className="text-rose-700 dark:text-rose-300">EXIT</span></div>
        <div role="grid" aria-label={`${cfg?.label} maze`} className="grid aspect-square w-full overflow-hidden rounded-lg border-2 border-slate-700 bg-slate-950" style={{ gridTemplateColumns: `repeat(${state.puzzle.size}, minmax(0, 1fr))` }}>
          {state.puzzle.walls.map((walls, index) => {
            const isStart = index === state.puzzle.start;
            const isExit = index === state.puzzle.exit;
            const isPlayer = index === state.player;
            const isHint = hintPath?.has(index);
            return <div
              key={index}
              role="gridcell"
              aria-label={isPlayer ? "You are here" : isStart ? "Start" : isExit ? "Exit" : `Maze cell ${index + 1}`}
              className={`grid min-h-0 min-w-0 place-items-center text-[10px] sm:text-sm ${
                isPlayer ? "bg-amber-300 text-slate-950" :
                  isStart ? "bg-emerald-400 text-emerald-950" :
                    isExit ? "bg-rose-400 text-rose-950" :
                      isHint ? "bg-amber-200/70 dark:bg-amber-500/50" : "bg-slate-900"
              }`}
              style={{
                borderTop: walls & WALLS.north ? "2px solid #cbd5e1" : "0",
                borderRight: walls & WALLS.east ? "2px solid #cbd5e1" : "0",
                borderBottom: walls & WALLS.south ? "2px solid #cbd5e1" : "0",
                borderLeft: walls & WALLS.west ? "2px solid #cbd5e1" : "0",
              }}
            >
              {isPlayer ? "●" : isStart ? "S" : isExit ? "E" : null}
            </div>;
          })}
        </div>
      </div>}

      <div className="mx-auto grid w-fit grid-cols-3 gap-1" aria-label="Maze movement controls">
        <span />
        <Button variant="outline" size="icon" aria-label="Move up" onClick={() => move("north")} disabled={paused}><ArrowUp className="h-5 w-5" /></Button>
        <span />
        <Button variant="outline" size="icon" aria-label="Move left" onClick={() => move("west")} disabled={paused}><ArrowLeft className="h-5 w-5" /></Button>
        <Button variant="outline" size="icon" aria-label="Move down" onClick={() => move("south")} disabled={paused}><ArrowDown className="h-5 w-5" /></Button>
        <Button variant="outline" size="icon" aria-label="Move right" onClick={() => move("east")} disabled={paused}><ArrowRight className="h-5 w-5" /></Button>
      </div>
      <GameStatsBar accent="teal" className="flex-wrap justify-center" stats={[
        ...(session.dailyDate ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
        { key: "time", icon: Clock3, value: formatTime(elapsed) },
        { key: "moves", icon: Check, value: state?.moves ?? 0 },
        { key: "progress", icon: Flag, value: `${Math.min(100, progress)}%` },
      ]}>
        <GameSoundToggle sounds={sounds} />
        {!session.dailyDate && <select aria-label="Level" value={session.difficulty} onChange={(event) => startGame(event.target.value as MazeDifficulty)} className="h-8 rounded-lg border bg-background px-2 text-xs">
          {availableDifficulties.map((difficulty) => <option key={difficulty} value={difficulty}>{MAZE_LEVELS[difficulty].label}</option>)}
        </select>}
        <Button variant="outline" size="sm" onClick={() => setShowEndConfirm(true)} className="gap-1 text-rose-700"><X className="h-4 w-4" /> End run</Button>
      </GameStatsBar>
      <p className="text-center text-xs text-muted-foreground">{paused ? "Paused — resume when ready." : "Use arrow keys, WASD, or the direction pad to reach the red exit."}</p>
    </section>}

    <Dialog open={showRules} onOpenChange={setShowRules}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-teal-600" /> Maze rules & controls</DialogTitle></DialogHeader>
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>Start at the green cell and navigate through open passages to the red exit. Walls block movement; each generated maze has a route to the goal.</p>
          <p><Keyboard className="mr-1 inline h-4 w-4" /> Move with the arrow keys or WASD, or use the on-screen direction pad. Undo reverses your last step; reset restarts the same maze.</p>
          <p>Faster solves and shorter routes earn more points. The daily maze uses the same layout for everyone.</p>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={showEndConfirm} onOpenChange={setShowEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your current time and moves will be recorded. This run will not count as a win.</p>
        <div className="flex gap-2 pt-2"><Button variant="outline" className="flex-1" onClick={() => setShowEndConfirm(false)}>Keep playing</Button><Button className="flex-1 bg-rose-600 hover:bg-rose-700" onClick={() => finishRound(session!, false)}>End run</Button></div>
      </DialogContent>
    </Dialog>
  </main>;
}
