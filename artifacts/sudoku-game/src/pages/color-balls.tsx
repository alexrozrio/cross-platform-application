import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Shuffle, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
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
  createColorBallsBoard,
  colorBallsGroupAt, clearColorBallsGroup, colorBallsFallOffsets, colorBallsHasMoves,
  colorBallsRemaining, colorBallsTotal, colorBallsProgress,
  colorBallsGroupScore, colorBallsFindHint, colorBallsPoints, shuffleColorBallsBoard,
  COLOR_BALLS_LEVELS, COLOR_BALLS_DIFFICULTIES, COLOR_BALLS_PALETTE, COLOR_BALLS_COMPLETION_BONUS,
  COLOR_BALLS_WIN_MAX_REMAINING, COLOR_BALLS_PAR_MOVES,
  type ColorBallsDifficulty, type ColorBallsBoard,
} from "@/lib/color-balls";
import { recordColorBallsCompletion } from "@/lib/color-balls-stats";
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
import { AchievementUnlockInline } from "@/components/achievement-inline-unlock";

const SAVE_KEY = "brain-games-color-balls-session";
const SHUFFLE_LIMIT = 2;
const MOVE_PREVIEW_MS = 400;
const MOVE_FADE_MS = 180;
const FALL_ANIMATION_MS = 540;

type ColorBallsReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type ColorBallsChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type Snapshot = { cells: number[]; moves: number; clearedBalls: number; baseScore: number; shufflesUsed: number };

type SavedGame = {
  difficulty: ColorBallsDifficulty;
  seed: number;
  board: ColorBallsBoard;
  moves: number;
  clearedBalls: number;
  baseScore: number;
  history: Snapshot[];
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
  hintsUsed?: number;
  shufflesUsed?: number;
};

function cleanCells(cells: unknown, count: number): number[] | null {
  if (!Array.isArray(cells) || cells.length !== count) return null;
  const out = new Array<number>(count);
  for (let i = 0; i < count; i++) {
    const v = cells[i];
    out[i] = Number.isInteger(v) && (v as number) >= -1 && (v as number) < COLOR_BALLS_PALETTE.length ? v as number : -1;
  }
  return out;
}

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Partial<SavedGame> & { board?: unknown; history?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !COLOR_BALLS_LEVELS[raw.difficulty as ColorBallsDifficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const seed = raw.seed;
    const level = COLOR_BALLS_LEVELS[raw.difficulty as ColorBallsDifficulty];
    const count = level.cols * level.rows;
    const boardRaw = raw.board as { cols?: unknown; rows?: unknown; cells?: unknown } | undefined;
    const cells = cleanCells(boardRaw?.cells, count);
    if (!cells) return null;
    const history: Snapshot[] = Array.isArray(raw.history)
      ? raw.history
          .map((h) => {
            const snap = h as Partial<Snapshot> | null;
            const snapCells = cleanCells(snap?.cells, count);
            if (!snap || !snapCells) return null;
            return {
              cells: snapCells,
              moves: Number.isFinite(snap.moves) ? Math.max(0, Math.floor(snap.moves as number)) : 0,
              clearedBalls: Number.isFinite(snap.clearedBalls) ? Math.max(0, Math.floor(snap.clearedBalls as number)) : 0,
              baseScore: Number.isFinite(snap.baseScore) ? Math.max(0, Math.floor(snap.baseScore as number)) : 0,
              shufflesUsed: Number.isFinite(snap.shufflesUsed) ? Math.max(0, Math.floor(snap.shufflesUsed as number)) : 0,
            };
          })
          .filter((s): s is Snapshot => Boolean(s))
          .slice(-200)
      : [];
    return {
      difficulty: raw.difficulty as ColorBallsDifficulty,
      seed,
      board: { cols: level.cols, rows: level.rows, cells },
      moves: Number.isFinite(raw.moves) ? Math.max(0, Math.floor(raw.moves as number)) : 0,
      clearedBalls: Number.isFinite(raw.clearedBalls) ? Math.max(0, Math.floor(raw.clearedBalls as number)) : count - cells.filter((v) => v >= 0).length,
      baseScore: Number.isFinite(raw.baseScore) ? Math.max(0, Math.floor(raw.baseScore as number)) : 0,
      history,
      elapsed: Number.isFinite(raw.elapsed) ? Math.max(0, Math.floor(raw.elapsed as number)) : 0,
      savedAt: Number.isFinite(raw.savedAt) ? (raw.savedAt as number) : Date.now(),
      ...(typeof raw.gameId === "number" ? { gameId: raw.gameId } : {}),
      ...(typeof raw.dailyDate === "string" ? { dailyDate: raw.dailyDate } : {}),
      ...(typeof raw.challengeId === "number" ? { challengeId: raw.challengeId } : {}),
      hintsUsed: Number.isFinite(raw.hintsUsed) ? Math.max(0, Math.floor(raw.hintsUsed as number)) : 0,
      shufflesUsed: Number.isFinite(raw.shufflesUsed) ? Math.max(0, Math.floor(raw.shufflesUsed as number)) : 0,
    };
  } catch { return null; }
}

function ballStyle(colorIndex: number): React.CSSProperties {
  const hex = COLOR_BALLS_PALETTE[colorIndex % COLOR_BALLS_PALETTE.length].hex;
  return {
    backgroundColor: hex,
    backgroundImage: "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.72), rgba(255,255,255,0) 46%), linear-gradient(145deg, rgba(255,255,255,0.12), rgba(0,0,0,0.38))",
    boxShadow: "inset 0 -2px 4px rgba(0,0,0,0.28), 0 1px 2px rgba(0,0,0,0.35)",
  };
}

export default function ColorBallsPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = COLOR_BALLS_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? COLOR_BALLS_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? COLOR_BALLS_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<ColorBallsReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<ColorBallsChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [hintCells, setHintCells] = React.useState<number[]>([]);
  const hintTimerRef = React.useRef<number | null>(null);
  const [selectedCells, setSelectedCells] = React.useState<number[]>([]);
  const [clearingCells, setClearingCells] = React.useState<number[]>([]);
  const [fallFrom, setFallFrom] = React.useState<Record<number, { dx: number; dy: number }> | null>(null);
  const [fallActive, setFallActive] = React.useState(false);
  const [cellStep, setCellStep] = React.useState(0);
  const gridRef = React.useRef<HTMLDivElement | null>(null);
  const moveBusyRef = React.useRef(false);
  const previewTimerRef = React.useRef<number | null>(null);
  const clearFadeTimerRef = React.useRef<number | null>(null);

  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const shuffleLockRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  const pausedRef = React.useRef(false);
  pausedRef.current = paused;

  usePageMeta({
    title: "Color Balls Game | Play Brain Games",
    description: "Pop matching color-ball groups to clear the grid — balls fall and columns slide together in four difficulty levels with daily challenges and duels.",
    path: "/color-balls",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      setGame(saved);
      setElapsed(saved.elapsed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, resumeNonce]);

  React.useEffect(() => {
    if (!game || !started || runFinished || paused) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.savedAt, started, runFinished, paused]);

  React.useEffect(() => {
    if (game && !runFinished) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => {
    shuffleLockRef.current = false;
  }, [game]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
    if (clearFadeTimerRef.current) window.clearTimeout(clearFadeTimerRef.current);
  }, []);

  const cancelPendingMove = React.useCallback(() => {
    if (previewTimerRef.current) { window.clearTimeout(previewTimerRef.current); previewTimerRef.current = null; }
    if (clearFadeTimerRef.current) { window.clearTimeout(clearFadeTimerRef.current); clearFadeTimerRef.current = null; }
    moveBusyRef.current = false;
    setSelectedCells([]);
    setClearingCells([]);
  }, []);

  const clearFallAnimation = React.useCallback(() => {
    setFallFrom(null);
    setFallActive(false);
  }, []);

  React.useEffect(() => {
    if (!fallFrom) { setFallActive(false); return; }
    let firstFrame = 0;
    let secondFrame = 0;
    firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => setFallActive(true));
    });
    const timer = window.setTimeout(() => {
      setFallFrom(null);
      setFallActive(false);
    }, FALL_ANIMATION_MS + 80);
    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
      window.clearTimeout(timer);
    };
  }, [fallFrom]);

  React.useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const measure = () => {
      const first = el.firstElementChild as HTMLElement | null;
      if (!first) return;
      const gap = parseFloat(getComputedStyle(el).columnGap || "") || 2;
      setCellStep(first.getBoundingClientRect().width + gap);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [game?.savedAt, game?.board?.cols, game?.board?.rows]);

  const completeGame = React.useCallback(async (completed: SavedGame, finalElapsed: number, finalScore: number, won: boolean) => {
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
          const created = await customFetch<{ id: number }>("/api/color-balls-games", {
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
      let result: ColorBallsReward;
      try {
        result = await customFetch<ColorBallsReward>(`/api/color-balls-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.moves,
            score: finalScore,
            won,
            progress: Math.min(1, Math.max(0, completed.clearedBalls / colorBallsTotal(completed.board))),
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
        queryClient.invalidateQueries({ queryKey: [`/api/color-balls-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["color-balls-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Color Balls] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  }, [profileId, queryClient, reward]);

  const finishRound = React.useCallback((finalGame: SavedGame, won: boolean) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    cancelPendingMove();
    clearFallAnimation();
    finishedRef.current = true;
    // A run that ends stuck (or via End run) at or below the per-difficulty
    // remaining threshold still counts as a win — full rewards, like a clear.
    const effectiveWon = won || colorBallsRemaining(finalGame.board) <= COLOR_BALLS_WIN_MAX_REMAINING[current.difficulty];
    const bonus = effectiveWon ? COLOR_BALLS_COMPLETION_BONUS[current.difficulty] : 0;
    const finalScore = finalGame.baseScore + bonus;
    setGame(finalGame);
    setRunFinished(true);
    setHintCells([]);
    if (effectiveWon) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.complete();
    } else {
      sounds.gameover();
    }
    recordColorBallsCompletion(profileId, current.difficulty, finalGame.clearedBalls, colorBallsTotal(finalGame.board), finalGame.moves, elapsedRef.current, finalScore, effectiveWon);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(finalGame, elapsedRef.current, finalScore, effectiveWon);
  }, [cancelPendingMove, clearFallAnimation, completeGame, profileId]);

  const endRunEarly = () => {
    if (!game || finishedRef.current) return;
    setEndConfirm(false);
    cancelPendingMove();
    clearFallAnimation();
    const current = activeGameRef.current;
    if (current) finishRound(current, false);
  };

  const commitMove = (sourceGame: SavedGame, index: number, group: number[]) => {
    moveBusyRef.current = false;
    const result = clearColorBallsGroup(sourceGame.board, index);
    if (!result) {
      setSelectedCells([]);
      setClearingCells([]);
      return;
    }
    const snapshot: Snapshot = {
      cells: sourceGame.board.cells.slice(),
      moves: sourceGame.moves,
      clearedBalls: sourceGame.clearedBalls,
      baseScore: sourceGame.baseScore,
      shufflesUsed: sourceGame.shufflesUsed ?? 0,
    };
    const gained = colorBallsGroupScore(result.cleared);
    const next: SavedGame = {
      ...sourceGame,
      board: result.board,
      moves: sourceGame.moves + 1,
      clearedBalls: sourceGame.clearedBalls + result.cleared,
      baseScore: sourceGame.baseScore + gained,
      history: [...sourceGame.history.slice(-199), snapshot],
    };
    const offsets = colorBallsFallOffsets(sourceGame.board, group, result.board);
    const hasMotion = Object.keys(offsets).length > 0;
    setSelectedCells([]);
    setClearingCells([]);
    setHintCells([]);
    if (hasMotion) {
      setFallActive(false);
      setFallFrom(offsets);
    } else {
      clearFallAnimation();
    }
    setStarted(true);
    setGame(next);
    const finishDelay = hasMotion ? FALL_ANIMATION_MS + 220 : MOVE_FADE_MS + 180;
    const remainingCount = colorBallsRemaining(result.board);
    const movesLeft = colorBallsHasMoves(result.board);
    if (remainingCount === 0) {
      sounds.note();
      if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
      winTimerRef.current = window.setTimeout(() => finishRound(next, true), finishDelay);
    } else if (!movesLeft && ((next.shufflesUsed ?? 0) >= SHUFFLE_LIMIT || remainingCount < 2)) {
      sounds.click();
      if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
      winTimerRef.current = window.setTimeout(() => finishRound(next, false), finishDelay);
    } else if (!movesLeft) {
      toast.info(`No moves left — ${SHUFFLE_LIMIT - (next.shufflesUsed ?? 0)} shuffle${SHUFFLE_LIMIT - (next.shufflesUsed ?? 0) === 1 ? "" : "s"} left. Use Shuffle or End run.`, { duration: 3200 });
    }
  };

  const tapCell = (index: number) => {
    const current = activeGameRef.current;
    if (!current || runFinished || pausedRef.current || moveBusyRef.current) return;
    const group = colorBallsGroupAt(current.board, index);
    if (group.length < 2) {
      sounds.click();
      return;
    }
    sounds.click();
    setStarted(true);
    setHintCells([]);
    setSelectedCells(group);
    moveBusyRef.current = true;
    if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
    previewTimerRef.current = window.setTimeout(() => {
      previewTimerRef.current = null;
      setClearingCells(group);
      if (clearFadeTimerRef.current) window.clearTimeout(clearFadeTimerRef.current);
      clearFadeTimerRef.current = window.setTimeout(() => {
        clearFadeTimerRef.current = null;
        commitMove(current, index, group);
      }, MOVE_FADE_MS);
    }, MOVE_PREVIEW_MS);
  };

  const undoMove = () => {
    const current = game;
    if (!current || runFinished || paused || current.history.length === 0) return;
    cancelPendingMove();
    clearFallAnimation();
    sounds.click();
    const last = current.history[current.history.length - 1];
    setGame({
      ...current,
      board: { cols: current.board.cols, rows: current.board.rows, cells: last.cells },
      moves: last.moves,
      clearedBalls: last.clearedBalls,
      baseScore: last.baseScore,
      shufflesUsed: last.shufflesUsed,
      history: current.history.slice(0, -1),
    });
    setHintCells([]);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    cancelPendingMove();
    clearFallAnimation();
    sounds.click();
    const fresh = createColorBallsBoard(current.difficulty, current.seed);
    setGame({ ...current, board: fresh, moves: 0, clearedBalls: 0, baseScore: 0, history: [] });
    setHintCells([]);
  };

  const shuffleBalls = () => {
    const current = game;
    if (!current || runFinished || paused || moveBusyRef.current || shuffleLockRef.current) return;
    if ((current.shufflesUsed ?? 0) >= SHUFFLE_LIMIT) {
      toast.info(`No shuffles left — ${SHUFFLE_LIMIT} per game.`);
      return;
    }
    cancelPendingMove();
    clearFallAnimation();
    sounds.click();
    const shuffled = shuffleColorBallsBoard(current.board);
    if (shuffled === current.board) return;
    shuffleLockRef.current = true;
    const snapshot: Snapshot = {
      cells: current.board.cells.slice(),
      moves: current.moves,
      clearedBalls: current.clearedBalls,
      baseScore: current.baseScore,
      shufflesUsed: current.shufflesUsed ?? 0,
    };
    setGame({ ...current, board: shuffled, shufflesUsed: (current.shufflesUsed ?? 0) + 1, history: [...current.history.slice(-199), snapshot] });
    setHintCells([]);
    toast.success("Board shuffled — find new matches!", { duration: 2200 });
  };

  const togglePause = () => {
    if (!paused) {
      cancelPendingMove();
      clearFallAnimation();
    }
    setPaused((p) => !p);
  };

  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = activeGameRef.current;
    if (!current || runFinished || paused) return;
    const group = colorBallsFindHint(current.board);
    if (!group.length) return;
    sounds.click();
    setHintCells(group);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintCells([]), 3500);
    setGame((g) => (g ? { ...g, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
  }, [runFinished, paused, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);
  React.useEffect(() => () => { if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current); }, []);

  // Safety net for resumed saves: a deadlocked board with no shuffles left
  // (or too few balls to shuffle) ends the run even without a fresh move.
  React.useEffect(() => {
    const current = game;
    if (!current || runFinished || paused || fallFrom) return;
    const remainingCount = colorBallsRemaining(current.board);
    if (remainingCount === 0 || colorBallsHasMoves(current.board)) return;
    if ((current.shufflesUsed ?? 0) < SHUFFLE_LIMIT && remainingCount >= 2) return;
    const timer = window.setTimeout(() => {
      const latest = activeGameRef.current;
      if (latest && !finishedRef.current) finishRound(latest, false);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [game, runFinished, paused, fallFrom, finishRound]);

  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      if (key === "z" || key === "u") undoMove();
      else if (key === "r") resetBoard();
      else if (key === "s") shuffleBalls();
      else if (key === "p") togglePause();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, runFinished, paused]);

  const startGame = (level: ColorBallsDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    cancelPendingMove();
    clearFallAnimation();
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const board = createColorBallsBoard(level, boardSeed);
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed, board,
      moves: 0, clearedBalls: 0, baseScore: 0, history: [], shufflesUsed: 0,
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false);
    setElapsed(0); setChallengeResult(null); setHintCells([]); finishedRef.current = false;
    setLocation(dailyDate
      ? `/color-balls?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/color-balls?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/color-balls?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/color-balls-games", {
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
    const requestedDifficulty = query.get("difficulty") as ColorBallsDifficulty | null;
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

  React.useEffect(() => {
    if (!game?.challengeId || !runFinished) { setChallengeResult(null); return; }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const detail = await customFetch<ColorBallsChallengeResult>(`/api/color-balls-challenges/${game.challengeId}`);
        if (cancelled) return;
        setChallengeResult(detail);
        if (detail.status !== "completed") timer = setTimeout(refresh, 5000);
      } catch { if (!cancelled) timer = setTimeout(refresh, 5000); }
    };
    void refresh();
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runFinished, game?.challengeId]);

  const fmt = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  const shareResult = async () => {
    if (!game) return;
    const url = appShareUrlForPath("/color-balls");
    const cfg = COLOR_BALLS_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const remaining = colorBallsRemaining(game.board);
    const perfectClear = remaining === 0;
    const won = remaining <= COLOR_BALLS_WIN_MAX_REMAINING[game.difficulty];
    const finalScore = game.baseScore + (won ? COLOR_BALLS_COMPLETION_BONUS[game.difficulty] : 0);
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🔴 ${cfg.label} Color Balls: ${won ? (perfectClear ? "board cleared!" : "won!") : `${game.clearedBalls}/${colorBallsTotal(game.board)} balls popped`} in ${fmt(elapsed)} with ${game.moves} moves · Score ${finalScore.toLocaleString()}`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Color Balls result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#e11d48",
        filename: "color-balls-result.png",
      });
      if (result === "downloaded") toast.success("Result link copied — paste it into your message!", { duration: 3000 });
    } catch {
      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        toast.success("Sharing didn't complete. Text copied — paste it into your message.", { duration: 3500 });
      } catch { /* silent */ }
    }
  };

  const finished = Boolean(game && runFinished);

  if (finished && game) {
    const cfg = COLOR_BALLS_LEVELS[game.difficulty];
    const remaining = colorBallsRemaining(game.board);
    const perfectClear = remaining === 0;
    const won = remaining <= COLOR_BALLS_WIN_MAX_REMAINING[game.difficulty];
    const bonus = won ? COLOR_BALLS_COMPLETION_BONUS[game.difficulty] : 0;
    const total = colorBallsTotal(game.board);
    const parMoves = COLOR_BALLS_PAR_MOVES[game.difficulty];
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🔴"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Color Balls" : "Color Balls"} {won ? "complete" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? (perfectClear ? "Board cleared!" : "Victory!") : "No more moves"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {fmt(elapsed)} · {game.moves.toLocaleString()} moves · {game.clearedBalls}/{total} balls cleared</p>
          {bonus > 0 && <p className="text-sm font-semibold text-primary-foreground/90">✨ {perfectClear ? "Full-clear" : "Clear"} bonus +{bonus.toLocaleString()}</p>}
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily board</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=color-balls")}><Trophy className="h-4 w-4"/> Return to Color Balls challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = COLOR_BALLS_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-rose-500 bg-rose-50 dark:bg-rose-950/30" : "border-border hover:border-rose-300 hover:bg-rose-50/60 dark:hover:bg-rose-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.cols}×{level.rows} · {level.colors} colors</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/color-balls-daily-challenge" hrefFor={(c) => `/color-balls?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/color-balls-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/color-balls")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=color-balls")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Move, label: "Moves", value: `${game.moves.toLocaleString()}` },
          { icon: Zap, label: "Par moves", value: `${parMoves}` },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-rose-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-rose-200 bg-card p-4 text-center dark:border-rose-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished with {game.moves} moves. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? COLOR_BALLS_LEVELS[game.difficulty] : null;
  const board = game?.board ?? null;
  const totalBalls = board ? colorBallsTotal(board) : 0;
  const remaining = board ? colorBallsRemaining(board) : 0;
  const cleared = game?.clearedBalls ?? 0;
  const progressPct = board ? Math.round(colorBallsProgress(board) * 100) : 0;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Color Balls"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Pop matching color balls"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => {
        if (game) {
          cancelPendingMove();
          clearFallAnimation();
          setGame(null);
        } else {
          setLocation("/");
        }
      }}
      gameId={"color-balls"}
      className="border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-amber-50 shadow-rose-500/10 dark:border-rose-800/60 dark:from-rose-950/60 dark:via-card dark:to-amber-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/color-balls?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-rose-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-rose-50 dark:border-rose-800/50 dark:hover:bg-rose-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-rose-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-rose-700 dark:text-rose-300">Resume Color Balls</span><span className="block text-xs text-muted-foreground">{COLOR_BALLS_LEVELS[saved.difficulty].label} · {saved.moves} moves · {saved.clearedBalls} cleared</span></span><span className="text-lg text-rose-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-rose-200/80 bg-gradient-to-br from-white via-rose-50 to-amber-50 p-3 shadow-xl shadow-rose-500/10 dark:border-rose-800/50 dark:from-card dark:via-rose-950/35 dark:to-amber-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-rose-300/25 blur-2xl dark:bg-rose-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-rose-200/70 bg-white/65 px-3 py-3 dark:border-rose-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="color-balls" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to pop?</h2><p className="text-xs leading-relaxed text-muted-foreground">Tap groups of 2+ matching balls — they fall and slide together until no moves remain.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-rose-200/70 bg-white/70 p-1 sm:grid dark:border-rose-800/50 dark:bg-slate-950/30">
                {COLOR_BALLS_PALETTE.slice(0, 6).map((c, i) => <span key={i} className="grid h-3.5 w-3.5 place-items-center"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.hex }} /></span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-rose-700 dark:text-rose-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = COLOR_BALLS_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-rose-200/80 bg-gradient-to-br from-rose-50 to-amber-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md active:scale-[0.98] dark:border-rose-800/60 dark:from-rose-950/45 dark:to-amber-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-rose-500/10 text-rose-600 group-hover:bg-rose-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.cols}×{level.rows} · {level.colors} colors</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=color-balls")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-rose-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-rose-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/color-balls")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-rose-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-rose-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/color-balls-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-rose-100 dark:border-rose-800/40 dark:bg-rose-950/40 dark:hover:bg-rose-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Color Balls</span><span className="block text-xs text-muted-foreground">One shared board each day</span></span>
            <span className="text-rose-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"color-balls"}
            gameMode={gameMode}
            profileId={profileId}
          />
          <div className="home-info-links flex items-center justify-center gap-4 lg:gap-3 rounded-xl border border-border bg-card px-3 py-2 sm:gap-6 sm:px-4 sm:py-2.5">
            <button onClick={() => setInfoModal("rules")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><BookOpen className="h-3.5 w-3.5" /> Rules</button>
            <span className="text-border">·</span>
            <button onClick={() => setInfoModal("controls")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Keyboard className="h-3.5 w-3.5" /> Controls</button>
            <span className="text-border">·</span>
            <button onClick={() => setInfoModal("backstory")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Scroll className="h-3.5 w-3.5" /> Backstory</button>
          </div>

          </div>
          </div>
          <MobileContentDisclosure
            id="color-balls-guidance"
            title="More Color Balls guidance"
            className="rounded-2xl border border-rose-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Color Balls</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Tap any connected group of two or more same-color balls to pop it.
                  Balls above drop down, empty columns slide left, and every ball
                  stays packed together. When no adjacent matching pair is left,
                  the board locks in — clear everything for the big finish bonus.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Grow big groups first</h3>
                  <p className="mt-1">In the on-board classic score, a group of n balls earns n × (n − 1). Merging colors into a large cluster before popping it multiplies that local score compared with clearing small pairs.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Watch for singles</h3>
                  <p className="mt-1">A lone ball needs a same-color neighbor to ever be cleared. Leave bridges so stray balls can reconnect when rows drop and columns slide.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Finish the board</h3>
                  <p className="mt-1">Clearing every ball earns a large classic-score completion bonus (+1,000 to +3,000 by level). Plan the last few colors so the final group wipes the grid.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and friend duels deal everyone the identical board — pure pattern planning decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Color legend */}
          <div className="mb-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {COLOR_BALLS_PALETTE.slice(0, cfg?.colors ?? 4).map((color) => (
              <span key={color.name} className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold" style={{ backgroundColor: `${color.hex}1f`, color: color.hex }}>
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: color.hex }} />
                <span className="hidden sm:inline">{color.name}</span>
              </span>
            ))}
          </div>

          {/* Board */}
          <div className="relative mx-auto w-full max-w-[560px] lg:max-w-[min(700px,calc(100dvh_-_18rem))]">
            <div className="rounded-2xl bg-gradient-to-br from-slate-700 via-slate-900 to-slate-950 p-3 shadow-lg shadow-slate-900/30 sm:p-4">
              {game && board ? (() => {
                const { cols, rows } = board;
                return (
                  <div
                    className="relative mx-auto w-full touch-manipulation select-none"
                    style={{ maxWidth: rows > cols ? `${Math.round((cols / rows) * 560)}px` : undefined }}
                    role="application"
                    aria-label="Color Balls board"
                  >
                    <div ref={gridRef} className="grid gap-[2px] rounded-xl bg-white/[0.04] p-[2px]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                      {Array.from({ length: cols * rows }, (_, i) => {
                        const color = board.cells[i];
                        const isEmpty = color < 0;
                        const isHint = hintCells.includes(i);
                        const isSelected = selectedCells.includes(i);
                        const isClearing = clearingCells.includes(i);
                        const fall = fallFrom?.[i];
                        const fallStyle: React.CSSProperties | undefined = fall && cellStep > 0 ? {
                          ...ballStyle(color),
                          transform: fallActive ? "translate3d(0, 0, 0)" : `translate3d(${fall.dx * cellStep}px, ${fall.dy * cellStep}px, 0)`,
                          transition: fallActive ? `transform ${FALL_ANIMATION_MS}ms cubic-bezier(0.22, 0.72, 0.28, 1)` : "none",
                          zIndex: 5,
                        } : undefined;
                        const highlightStyle: React.CSSProperties | undefined = isSelected ? {
                          outline: "3px solid rgba(255,255,255,0.95)",
                          outlineOffset: "2px",
                        } : undefined;
                        return (
                          <button
                            key={i}
                            type="button"
                            disabled={isEmpty || paused || runFinished}
                            onClick={() => tapCell(i)}
                            aria-label={isEmpty ? "Empty slot" : `${COLOR_BALLS_PALETTE[color % COLOR_BALLS_PALETTE.length].name} ball`}
                            className={`relative grid aspect-square place-items-center rounded-md ${isEmpty ? "bg-white/[0.025]" : isSelected ? "bg-white/[0.14]" : "bg-white/[0.05] active:scale-95"} ${paused ? "" : "transition-transform"}`}
                          >
                            {!isEmpty && (
                              <span
                                className={`block h-[84%] w-[84%] rounded-full transition-all duration-150 ease-out ${isHint ? "ring-2 ring-amber-300 ring-offset-1 ring-offset-slate-900 animate-pulse" : ""} ${isSelected && !isClearing ? "z-10 scale-110 brightness-125" : ""} ${isClearing ? "z-10 scale-0 opacity-0" : ""}`}
                                style={fallStyle ?? (highlightStyle ? { ...ballStyle(color), ...highlightStyle } : ballStyle(color))}
                              />
                            )}
                            {isHint && <span className="pointer-events-none absolute inset-1 animate-ping rounded-md bg-amber-300/25" />}
                          </button>
                        );
                      })}
                    </div>
                    {paused && (
                      <div className="absolute inset-0 grid place-items-center rounded-xl bg-slate-950/70 text-white backdrop-blur-sm">
                        <div className="text-center"><Pause className="mx-auto h-8 w-8" /><p className="mt-2 text-sm font-semibold">Paused</p></div>
                      </div>
                    )}
                  </div>
                );
              })() : null}
            </div>
          </div>

          <div className="mx-auto mt-3 h-1.5 w-full max-w-[560px] overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-500 to-emerald-500 transition-all" style={{ width: `${progressPct}%` }} />
          </div>

          <GameStatsBar
            accent="rose"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: game.moves, suffix: "moves" },
              { key: "cleared", icon: Check, value: `${totalBalls - remaining}/${totalBalls}`, suffix: "balls" },

            ]}
          >
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={game.history.length === 0} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={shuffleBalls} disabled={paused || remaining < 2 || (game.shufflesUsed ?? 0) >= SHUFFLE_LIMIT} aria-label={`Shuffle remaining balls, ${SHUFFLE_LIMIT - (game.shufflesUsed ?? 0)} left`} title={`Shuffle remaining balls (${SHUFFLE_LIMIT - (game.shufflesUsed ?? 0)} left)`}><Shuffle className="h-4 w-4" /><span className="hidden sm:inline">Shuffle{(game.shufflesUsed ?? 0) > 0 ? ` ${SHUFFLE_LIMIT - (game.shufflesUsed ?? 0)}` : ""}</span></Button>
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={togglePause} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={resetBoard} aria-label="Reset board" title="Reset board"><RotateCcw className="h-4 w-4" /></Button>

            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as ColorBallsDifficulty)} className="h-8 shrink-0 rounded-lg border border-rose-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-rose-400 dark:border-rose-800">
                {availableDifficulties.map((id) => { const l = COLOR_BALLS_LEVELS[id]; return <option key={id} value={id}>{l.label}</option>; })}
              </select>
            ) : null}

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {paused
              ? "Game paused — resume when ready"
              : selectedCells.length >= 2
                ? `Selected ${selectedCells.length} balls — popping for +${colorBallsGroupScore(selectedCells.length)} points`
                : `Tap a group of 2+ same-color balls to pop it · ${remaining} balls left · Z undo · S shuffle · R reset`}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.moves ?? 0} moves, {cleared} of {totalBalls} balls cleared) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="end-run-actions flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-rose-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Pop matching balls to clear the grid — every ball stays packed together as you go.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy, Medium, Hard, or Expert. Higher levels add a bigger grid and more ball colors.",
              "Tap any connected group of two or more same-color balls (up, down, left, right) to clear it.",
              "After a pop, balls above fall down and empty columns slide left — leaving gaps only in the bottom-left packing.",
              "The on-board classic score gives n × (n − 1) for a group of n balls, plus a completion bonus for clearing the board.",
              "When no adjacent same-color pair remains, shuffle the remaining balls (2 per game) or end the run. If you're out of shuffles, the run ends automatically.",
              "Undo (Z), shuffle (S), and reset (R) are always available while the board is live.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-500/10 text-xs font-bold text-rose-700 dark:text-rose-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">The group and completion values above are the on-board classic score. Leaderboard and challenge points use the unified level model: a level/effort/par-time base multiplied by a 0.60×–1.20× performance curve, with incomplete rounds earning 25% × progress. XP and 💎 gems are tracked separately.</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-rose-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Tap a ball", "Clears its connected same-color group (2+ balls)"],
                ["Undo button", "Reverses the last pop"],
                ["Hint button", "Highlights the largest available group"],
                ["Shuffle button", "Re-deals remaining balls (2 per game)"],
                ["Reset button", "Restarts the same seeded board"],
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
                ["Z or U", "Undo the last pop"],
                ["S", "Shuffle the remaining balls (2 per game)"],
                ["R", "Reset the board"],
                ["P", "Pause or resume"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-rose-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Color Balls is a colorful take on the classic SameGame puzzle,
            where a grid of balls waits to be popped group by group. It looks
            simple, but every tap reshapes the board as balls fall and columns
            slide together.
          </p>
          <p>
            Big groups score far better than small ones, yet chasing the
            biggest cluster can strand lone balls of other colors. The best
            players read the whole grid: they keep bridges open between same
            colors, tidy the columns so stray balls can reconnect, and save a
            final multi-color sweep for the full-clear bonus.
          </p>
          <p>
            Daily challenges and friend duels deal everyone the same seeded
            board, so the leaderboard rewards pattern recognition, smart group
            choices, and quick finishes.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
