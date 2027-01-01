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
  generateCrossword, crosswordTotalCells, crosswordCluesForCell,
  crosswordClueSolved, crosswordSolvedWords, crosswordProgress, crosswordIsSolved,
  crosswordFindHint, crosswordStepCell, crosswordPoints,
  CROSSWORD_LEVELS, CROSSWORD_DIFFICULTIES, CROSSWORD_PAR_MOVES,
  type CrosswordDifficulty, type CrosswordClue, type CrosswordPuzzle,
} from "@/lib/crossword";
import { recordCrosswordCompletion } from "@/lib/crossword-stats";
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

const SAVE_KEY = "brain-games-crossword-session";

type CrosswordReward = { points: number; xpEarned: number; gemsEarned: number; moves?: number; score?: number; won?: boolean; elapsedSeconds?: number; isPersonalBest?: boolean; offline?: boolean };
type CrosswordChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type Snapshot = { filled: string[]; moves: number };

type SavedGame = {
  difficulty: CrosswordDifficulty;
  seed: number;
  filled: string[];
  moves: number;
  history: Snapshot[];
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
  hintsUsed?: number;
};

function cleanFilled(value: unknown, count: number): string[] | null {
  if (!Array.isArray(value) || value.length !== count) return null;
  const out = new Array<string>(count);
  for (let i = 0; i < count; i++) {
    const v = value[i];
    out[i] = typeof v === "string" && /^[a-zA-Z]$/.test(v) ? v.toUpperCase() : "";
  }
  return out;
}

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Partial<SavedGame> & { filled?: unknown; history?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !CROSSWORD_LEVELS[raw.difficulty as CrosswordDifficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const difficulty = raw.difficulty as CrosswordDifficulty;
    const level = CROSSWORD_LEVELS[difficulty];
    const count = level.size * level.size;
    const filled = cleanFilled(raw.filled, count);
    if (!filled) return null;
    const history: Snapshot[] = Array.isArray(raw.history)
      ? raw.history
          .map((h) => {
            const snap = h as Partial<Snapshot> | null;
            const snapFilled = cleanFilled(snap?.filled, count);
            if (!snap || !snapFilled) return null;
            return {
              filled: snapFilled,
              moves: Number.isFinite(snap.moves) ? Math.max(0, Math.floor(snap.moves as number)) : 0,
            };
          })
          .filter((s): s is Snapshot => Boolean(s))
          .slice(-100)
      : [];
    return {
      difficulty,
      seed: raw.seed,
      filled,
      moves: Number.isFinite(raw.moves) ? Math.max(0, Math.floor(raw.moves as number)) : 0,
      history,
      elapsed: Number.isFinite(raw.elapsed) ? Math.max(0, Math.floor(raw.elapsed as number)) : 0,
      savedAt: Number.isFinite(raw.savedAt) ? (raw.savedAt as number) : Date.now(),
      ...(typeof raw.gameId === "number" ? { gameId: raw.gameId } : {}),
      ...(typeof raw.dailyDate === "string" ? { dailyDate: raw.dailyDate } : {}),
      ...(typeof raw.challengeId === "number" ? { challengeId: raw.challengeId } : {}),
      hintsUsed: Number.isFinite(raw.hintsUsed) ? Math.max(0, Math.floor(raw.hintsUsed as number)) : 0,
    };
  } catch { return null; }
}

function clueDirectionText(clue: CrosswordClue): string {
  if (clue.reversed) {
    return clue.direction === "across" ? "Across ← right to left" : "Down ↑ bottom to top";
  }
  return clue.direction === "across" ? "Across" : "Down";
}

export default function CrosswordPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = CROSSWORD_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? CROSSWORD_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? CROSSWORD_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<CrosswordReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<CrosswordChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [activeClueId, setActiveClueId] = React.useState<number | null>(null);
  const [activeCell, setActiveCell] = React.useState<number | null>(null);
  const [hintCells, setHintCells] = React.useState<number[]>([]);
  const hintTimerRef = React.useRef<number | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  const pausedRef = React.useRef(false);
  pausedRef.current = paused;
  const activeClueIdRef = React.useRef<number | null>(null);
  const activeCellRef = React.useRef<number | null>(null);
  const selectActiveClue = React.useCallback((id: number | null) => {
    activeClueIdRef.current = id;
    setActiveClueId(id);
  }, []);
  const selectActiveCell = React.useCallback((index: number | null) => {
    activeCellRef.current = index;
    setActiveCell(index);
  }, []);
  const commitGame = React.useCallback((next: SavedGame) => {
    activeGameRef.current = next;
    setGame(next);
  }, []);

  const puzzle = React.useMemo<CrosswordPuzzle | null>(
    () => (game ? generateCrossword(game.difficulty, game.seed) : null),
    [game?.difficulty, game?.seed],
  );
  const activeClue = React.useMemo(
    () => (puzzle && activeClueId != null ? puzzle.clues.find((clue) => clue.id === activeClueId) ?? null : null),
    [puzzle, activeClueId],
  );
  const cellNumbers = React.useMemo(() => {
    const map = new Map<number, number>();
    if (puzzle) for (const clue of puzzle.clues) if (!map.has(clue.cells[0])) map.set(clue.cells[0], clue.number);
    return map;
  }, [puzzle]);

  usePageMeta({
    title: "Crossword Game | Play Brain Games",
    description: "Solve a fresh crossword puzzle with numbered cells, across and down clues, and four difficulty levels — Easy to Expert — including right-to-left and bottom-to-top entries, daily challenges, and duels.",
    path: "/crossword",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      const savedPuzzle = generateCrossword(saved.difficulty, saved.seed);
      setGame(saved);
      setElapsed(saved.elapsed);
      selectActiveClue(savedPuzzle.clues[0]?.id ?? null);
      selectActiveCell(savedPuzzle.clues[0]?.cells[0] ?? null);
      setStarted(saved.moves > 0 || saved.filled.some(Boolean));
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
    if (!game || runFinished) return;
    const timer = window.setTimeout(() => {
      try { inputRef.current?.focus({ preventScroll: true }); } catch { inputRef.current?.focus(); }
    }, 80);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.savedAt, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
  }, []);

  const focusInput = () => {
    const el = inputRef.current;
    if (!el || pausedRef.current) return;
    try { el.focus({ preventScroll: true }); } catch { el.focus(); }
  };

  const completeGame = React.useCallback(async (completed: SavedGame, finalElapsed: number, finalScore: number, won: boolean, progress: number) => {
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
          const created = await customFetch<{ id: number }>("/api/crossword-games", {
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
      let result: CrosswordReward;
      try {
        result = await customFetch<CrosswordReward>(`/api/crossword-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.moves,
            score: finalScore,
            won,
            progress: Math.min(1, Math.max(0, progress)),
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
        queryClient.invalidateQueries({ queryKey: [`/api/crossword-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["crossword-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Crossword] Could not save completion rewards:", error);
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
    finishedRef.current = true;
    const finalPuzzle = generateCrossword(finalGame.difficulty, finalGame.seed);
    const progress = crosswordProgress(finalPuzzle, finalGame.filled);
    const finalScore = crosswordPoints(finalGame.difficulty, elapsedRef.current, finalGame.moves, won, progress);
    const solved = crosswordSolvedWords(finalPuzzle, finalGame.filled);
    commitGame(finalGame);
    setRunFinished(true);
    setHintCells([]);
    if (won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.complete();
    } else {
      sounds.gameover();
    }
    recordCrosswordCompletion(profileId, finalGame.difficulty, solved, finalPuzzle.wordCount, finalGame.moves, elapsedRef.current, finalScore, won);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(finalGame, elapsedRef.current, finalScore, won, progress);
  }, [completeGame, profileId]);

  const endRunEarly = () => {
    if (!game || finishedRef.current) return;
    setEndConfirm(false);
    const current = activeGameRef.current;
    if (current) finishRound(current, false);
  };

  const tapCell = (index: number) => {
    const current = activeGameRef.current;
    if (!current || !puzzle || runFinished || pausedRef.current) return;
    if (puzzle.cells[index] == null) return;
    const clues = crosswordCluesForCell(puzzle, index);
    if (clues.length === 0) return;
    sounds.click();
    const currentCell = activeCellRef.current;
    const currentClueId = activeClueIdRef.current;
    if (currentCell === index) {
      if (clues.length > 1) {
        const next = clues.find((clue) => clue.id !== currentClueId) ?? clues[0];
        selectActiveClue(next.id);
      }
    } else {
      selectActiveCell(index);
      if (!clues.some((clue) => clue.id === currentClueId)) selectActiveClue(clues[0].id);
    }
    focusInput();
  };

  const chooseClue = (clue: CrosswordClue) => {
    const current = activeGameRef.current;
    if (!current || runFinished) return;
    sounds.click();
    selectActiveClue(clue.id);
    const firstEmpty = clue.cells.find((cell) => !(current.filled[cell] ?? ""));
    selectActiveCell(firstEmpty ?? clue.cells[0]);
    setHintCells([]);
    focusInput();
  };

  const applyLetter = (letter: string) => {
    const current = activeGameRef.current;
    const cell = activeCellRef.current;
    const clue = puzzle && activeClueIdRef.current != null ? puzzle.clues.find((item) => item.id === activeClueIdRef.current) ?? null : null;
    if (!current || !puzzle || runFinished || pausedRef.current || cell == null || !clue) return;
    if (puzzle.cells[cell] == null) return;
    sounds.click();
    setStarted(true);
    setHintCells([]);
    const nextFilled = current.filled.slice();
    const previous = nextFilled[cell] ?? "";
    let next = current;
    if (previous !== letter) {
      const snapshot: Snapshot = { filled: current.filled.slice(), moves: current.moves };
      nextFilled[cell] = letter;
      next = {
        ...current,
        filled: nextFilled,
        moves: current.moves + 1,
        history: [...current.history.slice(-99), snapshot],
      };
      commitGame(next);
      if (crosswordIsSolved(puzzle, nextFilled)) {
        sounds.note();
        finishRound(next, true);
        return;
      }
      const allFilled = puzzle.cells.every((cell, index) => cell == null || (nextFilled[index] ?? "") !== "");
      if (allFilled) toast.info("Every cell is filled — some letters still need another look.", { duration: 2600 });
    }
    const nextCellIndex = crosswordStepCell(clue, cell, 1);
    if (nextCellIndex >= 0) selectActiveCell(nextCellIndex);
  };

  const eraseLetter = () => {
    const current = activeGameRef.current;
    const cell = activeCellRef.current;
    if (!current || !puzzle || runFinished || pausedRef.current || cell == null) return;
    let target = cell;
    const nextFilled = current.filled.slice();
    if ((nextFilled[target] ?? "") === "") {
      const clue = activeClueIdRef.current != null ? puzzle.clues.find((item) => item.id === activeClueIdRef.current) ?? null : null;
      if (!clue) return;
      const prev = crosswordStepCell(clue, target, -1);
      if (prev < 0) return;
      target = prev;
      selectActiveCell(prev);
    }
    if ((nextFilled[target] ?? "") === "") return;
    sounds.click();
    const snapshot: Snapshot = { filled: current.filled.slice(), moves: current.moves };
    nextFilled[target] = "";
    commitGame({
      ...current,
      filled: nextFilled,
      history: [...current.history.slice(-99), snapshot],
    });
    setHintCells([]);
  };

  const moveSelection = (dr: number, dc: number) => {
    const current = activeGameRef.current;
    const cell = activeCellRef.current;
    if (!current || !puzzle || runFinished || pausedRef.current) return;
    if (cell == null) {
      chooseClue(puzzle.clues[0]);
      return;
    }
    const size = puzzle.size;
    const row = Math.floor(cell / size);
    const col = cell % size;
    const nr = row + dr;
    const nc = col + dc;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) return;
    const index = nr * size + nc;
    if (puzzle.cells[index] == null) return;
    const clues = crosswordCluesForCell(puzzle, index);
    selectActiveCell(index);
    const wantedDirection = dr !== 0 ? "down" : "across";
    const preferred = clues.find((clue) => clue.direction === wantedDirection);
    const currentClueId = activeClueIdRef.current;
    if (preferred) selectActiveClue(preferred.id);
    else if (!clues.some((clue) => clue.id === currentClueId)) selectActiveClue(clues[0]?.id ?? null);
    focusInput();
  };

  const toggleDirection = () => {
    const cell = activeCellRef.current;
    if (!puzzle || cell == null) return;
    const clues = crosswordCluesForCell(puzzle, cell);
    if (clues.length < 2) return;
    const next = clues.find((clue) => clue.id !== activeClueIdRef.current) ?? clues[0];
    sounds.click();
    selectActiveClue(next.id);
  };

  const cycleClue = (delta: number) => {
    if (!puzzle || puzzle.clues.length === 0) return;
    const index = puzzle.clues.findIndex((clue) => clue.id === activeClueIdRef.current);
    const next = puzzle.clues[(index + delta + puzzle.clues.length) % puzzle.clues.length];
    chooseClue(next);
  };

  const undoMove = () => {
    const current = activeGameRef.current;
    if (!current || runFinished || pausedRef.current || current.history.length === 0) return;
    sounds.click();
    const last = current.history[current.history.length - 1];
    commitGame({
      ...current,
      filled: last.filled,
      moves: last.moves,
      history: current.history.slice(0, -1),
    });
    setHintCells([]);
    focusInput();
  };

  const resetBoard = () => {
    const current = activeGameRef.current;
    if (!current || !puzzle || runFinished || pausedRef.current) return;
    sounds.click();
    commitGame({
      ...current,
      filled: new Array(puzzle.size * puzzle.size).fill(""),
      moves: 0,
      history: [],
    });
    selectActiveClue(puzzle.clues[0]?.id ?? null);
    selectActiveCell(puzzle.clues[0]?.cells[0] ?? null);
    setHintCells([]);
    focusInput();
  };

  const togglePause = () => {
    setPaused((p) => !p);
    if (!paused) setHintCells([]);
  };

  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = activeGameRef.current;
    if (!current || !puzzle || runFinished || pausedRef.current) return;
    const hint = crosswordFindHint(puzzle, current.filled, activeClueIdRef.current);
    if (!hint) return;
    sounds.note();
    setStarted(true);
    const nextFilled = current.filled.slice();
    nextFilled[hint.cellIndex] = hint.letter;
    const snapshot: Snapshot = { filled: current.filled.slice(), moves: current.moves };
    const next: SavedGame = {
      ...current,
      filled: nextFilled,
      history: [...current.history.slice(-99), snapshot],
      hintsUsed: (current.hintsUsed ?? 0) + 1,
    };
    commitGame(next);
    selectActiveClue(hint.clueId);
    selectActiveCell(hint.cellIndex);
    setHintCells([hint.cellIndex]);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintCells([]), 3500);
    if (crosswordIsSolved(puzzle, nextFilled)) {
      if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
      winTimerRef.current = window.setTimeout(() => finishRound(next, true), 350);
    }
  }, [finishRound, puzzle, runFinished, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);

  const startGame = (level: CrosswordDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const freshPuzzle = generateCrossword(level, boardSeed);
    const count = CROSSWORD_LEVELS[level].size * CROSSWORD_LEVELS[level].size;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      filled: new Array(count).fill(""),
      moves: 0, history: [], elapsed: 0, savedAt, hintsUsed: 0,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    commitGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false);
    setElapsed(0); setChallengeResult(null); setHintCells([]); finishedRef.current = false;
    selectActiveClue(freshPuzzle.clues[0]?.id ?? null);
    selectActiveCell(freshPuzzle.clues[0]?.cells[0] ?? null);
    setLocation(dailyDate
      ? `/crossword?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/crossword?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/crossword?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/crossword-games", {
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
    const requestedDifficulty = query.get("difficulty") as CrosswordDifficulty | null;
    const dailyDate = query.get("dailyDate");
    const challengeIdRaw = Number(query.get("challengeId"));
    const isShared = Boolean(dailyDate) || (Number.isInteger(challengeIdRaw) && challengeIdRaw > 0);
    const requestedValid = requestedDifficulty && CROSSWORD_LEVELS[requestedDifficulty] ? requestedDifficulty : null;
    const level = requestedValid && (isShared || availableDifficulties.includes(requestedValid))
      ? requestedValid
      : availableDifficulties[0] ?? CROSSWORD_DIFFICULTIES[0];
    if (!level) return;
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
        const detail = await customFetch<CrosswordChallengeResult>(`/api/crossword-challenges/${game.challengeId}`);
        if (cancelled) return;
        setChallengeResult(detail);
        if (detail.status !== "completed") timer = setTimeout(refresh, 5000);
      } catch { if (!cancelled) timer = setTimeout(refresh, 5000); }
    };
    void refresh();
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runFinished, game?.challengeId]);

  React.useEffect(() => {
    if (!game || !puzzle || runFinished) return;
    const current = activeGameRef.current;
    if (!current) return;
    if (puzzle.clues.some((clue) => clue.id === activeClueIdRef.current)) return;
    selectActiveClue(puzzle.clues[0]?.id ?? null);
    selectActiveCell(puzzle.clues[0]?.cells[0] ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle, runFinished]);

  const fmt = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  const shareResult = async () => {
    if (!game || !puzzle) return;
    const url = appShareUrlForPath("/crossword");
    const cfg = CROSSWORD_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const won = crosswordIsSolved(puzzle, game.filled);
    const solved = crosswordSolvedWords(puzzle, game.filled);
    const finalScore = crosswordPoints(game.difficulty, elapsed, game.moves, won, crosswordProgress(puzzle, game.filled));
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🧩 ${cfg.label} Crossword: ${won ? "puzzle solved!" : `${solved}/${puzzle.wordCount} words solved`} in ${fmt(elapsed)} with ${game.moves} moves · Score ${finalScore.toLocaleString()}`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Crossword result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#b45309",
        filename: "crossword-result.png",
      });
      if (result === "downloaded") toast.success("Result link copied — paste it into your message!", { duration: 3000 });
    } catch {
      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        toast.success("Sharing didn't complete. Text copied — paste it into your message.", { duration: 3500 });
      } catch { /* silent */ }
    }
  };

  const handleInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const letter = event.target.value.replace(/[^a-zA-Z]/g, "").slice(-1).toUpperCase();
    if (letter) applyLetter(letter);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      eraseLetter();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveSelection(0, -1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveSelection(0, 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveSelection(-1, 0);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      moveSelection(1, 0);
    } else if (event.key === "Tab") {
      event.preventDefault();
      cycleClue(event.shiftKey ? -1 : 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleDirection();
    }
  };

  const finished = Boolean(game && runFinished);

  if (finished && game && puzzle) {
    const cfg = CROSSWORD_LEVELS[game.difficulty];
    const won = crosswordIsSolved(puzzle, game.filled);
    const solved = crosswordSolvedWords(puzzle, game.filled);
    const totalWords = puzzle.wordCount;
    const parMoves = CROSSWORD_PAR_MOVES[game.difficulty];
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🧩"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Crossword" : "Crossword"} {won ? "complete" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Puzzle solved!" : "Puzzle ended"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {fmt(elapsed)} · {game.moves.toLocaleString()} moves · {solved}/{totalWords} words solved</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=crossword")}><Trophy className="h-4 w-4"/> Return to Crossword challenge</Button>
          : <Button className="w-full gap-2" onClick={() => game.dailyDate ? startGame(game.difficulty, game.dailyDate, game.seed) : startGame(game.difficulty)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = CROSSWORD_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-amber-500 bg-amber-50 dark:bg-amber-950/30" : "border-border hover:border-amber-300 hover:bg-amber-50/60 dark:hover:bg-amber-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.description}</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/crossword-daily-challenge" hrefFor={(c) => `/crossword?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/crossword-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/crossword")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=crossword")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Move, label: "Moves", value: `${game.moves.toLocaleString()}` },
          { icon: Zap, label: "Par moves", value: `${parMoves}` },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-amber-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-amber-200 bg-card p-4 text-center dark:border-amber-800" aria-live="polite">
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

  const cfg = game ? CROSSWORD_LEVELS[game.difficulty] : null;
  const totalCells = puzzle ? crosswordTotalCells(puzzle) : 0;
  const filledCount = game ? game.filled.filter((letter) => letter !== "").length : 0;
  const solvedWords = puzzle && game ? crosswordSolvedWords(puzzle, game.filled) : 0;
  const progressPct = totalCells > 0 ? Math.round((filledCount / totalCells) * 100) : 0;
  const acrossClues = puzzle ? puzzle.clues.filter((clue) => clue.direction === "across") : [];
  const downClues = puzzle ? puzzle.clues.filter((clue) => clue.direction === "down") : [];

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-5xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Crossword"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Fill the grid from across and down clues"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => {
        if (game) {
          setGame(null);
        } else {
          setLocation("/");
        }
      }}
      gameId={"crossword"}
      className="border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-orange-50 shadow-amber-500/10 dark:border-amber-800/60 dark:from-amber-950/60 dark:via-card dark:to-orange-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/crossword?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-amber-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-amber-50 dark:border-amber-800/50 dark:hover:bg-amber-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-amber-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-amber-700 dark:text-amber-300">Resume Crossword</span><span className="block text-xs text-muted-foreground">{CROSSWORD_LEVELS[saved.difficulty].label} · {saved.moves} moves · {saved.filled.filter(Boolean).length} letters filled</span></span><span className="text-lg text-amber-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-amber-200/80 bg-gradient-to-br from-white via-amber-50 to-orange-50 p-3 shadow-xl shadow-amber-500/10 dark:border-amber-800/50 dark:from-card dark:via-amber-950/35 dark:to-orange-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-amber-300/25 blur-2xl dark:bg-amber-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-amber-200/70 bg-white/65 px-3 py-3 dark:border-amber-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="crossword" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to solve?</h2><p className="text-xs leading-relaxed text-muted-foreground">Read the across and down clues and type letters into the numbered grid. Every game deals a fresh word list and layout.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-amber-200/70 bg-white/70 p-1 sm:grid dark:border-amber-800/50 dark:bg-slate-950/30">
                {["C", "R", "O", "S", "S", ""].map((letter, index) => <span key={index} className={`grid h-5 w-5 place-items-center rounded-md text-[11px] font-black ${letter ? "bg-amber-100 text-amber-800" : "bg-slate-800"}`}>{letter}</span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = CROSSWORD_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[82px] sm:min-h-[100px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md active:scale-[0.98] dark:border-amber-800/60 dark:from-amber-950/45 dark:to-orange-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-amber-500/10 text-amber-600 group-hover:bg-amber-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.description}</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=crossword")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-amber-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-amber-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/crossword")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-amber-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-amber-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/crossword-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-amber-100 dark:border-amber-800/40 dark:bg-amber-950/40 dark:hover:bg-amber-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Crossword</span><span className="block text-xs text-muted-foreground">One shared puzzle each day</span></span>
            <span className="text-amber-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"crossword"}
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
            id="crossword-guidance"
            title="More Crossword guidance"
            className="rounded-2xl border border-amber-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Crossword</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Every puzzle is a crisscross grid of numbered cells. Click a clue or a cell, type letters with
                  your keyboard or on-screen keyboard, and move around with the arrow keys. Across clues read
                  left-to-right and down clues read top-to-bottom; Hard and Expert add right-to-left (←) and
                  bottom-to-top (↑) entries marked beside the clue.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Start with words that cross</h3>
                  <p className="mt-1">Long answers share letters with several shorter ones. Filling a word you are confident about gives you letters for crossing clues and breaks the grid open.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Watch the direction arrows</h3>
                  <p className="mt-1">On Hard and Expert, a word marked ← starts at its number and runs left, while ↑ runs upward. Always type in the reading order shown by the clue, starting from the numbered cell.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Use crossings to check letters</h3>
                  <p className="mt-1">When two answers disagree on a shared cell, one of them is wrong. Re-read both clues, erase the letter, and try the alternative that fits the crossing.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Save hints for a stubborn corner</h3>
                  <p className="mt-1">Each game includes free hints that reveal a letter in the active word. Finish cleanly for maximum points, XP, and gems — undo is available for every entry.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : puzzle ? <section className="flex flex-col rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          <input
            ref={inputRef}
            type="text"
            value=""
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            disabled={paused || runFinished}
            aria-label="Crossword letter input"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0"
          />
          {activeClue && <div className="order-2 mb-2 hidden flex-wrap items-center justify-center gap-2 text-center sm:order-1 sm:flex">
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{clueDirectionText(activeClue)} · {activeClue.number}</span>
            <span className="text-sm font-medium text-foreground">{activeClue.clue} <span className="text-muted-foreground">({activeClue.length})</span></span>
          </div>}

          <div className="relative order-1 mx-auto w-full max-w-[600px] sm:order-2">
            <div className="rounded-2xl bg-gradient-to-br from-amber-100 via-orange-50 to-amber-100 p-2 shadow-inner dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 sm:p-4">
              <div
                className="relative mx-auto grid w-full touch-manipulation select-none gap-[2px] rounded-xl bg-slate-300 p-[2px] dark:bg-slate-700"
                style={{ gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))` }}
                role="application"
                aria-label="Crossword grid"
              >
                {Array.from({ length: puzzle.size * puzzle.size }, (_, index) => {
                  const solution = puzzle.cells[index];
                  const blocked = solution == null;
                  if (blocked) return <div key={index} aria-hidden="true" className="aspect-square rounded-[2px] bg-slate-800 dark:bg-slate-950" />;
                  const letter = game.filled[index] ?? "";
                  const isActive = activeCell === index;
                  const inWord = activeClue ? activeClue.cells.includes(index) : false;
                  const isHint = hintCells.includes(index);
                  const number = cellNumbers.get(index);
                  return <button
                    key={index}
                    type="button"
                    disabled={paused || runFinished}
                    onClick={() => tapCell(index)}
                    aria-label={`${number ? `Clue ${number} ` : ""}cell row ${Math.floor(index / puzzle.size) + 1} column ${(index % puzzle.size) + 1}${letter ? `, ${letter}` : ", empty"}`}
                    className={`relative grid aspect-square place-items-center rounded-[3px] border transition-colors ${inWord ? "border-amber-300 bg-amber-50 dark:border-amber-700/70 dark:bg-amber-950/40" : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900"} ${isActive ? "z-10 border-amber-500 ring-2 ring-inset ring-amber-500" : ""} ${isHint ? "animate-pulse ring-2 ring-emerald-400 ring-offset-1" : ""}`}
                  >
                    {number != null && <span className="pointer-events-none absolute left-[2px] top-[1px] text-[clamp(7px,1.5vw,10px)] font-bold leading-none text-slate-500 dark:text-slate-400">{number}</span>}
                    <span className={`pointer-events-none text-[clamp(12px,3.4vw,24px)] font-bold leading-none ${isActive ? "text-amber-800 dark:text-amber-200" : "text-slate-900 dark:text-slate-50"}`}>{letter}</span>
                  </button>;
                })}
              </div>
            </div>
            {paused && (
              <div className="absolute inset-0 grid place-items-center rounded-2xl bg-slate-950/70 text-white backdrop-blur-sm">
                <div className="text-center"><Pause className="mx-auto h-8 w-8" /><p className="mt-2 text-sm font-semibold">Paused</p></div>
              </div>
            )}
          </div>

          {activeClue && <div className="order-2 mb-3 flex flex-wrap items-center justify-center gap-2 text-center sm:hidden">
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">{clueDirectionText(activeClue)} · {activeClue.number}</span>
            <span className="text-sm font-medium text-foreground">{activeClue.clue} <span className="text-muted-foreground">({activeClue.length})</span></span>
          </div>}

          <div className="order-4 mx-auto mt-3 h-1.5 w-full max-w-[600px] overflow-hidden rounded-full bg-muted sm:order-3" aria-hidden="true">
            <div className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-500 transition-all" style={{ width: `${progressPct}%` }} />
          </div>

          <GameStatsBar
            accent="amber"
            className="order-5 mt-2 flex-wrap justify-center sm:order-4"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: game.moves, suffix: "moves" },
              { key: "words", icon: Check, value: `${solvedWords}/${puzzle.wordCount}`, suffix: "words" },
              { key: "filled", icon: Zap, value: `${filledCount}/${totalCells}`, suffix: "letters" },
            ]}
          >
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={game.history.length === 0} onClick={undoMove} aria-label="Undo entry"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={togglePause} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={resetBoard} aria-label="Reset puzzle" title="Clear the grid"><RotateCcw className="h-4 w-4" /></Button>
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as CrosswordDifficulty)} className="h-8 shrink-0 rounded-lg border border-amber-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-amber-400 dark:border-amber-800">
                {availableDifficulties.map((id) => { const l = CROSSWORD_LEVELS[id]; return <option key={id} value={id}>{l.label}</option>; })}
              </select>
            ) : null}
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>

          <p className="order-6 mt-2 text-center text-[11px] text-muted-foreground sm:order-6">
            {paused
              ? "Puzzle paused — resume when ready"
              : `Type letters · Arrow keys move · Tab next clue · Space switches direction · Backspace erases · ${totalCells - filledCount} cells left`}
          </p>

          <div className="order-3 mt-4 grid gap-3 sm:order-7 sm:grid-cols-2">
            {([
              { title: "Across", clues: acrossClues, reversedHint: "Hard & Expert also include right-to-left ← entries" },
              { title: "Down", clues: downClues, reversedHint: "Hard & Expert also include bottom-to-top ↑ entries" },
            ] as const).map((group) => (
              <section key={group.title} className="min-w-0 rounded-xl border border-border bg-background/60 p-2.5">
                <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-1 px-1">
                  <h2 className="text-sm font-black uppercase tracking-wide text-amber-700 dark:text-amber-300">{group.title}</h2>
                  <span className="text-[10px] text-muted-foreground">{group.clues.length} clues{cfg?.allowReverse ? ` · ${group.reversedHint}` : ""}</span>
                </div>
                <div className="space-y-1">
                  {group.clues.map((clue) => {
                    const solved = crosswordClueSolved(clue, game.filled);
                    const isActive = clue.id === activeClueId;
                    return <button
                      key={clue.id}
                      type="button"
                      onClick={() => chooseClue(clue)}
                      className={`flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${isActive ? "bg-amber-100 text-amber-950 dark:bg-amber-950/60 dark:text-amber-100" : "hover:bg-muted/70"} ${solved ? "opacity-60" : ""}`}
                    >
                      <span className={`mt-0.5 min-w-5 shrink-0 text-xs font-bold tabular-nums ${isActive ? "text-amber-800 dark:text-amber-200" : "text-muted-foreground"}`}>{clue.number}.</span>
                      <span className={`min-w-0 flex-1 ${solved ? "line-through decoration-1" : ""}`}>
                        {clue.reversed && <span className="mr-1 inline-block rounded bg-amber-200 px-1 text-[10px] font-black text-amber-900 align-middle" title={clue.direction === "across" ? "Right to left" : "Bottom to top"}>{clue.direction === "across" ? "←" : "↑"}</span>}
                        {clue.clue} <span className="text-xs text-muted-foreground">({clue.length})</span>
                      </span>
                      {solved && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />}
                    </button>;
                  })}
                </div>
              </section>
            ))}
          </div>

        </section> : null}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this puzzle?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.moves ?? 0} moves, {solvedWords} of {puzzle?.wordCount ?? 0} words solved) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="end-run-actions flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep solving</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-amber-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Fill every white cell in the crossword grid with the answer to its across or down clue.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy (7×7, 5 words), Medium (9×9, 8 words), Hard (11×11, 11 words), or Expert (13×13, 15 words).",
              "Across clues read left-to-right and down clues read top-to-bottom. Hard and Expert also include right-to-left (←) and bottom-to-top (↑) words, marked beside the clue. Type those answers starting from the numbered cell in the direction shown.",
              "Click a clue to jump to its first empty cell, or click any cell to type. Click the active cell again (or press Enter/Space) to switch between crossing clues.",
              "Every game generates a new set of words, clues, and grid layout from its seed — daily and duel puzzles share the same seed for a fair comparison.",
              "Each letter you enter counts as one move. Ranked points use the unified level model — a level base scaled by puzzle effort and par time, then a 0.60×–1.20× curve where speed and move efficiency each add at most 10% and puzzle completion sets progress; solving every word awards the full result plus XP and 💎 gems. Ending early scores 25% × progress (0 with none), with a 10-point floor for any positive score.",
              "Erase letters with Backspace/Delete, undo any entry, or use a hint to reveal a letter in the active word. End run early to save partial progress.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-500/10 text-xs font-bold text-amber-700 dark:text-amber-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Words are checked as complete answers: a word turns green when all its letters match. Fill every cell correctly to finish the puzzle.</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-amber-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Tap a cell", "Selects it and opens the keyboard so you can type a letter"],
                ["Tap active cell again", "Switches between across and down at a crossing"],
                ["Tap a clue", "Jumps to that word and highlights its cells"],
                ["Hint button", "Reveals a letter in the active word"],
                ["Undo button", "Reverses your last letter entry or erase"],
                ["Reset button", "Clears the grid for the same puzzle"],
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
                ["A–Z", "Enter a letter and advance along the active word"],
                ["Backspace / Delete", "Erase the current or previous letter"],
                ["Arrow keys", "Move between cells and follow that direction's clue"],
                ["Enter or Space", "Switch between across and down at a crossing"],
                ["Tab / Shift+Tab", "Jump to the next or previous clue"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-amber-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Crosswords grew out of word squares and early newspaper puzzles at the start of
            the twentieth century, and quickly became a daily ritual built around numbered
            cells, short definitions, and intersecting answers.
          </p>
          <p>
            A good crossword is a conversation between clues: every confident answer hands
            you letters that unlock crossing words. This version keeps the classic crisscross
            layout and adds a twist for harder levels — reversed entries that read right to
            left or bottom to top, marked with ← and ↑ beside the clue.
          </p>
          <p>
            Every game pours a fresh set of words, clues, and grid shapes into the board, so
            practice never repeats the same layout. Daily challenges and friend duels share a
            seed, making speed and clue-reading the deciding factors.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
