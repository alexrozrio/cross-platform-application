import React from "react";
import { useLocation, useSearch } from "wouter";
import { BookOpen, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Move, Palette, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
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
  createBallSortGame, parseBallSortGame, ballSortScore, serializeBallSortGame,
  applyBallSortMove, undoBallSortMove, canMoveBalls, suggestBallSortMove,
  BALL_SORT_LEVELS, BALL_SORT_COLORS, BALL_SORT_DIFFICULTIES,
  type BallSortDifficulty, type BallSortGameState, type BallSortHintMove,
  ballSortProgress,
} from "@/lib/ball-sort";
import { recordBallSortCompletion } from "@/lib/ball-sort-stats";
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

const SAVE_KEY = "brain-games-ball-sort-session";
// Ball flight timing: balls leave the source tube one at a time, arc over,
// and drop into the destination. Duration scales with the number of balls.
const BALL_LEAD_MS = 140;
const BALL_STAGGER_MS = 210;
const BALL_FLIGHT_MS = 360;

type WinMove = { src: number; dst: number; color: number; amount: number };

// Shaded sphere used for balls sitting in tubes and balls in flight.
function BallSphere({ hex, className = "" }: { hex: string; className?: string }) {
  return (
    <span
      className={`relative block rounded-full ${className}`}
      style={{
        background: `radial-gradient(circle at 34% 30%, color-mix(in srgb, ${hex} 55%, white), ${hex} 55%, color-mix(in srgb, ${hex} 72%, black))`,
        boxShadow: "inset -3px -4px 6px rgba(0,0,0,.30), inset 2px 3px 5px rgba(255,255,255,.35), 0 2px 5px rgba(0,0,0,.45)",
      }}
    >
      <span className="absolute left-[16%] top-[10%] h-[24%] w-[36%] rounded-full bg-white/70 blur-[1px]" aria-hidden="true" />
    </span>
  );
}

// On a won board every tube is uniform, but a color's units can still be
// split across several tubes (e.g. green as [3]+[1]). The outro consolidates
// each color into a single full tube: the longest tube of that color is the
// target and the others move into it. Already-complete tubes never move.
function computeWinMoves(tubes: number[][], capacity: number): WinMove[] {
  const sim = tubes.map((t) => [...t]);
  const byColor = new Map<number, number[]>();
  sim.forEach((tube, i) => {
    if (tube.length === 0) return;
    const c = tube[0];
    const list = byColor.get(c) ?? [];
    list.push(i);
    byColor.set(c, list);
  });
  const moves: WinMove[] = [];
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

type BallSortReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type BallSortChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: BallSortDifficulty;
  seed: number;
  state: BallSortGameState;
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
    if (!raw || typeof raw.difficulty !== "string" || !BALL_SORT_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseBallSortGame(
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

export default function BallSortPage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = BALL_SORT_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? BALL_SORT_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? BALL_SORT_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<BallSortReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<BallSortChallengeResult | null>(null);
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
  const stateRef = React.useRef<BallSortGameState | null>(null);
  const selectedRef = React.useRef<number | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  // Move animation: ball visibly travels from src to dst before the move commits.
  const [moveAnim, setMoveAnim] = React.useState<{ src: number; dst: number; color: number; amount: number; next: BallSortGameState } | null>(null);
  const [moveProgress, setMoveProgress] = React.useState(0);
  // Win outro: after the final move, each sorted tube lifts and moves its
  // color into a spare tube one at a time before the result screen opens.
  const [winShow, setWinShow] = React.useState(false);
  const [winStep, setWinStep] = React.useState(-1);
  const [winProgress, setWinProgress] = React.useState(0);
  const winTimersRef = React.useRef<number[]>([]);
  const movingRef = React.useRef(false);
  const moveRafRef = React.useRef<number | null>(null);
  const tubeRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const tubesRowRef = React.useRef<HTMLDivElement | null>(null);
  // Mouth positions captured at move start, in tubesRow wrap coordinates.
  const moveGeomRef = React.useRef<{
    srcCx: number; srcInnerB: number; srcLen: number;
    dstCx: number; dstInnerB: number; dstLen: number; slotH: number;
  } | null>(null);

  usePageMeta({
    title: "Ball Sort Game | Play Brain Games",
    description: "Move colored ball between tubes until every tube holds a single color. Plan each move carefully — a classic water-sort puzzle with four difficulty levels, daily challenges, and duels.",
    path: "/ball-sort",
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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeBallSortGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    winTimersRef.current.forEach((t) => window.clearTimeout(t));
    if (moveRafRef.current) cancelAnimationFrame(moveRafRef.current);
  }, []);

  const finishRound = React.useCallback((finalState: BallSortGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = ballSortScore(current.difficulty, elapsedRef.current, finalState.moves);
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setSelectedTube(null);
    if (won) {
      setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3200);
    }
    const level = BALL_SORT_LEVELS[current.difficulty];
    recordBallSortCompletion(profileId, current.difficulty, level.colors, finalState.moves, elapsedRef.current, score, won);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated, elapsedRef.current, score, won);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  // Victory outro: freeze the timer, then play the consolidation moves —
  // split colors merge into their proper full tube — before results open.
  const startWinCelebration = (finalState: BallSortGameState) => {
    const capacity = BALL_SORT_LEVELS[activeGameRef.current?.difficulty ?? "easy"].capacity;
    const moves = computeWinMoves(finalState.tubes, capacity);
    if (moves.length === 0) { finishRound(finalState); return; }
    setPaused(true);
    setWinShow(true);
    setWinStep(-1);
    setWinProgress(0);
    // Each consolidation move gets its own duration (scales with ball count);
    // steps are scheduled at cumulative offsets so flights never overlap.
    let offset = 350;
    const stepStarts: number[] = [];
    for (const m of moves) {
      stepStarts.push(offset);
      offset += BALL_LEAD_MS + m.amount * BALL_STAGGER_MS + BALL_FLIGHT_MS + 220;
    }
    moves.forEach((_, k) => {
      winTimersRef.current.push(window.setTimeout(() => setWinStep(k), stepStarts[k]));
    });
    winTimersRef.current.push(window.setTimeout(() => {
      setWinShow(false);
      setWinStep(-1);
      finishRound(finalState);
    }, offset + 500));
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

  const move = (src: number, dst: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || movingRef.current) return;
    const level = BALL_SORT_LEVELS[current.difficulty];
    if (!canMoveBalls(current.tubes, level.capacity, src, dst)) return;
    setStarted(true);
    const next = applyBallSortMove(current, src, dst);
    if (!next) return;
    sounds.click();
    const amount = current.tubes[src].length - next.tubes[src].length;
    const color = current.tubes[src][current.tubes[src].length - 1];
    // Snapshot tube geometry now — balls fly from their stacked positions.
    const wrap = tubesRowRef.current;
    const a = tubeRefs.current[src];
    const b = tubeRefs.current[dst];
    if (wrap && a && b) {
      const wr = wrap.getBoundingClientRect();
      const ar = a.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      moveGeomRef.current = {
        srcCx: ar.left + ar.width / 2 - wr.left,
        srcInnerB: ar.bottom - wr.top - 8,
        srcLen: current.tubes[src].length,
        dstCx: br.left + br.width / 2 - wr.left,
        dstInnerB: br.bottom - wr.top - 8,
        dstLen: current.tubes[dst].length,
        slotH: (ar.height - 14) / level.capacity,
      };
    } else {
      moveGeomRef.current = null;
    }
    movingRef.current = true;
    setMoveAnim({ src, dst, color, amount, next });
    setMoveProgress(0);
    setSelectedTube(null);
    const moveMs = BALL_LEAD_MS + amount * BALL_STAGGER_MS + BALL_FLIGHT_MS + 120;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / moveMs);
      setMoveProgress(p);
      if (p < 1) {
        moveRafRef.current = requestAnimationFrame(tick);
        return;
      }
      moveRafRef.current = null;
      movingRef.current = false;
      moveGeomRef.current = null;
      setMoveAnim(null);
      stateRef.current = next;
      setGame((g) => g ? { ...g, state: next } : g);
      if (next.won) {
        sounds.note();
        startWinCelebration(next);
      }
    };
    moveRafRef.current = requestAnimationFrame(tick);
  };

  const tapTube = (index: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || movingRef.current) return;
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
    move(selectedRef.current, index);
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || movingRef.current || current.history.length === 0) return;
    sounds.click();
    const next = undoBallSortMove(current);
    if (!next) return;
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused || movingRef.current) return;
    sounds.click();
    const fresh = createBallSortGame(current.difficulty, current.seed);
    stateRef.current = fresh;
    setSelectedTube(null);
    setGame((g) => g ? { ...g, state: fresh } : g);
  };

  // Hint: 1-ply solver suggests the best move (src -> dst tubes).
  const [hintMove, setHintMove] = React.useState<BallSortHintMove | null>(null);
  const hintTimerRef = React.useRef<number | null>(null);
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || movingRef.current) return;
    const move = suggestBallSortMove(current);
    if (!move) return;
    sounds.click();
    setHintMove(move);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintMove(null), 3500);
    setGame((g) => (g ? { ...g, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
  }, [game, runFinished, paused, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);
  React.useEffect(() => () => { if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current); }, []);

  // Keyboard controls: digits select/move tubes, Z or U undo, R reset.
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

  // Win outro: drive the active step's ball-flight progress with rAF. Each
  // step animates 0→1 over that move's duration, then the next step begins.
  React.useEffect(() => {
    if (!winShow || !game || winStep < 0) { setWinProgress(0); return; }
    const capacity = BALL_SORT_LEVELS[game.difficulty].capacity;
    const m = computeWinMoves(game.state.tubes, capacity)[winStep];
    if (!m) return;
    const dur = BALL_LEAD_MS + m.amount * BALL_STAGGER_MS + BALL_FLIGHT_MS + 120;
    setWinProgress(0);
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      setWinProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [winShow, winStep, game?.state.tubes, game?.difficulty]);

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
          const created = await customFetch<{ id: number }>("/api/ball-sort-games", {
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
      let result: BallSortReward;
      try {
        result = await customFetch<BallSortReward>(`/api/ball-sort-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: ballSortProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/ball-sort-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["ball-sort-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Ball Sort] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: BallSortDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createBallSortGame(level, boardSeed),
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
      ? `/ball-sort?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/ball-sort?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/ball-sort?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/ball-sort-games", {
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
    const requestedDifficulty = query.get("difficulty") as BallSortDifficulty | null;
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
        const detail = await customFetch<BallSortChallengeResult>(`/api/ball-sort-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/ball-sort");
    const cfg = BALL_SORT_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🧪 ${cfg.label} Ball Sort: ${game.state.won ? "all tubes sorted!" : "gave up"} in ${fmt(elapsed)} with ${game.state.moves} moves!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Ball Sort result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#0891b2",
        filename: "ball-sort-result.png",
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
    const cfg = BALL_SORT_LEVELS[game.difficulty];
    const won = game.state.won;
    const finalScore = ballSortScore(game.difficulty, elapsed, game.state.moves);
    const sortedCount = game.state.tubes.filter((t) => t.length === cfg.capacity && t.every((c) => c === t[0])).length;
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-4 px-3 py-5 sm:px-6 sm:py-8">
      {showConfetti && <Confetti />}
      <section className={`relative isolate overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-center text-white shadow-xl sm:p-6 ${won ? "from-cyan-500 via-sky-500 to-blue-600 shadow-cyan-500/20" : "from-slate-600 via-slate-700 to-slate-800 shadow-slate-500/20"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🧪"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/75">{game.dailyDate ? "Daily Ball Sort" : "Ball Sort"} {won ? "sorted" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Every tube sorted!" : "Run ended"}</h1>
          <p className="text-sm text-white/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} moves · {sortedCount}/{game.state.tubes.length} tubes clean · Score {finalScore.toLocaleString()}</p>
          {game.dailyDate && <p className="text-sm font-semibold text-white/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-cyan-100">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-white">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=ball-sort")}><Trophy className="h-4 w-4"/> Return to Ball Sort challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = BALL_SORT_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-cyan-500 bg-cyan-50 dark:bg-cyan-950/30" : "border-border hover:border-cyan-300 hover:bg-cyan-50/60 dark:hover:bg-cyan-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.colors} colors · {level.tubes} tubes</span>
            </button>;
          })}
        </div>
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/ball-sort-daily-challenge" hrefFor={(c) => `/ball-sort?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/ball-sort-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/ball-sort")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=ball-sort")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Moves", value: `${game.state.moves.toLocaleString()}` },
          { icon: LayoutGrid, label: "Score", value: finalScore.toLocaleString() },
          { icon: Zap, label: "Result", value: won ? "Sorted" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-cyan-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-cyan-200 bg-card p-4 text-center dark:border-cyan-800" aria-live="polite">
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

  const cfg = game ? BALL_SORT_LEVELS[game.difficulty] : null;
  const capacity = cfg?.capacity ?? 4;
  const tubeBaseH = capacity * 36 + 20;
  const tubeMaxH = capacity * 62 + 32;
  const tubeHeight = `clamp(${tubeBaseH}px, ${(tubeMaxH / 12.8).toFixed(2)}vw, ${tubeMaxH}px)`;
  const sortedCount = game ? game.state.tubes.filter((t) => t.length === capacity && t.every((c) => c === t[0])).length : 0;
  // Ball-flight timing shared by manual moves and the win outro. Each ball
  // leaves the source staggered, arcs to the destination, and lands.
  const moveDuration = (amount: number) => BALL_LEAD_MS + amount * BALL_STAGGER_MS + BALL_FLIGHT_MS + 120;
  const ballWindow = (i: number) => ({ depart: BALL_LEAD_MS + i * BALL_STAGGER_MS, land: BALL_LEAD_MS + i * BALL_STAGGER_MS + BALL_FLIGHT_MS });
  const departedCount = (elapsedMs: number, amount: number) =>
    Math.max(0, Math.min(amount, Math.floor((elapsedMs - BALL_LEAD_MS) / BALL_STAGGER_MS) + 1));
  const landedCount = (elapsedMs: number, amount: number) => {
    let n = 0;
    for (let i = 0; i < amount; i++) if (elapsedMs >= ballWindow(i).land) n++;
    return n;
  };
  type FlightGeom = {
    sx: number; sInnerB: number; sLen: number;
    dx: number; dInnerB: number; dLen: number; slotH: number;
  };
  // Balls currently airborne for a flight. Ball i departs from its stacked
  // position in the source (topmost first) and lands on top of the
  // destination stack — positions line up exactly with the tube view, so
  // balls appear to lift out of and drop into their slots.
  const flightBalls = (elapsedMs: number, amount: number, color: number, geom: FlightGeom | null) => {
    if (!geom) return [] as { key: number; x: number; y: number; u: number }[];
    const out: { key: number; x: number; y: number; u: number }[] = [];
    for (let i = 0; i < amount; i++) {
      const w = ballWindow(i);
      if (elapsedMs < w.depart || elapsedMs >= w.land) continue;
      const u = (elapsedMs - w.depart) / BALL_FLIGHT_MS;
      const sy = geom.sInnerB - (geom.sLen - i - 0.5) * geom.slotH;
      const dy = geom.dInnerB - (geom.dLen + i + 0.5) * geom.slotH;
      const cx = (geom.sx + geom.dx) / 2;
      const cy = Math.min(sy, dy) - Math.max(46, Math.abs(geom.dx - geom.sx) * 0.28);
      const e = u * u * (3 - 2 * u);
      const x = (1 - e) * (1 - e) * geom.sx + 2 * (1 - e) * e * cx + e * e * geom.dx;
      const y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * cy + e * e * dy;
      out.push({ key: i, x, y, u: e });
    }
    return out;
  };

  // While a move animates, tubes render a preview: src loses balls as they
  // depart, dst gains them as they land. Plain computation (not a hook) —
  // this component has early result-screen returns.
  const moveElapsedMs = moveAnim ? moveProgress * moveDuration(moveAnim.amount) : 0;
  const viewTubes = !game || !moveAnim ? game?.state.tubes : (() => {
    const tubes = game.state.tubes.map((t) => [...t]);
    const departed = departedCount(moveElapsedMs, moveAnim.amount);
    const landed = landedCount(moveElapsedMs, moveAnim.amount);
    tubes[moveAnim.src] = [...moveAnim.next.tubes[moveAnim.src]];
    for (let i = 0; i < moveAnim.amount - departed; i++) tubes[moveAnim.src].push(moveAnim.color);
    tubes[moveAnim.dst] = [...game.state.tubes[moveAnim.dst], ...Array<number>(landed).fill(moveAnim.color)];
    return tubes;
  })();
  const g = moveGeomRef.current;
  const moveFlights = moveAnim && g
    ? flightBalls(moveElapsedMs, moveAnim.amount, moveAnim.color, {
        sx: g.srcCx, sInnerB: g.srcInnerB, sLen: g.srcLen,
        dx: g.dstCx, dInnerB: g.dstInnerB, dLen: g.dstLen, slotH: g.slotH,
      })
    : [];

  // Win outro: consolidation moves play one at a time with the same ball
  // flight. winDone = completed moves; the active move's balls are airborne.
  const winMoves = winShow && game ? computeWinMoves(game.state.tubes, capacity) : [];
  const winDone = Math.min(winStep, winMoves.length);
  const activeWinMove = winStep >= 0 && winStep < winMoves.length ? winMoves[winStep] : null;
  const winElapsedMs = activeWinMove ? winProgress * moveDuration(activeWinMove.amount) : 0;
  const winViewTubes = winShow && game ? (() => {
    const tubes = game.state.tubes.map((t) => [...t]);
    for (let k = 0; k < winDone; k++) {
      const m = winMoves[k];
      for (let i = 0; i < m.amount; i++) { tubes[m.dst].push(m.color); tubes[m.src].pop(); }
    }
    if (activeWinMove) {
      const departed = departedCount(winElapsedMs, activeWinMove.amount);
      const landed = landedCount(winElapsedMs, activeWinMove.amount);
      // Reset src to its post-move state first (like viewTubes does for manual
      // moves), then add back the balls still aboard. dst keeps its pre-move
      // contents and only gains balls as they land.
      tubes[activeWinMove.src] = tubes[activeWinMove.src].slice(0, tubes[activeWinMove.src].length - activeWinMove.amount);
      for (let i = 0; i < activeWinMove.amount - departed; i++) tubes[activeWinMove.src].push(activeWinMove.color);
      for (let i = 0; i < landed; i++) tubes[activeWinMove.dst].push(activeWinMove.color);
    }
    return tubes;
  })() : null;
  const displayTubes = winViewTubes ?? viewTubes ?? game?.state.tubes;
  const winFlights = (() => {
    if (!activeWinMove || !game) return [] as { key: number; x: number; y: number; u: number }[];
    const wrap = tubesRowRef.current;
    const a = tubeRefs.current[activeWinMove.src];
    const b = tubeRefs.current[activeWinMove.dst];
    if (!wrap || !a || !b) return [];
    const wr = wrap.getBoundingClientRect();
    const ar = a.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    // Lengths before this consolidation move: completed win moves applied.
    const pre = game.state.tubes.map((t) => [...t]);
    for (let k = 0; k < winDone; k++) {
      const m = winMoves[k];
      for (let i = 0; i < m.amount; i++) { pre[m.dst].push(m.color); pre[m.src].pop(); }
    }
    const slotH = (ar.height - 14) / capacity;
    return flightBalls(winElapsedMs, activeWinMove.amount, activeWinMove.color, {
      sx: ar.left + ar.width / 2 - wr.left,
      sInnerB: ar.bottom - wr.top - 8,
      sLen: pre[activeWinMove.src].length,
      dx: br.left + br.width / 2 - wr.left,
      dInnerB: br.bottom - wr.top - 8,
      dLen: pre[activeWinMove.dst].length,
      slotH,
    });
  })();

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Ball Sort"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Sort every color"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"ball-sort"}
      className="border-cyan-200/80 bg-gradient-to-br from-cyan-50 via-white to-sky-50 shadow-cyan-500/10 dark:border-cyan-800/60 dark:from-cyan-950/60 dark:via-card dark:to-sky-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className="grid gap-4 sm:gap-5">
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => setLocation("/ball-sort?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-cyan-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-cyan-50 dark:border-cyan-800/50 dark:hover:bg-cyan-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-cyan-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-cyan-700 dark:text-cyan-300">Resume Ball Sort</span><span className="block text-xs text-muted-foreground">{BALL_SORT_LEVELS[saved.difficulty].label} · {saved.state.moves} moves</span></span><span className="text-lg text-cyan-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-cyan-200/80 bg-gradient-to-br from-white via-cyan-50 to-sky-50 p-3 shadow-xl shadow-cyan-500/10 dark:border-cyan-800/50 dark:from-card dark:via-cyan-950/35 dark:to-sky-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-cyan-300/25 blur-2xl dark:bg-cyan-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-cyan-200/70 bg-white/65 px-3 py-3 dark:border-cyan-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="ball-sort" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to move?</h2><p className="text-xs leading-relaxed text-muted-foreground">Tap a tube, then tap another to move. Group every color into its own tube to win.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-cyan-200/70 bg-white/70 p-1 sm:grid dark:border-cyan-800/50 dark:bg-slate-950/30">
                {[0, 1, 2].map((i) => <span key={i} className="grid h-3 w-3 place-items-center"><span className={`h-2.5 w-2.5 rounded-sm ${BALL_SORT_COLORS[i].bg}`} /></span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-cyan-700 dark:text-cyan-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = BALL_SORT_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-cyan-200/80 bg-gradient-to-br from-cyan-50 to-sky-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-cyan-400 hover:shadow-md active:scale-[0.98] dark:border-cyan-800/60 dark:from-cyan-950/45 dark:to-sky-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-cyan-500/10 text-cyan-600 group-hover:bg-cyan-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.colors} colors · {level.tubes} tubes</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=ball-sort")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-cyan-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-cyan-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/ball-sort")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-cyan-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-cyan-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/ball-sort-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-cyan-100 dark:border-cyan-800/40 dark:bg-cyan-950/40 dark:hover:bg-cyan-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Ball Sort</span><span className="block text-xs text-muted-foreground">One shared puzzle each day</span></span>
            <span className="text-cyan-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"ball-sort"}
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
            id="ball-sort-guidance"
            title="More Ball Sort guidance"
            className="rounded-2xl border border-cyan-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Ball Sort</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Tap a tube to pick it up, then tap another tube to move.
                  Ball only flows onto a matching color or an empty tube —
                  your job is to gather each color into a single tube.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Match the top color</h3>
                  <p className="mt-1">You can only move onto a tube whose top layer matches the color you're moveing — or an empty tube. Plan which color goes where before you commit.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Use the empty tubes</h3>
                  <p className="mt-1">Empty tubes are precious. Move a blocking color aside, free the tube you need, then move back. Wasting an empty tube early makes puzzles much harder.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Fewer moves, more points</h3>
                  <p className="mt-1">Score rewards clean solves — every move counts. Undo (Z) is free, so experiment freely, but try to see two or three moves ahead.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels deal everyone the identical tubes — pure puzzle skill decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <div className="mb-2 flex flex-nowrap items-center gap-1 overflow-x-auto justify-center rounded-xl border border-cyan-200/80 bg-gradient-to-br from-cyan-50 via-white to-sky-100 px-2 py-1.5 dark:border-cyan-800/60 dark:from-cyan-950/60 dark:via-card dark:to-sky-950/60 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3">
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as BallSortDifficulty)} className="h-8 shrink-0 rounded-lg border border-cyan-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-cyan-400 dark:border-cyan-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{BALL_SORT_LEVELS[id].label}</option>)}
              </select>
            ) : null}
            {paused && !winShow && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-cyan-100 px-2.5 font-bold text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={winShow} onClick={() => setPaused((p) => !p)}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)}><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </div>

          {/* Tubes */}
          <div className="relative mx-auto w-full max-w-[560px] lg:max-w-[min(700px,calc(100dvh_-_15rem))]">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-900 via-slate-900 to-slate-950 p-3 shadow-lg shadow-slate-900/30 sm:p-4">
              <div aria-hidden="true" className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 -right-8 h-44 w-44 rounded-full bg-sky-500/10 blur-3xl" />
              <div ref={tubesRowRef} className="relative flex flex-wrap items-end justify-center gap-2 pb-2 pt-14 sm:gap-3 sm:pt-16 lg:gap-4 lg:pt-24" role="group" aria-label="Ball tubes">
                {(displayTubes ?? game.state.tubes).map((tube, index) => {
                  const uniform = tube.length === 0 || tube.every((c) => c === tube[0]);
                  const isSelected = selectedTube === index;
                  const isHintSrc = hintMove?.src === index;
                  const isHintDst = hintMove?.dst === index;
                  const canReceive = selectedTube !== null && selectedTube !== index && canMoveBalls(viewTubes ?? game.state.tubes, capacity, selectedTube, index);
                  const empty = tube.length === 0;
                  return (
                    <button
                      key={index}
                      ref={(el) => { tubeRefs.current[index] = el; }}
                      type="button"
                      disabled={paused || Boolean(game.state.won) || movingRef.current}
                      onClick={() => tapTube(index)}
                      aria-label={`Tube ${index + 1}${empty ? " (empty)" : `, top color ${tube[tube.length - 1] + 1}`}${uniform && !empty ? ", sorted" : ""}${isSelected ? ", selected" : ""}`}
                      className={`group relative flex w-12 shrink-0 flex-col justify-end overflow-hidden rounded-b-[1.6rem] rounded-t-md border-2 px-[3px] pb-[3px] pt-1.5 transition-all duration-150 sm:w-14 lg:w-16 ${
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
                      style={{ height: tubeHeight }}
                    >
                      {/* Tube rim */}
                      <span className="absolute left-1/2 top-0.5 z-10 h-2 w-9 -translate-x-1/2 rounded-full border border-slate-400/40 bg-gradient-to-b from-slate-500/80 to-slate-700/80 shadow-sm lg:w-11" aria-hidden="true" />
                      {/* Balls, bottom -> top */}
                      <span className="relative flex w-full flex-1 flex-col-reverse justify-start overflow-hidden rounded-b-[1.35rem]">
                        {Array.from({ length: capacity }, (_, slot) => {
                          // flex-col-reverse: slot 0 renders at the bottom = tube[0].
                          const colorIndex = slot < tube.length ? tube[slot] : null;
                          return (
                            <span key={slot} className="flex w-full flex-1 items-center justify-center">
                              {colorIndex !== null ? (
                                <BallSphere hex={BALL_SORT_COLORS[colorIndex].hex} className="aspect-square w-[88%] max-w-[38px] lg:max-w-[56px]" />
                              ) : (
                                <span className="aspect-square w-[88%] max-w-[38px] rounded-full border border-dashed border-white/10 lg:max-w-[56px]" aria-hidden="true" />
                              )}
                            </span>
                          );
                        })}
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
                {(moveFlights.length > 0 || winFlights.length > 0) && (
                  <div className="pointer-events-none absolute inset-0 z-30 overflow-visible" aria-hidden="true">
                    {moveFlights.map((b) => (
                      <div key={`m-${b.key}`} className="absolute" style={{ left: b.x, top: b.y, transform: "translate(-50%, -50%)" }}>
                        <BallSphere hex={BALL_SORT_COLORS[moveAnim!.color].hex} className="h-8 w-8 sm:h-9 sm:w-9" />
                      </div>
                    ))}
                    {winFlights.map((b) => (
                      <div key={`w-${b.key}`} className="absolute" style={{ left: b.x, top: b.y, transform: "translate(-50%, -50%)" }}>
                        <BallSphere hex={BALL_SORT_COLORS[activeWinMove!.color].hex} className="h-8 w-8 sm:h-9 sm:w-9" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          <GameStatsBar
            accent="cyan"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: game.state.moves, suffix: "moves" },
              { key: "sorted", icon: Palette, value: `${sortedCount}/${cfg?.colors ?? 0}`, suffix: "colors sorted" },
            ]}
          >
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" disabled={game.state.history.length === 0 || game.state.won} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-3.5 w-3.5" /><span className="hidden sm:inline">Undo</span></Button>
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" onClick={resetBoard} aria-label="Reset tubes"><RotateCcw className="h-3.5 w-3.5" /> Reset</Button>
          </GameStatsBar>

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {selectedTube !== null
              ? `Tube ${selectedTube + 1} selected — tap a highlighted tube to move (Esc to cancel)`
              : "Tap a tube, then tap another to move · digits 1-" + game.state.tubes.length + " also work · Z undo · R reset"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} moves, {sortedCount} tube{sortedCount === 1 ? "" : "s"} sorted) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-cyan-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Sort the colors — move ball between tubes until every tube holds a single color.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy, Medium, Hard, or Expert.",
              "Tap a tube to select it, then tap another tube to move.",
              "You can only move onto a matching top color or an empty tube.",
              "The round ends when every tube is a single color — or when you give up.",
              "Every puzzle is solvable; undo (Z) and reset (R) are always available.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-cyan-500/10 text-xs font-bold text-cyan-700 dark:text-cyan-300">{index + 1}</span>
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
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-cyan-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Tap a tube", "Selects it as the move source"],
                ["Tap another tube", "Moves the top color across"],
                ["Tap the same tube", "Deselects it"],
                ["Undo button", "Reverses the last move"],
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
                ["1 – 8", "Select a tube, then another to move"],
                ["Z or U", "Undo the last move"],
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
            Ball Sort is the mobile-era descendant of the water-sort
            puzzle that swept puzzle apps in the early 2010s. Its rule
            is beautifully simple: move colored ball between tubes,
            but only onto a matching color or an empty tube — then sort
            every color into its own vessel.
          </p>
          <p>
            The constraint is what makes it devilish. A single careless
            move can trap a color beneath another, and the two spare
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

  </main>;
}
