import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Pause, Play, RectangleHorizontal, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useSound } from "@/hooks/use-sound";
import { usePageMeta } from "@/components/page-meta";
import { Confetti } from "@/components/confetti";
import { GameResultEarned } from "@/components/game-result-earned";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MobileContentDisclosure } from "@/components/mobile-content-disclosure";
import { GameActionBar, GameStatsBar } from "@/components/game-stats-bar";
import { customFetch, useGetProfile } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { appShareUrlForPath } from "@/lib/app-links";
import { shareOrDownloadShareCard } from "@/lib/share-card";
import { getLevelFromXp } from "@/lib/levels";
import { toast } from "sonner";
import { ACHIEVEMENT_COMPLETION_EVENT } from "@/lib/achievement-events";
import {
  createShikakuBoard, shikakuPuzzleFromSeed, shikakuRectCellList,
  normalizeShikakuRect, canPlaceShikakuRect, placeShikakuRect,
  isShikakuComplete, shikakuProgress, shikakuScore, shikakuParMoves,
  SHIKAKU_LEVELS, SHIKAKU_DIFFICULTIES, SHIKAKU_PALETTE,
  type ShikakuDifficulty, type ShikakuPlayState, type ShikakuPuzzle,
  type ShikakuPlacedRect, type ShikakuRect,
} from "@/lib/shikaku";
import { recordShikakuCompletion } from "@/lib/shikaku-stats";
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

const SAVE_KEY = "brain-games-shikaku-session";

type ShikakuReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type ShikakuChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type BoardSnapshot = { cellOwner: number[]; placedRects: ShikakuPlacedRect[] };
type BoardState = BoardSnapshot & {
  /** Snapshots taken before each committed placement (for undo). */
  history: BoardSnapshot[];
};

type SavedGame = {
  difficulty: ShikakuDifficulty;
  seed: number;
  puzzle: ShikakuPuzzle;
  board: BoardState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
  hintsUsed?: number;
};

function boardToPlayState(board: BoardState, puzzle: ShikakuPuzzle): ShikakuPlayState {
  return { size: puzzle.size, clues: puzzle.clues, cellOwner: board.cellOwner, placedRects: board.placedRects };
}

function cellOwnerFromRects(placedRects: ShikakuPlacedRect[], size: number): number[] {
  const cellOwner = new Array<number>(size * size).fill(-1);
  placedRects.forEach((rect, i) => {
    for (const cell of shikakuRectCellList(rect, size)) cellOwner[cell] = i;
  });
  return cellOwner;
}

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Omit<SavedGame, "puzzle" | "board"> & { puzzle?: unknown; board?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !SHIKAKU_LEVELS[raw.difficulty as ShikakuDifficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const puzzle = raw.puzzle as ShikakuPuzzle | undefined;
    if (!puzzle || !Array.isArray(puzzle.clues) || !Array.isArray(puzzle.rects) || !Array.isArray(puzzle.cellRect)) return null;
    const boardRaw = raw.board as { cellOwner?: unknown; placedRects?: unknown; history?: unknown } | undefined;
    if (!boardRaw || !Array.isArray(boardRaw.placedRects)) return null;
    const size = puzzle.size;
    const placedRects = (boardRaw.placedRects as unknown[])
      .map((r) => r as Partial<ShikakuPlacedRect>)
      .filter((r) => Number.isInteger(r.r1) && Number.isInteger(r.c1) && Number.isInteger(r.r2) && Number.isInteger(r.c2) && Number.isInteger(r.clue))
      .map((r) => ({ r1: r.r1!, c1: r.c1!, r2: r.r2!, c2: r.c2!, clue: r.clue! }));
    const cellOwner = cellOwnerFromRects(placedRects, size);
    const history = Array.isArray(boardRaw.history)
      ? boardRaw.history.filter((h): h is BoardSnapshot => !!h && Array.isArray((h as BoardSnapshot).placedRects))
          .map((h) => ({ placedRects: h.placedRects.slice(0, 200), cellOwner: Array.isArray(h.cellOwner) ? h.cellOwner.slice(0, size * size) : cellOwnerFromRects(h.placedRects, size) }))
          .slice(-200)
      : [];
    return {
      difficulty: raw.difficulty as ShikakuDifficulty,
      seed: raw.seed,
      puzzle,
      board: { cellOwner, placedRects, history },
      elapsed: Number.isFinite(raw.elapsed) ? raw.elapsed : 0,
      savedAt: Number.isFinite(raw.savedAt) ? raw.savedAt : Date.now(),
      ...(typeof raw.gameId === "number" ? { gameId: raw.gameId } : {}),
      ...(typeof raw.dailyDate === "string" ? { dailyDate: raw.dailyDate } : {}),
      ...(typeof raw.challengeId === "number" ? { challengeId: raw.challengeId } : {}),
      hintsUsed: Number.isFinite(raw.hintsUsed) ? Math.max(0, Math.floor(raw.hintsUsed as number)) : 0,
    };
  } catch { return null; }
}

export default function ShikakuPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = SHIKAKU_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? SHIKAKU_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? SHIKAKU_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<ShikakuReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<ShikakuChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [hintCells, setHintCells] = React.useState<number[]>([]);
  const hintTimerRef = React.useRef<number | null>(null);
  const [invalidFlash, setInvalidFlash] = React.useState(0);
  const [drag, setDrag] = React.useState<{ anchor: { row: number; col: number }; current: { row: number; col: number } } | null>(null);

  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const boardRef = React.useRef<HTMLDivElement | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  const pausedRef = React.useRef(false);
  pausedRef.current = paused;
  const dragRef = React.useRef<{ anchor: { row: number; col: number }; current: { row: number; col: number } } | null>(null);
  const boardStateRef = React.useRef<BoardState | null>(null);

  usePageMeta({
    title: "Shikaku Game | Play Brain Games",
    description: "Partition the grid into rectangles — each numbered clue sets the exact area of its rectangle. Four difficulty levels, daily challenges, and duels.",
    path: "/shikaku",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      setGame(saved); setElapsed(saved.elapsed); boardStateRef.current = saved.board;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, resumeNonce]);

  React.useEffect(() => {
    boardStateRef.current = game?.board ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.board]);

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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => { if (winTimerRef.current) window.clearTimeout(winTimerRef.current); }, []);

  const finishRound = React.useCallback((finalBoard: BoardState, won: boolean) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const playState = boardToPlayState(finalBoard, current.puzzle);
    const score = shikakuScore(current.difficulty, elapsedRef.current, finalBoard.placedRects.length, current.puzzle);
    const updated: SavedGame = { ...current, board: finalBoard };
    setGame(updated);
    setRunFinished(true);
    setDrag(null); dragRef.current = null;
    if (won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.complete();
    } else {
      sounds.gameover();
    }
    const level = SHIKAKU_LEVELS[current.difficulty];
    recordShikakuCompletion(profileId, current.difficulty, current.puzzle.clues.length || level.maxRects, finalBoard.placedRects.length, elapsedRef.current, score, won);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated, elapsedRef.current, score, won);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const checkWin = React.useCallback((board: BoardState) => {
    const current = activeGameRef.current;
    if (!current) return false;
    return isShikakuComplete(boardToPlayState(board, current.puzzle));
  }, []);

  const cellFromPoint = (clientX: number, clientY: number): { row: number; col: number } | null => {
    const board = boardRef.current;
    const puzzle = activeGameRef.current?.puzzle;
    if (!board || !puzzle) return null;
    const rect = board.getBoundingClientRect();
    const cellSize = rect.width / puzzle.size;
    const col = Math.floor((clientX - rect.left) / cellSize);
    const row = Math.floor((clientY - rect.top) / cellSize);
    if (row < 0 || col < 0 || row >= puzzle.size || col >= puzzle.size) return null;
    return { row, col };
  };

  const onPointerDown = (event: React.PointerEvent) => {
    const current = activeGameRef.current;
    const board = boardStateRef.current;
    if (!current || !board || runFinished || paused) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const cell = cellFromPoint(event.clientX, event.clientY);
    if (cell === null) return;
    // Can't start a rectangle on an already-covered cell.
    if (board.cellOwner[cell.row * current.puzzle.size + cell.col] !== -1) return;
    const anchor = { row: cell.row, col: cell.col };
    dragRef.current = { anchor, current: anchor };
    setDrag(dragRef.current);
    sounds.click();
    setStarted(true);
  };

  const updateDrag = (clientX: number, clientY: number) => {
    const active = dragRef.current;
    if (!active || finishedRef.current || pausedRef.current) return;
    const cell = cellFromPoint(clientX, clientY);
    if (!cell) return;
    if (cell.row === active.current.row && cell.col === active.current.col) return;
    active.current = cell;
    setDrag({ anchor: active.anchor, current: cell });
  };

  const commitDrag = () => {
    const active = dragRef.current;
    const board = boardStateRef.current;
    const current = activeGameRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!active || !board || !current || finishedRef.current || pausedRef.current) return;
    const puzzle = current.puzzle;
    const rect = normalizeShikakuRect(active.anchor, active.current, puzzle.size);
    if (!rect) return;
    const playState = boardToPlayState(board, puzzle);
    const check = canPlaceShikakuRect(playState, rect);
    if (!check.ok) {
      sounds.click();
      setInvalidFlash((n) => n + 1);
      return;
    }
    const next = placeShikakuRect(playState, rect);
    const snapshot: BoardSnapshot = { cellOwner: board.cellOwner.slice(), placedRects: board.placedRects.slice() };
    const nextBoard: BoardState = {
      cellOwner: next.cellOwner,
      placedRects: next.placedRects,
      history: [...board.history.slice(-199), snapshot],
    };
    sounds.note();
    boardStateRef.current = nextBoard;
    setGame((g) => g ? { ...g, board: nextBoard } : g);
    setStarted(true);
    if (checkWin(nextBoard)) {
      sounds.note();
      winTimerRef.current = window.setTimeout(() => finishRound(nextBoard, true), 500);
    }
  };

  // Window-level drag tracking (same pattern as color-loops for WebView quirks).
  const dragApiRef = React.useRef<{ advance: (x: number, y: number) => void; end: () => void } | null>(null);
  dragApiRef.current = { advance: updateDrag, end: commitDrag };
  React.useEffect(() => {
    const onPointerMove = (event: PointerEvent) => dragApiRef.current?.advance(event.clientX, event.clientY);
    const onPointerUp = (event: PointerEvent) => { dragApiRef.current?.advance(event.clientX, event.clientY); dragApiRef.current?.end(); };
    const onPointerCancel = () => { dragRef.current = null; setDrag(null); };
    const onTouchMove = (event: TouchEvent) => {
      if (!dragRef.current) return;
      event.preventDefault();
      const touch = event.touches[0];
      if (touch) dragApiRef.current?.advance(touch.clientX, touch.clientY);
    };
    const onTouchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (touch) dragApiRef.current?.advance(touch.clientX, touch.clientY);
      dragApiRef.current?.end();
    };
    const onTouchCancel = () => { dragRef.current = null; setDrag(null); };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchCancel);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchCancel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const undoMove = () => {
    const board = boardStateRef.current;
    if (!board || !game || runFinished || paused || board.history.length === 0) return;
    sounds.click();
    const last = board.history[board.history.length - 1];
    const next: BoardState = {
      cellOwner: last.cellOwner,
      placedRects: last.placedRects,
      history: board.history.slice(0, -1),
    };
    boardStateRef.current = next;
    setGame((g) => g ? { ...g, board: next } : g);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    sounds.click();
    const fresh = createShikakuBoard(current.puzzle);
    const next: BoardState = { cellOwner: fresh.cellOwner, placedRects: [], history: [] };
    boardStateRef.current = next;
    dragRef.current = null;
    setDrag(null);
    setGame((g) => g ? { ...g, board: next } : g);
  };

  // Hint: pulse the empty cells of the first incomplete solution rectangle.
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = activeGameRef.current;
    const board = boardStateRef.current;
    if (!current || !board || runFinished || paused) return;
    const puzzle = current.puzzle;
    const cells: number[] = [];
    for (let ri = 0; ri < puzzle.rects.length && cells.length < 14; ri++) {
      const rect = puzzle.rects[ri];
      const rectCells = shikakuRectCellList(rect, puzzle.size);
      const empty = rectCells.filter((cell) => board.cellOwner[cell] === -1);
      if (empty.length === 0) continue;
      cells.push(...empty.slice(0, 14 - cells.length));
      break;
    }
    if (!cells.length) return;
    sounds.click();
    setHintCells(cells);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintCells([]), 3500);
    setGame((g) => (g ? { ...g, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
  }, [runFinished, paused, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);
  React.useEffect(() => () => { if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current); }, []);

  // Keyboard controls: Z/U undo, R reset, Esc cancel drag.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      if (key === "z" || key === "u") {
        undoMove();
      } else if (key === "r") {
        resetBoard();
      } else if (key === "escape") {
        dragRef.current = null;
        setDrag(null);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, runFinished, paused]);

  const endRunEarly = () => {
    if (!game || finishedRef.current) return;
    setEndConfirm(false);
    const current = boardStateRef.current;
    if (current) finishRound(current, false);
  };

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
          const created = await customFetch<{ id: number }>("/api/shikaku-games", {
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
      let result: ShikakuReward;
      try {
        result = await customFetch<ShikakuReward>(`/api/shikaku-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.board.placedRects.length,
            score: finalScore,
            won,
            progress: shikakuProgress(boardToPlayState(completed.board, completed.puzzle)),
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
        queryClient.invalidateQueries({ queryKey: [`/api/shikaku-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["shikaku-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Shikaku] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.board.placedRects.length, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: ShikakuDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const puzzle = shikakuPuzzleFromSeed(level, boardSeed);
    const fresh = createShikakuBoard(puzzle);
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed, puzzle,
      board: { cellOwner: fresh.cellOwner, placedRects: [], history: [] },
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    boardStateRef.current = nextGame.board;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false);
    setDrag(null); dragRef.current = null;
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/shikaku?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/shikaku?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/shikaku?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/shikaku-games", {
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
    const requestedDifficulty = query.get("difficulty") as ShikakuDifficulty | null;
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
        const detail = await customFetch<ShikakuChallengeResult>(`/api/shikaku-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/shikaku");
    const cfg = SHIKAKU_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🟦 ${cfg.label} Shikaku: ${isShikakuComplete(boardToPlayState(game.board, game.puzzle)) ? "grid partitioned!" : "gave up"} in ${fmt(elapsed)} with ${game.board.placedRects.length} rectangles!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Shikaku result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#0284c7",
        filename: "shikaku-result.png",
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
    const cfg = SHIKAKU_LEVELS[game.difficulty];
    const won = isShikakuComplete(boardToPlayState(game.board, game.puzzle));
    const coveredCount = game.board.cellOwner.filter((v) => v >= 0).length;
    const parMoves = shikakuParMoves(game.puzzle);
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🟦"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Shikaku" : "Shikaku"} {won ? "complete" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Grid fully partitioned!" : "Run ended"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {fmt(elapsed)} · {game.board.placedRects.length.toLocaleString()} rectangles · {coveredCount}/{game.puzzle.size * game.puzzle.size} cells covered</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=shikaku")}><Trophy className="h-4 w-4"/> Return to Shikaku challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = SHIKAKU_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-sky-500 bg-sky-50 dark:bg-sky-950/30" : "border-border hover:border-sky-300 hover:bg-sky-50/60 dark:hover:bg-sky-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.size}×{level.size} · {level.minRects}–{level.maxRects} rectangles</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/shikaku-daily-challenge" hrefFor={(c) => `/shikaku?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/shikaku-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/shikaku")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=shikaku")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: RectangleHorizontal, label: "Rectangles", value: `${game.board.placedRects.length.toLocaleString()}` },
          { icon: Zap, label: "Par", value: `${parMoves}` },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-sky-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-sky-200 bg-card p-4 text-center dark:border-sky-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished with {game.board.placedRects.length} rectangles. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? SHIKAKU_LEVELS[game.difficulty] : null;
  const board = game?.board ?? null;
  const coveredCount = board ? board.cellOwner.filter((v) => v >= 0).length : 0;
  const totalCells = game ? game.puzzle.size * game.puzzle.size : 0;

  // Live drag preview.
  let previewRect: ShikakuRect | null = null;
  let previewValid = false;
  let previewClue = -1;
  if (game && board && drag) {
    const candidate = normalizeShikakuRect(drag.anchor, drag.current, game.puzzle.size);
    if (candidate) {
      const check = canPlaceShikakuRect(boardToPlayState(board, game.puzzle), candidate);
      previewRect = candidate;
      previewValid = check.ok;
      previewClue = check.clue;
    }
  }

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Shikaku"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Partition the grid with rectangles"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"shikaku"}
      className="border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-cyan-50 shadow-sky-500/10 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-cyan-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/shikaku?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-sky-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-sky-50 dark:border-sky-800/50 dark:hover:bg-sky-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-sky-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-sky-700 dark:text-sky-300">Resume Shikaku</span><span className="block text-xs text-muted-foreground">{SHIKAKU_LEVELS[saved.difficulty].label} · {saved.board.placedRects.length} rectangles</span></span><span className="text-lg text-sky-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-sky-200/80 bg-gradient-to-br from-white via-sky-50 to-cyan-50 p-3 shadow-xl shadow-sky-500/10 dark:border-sky-800/50 dark:from-card dark:via-sky-950/35 dark:to-cyan-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-sky-300/25 blur-2xl dark:bg-sky-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-sky-200/70 bg-white/65 px-3 py-3 dark:border-sky-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="shikaku" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to partition?</h2><p className="text-xs leading-relaxed text-muted-foreground">Draw rectangles whose area matches each number — cover the whole grid to win.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-sky-200/70 bg-white/70 p-1 sm:grid dark:border-sky-800/50 dark:bg-slate-950/30">
                {SHIKAKU_PALETTE.slice(0, 3).map((c, i) => <span key={i} className="grid h-3 w-3 place-items-center"><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: c.hex }} /></span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = SHIKAKU_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-sky-200/80 bg-gradient-to-br from-sky-50 to-cyan-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md active:scale-[0.98] dark:border-sky-800/60 dark:from-sky-950/45 dark:to-cyan-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-sky-500/10 text-sky-600 group-hover:bg-sky-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.size}×{level.size} · {level.minRects}–{level.maxRects} rects</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=shikaku")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-sky-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-sky-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/shikaku")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-sky-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-sky-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/shikaku-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-sky-100 dark:border-sky-800/40 dark:bg-sky-950/40 dark:hover:bg-sky-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Shikaku</span><span className="block text-xs text-muted-foreground">One shared puzzle each day</span></span>
            <span className="text-sky-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"shikaku"}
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
            id="shikaku-guidance"
            title="More Shikaku guidance"
            className="rounded-2xl border border-sky-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Shikaku</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Every number marks a clue whose rectangle must cover exactly
                  that many cells. Drag from one corner of a rectangle to the
                  opposite corner — every cell must end up inside exactly one
                  rectangle.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Area is everything</h3>
                  <p className="mt-1">A clue of 6 could be 1×6, 2×3, 3×2, or 6×1 — the grid decides which fits. Check which dimensions the surrounding clues allow.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Corner and edge clues are anchors</h3>
                  <p className="mt-1">A clue near a corner has fewer possible rectangle shapes. Place those first — they constrain everything around them.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Undo is free</h3>
                  <p className="mt-1">Undo (Z) removes your last rectangle with no penalty. Sketch boldly, then fix — score rewards few rectangles and fast solves.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels deal everyone the identical puzzle — pure spatial reasoning decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <GameActionBar placement="primary" className="mb-2 border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-cyan-100 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-cyan-950/60 text-xs">

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={board?.history.length === 0 || (board ? isShikakuComplete(boardToPlayState(board, game.puzzle)) : false)} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-sky-100 px-2.5 font-bold text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>

          </GameActionBar>

          {/* Board */}
          <div className="relative mx-auto w-full max-w-[560px] lg:max-w-[min(700px,calc(100dvh_-_18rem))]">
            <div className="rounded-2xl bg-gradient-to-br from-sky-900 via-slate-900 to-slate-950 p-3 shadow-lg shadow-slate-900/30 sm:p-4">
              {game && board ? (() => {
                const size = game.puzzle.size;
                const boardCap: Record<number, string> = {
                  5: "max-w-[320px] lg:max-w-[400px]",
                  6: "max-w-[384px] lg:max-w-[470px]",
                  7: "max-w-[448px] lg:max-w-[545px]",
                  8: "max-w-[512px] lg:max-w-[620px]",
                };
                const clueAt = new Map(game.puzzle.clues.map((clue, idx) => [clue.cell, idx]));
                return (
                  <div
                    ref={boardRef}
                    key={invalidFlash}
                    className={`relative mx-auto aspect-square w-full touch-none select-none ${boardCap[size] ?? "max-w-[512px]"} ${invalidFlash ? "animate-[shake_0.3s_ease-in-out]" : ""}`}
                    style={{ touchAction: "none" }}
                    onPointerDown={onPointerDown}
                    role="application"
                    aria-label="Shikaku board"
                  >
                    <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
                      {Array.from({ length: size * size }, (_, i) => {
                        const ownerIdx = board.cellOwner[i];
                        const placed = ownerIdx >= 0 ? board.placedRects[ownerIdx] : null;
                        const color = placed ? SHIKAKU_PALETTE[placed.clue % SHIKAKU_PALETTE.length] : null;
                        const clueIdx = clueAt.get(i);
                        const isHint = hintCells.includes(i);
                        return (
                          <div
                            key={i}
                            className={`relative border border-white/[0.06] ${(Math.floor(i / size) + (i % size)) % 2 === 0 ? "bg-white/[0.02]" : ""}`}
                            style={color ? { backgroundColor: `${color.hex}D9` } : undefined}
                          >
                            {clueIdx !== undefined && (
                              <span
                                className="absolute inset-0 grid place-items-center font-black drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]"
                                style={{ color: color ? "#fff" : "#e2e8f0", fontSize: `clamp(10px, ${90 / size}px, 18px)` }}
                              >
                                {game.puzzle.clues[clueIdx].area}
                              </span>
                            )}
                            {isHint && (
                              <span className="absolute inset-0 animate-ping rounded-[2px] bg-amber-300/60" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {previewRect && (
                      <div
                        className="pointer-events-none absolute rounded-[3px] border-2"
                        style={{
                          left: `${(previewRect.c1 / size) * 100}%`,
                          top: `${(previewRect.r1 / size) * 100}%`,
                          width: `${((previewRect.c2 - previewRect.c1 + 1) / size) * 100}%`,
                          height: `${((previewRect.r2 - previewRect.r1 + 1) / size) * 100}%`,
                          borderColor: previewValid && previewClue >= 0 ? SHIKAKU_PALETTE[previewClue % SHIKAKU_PALETTE.length].hex : "#f43f5e",
                          backgroundColor: previewValid && previewClue >= 0 ? `${SHIKAKU_PALETTE[previewClue % SHIKAKU_PALETTE.length].hex}55` : "rgba(244,63,94,0.18)",
                        }}
                      />
                    )}
                  </div>
                );
              })() : null}
            </div>
          </div>
          <GameStatsBar
            accent="sky"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: RectangleHorizontal, value: board?.placedRects.length ?? 0, suffix: "rects" },
              { key: "filled", icon: Check, value: `${coveredCount}/${totalCells}`, suffix: "cells" },
            ]}
          >
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={resetBoard} aria-label="Reset board" title="Reset board"><RotateCcw className="h-4 w-4" /></Button>

            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as ShikakuDifficulty)} className="h-8 shrink-0 rounded-lg border border-sky-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-sky-400 dark:border-sky-800">
                {availableDifficulties.map((id) => { const l = SHIKAKU_LEVELS[id]; return <option key={id} value={id}>{l.label}</option>; })}
              </select>
            ) : null}

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {paused
              ? "Paused — resume to keep drawing"
              : "Drag from one corner of a rectangle to the opposite corner · each rect must contain exactly one number and match its area · Z undo · R reset"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({board?.placedRects.length ?? 0} rectangles, {coveredCount} of {totalCells} cells covered) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="end-run-actions flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-sky-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Partition the grid into rectangles — every number is a clue for exactly one rectangle.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy, Medium, Hard, or Expert.",
              "Drag from one corner of a rectangle to the opposite corner to draw it.",
              "Each rectangle must contain exactly one number, and its area must equal that number.",
              "Every cell must be covered exactly once — no overlaps, no gaps.",
              "Undo (Z) and reset (R) are always available.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sky-500/10 text-xs font-bold text-sky-700 dark:text-sky-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Points, XP, and 💎 gems scale with the level, solve time, and move efficiency.</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-sky-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Drag corner to corner", "Draws a rectangle over empty cells"],
                ["Release", "Places the rectangle if it matches a clue"],
                ["Undo button", "Removes the last rectangle"],
                ["Reset button", "Clears all rectangles"],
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
                ["Z or U", "Undo the last rectangle"],
                ["R", "Reset the board"],
                ["Esc", "Cancel the current drag"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-sky-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Shikaku — also known as &ldquo;rectangles&rdquo; — is a classic
            Japanese logic puzzle. Numbered clues are scattered across the
            grid, and each one demands a rectangle of exactly that area.
          </p>
          <p>
            The numbers never say how wide or tall the rectangle should be —
            only how big. A 6 could be a long 1×6 bar or a squat 2×3 block.
            The surrounding clues and the edges of the grid quietly rule out
            most of the options, and the best players learn to read those
            constraints like a map.
          </p>
          <p>
            Daily challenges and friend duels deal everyone the same seeded
            board, so the leaderboard rewards spatial intuition and clean
            partitions — every rectangle counts.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
