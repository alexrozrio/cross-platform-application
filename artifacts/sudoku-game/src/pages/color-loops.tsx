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
import { GameActionBar, GameStatsBar } from "@/components/game-stats-bar";
import { customFetch, useGetProfile } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { appShareUrlForPath } from "@/lib/app-links";
import { shareOrDownloadShareCard } from "@/lib/share-card";
import { getLevelFromXp } from "@/lib/levels";
import { toast } from "sonner";
import { ACHIEVEMENT_COMPLETION_EVENT } from "@/lib/achievement-events";
import {
  createColorLoopsGame, parseColorLoopsGame, colorLoopsScore,
  serializeColorLoopsGame, commitStroke, extendStrokeToward, endpointPairAt,
  undoColorLoops, resetColorLoopsGame, generateColorLoopsPuzzle,
  COLOR_LOOPS_LEVELS, COLOR_LOOPS_COLORS, COLOR_LOOPS_DIFFICULTIES,
  type ColorLoopsDifficulty, type ColorLoopsGameState,
  colorLoopsProgress,
} from "@/lib/color-loops";
import { recordColorLoopsCompletion } from "@/lib/color-loops-stats";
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

const SAVE_KEY = "brain-games-color-loops-session";

type ColorLoopsReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type ColorLoopsChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: ColorLoopsDifficulty;
  seed: number;
  state: ColorLoopsGameState;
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
    if (!raw || typeof raw.difficulty !== "string" || !COLOR_LOOPS_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseColorLoopsGame(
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

/** Cells belonging to a committed color path (non-endpoint cells). */
function colorPathCells(state: ColorLoopsGameState, pairIndex: number): number[] {
  const pair = state.pairs[pairIndex];
  const out: number[] = [];
  for (let i = 0; i < state.grid.length; i++) {
    if (state.grid[i] === pair.color && i !== pair.a && i !== pair.b) out.push(i);
  }
  return out;
}

/** Whether a pair's endpoints are linked by a committed path. */
function colorIsConnected(state: ColorLoopsGameState, pairIndex: number): boolean {
  const pair = state.pairs[pairIndex];
  if (colorPathCells(state, pairIndex).length > 0) return true;
  // A path with no middle cells means the endpoints are directly adjacent.
  const size = state.size;
  return Math.abs((pair.a % size) - (pair.b % size)) + Math.abs(Math.floor(pair.a / size) - Math.floor(pair.b / size)) === 1;
}

export default function ColorLoopsPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = COLOR_LOOPS_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? COLOR_LOOPS_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? COLOR_LOOPS_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<ColorLoopsReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<ColorLoopsChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [hintMarks, setHintMarks] = React.useState<{ pair: number; color: number; cells: number[] } | null>(null);

  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [strokePair, setStrokePair] = React.useState<number | null>(null);
  const [stroke, setStroke] = React.useState<number[]>([]);
  const [strokeError, setStrokeError] = React.useState<string | null>(null);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<ColorLoopsGameState | null>(null);
  const strokeRef = React.useRef<{ pair: number; cells: number[] } | null>(null);
  const strokeApiRef = React.useRef<{ advance: (x: number, y: number) => void; end: (commit: boolean) => void } | null>(null);
  const boardRef = React.useRef<HTMLDivElement | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;

  usePageMeta({
    title: "Color Loops Game | Play Brain Games",
    description: "Connect matching colored dots with paths across the whole grid — a Flow Free style puzzle with four difficulty levels, daily challenges, and duels.",
    path: "/color-loops",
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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeColorLoopsGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => { if (winTimerRef.current) window.clearTimeout(winTimerRef.current); }, []);

  const finishRound = React.useCallback((finalState: ColorLoopsGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = colorLoopsScore(current.difficulty, elapsedRef.current, finalState.moves);
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setStrokePair(null); setStroke([]); strokeRef.current = null;
    if (won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.complete();
    } else {
      sounds.gameover();
    }
    const level = COLOR_LOOPS_LEVELS[current.difficulty];
    recordColorLoopsCompletion(profileId, current.difficulty, level.pairs, finalState.moves, elapsedRef.current, score, won);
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

  const cellFromPoint = (clientX: number, clientY: number): number | null => {
    const board = boardRef.current;
    const state = stateRef.current;
    if (!board || !state) return null;
    const rect = board.getBoundingClientRect();
    const cellSize = rect.width / state.size;
    const x = Math.floor((clientX - rect.left) / cellSize);
    const y = Math.floor((clientY - rect.top) / cellSize);
    if (x < 0 || y < 0 || x >= state.size || y >= state.size) return null;
    return y * state.size + x;
  };

  const endStroke = (commit: boolean) => {
    const active = strokeRef.current;
    const current = stateRef.current;
    if (!active || !current || !game || runFinished || paused) { strokeRef.current = null; setStrokePair(null); setStroke([]); return; }
    if (!commit) { strokeRef.current = null; setStrokePair(null); setStroke([]); setStrokeError(null); return; }
    strokeRef.current = null;
    setStrokePair(null); setStroke([]);
    const next = commitStroke(current, active.pair, active.cells);
    if (!next) {
      setStrokeError("Paths must run dot-to-dot — release on the matching twin dot to finish.");
      window.setTimeout(() => setStrokeError(null), 2600);
      return;
    }
    sounds.click();
    setStarted(true);
    stateRef.current = next;
    setHintMarks(null);
    setGame((g) => g ? { ...g, state: next } : g);
    if (next.won) {
      sounds.note();
      winTimerRef.current = window.setTimeout(() => finishRound(next), 700);
    }
  };

  const onPointerDown = (event: React.PointerEvent) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    // Only primary buttons/fingers start a stroke — right-click and secondary
    // touch contacts must not hijack an in-progress path.
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const cell = cellFromPoint(event.clientX, event.clientY);
    if (cell === null) return;
    const pairIndex = endpointPairAt(current, cell);
    if (pairIndex < 0) return;
    // A color whose path is already committed restarts from its endpoint.
    // NOTE: no preventDefault() or setPointerCapture() here — some Android
    // WebViews suppress pointermove/pointerup after a prevented pointerdown,
    // and implicit touch capture already keeps events flowing to window.
    const active = { pair: pairIndex, cells: [cell] };
    strokeRef.current = active;
    setStrokePair(pairIndex);
    setStroke([cell]);
    setStrokeError(null);
    setStarted(true);
    sounds.click();
  };

  // Advance an in-progress stroke toward the cell under a pointer event,
  // interpolating across cells the pointer skipped (fast touch drags).
  const advanceStrokeTo = (clientX: number, clientY: number) => {
    const active = strokeRef.current;
    const current = stateRef.current;
    if (!active || !current || !game || runFinished || paused) return;
    const cell = cellFromPoint(clientX, clientY);
    if (cell === null) return;
    const next = extendStrokeToward(current, active.pair, active.cells, cell);
    if (!next) return;
    active.cells = next;
    setStroke(next);
  };

  // Window-level drag tracking (same pattern as word-search): touch pointers
  // get implicit pointer capture on the first cell, so per-element move/up
  // handlers never see the finger leave it — and some Android WebViews
  // suppress pointermove/pointerup entirely after a prevented pointerdown.
  // Both Pointer Events and Touch Events drive the same stroke; whichever
  // stream arrives first wins and every handler is idempotent once
  // strokeRef is cleared, making double delivery harmless.
  strokeApiRef.current = { advance: advanceStrokeTo, end: endStroke };
  React.useEffect(() => {
    const onPointerMove = (event: PointerEvent) => strokeApiRef.current?.advance(event.clientX, event.clientY);
    const onPointerUp = (event: PointerEvent) => {
      const api = strokeApiRef.current;
      if (!api) return;
      api.advance(event.clientX, event.clientY);
      api.end(true);
    };
    const onPointerCancel = () => strokeApiRef.current?.end(false);
    const onTouchMove = (event: TouchEvent) => {
      if (!strokeRef.current) return;
      // A drag is in progress — stop the page from scrolling mid-stroke.
      event.preventDefault();
      const touch = event.touches[0];
      if (touch) strokeApiRef.current?.advance(touch.clientX, touch.clientY);
    };
    const onTouchEnd = (event: TouchEvent) => {
      const api = strokeApiRef.current;
      const touch = event.changedTouches[0];
      if (!api || !touch) return;
      api.advance(touch.clientX, touch.clientY);
      api.end(true);
    };
    const onTouchCancel = () => strokeApiRef.current?.end(false);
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
  }, []);

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || current.history.length === 0) return;
    sounds.click();
    const next = undoColorLoops(current);
    if (!next) return;
    stateRef.current = next;
    setHintMarks(null);
    setGame((g) => g ? { ...g, state: next } : g);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    sounds.click();
    const fresh = resetColorLoopsGame(current.state);
    stateRef.current = fresh;
    setStrokePair(null); setStroke([]); strokeRef.current = null;
    setHintMarks(null);
    setGame((g) => g ? { ...g, state: fresh } : g);
  };

  // Hint: regenerate the puzzle from its seed, find the first pair whose
  // solution path isn't fully painted, and mark the next cells it needs in
  // that pair's color. The marks stay until the player commits a stroke,
  // undoes, or resets.
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = activeGameRef.current;
    const state = stateRef.current;
    if (!current || !state || runFinished || paused || state.won) return;
    const puzzle = generateColorLoopsPuzzle(current.difficulty, current.seed);
    const solution = puzzle.solution;
    if (!solution) return;
    for (let i = 0; i < state.pairs.length; i++) {
      const pair = state.pairs[i];
      const path = solution[i];
      if (!path) continue;
      const missing = path.filter((cell) => state.grid[cell] !== pair.color);
      if (!missing.length) continue;
      sounds.click();
      setHintMarks({ pair: i, color: pair.color, cells: missing.slice(0, 4) });
      setGame((g) => (g ? { ...g, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
      return;
    }
  }, [runFinished, paused, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);

  // Keyboard controls: Z or U undo, R reset, digits pick a color to start.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      if (key === "z" || key === "u") {
        undoMove();
      } else if (key === "r") {
        resetBoard();
      } else if (key === "escape") {
        strokeRef.current = null; setStrokePair(null); setStroke([]);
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
          const created = await customFetch<{ id: number }>("/api/color-loops-games", {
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
      let result: ColorLoopsReward;
      try {
        result = await customFetch<ColorLoopsReward>(`/api/color-loops-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: colorLoopsProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/color-loops-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["color-loops-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Color Loops] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: ColorLoopsDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createColorLoopsGame(level, boardSeed),
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false);
    setStrokePair(null); setStroke([]); strokeRef.current = null; setStrokeError(null);
    setHintMarks(null);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/color-loops?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/color-loops?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/color-loops?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/color-loops-games", {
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
    const requestedDifficulty = query.get("difficulty") as ColorLoopsDifficulty | null;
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
        const detail = await customFetch<ColorLoopsChallengeResult>(`/api/color-loops-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/color-loops");
    const cfg = COLOR_LOOPS_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🎨 ${cfg.label} Color Loops: ${game.state.won ? "board filled!" : "gave up"} in ${fmt(elapsed)} with ${game.state.moves} strokes!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Color Loops result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#e11d48",
        filename: "color-loops-result.png",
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

  // Committed path polylines per color — recomputed only when the grid changes.
  const committedBoardPaths = React.useMemo(() => {
    if (!game) return [] as { color: number; cells: number[] }[];
    const state = game.state;
    const out: { color: number; cells: number[] }[] = [];
    state.pairs.forEach((pair, i) => {
      const committed = colorPathCells(state, i);
      if (committed.length > 0) out.push({ color: pair.color, cells: orderPath(state, pair, committed) });
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.state]);

  const finished = Boolean(game && runFinished);

  if (finished && game) {
    const cfg = COLOR_LOOPS_LEVELS[game.difficulty];
    const won = game.state.won;
    const connectedCount = game.state.pairs.filter((_, i) => colorIsConnected(game.state, i)).length;
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🎨"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Color Loops" : "Color Loops"} {won ? "complete" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Every loop connected!" : "Run ended"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} strokes · {connectedCount}/{game.state.pairs.length} colors linked</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=color-loops")}><Trophy className="h-4 w-4"/> Return to Color Loops challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = COLOR_LOOPS_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-rose-500 bg-rose-50 dark:bg-rose-950/30" : "border-border hover:border-rose-300 hover:bg-rose-50/60 dark:hover:bg-rose-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.size}×{level.size} · {level.pairs} pairs</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/color-loops-daily-challenge" hrefFor={(c) => `/color-loops?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/color-loops-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/color-loops")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=color-loops")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Strokes", value: `${game.state.moves.toLocaleString()}` },
          { icon: Zap, label: "Result", value: won ? "Complete" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-rose-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-rose-200 bg-card p-4 text-center dark:border-rose-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished with {game.state.moves} strokes. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? COLOR_LOOPS_LEVELS[game.difficulty] : null;
  const connectedCount = game ? game.state.pairs.filter((_, i) => colorIsConnected(game.state, i)).length : 0;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Color Loops"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Connect every pair"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"color-loops"}
      className="border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-pink-50 shadow-rose-500/10 dark:border-rose-800/60 dark:from-rose-950/60 dark:via-card dark:to-pink-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/color-loops?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-rose-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-rose-50 dark:border-rose-800/50 dark:hover:bg-rose-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-rose-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-rose-700 dark:text-rose-300">Resume Color Loops</span><span className="block text-xs text-muted-foreground">{COLOR_LOOPS_LEVELS[saved.difficulty].label} · {saved.state.moves} strokes</span></span><span className="text-lg text-rose-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-rose-200/80 bg-gradient-to-br from-white via-rose-50 to-pink-50 p-3 shadow-xl shadow-rose-500/10 dark:border-rose-800/50 dark:from-card dark:via-rose-950/35 dark:to-pink-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-rose-300/25 blur-2xl dark:bg-rose-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-rose-200/70 bg-white/65 px-3 py-3 dark:border-rose-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="color-loops" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to connect?</h2><p className="text-xs leading-relaxed text-muted-foreground">Drag from one dot to its twin — fill every cell without crossing paths to win.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-rose-200/70 bg-white/70 p-1 sm:grid dark:border-rose-800/50 dark:bg-slate-950/30">
                {[0, 1, 2].map((i) => <span key={i} className="grid h-3 w-3 place-items-center"><span className={`h-2.5 w-2.5 rounded-full ${COLOR_LOOPS_COLORS[i].dot}`} /></span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-rose-700 dark:text-rose-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = COLOR_LOOPS_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-rose-200/80 bg-gradient-to-br from-rose-50 to-pink-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md active:scale-[0.98] dark:border-rose-800/60 dark:from-rose-950/45 dark:to-pink-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-rose-500/10 text-rose-600 group-hover:bg-rose-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.size}×{level.size} · {level.pairs} pairs</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=color-loops")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-rose-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-rose-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/color-loops")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-rose-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-rose-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/color-loops-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-rose-100 dark:border-rose-800/40 dark:bg-rose-950/40 dark:hover:bg-rose-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Color Loops</span><span className="block text-xs text-muted-foreground">One shared board each day</span></span>
            <span className="text-rose-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"color-loops"}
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
            id="color-loops-guidance"
            title="More Color Loops guidance"
            className="rounded-2xl border border-rose-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Color Loops</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Drag from a colored dot to its matching twin to draw a path.
                  Paths cannot cross or overlap, and every cell on the board
                  must be filled to win — plan the whole grid before you commit.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Work edge to edge</h3>
                  <p className="mt-1">Corners and edges are the hardest cells to reach — route a path through them early before they get boxed in by other colors.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Leave room to breathe</h3>
                  <p className="mt-1">A path that hugs the border wall-to-wall can trap empty cells in the middle. Keep winding routes open so every cell stays reachable.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Undo is free</h3>
                  <p className="mt-1">Undo (Z) reverses the last completed path with no penalty. Sketch boldly, then fix — score rewards few strokes and fast solves.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels deal everyone the identical board — pure puzzle skill decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <GameActionBar placement="primary" className="mb-2 border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-pink-100 dark:border-rose-800/60 dark:from-rose-950/60 dark:via-card dark:to-pink-950/60 text-xs">

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={game.state.history.length === 0 || game.state.won} onClick={undoMove} aria-label="Undo path"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>

          </GameActionBar>

          {/* Board */}
          <div className="relative mx-auto w-full max-w-[560px] lg:max-w-[min(700px,calc(100dvh_-_15rem))]">
            <div className="rounded-2xl bg-gradient-to-br from-rose-900 via-slate-900 to-slate-950 p-3 shadow-lg shadow-slate-900/30 sm:p-4">
              {(() => {
                const size = game!.state.size;
                const state = game!.state;
                const boardCap: Record<number, string> = {
                  5: "max-w-[320px] lg:max-w-[400px]",
                  6: "max-w-[384px] lg:max-w-[470px]",
                  7: "max-w-[448px] lg:max-w-[545px]",
                  8: "max-w-[512px] lg:max-w-[620px]",
                };
                // Collect path polylines per color for a smooth SVG render.
                // While redrawing a color, hide its old committed path so the
                // new preview stroke is clearly visible.
                const strokedColor = strokePair !== null ? state.pairs[strokePair].color : -1;
                const paths: { color: number; cells: number[]; preview: boolean }[] = [
                  ...committedBoardPaths
                    .filter((p) => p.color !== strokedColor)
                    .map((p) => ({ ...p, preview: false })),
                ];
                if (strokePair !== null && stroke.length > 0) {
                  paths.push({ color: state.pairs[strokePair].color, cells: stroke, preview: true });
                }
                return (
                  <div
                    ref={boardRef}
                    className={`relative mx-auto aspect-square w-full touch-none select-none ${boardCap[size] ?? "max-w-[512px]"}`}
                    style={{ touchAction: "none" }}
                    onPointerDown={onPointerDown}
                    role="application"
                    aria-label="Color Loops board"
                  >
                    {/* Grid cells */}
                    <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
                      {Array.from({ length: size * size }, (_, i) => {
                        const x = i % size;
                        const y = Math.floor(i / size);
                        return (
                          <div
                            key={i}
                            className={`border border-white/[0.05] ${(x + y) % 2 === 0 ? "bg-white/[0.015]" : ""}`}
                          />
                        );
                      })}
                    </div>
                    {/* Path strokes */}
                    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
                      {paths.map((path, idx) => {
                        const d = path.cells.map((cell, i) => {
                          const x = (cell % size) + 0.5;
                          const y = Math.floor(cell / size) + 0.5;
                          return `${i === 0 ? "M" : "L"}${x} ${y}`;
                        }).join(" ");
                        return (
                          <path
                            key={idx}
                            d={d}
                            fill="none"
                            stroke={COLOR_LOOPS_COLORS[path.color].hex}
                            strokeWidth={path.preview ? 0.6 : 0.72}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity={path.preview ? 0.95 : 0.9}
                          />
                        );
                      })}
                    </svg>
                    {/* Endpoint dots */}
                    {state.pairs.map((pair, pairIndex) => {
                      const color = COLOR_LOOPS_COLORS[pair.color];
                      const active = strokePair === pairIndex;
                      return [pair.a, pair.b].map((cell) => {
                        const x = (cell % size) + 0.5;
                        const y = Math.floor(cell / size) + 0.5;
                        return (
                          <div
                            key={`${pair.color}-${cell}`}
                            className={`pointer-events-none absolute rounded-full border-2 border-white/80 shadow-md ${color.dot} ${active ? "scale-110 ring-2 ring-white/60" : ""}`}
                            style={{
                              left: `${(x / size) * 100}%`,
                              top: `${(y / size) * 100}%`,
                              width: `${100 / size * 0.46}%`,
                              height: `${100 / size * 0.46}%`,
                              transform: "translate(-50%, -50%)",
                            }}
                            aria-hidden="true"
                          />
                        );
                      });
                    })}
                    {/* Hint markers: the next cells the hinted color needs */}
                    {hintMarks?.cells.map((cell) => {
                      const x = (cell % size) + 0.5;
                      const y = Math.floor(cell / size) + 0.5;
                      const hex = COLOR_LOOPS_COLORS[hintMarks.color % COLOR_LOOPS_COLORS.length].hex;
                      return (
                        <div
                          key={`hint-${cell}`}
                          className="pointer-events-none absolute rounded-full ring-2 ring-white/80 animate-pulse"
                          style={{
                            left: `${(x / size) * 100}%`,
                            top: `${(y / size) * 100}%`,
                            width: `${100 / size * 0.5}%`,
                            height: `${100 / size * 0.5}%`,
                            transform: "translate(-50%, -50%)",
                            backgroundColor: hex,
                          }}
                          aria-hidden="true"
                        />
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
          <GameStatsBar
            accent="rose"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "strokes", icon: Move, value: game.state.moves, suffix: "strokes" },
              { key: "linked", icon: Check, value: `${connectedCount}/${cfg?.pairs ?? 0}`, suffix: "linked" },
            ]}
          >
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={resetBoard} aria-label="Reset board" title="Reset board"><RotateCcw className="h-4 w-4" /></Button>

            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as ColorLoopsDifficulty)} className="h-8 shrink-0 rounded-lg border border-rose-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-rose-400 dark:border-rose-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{COLOR_LOOPS_LEVELS[id].label}</option>)}
              </select>
            ) : null}

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>

          {strokeError && <p className="mt-2 text-center text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">{strokeError}</p>}
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {strokePair !== null
              ? `Drawing ${COLOR_LOOPS_COLORS[game.state.pairs[strokePair].color].name} — reach its twin dot to commit (Esc to cancel)`
              : hintMarks
                ? `Hint: continue the ${COLOR_LOOPS_COLORS[hintMarks.color % COLOR_LOOPS_COLORS.length].name} path — marked cells`
                : "Drag from a dot to its twin · fill every cell · Z undo · R reset"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} strokes, {connectedCount} of {cfg?.pairs ?? 0} pairs linked) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="end-run-actions flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-rose-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Connect the dots — draw a path for every color pair until the whole grid is filled.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy, Medium, Hard, or Expert.",
              "Drag from a colored dot and release on its twin to draw that color's path.",
              "Paths cannot cross, overlap, or pass through other colors' dots.",
              "Every cell must be filled to win — the round ends when the board is complete.",
              "Undo (Z) and reset (R) are always available.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-500/10 text-xs font-bold text-rose-700 dark:text-rose-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Points, XP, and 💎 gems scale with the level, solve time, and stroke efficiency.</p>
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
                ["Drag from a dot", "Starts drawing that color's path"],
                ["Drag onto its twin", "Completes the path (release to commit)"],
                ["Drag backwards", "Erases the last cell of the current path"],
                ["Release early", "Cancels the unfinished path"],
                ["Undo button", "Removes the last completed path"],
                ["Reset button", "Clears all paths back to the dots"],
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
                ["Z or U", "Undo the last path"],
                ["R", "Reset the board to the dots"],
                ["Esc", "Cancel the path being drawn"],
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
            Color Loops descends from the Flow Free and Numberlink puzzles
            that defined the mid-2000s puzzle boom. Pairs of colored dots
            sit on a grid, and your job is to connect each pair with a
            path — no crossings allowed, and every single cell must be
            covered.
          </p>
          <p>
            The full-coverage rule is what separates a casual connect-the-
            dots game from a real puzzle. A beautiful path that leaves one
            lonely cell stranded can make the whole board unsolvable, so
            the best players sketch the entire solution in their head
            before laying down the first stroke.
          </p>
          <p>
            This version deals four board sizes from a gentle 5×5
            three-pair warm-up to a dense 8×8 six-color expert grid, a
            daily challenge with a shared seed, head-to-head duels, and
            persistent stats.
          </p>
        </div>
      </DialogContent>
    </Dialog>

  </main>;
}

/** Order committed path cells into a continuous chain from pair.a to pair.b. */
function orderPath(state: ColorLoopsGameState, pair: { a: number; b: number }, cells: number[]): number[] {
  const size = state.size;
  const all = new Set<number>([pair.a, pair.b, ...cells]);
  const neighbors = new Map<number, number[]>();
  for (const cell of all) {
    const list: number[] = [];
    const x = cell % size;
    const y = Math.floor(cell / size);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const n = ny * size + nx;
      if (all.has(n)) list.push(n);
    }
    neighbors.set(cell, list);
  }
  // The committed cells form a simple path, but geometric adjacency can add
  // "shortcut" edges (e.g. a middle cell sitting next to the far endpoint),
  // so a greedy walk can terminate early and drop most of the line. Find a
  // real Hamiltonian path from a to b through every cell instead.
  const target = all.size;
  const ordered = [pair.a];
  const visited = new Set<number>([pair.a]);
  let steps = 0;
  const CAP = 250_000;
  const dfs = (cur: number): boolean => {
    if (++steps > CAP) return false;
    if (ordered.length === target) return cur === pair.b;
    for (const n of neighbors.get(cur) ?? []) {
      if (visited.has(n)) continue;
      if (n === pair.b && visited.size < target - 1) continue; // b must be last
      visited.add(n);
      ordered.push(n);
      if (dfs(n)) return true;
      ordered.pop();
      visited.delete(n);
    }
    return false;
  };
  if (dfs(pair.a)) return ordered;
  // Fallback: greedy walk — better than rendering nothing.
  const fallback = [pair.a];
  let prev = -1;
  let cur = pair.a;
  while (cur !== pair.b) {
    const next = (neighbors.get(cur) ?? []).find((n) => n !== prev && !fallback.includes(n));
    if (next === undefined) break;
    fallback.push(next);
    prev = cur;
    cur = next;
  }
  return fallback;
}
