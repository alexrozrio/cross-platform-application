import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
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
  createColorFillBoard, colorFillPuzzleFromSeed,
  colorFillNeighbors, canColorFillClaim, claimColorFillCell, isColorFillComplete,
  colorFillCounts, colorFillProgress, colorFillScore, colorFillParMoves,
  COLOR_FILL_LEVELS, COLOR_FILL_DIFFICULTIES, COLOR_FILL_PALETTE,
  type ColorFillDifficulty, type ColorFillPlayState, type ColorFillPuzzle,
} from "@/lib/color-fill";
import { recordColorFillCompletion } from "@/lib/color-fill-stats";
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

const SAVE_KEY = "brain-games-color-fill-session";

type ColorFillReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type ColorFillChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type BoardState = {
  cellRegion: number[];
  moves: number;
  /** Snapshots of {cellRegion, moves} before each committed stroke. */
  history: { cellRegion: number[]; moves: number }[];
};

type SavedGame = {
  difficulty: ColorFillDifficulty;
  seed: number;
  puzzle: ColorFillPuzzle;
  board: BoardState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
  hintsUsed?: number;
};

function boardToPlayState(board: BoardState, puzzle: ColorFillPuzzle): ColorFillPlayState {
  return { size: puzzle.size, cellRegion: board.cellRegion, regions: puzzle.regions };
}

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Omit<SavedGame, "puzzle" | "board"> & { puzzle?: unknown; board?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !COLOR_FILL_LEVELS[raw.difficulty as ColorFillDifficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const puzzle = raw.puzzle as ColorFillPuzzle | undefined;
    if (!puzzle || !Array.isArray(puzzle.regions) || !Array.isArray(puzzle.solution)) return null;
    const boardRaw = raw.board as { cellRegion?: unknown; moves?: unknown; history?: unknown } | undefined;
    if (!boardRaw || !Array.isArray(boardRaw.cellRegion)) return null;
    const size = puzzle.size;
    const cellRegion = boardRaw.cellRegion.map((v) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < puzzle.regions.length ? v as number : -1));
    while (cellRegion.length < size * size) cellRegion.push(-1);
    const history = Array.isArray(boardRaw.history)
      ? boardRaw.history.filter((h): h is { cellRegion: number[]; moves: number } => !!h && Array.isArray((h as { cellRegion?: unknown }).cellRegion))
          .map((h) => ({ cellRegion: h.cellRegion.slice(0, size * size), moves: Number.isFinite(h.moves) ? Math.max(0, Math.floor(h.moves)) : 0 }))
          .slice(-200)
      : [];
    return {
      difficulty: raw.difficulty as ColorFillDifficulty,
      seed: raw.seed,
      puzzle,
      board: {
        cellRegion: cellRegion.slice(0, size * size),
        moves: Number.isFinite(boardRaw.moves) ? Math.max(0, Math.floor(boardRaw.moves as number)) : 0,
        history,
      },
      elapsed: Number.isFinite(raw.elapsed) ? raw.elapsed : 0,
      savedAt: Number.isFinite(raw.savedAt) ? raw.savedAt : Date.now(),
      ...(typeof raw.gameId === "number" ? { gameId: raw.gameId } : {}),
      ...(typeof raw.dailyDate === "string" ? { dailyDate: raw.dailyDate } : {}),
      ...(typeof raw.challengeId === "number" ? { challengeId: raw.challengeId } : {}),
      hintsUsed: Number.isFinite(raw.hintsUsed) ? Math.max(0, Math.floor(raw.hintsUsed as number)) : 0,
    };
  } catch { return null; }
}

export default function ColorFillPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = COLOR_FILL_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? COLOR_FILL_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? COLOR_FILL_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<ColorFillReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<ColorFillChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [hintMarks, setHintMarks] = React.useState<{ region: number; cells: number[] } | null>(null);
  const [selectedRegion, setSelectedRegion] = React.useState<number | null>(null);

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
  const selectedRegionRef = React.useRef<number | null>(null);
  selectedRegionRef.current = selectedRegion;
  const pausedRef = React.useRef(false);
  pausedRef.current = paused;
  const strokeRef = React.useRef<{ region: number; claimed: boolean; snapshotPushed: boolean } | null>(null);
  const boardStateRef = React.useRef<BoardState | null>(null);

  usePageMeta({
    title: "Color Fill Game | Play Brain Games",
    description: "Flood-fill color regions across the grid — grow each numbered color to its exact size in four directions. Four difficulty levels, daily challenges, and duels.",
    path: "/color-fill",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      setGame(saved); setElapsed(saved.elapsed); boardStateRef.current = saved.board;
      const counts = colorFillCounts(boardToPlayState(saved.board, saved.puzzle));
      const firstIncomplete = saved.puzzle.regions.findIndex((_, i) => counts[i] < saved.puzzle.regions[i].target);
      setSelectedRegion(firstIncomplete >= 0 ? firstIncomplete : null);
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
    const score = colorFillScore(current.difficulty, elapsedRef.current, finalBoard.moves, current.puzzle);
    const updated: SavedGame = { ...current, board: finalBoard };
    setGame(updated);
    setRunFinished(true);
    setSelectedRegion(null); strokeRef.current = null;
    if (won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.complete();
    } else {
      sounds.gameover();
    }
    const level = COLOR_FILL_LEVELS[current.difficulty];
    recordColorFillCompletion(profileId, current.difficulty, level.colors, finalBoard.moves, elapsedRef.current, score, won);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated, elapsedRef.current, score, won);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const checkWin = React.useCallback((board: BoardState) => {
    const current = activeGameRef.current;
    if (!current) return false;
    return isColorFillComplete(boardToPlayState(board, current.puzzle));
  }, []);

  const endRunEarly = () => {
    if (!game || finishedRef.current) return;
    setEndConfirm(false);
    const current = boardStateRef.current;
    if (current) finishRound(current, false);
  };

  const cellFromPoint = (clientX: number, clientY: number): number | null => {
    const board = boardRef.current;
    const puzzle = activeGameRef.current?.puzzle;
    if (!board || !puzzle) return null;
    const rect = board.getBoundingClientRect();
    const cellSize = rect.width / puzzle.size;
    const x = Math.floor((clientX - rect.left) / cellSize);
    const y = Math.floor((clientY - rect.top) / cellSize);
    if (x < 0 || y < 0 || x >= puzzle.size || y >= puzzle.size) return null;
    return y * puzzle.size + x;
  };

  /** Try to claim `cell` for `region` on the live board; returns updated board or null. */
  const tryClaim = (board: BoardState, region: number, cell: number): BoardState | null => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current || pausedRef.current) return null;
    const state = boardToPlayState(board, current.puzzle);
    if (!canColorFillClaim(state, region, cell)) return null;
    const next = claimColorFillCell(state, region, cell);
    setHintMarks(null);
    return { ...board, cellRegion: next.cellRegion };
  };

  const applyBoard = (next: BoardState) => {
    sounds.click();
    setStarted(true);
    boardStateRef.current = next;
    setGame((g) => g ? { ...g, board: next } : g);
  };

  const onPointerDown = (event: React.PointerEvent) => {
    const current = activeGameRef.current;
    const board = boardStateRef.current;
    if (!current || !board || runFinished || paused) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const cell = cellFromPoint(event.clientX, event.clientY);
    if (cell === null) return;
    const owner = board.cellRegion[cell];
    if (owner >= 0) {
      // Tapping/dragging from a filled cell selects that region ("pick up" the color).
      setSelectedRegion(owner);
      selectedRegionRef.current = owner;
      sounds.click();
      strokeRef.current = { region: owner, claimed: false, snapshotPushed: false };
      return;
    }
    // Empty cell: pick a region — prefer the selected one, else any adjacent claimant.
    let region = selectedRegionRef.current;
    const state = boardToPlayState(board, current.puzzle);
    const candidates = colorFillNeighbors(cell, current.puzzle.size)
      .map((n) => board.cellRegion[n])
      .filter((r, i, arr) => r >= 0 && arr.indexOf(r) === i);
    if (region === null || region < 0 || !candidates.includes(region)) {
      const counts = colorFillCounts(state);
      const claimable = candidates.filter((r) => canColorFillClaim(state, r, cell));
      region = claimable.find((r) => (counts[r] ?? 0) < state.regions[r].target) ?? claimable[0] ?? null;
    }
    if (region === null) {
      setSelectedRegion(null);
      return;
    }
    setSelectedRegion(region);
    selectedRegionRef.current = region;
    const next = tryClaim(board, region, cell);
    if (next) {
      // Snapshot the pre-stroke board so undo reverses the whole stroke.
      const snapshot = { cellRegion: board.cellRegion.slice(), moves: board.moves };
      const claimedBoard = { ...next, history: [...board.history.slice(-199), snapshot] };
      strokeRef.current = { region, claimed: true, snapshotPushed: true };
      applyBoard(claimedBoard);
    } else {
      strokeRef.current = { region, claimed: false, snapshotPushed: false };
      sounds.click();
      setStarted(true);
    }
  };

  const claimStrokeCell = (clientX: number, clientY: number) => {
    const active = strokeRef.current;
    const board = boardStateRef.current;
    if (!active || !board || finishedRef.current || pausedRef.current) return;
    const cell = cellFromPoint(clientX, clientY);
    if (cell === null) return;
    const next = tryClaim(board, active.region, cell);
    if (next) {
      let history = board.history;
      if (!active.snapshotPushed) {
        // First successful claim of this stroke — snapshot the pre-stroke board.
        history = [...board.history.slice(-199), { cellRegion: board.cellRegion.slice(), moves: board.moves }];
        active.snapshotPushed = true;
      }
      const claimedBoard = { ...next, history };
      boardStateRef.current = claimedBoard;
      setGame((g) => g ? { ...g, board: claimedBoard } : g);
      active.claimed = true;
      sounds.click();
      setStarted(true);
      return;
    }
    // Pointer may sit on an already-owned cell of the same region — keep stroking.
    if (board.cellRegion[cell] === active.region) return;
  };

  const endStroke = () => {
    const active = strokeRef.current;
    const board = boardStateRef.current;
    strokeRef.current = null;
    if (!active || !board || !active.claimed || finishedRef.current) return;
    sounds.click();
    const next: BoardState = { ...board, moves: board.moves + 1 };
    boardStateRef.current = next;
    setGame((g) => g ? { ...g, board: next } : g);
    if (checkWin(next)) {
      sounds.note();
      winTimerRef.current = window.setTimeout(() => finishRound(next, true), 500);
    }
  };

  // Window-level drag tracking: keep the latest handlers in a ref so the
  // mount-once listeners never call stale closures (same pattern as
  // color-loops/word-search for Android WebView pointer quirks).
  const strokeApiRef = React.useRef<{ advance: (x: number, y: number) => void; end: () => void } | null>(null);
  strokeApiRef.current = { advance: claimStrokeCell, end: endStroke };
  React.useEffect(() => {
    const onPointerMove = (event: PointerEvent) => strokeApiRef.current?.advance(event.clientX, event.clientY);
    const onPointerUp = (event: PointerEvent) => { strokeApiRef.current?.advance(event.clientX, event.clientY); strokeApiRef.current?.end(); };
    const onPointerCancel = () => { strokeRef.current = null; };
    const onTouchMove = (event: TouchEvent) => {
      if (!strokeRef.current) return;
      event.preventDefault();
      const touch = event.touches[0];
      if (touch) strokeApiRef.current?.advance(touch.clientX, touch.clientY);
    };
    const onTouchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      if (touch) strokeApiRef.current?.advance(touch.clientX, touch.clientY);
      strokeApiRef.current?.end();
    };
    const onTouchCancel = () => { strokeRef.current = null; };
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
      cellRegion: last.cellRegion,
      moves: last.moves,
      history: board.history.slice(0, -1),
    };
    boardStateRef.current = next;
    setHintMarks(null);
    setGame((g) => g ? { ...g, board: next } : g);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    sounds.click();
    const fresh = createColorFillBoard(current.puzzle);
    const next: BoardState = { cellRegion: fresh.cellRegion, moves: 0, history: [] };
    boardStateRef.current = next;
    strokeRef.current = null;
    setSelectedRegion(0);
    selectedRegionRef.current = 0;
    setHintMarks(null);
    setGame((g) => g ? { ...g, board: next } : g);
  };

  // Hint: regenerate the puzzle from its seed, find the first incomplete
  // region, select it, and mark the cells it can claim right now. The marks
  // stay until the player fills a cell, undoes, or resets.
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = activeGameRef.current;
    const board = boardStateRef.current;
    if (!current || !board || runFinished || paused) return;
    const puzzle = colorFillPuzzleFromSeed(current.difficulty, current.seed);
    const counts = colorFillCounts(boardToPlayState(board, current.puzzle));
    for (let r = 0; r < puzzle.regions.length; r++) {
      if (counts[r] >= puzzle.regions[r].target) continue;
      const cells: number[] = [];
      for (let cell = 0; cell < puzzle.solution.length && cells.length < 8; cell++) {
        if (puzzle.solution[cell] !== r || board.cellRegion[cell] !== -1) continue;
        // Only hint cells reachable right now (adjacent to the region).
        if (colorFillNeighbors(cell, puzzle.size).some((n) => board.cellRegion[n] === r)) {
          cells.push(cell);
        }
      }
      if (!cells.length) continue;
      sounds.click();
      setHintMarks({ region: r, cells });
      setSelectedRegion(r);
      selectedRegionRef.current = r;
      setGame((g) => (g ? { ...g, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
      return;
    }
  }, [runFinished, paused, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);

  // Keyboard controls: Z/U undo, R reset, digits select a color region.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      if (key === "z" || key === "u") {
        undoMove();
      } else if (key === "r") {
        resetBoard();
      } else if (key === "escape") {
        strokeRef.current = null;
      } else if (/^[1-9]$/.test(key)) {
        const idx = Number(key) - 1;
        if (game && idx < game.puzzle.regions.length) {
          setSelectedRegion(idx);
          selectedRegionRef.current = idx;
        }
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
          const created = await customFetch<{ id: number }>("/api/color-fill-games", {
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
      let result: ColorFillReward;
      try {
        result = await customFetch<ColorFillReward>(`/api/color-fill-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.board.moves,
            score: finalScore,
            won,
            progress: colorFillProgress(boardToPlayState(completed.board, completed.puzzle)),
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
        queryClient.invalidateQueries({ queryKey: [`/api/color-fill-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["color-fill-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Color Fill] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.board.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: ColorFillDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const puzzle = colorFillPuzzleFromSeed(level, boardSeed);
    const fresh = createColorFillBoard(puzzle);
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed, puzzle,
      board: { cellRegion: fresh.cellRegion, moves: 0, history: [] },
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    boardStateRef.current = nextGame.board;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false);
    setSelectedRegion(0); selectedRegionRef.current = 0;
    setHintMarks(null);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/color-fill?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/color-fill?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/color-fill?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/color-fill-games", {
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
    const requestedDifficulty = query.get("difficulty") as ColorFillDifficulty | null;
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
        const detail = await customFetch<ColorFillChallengeResult>(`/api/color-fill-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/color-fill");
    const cfg = COLOR_FILL_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🎨 ${cfg.label} Color Fill: ${game.board.cellRegion.every((v) => v >= 0) ? "grid flooded!" : "gave up"} in ${fmt(elapsed)} with ${game.board.moves} moves!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Color Fill result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#7c3aed",
        filename: "color-fill-result.png",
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
    const cfg = COLOR_FILL_LEVELS[game.difficulty];
    const won = isColorFillComplete(boardToPlayState(game.board, game.puzzle));
    const filledCount = game.board.cellRegion.filter((v) => v >= 0).length;
    const parMoves = colorFillParMoves(game.puzzle);
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🎨"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Color Fill" : "Color Fill"} {won ? "complete" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Grid completely flooded!" : "Run ended"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {fmt(elapsed)} · {game.board.moves.toLocaleString()} moves · {filledCount}/{game.puzzle.size * game.puzzle.size} cells filled</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=color-fill")}><Trophy className="h-4 w-4"/> Return to Color Fill challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = COLOR_FILL_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-violet-500 bg-violet-50 dark:bg-violet-950/30" : "border-border hover:border-violet-300 hover:bg-violet-50/60 dark:hover:bg-violet-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.size}×{level.size} · {level.colors} colors</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/color-fill-daily-challenge" hrefFor={(c) => `/color-fill?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/color-fill-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/color-fill")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=color-fill")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Move, label: "Moves", value: `${game.board.moves.toLocaleString()}` },
          { icon: Zap, label: "Par", value: `${parMoves}` },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-violet-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-violet-200 bg-card p-4 text-center dark:border-violet-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished with {game.board.moves} moves. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? COLOR_FILL_LEVELS[game.difficulty] : null;
  const board = game?.board ?? null;
  const counts = game && board ? colorFillCounts(boardToPlayState(board, game.puzzle)) : [];
  const filledCount = board ? board.cellRegion.filter((v) => v >= 0).length : 0;
  const totalCells = game ? game.puzzle.size * game.puzzle.size : 0;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Color Fill"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Flood every region to size"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"color-fill"}
      className="border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-fuchsia-50 shadow-violet-500/10 dark:border-violet-800/60 dark:from-violet-950/60 dark:via-card dark:to-fuchsia-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/color-fill?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-violet-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-violet-50 dark:border-violet-800/50 dark:hover:bg-violet-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-violet-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-violet-700 dark:text-violet-300">Resume Color Fill</span><span className="block text-xs text-muted-foreground">{COLOR_FILL_LEVELS[saved.difficulty].label} · {saved.board.moves} moves</span></span><span className="text-lg text-violet-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-violet-200/80 bg-gradient-to-br from-white via-violet-50 to-fuchsia-50 p-3 shadow-xl shadow-violet-500/10 dark:border-violet-800/50 dark:from-card dark:via-violet-950/35 dark:to-fuchsia-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-violet-300/25 blur-2xl dark:bg-violet-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-violet-200/70 bg-white/65 px-3 py-3 dark:border-violet-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="color-fill" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to flood?</h2><p className="text-xs leading-relaxed text-muted-foreground">Grow each numbered color region to its exact size — fill the whole grid to win.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-violet-200/70 bg-white/70 p-1 sm:grid dark:border-violet-800/50 dark:bg-slate-950/30">
                {COLOR_FILL_PALETTE.slice(0, 3).map((c, i) => <span key={i} className="grid h-3 w-3 place-items-center"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.hex }} /></span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-violet-700 dark:text-violet-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = COLOR_FILL_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-violet-200/80 bg-gradient-to-br from-violet-50 to-fuchsia-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-violet-400 hover:shadow-md active:scale-[0.98] dark:border-violet-800/60 dark:from-violet-950/45 dark:to-fuchsia-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-violet-500/10 text-violet-600 group-hover:bg-violet-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.size}×{level.size} · {level.colors} colors</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=color-fill")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-violet-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-violet-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/color-fill")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-violet-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-violet-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/color-fill-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-violet-100 dark:border-violet-800/40 dark:bg-violet-950/40 dark:hover:bg-violet-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Color Fill</span><span className="block text-xs text-muted-foreground">One shared puzzle each day</span></span>
            <span className="text-violet-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"color-fill"}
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
            id="color-fill-guidance"
            title="More Color Fill guidance"
            className="rounded-2xl border border-violet-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Color Fill</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Each numbered cell seeds a color region that must grow to
                  exactly that many cells, spreading only up, down, left, and
                  right into empty space. Fill every cell so each region lands
                  exactly on its count — overshooting is allowed, but undo to
                  fix it before you can win.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Grow from the numbers</h3>
                  <p className="mt-1">Every region starts at its numbered cell. Colors can only claim cells touching their own region — plan which color reaches each open area first.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Don&apos;t wall off a color</h3>
                  <p className="mt-1">If a region gets surrounded by other colors before reaching its target, the puzzle is stuck. Leave it a path to open space.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Undo is free</h3>
                  <p className="mt-1">Undo (Z) reverses your last stroke with no penalty. Claim boldly, then fix — score rewards few moves and fast solves.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels deal everyone the identical puzzle — pure planning skill decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Color palette */}
          <div className="mb-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {game.puzzle.regions.map((region, i) => {
              const color = COLOR_FILL_PALETTE[region.color % COLOR_FILL_PALETTE.length];
              const count = counts[i] ?? 0;
              const done = count === region.target;
              const over = count > region.target;
              const active = selectedRegion === i && count < region.target;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => { setSelectedRegion(i); selectedRegionRef.current = i; sounds.click(); }}
                  className={`flex items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-xs font-bold transition ${active ? "border-foreground/60 scale-105" : "border-transparent"} ${done ? "opacity-50" : ""} ${over ? "ring-2 ring-red-500/70" : ""}`}
                  style={{ backgroundColor: `${color.hex}22`, color: color.hex }}
                  aria-label={`${color.name} region — ${count} of ${region.target}${over ? " (over target)" : ""}`}
                >
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: color.hex }} />
                  <span className="tabular-nums">{count}/{region.target}</span>
                  <span className="hidden sm:inline">{color.name}</span>
                </button>
              );
            })}
          </div>

          {/* Board */}
          <div className="relative mx-auto w-full max-w-[560px] lg:max-w-[min(700px,calc(100dvh_-_18rem))]">
            <div className="rounded-2xl bg-gradient-to-br from-violet-900 via-slate-900 to-slate-950 p-3 shadow-lg shadow-slate-900/30 sm:p-4">
              {game && board ? (() => {
                const size = game.puzzle.size;
                const boardCap: Record<number, string> = {
                  5: "max-w-[320px] lg:max-w-[400px]",
                  6: "max-w-[384px] lg:max-w-[470px]",
                  7: "max-w-[448px] lg:max-w-[545px]",
                  8: "max-w-[512px] lg:max-w-[620px]",
                };
                const hintRegion = hintMarks ? game.puzzle.regions[hintMarks.region] : null;
                const hintColor = hintRegion ? COLOR_FILL_PALETTE[hintRegion.color % COLOR_FILL_PALETTE.length] : null;
                return (
                  <div
                    ref={boardRef}
                    className={`relative mx-auto aspect-square w-full touch-none select-none ${boardCap[size] ?? "max-w-[512px]"}`}
                    style={{ touchAction: "none" }}
                    onPointerDown={onPointerDown}
                    role="application"
                    aria-label="Color Fill board"
                  >
                    <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
                      {Array.from({ length: size * size }, (_, i) => {
                        const regionIdx = board.cellRegion[i];
                        const region = regionIdx >= 0 ? game.puzzle.regions[regionIdx] : null;
                        const color = region ? COLOR_FILL_PALETTE[region.color % COLOR_FILL_PALETTE.length] : null;
                        const isSeed = region && game.puzzle.regions[regionIdx].seed === i;
                        const isHint = hintMarks?.cells.includes(i) ?? false;
                        const selectable = selectedRegion === regionIdx && regionIdx >= 0;
                        return (
                          <div
                            key={i}
                            className={`relative border border-white/[0.06] ${(Math.floor(i / size) + (i % size)) % 2 === 0 ? "bg-white/[0.02]" : ""}`}
                            style={color ? { backgroundColor: color.hex } : undefined}
                          >
                            {isSeed && (
                              <span
                                className="absolute inset-0 grid place-items-center text-[11px] font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)] sm:text-xs"
                                style={{ fontSize: `clamp(10px, ${90 / size}px, 18px)` }}
                              >
                                {region!.target}
                              </span>
                            )}
                            {selectable && !isSeed && (
                              <span className="absolute inset-0 rounded-[2px] ring-1 ring-inset ring-white/40" />
                            )}
                            {isHint && hintColor && (
                              <span className="absolute inset-0 animate-pulse rounded-[2px]" style={{ backgroundColor: `${hintColor.hex}59`, boxShadow: `inset 0 0 0 2px ${hintColor.hex}` }} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })() : null}
            </div>
          </div>
          <GameStatsBar
            accent="violet"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: board?.moves ?? 0, suffix: "moves" },
              { key: "filled", icon: Check, value: `${filledCount}/${totalCells}`, suffix: "cells" },
            ]}
          >
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={board?.history.length === 0 || (board ? isColorFillComplete(boardToPlayState(board, game.puzzle)) : false)} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-violet-100 px-2.5 font-bold text-violet-700 dark:bg-violet-950/50 dark:text-violet-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={resetBoard} aria-label="Reset board" title="Reset board"><RotateCcw className="h-4 w-4" /></Button>

            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as ColorFillDifficulty)} className="h-8 shrink-0 rounded-lg border border-violet-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800">
                {availableDifficulties.map((id) => { const l = COLOR_FILL_LEVELS[id]; return <option key={id} value={id}>{l.label}</option>; })}
              </select>
            ) : null}

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {selectedRegion !== null && !paused
              ? `Filling ${COLOR_FILL_PALETTE[game.puzzle.regions[selectedRegion].color % COLOR_FILL_PALETTE.length].name} — tap/drag adjacent cells (${counts[selectedRegion] ?? 0}/${game.puzzle.regions[selectedRegion].target})${(counts[selectedRegion] ?? 0) > game.puzzle.regions[selectedRegion].target ? " — over target, undo (Z) to fix" : ""} · tap a colored cell to switch`
              : "Pick a color, then tap or drag to flood its region · Z undo · R reset"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({board?.moves ?? 0} moves, {filledCount} of {totalCells} cells filled) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="end-run-actions flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-violet-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Flood the grid — grow every numbered color region to its exact size.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy, Medium, Hard, or Expert.",
              "Each number marks a color's seed cell and its exact region size.",
              "A color can only claim empty cells touching its own region — up, down, left, right.",
              "Fill every cell so each region lands exactly on its count — overshooting is allowed, but undo (Z) to fix it before you can win.",
              "Undo (Z) and reset (R) are always available.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-violet-500/10 text-xs font-bold text-violet-700 dark:text-violet-300">{index + 1}</span>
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
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-violet-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Tap a palette color", "Selects that region to fill"],
                ["Tap an empty cell", "Claims it for the selected color"],
                ["Drag across cells", "Floods the region continuously"],
                ["Tap a colored cell", "Picks up that cell's color"],
                ["Undo button", "Reverses the last stroke"],
                ["Reset button", "Clears the board back to the seeds"],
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
                ["1 – 9", "Select a color region"],
                ["Z or U", "Undo the last stroke"],
                ["R", "Reset the board to the seeds"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-violet-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Color Fill descends from the flood-fill and region-growing puzzles
            beloved by map-coloring fans. Numbered cells seed each color, and
            the number tells you exactly how large that color&apos;s territory
            must become — no more, no less.
          </p>
          <p>
            The puzzle is a fight for space. Every cell can only belong to one
            color, regions grow only into untouched neighbors, and a color
            that gets boxed in before reaching its count dooms the board. The
            best players think one region ahead: which color gets the corner,
            which corridor stays open, which number has the least room to
            maneuver.
          </p>
          <p>
            Daily challenges and friend duels deal everyone the same seeded
            board, so the leaderboard rewards planning speed and clean fills —
            every move counts.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
