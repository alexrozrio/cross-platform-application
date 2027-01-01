import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, Clock3, Flag, Home, Keyboard, LayoutGrid, Palette, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, Zap } from "lucide-react";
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
  createColorConnectGame, parseColorConnectGame, serializeColorConnectGame,
  commitColorConnectStroke, colorConnectSegmentBlocked, findColorConnectEndpoint,
  resetColorConnectGame, findColorConnectHint, generateColorConnectPuzzle,
  isColorConnectPathComplete, colorConnectConnectedCount, colorConnectOrientationLabel,
  COLOR_CONNECT_ENDPOINT_HIT_RADIUS,
  COLOR_CONNECT_LEVELS, COLOR_CONNECT_DIFFICULTIES, COLOR_CONNECT_COLORS,
  type ColorConnectDifficulty, type ColorConnectGameState, type ColorConnectPoint,
} from "@/lib/color-connect";
import { recordColorConnectCompletion } from "@/lib/color-connect-stats";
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

const SAVE_KEY = "brain-games-color-connect-session";
const ACCENT = "#9333ea";
const TARGET_SWEEP_RADIUS = COLOR_CONNECT_ENDPOINT_HIT_RADIUS * 0.6;
const DRAFT_MIN_STEP = 0.008;

type ColorConnectReward = { points: number; xpEarned: number; gemsEarned: number; isPersonalBest?: boolean; offline?: boolean };
type ColorConnectChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: ColorConnectDifficulty;
  seed: number;
  state: ColorConnectGameState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
};

type DrawingSession = {
  color: number;
  from: "start" | "end";
  pointerId: number;
  moved: boolean;
};

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Omit<SavedGame, "state"> & { state?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !COLOR_CONNECT_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseColorConnectGame(raw.difficulty, typeof raw.state === "string" ? raw.state : null);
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
    };
  } catch { return null; }
}

function distanceToSegment(point: ColorConnectPoint, a: ColorConnectPoint, b: ColorConnectPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(point.x - a.x, point.y - a.y);
  let t = ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
}

function strokeToSvgPath(points: readonly ColorConnectPoint[]): string {
  return points.map((point, index) => `${index === 0 ? "M" : "L"}${(point.x * 100).toFixed(2)} ${(point.y * 100).toFixed(2)}`).join(" ");
}

export default function ColorConnectPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = COLOR_CONNECT_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? COLOR_CONNECT_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? COLOR_CONNECT_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<ColorConnectReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<ColorConnectChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [hint, setHint] = React.useState<{ color: number; points: ColorConnectPoint[] } | null>(null);
  const [pathMessage, setPathMessage] = React.useState<string | null>(null);
  const [draggingColor, setDraggingColor] = React.useState<number | null>(null);
  const [draft, setDraft] = React.useState<{ color: number; points: ColorConnectPoint[] } | null>(null);
  const [undoStack, setUndoStack] = React.useState<ColorConnectGameState[]>([]);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const messageTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<ColorConnectGameState | null>(null);
  const drawingRef = React.useRef<DrawingSession | null>(null);
  const draftRef = React.useRef<ColorConnectPoint[]>([]);
  const blockedNotifiedRef = React.useRef(false);
  const boardRef = React.useRef<SVGSVGElement | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;

  usePageMeta({
    title: "Color Connect Game | Play Brain Games",
    description: "Draw free-style lines connecting matching colored dots along opposite edges of the board, without crossing another color's line — four difficulty levels, daily challenges, and duels.",
    path: "/color-connect",
  });

  const flashMessage = React.useCallback((message: string, duration = 2600) => {
    setPathMessage(message);
    if (messageTimerRef.current) window.clearTimeout(messageTimerRef.current);
    messageTimerRef.current = window.setTimeout(() => {
      messageTimerRef.current = null;
      setPathMessage(null);
    }, duration);
  }, []);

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

  React.useEffect(() => {
    if (game && !runFinished) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeColorConnectGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (messageTimerRef.current) window.clearTimeout(messageTimerRef.current);
  }, []);

  React.useEffect(() => {
    if (!paused) return;
    drawingRef.current = null;
    draftRef.current = [];
    blockedNotifiedRef.current = false;
    setDraft(null);
    setDraggingColor(null);
  }, [paused]);

  const applyState = (next: ColorConnectGameState) => {
    stateRef.current = next;
    setGame((current) => current ? { ...current, state: next } : current);
  };

  const clearDrawing = () => {
    drawingRef.current = null;
    draftRef.current = [];
    blockedNotifiedRef.current = false;
    setDraft(null);
    setDraggingColor(null);
  };

  const completeGame = async (completed: SavedGame, finalElapsed: number) => {
    setRewardLoading(true);
    setRewardError(null);
    try {
      const pending = pendingGameRef.current;
      let gameId = completed.gameId ?? (pending?.savedAt === completed.savedAt ? await pending.promise : null);
      if (!gameId && profileId && navigator.onLine !== false) {
        const createController = new AbortController();
        const createTimeout = window.setTimeout(() => createController.abort(), 5000);
        try {
          const created = await customFetch<{ id: number }>("/api/color-connect-games", {
            method: "POST",
            body: JSON.stringify({
              profileId,
              difficulty: completed.difficulty,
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
      let result: ColorConnectReward;
      try {
        result = await customFetch<ColorConnectReward>(`/api/color-connect-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            tries: completed.state.resets,
            tipsUsed: completed.state.hintsUsed,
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
        queryClient.invalidateQueries({ queryKey: [`/api/color-connect-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["color-connect-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Color Connect] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const finishRound = React.useCallback((finalState: ColorConnectGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    clearDrawing();
    if (won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.note();
      recordColorConnectCompletion(profileId, current.difficulty, elapsedRef.current);
    }
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated, elapsedRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const scheduleWin = React.useCallback((state: ColorConnectGameState) => {
    if (!state.won || finishedRef.current || winTimerRef.current !== null) return;
    winTimerRef.current = window.setTimeout(() => {
      winTimerRef.current = null;
      const latest = stateRef.current;
      if (latest?.won) finishRound(latest);
    }, 420);
  }, [finishRound]);

  const pointFromClient = (clientX: number, clientY: number): ColorConnectPoint | null => {
    const board = boardRef.current;
    if (!board) return null;
    const rect = board.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: (clientX - rect.left) / rect.width,
      y: (clientY - rect.top) / rect.height,
    };
  };

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    const point = pointFromClient(event.clientX, event.clientY);
    if (!point) return;
    const hit = findColorConnectEndpoint(current, point);
    if (!hit) {
      flashMessage("Start drawing from a colored dot.");
      return;
    }
    setStarted(true);
    setPathMessage(null);
    setHint(null);
    sounds.click();
    draftRef.current = [hit.point];
    setDraft({ color: hit.color, points: [hit.point] });
    drawingRef.current = {
      color: hit.color,
      from: hit.side,
      pointerId: event.pointerId,
      moved: false,
    };
    blockedNotifiedRef.current = false;
    setDraggingColor(hit.color);
    try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* Capture is optional. */ }
  };

  const finishStrokeAtTarget = (current: ColorConnectGameState, color: number, target: ColorConnectPoint) => {
    const candidate = [...draftRef.current, target];
    const next = commitColorConnectStroke(current, color, candidate);
    if (!next) {
      flashMessage("That line can't finish there.");
      clearDrawing();
      return;
    }
    clearDrawing();
    setUndoStack((stack) => [...stack.slice(-49), current]);
    applyState(next);
    if (next.won) scheduleWin(next);
  };

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const drawing = drawingRef.current;
    const current = stateRef.current;
    if (!drawing || !current || !game || runFinished || paused || current.won) return;
    if (event.pointerId !== drawing.pointerId) return;
    const point = pointFromClient(event.clientX, event.clientY);
    if (!point) return;
    if (point.x < 0.015 || point.x > 0.985 || point.y < 0.015 || point.y > 0.985) return;
    const pair = current.pairs[drawing.color];
    if (!pair) return;
    const draftPoints = draftRef.current;
    const last = draftPoints[draftPoints.length - 1];
    if (!last) return;
    const target = drawing.from === "start" ? pair.end : pair.start;
    const nearTarget = Math.hypot(point.x - target.x, point.y - target.y) <= COLOR_CONNECT_ENDPOINT_HIT_RADIUS;
    const sweptTarget = distanceToSegment(target, last, point) <= TARGET_SWEEP_RADIUS;
    if (nearTarget || sweptTarget) {
      if (colorConnectSegmentBlocked(current, drawing.color, last, target)) {
        if (!blockedNotifiedRef.current) {
          blockedNotifiedRef.current = true;
          flashMessage("Lines can't cross another color's line or dot — route around it.");
        }
        return;
      }
      finishStrokeAtTarget(current, drawing.color, target);
      return;
    }
    if (Math.hypot(point.x - last.x, point.y - last.y) < DRAFT_MIN_STEP) return;
    if (colorConnectSegmentBlocked(current, drawing.color, last, point)) {
      if (!blockedNotifiedRef.current) {
        blockedNotifiedRef.current = true;
        flashMessage("Lines can't cross another color's line or dot — route around it.");
      }
      return;
    }
    blockedNotifiedRef.current = false;
    const nextDraft = [...draftPoints, point];
    draftRef.current = nextDraft;
    drawing.moved = true;
    setDraft({ color: drawing.color, points: nextDraft });
  };

  const handlePointerEnd = (event: React.PointerEvent<SVGSVGElement>, cancelled: boolean) => {
    const drawing = drawingRef.current;
    if (!drawing || event.pointerId !== drawing.pointerId) return;
    const hadMoved = drawing.moved || draftRef.current.length > 1;
    clearDrawing();
    if (!cancelled && hadMoved) {
      flashMessage("Finish on the matching color dot to connect the line.");
    }
  };

  const resetBoard = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused) return;
    sounds.click();
    clearDrawing();
    setHint(null);
    setPathMessage(null);
    setUndoStack([]);
    applyState(resetColorConnectGame(current));
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || !undoStack.length) return;
    sounds.click();
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((stack) => stack.slice(0, -1));
    clearDrawing();
    setHint(null);
    setPathMessage(null);
    applyState(previous);
  };

  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = activeGameRef.current;
    const state = stateRef.current;
    if (!current || !state || runFinished || paused || state.won) return;
    const puzzle = generateColorConnectPuzzle(current.difficulty, current.seed);
    const found = findColorConnectHint(puzzle, state);
    if (!found.points.length) return;
    const pair = puzzle.pairs[found.color];
    sounds.click();
    setHint({ color: found.color, points: found.points });
    setPathMessage(found.pathMatchesSolution
      ? `Hint: the ${pair?.name ?? "color"} line already follows a valid route.`
      : `Hint: follow the highlighted line for ${pair?.name ?? "this color"}.`);
    applyState({ ...state, hintsUsed: state.hintsUsed + 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runFinished, paused, sounds]);
  const hintControl = useGameHint(game?.state.hintsUsed ?? 0, applyHint);

  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      if (key === "r") resetBoard();
      else if (key === "u") undoMove();
      else if (key === "escape") {
        clearDrawing();
      }
      else if (key === " " || key === "p") { event.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, runFinished, paused, undoStack.length]);

  const startGame = (level: ColorConnectDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? (dailyDate ? Number(dailyDate.replaceAll("-", "")) : Math.floor(Math.random() * 2_147_483_647) + 1);
    const nextState = createColorConnectGame(level, boardSeed);
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed, state: nextState, elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    stateRef.current = nextState;
    clearDrawing();
    setUndoStack([]);
    finishedRef.current = false;
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false);
    setRunFinished(false); setPaused(false); setStarted(false);
    setElapsed(0); setHint(null); setPathMessage(null); setChallengeResult(null);
    setLocation(dailyDate
      ? `/color-connect?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/color-connect?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/color-connect?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/color-connect-games", {
          method: "POST",
          body: JSON.stringify({ profileId: profileId ?? null, difficulty: level, ...(dailyDate ? { dailyDate } : {}) }),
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
    const requestedDifficulty = query.get("difficulty") as ColorConnectDifficulty | null;
    const dailyDate = query.get("dailyDate");
    const challengeIdRaw = Number(query.get("challengeId"));
    const isShared = Boolean(dailyDate) || (Number.isInteger(challengeIdRaw) && challengeIdRaw > 0);
    const requestedValid = requestedDifficulty && COLOR_CONNECT_LEVELS[requestedDifficulty] ? requestedDifficulty : null;
    const level = requestedValid && (isShared || availableDifficulties.includes(requestedValid))
      ? requestedValid
      : availableDifficulties[0];
    if (!level) return;
    const seedValue = Number(query.get("seed"));
    const existingGameId = Number(query.get("gameId"));
    const challengeId = Number(query.get("challengeId"));
    startGame(level, dailyDate && /^\d{4}-\d{2}-\d{2}$/.test(dailyDate) ? dailyDate : undefined,
      Number.isInteger(seedValue) && seedValue > 0 ? seedValue : undefined,
      Number.isInteger(existingGameId) && existingGameId > 0 ? existingGameId : undefined,
      Number.isInteger(challengeId) && challengeId > 0 ? challengeId : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileLoading, profile?.gameMode, search]);

  React.useEffect(() => {
    if (!runFinished || !game?.challengeId) { setChallengeResult(null); return; }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const detail = await customFetch<ColorConnectChallengeResult>(`/api/color-connect-challenges/${game.challengeId}`);
        if (cancelled) return;
        setChallengeResult(detail);
        if (detail.status !== "completed") timer = setTimeout(refresh, 5000);
      } catch { if (!cancelled) timer = setTimeout(refresh, 5000); }
    };
    void refresh();
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runFinished, game?.challengeId]);

  const shareCardFallback = async (lines: string[]) => {
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Sharing didn't complete. Text copied — paste it into your message.", { duration: 3500 });
    } catch { /* user cancelled or clipboard blocked */ }
  };

  const shareResult = async () => {
    if (!game) return;
    const url = appShareUrlForPath("/color-connect");
    const cfg = COLOR_CONNECT_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const layout = colorConnectOrientationLabel(game.state.orientation);
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🎨 ${cfg.label} Color Connect: linked all ${cfg.pairs} color pairs (${layout}) in ${fmt(elapsed)}!`,
      `↩️ ${game.state.resets} resets · 💡 ${game.state.hintsUsed} hints`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Color Connect complete",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: ACCENT,
        filename: "color-connect-result.png",
      });
      if (result === "downloaded") toast.success("Result link copied — paste it into your message!", { duration: 3000 });
    } catch {
      await shareCardFallback(lines);
    }
  };
  const fmt = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  const finished = Boolean(game && runFinished);

  if (finished && game) {
    const cfg = COLOR_CONNECT_LEVELS[game.difficulty];
    const layoutShort = game.state.orientation === "vertical" ? "Top–Bottom" : "Left–Right";
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">🏆</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Color Connect complete" : "Color Connect complete"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">All colors connected!</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {cfg.pairs} pairs · {layoutShort} layout · {fmt(elapsed)} · {game.state.resets} resets · {game.state.hintsUsed} hints</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=color-connect")}><Trophy className="h-4 w-4"/> Return to Color Connect challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="space-y-4 rounded-xl border border-border bg-background p-3 sm:p-4">
          <div>
            <h2 className="text-center text-sm font-bold">Choose your next Color Connect</h2>
            <p className="mt-1 text-center text-xs text-muted-foreground">Choosing another level starts a new free-style connect puzzle.</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Difficulty</legend>
            <div className="grid grid-cols-2 gap-2">
              {availableDifficulties.map((id) => {
                const level = COLOR_CONNECT_LEVELS[id];
                const active = id === game.difficulty;
                return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-purple-500 bg-purple-50 dark:bg-purple-950/30" : "border-border hover:border-purple-300 hover:bg-purple-50/60 dark:hover:bg-purple-950/20"}`}>
                  <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{level.description}</span>
                </button>;
              })}
            </div>
          </fieldset>
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/color-connect-daily-challenge" hrefFor={(c) => `/color-connect?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/color-connect-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/color-connect")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=color-connect")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Palette, label: "Color pairs", value: `${cfg.pairs}/${cfg.pairs}` },
          { icon: LayoutGrid, label: "Layout", value: layoutShort },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-purple-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-purple-200 bg-card p-4 text-center dark:border-purple-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished in {fmt(elapsed)}. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? COLOR_CONNECT_LEVELS[game.difficulty] : null;
  const connectedCount = game ? colorConnectConnectedCount(game.state) : 0;
  const draggingName = draggingColor !== null && game ? game.state.pairs[draggingColor]?.name : null;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title="Color Connect"
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Draw free-style lines between matching edges"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId="color-connect"
      className="border-purple-200/80 bg-gradient-to-br from-purple-50 via-white to-fuchsia-50 shadow-purple-500/10 dark:border-purple-800/60 dark:from-purple-950/60 dark:via-card dark:to-fuchsia-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/color-connect?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-purple-300/60 bg-card px-3 py-2.5 text-left transition hover:bg-purple-50 dark:border-purple-800/50 dark:hover:bg-purple-950/30 sm:px-4 sm:py-3"><RotateCcw className="h-4 w-4 shrink-0 text-purple-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-purple-700 dark:text-purple-300">Resume Color Connect</span><span className="block text-xs text-muted-foreground">{COLOR_CONNECT_LEVELS[saved.difficulty].label} · {colorConnectConnectedCount(saved.state)}/{saved.state.pairs.length} pairs · {colorConnectOrientationLabel(saved.state.orientation)}</span></span><span className="text-lg text-purple-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="relative isolate overflow-hidden rounded-2xl border-2 border-purple-200/80 bg-gradient-to-br from-white via-purple-50 to-fuchsia-50 p-3 shadow-xl shadow-purple-500/10 dark:border-purple-800/50 dark:from-card dark:via-purple-950/35 dark:to-fuchsia-950/40 sm:p-5">
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-purple-300/25 blur-2xl dark:bg-purple-400/10" />
              <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-purple-200/70 bg-white/65 px-3 py-3 dark:border-purple-800/50 dark:bg-slate-950/20 sm:flex">
                <GameCover game="color-connect" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
                <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to connect the edges?</h2><p className="text-xs leading-relaxed text-muted-foreground">Draw free-style lines between matching colors on opposite edges — without crossing another color&apos;s line.</p></div>
                <div className="hidden items-center gap-1.5 rounded-lg border border-purple-200/70 bg-white/70 p-2 sm:flex dark:border-purple-800/50 dark:bg-slate-950/30">
                  {COLOR_CONNECT_COLORS.slice(0, 4).map((color, index, list) => <React.Fragment key={color.value}><span className="h-3.5 w-3.5 rounded-full ring-1 ring-white/70" style={{ backgroundColor: color.hex }} />{index < list.length - 1 && <span className="h-px w-2 bg-slate-400/70" />}</React.Fragment>)}
                </div>
              </div>
              <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-purple-700 dark:text-purple-300 sm:block">Choose Difficulty</p>
              <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
                {availableDifficulties.map((id) => {
                  const level = COLOR_CONNECT_LEVELS[id];
                  return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-purple-200/80 bg-gradient-to-br from-purple-50 to-fuchsia-50 p-2 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-purple-400 hover:shadow-md active:scale-[0.98] sm:min-h-[92px] sm:p-3 dark:border-purple-800/60 dark:from-purple-950/45 dark:to-fuchsia-950/40">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-purple-500/10 text-purple-600 group-hover:bg-purple-500/20 sm:h-9 sm:w-9"><LevelTierIcon label={level.label} /></span>
                    <span className="text-sm font-bold leading-tight">{level.label}</span>
                    <span className="text-[10px] leading-tight text-muted-foreground">{level.description}</span>
                  </button>;
                })}
              </div>
            </div>
            <div className="min-w-0 space-y-3 sm:space-y-4">
              <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
                <button onClick={() => setLocation("/profile?tab=color-connect")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-purple-300 hover:bg-muted/50 sm:p-3"><LayoutGrid className="h-5 w-5 shrink-0 text-purple-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best times &amp; streaks</span></span></button>
                <button onClick={() => setLocation("/leaderboard/color-connect")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-purple-300 hover:bg-muted/50 sm:p-3"><Trophy className="h-5 w-5 shrink-0 text-purple-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
              </div>
              <button onClick={() => setLocation("/color-connect-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2.5 text-left transition hover:bg-purple-100 sm:px-4 sm:py-3 dark:border-purple-800/40 dark:bg-purple-950/40 dark:hover:bg-purple-950/30">
                <span className="text-lg leading-none">🔥</span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Color Connect</span><span className="block text-xs text-muted-foreground">One shared board each day</span></span>
                <span className="text-purple-500">→</span>
              </button>
              <ChallengeFriendButton gameType="color-connect" gameMode={gameMode} profileId={profileId} />
              <div className="home-info-links flex items-center justify-center gap-4 rounded-xl border border-border bg-card px-3 py-2 sm:gap-6 sm:px-4 sm:py-2.5 lg:gap-3">
                <button onClick={() => setInfoModal("rules")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><BookOpen className="h-3.5 w-3.5" /> Rules</button>
                <span className="text-border">·</span>
                <button onClick={() => setInfoModal("controls")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Keyboard className="h-3.5 w-3.5" /> Controls</button>
                <span className="text-border">·</span>
                <button onClick={() => setInfoModal("backstory")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Scroll className="h-3.5 w-3.5" /> Backstory</button>
              </div>
            </div>
          </div>
          <MobileContentDisclosure id="color-connect-guidance" title="More Color Connect guidance" className="rounded-2xl border border-purple-400/25 bg-card p-5 sm:p-6">
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Color Connect</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Each board places matching colored pairs along opposite edges — top and bottom, or
                  left and right. Start on any colored dot and draw a free-style line to its matching
                  dot without crossing another color&apos;s line or dot. Levels add more color pairs.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Follow the edge layout</h3>
                  <p className="mt-1">Each color has one dot on each of two opposite edges. The pair order is always solvable without crossings — pick a route through the open space.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Draw free-style lines</h3>
                  <p className="mt-1">Press a colored dot and drag any curved or straight route to its twin. Lines bend freely — they do not follow cells and do not need to fill the board.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Never cross another color</h3>
                  <p className="mt-1">Lines cannot touch or cross another color&apos;s line, or pass through another color&apos;s dot. If a route is blocked, pull back and curve around it.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Redraw, reset, and hints</h3>
                  <p className="mt-1">Start a new line from either dot of a color to replace its old one. Reset (R) clears every line and counts as a reset; hints highlight one valid connecting line.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily challenges and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels give both players the identical board, orientation, and color pairs — speed and accuracy decide the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>
        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          <GameActionBar placement="primary" className="mb-2 border-purple-200/80 bg-gradient-to-br from-purple-50 via-white to-fuchsia-100 text-xs dark:border-purple-800/60 dark:from-purple-950/60 dark:via-card dark:to-fuchsia-950/60">
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={!undoStack.length || game.state.won || paused} onClick={undoMove} aria-label="Undo last line"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={connectedCount === 0 || game.state.won || paused} onClick={resetBoard} aria-label="Reset lines"><RotateCcw className="h-4 w-4" /><span className="hidden sm:inline">Reset</span></Button>
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-purple-100 px-2.5 font-bold text-purple-700 dark:bg-purple-950/50 dark:text-purple-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.state.hintsUsed} canRequest={hintControl.canRequest} isShowingRewardedTip={hintControl.isShowingRewardedTip} canShowRewardedTip={hintControl.canShowRewardedTip} onClick={hintControl.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
          </GameActionBar>

          <div className="relative mx-auto w-full max-w-[520px] lg:max-w-[min(640px,calc(100dvh_-_15rem))]">
            <div className="rounded-2xl bg-gradient-to-br from-purple-950 via-slate-900 to-slate-950 p-3 shadow-lg shadow-slate-900/30 sm:p-4">
              {(() => {
                const state = game.state;
                const orientationLabel = colorConnectOrientationLabel(state.orientation);
                return (
                  <div className="relative mx-auto aspect-square w-full select-none">
                    <svg
                      ref={boardRef}
                      viewBox="0 0 100 100"
                      className="absolute inset-0 h-full w-full touch-none overflow-visible rounded-xl"
                      style={{ touchAction: "none" }}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={(event) => handlePointerEnd(event, false)}
                      onPointerCancel={(event) => handlePointerEnd(event, true)}
                      role="application"
                      aria-label={`Color Connect board — ${orientationLabel} layout`}
                    >
                      <defs>
                        <pattern id="color-connect-dot-grid" width="8" height="8" patternUnits="userSpaceOnUse">
                          <circle cx="4" cy="4" r="0.32" fill="rgba(255,255,255,0.13)" />
                        </pattern>
                      </defs>
                      <rect x="0" y="0" width="100" height="100" rx="3" fill="rgba(255,255,255,0.02)" />
                      <rect x="0" y="0" width="100" height="100" rx="3" fill="url(#color-connect-dot-grid)" />
                      {state.paths.map((path, color) => {
                        if (path.length < 2) return null;
                        if (draft?.color === color) return null;
                        const pair = state.pairs[color];
                        const d = strokeToSvgPath(path);
                        return <g key={`path-${color}`}>
                          <path d={d} fill="none" stroke={pair.hex} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" opacity={0.24} />
                          <path d={d} fill="none" stroke={pair.hex} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" opacity={0.98} />
                          <path d={d} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={0.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
                        </g>;
                      })}
                      {hint && (() => {
                        const d = strokeToSvgPath(hint.points);
                        return <g className="animate-pulse" aria-hidden="true">
                          <path d={d} fill="none" stroke="#fde047" strokeWidth={3.2} strokeLinecap="round" strokeDasharray="3 2.2" opacity={0.7} />
                          <path d={d} fill="none" stroke="#ffffff" strokeWidth={1.05} strokeLinecap="round" strokeDasharray="2.2 3" opacity={0.95} />
                        </g>;
                      })()}
                      {draft && draft.points.length > 1 && (() => {
                        const pair = state.pairs[draft.color];
                        const d = strokeToSvgPath(draft.points);
                        const tail = draft.points[draft.points.length - 1];
                        return <g>
                          <path d={d} fill="none" stroke={pair.hex} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" opacity={0.28} />
                          <path d={d} fill="none" stroke={pair.hex} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" opacity={0.98} />
                          <circle cx={tail.x * 100} cy={tail.y * 100} r={1.2} fill={pair.hex} stroke="rgba(255,255,255,0.9)" strokeWidth={0.35} />
                        </g>;
                      })()}
                      {state.pairs.map((pair) => {
                        const path = state.paths[pair.color] ?? [];
                        const complete = isColorConnectPathComplete(pair, path);
                        const isActive = draft?.color === pair.color;
                        return [pair.start, pair.end].map((point, endpointIndex) => {
                          const cx = point.x * 100;
                          const cy = point.y * 100;
                          return <g key={`${pair.color}-${endpointIndex}`}>
                            {isActive && <circle cx={cx} cy={cy} r={4.4} fill="none" stroke={pair.hex} strokeWidth={0.6} opacity={0.55} className="animate-pulse" />}
                            {complete && <circle cx={cx} cy={cy} r={3.9} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={0.5} />}
                            <circle cx={cx} cy={cy} r={3.0} fill={pair.hex} stroke="rgba(255,255,255,0.92)" strokeWidth={0.55} style={{ filter: `drop-shadow(0 0 1.4px ${pair.hex})` }} />
                            <circle cx={cx} cy={cy} r={1.05} fill="rgba(255,255,255,0.35)" />
                          </g>;
                        });
                      })}
                    </svg>
                  </div>
                );
              })()}
            </div>
          </div>
          <GameStatsBar
            accent="purple"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "pairs", icon: Palette, value: `${connectedCount}/${cfg?.pairs ?? 0}`, suffix: "pairs" },
            ]}
          >
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={resetBoard} aria-label="Reset board" title="Reset all lines"><RotateCcw className="h-4 w-4" /></Button>
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as ColorConnectDifficulty)} className="h-8 shrink-0 rounded-lg border border-purple-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-purple-400 dark:border-purple-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{COLOR_CONNECT_LEVELS[id].label}</option>)}
              </select>
            ) : null}
          </GameStatsBar>
          {pathMessage && <p className="mt-2 text-center text-xs font-semibold text-amber-600 dark:text-amber-400" role="status">{pathMessage}</p>}
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {draggingName
              ? `Drawing ${draggingName}… drag to the matching dot · ${connectedCount}/${cfg?.pairs ?? 0} pairs linked`
              : game.state.won
                ? "All pairs linked — release to finish"
                : `${colorConnectOrientationLabel(game.state.orientation)} layout · Start on a colored dot and draw free-style to its twin · ${connectedCount}/${cfg?.pairs ?? 0} pairs linked`}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-purple-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Connect each pair of matching colored dots with a free-style line. The dots sit on opposite edges — all along the top and bottom, or all along the left and right — and lines cannot cross another color&apos;s line or dot.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy, Medium, Hard, or Expert. Higher levels add more color pairs.",
              "Each board uses one of two layouts: top-to-bottom or left-to-right. Every color has one dot on each opposite edge.",
              "Press a colored dot and drag a freehand line — straight or curved — to the matching dot of the same color.",
              "Lines cannot cross, overlap, or touch another color's line, and cannot pass through another color's dot.",
              "Finish all pairs to win. Starting again from either dot of a completed color redraws that line.",
              "Undo removes the last line you drew — unlimited uses. Reset (R) clears all lines and counts as a reset. Hints highlight a valid connecting line for one color.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-purple-500/10 text-xs font-bold text-purple-700 dark:text-purple-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Points and XP scale with level, speed, resets, and hints used. Finishing awards XP and 💎 gems.</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-purple-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Press a colored dot", "Starts a free-style line from that endpoint"],
                ["Drag inside the board", "Draws a smooth line following your pointer"],
                ["Reach the matching dot", "Completes and locks that color's line"],
                ["Drag into another line or dot", "Blocked — route around the obstacle"],
                ["Release before the matching dot", "Discards the unfinished line"],
                ["Press a connected color again", "Redraws its line from the dot you chose"],
                ["Undo button", "Removes the last line you drew (unlimited)"],
                ["Reset button", "Clears every line (counts as a reset)"],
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
                ["R", "Reset all lines"],
                ["U", "Undo the last line"],
                ["Esc", "Stop drawing"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-purple-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Color Connect is a free-style line puzzle: matching colored dots line the
            two opposite edges of the board — either top and bottom or left and right —
            and you draw freehand routes between each pair. Lines may curve and bend
            anywhere on the board, but they can never cross another color&apos;s line
            or dot.
          </p>
          <p>
            Colors are shuffled independently along the two edges, so matching dots
            rarely line up straight across and lines often have to curve around one
            another. Every board is generated with a verified non-crossing solution.
            As levels add more color pairs, there is less open space and each line
            needs a clearer route.
          </p>
          <p>
            Four levels grow from 4 color pairs on Easy to 7 on Expert, with a fresh
            top/bottom or left/right layout each game, plus a daily challenge with a
            shared seed, head-to-head duels, hints, and persistent stats.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
