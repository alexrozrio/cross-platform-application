import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Waypoints, X, Zap } from "lucide-react";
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
  alignPipeTile, createPipeConnectGame, parsePipeConnectGame, pipeConnectFlowPaths, pipeConnectScore,
  pipeReachablePairs, rotatePipeTile, serializePipeConnectGame, tileMask,
  PIPE_CONNECT_LEVELS, PIPE_PAIR_COLORS, type PipeConnectDifficulty, type PipeConnectGameState,
  pipeConnectProgress,
} from "@/lib/pipe-connect";
import { recordPipeConnectCompletion } from "@/lib/pipe-connect-stats";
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

const SAVE_KEY = "brain-games-pipe-connect-session";

type PipeConnectReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type PipeConnectChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: PipeConnectDifficulty;
  seed: number;
  state: PipeConnectGameState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
  /** Hints used this run (free + ad-earned). */
  hintsUsed?: number;
};

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Omit<SavedGame, "state"> & { state?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !PIPE_CONNECT_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parsePipeConnectGame(
      typeof raw.state === "string" ? raw.state : raw.state ? JSON.stringify(raw.state) : null,
      raw.difficulty,
      raw.seed,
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
      ...(typeof raw.hintsUsed === "number" && Number.isFinite(raw.hintsUsed) ? { hintsUsed: Math.max(0, Math.floor(raw.hintsUsed)) } : {}),
    };
  } catch { return null; }
}

const PORT_EDGES: Record<number, Array<[number, number, number, number]>> = {
  1: [[50, 50, 50, 10]],   // N
  2: [[50, 50, 90, 50]],   // E
  4: [[50, 50, 50, 90]],   // S
  8: [[50, 50, 10, 50]],   // W
};

function PipeTileSvg({ tile, lit, color }: { tile: { mask: number; rot: number; terminal: "inlet" | "outlet" | null }; lit: boolean; color: string }) {
  const segments: Array<[number, number, number, number]> = [];
  for (const [bit, seg] of Object.entries(PORT_EDGES)) {
    if (tile.mask & Number(bit)) segments.push(...(seg as Array<[number, number, number, number]>));
  }
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <g
        style={{
          transform: `rotate(${tile.rot * 90}deg)`,
          transformOrigin: "50% 50%",
          transition: "transform 160ms ease",
        }}
      >
        {segments.map(([x1, y1, x2, y2], i) => (
          <line
            key={i}
            x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={lit ? color : "#64748b"}
            strokeWidth={26}
            strokeLinecap="round"
          />
        ))}
      </g>
      {tile.terminal === "inlet" && (
        <g>
          <circle cx={50} cy={50} r={17} fill={color} />
          <path d="M43 50h10m0 0-4-4m4 4-4 4" stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {tile.terminal === "outlet" && (
        <g>
          <circle cx={50} cy={50} r={17} fill={color} />
          <path d="M44 50l4 4 8-8" stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

export default function PipeConnectPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = (Object.keys(PIPE_CONNECT_LEVELS) as PipeConnectDifficulty[]).filter((id) =>
    gameMode === "children" ? PIPE_CONNECT_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? PIPE_CONNECT_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<PipeConnectReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<PipeConnectChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [hintTile, setHintTile] = React.useState<number | null>(null);
  const [flowing, setFlowing] = React.useState(false);
  const [flowTrail, setFlowTrail] = React.useState<Array<{ x: number; y: number; color: string }>>([]);
  const [flowPaths, setFlowPaths] = React.useState<Array<{ color: string; points: Array<{ x: number; y: number }> }> | null>(null);
  const [flowFill, setFlowFill] = React.useState(1);
  const flowRafRef = React.useRef<number | null>(null);
  const flowActiveRef = React.useRef(false);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<PipeConnectGameState | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;

  usePageMeta({
    title: "Pipe Connect Game | Play Brain Games",
    description: "Rotate pipe tiles to reconnect every colored flow from inlet to outlet across four board sizes. Faster solves with fewer turns score more — beat the clock and climb the leaderboard.",
    path: "/pipe-connect",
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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializePipeConnectGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (flowRafRef.current) cancelAnimationFrame(flowRafRef.current);
  }, []);

  const finishRound = React.useCallback((finalState: PipeConnectGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.connected;
    const score = pipeConnectScore(current.difficulty, elapsedRef.current, finalState.moves);
    const updated: SavedGame = { ...current, state: { ...finalState, connected: won } };
    setGame(updated);
    setRunFinished(true);
    if (flowRafRef.current) { cancelAnimationFrame(flowRafRef.current); flowRafRef.current = null; }
    flowActiveRef.current = false;
    setFlowing(false);
    setFlowTrail([]);
    setFlowPaths(null);
    setFlowFill(1);
    if (won) {
      setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3200);
    }
    recordPipeConnectCompletion(profileId, current.difficulty, finalState.puzzle.size, finalState.moves, elapsedRef.current, score, won);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated, elapsedRef.current, score, won);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  /** Animate water droplets along every connected inlet→outlet route before results. */
  const flowWaterToOutlet = React.useCallback((finalState: PipeConnectGameState) => {
    if (flowActiveRef.current || finishedRef.current) return;
    const puzzle = finalState.puzzle;
    const size = puzzle.size;
    const runners = pipeConnectFlowPaths(puzzle)
      .map((path, i) => {
        if (path.length < 2) return null;
        const pair = puzzle.pairs[i];
        const color = PIPE_PAIR_COLORS[(pair?.colorIndex ?? i) % PIPE_PAIR_COLORS.length];
        const points = path.map((index) => ({
          x: ((index % size) + 0.5) / size,
          y: (Math.floor(index / size) + 0.5) / size,
        }));
        const segLens = points.slice(1).map((p, j) => Math.hypot(p.x - points[j].x, p.y - points[j].y));
        const total = segLens.reduce((sum, len) => sum + len, 0);
        return total > 0 ? { color, points, segLens, total } : null;
      })
      .filter((runner): runner is NonNullable<typeof runner> => runner !== null);
    if (!runners.length) {
      finishRound(finalState);
      return;
    }
    flowActiveRef.current = true;
    setFlowing(true);
    setFlowPaths(runners.map(({ color, points }) => ({ color, points })));
    setFlowFill(1);
    setFlowTrail([]);
    const maxPoints = Math.max(...runners.map((runner) => runner.points.length));
    const duration = Math.min(5200, Math.max(1400, maxPoints * 170));
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const heads: Array<{ x: number; y: number; color: string }> = [];
      for (const runner of runners) {
        const dist = t * runner.total;
        let acc = 0;
        let seg = 0;
        while (seg < runner.segLens.length - 1 && dist > acc + runner.segLens[seg]) {
          acc += runner.segLens[seg];
          seg++;
        }
        const segLen = runner.segLens[seg] || 1;
        const local = Math.max(0, Math.min(1, (dist - acc) / segLen));
        const a = runner.points[seg];
        const b = runner.points[seg + 1] ?? a;
        heads.push({ x: a.x + (b.x - a.x) * local, y: a.y + (b.y - a.y) * local, color: runner.color });
      }
      setFlowTrail((prev) => [...prev.slice(-60), ...heads]);
      setFlowFill(1 - t);
      if (t < 1) {
        flowRafRef.current = requestAnimationFrame(tick);
      } else {
        flowRafRef.current = null;
        setFlowing(false);
        sounds.note();
        winTimerRef.current = window.setTimeout(() => {
          flowActiveRef.current = false;
          finishRound(finalState);
        }, 350);
      }
    };
    flowRafRef.current = requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishRound, sounds]);

  // A saved game that already connected (e.g. closed mid-flow) finishes on resume.
  React.useEffect(() => {
    if (!game?.state.connected || runFinished || paused) return;
    flowWaterToOutlet(game.state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.state.connected, runFinished, paused]);

  const rotateTile = (index: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.connected) return;
    setStarted(true);
    sounds.click();
    const next = rotatePipeTile(current, index);
    if (next === current) return;
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    if (next.connected) {
      sounds.note();
      flowWaterToOutlet(next);
    }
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
          const created = await customFetch<{ id: number }>("/api/pipe-connect-games", {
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
      let result: PipeConnectReward;
      try {
        result = await customFetch<PipeConnectReward>(`/api/pipe-connect-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: pipeConnectProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/pipe-connect-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["pipe-connect-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Pipe Connect] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  // Hint: rotate one misaligned pipe straight into its solved orientation —
  // the fewest clockwise turns that display the correct port mask.
  const applyHint = React.useCallback(() => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.connected) return;
    const idx = current.puzzle.tiles.findIndex((t) => !t.empty && !t.terminal && tileMask(t) !== t.mask);
    if (idx === -1) { toast.info("Every pipe is already aligned."); return; }
    const next = alignPipeTile(current, idx);
    if (next === current) { toast.info("Every pipe is already aligned."); return; }
    stateRef.current = next;
    setStarted(true);
    sounds.click();
    setGame((g) => (g ? { ...g, state: next, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
    setHintTile(idx);
    window.setTimeout(() => setHintTile((h) => (h === idx ? null : h)), 2600);
    if (next.connected) {
      sounds.note();
      flowWaterToOutlet(next);
    }
  }, [game, runFinished, paused, flowWaterToOutlet, sounds]);

  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);

  const endRunEarly = () => {
    if (!game || finishedRef.current) return;
    setEndConfirm(false);
    const current = stateRef.current;
    if (current) finishRound(current);
  };

  const startGame = (level: PipeConnectDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createPipeConnectGame(level, boardSeed),
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (flowRafRef.current) { cancelAnimationFrame(flowRafRef.current); flowRafRef.current = null; }
    flowActiveRef.current = false;
    setFlowing(false);
    setFlowTrail([]);
    setFlowPaths(null);
    setFlowFill(1);
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/pipe-connect?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/pipe-connect?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/pipe-connect?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/pipe-connect-games", {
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
    const requestedDifficulty = query.get("difficulty") as PipeConnectDifficulty | null;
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
        const detail = await customFetch<PipeConnectChallengeResult>(`/api/pipe-connect-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/pipe-connect");
    const cfg = PIPE_CONNECT_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🔧 ${cfg.label} Pipe Connect (${cfg.pairs} flow${cfg.pairs > 1 ? "s" : ""}): ${game.state.connected ? "all connected!" : "gave up"} in ${fmt(elapsed)} with ${game.state.moves} turns!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Pipe Connect result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#0284c7",
        filename: "pipe-connect-result.png",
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
    const cfg = PIPE_CONNECT_LEVELS[game.difficulty];
    const won = game.state.connected;
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🔧"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Pipe Connect" : "Pipe Connect"} {won ? "solved" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? (cfg.pairs > 1 ? `All ${cfg.pairs} flows connected!` : "Flow connected!") : "Run ended"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} turns</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=pipe-connect")}><Trophy className="h-4 w-4"/> Return to Pipe Connect challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = PIPE_CONNECT_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-sky-500 bg-sky-50 dark:bg-sky-950/30" : "border-border hover:border-sky-300 hover:bg-sky-50/60 dark:hover:bg-sky-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.size}×{level.size} · {level.pairs} flow{level.pairs > 1 ? "s" : ""}</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/pipe-connect-daily-challenge" hrefFor={(c) => `/pipe-connect?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/pipe-connect-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/pipe-connect")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=pipe-connect")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Turns", value: `${game.state.moves.toLocaleString()}` },
          { icon: Zap, label: "Result", value: won ? "Connected" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-sky-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-sky-200 bg-card p-4 text-center dark:border-sky-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished with {game.state.moves} turns. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? PIPE_CONNECT_LEVELS[game.difficulty] : null;
  const reachSets = game ? pipeReachablePairs(game.state.puzzle) : [];
  const litPairOf = new Map<number, number>();
  reachSets.forEach((set, pairIdx) => {
    for (const i of set) if (!litPairOf.has(i)) litPairOf.set(i, pairIdx);
  });
  const pairsConnectedCount = game
    ? reachSets.filter((set, i) => set.has(game.state.puzzle.pairs[i]?.outletIndex ?? -1)).length
    : 0;
  const boardSize = game ? game.state.puzzle.size : 0;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Pipe Connect"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Rotate, connect, flow"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"pipe-connect"}
      className="border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-blue-50 shadow-sky-500/10 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-blue-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/pipe-connect?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-sky-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-sky-50 dark:border-sky-800/50 dark:hover:bg-sky-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-sky-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-sky-700 dark:text-sky-300">Resume Pipe Connect</span><span className="block text-xs text-muted-foreground">{PIPE_CONNECT_LEVELS[saved.difficulty].label} · {saved.state.moves} turns</span></span><span className="text-lg text-sky-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-sky-200/80 bg-gradient-to-br from-white via-sky-50 to-blue-50 p-3 shadow-xl shadow-sky-500/10 dark:border-sky-800/50 dark:from-card dark:via-sky-950/35 dark:to-blue-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-sky-300/25 blur-2xl dark:bg-sky-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-sky-200/70 bg-white/65 px-3 py-3 dark:border-sky-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="pipe-connect" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to connect?</h2><p className="text-xs leading-relaxed text-muted-foreground">Rotate the pipe tiles until water flows from every colored inlet to its outlet. Every puzzle is solvable — think ahead.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-sky-200/70 bg-white/70 p-1 sm:grid dark:border-sky-800/50 dark:bg-slate-950/30">
                {[0, 1, 2].map((i) => <span key={i} className="grid h-3 w-3 place-items-center"><span className="h-2.5 w-2.5 rounded-sm bg-sky-400" /></span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {(Object.keys(PIPE_CONNECT_LEVELS) as PipeConnectDifficulty[]).filter((id) => availableDifficulties.includes(id)).map((id) => {
                const level = PIPE_CONNECT_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-sky-200/80 bg-gradient-to-br from-sky-50 to-blue-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md active:scale-[0.98] dark:border-sky-800/60 dark:from-sky-950/45 dark:to-blue-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-sky-500/10 text-sky-600 group-hover:bg-sky-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.size}×{level.size} · {level.pairs} flow{level.pairs > 1 ? "s" : ""}</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=pipe-connect")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-sky-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-sky-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/pipe-connect")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-sky-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-sky-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/pipe-connect-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-sky-100 dark:border-sky-800/40 dark:bg-sky-950/40 dark:hover:bg-sky-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Pipe Connect</span><span className="block text-xs text-muted-foreground">One shared pipeline puzzle each day</span></span>
            <span className="text-sky-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"pipe-connect"}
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
            id="pipe-connect-guidance"
            title="More Pipe Connect guidance"
            className="rounded-2xl border border-sky-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Pipe Connect</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Every pipe tile belongs to a flow. Rotate tiles one
                  quarter-turn at a time until their openings form a continuous
                  line from each colored inlet to its matching outlet — every
                  flow must connect to win.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Work backwards from an outlet</h3>
                  <p className="mt-1">The lit path shows what already flows from each inlet. Build the missing middle by tracing what an outlet needs — often easier than starting at the source.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Corners first, straights last</h3>
                  <p className="mt-1">Elbow tiles have only two correct orientations out of four. Fix the awkward bends early, then slide the straight pipes into place.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Fewer turns, more points</h3>
                  <p className="mt-1">Score rewards clean solves — every rotation counts. Pause and picture the path before tapping; random spinning wastes turns and time.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels deal everyone the identical pipeline — pure spatial skill decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <GameActionBar placement="primary" className="mb-2 border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-blue-100 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-blue-950/60 text-xs">

            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>

          </GameActionBar>

          {/* Board */}
          <div className="relative mx-auto w-full max-w-[560px] lg:max-w-[min(700px,calc(100dvh_-_15rem))]">
            <div className="rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-2 shadow-lg shadow-slate-900/30 sm:p-3">
              <div
                className="relative grid w-full gap-[3px] rounded-xl bg-slate-950/60 p-[3px]"
                style={{ gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))` }}
                role="grid"
                aria-label="Pipe board"
              >
                {game.state.puzzle.tiles.map((tile, index) => {
                  if (tile.empty) {
                    return <div key={index} className="aspect-square w-full rounded-md bg-slate-900/60" aria-hidden="true" />;
                  }
                  const pairIdx = litPairOf.get(index) ?? tile.pair ?? 0;
                  const pair = game.state.puzzle.pairs[pairIdx];
                  const pairColor = PIPE_PAIR_COLORS[(pair?.colorIndex ?? pairIdx) % PIPE_PAIR_COLORS.length];
                  const lit = litPairOf.has(index);
                  const isTerminal = tile.terminal !== null;
                  return (
                    <button
                      key={index}
                      type="button"
                      role="gridcell"
                      aria-label={isTerminal ? `${tile.terminal === "inlet" ? "Inlet" : "Outlet"} ${pairIdx + 1}` : `Pipe tile ${index + 1}`}
                      disabled={isTerminal || game.state.connected}
                      onClick={() => rotateTile(index)}
                      className={`relative aspect-square w-full overflow-hidden rounded-md transition-colors ${
                        isTerminal ? "" : lit ? "" : "bg-slate-800/90 hover:bg-slate-700/80"
                      } ${hintTile === index ? "ring-2 ring-amber-400 animate-pulse" : ""} ${paused ? "pointer-events-none opacity-80" : ""}`}
                      style={isTerminal
                        ? { backgroundColor: `${pairColor}26`, boxShadow: `inset 0 0 0 1px ${pairColor}88` }
                        : lit ? { backgroundColor: `${pairColor}1f` } : undefined}
                    >
                      <PipeTileSvg tile={tile} lit={lit && !isTerminal} color={pairColor} />
                    </button>
                  );
                })}
                {flowPaths && flowPaths.length > 0 && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
                  >
                    {flowPaths.map((flow, fi) => (
                      <g key={fi}>
                        <polyline
                          points={flow.points.map((p) => `${p.x * 100},${p.y * 100}`).join(" ")}
                          fill="none"
                          stroke={flow.color}
                          strokeOpacity={0.35}
                          strokeWidth={30 / boardSize}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          pathLength={1}
                          strokeDasharray="1"
                          strokeDashoffset={flowFill}
                        />
                        <polyline
                          points={flow.points.map((p) => `${p.x * 100},${p.y * 100}`).join(" ")}
                          fill="none"
                          stroke={flow.color}
                          strokeOpacity={0.9}
                          strokeWidth={16 / boardSize}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          pathLength={1}
                          strokeDasharray="1"
                          strokeDashoffset={flowFill}
                        />
                      </g>
                    ))}
                  </svg>
                )}
                {flowTrail.map((p, i) => {
                  const head = i >= flowTrail.length - (game.state.puzzle.pairs.length || 1);
                  const fade = (i + 1) / flowTrail.length;
                  const size = (head ? 34 : 20) / boardSize;
                  return (
                    <span
                      key={i}
                      aria-hidden="true"
                      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-white shadow-md"
                      style={{
                        left: `${p.x * 100}%`,
                        top: `${p.y * 100}%`,
                        width: `${size}%`,
                        height: `${size}%`,
                        opacity: head ? 1 : 0.15 + 0.6 * fade,
                        borderColor: p.color,
                        boxShadow: `0 0 6px ${p.color}88`,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
          <GameStatsBar
            accent="sky"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "flows", icon: Waypoints, value: `${pairsConnectedCount}/${game.state.puzzle.pairs.length}`, suffix: "flows" },
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "turns", icon: RotateCcw, value: game.state.moves, suffix: "turns" },
            ]}
          >
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"><Pause className="h-3.5 w-3.5" />Paused</span>}

            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as PipeConnectDifficulty)} className="h-8 shrink-0 rounded-lg border border-sky-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-sky-400 dark:border-sky-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{PIPE_CONNECT_LEVELS[id].label}</option>)}
              </select>
            ) : null}

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End round"><X className="h-4 w-4" /> <span className="hidden sm:inline">End round</span></Button>
          </GameStatsBar>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">{flowing ? "Water is flowing through every connected pipeline!" : "Tap tiles to rotate · each color is one flow — lit pipes glow in its color"}</p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this round?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} turns) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="end-run-actions flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End round</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-sky-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Reconnect every pipeline — rotate pipe tiles until each colored inlet reaches its outlet.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy has one flow; Medium 2, Hard 3, Expert 4.",
              "Tap any tile to rotate it 90° clockwise. Inlets and outlets are fixed.",
              "Each color is an independent network — pipes connect only when both sides have matching openings.",
              "The round ends the moment every flow reaches its outlet — or when you give up.",
              "Every puzzle is solvable; lit tiles glow in each flow's color.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sky-500/10 text-xs font-bold text-sky-700 dark:text-sky-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Points, XP, and 💎 gems scale with the level, solve time, and rotation efficiency.</p>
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
                ["Tap a tile", "Rotates it 90° clockwise"],
                ["Pause button", "Freezes the timer while you think"],
                ["End round button", "Gives up — progress points only, no XP/gems or achievements"],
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
                ["Click a tile", "Same as tap — rotates it"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-sky-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Pipe puzzles descend from Netwalk, the classic 1980s logic game
            where a network of pipe segments must be rotated into a single
            connected line. Its enduring appeal is the same as Sudoku&apos;s:
            every board looks chaotic, yet exactly one mental path untangles it.
          </p>
          <p>
            The trick is that pipes are local but the solution is global —
            a single wrong elbow early on silently blocks the entire far
            side of the board. Players learn to think in flows, not tiles.
          </p>
          <p>
            This version deals four board sizes from a tidy 4×4 up to a
            sprawling 8×8 expert grid — with up to four simultaneous colored
            flows to untangle — plus a daily challenge with a shared pipeline
            seed, head-to-head duels, and persistent stats.
          </p>
        </div>
      </DialogContent>
    </Dialog>

  </main>;
}
