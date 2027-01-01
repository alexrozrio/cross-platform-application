import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { ArrowRight, Ban, BookOpen, Car, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Star, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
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
  createParkingLotGame, parseParkingLotGame, parkingLotScore, serializeParkingLotGame,
  applyParkingLotMove, undoParkingLotMove, canExitParkingLot, vehicleSlideTargets,
  parkingLotDeadlocked, suggestParkingLotMove, parkingLotProgress,
  PARKING_LOT_LEVELS, PARKING_LOT_COLORS, PARKING_LOT_DIFFICULTIES, PARKING_LOT_CAR_EMOJIS,
  type ParkingLotDifficulty, type ParkingLotGameState, type ParkingLotVehicle, type ParkingLotHintMove,
  type VehicleKind,
} from "@/lib/parking-lot";
import { recordParkingLotCompletion } from "@/lib/parking-lot-stats";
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

const SAVE_KEY = "brain-games-parking-lot-session";
const CAR_CHOICE_KEY = "brain-games-parking-lot-car";

const VEHICLE_EMOJIS: Record<VehicleKind, string> = {
  target: "🚗",
  car: "🚙",
  bus: "🚌",
  truck: "🚚",
  trailer: "🚛",
};

const VEHICLE_KIND_LABELS: Record<VehicleKind, string> = {
  target: "car",
  car: "car",
  bus: "bus",
  truck: "truck",
  trailer: "trailer",
};

type ParkingLotReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type ParkingLotChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: ParkingLotDifficulty;
  seed: number;
  state: ParkingLotGameState;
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
    if (!raw || typeof raw.difficulty !== "string" || !PARKING_LOT_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseParkingLotGame(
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

export default function ParkingLotPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = PARKING_LOT_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? PARKING_LOT_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? PARKING_LOT_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<ParkingLotReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<ParkingLotChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [selectedVehicle, setSelectedVehicle] = React.useState<number | null>(null);
  const [carChoice, setCarChoice] = React.useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(CAR_CHOICE_KEY));
      return Number.isInteger(saved) && saved >= 0 ? saved % PARKING_LOT_CAR_EMOJIS.length : 0;
    } catch { return 0; }
  });
  const chooseCar = (index: number) => {
    const next = ((index % PARKING_LOT_CAR_EMOJIS.length) + PARKING_LOT_CAR_EMOJIS.length) % PARKING_LOT_CAR_EMOJIS.length;
    setCarChoice(next);
    try { localStorage.setItem(CAR_CHOICE_KEY, String(next)); } catch { /* Storage is optional. */ }
  };
  const [exitingTarget, setExitingTarget] = React.useState<{ vehicle: ParkingLotVehicle; go: boolean } | null>(null);
  const [hintMove, setHintMove] = React.useState<ParkingLotHintMove | null>(null);
  const hintTimerRef = React.useRef<number | null>(null);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<ParkingLotGameState | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;

  usePageMeta({
    title: "Parking Lot Game | Play Brain Games",
    description: "Slide cars, buses, trucks, and trailers out of the way to free your car from the parking lot. Classic Rush Hour sliding-block puzzle with four difficulty levels, daily challenges, and duels.",
    path: "/parking-lot",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      setGame(saved); setElapsed(saved.elapsed); stateRef.current = saved.state;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, resumeNonce]);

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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeParkingLotGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
  }, []);

  const finishRound = React.useCallback((finalState: ParkingLotGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = parkingLotScore(current.difficulty, elapsedRef.current, finalState.moves);
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setSelectedVehicle(null);
    if (won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.complete();
    } else {
      sounds.gameover();
    }
    const level = PARKING_LOT_LEVELS[current.difficulty];
    recordParkingLotCompletion(profileId, current.difficulty, level.vehicles, finalState.moves, elapsedRef.current, score, won);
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

  const slideVehicle = (vehicleId: number, position: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    setStarted(true);
    const vehicle = current.vehicles.find((v) => v.id === vehicleId);
    const from = vehicle ? (vehicle.orientation === "h" ? vehicle.col : vehicle.row) : 0;
    const next = applyParkingLotMove(current, { vehicleId, from, to: position });
    if (!next) return;
    sounds.click();
    stateRef.current = next;
    setSelectedVehicle(null);
    setGame((g) => g ? { ...g, state: next } : g);
  };

  const exitTarget = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    if (!canExitParkingLot(current.vehicles, current.size, current.exitRow)) return;
    const target = current.vehicles.find((v) => v.kind === "target");
    if (!target || target.exited) return;
    setStarted(true);
    const next = applyParkingLotMove(current, { vehicleId: target.id, from: target.col, to: target.col, exited: true });
    if (!next) return;
    sounds.note();
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    setSelectedVehicle(null);
    setExitingTarget({ vehicle: { ...target }, go: false });
    window.setTimeout(() => setExitingTarget((prev) => prev ? { ...prev, go: true } : prev), 30);
    window.setTimeout(() => setExitingTarget(null), 900);
    winTimerRef.current = window.setTimeout(() => finishRound(next), 700);
  };

  const tapVehicle = (vehicle: ParkingLotVehicle) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || vehicle.exited) return;
    if (vehicle.kind === "target" && canExitParkingLot(current.vehicles, current.size, current.exitRow)) {
      exitTarget();
      return;
    }
    if (selectedVehicle === vehicle.id) {
      setSelectedVehicle(null);
      return;
    }
    setStarted(true);
    setSelectedVehicle(vehicle.id);
    sounds.click();
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || current.history.length === 0) return;
    sounds.click();
    const next = undoParkingLotMove(current);
    if (!next) return;
    stateRef.current = next;
    setSelectedVehicle(null);
    setGame((g) => g ? { ...g, state: next } : g);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    sounds.click();
    const fresh = createParkingLotGame(current.difficulty, current.seed);
    stateRef.current = fresh;
    setSelectedVehicle(null);
    setExitingTarget(null);
    setGame((g) => g ? { ...g, state: fresh } : g);
  };

  // Hint: solver picks a vehicle and slide target (or exit) on a known solution.
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = activeGameRef.current;
    const state = stateRef.current;
    if (!current || !state || runFinished || paused || state.won) return;
    const move = suggestParkingLotMove(state, current.seed);
    if (!move) return;
    sounds.click();
    setHintMove(move);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintMove(null), 3500);
    setGame((g) => (g ? { ...g, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
  }, [runFinished, paused, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);

  // Keyboard controls: digits select vehicles, Z/U undo, R reset, Esc deselect, Space/P pause.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      const digit = Number(key);
      if (Number.isInteger(digit) && digit >= 1 && digit <= 9 && stateRef.current) {
        const vehicle = stateRef.current.vehicles[digit - 1];
        if (vehicle && !vehicle.exited) {
          event.preventDefault();
          tapVehicle(vehicle);
        }
        return;
      }
      if (key === "z" || key === "u") {
        undoMove();
      } else if (key === "r") {
        resetBoard();
      } else if (key === "escape") {
        setSelectedVehicle(null);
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
          const created = await customFetch<{ id: number }>("/api/parking-lot-games", {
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
      let result: ParkingLotReward;
      try {
        result = await customFetch<ParkingLotReward>(`/api/parking-lot-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: parkingLotProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/parking-lot-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["parking-lot-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Parking Lot] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: ParkingLotDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createParkingLotGame(level, boardSeed),
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false); setSelectedVehicle(null); setExitingTarget(null); setHintMove(null);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/parking-lot?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/parking-lot?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/parking-lot?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/parking-lot-games", {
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
    const requestedDifficulty = query.get("difficulty") as ParkingLotDifficulty | null;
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
        const detail = await customFetch<ParkingLotChallengeResult>(`/api/parking-lot-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/parking-lot");
    const cfg = PARKING_LOT_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🅿️ ${cfg.label} Parking Lot: ${game.state.won ? "car freed!" : "gave up"} in ${fmt(elapsed)} with ${game.state.moves} moves!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Parking Lot result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#ea580c",
        filename: "parking-lot-result.png",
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
    const cfg = PARKING_LOT_LEVELS[game.difficulty];
    const won = game.state.won;
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🅿️"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Parking Lot" : "Parking Lot"} {won ? "cleared" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Car freed!" : "Run ended"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} moves</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=parking-lot")}><Trophy className="h-4 w-4"/> Return to Parking Lot challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = PARKING_LOT_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-orange-500 bg-orange-50 dark:bg-orange-950/30" : "border-border hover:border-orange-300 hover:bg-orange-50/60 dark:hover:bg-orange-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.size}×{level.size} · {level.vehicles} vehicles</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/parking-lot-daily-challenge" hrefFor={(c) => `/parking-lot?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/parking-lot-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/parking-lot")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=parking-lot")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Moves", value: `${game.state.moves.toLocaleString()}` },
          { icon: Zap, label: "Result", value: won ? "Freed" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-orange-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-orange-200 bg-card p-4 text-center dark:border-orange-800" aria-live="polite">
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

  const cfg = game ? PARKING_LOT_LEVELS[game.difficulty] : null;
  const selected = game && selectedVehicle !== null ? game.state.vehicles.find((v) => v.id === selectedVehicle) : null;
  const selectedColor = selected ? PARKING_LOT_COLORS[selected.color % PARKING_LOT_COLORS.length] : null;
  const exitClear = Boolean(game && !game.state.won && canExitParkingLot(game.state.vehicles, game.state.size, game.state.exitRow));
  const noMoves = Boolean(game && !game.state.won && parkingLotDeadlocked(game.state));

  const renderVehicleBody = (vehicle: ParkingLotVehicle, extraClass = "", fontSize?: string) => {
    const h = vehicle.orientation === "h";
    const isTarget = vehicle.kind === "target";
    const emoji = isTarget ? PARKING_LOT_CAR_EMOJIS[carChoice] : VEHICLE_EMOJIS[vehicle.kind];
    const stretch = h
      ? `scaleX(${isTarget ? -vehicle.length : vehicle.length})`
      : `rotate(90deg) scaleX(${vehicle.length})`;
    // Clip the stretched emoji and its shadow to the vehicle's exact cell
    // footprint — without this, a 2-cell car reads as wider than 2 grids.
    return <span className={`pointer-events-none absolute inset-[2%] grid place-items-center rounded-[16%] ${extraClass}`}>
      {isTarget && <>
        <span aria-hidden="true" className="absolute -inset-[3%] rounded-[20%] border-[3px] border-emerald-300 shadow-[0_0_16px_rgba(52,211,153,0.8),inset_0_0_10px_rgba(52,211,153,0.35)]" />
        <span aria-hidden="true" className="absolute -left-[5%] -top-[5%] z-10 grid h-[clamp(14px,2.6cqw,20px)] w-[clamp(14px,2.6cqw,20px)] place-items-center rounded-full bg-emerald-400 text-emerald-950 shadow-[0_0_0_2px_#0f172a]">
          <Star className="h-[62%] w-[62%] fill-current" />
        </span>
      </>}
      {/* Clip to the full cell footprint (the -2% cancels the body's 2% inset)
          so stretched vehicles are not trimmed, while still bounding them to
          their exact cells. */}
      <span className="pointer-events-none absolute -inset-[2%] grid place-items-center overflow-hidden rounded-[16%]">
        <span
          className="leading-none"
          style={{
            fontSize: fontSize ?? `calc(${88 / game!.state.size}cqw)`,
            transform: `translateZ(0) ${stretch}`,
            transformOrigin: "center",
            filter: isTarget
              ? "drop-shadow(0 3px 4px rgba(0,0,0,0.55)) drop-shadow(0 0 8px rgba(52,211,153,0.85))"
              : "drop-shadow(0 3px 4px rgba(0,0,0,0.55))",
          }}
          aria-hidden="true"
        >{emoji}</span>
      </span>
    </span>;
  };

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Parking Lot"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Free your car"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"parking-lot"}
      className="border-orange-200/80 bg-gradient-to-br from-orange-50 via-white to-amber-50 shadow-orange-500/10 dark:border-orange-800/60 dark:from-orange-950/60 dark:via-card dark:to-amber-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/parking-lot?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-orange-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-orange-50 dark:border-orange-800/50 dark:hover:bg-orange-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-orange-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-orange-700 dark:text-orange-300">Resume Parking Lot</span><span className="block text-xs text-muted-foreground">{PARKING_LOT_LEVELS[saved.difficulty].label} · {saved.state.moves} moves</span></span><span className="text-lg text-orange-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-orange-200/80 bg-gradient-to-br from-white via-orange-50 to-amber-50 p-3 shadow-xl shadow-orange-500/10 dark:border-orange-800/50 dark:from-card dark:via-orange-950/35 dark:to-amber-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-orange-300/25 blur-2xl dark:bg-orange-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-orange-200/70 bg-white/65 px-3 py-3 dark:border-orange-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="parking-lot" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to roll out?</h2><p className="text-xs leading-relaxed text-muted-foreground">Slide buses, trucks, and cars out of the way along their lanes to clear a path for your car to drive out through the exit on the right.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-orange-200/70 bg-white/70 p-1 sm:grid dark:border-orange-800/50 dark:bg-slate-950/30">
                {[0, 1, 2].map((i) => <span key={i} className="grid h-3 w-3 place-items-center"><Car className="h-3 w-3 text-orange-500" /></span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-orange-700 dark:text-orange-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = PARKING_LOT_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-orange-200/80 bg-gradient-to-br from-orange-50 to-amber-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-orange-400 hover:shadow-md active:scale-[0.98] dark:border-orange-800/60 dark:from-orange-950/45 dark:to-amber-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-orange-500/10 text-orange-600 group-hover:bg-orange-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.size}×{level.size} · {level.vehicles} vehicles</span>
                </button>;
              })}
            </div>
            <p className="relative z-10 mb-2 mt-4 text-xs font-semibold uppercase tracking-widest text-orange-700 dark:text-orange-300">Choose your car</p>
            <div className="relative z-10 grid grid-cols-6 gap-1.5 sm:gap-2">
              {PARKING_LOT_CAR_EMOJIS.map((emoji, index) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => chooseCar(index)}
                  aria-label={`Play with ${emoji} car`}
                  aria-pressed={carChoice === index}
                  className={`grid aspect-square place-items-center rounded-xl border-2 text-2xl transition ${carChoice === index ? "border-orange-500 bg-orange-100 shadow-sm dark:bg-orange-950/50" : "border-transparent hover:border-orange-300 hover:bg-orange-50 dark:hover:bg-orange-950/20"}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <p className="relative z-10 mt-1.5 text-center text-[11px] text-muted-foreground">Your car on the exit row will be {PARKING_LOT_CAR_EMOJIS[carChoice]} — pick your favorite ride!</p>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=parking-lot")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-orange-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-orange-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/parking-lot")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-orange-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-orange-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/parking-lot-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-orange-100 dark:border-orange-800/40 dark:bg-orange-950/40 dark:hover:bg-orange-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Parking Lot</span><span className="block text-xs text-muted-foreground">One shared puzzle each day</span></span>
            <span className="text-orange-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"parking-lot"}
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
            id="parking-lot-guidance"
            title="More Parking Lot guidance"
            className="rounded-2xl border border-orange-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Parking Lot</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Your car is parked on the exit row, facing the opening on the right.
                  Buses, trucks, trailers, and other cars block the lane — each one can
                  only slide forwards or backwards along its own direction. Move them
                  out of the way, then drive your car out to win.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Clear the exit lane first</h3>
                  <p className="mt-1">Look at the row in front of your car. Every vehicle blocking that row has to move out of it before your car can drive through the exit.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Long vehicles are long blockers</h3>
                  <p className="mt-1">A three-cell bus, truck, or trailer needs three free cells to slide. Think about where it can go before you need it moved.</p>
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

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <GameActionBar placement="primary" className="mb-2 border-orange-200/80 bg-gradient-to-br from-orange-50 via-white to-amber-100 dark:border-orange-800/60 dark:from-orange-950/60 dark:via-card dark:to-amber-950/60 text-xs">
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-orange-100 px-2.5 font-bold text-orange-700 dark:bg-orange-950/50 dark:text-orange-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-xs" disabled={game.state.history.length === 0 || game.state.won} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-3.5 w-3.5" /><span className="hidden sm:inline">Undo</span></Button>
          </GameActionBar>

          {noMoves && (
            <div className="mb-2 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-red-300/70 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300" role="alert">
              <span className="flex items-center gap-1.5"><Ban className="h-4 w-4 shrink-0" />No moves left — Undo or Reset to try a different route</span>
            </div>
          )}

          {/* Board */}
          <div className="relative mx-auto w-full max-w-[620px] lg:max-w-[min(720px,calc(100dvh_-_15rem))]">
            <div className="rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-zinc-950 p-3 shadow-lg shadow-slate-950/40 sm:p-4">
              {game.state.size > 0 && (() => {
                const size = game.state.size;
                const exitRow = game.state.exitRow;
                const targets = selected ? vehicleSlideTargets(game.state.vehicles, size, selected.id) : [];
                return (
                  <div
                    className="relative aspect-square w-full select-none overflow-hidden rounded-xl border-2 border-slate-700/80 bg-slate-900 p-[3.5%]"
                    style={{ containerType: "inline-size" }}
                    role="grid"
                    aria-label="Parking lot board"
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-lg" style={{
                      backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.045) 0, rgba(255,255,255,0.045) 1px, transparent 1px, transparent 25%), repeating-linear-gradient(90deg, rgba(255,255,255,0.045) 0, rgba(255,255,255,0.045) 1px, transparent 1px, transparent 25%), radial-gradient(circle at 25% 15%, rgba(255,255,255,0.08), transparent 55%), linear-gradient(145deg, #111827 0%, #1f2937 60%, #171e29 100%)",
                    }}>
                      {/* Parking bay grid */}
                      {Array.from({ length: size * size }, (_, i) => {
                        const row = Math.floor(i / size);
                        const col = i % size;
                        return <span
                          key={`cell-${i}`}
                          aria-hidden="true"
                          className={`pointer-events-none absolute border border-white/[0.055] ${row === exitRow ? "bg-white/[0.035]" : ""}`}
                          style={{ left: `${(col / size) * 100}%`, top: `${(row / size) * 100}%`, width: `${100 / size}%`, height: `${100 / size}%` }}
                        />;
                      })}

                      {/* Exit gate at the right edge of the exit row */}
                      {(() => {
                        const gateStyle = {
                          left: `${((size - 1) / size) * 100}%`,
                          top: `${(exitRow / size) * 100}%`,
                          width: `${100 / size}%`,
                          height: `${100 / size}%`,
                        } as const;
                        if (exitClear && !paused) {
                          return <button
                            type="button"
                            onClick={exitTarget}
                            aria-label="Drive your car out through the exit"
                            title="Exit — drive your car out"
                            className="absolute z-10 grid place-items-center rounded-md border-2 border-dashed border-emerald-300 bg-emerald-400/25 text-emerald-50 shadow-[0_0_18px_rgba(52,211,153,0.35)] transition hover:bg-emerald-400/40 animate-pulse"
                            style={gateStyle}
                          >
                            <ArrowRight className="h-1/2 w-1/2" />
                          </button>;
                        }
                        return <span
                          aria-hidden="true"
                          className="pointer-events-none absolute z-0 grid place-items-center rounded-md border border-dashed border-emerald-300/35 text-emerald-200/35"
                          style={gateStyle}
                        >
                          <ArrowRight className="h-1/2 w-1/2" />
                        </span>;
                      })()}

                      {/* Highlighted slide targets for the selected vehicle */}
                      {selected && !game.state.won && targets.map((pos) => {
                        const h = selected.orientation === "h";
                        const row = h ? selected.row : pos;
                        const col = h ? pos : selected.col;
                        return <button
                          key={`target-${pos}`}
                          type="button"
                          disabled={paused}
                          onClick={() => slideVehicle(selected.id, pos)}
                          aria-label={`Slide ${selectedColor?.name ?? ""} ${selected.orientation === "h" ? "horizontal" : "vertical"} vehicle to row ${row + 1}, column ${col + 1}`}
                          className="absolute z-10 grid place-items-center rounded-[18%] border-2 border-dashed border-amber-300/90 bg-amber-300/20 text-amber-100/90 transition hover:bg-amber-300/35"
                          style={{
                            left: `${(col / size) * 100}%`,
                            top: `${(row / size) * 100}%`,
                            width: `${((h ? selected.length : 1) / size) * 100}%`,
                            height: `${((h ? 1 : selected.length) / size) * 100}%`,
                          }}
                        >
                          <span aria-hidden="true" className="text-[clamp(10px,2.8cqw,22px)] font-black leading-none">{h ? "↔" : "↕"}</span>
                        </button>;
                      })}

                      {/* Hint destination */}
                      {hintMove && !game.state.won && !hintMove.exited && hintMove.target !== undefined && (() => {
                        const v = game.state.vehicles.find((item) => item.id === hintMove.vehicleId);
                        if (!v || v.exited) return null;
                        const h = v.orientation === "h";
                        const row = h ? v.row : hintMove.target;
                        const col = h ? hintMove.target : v.col;
                        return <span
                          aria-hidden="true"
                          className="pointer-events-none absolute z-10 rounded-[18%] border-2 border-amber-400 bg-amber-300/30 animate-pulse"
                          style={{
                            left: `${(col / size) * 100}%`,
                            top: `${(row / size) * 100}%`,
                            width: `${((h ? v.length : 1) / size) * 100}%`,
                            height: `${((h ? 1 : v.length) / size) * 100}%`,
                          }}
                        />;
                      })()}

                      {/* Vehicles */}
                      {game.state.vehicles.map((vehicle) => {
                        if (vehicle.exited) return null;
                        const color = PARKING_LOT_COLORS[vehicle.color % PARKING_LOT_COLORS.length];
                        const isSelected = selectedVehicle === vehicle.id;
                        const isHinted = hintMove?.vehicleId === vehicle.id;
                        const h = vehicle.orientation === "h";
                        return <button
                          key={vehicle.id}
                          type="button"
                          disabled={paused || Boolean(game.state.won)}
                          onClick={() => tapVehicle(vehicle)}
                          aria-label={`${vehicle.kind === "target" ? "Your" : color.name} ${h ? "horizontal" : "vertical"} ${VEHICLE_KIND_LABELS[vehicle.kind]}, ${vehicle.length} cells${isSelected ? ", selected" : ""}${isHinted ? ", hinted" : ""}`}
                          className={`absolute z-20 rounded-[22%] transition-[left,top,width,height,transform] duration-200 ${isSelected ? "z-30" : ""} ${isHinted ? "z-30" : ""} ${paused ? "opacity-80" : ""}`}
                          style={{
                            left: `${(vehicle.col / size) * 100}%`,
                            top: `${(vehicle.row / size) * 100}%`,
                            width: `${((h ? vehicle.length : 1) / size) * 100}%`,
                            height: `${((h ? 1 : vehicle.length) / size) * 100}%`,
                          }}
                        >
                          {renderVehicleBody(
                            vehicle,
                            isSelected
                              ? `ring-4 ring-amber-300 ring-offset-slate-900 ${vehicle.kind === "target" ? "ring-offset-[5px]" : "ring-offset-1"}`
                              : isHinted
                                ? `ring-4 ring-amber-400 animate-pulse ${vehicle.kind === "target" ? "ring-offset-[5px] ring-offset-slate-900" : ""}`
                                : "hover:brightness-110",
                          )}
                        </button>;
                      })}

                      {/* Target driving off the board after a win */}
                      {exitingTarget && (() => {
                        const v = exitingTarget.vehicle;
                        return <div
                          aria-hidden="true"
                          className="pointer-events-none absolute z-40"
                          style={{
                            left: `${(v.col / size) * 100}%`,
                            top: `${(v.row / size) * 100}%`,
                            width: `${(v.length / size) * 100}%`,
                            height: `${(1 / size) * 100}%`,
                            transform: exitingTarget.go ? "translateX(620%)" : "translateX(0)",
                            transition: "transform 700ms cubic-bezier(0.4, 0, 1, 1)",
                          }}
                        >
                          {renderVehicleBody(v, "")}
                        </div>;
                      })()}
                    </div>

                    {/* Concrete perimeter wall with an opening for the exit lane */}
                    {(() => {
                      const wallThickness = 3.5;
                      const exitTop = (exitRow / size) * 100;
                      const exitBottom = ((exitRow + 1) / size) * 100;
                      const wallClass = "pointer-events-none absolute z-30 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),inset_0_-1px_0_rgba(2,6,23,0.55),0_0_8px_rgba(2,6,23,0.55)]";
                      const wallH = { backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,0.14) 0 1px, transparent 1px 16px), linear-gradient(180deg, #d7dee7 0%, #8b96a6 42%, #4b5563 100%)" };
                      const wallV = { backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.12) 0 1px, transparent 1px 16px), linear-gradient(90deg, #d7dee7 0%, #8b96a6 42%, #4b5563 100%)" };
                      return (
                        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
                          <div className={`${wallClass} left-0 right-0 top-0`} style={{ height: `${wallThickness}%`, ...wallH }} />
                          <div className={`${wallClass} bottom-0 left-0 right-0`} style={{ height: `${wallThickness}%`, ...wallH }} />
                          <div className={`${wallClass} bottom-0 left-0 top-0`} style={{ width: `${wallThickness}%`, ...wallV }} />
                          <div className={`${wallClass} right-0`} style={{ top: `${wallThickness}%`, height: `${Math.max(0, exitTop - wallThickness)}%`, width: `${wallThickness}%`, ...wallV }} />
                          <div className={`${wallClass} bottom-0 right-0`} style={{ height: `${Math.max(0, 100 - exitBottom - wallThickness)}%`, width: `${wallThickness}%`, ...wallV }} />
                          <div className="absolute right-0 border-y border-emerald-300/45 bg-gradient-to-l from-emerald-400/35 via-emerald-400/15 to-transparent" style={{ top: `${exitTop}%`, height: `${100 / size}%`, width: `${wallThickness}%` }} />
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}
            </div>
          </div>

          <GameStatsBar
            accent="orange"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: game.state.moves, suffix: "moves" },
              { key: "vehicles", icon: Car, value: `${cfg?.vehicles ?? game.state.vehicles.length}`, suffix: "vehicles" },
            ]}
          >
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-xs" onClick={resetBoard} aria-label="Reset parking lot"><RotateCcw className="h-3.5 w-3.5" /><span className="hidden sm:inline">Reset</span></Button>
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as ParkingLotDifficulty)} className="flex h-8 shrink-0 items-center rounded-lg border border-orange-200 bg-background px-1.5 text-[11px] font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-orange-400 dark:border-orange-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{PARKING_LOT_LEVELS[id].label}</option>)}
              </select>
            ) : null}
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {selected
              ? `${selected.kind === "target" ? "Your car" : `${selectedColor?.name ?? ""} ${VEHICLE_KIND_LABELS[selected.kind]}`} selected — tap a highlighted lane spot to slide it${selected.kind === "target" && exitClear ? ", or tap the EXIT gate to drive out" : ""} (Esc to cancel)`
              : exitClear
                ? "Exit lane clear! Tap your car or the green EXIT gate to drive out · Z undo · R reset"
                : "Tap any vehicle to select it, then tap a highlighted lane spot to slide it · Z undo · R reset"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} moves) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="end-run-actions flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-orange-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Free your car — slide the other vehicles out of its lane and drive it out through the exit on the right.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy, Medium, Hard, or Expert.",
              "Your car sits on the exit row and faces the opening on the right edge.",
              "Tap a vehicle to select it, then tap a highlighted spot to slide it there.",
              "Vehicles only move along their own lane — cars are 2 cells long; buses, trucks, and trailers are 3.",
              "Clear every vehicle from your car's lane, then tap the green EXIT gate or your car to drive out.",
              "Every puzzle is solvable; undo (Z) and reset (R) are always available.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-orange-500/10 text-xs font-bold text-orange-700 dark:text-orange-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Points, XP, and 💎 gems scale with the level, solve time, and move efficiency. A slide can move a vehicle several cells in one move — only each move counts.</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-orange-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Tap a vehicle", "Selects it and highlights every lane spot it can slide to"],
                ["Tap a highlighted spot", "Slides the selected vehicle there"],
                ["Tap the same vehicle", "Deselects it"],
                ["Tap your car again", "Drives it out when its lane is clear"],
                ["Green EXIT gate", "Drives your car out when its lane is clear"],
                ["Undo button", "Reverses the last move"],
                ["Reset button", "Restores the starting parking lot"],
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
                ["1 – 9", "Select a vehicle"],
                ["Z or U", "Undo the last move"],
                ["R", "Reset the parking lot to the start"],
                ["Esc", "Deselect the current vehicle"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-orange-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Parking Lot is the classic Rush Hour sliding-block puzzle — a
            packed car park where one car is boxed in by buses, trucks,
            trailers, and other cars. Every vehicle sits across its own
            lane, and it can only slide forwards or backwards along that
            lane, never turn or jump another vehicle.
          </p>
          <p>
            The goal is simple to understand and surprisingly deep to solve:
            move the blockers just far enough to clear the exit row, then
            drive your car out through the opening on the right. Good
            solvers think backwards — which vehicle has to move last, and
            what needs to shift to free it?
          </p>
          <p>
            This version deals four hand-tuned difficulty levels on a 6×6
            car park from a gentle starter to a seriously gridlocked expert
            jam, a daily challenge with a shared seed, head-to-head duels,
            and persistent stats.
          </p>
        </div>
      </DialogContent>
    </Dialog>

  </main>;
}
