import React from "react";
import { useLocation, useSearch } from "wouter";
import { BookOpen, Check, Clock3, Flag, Grid3x3, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useSound } from "@/hooks/use-sound";
import { usePageMeta } from "@/components/page-meta";
import { Confetti } from "@/components/confetti";
import { GameResultEarned } from "@/components/game-result-earned";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MobileContentDisclosure } from "@/components/mobile-content-disclosure";
import { GameStatsBar } from "@/components/game-stats-bar";
import { customFetch, useGetProfile } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { appShareUrlForPath } from "@/lib/app-links";
import { shareOrDownloadShareCard } from "@/lib/share-card";
import { getLevelFromXp } from "@/lib/levels";
import { toast } from "sonner";
import { ACHIEVEMENT_COMPLETION_EVENT } from "@/lib/achievement-events";
import {
  createNonogramGame, parseNonogramGame, nonogramScore, serializeNonogramGame,
  cycleNonogramCell, setNonogramCell, undoNonogramMove,
  nonogramRowDone, nonogramColDone, nonogramProgress,
  suggestNonogramHint,
  NONOGRAM_LEVELS, NONOGRAM_DIFFICULTIES,
  CELL_EMPTY, CELL_FILLED,
  type NonogramDifficulty, type NonogramGameState, type NonogramHint,
} from "@/lib/nonogram";
import { recordNonogramCompletion } from "@/lib/nonogram-stats";
import { useInterstitialAfterGame } from "@/lib/interstitial-ads";
import { Button } from "@/components/ui/button";
import { GameCover } from "@/components/game-cover";

import { GamePageHeader } from "@/components/game-page-header";
import { GameSoundToggle } from "@/components/game-sound-toggle";
import { HintButton } from "@/components/hint-button";
import { useGameHint } from "@/lib/game-hints";
import { DailyChallengePlayNav } from "@/components/daily-challenge-play-nav";
import { LevelTierIcon } from "@/components/level-tier-icon";
import { ChallengeFriendButton } from "@/components/challenge-friend-button";

const SAVE_KEY = "brain-games-nonogram-session";

type NonogramReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type NonogramChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: NonogramDifficulty;
  seed: number;
  state: NonogramGameState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
  hintsUsed?: number;
};

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Omit<SavedGame, "state"> & { state?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !NONOGRAM_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseNonogramGame(
      raw.difficulty,
      typeof raw.state === "string" ? raw.state : null,
    );
    if (!state) return null;
    return {
      difficulty: raw.difficulty,
      seed: raw.seed,
      state,
      elapsed: Number.isFinite(raw.elapsed) ? raw.elapsed : 0,
      savedAt: Number.isFinite(raw.savedAt) ? raw.savedAt : Date.now(),
      ...(typeof raw.gameId === "number" ? { gameId: raw.gameId } : {}),
      ...(typeof raw.dailyDate === "string" ? { dailyDate: raw.dailyDate } : {}),
      ...(typeof raw.challengeId === "number" ? { challengeId: raw.challengeId } : {}),
      hintsUsed: Number.isFinite(raw.hintsUsed) ? Math.max(0, Math.floor(raw.hintsUsed as number)) : 0,
    };
  } catch { return null; }
}

const CELL_LABEL = ["empty", "filled"] as const;

export default function NonogramPage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = NONOGRAM_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? NONOGRAM_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? NONOGRAM_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<NonogramReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<NonogramChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [hintCell, setHintCell] = React.useState<{ row: number; col: number } | null>(null);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<NonogramGameState | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  const hintTimerRef = React.useRef<number | null>(null);

  usePageMeta({
    title: "Nonogram Game | Play Brain Games",
    description: "Fill cells on the grid so every row and column matches its run-length clues. A picross-style logic puzzle with four grid sizes, daily challenges, and duels.",
    path: "/nonogram",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      setGame(saved); setElapsed(saved.elapsed); stateRef.current = saved.state;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    stateRef.current = game?.state ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.state]);

  React.useEffect(() => {
    if (!game || !started || runFinished || paused) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.savedAt, started, runFinished, paused]);

  // Persist the live game.
  React.useEffect(() => {
    if (game && !runFinished) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeNonogramGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
  }, []);

  const finishRound = React.useCallback((finalState: NonogramGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = nonogramScore(current.difficulty, elapsedRef.current, finalState.moves);
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setHintCell(null);
    if (won) {
      setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3200);
    }
    const level = NONOGRAM_LEVELS[current.difficulty];
    recordNonogramCompletion(profileId, current.difficulty, level.size, finalState.moves, elapsedRef.current, score, won);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated, elapsedRef.current, score, won);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const endRunEarly = () => {
    if (!game || finishedRef.current) return;
    setEndConfirm(false);
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    winTimerRef.current = null;
    const current = stateRef.current;
    if (current) finishRound(current);
  };

  const tapCell = (row: number, col: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    setStarted(true);
    const next = cycleNonogramCell(current, row, col);
    if (!next) return;
    sounds.click();
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    if (next.won) {
      sounds.note();
      winTimerRef.current = window.setTimeout(() => finishRound(next), 900);
    }
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || current.history.length === 0) return;
    sounds.click();
    const next = undoNonogramMove(current);
    if (!next) return;
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    sounds.click();
    const fresh = createNonogramGame(current.difficulty, current.seed);
    stateRef.current = fresh;
    setHintCell(null);
    setGame((g) => g ? { ...g, state: fresh } : g);
  };

  // Hint: applies the correct state to the first mismatched cell.
  const [hintMove, setHintMove] = React.useState<NonogramHint | null>(null);
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    const hint = suggestNonogramHint(current);
    if (!hint) return;
    const next = setNonogramCell(current, hint.row, hint.col, hint.filled ? CELL_FILLED : CELL_EMPTY);
    if (!next) return;
    sounds.click();
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g);
    setHintMove(hint);
    setHintCell({ row: hint.row, col: hint.col });
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => { setHintMove(null); setHintCell(null); }, 1600);
    if (next.won) {
      sounds.note();
      winTimerRef.current = window.setTimeout(() => finishRound(next), 900);
    }
  }, [game, runFinished, paused, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);
  React.useEffect(() => () => { if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current); }, []);

  // Keyboard controls: Z or U undo, R reset.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      if (key === "z" || key === "u") {
        undoMove();
      } else if (key === "r") {
        resetBoard();
      } else if (key === "escape") {
        setHintCell(null); setHintMove(null);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, runFinished, paused]);

  const completeGame = async (completed: SavedGame, finalElapsed: number, finalScore: number, won: boolean) => {
    if (finishedRef.current && reward) return;
    setRewardLoading(true);
    setRewardError(null);
    try {
      const pending = pendingGameRef.current;
      let gameId = completed.gameId ?? (pending?.savedAt === completed.savedAt ? await pending.promise : null);
      if (!gameId && profileId && navigator.onLine !== false) {
        const createController = new AbortController();
        const createTimeout = window.setTimeout(() => createController.abort(), 5000);
        try {
          const created = await customFetch<{ id: number }>("/api/nonogram-games", {
            method: "POST",
            body: JSON.stringify({
              profileId,
              difficulty: completed.difficulty,
              seed: completed.seed,
              ...(completed.dailyDate ? { dailyDate: completed.dailyDate } : {}),
            }),
            signal: createController.signal,
          });
          gameId = created.id;
          setGame((current) => current?.savedAt === completed.savedAt ? { ...current, gameId: created.id } : current);
        } finally {
          window.clearTimeout(createTimeout);
        }
      }
      if (!gameId) throw new Error("Game could not be saved");
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 7000);
      let result: NonogramReward;
      try {
        result = await customFetch<NonogramReward>(`/api/nonogram-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: nonogramProgress(completed.state),
          }),
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timeout);
      }
      if (activeGameRef.current?.savedAt === completed.savedAt) setReward(result);
      if (profileId) {
        queryClient.invalidateQueries({ queryKey: [`/api/profiles/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/stats/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/achievements/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/nonogram-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["nonogram-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Nonogram] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: NonogramDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createNonogramGame(level, boardSeed),
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    winTimerRef.current = null;
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false); setHintCell(null); setHintMove(null);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/nonogram?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/nonogram?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/nonogram?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/nonogram-games", {
          method: "POST",
          body: JSON.stringify({
            profileId,
            difficulty: level,
            seed: boardSeed,
            ...(dailyDate ? { dailyDate } : {}),
          }),
          signal: controller.signal,
        });
        setGame((current) => current?.savedAt === savedAt ? { ...current, gameId: id } : current);
        return id;
      } catch {
        return null;
      } finally {
        window.clearTimeout(timeout);
      }
    })();
    pendingGameRef.current = { savedAt, promise };
  };

  React.useEffect(() => {
    if ((query.get("start") !== "1" && query.get("play") !== "1") || directStartHandledRef.current || profileLoading) return;
    directStartHandledRef.current = true;
    const requestedDifficulty = query.get("difficulty") as NonogramDifficulty | null;
    const level = availableDifficulties.find((id) => id === requestedDifficulty) ?? availableDifficulties[0];
    if (!level) return;
    const dailyDate = query.get("dailyDate");
    const seedValue = Number(query.get("seed"));
    const existingGameId = Number(query.get("gameId"));
    const challengeId = Number(query.get("challengeId"));
    startGame(level,
      dailyDate && /^\d{4}-\d{2}-\d{2}$/.test(dailyDate) ? dailyDate : undefined,
      Number.isInteger(seedValue) && seedValue > 0 ? seedValue : undefined,
      Number.isInteger(existingGameId) && existingGameId > 0 ? existingGameId : undefined,
      Number.isInteger(challengeId) && challengeId > 0 ? challengeId : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileLoading, profile?.gameMode, search]);

  // Challenge result polling.
  React.useEffect(() => {
    if (!game?.challengeId || !runFinished) { setChallengeResult(null); return; }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const detail = await customFetch<NonogramChallengeResult>(`/api/nonogram-challenges/${game.challengeId}`);
        if (cancelled) return;
        setChallengeResult(detail);
        if (detail.status !== "completed") timer = setTimeout(refresh, 5000);
      } catch { if (!cancelled) timer = setTimeout(refresh, 5000); }
    };
    void refresh();
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runFinished, game?.challengeId]);

  const shareResult = async () => {
    if (!game) return;
    const url = appShareUrlForPath("/nonogram");
    const cfg = NONOGRAM_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🧩 ${cfg.label} Nonogram (${cfg.size}×${cfg.size}): ${game.state.won ? "picture complete!" : "gave up"} in ${fmt(elapsed)} with ${game.state.moves} moves!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Nonogram result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#4f46e5",
        filename: "nonogram-result.png",
      });
      if (result === "downloaded") toast.success("Result link copied — paste it into your message!", { duration: 3000 });
    } catch {
      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        toast.success("Sharing didn't complete. Text copied — paste it into your message.", { duration: 3500 });
      } catch { /* silent */ }
    }
  };
  const fmt = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  const finished = Boolean(game && runFinished);

  if (finished && game) {
    const cfg = NONOGRAM_LEVELS[game.difficulty];
    const won = game.state.won;
    const finalScore = nonogramScore(game.difficulty, elapsed, game.state.moves);
    const correctCells = Math.round(nonogramProgress(game.state) * game.state.size * game.state.size);
    return <main className="mx-auto w-full max-w-lg space-y-4 px-3 py-5 sm:px-6 sm:py-8">
      {showConfetti && <Confetti />}
      <section className={`relative isolate overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-center text-white shadow-xl sm:p-6 ${won ? "from-teal-500 via-purple-500 to-fuchsia-600 shadow-teal-500/20" : "from-slate-600 via-slate-700 to-slate-800 shadow-slate-500/20"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🧩"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/75">{game.dailyDate ? "Daily Nonogram" : "Nonogram"} {won ? "solved" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Picture complete!" : "Run ended"}</h1>
          <p className="text-sm text-white/85">{cfg.label} · {cfg.size}×{cfg.size} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} moves · {correctCells}/{game.state.size * game.state.size} cells · Score {finalScore.toLocaleString()}</p>
          {game.dailyDate && <p className="text-sm font-semibold text-white/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-teal-100">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-white">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=nonogram")}><Trophy className="h-4 w-4"/> Return to Nonogram challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = NONOGRAM_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-teal-500 bg-teal-50 dark:bg-teal-950/30" : "border-border hover:border-teal-300 hover:bg-teal-50/60 dark:hover:bg-teal-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.size}×{level.size} grid</span>
            </button>;
          })}
        </div>
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/nonogram-daily-challenge" hrefFor={(c) => `/nonogram?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/nonogram-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/nonogram")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=nonogram")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Moves", value: `${game.state.moves.toLocaleString()}` },
          { icon: LayoutGrid, label: "Score", value: finalScore.toLocaleString() },
          { icon: Zap, label: "Result", value: won ? "Solved" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-teal-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-teal-200 bg-card p-4 text-center dark:border-teal-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished with {game.state.moves} moves. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? NONOGRAM_LEVELS[game.difficulty] : null;
  const size = game?.state.size ?? cfg?.size ?? 4;
  const state = game?.state ?? null;
  const correctCount = state ? Math.round(nonogramProgress(state) * size * size) : 0;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Nonogram"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Fill the picture"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"nonogram"}
      className="border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-fuchsia-50 shadow-teal-500/10 dark:border-teal-800/60 dark:from-teal-950/60 dark:via-card dark:to-fuchsia-950/60"
    />
    <div className="grid gap-4 sm:gap-5">
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => setLocation("/nonogram?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-teal-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-teal-50 dark:border-teal-800/50 dark:hover:bg-teal-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-teal-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-teal-700 dark:text-teal-300">Resume Nonogram</span><span className="block text-xs text-muted-foreground">{NONOGRAM_LEVELS[saved.difficulty].label} · {saved.state.moves} moves</span></span><span className="text-lg text-teal-600">→</span></button> : null; })()}
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-teal-200/80 bg-gradient-to-br from-white via-teal-50 to-fuchsia-50 p-3 shadow-xl shadow-teal-500/10 dark:border-teal-800/50 dark:from-card dark:via-teal-950/35 dark:to-fuchsia-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-teal-300/25 blur-2xl dark:bg-teal-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-teal-200/70 bg-white/65 px-3 py-3 dark:border-teal-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="nonogram" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to paint?</h2><p className="text-xs leading-relaxed text-muted-foreground">Tap a cell to fill it — tap again to clear. Make every row and column match its number clues.</p></div>
              <div className="hidden grid-cols-2 gap-1 rounded-lg border border-teal-200/70 bg-white/70 p-1 sm:grid dark:border-teal-800/50 dark:bg-slate-950/30">
                {[CELL_EMPTY, CELL_FILLED].map((s) => <span key={s} className={`grid h-5 w-5 place-items-center rounded text-[10px] font-black ${s === CELL_FILLED ? "bg-emerald-500 text-white" : "bg-sky-200 text-sky-900 dark:bg-sky-900 dark:text-sky-100"}`}>■</span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = NONOGRAM_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-teal-200/80 bg-gradient-to-br from-teal-50 to-fuchsia-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md active:scale-[0.98] dark:border-teal-800/60 dark:from-teal-950/45 dark:to-fuchsia-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-teal-500/10 text-teal-600 group-hover:bg-teal-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.size}×{level.size} grid</span>
                </button>;
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setLocation("/profile?tab=nonogram")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-teal-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-teal-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/nonogram")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-teal-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-teal-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/nonogram-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-teal-100 dark:border-teal-800/40 dark:bg-teal-950/40 dark:hover:bg-teal-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Nonogram</span><span className="block text-xs text-muted-foreground">One shared puzzle each day</span></span>
            <span className="text-teal-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"nonogram"}
            gameMode={gameMode}
            profileId={profileId}
          />
          <div className="home-info-links flex items-center justify-center gap-4 rounded-xl border border-border bg-card px-3 py-2 sm:gap-6 sm:px-4 sm:py-2.5">
            <button onClick={() => setInfoModal("rules")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><BookOpen className="h-3.5 w-3.5" /> Rules</button>
            <span className="text-border">·</span>
            <button onClick={() => setInfoModal("controls")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Keyboard className="h-3.5 w-3.5" /> Controls</button>
            <span className="text-border">·</span>
            <button onClick={() => setInfoModal("backstory")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Scroll className="h-3.5 w-3.5" /> Backstory</button>
          </div>

          <MobileContentDisclosure
            id="nonogram-guidance"
            title="More Nonogram guidance"
            className="rounded-2xl border border-teal-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Nonogram</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Tap a cell to fill it or tap again to clear it. The numbers
                  beside each row and column are run-length clues — they tell
                  you how many cells are filled in each block.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Start with the obvious lines</h3>
                  <p className="mt-1">A clue like &quot;5&quot; in a 5-wide row means the whole row is filled. Big clues and edge-hugging runs are the easiest wins — grab them first.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Every fill constrains two lines</h3>
                  <p className="mt-1">Each cell belongs to one row clue and one column clue. A single fill can complete a line or break a run — check both before tapping.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Watch the clue colors</h3>
                  <p className="mt-1">Clue numbers turn green when their line is fully matched. If a run overshoots its clue, at least one filled cell in that line has to go.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">No clock pressure</h3>
                  <p className="mt-1">Undo (Z) is free — experiment, then backtrack when a line breaks. The picture reveals itself one deduction at a time.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

          <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-teal-600" /> Rules</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>Fill cells so every row and every column matches its run-length clues — one cell at a time.</p>
                <ul className="list-none space-y-2">
                  {[
                    "Choose a difficulty — the grid grows from 5×5 to 20×20.",
                    "Tap a cell to fill it (green); tap again to clear it.",
                    "The numbers beside each row and column are run-length clues — each number is one block of filled cells, and separate numbers mean separate blocks with at least one empty cell between them.",
                    "You win when every row and column's filled blocks match its clues.",
                    "Undo (Z) and reset (R) are always available.",
                  ].map((rule, index) => (
                    <li key={rule} className="flex gap-2">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-teal-500/10 text-xs font-bold text-teal-700 dark:text-teal-300">{index + 1}</span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
                <p className="pt-1">Points, XP, and 💎 gems scale with the grid size, solve time, and move efficiency.</p>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-teal-600" /> Controls</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div>
                  <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
                  <div className="space-y-1.5 text-muted-foreground">
                    {[
                      ["Tap a cell", "Fills it (green)"],
                      ["Tap again", "Clears it"],
                      ["Undo button", "Reverses the last change"],
                      ["Reset button", "Restores the starting grid"],
                      ["Pause button", "Freezes the timer while you think"],
                    ].map(([action, result]) => (
                      <div key={action} className="flex justify-between gap-4">
                        <span>{action}</span>
                        <span className="text-right font-medium text-foreground">{result}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="border-t pt-3">
                  <p className="mb-2 font-semibold text-foreground">Keyboard</p>
                  <div className="space-y-1.5 text-muted-foreground">
                    {[
                      ["Z or U", "Undo the last change"],
                      ["R", "Reset the grid to the start"],
                      ["Esc", "Clear the hint highlight"],
                      ["Space or P", "Pause / resume the timer"],
                    ].map(([key, result]) => (
                      <div key={key} className="flex justify-between gap-4">
                        <span className="font-medium text-foreground">{key}</span>
                        <span className="text-right">{result}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={infoModal === "backstory"} onOpenChange={(open) => !open && setInfoModal(null)}>
            <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto overscroll-contain">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-teal-600" /> Backstory</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>
                  Nonogram — also called Picross or Griddlers — is one of the
                  oldest logic puzzles in print: a grid of numbers hides a
                  pixel picture, and you reconstruct it one deduction at a
                  time. It has been filling newspaper puzzle pages since the
                  1980s and became a phenomenon on handheld consoles.
                </p>
                <p>
                  The rules are deceptively simple. Each clue number counts a
                  block of filled cells; gaps between numbers mean at least
                  one empty cell. A single cell sits under two clues at once,
                  so every fill you place either confirms a line or quietly
                  breaks one — which is where the real logic lives.
                </p>
                <p>
                  This version deals four grid sizes from a gentle 5×5 starter
                  to a sprawling 20×20 expert canvas, a daily challenge with
                  a shared seed, head-to-head duels, and persistent stats.
                </p>
              </div>
            </DialogContent>
          </Dialog>
        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <div className="mb-2 flex flex-nowrap items-center gap-1 overflow-x-auto justify-center rounded-xl border border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-fuchsia-100 px-2 py-1.5 dark:border-teal-800/60 dark:from-teal-950/60 dark:via-card dark:to-fuchsia-950/60 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3">
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as NonogramDifficulty)} className="h-8 shrink-0 rounded-lg border border-teal-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-teal-400 dark:border-teal-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{NONOGRAM_LEVELS[id].label}</option>)}
              </select>
            ) : null}
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={state?.history.length === 0 || state?.won} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={resetBoard} aria-label="Reset grid"><RotateCcw className="h-4 w-4" /><span className="hidden sm:inline">Reset</span></Button>
            {paused && !state?.won && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-teal-100 px-2.5 font-bold text-teal-700 dark:bg-teal-950/50 dark:text-teal-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={Boolean(state?.won)} onClick={() => setPaused((p) => !p)}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)}><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </div>

          {/* Board: column clues on top, row clues on left, cells in between */}
          <div className="relative mx-auto w-full max-w-[640px]">
            <div className="overflow-x-auto rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-2.5 shadow-lg shadow-slate-900/30 sm:p-4">
              {state && cfg ? (() => {
                const clueFont = size <= 10 ? 11 : size <= 15 ? 9 : 8;
                const maxRowClues = Math.max(...state.rowClues.map((clue) => clue.length), 1);
                const maxColClues = Math.max(...state.colClues.map((clue) => clue.length), 1);
                const rowClueWidth = `${maxRowClues * 2}ch`;
                return (
                <div className="mx-auto w-full" style={{ maxWidth: `${size * 30 + 120}px` }}>
                  {/* Column clue header — same grid template + gaps as the cell rows so clues sit exactly over their columns */}
                  <div className="flex" role="presentation">
                    <div className="grid shrink-0 place-items-center text-slate-500" style={{ width: rowClueWidth, fontSize: clueFont }} aria-hidden="true">
                      <Grid3x3 className="h-3.5 w-3.5" />
                    </div>
                    <div className="grid min-w-0 flex-1 gap-px" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
                      {Array.from({ length: size }, (_, c) => {
                        const done = nonogramColDone(state, c);
                        return (
                          <div
                            key={`colclue-${c}`}
                            className="min-w-0"
                            title={`Column ${c + 1} clue: ${state.colClues[c].join(" ") || "empty"}${done ? " — matched!" : ""}`}
                          >
                            <div className="flex flex-col items-center justify-end gap-0" style={{ fontSize: clueFont, minHeight: `${maxColClues * 1.25}em` }}>
                              {state.colClues[c].map((n, i) => (
                                <span key={i} className={`font-bold leading-[1.25] tabular-nums ${done ? "text-emerald-400" : "text-slate-300"}`}>{n}</span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  {/* Rows: clue strip + cells */}
                  {Array.from({ length: size }, (_, r) => {
                    const done = nonogramRowDone(state, r);
                    return (
                      <div key={`row-${r}`} className="flex items-stretch" role="row">
                        <div
                          className="flex shrink-0 items-center justify-end gap-0 pr-1"
                          style={{ width: rowClueWidth, fontSize: clueFont }}
                          title={`Row ${r + 1} clue: ${state.rowClues[r].join(" ") || "empty"}${done ? " — matched!" : ""}`}
                        >
                          {state.rowClues[r].map((n, i) => (
                            <span key={i} className={`inline-block w-[2ch] text-center font-bold leading-none tabular-nums ${done ? "text-emerald-400" : "text-slate-300"}`}>{n}</span>
                          ))}
                        </div>
                        <div
                          className="grid min-w-0 flex-1 gap-px"
                          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
                          role="gridcell"
                        >
                          {Array.from({ length: size }, (_, c) => {
                            const cellState = state.cells[r][c];
                            const isHint = hintCell?.row === r && hintCell?.col === c;
                            const disabled = paused || Boolean(state.won);
                            return (
                              <button
                                key={`cell-${r}-${c}`}
                                type="button"
                                disabled={disabled}
                                onClick={() => tapCell(r, c)}
                                aria-label={`Row ${r + 1} column ${c + 1}, ${CELL_LABEL[cellState]}`}
                                className={`aspect-square w-full rounded-[3px] transition-all duration-100 ${
                                  cellState === CELL_FILLED
                                    ? "bg-emerald-500 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.25)]"
                                    : "bg-slate-600/70 hover:bg-slate-500/80"
                                } ${isHint ? "ring-2 ring-amber-300 animate-pulse" : ""} ${disabled ? "opacity-80" : "active:scale-90"}`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                );
              })() : null}
            </div>
          </div>
          <GameStatsBar
            accent="teal"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: state?.moves ?? 0, suffix: "moves" },
              { key: "correct", icon: Check, value: `${correctCount}/${size * size}`, suffix: "cells correct" },
            ]}
          />

          {/* Legend */}
          <div className="mt-2 flex items-center justify-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-slate-500" /> Empty</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald-500" /> Filled</span>
          </div>

          <p className="mt-1 text-center text-[11px] text-muted-foreground">
            {hintMove
              ? `Hint: ${hintMove.filled ? "fill" : "clear"} row ${hintMove.row + 1}, column ${hintMove.col + 1}`
              : "Tap a cell to fill it · Z undo · R reset"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} moves, {correctCount} cell{correctCount === 1 ? "" : "s"} correct) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
