import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, Check, Clock3, Flag, Hash, Home, Keyboard, LayoutGrid, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, Zap } from "lucide-react";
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
  createNumberPathGame, parseNumberPathGame, serializeNumberPathGame,
  extendNumberPath, extendNumberPathToward, truncateNumberPath,
  undoNumberPath, resetNumberPathGame, numberPathSolutionPrefix,
  nextNumberPathCheckpoint, numberPathCheckpointProgress,
  NUMBER_PATH_LEVELS, NUMBER_PATH_DIFFICULTIES,
  type NumberPathDifficulty, type NumberPathGameState,
} from "@/lib/number-path";
import { recordNumberPathCompletion } from "@/lib/number-path-stats";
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

const SAVE_KEY = "brain-games-number-path-session";
const ACCENT = "#4f46e5";

type NumberPathReward = { points: number; xpEarned: number; gemsEarned: number; isPersonalBest?: boolean; offline?: boolean };
type NumberPathChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: NumberPathDifficulty;
  seed: number;
  state: NumberPathGameState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
};

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Omit<SavedGame, "state"> & { state?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !NUMBER_PATH_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseNumberPathGame(raw.difficulty, typeof raw.state === "string" ? raw.state : null);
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

export default function NumberPathPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = NUMBER_PATH_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? NUMBER_PATH_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? NUMBER_PATH_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<NumberPathReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<NumberPathChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [hintCells, setHintCells] = React.useState<number[]>([]);
  const [pathMessage, setPathMessage] = React.useState<string | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const hintTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<NumberPathGameState | null>(null);
  const pointerActiveRef = React.useRef(false);
  const boardRef = React.useRef<HTMLDivElement | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  const pointerApiRef = React.useRef<{ advance: (x: number, y: number) => void; end: () => void } | null>(null);

  usePageMeta({
    title: "Number Path Game | Play Brain Games",
    description: "Connect numbers 1 to n in order with one continuous path that covers every cell — four difficulty levels, daily challenges, and duels.",
    path: "/number-path",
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

  React.useEffect(() => {
    if (game && !runFinished) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeNumberPathGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
  }, []);

  const applyState = (next: NumberPathGameState) => {
    stateRef.current = next;
    setGame((current) => current ? { ...current, state: next } : current);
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
          const created = await customFetch<{ id: number }>("/api/number-path-games", {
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
      let result: NumberPathReward;
      try {
        result = await customFetch<NumberPathReward>(`/api/number-path-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            tries: completed.state.tries,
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
        queryClient.invalidateQueries({ queryKey: [`/api/number-path-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["number-path-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Number Path] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const finishRound = React.useCallback((finalState: NumberPathGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setDragging(false);
    pointerActiveRef.current = false;
    if (won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.note();
      recordNumberPathCompletion(profileId, current.difficulty, elapsedRef.current);
    }
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated, elapsedRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const scheduleWin = React.useCallback((state: NumberPathGameState) => {
    if (!state.won || finishedRef.current || winTimerRef.current !== null) return;
    winTimerRef.current = window.setTimeout(() => {
      winTimerRef.current = null;
      const latest = stateRef.current;
      if (latest?.won) finishRound(latest);
    }, 420);
  }, [finishRound]);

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

  const advanceTo = (clientX: number, clientY: number) => {
    if (!pointerActiveRef.current) return;
    const current = stateRef.current;
    if (!current || runFinished || paused || current.won) return;
    const cell = cellFromPoint(clientX, clientY);
    if (cell === null) return;
    const last = current.path[current.path.length - 1];
    if (cell === last) return;
    if (current.path.includes(cell)) {
      const trimmed = truncateNumberPath(current, cell);
      if (trimmed) applyState(trimmed);
      return;
    }
    const next = extendNumberPathToward(current, cell);
    if (next) {
      applyState(next);
      if (next.won) scheduleWin(next);
    }
  };

  const endPointer = () => {
    if (!pointerActiveRef.current) return;
    pointerActiveRef.current = false;
    setDragging(false);
    const latest = stateRef.current;
    if (latest?.won) scheduleWin(latest);
  };

  const beginPointer = (clientX: number, clientY: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    const cell = cellFromPoint(clientX, clientY);
    if (cell === null) return;
    let next: NumberPathGameState | null = null;
    if (current.path.includes(cell)) {
      next = truncateNumberPath(current, cell) ?? current;
    } else {
      next = extendNumberPath(current, cell);
    }
    if (!next) {
      setPathMessage("Start from 1, then draw cell-to-cell through the grid. Click any path cell to redraw from there.");
      window.setTimeout(() => setPathMessage(null), 2600);
      return;
    }
    setStarted(true);
    setPathMessage(null);
    setHintCells([]);
    sounds.click();
    applyState(next);
    pointerActiveRef.current = true;
    setDragging(true);
    if (next.won) scheduleWin(next);
  };

  pointerApiRef.current = { advance: advanceTo, end: endPointer };

  React.useEffect(() => {
    const onPointerMove = (event: PointerEvent) => pointerApiRef.current?.advance(event.clientX, event.clientY);
    const onPointerUp = (event: PointerEvent) => {
      const api = pointerApiRef.current;
      if (!api || !pointerActiveRef.current) return;
      api.advance(event.clientX, event.clientY);
      api.end();
    };
    const onPointerCancel = () => pointerApiRef.current?.end();
    const onTouchMove = (event: TouchEvent) => {
      if (!pointerActiveRef.current) return;
      event.preventDefault();
      const touch = event.touches[0];
      if (touch) pointerApiRef.current?.advance(touch.clientX, touch.clientY);
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (!pointerActiveRef.current) return;
      const api = pointerApiRef.current;
      const touch = event.changedTouches[0];
      if (touch && api) api.advance(touch.clientX, touch.clientY);
      pointerApiRef.current?.end();
    };
    const onTouchCancel = () => pointerApiRef.current?.end();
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
    if (!current || !game || runFinished || paused || current.won) return;
    const next = undoNumberPath(current);
    if (!next) return;
    sounds.click();
    setPathMessage(null);
    applyState(next);
  };

  const resetBoard = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused) return;
    sounds.click();
    pointerActiveRef.current = false;
    setDragging(false);
    setHintCells([]);
    setPathMessage(null);
    applyState(resetNumberPathGame(current));
  };

  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = activeGameRef.current;
    const state = stateRef.current;
    if (!current || !state || runFinished || paused || state.won) return;
    const { solution, matched } = numberPathSolutionPrefix(current.difficulty, current.seed, state.path);
    const from = matched === state.path.length ? matched : Math.max(0, matched - 1);
    const cells = solution.slice(from, from + 2);
    if (!cells.length) return;
    sounds.click();
    setHintCells(cells);
    setPathMessage(matched === state.path.length
      ? "Hint: the next cell of one valid path is highlighted."
      : "Hint: your path turns away from the solution — backtrack to the highlighted area.");
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => { setHintCells([]); setPathMessage(null); }, 3500);
    applyState({ ...state, hintsUsed: state.hintsUsed + 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runFinished, paused, sounds]);
  const hint = useGameHint(game?.state.hintsUsed ?? 0, applyHint);

  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      if (key === "z" || key === "u") undoMove();
      else if (key === "r") resetBoard();
      else if (key === "escape") { pointerActiveRef.current = false; setDragging(false); }
      else if (key === " " || key === "p") { event.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, runFinished, paused]);

  const startGame = (level: NumberPathDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? (dailyDate ? Number(dailyDate.replaceAll("-", "")) : Math.floor(Math.random() * 2_147_483_647) + 1);
    const nextState = createNumberPathGame(level, boardSeed);
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed, state: nextState, elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    stateRef.current = nextState;
    pointerActiveRef.current = false;
    finishedRef.current = false;
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false);
    setRunFinished(false); setPaused(false); setStarted(false); setDragging(false);
    setElapsed(0); setHintCells([]); setPathMessage(null); setChallengeResult(null);
    setLocation(dailyDate
      ? `/number-path?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/number-path?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/number-path?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/number-path-games", {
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
    const requestedDifficulty = query.get("difficulty") as NumberPathDifficulty | null;
    const dailyDate = query.get("dailyDate");
    const challengeIdRaw = Number(query.get("challengeId"));
    const isShared = Boolean(dailyDate) || (Number.isInteger(challengeIdRaw) && challengeIdRaw > 0);
    const requestedValid = requestedDifficulty && NUMBER_PATH_LEVELS[requestedDifficulty] ? requestedDifficulty : null;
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
        const detail = await customFetch<NumberPathChallengeResult>(`/api/number-path-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/number-path");
    const cfg = NUMBER_PATH_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🔢 ${cfg.label} Number Path: connected 1→${cfg.checkpoints} and covered all ${game.state.size * game.state.size} cells in ${fmt(elapsed)}!`,
      `↩️ ${game.state.tries} resets · 💡 ${game.state.hintsUsed} hints`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Number Path complete",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: ACCENT,
        filename: "number-path-result.png",
      });
      if (result === "downloaded") toast.success("Result link copied — paste it into your message!", { duration: 3000 });
    } catch {
      await shareCardFallback(lines);
    }
  };
  const fmt = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  const finished = Boolean(game && runFinished);

  if (finished && game) {
    const cfg = NUMBER_PATH_LEVELS[game.difficulty];
    const total = game.state.size * game.state.size;
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">🏆</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Number Path complete" : "Number Path complete"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">Every cell connected!</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · 1→{cfg.checkpoints} · {total} cells · {fmt(elapsed)} · {game.state.tries} resets · {game.state.hintsUsed} hints</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=number-path")}><Trophy className="h-4 w-4"/> Return to Number Path challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="space-y-4 rounded-xl border border-border bg-background p-3 sm:p-4">
          <div>
            <h2 className="text-center text-sm font-bold">Choose your next Number Path</h2>
            <p className="mt-1 text-center text-xs text-muted-foreground">Choosing another level starts a new numbered path puzzle.</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Difficulty</legend>
            <div className="grid grid-cols-2 gap-2">
              {availableDifficulties.map((id) => {
                const level = NUMBER_PATH_LEVELS[id];
                const active = id === game.difficulty;
                return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30" : "border-border hover:border-indigo-300 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/20"}`}>
                  <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{level.description}</span>
                </button>;
              })}
            </div>
          </fieldset>
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/number-path-daily-challenge" hrefFor={(c) => `/number-path?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/number-path-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/number-path")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=number-path")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Hash, label: "Numbers", value: `${cfg.checkpoints}/${cfg.checkpoints}` },
          { icon: LayoutGrid, label: "Cells covered", value: `${total}/${total}` },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-indigo-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-indigo-200 bg-card p-4 text-center dark:border-indigo-800" aria-live="polite">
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

  const cfg = game ? NUMBER_PATH_LEVELS[game.difficulty] : null;
  const progressCount = game ? numberPathCheckpointProgress(game.state) : 0;
  const nextCheckpoint = game ? nextNumberPathCheckpoint(game.state) : null;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title="Number Path"
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Connect 1 to the last number"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId="number-path"
      className="border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-white to-violet-50 shadow-indigo-500/10 dark:border-indigo-800/60 dark:from-indigo-950/60 dark:via-card dark:to-violet-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/number-path?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-indigo-300/60 bg-card px-3 py-2.5 text-left transition hover:bg-indigo-50 dark:border-indigo-800/50 dark:hover:bg-indigo-950/30 sm:px-4 sm:py-3"><RotateCcw className="h-4 w-4 shrink-0 text-indigo-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-indigo-700 dark:text-indigo-300">Resume Number Path</span><span className="block text-xs text-muted-foreground">{NUMBER_PATH_LEVELS[saved.difficulty].label} · {saved.state.path.length}/{saved.state.size * saved.state.size} cells</span></span><span className="text-lg text-indigo-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="relative isolate overflow-hidden rounded-2xl border-2 border-indigo-200/80 bg-gradient-to-br from-white via-indigo-50 to-violet-50 p-3 shadow-xl shadow-indigo-500/10 dark:border-indigo-800/50 dark:from-card dark:via-indigo-950/35 dark:to-violet-950/40 sm:p-5">
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-indigo-300/25 blur-2xl dark:bg-indigo-400/10" />
              <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-indigo-200/70 bg-white/65 px-3 py-3 dark:border-indigo-800/50 dark:bg-slate-950/20 sm:flex">
                <GameCover game="number-path" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
                <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to connect?</h2><p className="text-xs leading-relaxed text-muted-foreground">Start on 1, step through every number in order, and cover every cell with one continuous path.</p></div>
                <div className="hidden items-center gap-1 rounded-lg border border-indigo-200/70 bg-white/70 p-1.5 sm:flex dark:border-indigo-800/50 dark:bg-slate-950/30">
                  {[1, 2, 3].map((n, i) => <React.Fragment key={n}><span className="grid h-5 w-5 place-items-center rounded-full bg-indigo-600 text-[10px] font-black text-white">{n}</span>{i < 2 && <span className="h-px w-2 bg-indigo-400" />}</React.Fragment>)}
                </div>
              </div>
              <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-indigo-700 dark:text-indigo-300 sm:block">Choose Difficulty</p>
              <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
                {availableDifficulties.map((id) => {
                  const level = NUMBER_PATH_LEVELS[id];
                  return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-indigo-200/80 bg-gradient-to-br from-indigo-50 to-violet-50 p-2 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md active:scale-[0.98] sm:min-h-[92px] sm:p-3 dark:border-indigo-800/60 dark:from-indigo-950/45 dark:to-violet-950/40">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-indigo-500/10 text-indigo-600 group-hover:bg-indigo-500/20 sm:h-9 sm:w-9"><LevelTierIcon label={level.label} /></span>
                    <span className="text-sm font-bold leading-tight">{level.label}</span>
                    <span className="text-[10px] leading-tight text-muted-foreground">{level.description}</span>
                  </button>;
                })}
              </div>
            </div>
            <div className="min-w-0 space-y-3 sm:space-y-4">
              <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
                <button onClick={() => setLocation("/profile?tab=number-path")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-indigo-300 hover:bg-muted/50 sm:p-3"><LayoutGrid className="h-5 w-5 shrink-0 text-indigo-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best times &amp; streaks</span></span></button>
                <button onClick={() => setLocation("/leaderboard/number-path")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-indigo-300 hover:bg-muted/50 sm:p-3"><Trophy className="h-5 w-5 shrink-0 text-indigo-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
              </div>
              <button onClick={() => setLocation("/number-path-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-left transition hover:bg-indigo-100 sm:px-4 sm:py-3 dark:border-indigo-800/40 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/30">
                <span className="text-lg leading-none">🔥</span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Number Path</span><span className="block text-xs text-muted-foreground">One shared board each day</span></span>
                <span className="text-indigo-500">→</span>
              </button>
              <ChallengeFriendButton gameType="number-path" gameMode={gameMode} profileId={profileId} />
              <div className="home-info-links flex items-center justify-center gap-4 rounded-xl border border-border bg-card px-3 py-2 sm:gap-6 sm:px-4 sm:py-2.5 lg:gap-3">
                <button onClick={() => setInfoModal("rules")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><BookOpen className="h-3.5 w-3.5" /> Rules</button>
                <span className="text-border">·</span>
                <button onClick={() => setInfoModal("controls")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Keyboard className="h-3.5 w-3.5" /> Controls</button>
                <span className="text-border">·</span>
                <button onClick={() => setInfoModal("backstory")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Scroll className="h-3.5 w-3.5" /> Backstory</button>
              </div>
            </div>
          </div>
          <MobileContentDisclosure id="number-path-guidance" title="More Number Path guidance" className="rounded-2xl border border-indigo-400/25 bg-card p-5 sm:p-6">
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Number Path</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Draw one continuous path that starts on 1, passes through 2, 3 and every
                  number in order, and finishes on the last number after covering
                  every cell of the grid exactly once.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Numbers are checkpoints</h3>
                  <p className="mt-1">You cannot pass a checkpoint out of order or reach the final number early. Use the numbers to anchor long stretches of the path.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Cover every cell</h3>
                  <p className="mt-1">The path must visit every cell once. If a pocket of empty cells gets sealed off, backtrack to the last turn and reroute.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Click any path cell to redraw</h3>
                  <p className="mt-1">Press or click on any cell already in the path to cut the path back to that point, then drag a new direction. Undo (Z) removes one cell.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels deal both players the identical grid and numbers — pure path skill decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>
        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          <GameActionBar placement="primary" className="mb-2 border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-white to-violet-100 text-xs dark:border-indigo-800/60 dark:from-indigo-950/60 dark:via-card dark:to-violet-950/60">
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={game.state.path.length <= 1 || game.state.won || paused} onClick={undoMove} aria-label="Undo cell"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-indigo-100 px-2.5 font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.state.hintsUsed} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
          </GameActionBar>

          <div className="relative mx-auto w-full max-w-[560px] lg:max-w-[min(700px,calc(100dvh_-_15rem))]">
            <div className="rounded-2xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 p-3 shadow-lg shadow-slate-900/30 sm:p-4">
              {(() => {
                const state = game.state;
                const size = state.size;
                const boardCap: Record<number, string> = {
                  5: "max-w-[320px] lg:max-w-[400px]",
                  6: "max-w-[384px] lg:max-w-[470px]",
                  7: "max-w-[448px] lg:max-w-[545px]",
                  8: "max-w-[512px] lg:max-w-[620px]",
                };
                const checkpointCells = new Map(state.checkpoints.map((cp) => [cp.cell, cp]));
                const nextCheckpoint = nextNumberPathCheckpoint(state);
                const pathD = state.path.map((cell, i) => `${i === 0 ? "M" : "L"}${(cell % size) + 0.5} ${Math.floor(cell / size) + 0.5}`).join(" ");
                const tail = state.path[state.path.length - 1];
                return (
                  <div
                    ref={boardRef}
                    className={`relative mx-auto aspect-square w-full touch-none select-none ${boardCap[size] ?? "max-w-[512px]"}`}
                    style={{ touchAction: "none" }}
                    onPointerDown={(event) => {
                      if (event.pointerType === "mouse" && event.button !== 0) return;
                      beginPointer(event.clientX, event.clientY);
                    }}
                    role="application"
                    aria-label="Number Path board"
                  >
                    <div className="absolute inset-0 grid overflow-hidden rounded-xl" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
                      {Array.from({ length: size * size }, (_, i) => {
                        const x = i % size;
                        const y = Math.floor(i / size);
                        return <div key={i} data-cell={i} className={`border border-white/[0.06] ${(x + y) % 2 === 0 ? "bg-white/[0.025]" : "bg-white/[0.01]"}`} />;
                      })}
                    </div>
                    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
                      {state.path.length > 1 && <>
                        <path d={pathD} fill="none" stroke="#818cf8" strokeWidth={0.78} strokeLinecap="round" strokeLinejoin="round" opacity={0.35} />
                        <path d={pathD} fill="none" stroke="#6366f1" strokeWidth={0.56} strokeLinecap="round" strokeLinejoin="round" />
                      </>}
                      {state.path.length > 1 && <circle cx={(tail % size) + 0.5} cy={Math.floor(tail / size) + 0.5} r={0.19} fill="#e0e7ff" stroke="#6366f1" strokeWidth={0.08} />}
                    </svg>
                    {state.checkpoints.map((cp) => {
                      const x = (cp.cell % size) + 0.5;
                      const y = Math.floor(cp.cell / size) + 0.5;
                      const visited = state.path.includes(cp.cell);
                      const isNext = nextCheckpoint?.value === cp.value;
                      return (
                        <div
                          key={cp.value}
                          className={`pointer-events-none absolute flex items-center justify-center rounded-full border-2 font-black tabular-nums shadow-md transition-colors ${visited ? "border-white/80 bg-indigo-500 text-white" : isNext ? "border-amber-300 bg-white text-indigo-950 ring-2 ring-amber-300/60" : "border-indigo-200/80 bg-indigo-50 text-indigo-900"} ${cp.value === state.checkpoints.length ? "ring-2 ring-rose-300/70" : ""}`}
                          style={{
                            left: `${(x / size) * 100}%`,
                            top: `${(y / size) * 100}%`,
                            width: `${(100 / size) * 0.72}%`,
                            height: `${(100 / size) * 0.72}%`,
                            transform: "translate(-50%, -50%)",
                            fontSize: `clamp(13px, ${Math.max(14, 92 / size)}px, 21px)`,
                          }}
                          aria-hidden="true"
                        >
                          {cp.value}
                        </div>
                      );
                    })}
                    {hintCells.map((cell) => {
                      const x = (cell % size) + 0.5;
                      const y = Math.floor(cell / size) + 0.5;
                      return <div key={`hint-${cell}`} className="pointer-events-none absolute rounded-full bg-amber-300/70 ring-2 ring-amber-400 animate-ping" style={{ left: `${(x / size) * 100}%`, top: `${(y / size) * 100}%`, width: `${(100 / size) * 0.5}%`, height: `${(100 / size) * 0.5}%`, transform: "translate(-50%, -50%)" }} aria-hidden="true" />;
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
          <GameStatsBar
            accent="indigo"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "numbers", icon: Hash, value: `${progressCount}/${cfg?.checkpoints ?? 0}`, suffix: "numbers" },
              { key: "cells", icon: Check, value: `${game.state.path.length}/${game.state.size * game.state.size}`, suffix: "cells" },
            ]}
          >
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={resetBoard} aria-label="Reset path" title="Reset path"><RotateCcw className="h-4 w-4" /></Button>
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as NumberPathDifficulty)} className="h-8 shrink-0 rounded-lg border border-indigo-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-indigo-400 dark:border-indigo-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{NUMBER_PATH_LEVELS[id].label}</option>)}
              </select>
            ) : null}
          </GameStatsBar>
          {pathMessage && <p className="mt-2 text-center text-xs font-semibold text-amber-600 dark:text-amber-400" role="status">{pathMessage}</p>}
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {dragging
              ? `Drawing… ${game.state.path.length}/${game.state.size * game.state.size} cells covered${nextCheckpoint ? ` · next number ${nextCheckpoint.value}` : ""}`
              : nextCheckpoint
                ? `Connect 1 → ${cfg?.checkpoints} · ${game.state.path.length}/${game.state.size * game.state.size} cells · next number ${nextCheckpoint.value} · click a path cell to redraw`
                : "Path complete — release to finish"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-indigo-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Draw one continuous path from 1 to the last number that covers the entire grid.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy, Medium, Hard, or Expert. Bigger levels have a larger grid and more numbers.",
              "Start on 1. Each new cell must share an edge with the previous cell.",
              "Visit the numbered cells in order: 1, then 2, then 3, and so on. You cannot skip a number or reach the final number early.",
              "Cover every cell of the grid exactly once. The path cannot cross itself or revisit a cell.",
              "Click or press any cell on the path to cut it back to that cell and redraw, or use Undo (Z) and Reset (R).",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-indigo-500/10 text-xs font-bold text-indigo-700 dark:text-indigo-300">{index + 1}</span>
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
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-indigo-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Drag from the path's end", "Extends the path to the next cell along your finger or pointer"],
                ["Drag from 1 to start", "Starts the path at 1"],
                ["Drag back over the path", "Erases cells back to the cell under your pointer"],
                ["Click or press a path cell", "Cuts the path back to that cell so you can take a new direction"],
                ["Undo button", "Removes the last cell of the path"],
                ["Reset button", "Returns the path to 1 (counts as a reset)"],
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
                ["Z or U", "Undo the last cell"],
                ["R", "Reset the path to 1"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-indigo-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Number Path is a numbered twist on the classic full-coverage line
            puzzles. Instead of coloured dots, the grid gives you checkpoints
            1, 2, 3 and so on — all you have to do is connect them in order
            with a single path that leaves no cell behind.
          </p>
          <p>
            The numbered checkpoints are placed along a hidden Hamiltonian
            path, so every board is solvable. The challenge is keeping the
            route flexible enough to sweep up every corner and pocket before
            reaching the final number.
          </p>
          <p>
            Four levels grow from a friendly 5×5 board with numbers 1–5 up to
            an 8×8 Expert grid with ten numbers, plus a daily challenge with a
            shared seed, head-to-head duels, hints, undo, and persistent stats.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
