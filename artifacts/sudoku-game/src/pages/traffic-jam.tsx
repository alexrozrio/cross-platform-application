import React from "react";
import { useLocation, useSearch } from "wouter";
import { ArrowUpFromLine, Ban, BookOpen, Car, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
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
  createTrafficJamGame, parseTrafficJamGame, trafficJamScore, serializeTrafficJamGame,
  applyTrafficJamMove, undoTrafficJamMove, canSlideTo, canExit, slideTargets,
  carsRemaining, liftTrafficJamCar, suggestTrafficJamMove,
  TRAFFIC_JAM_LEVELS, TRAFFIC_JAM_COLORS, TRAFFIC_JAM_DIFFICULTIES,
  type TrafficJamDifficulty, type TrafficJamGameState, type TrafficJamCar, type TrafficJamHintMove,
  trafficJamProgress,
} from "@/lib/traffic-jam";
import { recordTrafficJamCompletion } from "@/lib/traffic-jam-stats";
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

const SAVE_KEY = "brain-games-traffic-jam-session";
const CAR_CHOICE_KEY = "brain-games-traffic-jam-car";

// Car emoji choices for the home-screen picker and board pieces.
const TRAFFIC_JAM_CAR_EMOJIS = ["🚗", "🚙", "🚕", "🚚", "🚐", "🚌", "🚎", "🏎️", "🚓", "🚑", "🚒", "🚜"] as const;

type TrafficJamReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type TrafficJamChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: TrafficJamDifficulty;
  seed: number;
  state: TrafficJamGameState;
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
    if (!raw || typeof raw.difficulty !== "string" || !TRAFFIC_JAM_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseTrafficJamGame(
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

/** True when no car can slide or exit — the run is deadlocked. */
function trafficJamDeadlocked(cars: TrafficJamCar[], size: number, mask: boolean[][]): boolean {
  const active = cars.filter((c) => !c.exited);
  if (active.length === 0) return false;
  return !active.some((c) =>
    canExit(cars, size, c.id, mask) || slideTargets(cars, size, c.id, mask).length > 0,
  );
}

/** Candidate anchor positions for a tapped cell, best first. */
function anchorsForTap(car: TrafficJamCar, size: number, row: number, col: number): number[] {
  if (car.orientation === "h") {
    if (row !== car.row) return [];
    const out: number[] = [];
    for (let p = col - car.length + 1; p <= col; p++) {
      if (p >= 0 && p <= size - car.length) out.push(p);
    }
    // Prefer the anchor closest to the car's current position.
    out.sort((a, b) => Math.abs(a - car.col) - Math.abs(b - car.col));
    return out;
  }
  if (col !== car.col) return [];
  const out: number[] = [];
  for (let p = row - car.length + 1; p <= row; p++) {
    if (p >= 0 && p <= size - car.length) out.push(p);
  }
  out.sort((a, b) => Math.abs(a - car.row) - Math.abs(b - car.row));
  return out;
}

export default function TrafficJamPage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = TRAFFIC_JAM_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? TRAFFIC_JAM_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? TRAFFIC_JAM_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<TrafficJamReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<TrafficJamChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [selectedCar, setSelectedCar] = React.useState<number | null>(null);
  const [carChoice, setCarChoice] = React.useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(CAR_CHOICE_KEY));
      return Number.isInteger(saved) && saved >= 0 ? saved % TRAFFIC_JAM_CAR_EMOJIS.length : 0;
    } catch { return 0; }
  });
  const chooseCar = (index: number) => {
    const next = ((index % TRAFFIC_JAM_CAR_EMOJIS.length) + TRAFFIC_JAM_CAR_EMOJIS.length) % TRAFFIC_JAM_CAR_EMOJIS.length;
    setCarChoice(next);
    try { localStorage.setItem(CAR_CHOICE_KEY, String(next)); } catch { /* Storage is optional. */ }
  };
  // Cars that just exited — kept rendered briefly so they can drive off-board.
  const [exitingCars, setExitingCars] = React.useState<{ id: number; car: TrafficJamCar; arrow: "right" | "left" | "up" | "down"; go: boolean }[]>([]);
  // Cars being airlifted out during a deadlock rescue — rendered rising up.
  const [liftingCars, setLiftingCars] = React.useState<{ id: number; car: TrafficJamCar; go: boolean }[]>([]);
  const [liftMode, setLiftMode] = React.useState(false);
  const liftAd = useRewardedInterstitialTip();
  const [hintMove, setHintMove] = React.useState<TrafficJamHintMove | null>(null);
  const hintTimerRef = React.useRef<number | null>(null);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<TrafficJamGameState | null>(null);
  const selectedRef = React.useRef<number | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;

  usePageMeta({
    title: "Traffic Jam Game | Play Brain Games",
    description: "Drive one-way cars along city roads and get every vehicle off the map. Arrow-marked traffic jam puzzle with grass dead ends, four difficulty levels, daily challenges, and duels.",
    path: "/traffic-jam",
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
    selectedRef.current = selectedCar;
  }, [selectedCar]);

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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeTrafficJamGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => { if (winTimerRef.current) window.clearTimeout(winTimerRef.current); }, []);

  const finishRound = React.useCallback((finalState: TrafficJamGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = trafficJamScore(current.difficulty, elapsedRef.current, finalState.moves);
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setSelectedCar(null);
    if (won) {
      setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3200);
    }
    const level = TRAFFIC_JAM_LEVELS[current.difficulty];
    recordTrafficJamCompletion(profileId, current.difficulty, level.cars, finalState.moves, elapsedRef.current, score, won);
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

  const slideCar = (carId: number, position: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    if (!canSlideTo(current.cars, current.size, carId, position, current.mask)) return;
    setStarted(true);
    const next = applyTrafficJamMove(current, { type: "slide", carId, position });
    if (!next) return;
    sounds.click();
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    if (next.won) {
      sounds.note();
      winTimerRef.current = window.setTimeout(() => finishRound(next), 700);
    }
  };

  const exitCar = (carId: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    if (!canExit(current.cars, current.size, carId, current.mask)) return;
    setStarted(true);
    const next = applyTrafficJamMove(current, { type: "exit", carId });
    if (!next) return;
    sounds.note();
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    setSelectedCar(null);
    const gone = current.cars.find((c) => c.id === carId);
    if (gone) {
      const gh = gone.orientation === "h";
      const arrow = (gh ? (gone.dir === 1 ? "right" : "left") : (gone.dir === 1 ? "down" : "up")) as "right" | "left" | "up" | "down";
      setExitingCars((prev) => [...prev, { id: gone.id, car: gone, arrow, go: false }]);
      window.setTimeout(() => setExitingCars((prev) => prev.map((g) => (g.id === gone.id ? { ...g, go: true } : g))), 30);
      window.setTimeout(() => setExitingCars((prev) => prev.filter((g) => g.id !== gone.id)), 2550);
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
    const car = current.cars.find((c) => c.id === sel);
    if (!car || car.exited) { setSelectedCar(null); return; }
    const targets = new Set(slideTargets(current.cars, current.size, sel, current.mask));
    // Aim by the leading edge: the anchor that puts the car's front (the side
    // its arrow points to) on the tapped cell.
    const h = car.orientation === "h";
    const desired = h
      ? (car.dir === 1 ? col - car.length + 1 : col)
      : (car.dir === 1 ? row - car.length + 1 : row);
    const candidates = anchorsForTap(car, current.size, row, col).filter((p) => targets.has(p));
    const pick = candidates.includes(desired)
      ? desired
      : candidates.sort((a, b) => Math.abs(a - desired) - Math.abs(b - desired))[0];
    if (pick !== undefined) {
      slideCar(sel, pick);
      setSelectedCar(null);
      return;
    }
    // Tapping a non-target cell keeps the car selected.
  };

  const tapCar = (car: TrafficJamCar) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || car.exited) return;
    // Lift mode: any tap lifts the car off the board (deadlock rescue or
    // a spare "life" when the player is unsure of the next move).
    if (liftMode) {
      liftCar(car);
      return;
    }
    // Clear lane ahead → the car drives straight out, no selection needed.
    if (canExit(current.cars, current.size, car.id, current.mask)) {
      exitCar(car.id);
      return;
    }
    if (selectedRef.current === car.id) {
      setSelectedCar(null);
      return;
    }
    setStarted(true);
    setSelectedCar(car.id);
    sounds.click();
  };

  // Lift any car off the board. First lift per game is free; each extra
  // lift costs one rewarded ad. Works any time — especially handy when
  // deadlocked or unsure of the next move.
  const liftCar = (car: TrafficJamCar) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || car.exited) return;
    if ((game.liftCredits ?? 0) <= 0) { setLiftMode(false); return; }
    const next = liftTrafficJamCar(current, car.id);
    if (!next) return;
    sounds.note();
    stateRef.current = next;
    setGame((g) => (g ? { ...g, state: next, liftCredits: Math.max(0, (g.liftCredits ?? 1) - 1) } : g));
    setLiftMode(false);
    setSelectedCar(null);
    setLiftingCars((prev) => [...prev, { id: car.id, car, go: false }]);
    window.setTimeout(() => setLiftingCars((prev) => prev.map((g) => (g.id === car.id ? { ...g, go: true } : g))), 30);
    window.setTimeout(() => setLiftingCars((prev) => prev.filter((g) => g.id !== car.id)), 1400);
    if (next.won) {
      winTimerRef.current = window.setTimeout(() => finishRound(next), 700);
    }
  };

  const requestLift = () => {
    if (!game || runFinished || paused || game.state.won || liftMode) return;
    sounds.click();
    setSelectedCar(null);
    if ((game.liftCredits ?? 0) > 0) {
      setLiftMode(true);
      return;
    }
    if (!liftAd.isEnabled) return;
    void liftAd.showAdForExtraTip(() => {
      setGame((g) => (g ? { ...g, liftCredits: (g.liftCredits ?? 0) + 1 } : g));
      setLiftMode(true);
    }, "Lift unlocked — tap any car to lift it off!");
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || current.history.length === 0) return;
    sounds.click();
    const next = undoTrafficJamMove(current);
    if (!next) return;
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    sounds.click();
    const fresh = createTrafficJamGame(current.difficulty, current.seed);
    stateRef.current = fresh;
    setSelectedCar(null);
    setGame((g) => g ? { ...g, state: fresh } : g);
  };

  // Hint: solver picks a car (and slide target or exit) on a known solution.
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = activeGameRef.current;
    const state = stateRef.current;
    if (!current || !state || runFinished || paused || state.won) return;
    const move = suggestTrafficJamMove(state.cars, state.size, state.mask, current.seed);
    if (!move) return;
    sounds.click();
    setHintMove(move);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintMove(null), 3500);
    setGame((g) => (g ? { ...g, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
  }, [runFinished, paused, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);
  React.useEffect(() => () => { if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current); }, []);

  // Keyboard controls: digits select cars, arrows nudge selection isn't
  // needed — Z/U undo, R reset, Esc deselect.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      const digit = Number(key);
      if (Number.isInteger(digit) && digit >= 1 && digit <= 9 && stateRef.current) {
        const car = stateRef.current.cars[digit - 1];
        if (car && !car.exited) {
          event.preventDefault();
          tapCar(car);
        }
        return;
      }
      if (key === "z" || key === "u") {
        undoMove();
      } else if (key === "r") {
        resetBoard();
      } else if (key === "escape") {
        setSelectedCar(null);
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
          const created = await customFetch<{ id: number }>("/api/traffic-jam-games", {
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
      let result: TrafficJamReward;
      try {
        result = await customFetch<TrafficJamReward>(`/api/traffic-jam-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: trafficJamProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/traffic-jam-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["traffic-jam-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Traffic Jam] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: TrafficJamDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createTrafficJamGame(level, boardSeed),
      elapsed: 0, savedAt, liftCredits: 1,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false); setSelectedCar(null); setExitingCars([]); setLiftingCars([]); setLiftMode(false);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/traffic-jam?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/traffic-jam?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/traffic-jam?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/traffic-jam-games", {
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
    const requestedDifficulty = query.get("difficulty") as TrafficJamDifficulty | null;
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
        const detail = await customFetch<TrafficJamChallengeResult>(`/api/traffic-jam-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/traffic-jam");
    const cfg = TRAFFIC_JAM_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🚗 ${cfg.label} Traffic Jam: ${game.state.won ? "traffic cleared!" : "gave up"} in ${fmt(elapsed)} with ${game.state.moves} moves!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Traffic Jam result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#e11d48",
        filename: "traffic-jam-result.png",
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
    const cfg = TRAFFIC_JAM_LEVELS[game.difficulty];
    const won = game.state.won;
    const finalScore = trafficJamScore(game.difficulty, elapsed, game.state.moves);
    const clearedCount = game.state.cars.filter((c) => c.exited).length;
    return <main className="mx-auto w-full max-w-lg space-y-4 px-3 py-5 sm:px-6 sm:py-8">
      {showConfetti && <Confetti />}
      <section className={`relative isolate overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-center text-white shadow-xl sm:p-6 ${won ? "from-rose-500 via-red-500 to-orange-600 shadow-rose-500/20" : "from-slate-600 via-slate-700 to-slate-800 shadow-slate-500/20"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🚗"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/75">{game.dailyDate ? "Daily Traffic Jam" : "Traffic Jam"} {won ? "cleared" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Traffic cleared!" : "Run ended"}</h1>
          <p className="text-sm text-white/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} moves · {clearedCount}/{game.state.cars.length} cars out · Score {finalScore.toLocaleString()}</p>
          {game.dailyDate && <p className="text-sm font-semibold text-white/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-rose-100">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-white">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=traffic-jam")}><Trophy className="h-4 w-4"/> Return to Traffic Jam challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = TRAFFIC_JAM_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-rose-500 bg-rose-50 dark:bg-rose-950/30" : "border-border hover:border-rose-300 hover:bg-rose-50/60 dark:hover:bg-rose-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.size}×{level.size} · {level.cars} cars</span>
            </button>;
          })}
        </div>
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/traffic-jam-daily-challenge" hrefFor={(c) => `/traffic-jam?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/traffic-jam-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/traffic-jam")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=traffic-jam")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Moves", value: `${game.state.moves.toLocaleString()}` },
          { icon: LayoutGrid, label: "Score", value: finalScore.toLocaleString() },
          { icon: Zap, label: "Result", value: won ? "Cleared" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-rose-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-rose-200 bg-card p-4 text-center dark:border-rose-800" aria-live="polite">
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

  const cfg = game ? TRAFFIC_JAM_LEVELS[game.difficulty] : null;
  const remaining = game ? carsRemaining(game.state) : 0;
  const totalCars = game ? game.state.cars.length : 0;
  const selected = game && selectedCar !== null ? game.state.cars.find((c) => c.id === selectedCar) : null;
  // Forward-only slides can deadlock: every remaining car blocked with no
  // exit lane and no room to move. Detect it so the player can undo, reset,
  // or spend a lift credit to airlift one car off the board.
  const noMoves = Boolean(game && !game.state.won && trafficJamDeadlocked(game.state.cars, game.state.size, game.state.mask));
  const liftCredits = game?.liftCredits ?? 0;
  // Street layout: a row is a horizontal street when every cell is road; a
  // column is a vertical street likewise. Used to separate parallel streets.
  const streetInfo = game ? (() => {
    const m = game.state.mask;
    const hRows = m.map((row) => row.every(Boolean));
    const vCols = Array.from({ length: game.state.size }, (_, c) => m.every((row) => row[c]));
    return { hRows, vCols };
  })() : null;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Traffic Jam"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Clear every car"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"traffic-jam"}
      className="border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-red-50 shadow-rose-500/10 dark:border-rose-800/60 dark:from-rose-950/60 dark:via-card dark:to-red-950/60"
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => setLocation("/traffic-jam?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-rose-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-rose-50 dark:border-rose-800/50 dark:hover:bg-rose-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-rose-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-rose-700 dark:text-rose-300">Resume Traffic Jam</span><span className="block text-xs text-muted-foreground">{TRAFFIC_JAM_LEVELS[saved.difficulty].label} · {saved.state.moves} moves</span></span><span className="text-lg text-rose-600">→</span></button> : null; })()}
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-rose-200/80 bg-gradient-to-br from-white via-rose-50 to-red-50 p-3 shadow-xl shadow-rose-500/10 dark:border-rose-800/50 dark:from-card dark:via-rose-950/35 dark:to-red-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-rose-300/25 blur-2xl dark:bg-rose-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-rose-200/70 bg-white/65 px-3 py-3 dark:border-rose-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="traffic-jam" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to drive?</h2><p className="text-xs leading-relaxed text-muted-foreground">Every car has an arrow — it only drives that way. Tap a car with a clear lane to send it out, or tap a highlighted spot to slide it forward.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-rose-200/70 bg-white/70 p-1 sm:grid dark:border-rose-800/50 dark:bg-slate-950/30">
                {[0, 1, 2].map((i) => <span key={i} className="grid h-3 w-3 place-items-center"><Car className="h-3 w-3 text-rose-500" /></span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-rose-700 dark:text-rose-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = TRAFFIC_JAM_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-rose-200/80 bg-gradient-to-br from-rose-50 to-red-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md active:scale-[0.98] dark:border-rose-800/60 dark:from-rose-950/45 dark:to-red-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-rose-500/10 text-rose-600 group-hover:bg-rose-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.size}×{level.size} · {level.cars} cars</span>
                </button>;
              })}
            </div>
            <p className="relative z-10 mb-2 mt-4 text-xs font-semibold uppercase tracking-widest text-rose-700 dark:text-rose-300">Choose your car</p>
            <div className="relative z-10 grid grid-cols-6 gap-1.5 sm:gap-2">
              {TRAFFIC_JAM_CAR_EMOJIS.map((emoji, index) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => chooseCar(index)}
                  aria-label={`Play with ${emoji} cars`}
                  aria-pressed={carChoice === index}
                  className={`grid aspect-square place-items-center rounded-xl border-2 text-2xl transition ${carChoice === index ? "border-rose-500 bg-rose-100 shadow-sm dark:bg-rose-950/50" : "border-transparent hover:border-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/20"}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <p className="relative z-10 mt-1.5 text-center text-[11px] text-muted-foreground">Every car on the map will be {TRAFFIC_JAM_CAR_EMOJIS[carChoice]} — pick your favorite ride!</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setLocation("/profile?tab=traffic-jam")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-rose-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-rose-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/traffic-jam")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-rose-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-rose-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/traffic-jam-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-rose-100 dark:border-rose-800/40 dark:bg-rose-950/40 dark:hover:bg-rose-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Traffic Jam</span><span className="block text-xs text-muted-foreground">One shared puzzle each day</span></span>
            <span className="text-rose-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"traffic-jam"}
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
            id="traffic-jam-guidance"
            title="More Traffic Jam guidance"
            className="rounded-2xl border border-rose-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Traffic Jam</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Cars are parked on a city map of black roads and green blocks.
                  Every car wears an arrow and can only drive that way — it can&apos;t
                  turn or reverse. When the lane ahead is clear, a single tap sends
                  it off the map; otherwise slide it forward into empty cells.
                  Clear every car to win.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Free the exit lanes first</h3>
                  <p className="mt-1">A car can only leave through its arrow edge. Before moving the car you want out, clear the cars blocking its lane ahead — and remember grass is a permanent dead end.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Slide blockers forward</h3>
                  <p className="mt-1">Stuck cars can&apos;t reverse — every slide is one-way. Look for the car whose forward move unblocks the most others, and check where its arrow leaves it stranded.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Fewer moves, more points</h3>
                  <p className="mt-1">Score rewards clean solves — every slide counts, even long ones. Undo (Z) is free, so experiment, but try to see two or three moves ahead.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels deal everyone the identical parking lot — pure puzzle skill decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

          <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-rose-600" /> Rules</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>Clear the traffic — slide cars along the roads and drive every vehicle off the map.</p>
                <ul className="list-none space-y-2">
                  {[
                    "Choose a difficulty — Easy, Medium, Hard, or Expert.",
                    "Every car wears an arrow — it can only slide the way the arrow points.",
                    "Tap a car with a clear lane ahead and it drives straight out.",
                    "Otherwise tap a highlighted spot to slide the car forward.",
                    "Grass blocks are dead ends — cars can never drive on them.",
                    "The round ends when every car has left the map.",
                    "Every puzzle is solvable; undo (Z) and reset (R) are always available.",
                    "Fully stuck? Lift airlifts one car off the board — one free per game, then one rewarded ad per lift.",
                  ].map((rule, index) => (
                    <li key={rule} className="flex gap-2">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-500/10 text-xs font-bold text-rose-700 dark:text-rose-300">{index + 1}</span>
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
                <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-rose-600" /> Controls</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div>
                  <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
                  <div className="space-y-1.5 text-muted-foreground">
                    {[
                      ["Tap a car", "Drives it out if the lane ahead is clear"],
                      ["Tap a highlighted spot", "Slides the car forward that way"],
                      ["Tap the same car", "Deselects it"],
                      ["Green dot on a car", "Marks a car that can drive out now"],
                      ["Undo button", "Reverses the last move"],
                      ["Lift button", "Appears when stuck — tap a car to airlift it off"],
                      ["Reset button", "Restores the starting traffic"],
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
                      ["1 – 9", "Select a car"],
                      ["Z or U", "Undo the last move"],
                      ["R", "Reset the traffic to the start"],
                      ["Esc", "Deselect the current car"],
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
                <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-rose-600" /> Backstory</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>
                  Traffic Jam is the driving puzzle that has clogged up puzzle
                  apps for years — a descendant of the classic Rush Hour
                  sliding-block challenge, reimagined as a one-way city map.
                  Black roads cut through green blocks, and every car wears an
                  arrow showing the only direction it can go. Cars slide
                  forward along their street, clear the lanes, and drive
                  every last vehicle off the map.
                </p>
                <p>
                  The trap is that nothing turns — and nothing reverses. A car
                  boxed in ahead can&apos;t escape until its neighbors move
                  first, and a wrong slide can push a car past its only escape
                  window. Experts think in terms of exit order: which car leaves
                  first, and what has to slide aside to let it through.
                </p>
                <p>
                  This version deals four board sizes from a gentle 6×6 starter
                  to a gridlocked 10×10 expert jam, a daily challenge with a
                  shared seed, head-to-head duels, and persistent stats.
                </p>
              </div>
            </DialogContent>
          </Dialog>
        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <div className="mb-2 flex flex-nowrap items-center gap-1 overflow-x-auto justify-center rounded-xl border border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-red-100 px-2 py-1.5 dark:border-rose-800/60 dark:from-rose-950/60 dark:via-card dark:to-red-950/60 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3">
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as TrafficJamDifficulty)} className="flex h-8 shrink-0 items-center rounded-lg border border-rose-200 bg-background px-1.5 text-[11px] font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:border-rose-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{TRAFFIC_JAM_LEVELS[id].label}</option>)}
              </select>
            ) : null}
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button
              variant={liftMode ? "default" : "outline"}
              size="sm"
              className="h-8 shrink-0 gap-1 px-2"
              onClick={liftMode ? () => setLiftMode(false) : requestLift}
              disabled={!liftMode && (liftCredits <= 0 && !liftAd.isEnabled || liftAd.isShowingRewardedTip)}
              aria-label={liftMode ? "Cancel lift mode" : "Lift a car off the board"}
              title={liftMode ? "Tap a car to lift it off — click again to cancel" : liftCredits > 0 ? "Lift one car off the board (works any time, handy when stuck)" : liftAd.isEnabled ? "Watch an ad for one more lift" : "No lifts left"}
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
              <span className="flex items-center gap-1.5"><Ban className="h-4 w-4 shrink-0" />{liftMode ? "Tap any car to lift it off the board" : "No moves left — Undo or Reset, or lift a car out"}</span>
              {liftMode ? (
                <Button variant="outline" size="sm" className="h-7 px-2 text-[11px]" onClick={() => setLiftMode(false)}>Cancel</Button>
              ) : (
                <Button
                  size="sm"
                  className="h-7 gap-1 px-2 text-[11px]"
                  onClick={requestLift}
                  disabled={liftCredits <= 0 && !liftAd.isEnabled}
                  title={liftCredits > 0 ? "Lift one car off the board to clear the jam" : liftAd.isEnabled ? "Watch an ad for one more lift" : "No lifts left"}
                >
                  <ArrowUpFromLine className="h-3.5 w-3.5" />
                  {liftCredits > 0 ? `Lift a car (${liftCredits})` : liftAd.isEnabled ? (liftAd.isShowingRewardedTip ? "Ad..." : "Watch ad +1 lift") : "No lifts left"}
                </Button>
              )}
            </div>
          )}

          {/* Board */}
          <div className="relative mx-auto w-full max-w-[620px]">
            <div className="rounded-2xl bg-gradient-to-br from-green-900 via-emerald-950 to-green-950 p-3 shadow-lg shadow-green-950/40 sm:p-4">
              {game.state.size > 0 && (
                <div
                  className="relative aspect-square w-full select-none overflow-hidden rounded-xl"
                  style={{
                    backgroundImage:
                      "radial-gradient(rgba(0,0,0,0.10) 1.5px, transparent 1.6px), radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1px)",
                    backgroundSize: "14px 14px, 22px 22px",
                    backgroundColor: "#22c55e",
                    containerType: "inline-size",
                  }}
                  role="grid"
                  aria-label="Traffic jam board"
                >
                  {/* Roads: plain black asphalt. Grass cells get a sand-colored
                      line on any edge that touches a road — rounded corners. */}
                  {game.state.mask.map((row, r) =>
                    row.map((road, c) => {
                      const size = game.state.size;
                      const m = game.state.mask;
                      const cellStyle = {
                        left: `${(c / size) * 100}%`,
                        top: `${(r / size) * 100}%`,
                        width: `${100 / size}%`,
                        height: `${100 / size}%`,
                      } as const;
                      if (road) {
                        // White dashed separator where two parallel streets meet:
                        // stacked horizontal roads or side-by-side vertical roads.
                        // Skipped at crossings (the perpendicular street's row/col).
                        const dashBottom = streetInfo?.hRows[r] && streetInfo.hRows[r + 1] && !streetInfo.vCols[c];
                        const dashRight = streetInfo?.vCols[c] && streetInfo.vCols[c + 1] && !streetInfo.hRows[r];
                        return (
                          <span
                            key={`road-${r}-${c}`}
                            aria-hidden="true"
                            className="absolute"
                            style={{
                              ...cellStyle,
                              background: "linear-gradient(145deg, #000000 0%, #0b0b0e 100%)",
                              boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06), inset 0 2px 6px rgba(0,0,0,0.6)",
                            }}
                          >
                            {dashBottom && <span className="absolute bottom-0 left-0 right-0 border-b-2 border-dashed border-white/60" />}
                            {dashRight && <span className="absolute right-0 top-0 bottom-0 border-r-2 border-dashed border-white/60" />}
                          </span>
                        );
                      }
                      const roadAt = (rr: number, cc: number) =>
                        rr >= 0 && cc >= 0 && rr < size && cc < size && m[rr][cc];
                      const grassAt = (rr: number, cc: number) =>
                        rr >= 0 && cc >= 0 && rr < size && cc < size && !m[rr][cc];
                      const sand = "#e8d5a3";
                      const hasSand = roadAt(r - 1, c) || roadAt(r + 1, c) || roadAt(r, c - 1) || roadAt(r, c + 1);
                      if (!hasSand) return null;
                      // A sand line continues into a neighbor cell when that cell
                      // is grass with road on the same side — round only true ends.
                      const top = roadAt(r - 1, c);
                      const bottom = roadAt(r + 1, c);
                      const left = roadAt(r, c - 1);
                      const right = roadAt(r, c + 1);
                      return (
                        <span key={`sand-${r}-${c}`} aria-hidden="true" className="pointer-events-none absolute" style={cellStyle}>
                          {top && (
                            <span
                              className={`absolute left-0 right-0 top-0 h-[8%] ${! (grassAt(r, c - 1) && roadAt(r - 1, c - 1)) ? "rounded-l-md" : ""} ${!(grassAt(r, c + 1) && roadAt(r - 1, c + 1)) ? "rounded-r-md" : ""}`}
                              style={{ background: sand }}
                            />
                          )}
                          {bottom && (
                            <span
                              className={`absolute bottom-0 left-0 right-0 h-[8%] ${!(grassAt(r, c - 1) && roadAt(r + 1, c - 1)) ? "rounded-l-md" : ""} ${!(grassAt(r, c + 1) && roadAt(r + 1, c + 1)) ? "rounded-r-md" : ""}`}
                              style={{ background: sand }}
                            />
                          )}
                          {left && (
                            <span
                              className={`absolute bottom-0 left-0 top-0 w-[8%] ${!(grassAt(r - 1, c) && roadAt(r - 1, c - 1)) ? "rounded-t-md" : ""} ${!(grassAt(r + 1, c) && roadAt(r + 1, c - 1)) ? "rounded-b-md" : ""}`}
                              style={{ background: sand }}
                            />
                          )}
                          {right && (
                            <span
                              className={`absolute bottom-0 right-0 top-0 w-[8%] ${!(grassAt(r - 1, c) && roadAt(r - 1, c + 1)) ? "rounded-t-md" : ""} ${!(grassAt(r + 1, c) && roadAt(r + 1, c + 1)) ? "rounded-b-md" : ""}`}
                              style={{ background: sand }}
                            />
                          )}
                        </span>
                      );
                    }),
                  )}
                  {/* Grass tufts on a few dead cells */}
                  {game.state.mask.map((row, r) =>
                    row.map((road, c) =>
                      !road && (r * 7 + c * 13) % 6 === 0 ? (
                        <span
                          key={`tuft-${r}-${c}`}
                          aria-hidden="true"
                          className="pointer-events-none absolute grid place-items-center text-[clamp(8px,2.4vmin,16px)] opacity-80"
                          style={{
                            left: `${(c / game.state.size) * 100}%`,
                            top: `${(r / game.state.size) * 100}%`,
                            width: `${100 / game.state.size}%`,
                            height: `${100 / game.state.size}%`,
                          }}
                        >
                          🌿
                        </span>
                      ) : null,
                    ),
                  )}
                  {/* Tap targets: one per road cell */}
                  {Array.from({ length: game.state.size * game.state.size }, (_, i) => {
                    const row = Math.floor(i / game.state.size);
                    const col = i % game.state.size;
                    if (!game.state.mask[row][col]) return null;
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
                  {/* Highlight reachable anchors for the selected car */}
                  {selected && !game.state.won && (() => {
                    const targets = slideTargets(game.state.cars, game.state.size, selected.id, game.state.mask);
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
                  {/* Hint target: pulse where the suggested car should land (or exit) */}
                  {hintMove && !game.state.won && (() => {
                    const car = game.state.cars.find((c) => c.id === hintMove.carId);
                    if (!car || car.exited) return null;
                    const h = car.orientation === "h";
                    if (hintMove.exited || hintMove.target === undefined) return null;
                    const row = h ? car.row : hintMove.target;
                    const col = h ? hintMove.target : car.col;
                    return (
                      <span
                        className="pointer-events-none absolute z-10 rounded-md border-2 border-solid border-amber-400 bg-amber-300/30 animate-pulse"
                        style={{
                          left: `${(col / game.state.size) * 100}%`,
                          top: `${(row / game.state.size) * 100}%`,
                          width: `${(h ? car.length : 1) / game.state.size * 100}%`,
                          height: `${(h ? 1 : car.length) / game.state.size * 100}%`,
                        }}
                        aria-hidden="true"
                      />
                    );
                  })()}
                  {/* Cars */}
                  {game.state.cars.map((car) => {
                    if (car.exited) return null;
                    const color = TRAFFIC_JAM_COLORS[car.color % TRAFFIC_JAM_COLORS.length];
                    const isSelected = selectedCar === car.id;
                    const isHinted = hintMove?.carId === car.id;
                    const liftable = liftMode;
                    const h = car.orientation === "h";
                    const arrow = h ? (car.dir === 1 ? "right" : "left") : (car.dir === 1 ? "down" : "up");
                    // Car emojis face left by default — mirror for right, rotate for up/down.
                    const emojiTransform = arrow === "right" ? "scaleX(-1)" : arrow === "up" ? "rotate(90deg)" : arrow === "down" ? "rotate(270deg)" : "none";
                    return (
                      <button
                        key={car.id}
                        type="button"
                        disabled={paused || Boolean(game.state.won)}
                        onClick={() => tapCar(car)}
                        aria-label={`${color.name} ${h ? "horizontal" : "vertical"} car pointing ${car.dir === 1 ? (h ? "right" : "down") : (h ? "left" : "up")}, ${car.length} cells${isSelected ? ", selected" : ""}${isHinted ? ", hinted" : ""}${liftable ? ", tap to lift" : ""}`}
                        className={`absolute z-20 rounded-[24%] transition-all duration-300 ${isHinted ? "z-30 scale-[1.06] shadow-xl ring-4 ring-amber-300 animate-pulse dark:ring-amber-500" : liftable ? "z-30 scale-[1.05] shadow-xl ring-4 ring-sky-400 animate-pulse dark:ring-sky-300" : isSelected ? "z-30 scale-[1.04] shadow-xl ring-2 ring-white/85" : "hover:scale-105"} ${paused ? "opacity-80" : ""}`}
                        style={{
                          left: `${((h ? car.col : car.col) / game.state.size) * 100}%`,
                          top: `${((h ? car.row : car.row) / game.state.size) * 100}%`,
                          width: `${((h ? car.length : 1) / game.state.size) * 100}%`,
                          height: `${((h ? 1 : car.length) / game.state.size) * 100}%`,
                        }}
                      >
                        {/* Length-2: one centered emoji. Length-3: two emojis centered on the inner cell boundaries */}
                        <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                          {car.length === 2 ? (
                            <span
                              className="absolute left-1/2 top-1/2 grid place-items-center leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.6)]"
                              style={{ fontSize: `calc(${100 / game.state.size}cqw)`, transform: `translate(-50%, -50%) ${emojiTransform === "none" ? "" : emojiTransform}` }}
                            >
                              {TRAFFIC_JAM_CAR_EMOJIS[carChoice]}
                            </span>
                          ) : (
                            [1, 2].map((i) => (
                              <span
                                key={i}
                                className="absolute grid place-items-center leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.6)]"
                                style={{
                                  left: h ? `${(i / 3) * 100}%` : "50%",
                                  top: h ? "50%" : `${(i / 3) * 100}%`,
                                  fontSize: `calc(${100 / game.state.size}cqw)`,
                                  transform: `translate(-50%, -50%) ${emojiTransform === "none" ? "" : emojiTransform}`,
                                }}
                              >
                                {TRAFFIC_JAM_CAR_EMOJIS[carChoice]}
                              </span>
                            ))
                          )}
                          <span
                            className="absolute z-10 grid h-[38%] min-h-[14px] w-[38%] min-w-[14px] max-h-6 max-w-6 place-items-center rounded-full bg-amber-400 text-amber-950 shadow shadow-amber-500/50"
                            style={h
                              ? { bottom: "4%", left: car.dir === 1 ? "auto" : "3%", right: car.dir === 1 ? "3%" : "auto" }
                              : { right: "3%", top: car.dir === 1 ? "auto" : "3%", bottom: car.dir === 1 ? "3%" : "auto" }}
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
                  {/* Exiting cars — drive off-board in their arrow direction */}
                  {exitingCars.map((g) => {
                    const gc = g.car;
                    const gh = gc.orientation === "h";
                    const gTransform = g.arrow === "right" ? "scaleX(-1)" : g.arrow === "up" ? "rotate(90deg)" : g.arrow === "down" ? "rotate(270deg)" : "none";
                    const gExit = g.arrow === "right" ? "translateX(1300%)" : g.arrow === "left" ? "translateX(-1300%)" : g.arrow === "down" ? "translateY(1300%)" : "translateY(-1300%)";
                    return (
                      <div
                        key={`exit-${g.id}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute z-30 transition-transform duration-[2400ms] ease-in"
                        style={{
                          left: `${(gc.col / game.state.size) * 100}%`,
                          top: `${(gc.row / game.state.size) * 100}%`,
                          width: `${((gh ? gc.length : 1) / game.state.size) * 100}%`,
                          height: `${((gh ? 1 : gc.length) / game.state.size) * 100}%`,
                          transform: g.go ? gExit : "translate(0, 0)",
                        }}
                      >
                        <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                          {gc.length === 2 ? (
                            <span
                              className="absolute left-1/2 top-1/2 grid place-items-center leading-none"
                              style={{ fontSize: `calc(${100 / game.state.size}cqw)`, transform: `translate(-50%, -50%) ${gTransform === "none" ? "" : gTransform}` }}
                            >
                              {TRAFFIC_JAM_CAR_EMOJIS[carChoice]}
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
                                {TRAFFIC_JAM_CAR_EMOJIS[carChoice]}
                              </span>
                            ))
                          )}
                        </span>
                      </div>
                    );
                  })}
                  {/* Lifted cars — rise off the board and fade during a deadlock rescue */}
                  {liftingCars.map((g) => {
                    const lc = g.car;
                    const lh = lc.orientation === "h";
                    const lArrow = lh ? (lc.dir === 1 ? "right" : "left") : (lc.dir === 1 ? "down" : "up");
                    const lTransform = lArrow === "right" ? "scaleX(-1)" : lArrow === "up" ? "rotate(90deg)" : lArrow === "down" ? "rotate(270deg)" : "none";
                    return (
                      <div
                        key={`lift-${g.id}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute z-40"
                        style={{
                          left: `${(lc.col / game.state.size) * 100}%`,
                          top: `${(lc.row / game.state.size) * 100}%`,
                          width: `${((lh ? lc.length : 1) / game.state.size) * 100}%`,
                          height: `${((lh ? 1 : lc.length) / game.state.size) * 100}%`,
                          opacity: g.go ? 0 : 1,
                          transform: g.go ? "translateY(-650%) scale(0.6)" : "translateY(0) scale(1)",
                          transition: "transform 950ms cubic-bezier(0.5, 0, 0.8, 0.4), opacity 950ms ease-in",
                        }}
                      >
                        <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                          {lc.length === 2 ? (
                            <span
                              className="absolute left-1/2 top-1/2 grid place-items-center leading-none"
                              style={{ fontSize: `calc(${100 / game.state.size}cqw)`, transform: `translate(-50%, -50%) ${lTransform === "none" ? "" : lTransform}` }}
                            >
                              {TRAFFIC_JAM_CAR_EMOJIS[carChoice]}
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
                                {TRAFFIC_JAM_CAR_EMOJIS[carChoice]}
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
            accent="rose"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: game.state.moves, suffix: "moves" },
              { key: "out", icon: Car, value: `${totalCars - remaining}/${totalCars}`, suffix: "cars out" },
            ]}
          >
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-xs" disabled={game.state.history.length === 0 || game.state.won} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-3.5 w-3.5" /><span className="hidden sm:inline">Undo</span></Button>
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-xs" onClick={resetBoard} aria-label="Reset traffic"><RotateCcw className="h-3.5 w-3.5" /><span className="hidden sm:inline">Reset</span></Button>
          </GameStatsBar>

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {liftMode
              ? "Lift mode — tap any car to airlift it off the board (counts as a move, undoable)"
              : selected
              ? `${TRAFFIC_JAM_COLORS[selected.color % TRAFFIC_JAM_COLORS.length].name} car selected — tap a highlighted spot to slide it the way its arrow points (Esc to cancel)`
              : "Tap a car — it drives out if its arrow lane is clear, otherwise tap a highlighted spot to slide it that way · cars 1-9 also selectable · Z undo · R reset"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} moves, {remaining ?? 0} cars still on the board) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
