import React from "react";
import { useLocation, useSearch } from "wouter";
import { BookOpen, Check, Clock3, Droplets, Flag, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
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
  createLiquidTubeGame, parseLiquidTubeGame, liquidTubeScore, serializeLiquidTubeGame,
  applyLiquidTubePour, undoLiquidTubePour, canPour, suggestLiquidTubePour,
  LIQUID_TUBE_LEVELS, LIQUID_TUBE_COLORS, LIQUID_TUBE_DIFFICULTIES,
  type LiquidTubeDifficulty, type LiquidTubeGameState, type LiquidTubeHintMove,
  liquidTubeProgress,
} from "@/lib/liquid-tube";
import { recordLiquidTubeCompletion } from "@/lib/liquid-tube-stats";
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

const SAVE_KEY = "brain-games-liquid-tube-session";
const POUR_MS = 1150;
const WIN_STEP_MS = 520;

type WinPourMove = { src: number; dst: number; color: number; amount: number };

// On a won board every tube is uniform, but a color's units can still be
// split across several tubes (e.g. green as [3]+[1]). The outro consolidates
// each color into a single full tube: the longest tube of that color is the
// target and the others pour into it. Already-complete tubes never move.
function computeWinPours(tubes: number[][], capacity: number): WinPourMove[] {
  const sim = tubes.map((t) => [...t]);
  const byColor = new Map<number, number[]>();
  sim.forEach((tube, i) => {
    if (tube.length === 0) return;
    const c = tube[0];
    const list = byColor.get(c) ?? [];
    list.push(i);
    byColor.set(c, list);
  });
  const moves: WinPourMove[] = [];
  for (const [color, idxs] of byColor) {
    idxs.sort((a, b) => sim[b].length - sim[a].length || a - b);
    const dst = idxs[0];
    for (const src of idxs.slice(1)) {
      while (sim[src].length > 0 && sim[dst].length < capacity) {
        const amount = Math.min(sim[src].length, capacity - sim[dst].length);
        for (let i = 0; i < amount; i++) { sim[dst].push(color); sim[src].pop(); }
        moves.push({ src, dst, color, amount });
      }
    }
  }
  return moves;
}

type LiquidTubeReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type LiquidTubeChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: LiquidTubeDifficulty;
  seed: number;
  state: LiquidTubeGameState;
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
    if (!raw || typeof raw.difficulty !== "string" || !LIQUID_TUBE_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseLiquidTubeGame(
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

export default function LiquidTubePage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = LIQUID_TUBE_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? LIQUID_TUBE_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? LIQUID_TUBE_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<LiquidTubeReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<LiquidTubeChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [selectedTube, setSelectedTube] = React.useState<number | null>(null);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<LiquidTubeGameState | null>(null);
  const selectedRef = React.useRef<number | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  // Pour animation: liquid visibly travels from src to dst before the move commits.
  const [pourAnim, setPourAnim] = React.useState<{ src: number; dst: number; color: number; amount: number; next: LiquidTubeGameState } | null>(null);
  const [pourProgress, setPourProgress] = React.useState(0);
  // Win outro: after the final pour, each sorted tube lifts and pours its
  // color into a spare tube one at a time before the result screen opens.
  const [winShow, setWinShow] = React.useState(false);
  const [winStep, setWinStep] = React.useState(-1);
  const winTimersRef = React.useRef<number[]>([]);
  const pouringRef = React.useRef(false);
  const pourRafRef = React.useRef<number | null>(null);
  const tubeRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const tubesRowRef = React.useRef<HTMLDivElement | null>(null);
  // Tube geometry captured once at pour start — getBoundingClientRect would
  // otherwise include the previous frame's transform and feed back into the pose.
  const pourGeomRef = React.useRef<{ srcCx: number; srcBottom: number; dstCx: number; dstTop: number; h: number } | null>(null);

  usePageMeta({
    title: "Liquid Tube Game | Play Brain Games",
    description: "Pour colored liquid between tubes until every tube holds a single color. Plan each pour carefully — a classic water-sort puzzle with four difficulty levels, daily challenges, and duels.",
    path: "/liquid-tube",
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
    selectedRef.current = selectedTube;
  }, [selectedTube]);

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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeLiquidTubeGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    winTimersRef.current.forEach((t) => window.clearTimeout(t));
    if (pourRafRef.current) cancelAnimationFrame(pourRafRef.current);
  }, []);

  const finishRound = React.useCallback((finalState: LiquidTubeGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = liquidTubeScore(current.difficulty, elapsedRef.current, finalState.moves);
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setSelectedTube(null);
    if (won) {
      setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3200);
    }
    const level = LIQUID_TUBE_LEVELS[current.difficulty];
    recordLiquidTubeCompletion(profileId, current.difficulty, level.colors, finalState.moves, elapsedRef.current, score, won);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated, elapsedRef.current, score, won);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  // Victory outro: freeze the timer, then play the consolidation pours —
  // split colors merge into their proper full tube — before results open.
  const startWinCelebration = (finalState: LiquidTubeGameState) => {
    const capacity = LIQUID_TUBE_LEVELS[activeGameRef.current?.difficulty ?? "easy"].capacity;
    const moveCount = computeWinPours(finalState.tubes, capacity).length;
    if (moveCount === 0) { finishRound(finalState); return; }
    setPaused(true);
    setWinShow(true);
    setWinStep(-1);
    for (let k = 0; k < moveCount; k++) {
      winTimersRef.current.push(window.setTimeout(() => setWinStep(k), 350 + k * WIN_STEP_MS));
    }
    winTimersRef.current.push(window.setTimeout(() => {
      setWinShow(false);
      setWinStep(-1);
      finishRound(finalState);
    }, 350 + moveCount * WIN_STEP_MS + 700));
  };

  const endRunEarly = () => {
    if (!game || finishedRef.current) return;
    setEndConfirm(false);
    winTimersRef.current.forEach((t) => window.clearTimeout(t));
    winTimersRef.current = [];
    setWinShow(false); setWinStep(-1); setPaused(false);
    const current = stateRef.current;
    if (current) finishRound(current);
  };

  const pour = (src: number, dst: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || pouringRef.current) return;
    const level = LIQUID_TUBE_LEVELS[current.difficulty];
    if (!canPour(current.tubes, level.capacity, src, dst)) return;
    setStarted(true);
    const next = applyLiquidTubePour(current, src, dst);
    if (!next) return;
    sounds.click();
    const amount = current.tubes[src].length - next.tubes[src].length;
    const color = current.tubes[src][current.tubes[src].length - 1];
    // Snapshot tube geometry now, while no pour transform is applied.
    const wrap = tubesRowRef.current;
    const a = tubeRefs.current[src];
    const b = tubeRefs.current[dst];
    if (wrap && a && b) {
      const wr = wrap.getBoundingClientRect();
      const ar = a.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      pourGeomRef.current = {
        srcCx: ar.left + ar.width / 2 - wr.left,
        srcBottom: ar.bottom - wr.top,
        dstCx: br.left + br.width / 2 - wr.left,
        dstTop: br.top - wr.top,
        h: ar.height,
      };
    } else {
      pourGeomRef.current = null;
    }
    pouringRef.current = true;
    setPourAnim({ src, dst, color, amount, next });
    setPourProgress(0);
    setSelectedTube(null);
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / POUR_MS);
      setPourProgress(p);
      if (p < 1) {
        pourRafRef.current = requestAnimationFrame(tick);
        return;
      }
      pourRafRef.current = null;
      pouringRef.current = false;
      pourGeomRef.current = null;
      setPourAnim(null);
      stateRef.current = next;
      setGame((g) => g ? { ...g, state: next } : g);
      if (next.won) {
        sounds.note();
        startWinCelebration(next);
      }
    };
    pourRafRef.current = requestAnimationFrame(tick);
  };

  const tapTube = (index: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || pouringRef.current) return;
    if (selectedRef.current === null) {
      if (current.tubes[index].length === 0) return;
      setStarted(true);
      setSelectedTube(index);
      sounds.click();
      return;
    }
    if (selectedRef.current === index) {
      setSelectedTube(null);
      return;
    }
    pour(selectedRef.current, index);
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || pouringRef.current || current.history.length === 0) return;
    sounds.click();
    const next = undoLiquidTubePour(current);
    if (!next) return;
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused || pouringRef.current) return;
    sounds.click();
    const fresh = createLiquidTubeGame(current.difficulty, current.seed);
    stateRef.current = fresh;
    setSelectedTube(null);
    setGame((g) => g ? { ...g, state: fresh } : g);
  };

  // Hint: 1-ply solver suggests the best pour (src -> dst tubes).
  const [hintMove, setHintMove] = React.useState<LiquidTubeHintMove | null>(null);
  const hintTimerRef = React.useRef<number | null>(null);
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || pouringRef.current) return;
    const move = suggestLiquidTubePour(current);
    if (!move) return;
    sounds.click();
    setHintMove(move);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintMove(null), 3500);
    setGame((g) => (g ? { ...g, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
  }, [game, runFinished, paused, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);
  React.useEffect(() => () => { if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current); }, []);

  // Keyboard controls: digits select/pour tubes, Z or U undo, R reset.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      const digit = Number(key);
      if (Number.isInteger(digit) && digit >= 1 && digit <= 8 && stateRef.current) {
        const index = digit - 1;
        if (index < stateRef.current.tubes.length) {
          event.preventDefault();
          tapTube(index);
        }
        return;
      }
      if (key === "z" || key === "u") {
        undoMove();
      } else if (key === "r") {
        resetBoard();
      } else if (key === "escape") {
        setSelectedTube(null);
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
          const created = await customFetch<{ id: number }>("/api/liquid-tube-games", {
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
      let result: LiquidTubeReward;
      try {
        result = await customFetch<LiquidTubeReward>(`/api/liquid-tube-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: liquidTubeProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/liquid-tube-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["liquid-tube-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Liquid Tube] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: LiquidTubeDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createLiquidTubeGame(level, boardSeed),
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    winTimersRef.current.forEach((t) => window.clearTimeout(t));
    winTimersRef.current = [];
    setWinShow(false); setWinStep(-1);
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false); setSelectedTube(null);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/liquid-tube?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/liquid-tube?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/liquid-tube?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/liquid-tube-games", {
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
    const requestedDifficulty = query.get("difficulty") as LiquidTubeDifficulty | null;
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
        const detail = await customFetch<LiquidTubeChallengeResult>(`/api/liquid-tube-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/liquid-tube");
    const cfg = LIQUID_TUBE_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🧪 ${cfg.label} Liquid Tube: ${game.state.won ? "all tubes sorted!" : "gave up"} in ${fmt(elapsed)} with ${game.state.moves} pours!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Liquid Tube result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#0891b2",
        filename: "liquid-tube-result.png",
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
    const cfg = LIQUID_TUBE_LEVELS[game.difficulty];
    const won = game.state.won;
    const finalScore = liquidTubeScore(game.difficulty, elapsed, game.state.moves);
    const sortedCount = game.state.tubes.filter((t) => t.length === cfg.capacity && t.every((c) => c === t[0])).length;
    return <main className="mx-auto w-full max-w-lg space-y-4 px-3 py-5 sm:px-6 sm:py-8">
      {showConfetti && <Confetti />}
      <section className={`relative isolate overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-center text-white shadow-xl sm:p-6 ${won ? "from-cyan-500 via-sky-500 to-blue-600 shadow-cyan-500/20" : "from-slate-600 via-slate-700 to-slate-800 shadow-slate-500/20"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🧪"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/75">{game.dailyDate ? "Daily Liquid Tube" : "Liquid Tube"} {won ? "sorted" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Every tube sorted!" : "Run ended"}</h1>
          <p className="text-sm text-white/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} pours · {sortedCount}/{game.state.tubes.length} tubes clean · Score {finalScore.toLocaleString()}</p>
          {game.dailyDate && <p className="text-sm font-semibold text-white/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-cyan-100">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-white">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=liquid-tube")}><Trophy className="h-4 w-4"/> Return to Liquid Tube challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = LIQUID_TUBE_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-cyan-500 bg-cyan-50 dark:bg-cyan-950/30" : "border-border hover:border-cyan-300 hover:bg-cyan-50/60 dark:hover:bg-cyan-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.colors} colors · {level.tubes} tubes</span>
            </button>;
          })}
        </div>
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/liquid-tube-daily-challenge" hrefFor={(c) => `/liquid-tube?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/liquid-tube-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/liquid-tube")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=liquid-tube")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Pours", value: `${game.state.moves.toLocaleString()}` },
          { icon: LayoutGrid, label: "Score", value: finalScore.toLocaleString() },
          { icon: Zap, label: "Result", value: won ? "Sorted" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-cyan-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-cyan-200 bg-card p-4 text-center dark:border-cyan-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished with {game.state.moves} pours. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? LIQUID_TUBE_LEVELS[game.difficulty] : null;
  const capacity = cfg?.capacity ?? 4;
  const sortedCount = game ? game.state.tubes.filter((t) => t.length === capacity && t.every((c) => c === t[0])).length : 0;
  // Liquid transfer is gated to the final horizontal-hold phase: the source
  // tube first lifts, carries over, and settles flat with its mouth on the
  // destination rim — only then does the liquid actually pour.
  const pourFill = (() => {
    const t = Math.min(1, Math.max(0, (pourProgress - 0.8) / 0.2));
    return t * t * (3 - 2 * t);
  })();
  // While a pour animates, tubes render a preview: src drains gradually, dst fills.
  // Plain computation (not a hook) — this component has early result-screen returns.
  const viewTubes = !game || !pourAnim ? game?.state.tubes : (() => {
    const tubes = game.state.tubes.map((t) => [...t]);
    const moved = Math.round(pourAnim.amount * pourFill);
    tubes[pourAnim.src] = [...pourAnim.next.tubes[pourAnim.src]];
    for (let i = 0; i < pourAnim.amount - moved; i++) tubes[pourAnim.src].push(pourAnim.color);
    tubes[pourAnim.dst] = [...game.state.tubes[pourAnim.dst], ...Array<number>(moved).fill(pourAnim.color)];
    return tubes;
  })();

  // Pose for the source tube while a pour animates, driven each frame by
  // pourProgress: lift vertically → carry over the destination tilted →
  // settle mouth-over-rim like a real pour. Uses the geometry snapshot taken
  // at pour start so the tube's own transform can't feed back into the math.
  const pourPose = (() => {
    if (!game || !pourAnim) return null;
    const g = pourGeomRef.current;
    if (!g) return null;
    const { srcCx, srcBottom, dstCx, dstTop, h } = g;
    const dir = dstCx >= srcCx ? 1 : -1;
    const theta = (dir * 90 * Math.PI) / 180;
    // Final pose: the source tube lies horizontal, its mouth resting on the
    // destination rim — vertical dst tube, horizontal src.
    const fx = dstCx - h * Math.sin(theta);
    const fy = dstTop + 2 + h * Math.cos(theta);
    // Key poses (pivot = bottom-center position in wrap coords, deg = tilt).
    const liftY = srcBottom - Math.min(h * 0.55, 85);           // risen in place
    const carryX = fx;                                          // arrive over the dst
    const carryY = srcBottom - 120;                             // high enough to clear the row
    const rCarry = dir * 55;
    const rFinal = dir * 90;
    const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
    const p = pourProgress;
    let px: number, py: number, pr: number;
    if (p < 0.3) {
      const t = smooth(p / 0.3);
      px = srcCx; py = srcBottom + (liftY - srcBottom) * t; pr = 0;
    } else if (p < 0.58) {
      const t = smooth((p - 0.3) / 0.28);
      px = srcCx + (carryX - srcCx) * t;
      py = liftY + (carryY - liftY) * t;
      pr = rCarry * t;
    } else if (p < 0.8) {
      const t = smooth((p - 0.58) / 0.22);
      px = carryX + (fx - carryX) * t;
      py = carryY + (fy - carryY) * t;
      pr = rCarry + (rFinal - rCarry) * t;
    } else {
      // Horizontal hold: tube stays flat, mouth on the dst rim, while the
      // liquid pours (pourFill drives the transfer).
      px = fx; py = fy; pr = rFinal;
    }
    return { tx: px - srcCx, ty: py - srcBottom, deg: pr };
  })();

  // Win outro: the consolidation pours for the current step, plus a tube view
  // with the completed pours applied so colors visibly merge into place.
  const winMoves = winShow && game ? computeWinPours(game.state.tubes, capacity) : [];
  const activeWinMove = winStep >= 0 && winStep < winMoves.length ? winMoves[winStep] : null;
  const winViewTubes = winShow && game ? (() => {
    const tubes = game.state.tubes.map((t) => [...t]);
    for (let k = 0; k <= winStep && k < winMoves.length; k++) {
      const m = winMoves[k];
      for (let i = 0; i < m.amount; i++) { tubes[m.dst].push(m.color); tubes[m.src].pop(); }
    }
    return tubes;
  })() : null;
  const displayTubes = winViewTubes ?? viewTubes ?? game?.state.tubes;
  const winPour = (() => {
    if (!activeWinMove || !game) return null;
    const wrap = tubesRowRef.current;
    const a = tubeRefs.current[activeWinMove.src];
    const b = tubeRefs.current[activeWinMove.dst];
    if (!wrap || !a || !b) return null;
    const wr = wrap.getBoundingClientRect();
    const ar = a.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    const h = ar.height;
    const aCx = ar.left + ar.width / 2 - wr.left;
    const aBottom = ar.bottom - wr.top;
    const bCx = br.left + br.width / 2 - wr.left;
    const bTop = br.top - wr.top;
    const dir = bCx >= aCx ? 1 : -1;
    const deg = dir * 90;
    const rad = (deg * Math.PI) / 180;
    // Same pose as a real pour: the tube ends up horizontal with its mouth
    // resting on the destination rim.
    const tx = bCx - h * Math.sin(rad) - aCx;
    const ty = bTop + 2 + h * Math.cos(rad) - aBottom;
    return { tx, ty, deg, dst: activeWinMove.dst, color: activeWinMove.color };
  })();

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Liquid Tube"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Sort every color"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"liquid-tube"}
      className="border-cyan-200/80 bg-gradient-to-br from-cyan-50 via-white to-sky-50 shadow-cyan-500/10 dark:border-cyan-800/60 dark:from-cyan-950/60 dark:via-card dark:to-sky-950/60"
    />
    <div className="grid gap-4 sm:gap-5">
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => setLocation("/liquid-tube?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-cyan-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-cyan-50 dark:border-cyan-800/50 dark:hover:bg-cyan-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-cyan-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-cyan-700 dark:text-cyan-300">Resume Liquid Tube</span><span className="block text-xs text-muted-foreground">{LIQUID_TUBE_LEVELS[saved.difficulty].label} · {saved.state.moves} pours</span></span><span className="text-lg text-cyan-600">→</span></button> : null; })()}
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-cyan-200/80 bg-gradient-to-br from-white via-cyan-50 to-sky-50 p-3 shadow-xl shadow-cyan-500/10 dark:border-cyan-800/50 dark:from-card dark:via-cyan-950/35 dark:to-sky-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-cyan-300/25 blur-2xl dark:bg-cyan-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-cyan-200/70 bg-white/65 px-3 py-3 dark:border-cyan-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="liquid-tube" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to pour?</h2><p className="text-xs leading-relaxed text-muted-foreground">Tap a tube, then tap another to pour. Group every color into its own tube to win.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-cyan-200/70 bg-white/70 p-1 sm:grid dark:border-cyan-800/50 dark:bg-slate-950/30">
                {[0, 1, 2].map((i) => <span key={i} className="grid h-3 w-3 place-items-center"><span className={`h-2.5 w-2.5 rounded-sm ${LIQUID_TUBE_COLORS[i].bg}`} /></span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-cyan-700 dark:text-cyan-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = LIQUID_TUBE_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-cyan-200/80 bg-gradient-to-br from-cyan-50 to-sky-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-cyan-400 hover:shadow-md active:scale-[0.98] dark:border-cyan-800/60 dark:from-cyan-950/45 dark:to-sky-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-cyan-500/10 text-cyan-600 group-hover:bg-cyan-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.colors} colors · {level.tubes} tubes</span>
                </button>;
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setLocation("/profile?tab=liquid-tube")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-cyan-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-cyan-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/liquid-tube")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-cyan-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-cyan-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/liquid-tube-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-cyan-100 dark:border-cyan-800/40 dark:bg-cyan-950/40 dark:hover:bg-cyan-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Liquid Tube</span><span className="block text-xs text-muted-foreground">One shared puzzle each day</span></span>
            <span className="text-cyan-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"liquid-tube"}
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
            id="liquid-tube-guidance"
            title="More Liquid Tube guidance"
            className="rounded-2xl border border-cyan-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Liquid Tube</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Tap a tube to pick it up, then tap another tube to pour.
                  Liquid only flows onto a matching color or an empty tube —
                  your job is to gather each color into a single tube.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Match the top color</h3>
                  <p className="mt-1">You can only pour onto a tube whose top layer matches the color you're pouring — or an empty tube. Plan which color goes where before you commit.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Use the empty tubes</h3>
                  <p className="mt-1">Empty tubes are precious. Pour a blocking color aside, free the tube you need, then pour back. Wasting an empty tube early makes puzzles much harder.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Fewer pours, more points</h3>
                  <p className="mt-1">Score rewards clean solves — every pour counts. Undo (Z) is free, so experiment freely, but try to see two or three pours ahead.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels deal everyone the identical tubes — pure puzzle skill decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

          <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-cyan-600" /> Rules</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>Sort the colors — pour liquid between tubes until every tube holds a single color.</p>
                <ul className="list-none space-y-2">
                  {[
                    "Choose a difficulty — Easy, Medium, Hard, or Expert.",
                    "Tap a tube to select it, then tap another tube to pour.",
                    "You can only pour onto a matching top color or an empty tube.",
                    "The round ends when every tube is a single color — or when you give up.",
                    "Every puzzle is solvable; undo (Z) and reset (R) are always available.",
                  ].map((rule, index) => (
                    <li key={rule} className="flex gap-2">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-cyan-500/10 text-xs font-bold text-cyan-700 dark:text-cyan-300">{index + 1}</span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
                <p className="pt-1">Points, XP, and 💎 gems scale with the level, solve time, and pour efficiency.</p>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-cyan-600" /> Controls</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div>
                  <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
                  <div className="space-y-1.5 text-muted-foreground">
                    {[
                      ["Tap a tube", "Selects it as the pour source"],
                      ["Tap another tube", "Pours the top color across"],
                      ["Tap the same tube", "Deselects it"],
                      ["Undo button", "Reverses the last pour"],
                      ["Reset button", "Restores the starting tubes"],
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
                      ["1 – 8", "Select a tube, then another to pour"],
                      ["Z or U", "Undo the last pour"],
                      ["R", "Reset the tubes to the start"],
                      ["Esc", "Deselect the current tube"],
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
                <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-cyan-600" /> Backstory</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>
                  Liquid Tube is the mobile-era descendant of the water-sort
                  puzzle that swept puzzle apps in the early 2010s. Its rule
                  is beautifully simple: pour colored liquid between tubes,
                  but only onto a matching color or an empty tube — then sort
                  every color into its own vessel.
                </p>
                <p>
                  The constraint is what makes it devilish. A single careless
                  pour can trap a color beneath another, and the two spare
                  empty tubes are your only escape route. Experts think in
                  terms of "unblocking" — freeing the colors you need before
                  you need them.
                </p>
                <p>
                  This version deals four lab sizes from a gentle 3-color
                  starter to a brain-melting 6-color expert board, a daily
                  challenge with a shared seed, head-to-head duels, and
                  persistent stats.
                </p>
              </div>
            </DialogContent>
          </Dialog>
        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <div className="mb-2 flex flex-nowrap items-center gap-1 overflow-x-auto justify-center rounded-xl border border-cyan-200/80 bg-gradient-to-br from-cyan-50 via-white to-sky-100 px-2 py-1.5 dark:border-cyan-800/60 dark:from-cyan-950/60 dark:via-card dark:to-sky-950/60 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3">
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as LiquidTubeDifficulty)} className="h-8 shrink-0 rounded-lg border border-cyan-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-cyan-400 dark:border-cyan-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{LIQUID_TUBE_LEVELS[id].label}</option>)}
              </select>
            ) : null}
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={game.state.history.length === 0 || game.state.won} onClick={undoMove} aria-label="Undo pour"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={resetBoard} aria-label="Reset tubes"><RotateCcw className="h-4 w-4" /><span className="hidden sm:inline">Reset</span></Button>
            {paused && !winShow && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-cyan-100 px-2.5 font-bold text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={winShow} onClick={() => setPaused((p) => !p)}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)}><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </div>

          {/* Tubes */}
          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-900 via-slate-900 to-slate-950 p-3 shadow-lg shadow-slate-900/30 sm:p-4">
              <div aria-hidden="true" className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 -right-8 h-44 w-44 rounded-full bg-sky-500/10 blur-3xl" />
              <div ref={tubesRowRef} className="relative flex items-end justify-center gap-2 pb-2 pt-14 sm:gap-3 sm:pt-16" role="group" aria-label="Liquid tubes">
                {(displayTubes ?? game.state.tubes).map((tube, index) => {
                  const uniform = tube.length === 0 || tube.every((c) => c === tube[0]);
                  const isSelected = selectedTube === index;
                  const isHintSrc = hintMove?.src === index;
                  const isHintDst = hintMove?.dst === index;
                  const isPourSrc = pourAnim?.src === index;
                  const canReceive = selectedTube !== null && selectedTube !== index && canPour(viewTubes ?? game.state.tubes, capacity, selectedTube, index);
                  const empty = tube.length === 0;
                  return (
                    <button
                      key={index}
                      ref={(el) => { tubeRefs.current[index] = el; }}
                      type="button"
                      disabled={paused || Boolean(game.state.won) || pouringRef.current}
                      onClick={() => tapTube(index)}
                      aria-label={`Tube ${index + 1}${empty ? " (empty)" : `, top color ${tube[tube.length - 1] + 1}`}${uniform && !empty ? ", sorted" : ""}${isSelected ? ", selected" : ""}`}
                      className={`group relative flex w-12 flex-col justify-end overflow-hidden rounded-b-[1.6rem] rounded-t-md border-2 px-[3px] pb-[3px] pt-1.5 transition-all duration-150 sm:w-14 ${
                        isHintSrc
                          ? "-translate-y-1 border-amber-300 bg-amber-950/60 shadow-[0_0_18px_rgba(251,191,36,0.4),inset_0_0_14px_rgba(251,191,36,0.15)] animate-pulse"
                          : isHintDst
                            ? "-translate-y-1 border-amber-400/80 bg-amber-950/50 shadow-[0_0_18px_rgba(251,191,36,0.3)] animate-pulse"
                            : isSelected
                          ? "-translate-y-1 border-cyan-300 bg-cyan-950/80 shadow-[0_0_18px_rgba(34,211,238,0.35),inset_0_0_14px_rgba(34,211,238,0.15)]"
                          : canReceive
                            ? "border-cyan-400/70 bg-cyan-950/50"
                            : uniform && !empty
                              ? "border-emerald-400/50 bg-cyan-950/40"
                              : "border-slate-600/80 bg-slate-950/60"
                      } shadow-[inset_0_0_14px_rgba(0,0,0,0.45)] ${paused && !winShow ? "opacity-80" : ""}`}
                      style={{
                        height: `${capacity * 34 + 18}px`,
                        ...(activeWinMove && activeWinMove.src === index && winPour
                          ? {
                              transform: `translate(${winPour.tx}px, ${winPour.ty}px) rotate(${winPour.deg}deg)`,
                              transformOrigin: "50% 100%",
                              transition: "transform 180ms ease-out",
                              zIndex: 30,
                            }
                          : {}),
                        ...(isPourSrc && pourPose
                          ? {
                              transform: `translate(${pourPose.tx}px, ${pourPose.ty}px) rotate(${pourPose.deg}deg)`,
                              transformOrigin: "50% 100%",
                              transition: "none",
                              zIndex: 30,
                            }
                          : {}),
                      }}
                    >
                      {/* Tube rim */}
                      <span className="absolute left-1/2 top-0.5 z-10 h-2 w-9 -translate-x-1/2 rounded-full border border-slate-400/40 bg-gradient-to-b from-slate-500/80 to-slate-700/80 shadow-sm" aria-hidden="true" />
                      {/* Liquid segments, bottom -> top */}
                      <span className="relative flex w-full flex-1 flex-col-reverse justify-start overflow-hidden rounded-b-[1.35rem]">
                        {Array.from({ length: capacity }, (_, slot) => {
                          // flex-col-reverse: slot 0 renders at the bottom = tube[0].
                          const colorIndex = slot < tube.length ? tube[slot] : null;
                          const isTop = slot === tube.length - 1;
                          return (
                            <span
                              key={slot}
                              className={`block w-full flex-1 ${colorIndex !== null ? `bg-gradient-to-b ${LIQUID_TUBE_COLORS[colorIndex].bg} shadow-[inset_0_2px_3px_rgba(255,255,255,0.35),inset_0_-2px_3px_rgba(0,0,0,0.25)]` : "bg-transparent"} ${isTop && colorIndex !== null ? "shadow-[inset_0_3px_5px_rgba(255,255,255,0.45),inset_0_-2px_3px_rgba(0,0,0,0.25)]" : ""}`}
                            />
                          );
                        })}
                        {/* Liquid surface meniscus */}
                        {!empty && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-0 right-0 z-10 h-2.5 -translate-y-1/2 rounded-[50%] bg-white/25 blur-[1px]"
                            style={{ bottom: `calc(${(tube.length / capacity) * 100}% - 6px)` }}
                          />
                        )}
                      </span>
                      {/* Glass shine */}
                      <span className="pointer-events-none absolute bottom-3 left-[3px] top-5 z-10 w-[5px] rounded-full bg-gradient-to-b from-white/30 via-white/10 to-transparent" aria-hidden="true" />
                      {/* Sorted check */}
                      {uniform && !empty && !game.state.won && (
                        <span className="absolute right-0.5 top-4 grid h-4 w-4 place-items-center rounded-full bg-emerald-400/90 text-[9px] font-black text-emerald-950" aria-hidden="true">✓</span>
                      )}
                      {/* Tube number */}
                      <span className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-slate-400">{index + 1}</span>
                    </button>
                  );
                })}
                {pourAnim && pourPose && pourFill > 0 && (() => {
                  const wrap = tubesRowRef.current;
                  const b = tubeRefs.current[pourAnim.dst];
                  if (!wrap || !b) return null;
                  const wr = wrap.getBoundingClientRect();
                  const br = b.getBoundingClientRect();
                  // The horizontal source tube's mouth rests at (dstCx, dstTop + 2).
                  // Stream from there down to the rising liquid surface inside dst.
                  const dstCx = br.left + br.width / 2 - wr.left;
                  const dstTop = br.top - wr.top;
                  const dstBottom = br.bottom - wr.top;
                  const dstTube = (viewTubes ?? game.state.tubes)[pourAnim.dst] ?? [];
                  const fillFrac = Math.min(1, dstTube.length / capacity);
                  const innerTop = dstTop + 8;
                  const innerBottom = dstBottom - 6;
                  const surfaceY = innerBottom - fillFrac * Math.max(1, innerBottom - innerTop);
                  const sx = dstCx;
                  const sy = dstTop;
                  const ex = dstCx;
                  const ey = Math.max(surfaceY, sy + 6);
                  const d = `M ${sx} ${sy} C ${sx - 3} ${(sy + ey) / 2} ${ex + 3} ${(sy + ey) / 2} ${ex} ${ey}`;
                  const hex = LIQUID_TUBE_COLORS[pourAnim.color]?.hex ?? "#22d3ee";
                  return (
                    <svg className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible" aria-hidden="true">
                      <path d={d} fill="none" stroke={hex} strokeWidth="7" strokeLinecap="round" opacity="0.85" />
                      <path d={d} fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
                      <circle r="6" fill={hex} stroke="white" strokeWidth="2">
                        <animateMotion dur={`${POUR_MS}ms`} repeatCount="1" path={d} />
                      </circle>
                    </svg>
                  );
                })()}
                {winShow && activeWinMove && winPour && (() => {
                  const wrap = tubesRowRef.current;
                  const a = tubeRefs.current[activeWinMove.src];
                  const b = tubeRefs.current[winPour.dst];
                  if (!wrap || !a || !b) return null;
                  const wr = wrap.getBoundingClientRect();
                  const ar = a.getBoundingClientRect();
                  const h = ar.height;
                  const rad = (winPour.deg * Math.PI) / 180;
                  // Mouth of the tilted+translated tube = bottom-center pivot
                  // rotated about itself, then translated into place.
                  const pivotX = ar.left + ar.width / 2 - wr.left + winPour.tx;
                  const pivotY = ar.bottom - wr.top + winPour.ty;
                  const sx = pivotX + h * Math.sin(rad);
                  const sy = pivotY - h * Math.cos(rad);
                  const br = b.getBoundingClientRect();
                  const ex = br.left + br.width / 2 - wr.left;
                  const ey = br.top - wr.top + 6;
                  const cx = (sx + ex) / 2 + (ex >= sx ? 10 : -10);
                  const cy = Math.min(sy, ey) - 26;
                  const d = `M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`;
                  const hex = LIQUID_TUBE_COLORS[winPour.color]?.hex ?? "#22d3ee";
                  return (
                    <svg className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible" aria-hidden="true">
                      <path d={d} fill="none" stroke={hex} strokeWidth="6" strokeLinecap="round" opacity="0.8" />
                      <path d={d} fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
                      <circle r="5" fill={hex} stroke="white" strokeWidth="2">
                        <animateMotion dur={`${WIN_STEP_MS}ms`} repeatCount="1" path={d} />
                      </circle>
                    </svg>
                  );
                })()}
              </div>
            </div>
          </div>
          <GameStatsBar
            accent="cyan"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "pours", icon: Move, value: game.state.moves, suffix: "pours" },
              { key: "sorted", icon: Droplets, value: `${sortedCount}/${cfg?.colors ?? 0}`, suffix: "colors sorted" },
            ]}
          />

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {selectedTube !== null
              ? `Tube ${selectedTube + 1} selected — tap a highlighted tube to pour (Esc to cancel)`
              : "Tap a tube, then tap another to pour · digits 1-" + game.state.tubes.length + " also work · Z undo · R reset"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} pours, {sortedCount} tube{sortedCount === 1 ? "" : "s"} sorted) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
