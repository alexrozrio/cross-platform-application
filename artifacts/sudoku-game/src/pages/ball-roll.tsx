import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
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
  alignBallRollTile, ballRollScore, ballRollParMoves, ballRollProgress,
  ballRollRoutePoints, ballRollTileMask, createBallRollGame, parseBallRollGame,
  rotateBallRollTile, undoBallRollMove,
  BALL_ROLL_LEVELS, BALL_ROLL_DIFFICULTIES, type BallRollDifficulty,
  type BallRollGameState, type BallRollPuzzle, type BallRollTile,
} from "@/lib/ball-roll";
import { recordBallRollCompletion } from "@/lib/ball-roll-stats";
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

const SAVE_KEY = "brain-games-ball-roll-session";

type Point = { x: number; y: number };
type BallRollReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type BallRollChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type BoardState = BallRollGameState;

type SavedGame = {
  difficulty: BallRollDifficulty;
  seed: number;
  board: BoardState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
  hintsUsed?: number;
};

function polylineLength(points: Point[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return len;
}

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Omit<SavedGame, "board"> & { board?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !BALL_ROLL_LEVELS[raw.difficulty as BallRollDifficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const boardRaw = raw.board as { puzzle?: { tiles?: unknown[] }; moves?: unknown; history?: unknown } | undefined;
    if (!boardRaw || !Array.isArray(boardRaw.puzzle?.tiles)) return null;
    const board = parseBallRollGame(JSON.stringify({
      rotations: boardRaw.puzzle.tiles.map((tile) => (tile as Partial<BallRollTile>).rot),
      moves: boardRaw.moves,
      history: boardRaw.history,
    }), raw.difficulty as BallRollDifficulty, raw.seed);
    if (!board) return null;
    return {
      difficulty: raw.difficulty as BallRollDifficulty,
      seed: raw.seed,
      board,
      elapsed: Number.isFinite(raw.elapsed) ? raw.elapsed : 0,
      savedAt: Number.isFinite(raw.savedAt) ? raw.savedAt : Date.now(),
      ...(typeof raw.gameId === "number" ? { gameId: raw.gameId } : {}),
      ...(typeof raw.dailyDate === "string" ? { dailyDate: raw.dailyDate } : {}),
      ...(typeof raw.challengeId === "number" ? { challengeId: raw.challengeId } : {}),
      hintsUsed: Number.isFinite(raw.hintsUsed) ? Math.max(0, Math.floor(raw.hintsUsed as number)) : 0,
    };
  } catch { return null; }
}

// Port edge anchor points and the inward direction used to bend elbows into
// smooth half-pipe curves (viewBox units, 100×100 per tile).
const PORT_EDGE: Record<number, readonly [number, number]> = {
  1: [50, 8],
  2: [92, 50],
  4: [50, 92],
  8: [8, 50],
};
const PORT_INWARD: Record<number, readonly [number, number]> = {
  1: [0, 1],
  2: [-1, 0],
  4: [0, -1],
  8: [1, 0],
};
const PORT_OPPOSITE: Record<number, number> = { 1: 4, 2: 8, 4: 1, 8: 2 };

/** Channel path for a tile's solved-orientation port mask. */
function tileChannelPath(mask: number): string {
  const dirs = [1, 2, 4, 8].filter((bit) => mask & bit);
  if (dirs.length === 2 && PORT_OPPOSITE[dirs[0]] === dirs[1]) {
    const [x1, y1] = PORT_EDGE[dirs[0]];
    const [x2, y2] = PORT_EDGE[dirs[1]];
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }
  if (dirs.length === 2) {
    const [d1, d2] = dirs;
    const [x1, y1] = PORT_EDGE[d1];
    const [x2, y2] = PORT_EDGE[d2];
    const [a1x, a1y] = PORT_INWARD[d1];
    const [a2x, a2y] = PORT_INWARD[d2];
    const k = 38;
    return `M ${x1} ${y1} C ${x1 + a1x * k} ${y1 + a1y * k} ${x2 + a2x * k} ${y2 + a2y * k} ${x2} ${y2}`;
  }
  return dirs
    .map((d) => {
      const [x, y] = PORT_EDGE[d];
      return `M 50 50 L ${x} ${y}`;
    })
    .join(" ");
}

function BallRollTileSvg({ tile }: { tile: BallRollTile }) {
  const path = tileChannelPath(tile.mask);
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      <g
        style={{
          transform: `rotate(${tile.rot * 90}deg)`,
          transformOrigin: "50% 50%",
          transition: "transform 160ms ease",
        }}
      >
        {path && (
          <>
            <path d={path} fill="none" stroke="#0c4a6e" strokeWidth={64} strokeLinecap="round" />
            <path d={path} fill="none" stroke="#38bdf8" strokeWidth={48} strokeLinecap="round" />
            <path d={path} fill="none" stroke="#e0f2fe" strokeWidth={18} strokeLinecap="round" opacity={0.85} />
          </>
        )}
      </g>
      {tile.terminal === "source" && <circle cx="50" cy="50" r="6" fill="#10b981" />}
      {tile.terminal === "destination" && <circle cx="50" cy="50" r="6" fill="#f43f5e" />}
    </svg>
  );
}

export default function BallRollPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = BALL_ROLL_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? BALL_ROLL_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? BALL_ROLL_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<BallRollReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<BallRollChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [hintTile, setHintTile] = React.useState<number | null>(null);
  const hintTimerRef = React.useRef<number | null>(null);
  const [ballPos, setBallPos] = React.useState<Point | null>(null);
  const [rolling, setRolling] = React.useState(false);

  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const rollRafRef = React.useRef<number | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  const pausedRef = React.useRef(false);
  pausedRef.current = paused;
  const boardStateRef = React.useRef<BoardState | null>(null);

  const puzzle: BallRollPuzzle | null = game?.board.puzzle ?? null;

  usePageMeta({
    title: "Ball Roll Game | Play Brain Games",
    description: "Rotate pipe tiles to connect the top source to the bottom goal, then watch the ball roll. Four difficulty levels, daily challenges, and duels.",
    path: "/ball-roll",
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

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (rollRafRef.current) cancelAnimationFrame(rollRafRef.current);
  }, []);

  const progress01 = game ? ballRollProgress(game.board) : 0;

  const finishRound = React.useCallback((finalBoard: BoardState, won: boolean) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const score = ballRollScore({
      difficulty: current.difficulty,
      elapsedSeconds: elapsedRef.current,
      moves: finalBoard.moves,
      won,
      parMoves: ballRollParMoves(finalBoard.puzzle),
      progress: ballRollProgress(finalBoard),
    });
    const updated: SavedGame = { ...current, board: finalBoard };
    setGame(updated);
    setRunFinished(true);
    setRolling(false);
    if (rollRafRef.current) { cancelAnimationFrame(rollRafRef.current); rollRafRef.current = null; }
    if (won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.complete();
    } else {
      sounds.gameover();
    }
    recordBallRollCompletion(profileId, current.difficulty, puzzle ? puzzle.cols * puzzle.rows : 16, finalBoard.moves, elapsedRef.current, score, won);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated, elapsedRef.current, score, won);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId, puzzle]);

  /** Animate the ball along the connected pipe route before showing results. */
  const rollBallToGoal = React.useCallback((path: Point[]) => {
    if (path.length < 2 || !puzzle) {
      const current = boardStateRef.current;
      if (current) finishRound(current, false);
      return;
    }
    setRolling(true);
    const total = polylineLength(path);
    const duration = Math.min(2600, Math.max(900, total * 1.4));
    const start = performance.now();
    let seg = 0;
    let segStart = 0;
    const segLens: number[] = [];
    for (let i = 1; i < path.length; i++) {
      const l = Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
      segLens.push(l); segStart += l;
    }
    segStart = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const dist = t * total;
      while (seg < segLens.length - 1 && dist > segStart + segLens[seg]) {
        segStart += segLens[seg]; seg++;
      }
      const segLen = segLens[seg] || 1;
      const local = Math.max(0, Math.min(1, (dist - segStart) / segLen));
      const a = path[seg];
      const b = path[seg + 1] ?? a;
      setBallPos({ x: a.x + (b.x - a.x) * local, y: a.y + (b.y - a.y) * local });
      if (t < 1) {
        rollRafRef.current = requestAnimationFrame(tick);
      } else {
        rollRafRef.current = null;
        setRolling(false);
        sounds.note();
        winTimerRef.current = window.setTimeout(() => {
          const board = boardStateRef.current;
          if (board) finishRound(board, true);
        }, 350);
      }
    };
    rollRafRef.current = requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle, finishRound, sounds]);

  React.useEffect(() => {
    if (query.get("resume") !== "1" || !game?.board.connected || started || runFinished) return;
    setStarted(true);
    setRolling(true);
    rollBallToGoal(ballRollRoutePoints(game.board.puzzle));
  }, [search, game?.savedAt, game?.board.connected, started, runFinished, rollBallToGoal]);

  const rotateTile = (index: number) => {
    const board = boardStateRef.current;
    if (!board || !game || runFinished || paused || rolling || board.connected) return;
    setStarted(true);
    sounds.click();
    const next = rotateBallRollTile(board, index);
    if (next === board) return;
    boardStateRef.current = next;
    setGame((g) => g ? { ...g, board: next } : g);
    if (next.connected) {
      sounds.note();
      setRolling(true);
      rollBallToGoal(ballRollRoutePoints(next.puzzle));
    }
  };

  const undoMove = () => {
    const current = boardStateRef.current;
    if (!current || !game || runFinished || paused || rolling) return;
    const next = undoBallRollMove(current);
    if (next === current) return;
    sounds.click();
    boardStateRef.current = next;
    setGame((g) => g ? { ...g, board: next } : g);
  };

  const resetBoard = () => {
    if (!game || runFinished || paused || rolling) return;
    sounds.click();
    const next = createBallRollGame(game.difficulty, game.seed);
    boardStateRef.current = next;
    setGame((current) => current ? { ...current, board: next } : current);
    setBallPos(null);
    setHintTile(null);
  };

  // Hint: rotate one misaligned pipe straight into its solved orientation —
  // the fewest clockwise turns that display the correct port mask.
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const board = boardStateRef.current;
    if (!board || !activeGameRef.current || runFinished || paused || rolling || board.connected) return;
    const index = board.puzzle.tiles.findIndex((tile) => !tile.terminal && !tile.empty && ballRollTileMask(tile) !== tile.mask);
    if (index < 0) { toast.info("Every pipe is already aligned."); return; }
    const next = alignBallRollTile(board, index);
    if (next === board) { toast.info("Every pipe is already aligned."); return; }
    sounds.click();
    boardStateRef.current = next;
    setStarted(true);
    setGame((g) => (g ? { ...g, board: next, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
    setHintTile(index);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintTile(null), 2600);
    if (next.connected) {
      sounds.note();
      setRolling(true);
      rollBallToGoal(ballRollRoutePoints(next.puzzle));
    }
  }, [runFinished, paused, rolling, rollBallToGoal, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);
  React.useEffect(() => () => { if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current); }, []);

  // Keyboard controls: Z/U undo and R reset.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      if (key === "z" || key === "u") {
        undoMove();
      } else if (key === "r") {
        resetBoard();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, runFinished, paused, rolling]);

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
          const created = await customFetch<{ id: number }>("/api/ball-roll-games", {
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
      let result: BallRollReward;
      try {
        result = await customFetch<BallRollReward>(`/api/ball-roll-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.board.moves,
            score: finalScore,
            won,
            progress: ballRollProgress(completed.board),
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
        queryClient.invalidateQueries({ queryKey: [`/api/ball-roll-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["ball-roll-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[BallRoll] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.board.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: BallRollDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      board: createBallRollGame(level, boardSeed),
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    boardStateRef.current = nextGame.board;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (rollRafRef.current) { cancelAnimationFrame(rollRafRef.current); rollRafRef.current = null; }
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false);
    setBallPos(null); setRolling(false);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false; setHintTile(null);
    setLocation(dailyDate
      ? `/ball-roll?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/ball-roll?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/ball-roll?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/ball-roll-games", {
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
    const requestedDifficulty = query.get("difficulty") as BallRollDifficulty | null;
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
        const detail = await customFetch<BallRollChallengeResult>(`/api/ball-roll-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/ball-roll");
    const cfg = BALL_ROLL_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const won = game.board.connected;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🔴 ${cfg.label} Ball Roll: ${won ? "ball reached the goal!" : "gave up"} in ${fmt(elapsed)} after ${game.board.moves} rotations!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Ball Roll result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#0284c7",
        filename: "ball-roll-result.png",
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
    const cfg = BALL_ROLL_LEVELS[game.difficulty];
    const won = game.board.connected;
    const parMoves = puzzle ? ballRollParMoves(puzzle) : 1;
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🔴"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Ball Roll" : "Ball Roll"} {won ? "complete" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Ball reached the goal!" : "Run ended"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {fmt(elapsed)} · {game.board.moves} rotations · {Math.round(progress01 * 100)}% of tiles aligned</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=ball-roll")}><Trophy className="h-4 w-4"/> Return to Ball Roll challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = BALL_ROLL_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-sky-500 bg-sky-50 dark:bg-sky-950/30" : "border-border hover:border-sky-300 hover:bg-sky-50/60 dark:hover:bg-sky-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.cols}×{level.rows} maze</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/ball-roll-daily-challenge" hrefFor={(c) => `/ball-roll?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/ball-roll-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/ball-roll")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=ball-roll")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Rotations", value: `${game.board.moves.toLocaleString()}` },
          { icon: Zap, label: "Par", value: `${parMoves}` },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-sky-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-sky-200 bg-card p-4 text-center dark:border-sky-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished in {game.board.moves} rotations. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? BALL_ROLL_LEVELS[game.difficulty] : null;
  const board = game?.board ?? null;
  const moves = board?.moves ?? 0;
  // Ball waits at the source gate until the route connects, then animates.
  const ballDisplayPos = ballPos ?? (!board?.connected && !rolling && !runFinished ? puzzle?.source ?? null : null);

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Ball Roll"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Rotate the tiles, roll the ball"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"ball-roll"}
      className="border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-cyan-50 shadow-sky-500/10 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-cyan-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/ball-roll?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-sky-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-sky-50 dark:border-sky-800/50 dark:hover:bg-sky-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-sky-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-sky-700 dark:text-sky-300">Resume Ball Roll</span><span className="block text-xs text-muted-foreground">{BALL_ROLL_LEVELS[saved.difficulty].label} · {saved.board.moves} rotations</span></span><span className="text-lg text-sky-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-sky-200/80 bg-gradient-to-br from-white via-sky-50 to-cyan-50 p-3 shadow-xl shadow-sky-500/10 dark:border-sky-800/50 dark:from-card dark:via-sky-950/35 dark:to-cyan-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-sky-300/25 blur-2xl dark:bg-sky-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-sky-200/70 bg-white/65 px-3 py-3 dark:border-sky-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="ball-roll" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to roll?</h2><p className="text-xs leading-relaxed text-muted-foreground">Rotate the pipe tiles to connect the top source to the bottom goal. When the path connects, the ball rolls!</p></div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = BALL_ROLL_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-sky-200/80 bg-gradient-to-br from-sky-50 to-cyan-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md active:scale-[0.98] dark:border-sky-800/60 dark:from-sky-950/45 dark:to-cyan-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-sky-500/10 text-sky-600 group-hover:bg-sky-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.cols}×{level.rows} maze</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=ball-roll")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-sky-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-sky-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/ball-roll")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-sky-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-sky-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/ball-roll-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-sky-100 dark:border-sky-800/40 dark:bg-sky-950/40 dark:hover:bg-sky-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Ball Roll</span><span className="block text-xs text-muted-foreground">One shared maze each day</span></span>
            <span className="text-sky-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"ball-roll"}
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
            id="ball-roll-guidance"
            title="More Ball Roll guidance"
            className="rounded-2xl border border-sky-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Ball Roll</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Every board has one source at the top and one destination
                  at the bottom. Rotate the pipe tiles to connect them and send
                  the ball rolling through the finished route.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Rotate each tile</h3>
                  <p className="mt-1">Tap or click a pipe to turn it clockwise. Match neighboring openings to carry the route from the top source to the bottom goal.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Watch the connected flow</h3>
                  <p className="mt-1">The live path shows which pipes connect to the source. Align the last gaps and the ball automatically rolls to the destination.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Efficient turns score higher</h3>
                  <p className="mt-1">Score rewards fast solves and fewer rotations. Use undo if a tile turns the wrong way.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels deal everyone the identical tile layout — pure puzzle solving decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <GameActionBar placement="primary" className="mb-2 border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-cyan-100 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-cyan-950/60 text-xs">

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={!board?.history.length || rolling || paused} onClick={undoMove} aria-label="Undo rotation"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-sky-100 px-2.5 font-bold text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>

          </GameActionBar>

          {/* Board */}
          <div className="relative mx-auto w-full max-w-[560px] lg:max-w-[min(700px,calc(100dvh_-_18rem))]">
            <div className="rounded-2xl bg-gradient-to-br from-sky-900 via-slate-900 to-slate-950 p-3 shadow-lg shadow-slate-900/30 sm:p-4">
              {game && puzzle && board ? (
                <div className="relative mx-auto w-full max-w-[560px]">
                  <div
                    role="grid"
                    aria-label="Ball Roll pipe puzzle"
                    className="relative grid overflow-hidden rounded-xl border-2 border-slate-400/80 bg-slate-950"
                    style={{ gridTemplateColumns: `repeat(${puzzle.cols}, minmax(0, 1fr))` }}
                  >
                    {puzzle.tiles.map((tile, index) => {
                      const row = Math.floor(index / puzzle.cols);
                      const col = index % puzzle.cols;
                      if (tile.empty) {
                        return (
                          <div
                            key={index}
                            aria-hidden="true"
                            className="relative aspect-square min-w-0 border border-slate-800/80 bg-slate-950"
                          />
                        );
                      }
                      const isHint = hintTile === index;
                      const label = tile.terminal === "source" ? "source" : tile.terminal === "destination" ? "destination" : "pipe";
                      return (
                        <button
                          key={index}
                          type="button"
                          role="gridcell"
                          aria-label={`${label} pipe, row ${row + 1}, column ${col + 1}${tile.terminal ? "" : ", rotate clockwise"}`}
                          aria-disabled={Boolean(tile.terminal || paused || rolling || board.connected)}
                          onClick={() => rotateTile(index)}
                          disabled={Boolean(tile.terminal || paused || rolling || board.connected)}
                          className={`relative aspect-square min-w-0 border border-slate-600/70 p-0.5 transition-colors ${
                            tile.terminal === "source" ? "bg-emerald-950/70" :
                              tile.terminal === "destination" ? "bg-rose-950/70" :
                                isHint ? "bg-amber-400/30 ring-2 ring-inset ring-amber-300" :
                                  "bg-slate-900 hover:bg-slate-800 active:bg-sky-950"
                          }`}
                        >
                          <BallRollTileSvg tile={tile} />
                        </button>
                      );
                    })}
                    {ballDisplayPos && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-orange-100 bg-orange-500 shadow-lg shadow-orange-500/50"
                        style={{
                          left: `${(ballDisplayPos.x / puzzle.width) * 100}%`,
                          top: `${(ballDisplayPos.y / puzzle.height) * 100}%`,
                          // ~34 units inside the 100-unit tile channel, so the
                          // ball fits the pipe on every board size.
                          width: `${34 / puzzle.cols}%`,
                          height: `${34 / puzzle.rows}%`,
                        }}
                      />
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          <GameStatsBar
            accent="sky"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Check, value: moves, suffix: "turns" },
              { key: "aligned", icon: Zap, value: `${Math.round(progress01 * 100)}%` },
            ]}
          >
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={resetBoard} disabled={rolling || paused} aria-label="Reset board" title="Reset board"><RotateCcw className="h-4 w-4" /></Button>

            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as BallRollDifficulty)} className="h-8 shrink-0 rounded-lg border border-sky-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-sky-400 dark:border-sky-800">
                {availableDifficulties.map((id) => { const l = BALL_ROLL_LEVELS[id]; return <option key={id} value={id}>{l.label}</option>; })}
              </select>
            ) : null}

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} disabled={rolling} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {paused
              ? "Paused — resume to keep rotating tiles"
              : rolling
                ? "The ball is rolling through your connected pipe route!"
                : "Tap or click pipe tiles to rotate clockwise and connect the top source to the bottom destination · Z undo · R reset"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({moves} rotations, {Math.round(progress01 * 100)}% of pipes aligned) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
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
          <p>Rotate the pipe tiles to guide the ball from the green source gate at the top to the red destination gate at the bottom.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy, Medium, Hard, or Expert.",
              "Tap or click a pipe tile to rotate it 90° clockwise.",
              "Connect matching pipe openings from the source at the top to the destination at the bottom.",
              "When the pipe route connects, watch the ball roll to the goal.",
              "Use Undo to reverse the last rotation, or R to reset the board.",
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
                ["Tap or click a pipe", "Rotates it clockwise"],
                ["Undo button", "Reverses the last rotation"],
                ["Reset button", "Restarts the same puzzle"],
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
                ["Z or U", "Undo the last rotation"],
                ["R", "Reset the board"],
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
            Ball Roll is a tile-rotation puzzle inspired by pipe-connection
            games. A steel ball waits at the top gate; rotate the track pieces
            until a continuous route reaches the goal below.
          </p>
          <p>
            Every board has one route between the gates. The trick is to
            rotate each pipe so its openings match its neighbors, then watch
            the ball roll along the completed route.
          </p>
          <p>
            Daily challenges and friend duels deal everyone the same seeded
            board, so the leaderboard rewards good planning and efficient
            rotations — every bend of the tube counts.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
