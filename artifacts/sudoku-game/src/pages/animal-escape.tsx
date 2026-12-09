import React from "react";
import { useLocation, useSearch } from "wouter";
import { ArrowUpFromLine, Ban, BookOpen, PawPrint, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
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
  createAnimalEscapeGame, parseAnimalEscapeGame, animalEscapeScore, serializeAnimalEscapeGame,
  applyAnimalEscapeMove, undoAnimalEscapeMove, canSlideTo, canExit, slideTargets,
  animalsRemaining, liftAnimalEscapePiece, suggestAnimalEscapeMove,
  ANIMAL_ESCAPE_LEVELS, ANIMAL_ESCAPE_ANIMALS, ANIMAL_ESCAPE_DIFFICULTIES,
  type AnimalEscapeDifficulty, type AnimalEscapeGameState, type AnimalEscapePiece, type AnimalEscapeHintMove,
  animalEscapeProgress,
} from "@/lib/animal-escape";
import { recordAnimalEscapeCompletion } from "@/lib/animal-escape-stats";
import { useInterstitialAfterGame } from "@/lib/interstitial-ads";
import { useRewardedInterstitialTip } from "@/lib/rewarded-interstitial-tips";
import { Button } from "@/components/ui/button";
import { GameCover } from "@/components/game-cover";

import { GamePageHeader } from "@/components/game-page-header";
import { GameSoundToggle } from "@/components/game-sound-toggle";
import { HintButton } from "@/components/hint-button";
import { useGameHint } from "@/lib/game-hints";
import { DailyChallengePlayNav } from "@/components/daily-challenge-play-nav";
import { LevelTierIcon } from "@/components/level-tier-icon";
import { ChallengeFriendButton } from "@/components/challenge-friend-button";

const SAVE_KEY = "brain-games-animal-escape-session";
const ANIMAL_CHOICE_KEY = "brain-games-animal-escape-animal";

type AnimalEscapeReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type AnimalEscapeChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: AnimalEscapeDifficulty;
  seed: number;
  state: AnimalEscapeGameState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
  hintsUsed?: number;
  liftCredits?: number;
};

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Omit<SavedGame, "state"> & { state?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !ANIMAL_ESCAPE_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseAnimalEscapeGame(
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
      liftCredits: Number.isFinite(raw.liftCredits) ? Math.max(0, Math.floor(raw.liftCredits as number)) : 1,
    };
  } catch { return null; }
}

/** True when no animal can slide or exit — the run is deadlocked. */
function animalEscapeDeadlocked(pieces: AnimalEscapePiece[], size: number): boolean {
  const active = pieces.filter((p) => !p.exited);
  if (active.length === 0) return false;
  return !active.some((p) =>
    canExit(pieces, size, p.id) || slideTargets(pieces, size, p.id).length > 0,
  );
}

/** Candidate anchor positions for a tapped cell, best first. */
function anchorsForTap(piece: AnimalEscapePiece, size: number, row: number, col: number): number[] {
  if (piece.orientation === "h") {
    if (row !== piece.row) return [];
    const out: number[] = [];
    for (let p = col - piece.length + 1; p <= col; p++) {
      if (p >= 0 && p <= size - piece.length) out.push(p);
    }
    // Prefer the anchor closest to the piece's current position.
    out.sort((a, b) => Math.abs(a - piece.col) - Math.abs(b - piece.col));
    return out;
  }
  if (col !== piece.col) return [];
  const out: number[] = [];
  for (let p = row - piece.length + 1; p <= row; p++) {
    if (p >= 0 && p <= size - piece.length) out.push(p);
  }
  out.sort((a, b) => Math.abs(a - piece.row) - Math.abs(b - piece.row));
  return out;
}

export default function AnimalEscapePage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = ANIMAL_ESCAPE_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? ANIMAL_ESCAPE_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? ANIMAL_ESCAPE_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<AnimalEscapeReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<AnimalEscapeChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [selectedPiece, setSelectedPiece] = React.useState<number | null>(null);
  const [animalChoice, setAnimalChoice] = React.useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(ANIMAL_CHOICE_KEY));
      return Number.isInteger(saved) && saved >= 0 ? saved % ANIMAL_ESCAPE_ANIMALS.length : 0;
    } catch { return 0; }
  });
  const chooseAnimal = (index: number) => {
    const next = ((index % ANIMAL_ESCAPE_ANIMALS.length) + ANIMAL_ESCAPE_ANIMALS.length) % ANIMAL_ESCAPE_ANIMALS.length;
    setAnimalChoice(next);
    try { localStorage.setItem(ANIMAL_CHOICE_KEY, String(next)); } catch { /* Storage is optional. */ }
  };
  // Animals that just escaped — kept rendered briefly so they can run off-board.
  const [exitingPieces, setExitingPieces] = React.useState<{ id: number; piece: AnimalEscapePiece; arrow: "right" | "left" | "up" | "down"; go: boolean }[]>([]);
  // Animals being airlifted out during a deadlock rescue — rendered rising up.
  const [liftingPieces, setLiftingPieces] = React.useState<{ id: number; piece: AnimalEscapePiece; go: boolean }[]>([]);
  const [liftMode, setLiftMode] = React.useState(false);
  const liftAd = useRewardedInterstitialTip();
  const [hintMove, setHintMove] = React.useState<AnimalEscapeHintMove | null>(null);
  const hintTimerRef = React.useRef<number | null>(null);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<AnimalEscapeGameState | null>(null);
  const selectedRef = React.useRef<number | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;

  usePageMeta({
    title: "Animal Escape Game | Play Brain Games",
    description: "Slide animals along their lanes — each can only move the way its arrow points. Clear the lane ahead and it escapes in one tap. A unidirectional animal escape puzzle with four difficulty levels, daily challenges, and duels.",
    path: "/animal-escape",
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
    selectedRef.current = selectedPiece;
  }, [selectedPiece]);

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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeAnimalEscapeGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => { if (winTimerRef.current) window.clearTimeout(winTimerRef.current); }, []);

  const finishRound = React.useCallback((finalState: AnimalEscapeGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = animalEscapeScore(current.difficulty, elapsedRef.current, finalState.moves);
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setSelectedPiece(null);
    if (won) {
      setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3200);
    }
    const level = ANIMAL_ESCAPE_LEVELS[current.difficulty];
    recordAnimalEscapeCompletion(profileId, current.difficulty, level.animals, finalState.moves, elapsedRef.current, score, won);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated, elapsedRef.current, score, won);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const endRunEarly = () => {
    if (!game || finishedRef.current) return;
    setEndConfirm(false);
    const current = stateRef.current;
    if (current) finishRound(current);
  };

  const slidePiece = (pieceId: number, position: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    if (!canSlideTo(current.pieces, current.size, pieceId, position)) return;
    setStarted(true);
    const next = applyAnimalEscapeMove(current, { type: "slide", pieceId, position });
    if (!next) return;
    sounds.click();
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    if (next.won) {
      sounds.note();
      winTimerRef.current = window.setTimeout(() => finishRound(next), 700);
    }
  };

  const exitPiece = (pieceId: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    if (!canExit(current.pieces, current.size, pieceId)) return;
    setStarted(true);
    const next = applyAnimalEscapeMove(current, { type: "exit", pieceId });
    if (!next) return;
    sounds.note();
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    setSelectedPiece(null);
    const gone = current.pieces.find((c) => c.id === pieceId);
    if (gone) {
      const gh = gone.orientation === "h";
      const arrow = (gh ? (gone.dir === 1 ? "right" : "left") : (gone.dir === 1 ? "down" : "up")) as "right" | "left" | "up" | "down";
      setExitingPieces((prev) => [...prev, { id: gone.id, piece: gone, arrow, go: false }]);
      window.setTimeout(() => setExitingPieces((prev) => prev.map((g) => (g.id === gone.id ? { ...g, go: true } : g))), 30);
      window.setTimeout(() => setExitingPieces((prev) => prev.filter((g) => g.id !== gone.id)), 2550);
    }
    if (next.won) {
      winTimerRef.current = window.setTimeout(() => finishRound(next), 700);
    }
  };

  const tapCell = (row: number, col: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    const sel = selectedRef.current;
    if (sel === null) return;
    const piece = current.pieces.find((c) => c.id === sel);
    if (!piece || piece.exited) { setSelectedPiece(null); return; }
    const targets = new Set(slideTargets(current.pieces, current.size, sel));
    // Aim by the leading edge: the anchor that puts the piece's front (the
    // side its arrow points to) on the tapped cell.
    const h = piece.orientation === "h";
    const desired = h
      ? (piece.dir === 1 ? col - piece.length + 1 : col)
      : (piece.dir === 1 ? row - piece.length + 1 : row);
    const candidates = anchorsForTap(piece, current.size, row, col).filter((p) => targets.has(p));
    const pick = candidates.includes(desired)
      ? desired
      : candidates.sort((a, b) => Math.abs(a - desired) - Math.abs(b - desired))[0];
    if (pick !== undefined) {
      slidePiece(sel, pick);
      setSelectedPiece(null);
      return;
    }
    // Tapping a non-target cell keeps the piece selected.
  };

  const tapPiece = (piece: AnimalEscapePiece) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || piece.exited) return;
    // Lift mode: any tap lifts the animal off the board (deadlock rescue or
    // a spare "life" when the player is unsure of the next move).
    if (liftMode) {
      liftPiece(piece);
      return;
    }
    // First tap: if the lane ahead is clear the animal escapes immediately.
    if (canExit(current.pieces, current.size, piece.id)) {
      exitPiece(piece.id);
      return;
    }
    if (selectedRef.current === piece.id) {
      setSelectedPiece(null);
      return;
    }
    setStarted(true);
    setSelectedPiece(piece.id);
    sounds.click();
  };

  // Lift any animal off the board. First lift per game is free; each extra
  // lift costs one rewarded ad. Works any time — especially handy when
  // deadlocked or unsure of the next move.
  const liftPiece = (piece: AnimalEscapePiece) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || piece.exited) return;
    if ((game.liftCredits ?? 0) <= 0) { setLiftMode(false); return; }
    const next = liftAnimalEscapePiece(current, piece.id);
    if (!next) return;
    sounds.note();
    stateRef.current = next;
    setGame((g) => (g ? { ...g, state: next, liftCredits: Math.max(0, (g.liftCredits ?? 1) - 1) } : g));
    setLiftMode(false);
    setSelectedPiece(null);
    setLiftingPieces((prev) => [...prev, { id: piece.id, piece, go: false }]);
    window.setTimeout(() => setLiftingPieces((prev) => prev.map((g) => (g.id === piece.id ? { ...g, go: true } : g))), 30);
    window.setTimeout(() => setLiftingPieces((prev) => prev.filter((g) => g.id !== piece.id)), 1400);
    if (next.won) {
      winTimerRef.current = window.setTimeout(() => finishRound(next), 700);
    }
  };

  const requestLift = () => {
    if (!game || runFinished || paused || game.state.won || liftMode) return;
    sounds.click();
    setSelectedPiece(null);
    if ((game.liftCredits ?? 0) > 0) {
      setLiftMode(true);
      return;
    }
    if (!liftAd.isEnabled) return;
    void liftAd.showAdForExtraTip(() => {
      setGame((g) => (g ? { ...g, liftCredits: (g.liftCredits ?? 0) + 1 } : g));
      setLiftMode(true);
    }, "Lift unlocked — tap any animal to lift it off!");
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || current.history.length === 0) return;
    sounds.click();
    const next = undoAnimalEscapeMove(current);
    if (!next) return;
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    sounds.click();
    const fresh = createAnimalEscapeGame(current.difficulty, current.seed);
    stateRef.current = fresh;
    setSelectedPiece(null);
    setGame((g) => g ? { ...g, state: fresh } : g);
  };

  // Hint: solver picks an animal (and slide target or exit) on a known solution.
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = activeGameRef.current;
    const state = stateRef.current;
    if (!current || !state || runFinished || paused || state.won) return;
    const move = suggestAnimalEscapeMove(state.pieces, state.size, current.seed);
    if (!move) return;
    sounds.click();
    setHintMove(move);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintMove(null), 3500);
    setGame((g) => (g ? { ...g, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
  }, [runFinished, paused, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);
  React.useEffect(() => () => { if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current); }, []);

  // Keyboard controls: digits select animals, arrows nudge selection isn't
  // needed — Z/U undo, R reset, Esc deselect.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      const digit = Number(key);
      if (Number.isInteger(digit) && digit >= 1 && digit <= 9 && stateRef.current) {
        const piece = stateRef.current.pieces[digit - 1];
        if (piece && !piece.exited) {
          event.preventDefault();
          tapPiece(piece);
        }
        return;
      }
      if (key === "z" || key === "u") {
        undoMove();
      } else if (key === "r") {
        resetBoard();
      } else if (key === "escape") {
        setSelectedPiece(null);
      } else if (key === " " || key === "p") {
        event.preventDefault();
        setPaused((p) => !p);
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
          const created = await customFetch<{ id: number }>("/api/animal-escape-games", {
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
      let result: AnimalEscapeReward;
      try {
        result = await customFetch<AnimalEscapeReward>(`/api/animal-escape-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: animalEscapeProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/animal-escape-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["animal-escape-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Animal Escape] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: AnimalEscapeDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createAnimalEscapeGame(level, boardSeed),
      elapsed: 0, savedAt, liftCredits: 1,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false); setSelectedPiece(null); setExitingPieces([]); setLiftingPieces([]); setLiftMode(false);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/animal-escape?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/animal-escape?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/animal-escape?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/animal-escape-games", {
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
    const requestedDifficulty = query.get("difficulty") as AnimalEscapeDifficulty | null;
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
        const detail = await customFetch<AnimalEscapeChallengeResult>(`/api/animal-escape-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/animal-escape");
    const cfg = ANIMAL_ESCAPE_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🐾 ${cfg.label} Animal Escape: ${game.state.won ? "all animals escaped!" : "gave up"} in ${fmt(elapsed)} with ${game.state.moves} moves!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Animal Escape result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#e11d48",
        filename: "animal-escape-result.png",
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
    const cfg = ANIMAL_ESCAPE_LEVELS[game.difficulty];
    const won = game.state.won;
    const finalScore = animalEscapeScore(game.difficulty, elapsed, game.state.moves);
    const clearedCount = game.state.pieces.filter((c) => c.exited).length;
    return <main className="mx-auto w-full max-w-lg space-y-4 px-3 py-5 sm:px-6 sm:py-8">
      {showConfetti && <Confetti />}
      <section className={`relative isolate overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-center text-white shadow-xl sm:p-6 ${won ? "from-amber-500 via-orange-500 to-orange-600 shadow-amber-500/20" : "from-slate-600 via-slate-700 to-slate-800 shadow-slate-500/20"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🐾"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/75">{game.dailyDate ? "Daily Animal Escape" : "Animal Escape"} {won ? "cleared" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "All animals escaped!" : "Run ended"}</h1>
          <p className="text-sm text-white/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} moves · {clearedCount}/{game.state.pieces.length} animals out · Score {finalScore.toLocaleString()}</p>
          {game.dailyDate && <p className="text-sm font-semibold text-white/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-amber-100">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-white">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=animal-escape")}><Trophy className="h-4 w-4"/> Return to Animal Escape challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = ANIMAL_ESCAPE_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-amber-500 bg-amber-50 dark:bg-amber-950/30" : "border-border hover:border-amber-300 hover:bg-amber-50/60 dark:hover:bg-amber-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.size}×{level.size} · {level.animals} animals</span>
            </button>;
          })}
        </div>
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/animal-escape-daily-challenge" hrefFor={(c) => `/animal-escape?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/animal-escape-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/animal-escape")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=animal-escape")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Moves", value: `${game.state.moves.toLocaleString()}` },
          { icon: LayoutGrid, label: "Score", value: finalScore.toLocaleString() },
          { icon: Zap, label: "Result", value: won ? "Cleared" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-amber-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-amber-200 bg-card p-4 text-center dark:border-amber-800" aria-live="polite">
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

  const cfg = game ? ANIMAL_ESCAPE_LEVELS[game.difficulty] : null;
  const remaining = game ? animalsRemaining(game.state) : 0;
  const totalAnimals = game ? game.state.pieces.length : 0;
  const selected = game && selectedPiece !== null ? game.state.pieces.find((c) => c.id === selectedPiece) : null;
  const chosenAnimal = ANIMAL_ESCAPE_ANIMALS[animalChoice % ANIMAL_ESCAPE_ANIMALS.length];
  // Forward-only slides can deadlock: every remaining animal blocked with no
  // exit lane and no room to move. Detect it so the player can undo, reset,
  // or spend a lift credit to airlift one animal off the board.
  const noMoves = Boolean(game && !game.state.won && animalEscapeDeadlocked(game.state.pieces, game.state.size));
  const liftCredits = game?.liftCredits ?? 0;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Animal Escape"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Free every animal"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"animal-escape"}
      className="border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-orange-50 shadow-amber-500/10 dark:border-amber-800/60 dark:from-amber-950/60 dark:via-card dark:to-orange-950/60"
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => setLocation("/animal-escape?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-amber-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-amber-50 dark:border-amber-800/50 dark:hover:bg-amber-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-amber-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-amber-700 dark:text-amber-300">Resume Animal Escape</span><span className="block text-xs text-muted-foreground">{ANIMAL_ESCAPE_LEVELS[saved.difficulty].label} · {saved.state.moves} moves</span></span><span className="text-lg text-amber-600">→</span></button> : null; })()}
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-amber-200/80 bg-gradient-to-br from-white via-amber-50 to-orange-50 p-3 shadow-xl shadow-amber-500/10 dark:border-amber-800/50 dark:from-card dark:via-amber-950/35 dark:to-orange-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-amber-300/25 blur-2xl dark:bg-amber-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-amber-200/70 bg-white/65 px-3 py-3 dark:border-amber-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="animal-escape" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to escape?</h2><p className="text-xs leading-relaxed text-muted-foreground">Pick your animal — the whole pen will be that herd. Tap one and it slides the way its arrow points; the moment its lane is clear it escapes in a single tap. Free every animal to win.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-amber-200/70 bg-white/70 p-1 sm:grid dark:border-amber-800/50 dark:bg-slate-950/30">
                {[0, 1, 2].map((i) => <span key={i} className="grid h-3 w-3 place-items-center"><PawPrint className="h-3 w-3 text-amber-500" /></span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = ANIMAL_ESCAPE_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md active:scale-[0.98] dark:border-amber-800/60 dark:from-amber-950/45 dark:to-orange-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-amber-500/10 text-amber-600 group-hover:bg-amber-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.size}×{level.size} · {level.animals} animals</span>
                </button>;
              })}
            </div>
            <p className="relative z-10 mb-2 mt-4 text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-300">Choose your animal</p>
            <div className="relative z-10 grid grid-cols-8 gap-1.5 sm:gap-2">
              {ANIMAL_ESCAPE_ANIMALS.map((animal, index) => (
                <button
                  key={animal.id}
                  type="button"
                  onClick={() => chooseAnimal(index)}
                  aria-label={`Play as ${animal.name}`}
                  aria-pressed={animalChoice === index}
                  title={animal.name}
                  className={`grid aspect-square place-items-center rounded-xl border-2 p-1 transition ${animalChoice === index ? "border-amber-500 bg-amber-100 shadow-sm dark:bg-amber-950/50" : "border-transparent hover:border-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/20"}`}
                >
                  <span className="text-2xl leading-none sm:text-3xl">{animal.emoji}</span>
                </button>
              ))}
            </div>
            <p className="relative z-10 mt-1.5 text-center text-[11px] text-muted-foreground">Every animal in the pen will be a {chosenAnimal.name} — pick your favorite herd!</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setLocation("/profile?tab=animal-escape")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-amber-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-amber-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/animal-escape")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-amber-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-amber-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/animal-escape-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-amber-100 dark:border-amber-800/40 dark:bg-amber-950/40 dark:hover:bg-amber-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Animal Escape</span><span className="block text-xs text-muted-foreground">One shared puzzle each day</span></span>
            <span className="text-amber-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"animal-escape"}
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
            id="animal-escape-guidance"
            title="More Animal Escape guidance"
            className="rounded-2xl border border-amber-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Animal Escape</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Animals are penned on a grid, each facing the way it wants to run.
                  Slide an animal forward along its lane — it can&apos;t turn or
                  back up — and when the whole lane ahead is clear, one tap sends
                  it off the board through the edge its arrow points to. Free
                  every animal to win.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Free the exit lanes first</h3>
                  <p className="mt-1">An animal can only escape through a clear lane in its arrow direction. Before moving the animal you want out, clear the pieces blocking its exit row or column.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Slide blockers aside</h3>
                  <p className="mt-1">Cornered animals rarely need to leave first — they often just need to shuffle a few cells to open a lane. Look for the piece whose move unblocks the most others.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Fewer moves, more points</h3>
                  <p className="mt-1">Score rewards clean solves — every slide counts, even long ones. Undo (Z) is free, so experiment, but try to see two or three moves ahead.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels deal everyone the identical pen — pure puzzle skill decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

          <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-amber-600" /> Rules</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>Free every animal — slide them along their lanes and send each one off through the edge its arrow points to.</p>
                <ul className="list-none space-y-2">
                  {[
                    "Choose a difficulty — Easy, Medium, Hard, or Expert.",
                    "Tap an animal, then tap a highlighted spot to slide it forward.",
                    "Animals can only move the way their arrow points — never backward, never turn.",
                    "Tap an animal whose lane ahead is clear and it escapes instantly — no extra step needed.",
                    "The round ends when every animal has escaped.",
                    "Every puzzle is solvable; undo (Z) and reset (R) are always available.",
                    "Fully stuck? Lift airlifts one animal off the board — one free per game, then one rewarded ad per lift.",
                  ].map((rule, index) => (
                    <li key={rule} className="flex gap-2">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-500/10 text-xs font-bold text-amber-700 dark:text-amber-300">{index + 1}</span>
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
                <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-amber-600" /> Controls</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div>
                  <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
                  <div className="space-y-1.5 text-muted-foreground">
                    {[
                      ["Tap an animal", "Selects it and shows where it can slide"],
                      ["Tap a highlighted spot", "Slides the animal there"],
                      ["Tap the same animal", "Deselects it"],
                      ["Escape arrow", "Sends the animal off when its lane is clear"],
                      ["Undo button", "Reverses the last move"],
                      ["Lift button", "Appears when stuck — tap an animal to airlift it off"],
                      ["Reset button", "Restores the starting pen"],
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
                      ["1 – 9", "Select a piece"],
                      ["Z or U", "Undo the last move"],
                      ["R", "Reset the pen to the start"],
                      ["Esc", "Deselect the current piece"],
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
                <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-amber-600" /> Backstory</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>
                  Animal Escape is a descendant of the classic Rush Hour
                  sliding-block puzzle, reimagined as a breakout. Animals are
                  penned on a grid, each wearing an arrow that shows the only
                  way it wants to run. Slide them forward along their lane —
                  never backward, never turning — and when the lane ahead is
                  clear, one tap sends the animal charging off the board.
                </p>
                <p>
                  The trap is that nothing turns and nothing waits. An animal
                  boxed in on all sides can&apos;t leave until its neighbors
                  move first — and sliding the wrong neighbor can seal a lane
                  for good. Experts think in escape order: which animal bolts
                  first, and what has to shuffle aside to open its run.
                </p>
                <p>
                  This version deals four pen sizes from a gentle 5×5 starter
                  to a crowded 7×7 expert scramble, a daily challenge with a
                  shared seed, head-to-head duels, and persistent stats.
                </p>
              </div>
            </DialogContent>
          </Dialog>
        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <div className="mb-2 flex flex-nowrap items-center gap-1 overflow-x-auto justify-center rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-orange-100 px-2 py-1.5 dark:border-amber-800/60 dark:from-amber-950/60 dark:via-card dark:to-orange-950/60 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3">
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as AnimalEscapeDifficulty)} className="flex h-8 shrink-0 items-center rounded-lg border border-amber-200 bg-background px-1.5 text-[11px] font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-amber-400 dark:border-amber-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{ANIMAL_ESCAPE_LEVELS[id].label}</option>)}
              </select>
            ) : null}
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button
              variant={liftMode ? "default" : "outline"}
              size="sm"
              className="h-8 shrink-0 gap-1 px-2"
              onClick={liftMode ? () => setLiftMode(false) : requestLift}
              disabled={!liftMode && (liftCredits <= 0 && !liftAd.isEnabled || liftAd.isShowingRewardedTip)}
              aria-label={liftMode ? "Cancel lift mode" : "Lift an animal off the board"}
              title={liftMode ? "Tap an animal to lift it off — click again to cancel" : liftCredits > 0 ? "Lift one animal off the board (works any time, handy when stuck)" : liftAd.isEnabled ? "Watch an ad for one more lift" : "No lifts left"}
            >
              <ArrowUpFromLine className="h-4 w-4" />
              <span className="hidden sm:inline">{liftMode ? "Cancel lift" : liftCredits > 0 ? `Lift (${liftCredits})` : liftAd.isEnabled ? (liftAd.isShowingRewardedTip ? "Ad..." : "Ad +1 lift") : "Lift"}</span>
              <span className="text-[9px] font-bold leading-none tabular-nums sm:hidden">{liftMode ? "✕" : liftCredits > 0 ? liftCredits : liftAd.isEnabled ? "Ad" : "0"}</span>
            </Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((p) => !p)}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)}><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </div>

          {noMoves && (
            <div className="mb-2 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-red-300/70 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300" role="alert">
              <span className="flex items-center gap-1.5"><Ban className="h-4 w-4 shrink-0" />{liftMode ? "Tap any animal to lift it off the board" : "No moves left — Undo or Reset, or lift an animal out"}</span>
              {liftMode ? (
                <Button variant="outline" size="sm" className="h-7 px-2 text-[11px]" onClick={() => setLiftMode(false)}>Cancel</Button>
              ) : (
                <Button
                  size="sm"
                  className="h-7 gap-1 px-2 text-[11px]"
                  onClick={requestLift}
                  disabled={liftCredits <= 0 && !liftAd.isEnabled}
                  title={liftCredits > 0 ? "Lift one animal off the board to clear the jam" : liftAd.isEnabled ? "Watch an ad for one more lift" : "No lifts left"}
                >
                  <ArrowUpFromLine className="h-3.5 w-3.5" />
                  {liftCredits > 0 ? `Lift an animal (${liftCredits})` : liftAd.isEnabled ? (liftAd.isShowingRewardedTip ? "Ad..." : "Watch ad +1 lift") : "No lifts left"}
                </Button>
              )}
            </div>
          )}

          {/* Board */}
          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-3 shadow-lg shadow-slate-900/30 sm:p-4">
              {game.state.size > 0 && (
                <div
                  className="relative aspect-square w-full select-none rounded-xl"
                  style={{
                    backgroundImage:
                      "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
                    backgroundSize: `${100 / game.state.size}% ${100 / game.state.size}%`,
                    containerType: "inline-size",
                  }}
                  role="grid"
                  aria-label="Animal escape board"
                >
                  {/* Tap targets: one per cell */}
                  {Array.from({ length: game.state.size * game.state.size }, (_, i) => {
                    const row = Math.floor(i / game.state.size);
                    const col = i % game.state.size;
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={paused || Boolean(game.state.won)}
                        onClick={() => tapCell(row, col)}
                        aria-label={`Cell ${row + 1},${col + 1}`}
                        className="absolute"
                        style={{ left: `${(col / game.state.size) * 100}%`, top: `${(row / game.state.size) * 100}%`, width: `${100 / game.state.size}%`, height: `${100 / game.state.size}%` }}
                      />
                    );
                  })}
                  {/* Highlight reachable anchors for the selected piece */}
                  {selected && !game.state.won && (() => {
                    const targets = slideTargets(game.state.pieces, game.state.size, selected.id);
                    return targets.map((pos) => {
                      const h = selected.orientation === "h";
                      const row = h ? selected.row : pos;
                      const col = h ? pos : selected.col;
                      return (
                        <span
                          key={`t-${pos}`}
                          className="pointer-events-none absolute z-10 rounded-md border-2 border-dashed border-amber-300/90 bg-amber-300/20"
                          style={{
                            left: `${(col / game.state.size) * 100}%`,
                            top: `${(row / game.state.size) * 100}%`,
                            width: `${(h ? selected.length : 1) / game.state.size * 100}%`,
                            height: `${(h ? 1 : selected.length) / game.state.size * 100}%`,
                          }}
                          aria-hidden="true"
                        />
                      );
                    });
                  })()}
                  {/* Hint target: pulse where the suggested animal should land (or exit) */}
                  {hintMove && !game.state.won && (() => {
                    const piece = game.state.pieces.find((p) => p.id === hintMove.pieceId);
                    if (!piece || piece.exited) return null;
                    const h = piece.orientation === "h";
                    if (hintMove.exited || hintMove.target === undefined) return null;
                    const row = h ? piece.row : hintMove.target;
                    const col = h ? hintMove.target : piece.col;
                    return (
                      <span
                        className="pointer-events-none absolute z-10 rounded-md border-2 border-solid border-amber-400 bg-amber-300/30 animate-pulse"
                        style={{
                          left: `${(col / game.state.size) * 100}%`,
                          top: `${(row / game.state.size) * 100}%`,
                          width: `${(h ? piece.length : 1) / game.state.size * 100}%`,
                          height: `${(h ? 1 : piece.length) / game.state.size * 100}%`,
                        }}
                        aria-hidden="true"
                      />
                    );
                  })()}
                  {/* Animals — the whole pen is the chosen herd */}
                  {game.state.pieces.map((piece) => {
                    if (piece.exited) return null;
                    const isSelected = selectedPiece === piece.id;
                    const isHinted = hintMove?.pieceId === piece.id;
                    const liftable = liftMode;
                    const h = piece.orientation === "h";
                    const arrow = h ? (piece.dir === 1 ? "right" : "left") : (piece.dir === 1 ? "down" : "up");
                    // Animal emojis face left by default — mirror for right, rotate for up/down.
                    const emojiTransform = arrow === "right" ? "scaleX(-1)" : arrow === "up" ? "rotate(90deg)" : arrow === "down" ? "rotate(270deg)" : "none";
                    // Length-3 pieces show 2 emojis centered on the two inner
                    // cell boundaries — every cell gets covered, no stretching.
                    return (
                      <button
                        key={piece.id}
                        type="button"
                        disabled={paused || Boolean(game.state.won)}
                        onClick={() => tapPiece(piece)}
                        aria-label={`${chosenAnimal.name} herd, ${piece.length} cells, wants to go ${arrow}${isSelected ? ", selected" : ""}${isHinted ? ", hinted" : ""}${liftable ? ", tap to lift" : ""}`}
                        className={`absolute z-20 transition-all duration-300 ${isHinted ? "z-30 scale-[1.08] drop-shadow-[0_0_14px_rgba(251,191,36,1)] animate-pulse" : liftable ? "z-30 scale-[1.07] drop-shadow-[0_0_14px_rgba(125,211,252,1)] animate-pulse" : isSelected ? "z-30 scale-[1.06] drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]" : "hover:scale-105 hover:drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]"} ${paused ? "opacity-80" : ""}`}
                        style={{
                          left: `${piece.col / game.state.size * 100}%`,
                          top: `${piece.row / game.state.size * 100}%`,
                          width: `${(h ? piece.length : 1) / game.state.size * 100}%`,
                          height: `${(h ? 1 : piece.length) / game.state.size * 100}%`,
                        }}
                      >
                        {/* Length-2: one centered emoji. Length-3: one emoji per cell so all 3 boxes show the animal */}
                        <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                          {piece.length === 2 ? (
                            <span
                              className="absolute left-1/2 top-1/2 grid place-items-center leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]"
                              style={{ fontSize: `calc(${100 / game.state.size}cqw)`, transform: `translate(-50%, -50%) ${emojiTransform === "none" ? "" : emojiTransform}` }}
                            >
                              {chosenAnimal.emoji}
                            </span>
                          ) : (
                            [1, 2].map((i) => (
                              <span
                                key={i}
                                className="absolute grid place-items-center leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]"
                                style={{
                                  left: h ? `${(i / 3) * 100}%` : "50%",
                                  top: h ? "50%" : `${(i / 3) * 100}%`,
                                  fontSize: `calc(${100 / game.state.size}cqw)`,
                                  transform: `translate(-50%, -50%) ${emojiTransform === "none" ? "" : emojiTransform}`,
                                }}
                              >
                                {chosenAnimal.emoji}
                              </span>
                            ))
                          )}
                          <span
                            className="absolute z-10 grid h-[38%] min-h-[14px] w-[38%] min-w-[14px] max-h-6 max-w-6 place-items-center rounded-full bg-amber-400 text-amber-950 shadow shadow-amber-500/50"
                            style={h
                              ? { bottom: "4%", left: piece.dir === 1 ? "auto" : "3%", right: piece.dir === 1 ? "3%" : "auto" }
                              : { right: "3%", top: piece.dir === 1 ? "auto" : "3%", bottom: piece.dir === 1 ? "3%" : "auto" }}
                          >
                            <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                              {arrow === "right" && <path d="M9 5l7 7-7 7" />}
                              {arrow === "left" && <path d="M15 5l-7 7 7 7" />}
                              {arrow === "down" && <path d="M5 9l7 7 7-7" />}
                              {arrow === "up" && <path d="M5 15l7-7 7 7" />}
                            </svg>
                          </span>
                        </span>
                        {isSelected && (
                          <span className="absolute -top-1 left-1/2 z-10 h-1.5 w-8 -translate-x-1/2 rounded-full bg-amber-400 shadow" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                  {/* Escaped animals — run off-board in their arrow direction */}
                  {exitingPieces.map((g) => {
                    const gp = g.piece;
                    const gh = gp.orientation === "h";
                    const gTransform = g.arrow === "right" ? "scaleX(-1)" : g.arrow === "up" ? "rotate(90deg)" : g.arrow === "down" ? "rotate(270deg)" : "none";
                    const gExit = g.arrow === "right" ? "translateX(1300%)" : g.arrow === "left" ? "translateX(-1300%)" : g.arrow === "down" ? "translateY(1300%)" : "translateY(-1300%)";
                    return (
                      <div
                        key={`exit-${g.id}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute z-30 transition-transform duration-[2400ms] ease-in"
                        style={{
                          left: `${(gp.col / game.state.size) * 100}%`,
                          top: `${(gp.row / game.state.size) * 100}%`,
                          width: `${((gh ? gp.length : 1) / game.state.size) * 100}%`,
                          height: `${((gh ? 1 : gp.length) / game.state.size) * 100}%`,
                          transform: g.go ? gExit : "translate(0, 0)",
                        }}
                      >
                        <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                          {gp.length === 2 ? (
                            <span
                              className="absolute left-1/2 top-1/2 grid place-items-center leading-none"
                              style={{ fontSize: `calc(${100 / game.state.size}cqw)`, transform: `translate(-50%, -50%) ${gTransform === "none" ? "" : gTransform}` }}
                            >
                              {chosenAnimal.emoji}
                            </span>
                          ) : (
                            [1, 2].map((i) => (
                              <span
                                key={i}
                                className="absolute grid place-items-center leading-none"
                                style={{
                                  left: gh ? `${(i / 3) * 100}%` : "50%",
                                  top: gh ? "50%" : `${(i / 3) * 100}%`,
                                  fontSize: `calc(${100 / game.state.size}cqw)`,
                                  transform: `translate(-50%, -50%) ${gTransform === "none" ? "" : gTransform}`,
                                }}
                              >
                                {chosenAnimal.emoji}
                              </span>
                            ))
                          )}
                        </span>
                      </div>
                    );
                  })}
                  {/* Lifted animals — rise off the board and fade during a deadlock rescue */}
                  {liftingPieces.map((g) => {
                    const lp = g.piece;
                    const lh = lp.orientation === "h";
                    const lArrow = lh ? (lp.dir === 1 ? "right" : "left") : (lp.dir === 1 ? "down" : "up");
                    const lTransform = lArrow === "right" ? "scaleX(-1)" : lArrow === "up" ? "rotate(90deg)" : lArrow === "down" ? "rotate(270deg)" : "none";
                    return (
                      <div
                        key={`lift-${g.id}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute z-40"
                        style={{
                          left: `${(lp.col / game.state.size) * 100}%`,
                          top: `${(lp.row / game.state.size) * 100}%`,
                          width: `${((lh ? lp.length : 1) / game.state.size) * 100}%`,
                          height: `${((lh ? 1 : lp.length) / game.state.size) * 100}%`,
                          opacity: g.go ? 0 : 1,
                          transform: g.go ? "translateY(-650%) scale(0.6)" : "translateY(0) scale(1)",
                          transition: "transform 950ms cubic-bezier(0.5, 0, 0.8, 0.4), opacity 950ms ease-in",
                        }}
                      >
                        <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                          {lp.length === 2 ? (
                            <span
                              className="absolute left-1/2 top-1/2 grid place-items-center leading-none"
                              style={{ fontSize: `calc(${100 / game.state.size}cqw)`, transform: `translate(-50%, -50%) ${lTransform === "none" ? "" : lTransform}` }}
                            >
                              {chosenAnimal.emoji}
                            </span>
                          ) : (
                            [1, 2].map((i) => (
                              <span
                                key={i}
                                className="absolute grid place-items-center leading-none"
                                style={{
                                  left: lh ? `${(i / 3) * 100}%` : "50%",
                                  top: lh ? "50%" : `${(i / 3) * 100}%`,
                                  fontSize: `calc(${100 / game.state.size}cqw)`,
                                  transform: `translate(-50%, -50%) ${lTransform === "none" ? "" : lTransform}`,
                                }}
                              >
                                {chosenAnimal.emoji}
                              </span>
                            ))
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <GameStatsBar
            accent="amber"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: game.state.moves, suffix: "moves" },
              { key: "out", icon: PawPrint, value: `${totalAnimals - remaining}/${totalAnimals}`, suffix: "animals out" },
            ]}
          >
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-xs" disabled={game.state.history.length === 0 || game.state.won} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-3.5 w-3.5" /><span className="hidden sm:inline">Undo</span></Button>
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-xs" onClick={resetBoard} aria-label="Reset pen"><RotateCcw className="h-3.5 w-3.5" /><span className="hidden sm:inline">Reset</span></Button>
          </GameStatsBar>

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {liftMode
              ? "Lift mode — tap any animal to airlift it off the board (counts as a move, undoable)"
              : selected
              ? `${chosenAnimal.name} selected — tap a highlighted spot to slide it (Esc to cancel)`
              : "Tap an animal — it escapes on the spot if its lane is clear, otherwise tap it to select and slide · Z undo · R reset"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} moves, {remaining} animal{remaining === 1 ? "" : "s"} still in the pen) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
