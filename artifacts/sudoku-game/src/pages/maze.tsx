import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Pause, Play, RotateCcw, Scroll, Share2, Trophy, Undo2, X } from "lucide-react";
import { customFetch, useGetProfile } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useSound } from "@/hooks/use-sound";
import { usePageMeta } from "@/components/page-meta";
import { GamePageHeader } from "@/components/game-page-header";
import { GameActionBar, GameStatsBar } from "@/components/game-stats-bar";
import { GameSoundToggle } from "@/components/game-sound-toggle";
import { GameResultEarned } from "@/components/game-result-earned";
import { HintButton } from "@/components/hint-button";
import { Confetti } from "@/components/confetti";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { GameCover } from "@/components/game-cover";
import { DailyChallengePlayNav } from "@/components/daily-challenge-play-nav";
import { ChallengeFriendButton } from "@/components/challenge-friend-button";
import { LevelTierIcon } from "@/components/level-tier-icon";
import { useInterstitialAfterGame } from "@/lib/interstitial-ads";
import { useGameHint } from "@/lib/game-hints";
import { appShareUrlForPath } from "@/lib/app-links";
import { shareOrDownloadShareCard } from "@/lib/share-card";
import { ACHIEVEMENT_COMPLETION_EVENT } from "@/lib/achievement-events";
import { toast } from "sonner";
import { createMazeGame, mazeCanMove, mazeDailySeed, mazeScore, mazeSolutionPath, stepMazeWithUndo, undoMazeMove, MAZE_DIFFICULTIES, MAZE_LEVELS, type MazeDirection, type MazeDifficulty, type MazeGameState } from "@/lib/maze";
import { recordMazeCompletion } from "@/lib/maze-stats";
import type { MazeChallengeDetail } from "@/lib/challenge-shared";
import { useImageTheme } from "@/hooks/use-image-theme";
import { useUnlockedImageThemes } from "@/hooks/use-unlocked-items";
import { getTheme } from "@/lib/themes";
import { ThemeIcon } from "@/components/theme-icons";
import { AchievementUnlockInline } from "@/components/achievement-inline-unlock";

const SAVE_KEY = "brain-games-maze-session";
const PLAYER_ICON_KEY = "brain-games-maze-player-icon";
const WALLS = { north: 1, east: 2, south: 4, west: 8 } as const;
const KEY_DIRECTIONS: Record<string, MazeDirection> = {
  ArrowUp: "north", w: "north",
  ArrowRight: "east", d: "east",
  ArrowDown: "south", s: "south",
  ArrowLeft: "west", a: "west",
};

type MazeSession = {
  difficulty: MazeDifficulty;
  seed: number;
  state: MazeGameState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
  hintsUsed: number;
};
type MazeReward = { points: number; xpEarned: number; gemsEarned: number; score: number; moves: number; won: boolean; isPersonalBest?: boolean; offline?: boolean };


function isDifficulty(value: unknown): value is MazeDifficulty {
  return typeof value === "string" && MAZE_DIFFICULTIES.includes(value as MazeDifficulty);
}

function cellsAlongTrace(from: number, to: number, size: number): number[] {
  let col = from % size;
  let row = Math.floor(from / size);
  const targetCol = to % size;
  const targetRow = Math.floor(to / size);
  const deltaCol = Math.abs(targetCol - col);
  const deltaRow = Math.abs(targetRow - row);
  const stepCol = col < targetCol ? 1 : -1;
  const stepRow = row < targetRow ? 1 : -1;
  let error = deltaCol - deltaRow;
  const path: number[] = [];

  while (col !== targetCol || row !== targetRow) {
    const twiceError = 2 * error;
    if (twiceError > -deltaRow && col !== targetCol) {
      error -= deltaRow;
      col += stepCol;
      path.push(row * size + col);
    }
    if (twiceError < deltaCol && row !== targetRow) {
      error += deltaCol;
      row += stepRow;
      path.push(row * size + col);
    }
  }
  return path;
}

function loadSaved(): MazeSession | null {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null");
    if (!raw || typeof raw !== "object") return null;
    const saved = raw as Partial<MazeSession>;
    if (!isDifficulty(saved.difficulty) || !Number.isInteger(saved.seed) || !saved.seed || !saved.state || !Array.isArray(saved.state.path)) return null;
    let state = createMazeGame(saved.difficulty, saved.seed);
    for (const cell of saved.state.path.slice(1)) {
      const delta = cell - state.player;
      const direction: MazeDirection | null = delta === -state.puzzle.size ? "north"
        : delta === 1 ? "east"
          : delta === state.puzzle.size ? "south"
            : delta === -1 ? "west" : null;
      if (!direction || !mazeCanMove(state.puzzle, state.player, direction)) return null;
      const replayStep = stepMazeWithUndo(state, direction);
      if (!replayStep.moved) return null;
      state = replayStep.state;
      if (state.won) return null;
    }
    return {
      difficulty: saved.difficulty,
      seed: saved.seed,
      state,
      elapsed: Number.isFinite(saved.elapsed) ? Math.max(0, saved.elapsed!) : 0,
      savedAt: Number.isFinite(saved.savedAt) ? saved.savedAt! : Date.now(),
      ...(Number.isInteger(saved.gameId) ? { gameId: saved.gameId } : {}),
      ...(typeof saved.dailyDate === "string" ? { dailyDate: saved.dailyDate } : {}),
      ...(Number.isInteger(saved.challengeId) ? { challengeId: saved.challengeId } : {}),
      hintsUsed: Number.isFinite(saved.hintsUsed) ? Math.max(0, Math.floor(saved.hintsUsed!)) : 0,
    };
  } catch {
    return null;
  }
}

export default function MazePage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const { themeId, setThemeId } = useImageTheme();
  const { imageThemes } = useUnlockedImageThemes(profileId);
  const availableThemeId = imageThemes.some((theme) => theme.id === themeId) ? themeId : imageThemes[0]?.id ?? "shapes";
  const imageTheme = getTheme(availableThemeId);
  const [playerIconValue, setPlayerIconValue] = React.useState(() => {
    try {
      const saved = Number(localStorage.getItem(PLAYER_ICON_KEY));
      return Number.isInteger(saved) && saved > 0 ? saved : 1;
    } catch { return 1; }
  });
  const availableDifficulties = MAZE_DIFFICULTIES.filter((difficulty) =>
    gameMode === "children" ? MAZE_LEVELS[difficulty].mode === "baby" :
      gameMode === "adult" ? MAZE_LEVELS[difficulty].mode === "adult" : true,
  );
  React.useEffect(() => {
    if (playerIconValue > imageTheme.symbols.length) setPlayerIconValue(1);
  }, [playerIconValue, imageTheme.symbols.length]);
  const choosePlayerIcon = (value: number) => {
    setPlayerIconValue(value);
    try { localStorage.setItem(PLAYER_ICON_KEY, String(value)); } catch { /* optional preference */ }
  };
  const [session, setSession] = React.useState<MazeSession | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [started, setStarted] = React.useState(false);
  const [paused, setPaused] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  const [reward, setReward] = React.useState<MazeReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<MazeChallengeDetail | null>(null);
  const [showEndConfirm, setShowEndConfirm] = React.useState(false);
  const [hintPath, setHintPath] = React.useState<Set<number> | null>(null);
  const hintTimer = React.useRef<number | null>(null);
  const directStartHandled = React.useRef(false);
  const finishedRef = React.useRef(false);
  const activeSessionRef = React.useRef(session);
  activeSessionRef.current = session;
  const mazeBoardRef = React.useRef<HTMLDivElement | null>(null);
  const [mazeBoardWidth, setMazeBoardWidth] = React.useState(320);
  const dragRef = React.useRef<{ lastX: number; lastY: number } | null>(null);
  const tracePointerRef = React.useRef<number | null>(null);
  const pausedRef = React.useRef(paused);
  pausedRef.current = paused;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  useInterstitialAfterGame(Boolean(session && runFinished), Boolean(session && started && !runFinished));

  React.useEffect(() => {
    const board = mazeBoardRef.current;
    if (!board) return;
    const observer = new ResizeObserver(([entry]) => setMazeBoardWidth(entry.contentRect.width));
    observer.observe(board);
    return () => observer.disconnect();
  }, [session?.savedAt]);

  usePageMeta({
    title: "Maze Game | Play Brain Games",
    description: "Find the route through a fresh maze. Navigate from start to finish with four difficulty levels and daily challenges.",
    path: "/maze",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      setSession(saved);
      setElapsed(saved.elapsed);
      setStarted(saved.state.moves > 0);
    }
    // Load the browser save once; resume state is encoded in the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, resumeNonce]);

  React.useEffect(() => {
    if (session && !runFinished) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...session, elapsed }));
        setHasSavedGame(true);
      } catch {
        // Saving a local resume point is optional.
      }
    }
  }, [session, elapsed, runFinished]);

  React.useEffect(() => {
    if (!session || !started || paused || runFinished) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [session?.savedAt, started, paused, runFinished]);

  React.useEffect(() => () => { if (hintTimer.current) window.clearTimeout(hintTimer.current); }, []);

  const completeGame = async (completed: MazeSession, score: number, won: boolean, elapsedSeconds: number) => {
    setRewardLoading(true);
    setRewardError(null);
    try {
      const pending = pendingGameRef.current;
      let gameId = completed.gameId ?? (pending?.savedAt === completed.savedAt ? await pending.promise : null);
      if (!gameId) throw new Error("Maze game could not be saved.");
      const result = await customFetch<MazeReward>(`/api/maze-games/${gameId}/complete`, {
        method: "POST",
        body: JSON.stringify({
          elapsedSeconds,
          moves: completed.state.moves,
          shortestMoves: Math.max(1, mazeSolutionPath(completed.state.puzzle).length - 1),
          score,
          won,
        }),
      });
      if (activeSessionRef.current?.savedAt === completed.savedAt) setReward(result);
      if (profileId) {
        queryClient.invalidateQueries({ queryKey: [`/api/profiles/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/stats/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/maze-games/stats/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["/api/maze-games/leaderboard"] });
        queryClient.invalidateQueries({ queryKey: [`/api/maze-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["maze-challenges"] });
        queryClient.invalidateQueries({ queryKey: [`/api/achievements/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Maze] Could not save completion rewards:", error);
      if (activeSessionRef.current?.savedAt === completed.savedAt) {
        setReward({
          points: 0,
          xpEarned: 0,
          gemsEarned: 0,
          score,
          moves: completed.state.moves,
          won,
          offline: true,
        });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeSessionRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const finishRound = (completed: MazeSession, won: boolean) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setShowEndConfirm(false);
    const elapsedSeconds = elapsed;
    const shortestMoves = Math.max(1, mazeSolutionPath(completed.state.puzzle).length - 1);
    const score = mazeScore(completed.difficulty, elapsedSeconds, completed.state.moves, shortestMoves, won);
    const finalSession = { ...completed, state: { ...completed.state, won } };
    setSession(finalSession);
    setRunFinished(true);
    setPaused(false);
    if (won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
      sounds.complete();
    } else {
      sounds.gameover();
    }
    recordMazeCompletion(profileId, {
      difficulty: completed.difficulty,
      moves: completed.state.moves,
      elapsedSeconds,
      score,
      won,
    });
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (error) {
      console.warn("[Maze] Could not clear the local resume point:", error);
    }
    setHasSavedGame(false);
    void completeGame(finalSession, score, won, elapsedSeconds);
  };

  const startGame = (
    difficulty: MazeDifficulty,
    dailyDate?: string,
    seed?: number,
    existingGameId?: number,
    challengeId?: number,
  ) => {
    sounds.click();
    directStartHandled.current = true;
    finishedRef.current = false;
    const savedAt = Date.now();
    const gameSeed = seed ?? Math.floor(Math.random() * 2_147_483_646) + 1;
    const nextSession: MazeSession = {
      difficulty,
      seed: gameSeed,
      state: createMazeGame(difficulty, gameSeed),
      elapsed: 0,
      savedAt,
      hintsUsed: 0,
      ...(dailyDate ? { dailyDate } : {}),
      ...(existingGameId ? { gameId: existingGameId } : {}),
      ...(challengeId ? { challengeId } : {}),
    };
    setSession(nextSession);
    setElapsed(0);
    setStarted(false);
    setPaused(false);
    setRunFinished(false);
    setReward(null);
    setRewardError(null);
    setRewardLoading(false);
    setHintPath(null);
    setChallengeResult(null);
    setLocation(dailyDate
      ? `/maze?play=1&dailyDate=${dailyDate}&difficulty=${difficulty}&seed=${gameSeed}`
      : challengeId
        ? `/maze?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${difficulty}&seed=${gameSeed}`
        : `/maze?play=1&difficulty=${difficulty}&seed=${gameSeed}`);

    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = customFetch<{ id: number }>("/api/maze-games", {
      method: "POST",
      body: JSON.stringify({ profileId, difficulty, seed: gameSeed, ...(dailyDate ? { dailyDate } : {}) }),
    }).then(({ id }) => {
      setSession((current) => current?.savedAt === savedAt ? { ...current, gameId: id } : current);
      return id;
    }).catch((error: unknown) => {
      console.error("[Maze] Could not create game record:", error);
      return null;
    });
    pendingGameRef.current = { savedAt, promise };
  };

  React.useEffect(() => {
    if ((query.get("start") !== "1" && query.get("play") !== "1") || directStartHandled.current || profileLoading) return;
    const difficultyQuery = query.get("difficulty");
    const dateQuery = query.get("dailyDate");
    const dailyDate = dateQuery && /^\d{4}-\d{2}-\d{2}$/.test(dateQuery) ? dateQuery : undefined;
    const difficulty = dailyDate && isDifficulty(difficultyQuery)
      ? difficultyQuery
      : availableDifficulties.find((id) => id === difficultyQuery) ?? availableDifficulties[0];
    if (!difficulty) return;
    const seed = Number(query.get("seed"));
    const existingGameId = Number(query.get("gameId"));
    const challengeId = Number(query.get("challengeId"));
    startGame(
      difficulty,
      dailyDate,
      Number.isInteger(seed) && seed > 0 && seed <= 2_147_483_647 ? seed : undefined,
      Number.isInteger(existingGameId) && existingGameId > 0 ? existingGameId : undefined,
      Number.isInteger(challengeId) && challengeId > 0 ? challengeId : undefined,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileLoading, profile?.gameMode, search]);

  // Challenge result polling.
  React.useEffect(() => {
    if (!session?.challengeId || !runFinished) { setChallengeResult(null); return; }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const detail = await customFetch<MazeChallengeDetail>(`/api/maze-challenges/${session.challengeId}`);
        if (cancelled) return;
        setChallengeResult(detail);
        if (detail.status !== "completed") timer = setTimeout(refresh, 5000);
      } catch { if (!cancelled) timer = setTimeout(refresh, 5000); }
    };
    void refresh();
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runFinished, session?.challengeId]);

  const move = React.useCallback((direction: MazeDirection) => {
    const current = activeSessionRef.current;
    if (!current || runFinished || paused) return;
    const step = stepMazeWithUndo(current.state, direction);
    if (!step.moved || step.state === current.state) return;
    const nextState = step.state;
    sounds.click();
    setStarted(true);
    const nextSession = { ...current, state: nextState };
    activeSessionRef.current = nextSession;
    setSession(nextSession);
    if (nextState.won) {
      sounds.note();
      finishRound(nextSession, true);
    }
  }, [runFinished, paused, sounds, profileId, elapsed, finishRound]);

  // Press-and-hold on a direction-pad arrow glides the player until a wall
  // blocks the path. A quick tap still counts as a single move via onClick.
  const holdMoveRef = React.useRef<{ delay: number; interval: number | null } | null>(null);
  const suppressPadClickRef = React.useRef(false);
  const stopHoldMove = React.useCallback(() => {
    const hold = holdMoveRef.current;
    if (!hold) return;
    holdMoveRef.current = null;
    window.clearTimeout(hold.delay);
    if (hold.interval !== null) window.clearInterval(hold.interval);
  }, []);
  const startHoldMove = (direction: MazeDirection) => {
    stopHoldMove();
    suppressPadClickRef.current = false;
    const hold = { delay: 0, interval: null as number | null };
    hold.delay = window.setTimeout(() => {
      suppressPadClickRef.current = true;
      const step = () => {
        const before = activeSessionRef.current;
        if (!before || finishedRef.current || pausedRef.current) { stopHoldMove(); return; }
        move(direction);
        const after = activeSessionRef.current;
        if (!after || after.state.player === before.state.player || after.state.won) stopHoldMove();
      };
      step();
      hold.interval = window.setInterval(step, 90);
    }, 280);
    holdMoveRef.current = hold;
  };
  const padClick = (direction: MazeDirection) => {
    if (suppressPadClickRef.current) { suppressPadClickRef.current = false; return; }
    move(direction);
  };
  React.useEffect(() => stopHoldMove, [stopHoldMove]);

  const applyTrace = (clientX: number, clientY: number) => {
    const drag = dragRef.current;
    const current = activeSessionRef.current;
    const board = mazeBoardRef.current;
    if (!drag || !current || !board || finishedRef.current || paused) return;
    const rect = board.getBoundingClientRect();
    const size = current.state.puzzle.size;
    if (rect.width <= 0 || rect.height <= 0) return;
    const cellAt = (x: number, y: number) => {
      const col = Math.max(0, Math.min(size - 1, Math.floor(((x - rect.left) / rect.width) * size)));
      const row = Math.max(0, Math.min(size - 1, Math.floor(((y - rect.top) / rect.height) * size)));
      return row * size + col;
    };
    const fromCell = cellAt(drag.lastX, drag.lastY);
    const toCell = cellAt(clientX, clientY);
    drag.lastX = clientX;
    drag.lastY = clientY;

    for (const target of cellsAlongTrace(fromCell, toCell, size)) {
      const active = activeSessionRef.current;
      if (!active || active.state.won || finishedRef.current) break;
      const delta = target - active.state.player;
      const direction: MazeDirection | null = delta === -size ? "north"
        : delta === size ? "south"
          : delta === 1 && Math.floor(target / size) === Math.floor(active.state.player / size) ? "east"
            : delta === -1 && Math.floor(target / size) === Math.floor(active.state.player / size) ? "west" : null;
      if (!direction) continue;
      if (!mazeCanMove(active.state.puzzle, active.state.player, direction)) {
        // The geometric trace can run ahead of the player when a wall blocks
        // an interpolated cell. Re-anchor the next touch sample to the actual
        // player cell so changing direction works immediately.
        const playerCell = active.state.player;
        const playerCol = playerCell % size;
        const playerRow = Math.floor(playerCell / size);
        drag.lastX = rect.left + ((playerCol + 0.5) / size) * rect.width;
        drag.lastY = rect.top + ((playerRow + 0.5) / size) * rect.height;
        break;
      }
      // stepMazeWithUndo treats a move back onto the previous cell as an undo,
      // so touch, keyboard, and the direction pad share one path invariant.
      move(direction);
    }
  };
  const handleBoardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const current = activeSessionRef.current;
    const board = mazeBoardRef.current;
    if (!current || !board || paused || finishedRef.current || e.button !== 0) return;
    const rect = board.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const size = current.state.puzzle.size;
    const col = Math.max(0, Math.min(size - 1, Math.floor(((e.clientX - rect.left) / rect.width) * size)));
    const row = Math.max(0, Math.min(size - 1, Math.floor(((e.clientY - rect.top) / rect.height) * size)));
    if (row * size + col !== current.state.player) return;
    tracePointerRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { lastX: e.clientX, lastY: e.clientY };
  };
  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (tracePointerRef.current !== e.pointerId) return;
    const samples = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const sample of samples) applyTrace(sample.clientX, sample.clientY);
  };
  const clearBoardPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (tracePointerRef.current !== e.pointerId) return;
    applyTrace(e.clientX, e.clientY);
    tracePointerRef.current = null;
    dragRef.current = null;
  };
  const handleBoardPointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (tracePointerRef.current !== e.pointerId) return;
    tracePointerRef.current = null;
    dragRef.current = null;
  };

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const direction = KEY_DIRECTIONS[event.key];
      if (!direction || !activeSessionRef.current || runFinished || paused) return;
      event.preventDefault();
      move(direction);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [move, runFinished, paused]);

  const undo = () => {
    const current = activeSessionRef.current;
    if (!current || paused || runFinished) return;
    const nextState = undoMazeMove(current.state);
    if (nextState === current.state) return;
    sounds.click();
    const nextSession = { ...current, state: nextState };
    activeSessionRef.current = nextSession;
    setSession(nextSession);
  };

  const reset = () => {
    const current = activeSessionRef.current;
    if (!current || paused || runFinished) return;
    sounds.click();
    const nextSession = { ...current, state: createMazeGame(current.difficulty, current.seed), hintsUsed: 0 };
    activeSessionRef.current = nextSession;
    setSession(nextSession);
    setElapsed(0);
    setStarted(false);
    setHintPath(null);
  };

  const showHint = React.useCallback((_earnedViaAd: boolean) => {
    if (!session || paused || runFinished) return;
    const route = mazeSolutionPath(session.state.puzzle);
    setHintPath(new Set(route));
    setSession((current) => current ? { ...current, hintsUsed: current.hintsUsed + 1 } : current);
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHintPath(null), 3000);
  }, [session, paused, runFinished]);
  const hint = useGameHint(session?.hintsUsed ?? 0, showHint);

  const shareResult = async () => {
    if (!session) return;
    const score = mazeScore(
      session.difficulty,
      elapsed,
      session.state.moves,
      Math.max(1, mazeSolutionPath(session.state.puzzle).length - 1),
      session.state.won,
    );
    const text = `${MAZE_LEVELS[session.difficulty].label} Maze: ${session.state.won ? "found the exit" : "run ended"} in ${elapsed}s and ${session.state.moves} moves — ${score.toLocaleString()} points.`;
    try {
      const result = await shareOrDownloadShareCard({
        title: "Maze result",
        lines: [text, "Play Brain Games . Online", appShareUrlForPath("/maze")],
        shareText: text,
        shareUrl: appShareUrlForPath("/maze"),
        accent: "#0f766e",
        filename: "maze-result.png",
      });
      if (result === "downloaded") toast.success("Result link copied.");
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        toast.success("Result text copied.");
      } catch {
        toast.error("Could not share the result.");
      }
    }
  };

  const formatTime = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
  const cfg = session ? MAZE_LEVELS[session.difficulty] : null;
  const state = session?.state ?? null;
  const shortestMoves = state ? Math.max(1, mazeSolutionPath(state.puzzle).length - 1) : 1;
  const progress = state ? Math.round((state.path.length / (shortestMoves + 1)) * 100) : 0;

  return <main className="mx-auto w-full max-w-full min-w-0 space-y-4 overflow-x-clip px-3 py-3 sm:max-w-4xl sm:px-6 sm:py-8">
    {showConfetti && <Confetti />}
    <GamePageHeader
      title="Maze"
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Find your way from start to finish"}
      backLabel={session ? "Back" : "Home"}
      onBack={() => session ? setSession(null) : setLocation("/")}
      gameId="maze"
      className="border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-emerald-50 shadow-teal-500/10 dark:border-teal-800/60 dark:from-teal-950/60 dark:via-card dark:to-emerald-950/50"
      onHelp={() => setInfoModal("rules")}
    />

    {!session ? <section className="space-y-4">
      {hasSavedGame && <button type="button" onClick={() => requestResume("/maze?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-teal-300/60 bg-card px-4 py-3 text-left hover:bg-teal-50 dark:border-teal-800/50 dark:hover:bg-teal-950/30">
        <RotateCcw className="h-5 w-5 text-teal-600" /><span className="flex-1"><span className="block font-semibold">Resume Maze</span><span className="text-xs text-muted-foreground">{loadSaved()?.state.moves ?? 0} moves so far</span></span><ArrowRight className="h-4 w-4" />
      </button>}
      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0 rounded-2xl border-2 border-teal-200/70 bg-gradient-to-br from-white via-teal-50 to-emerald-50 p-3 shadow-lg dark:border-teal-800/50 dark:from-card dark:via-teal-950/30 dark:to-emerald-950/30 sm:p-6">
          <div className="mb-4 flex min-w-0 items-center gap-3"><GameCover game="maze" className="h-12 w-12 shrink-0 rounded-xl bg-teal-100 p-2 dark:bg-teal-950/50" /><div className="min-w-0"><h2 className="font-serif text-xl font-bold">Find the exit</h2><p className="text-sm text-muted-foreground">Navigate the maze from the green start to the red finish.</p></div></div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-300">Choose a level</p>
          <div className="grid min-w-0 grid-cols-2 gap-2 sm:gap-3">
            {availableDifficulties.map((difficulty) => {
              const level = MAZE_LEVELS[difficulty];
              return <button key={difficulty} type="button" onClick={() => startGame(difficulty)} className="flex min-h-24 min-w-0 max-w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-teal-200 bg-white/80 px-2 py-3 text-center transition hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md dark:border-teal-800/60 dark:bg-slate-950/30 sm:px-3">
                <LevelTierIcon label={level.label} className="h-5 w-5 shrink-0" /><span className="max-w-full break-words font-bold leading-tight">{level.label}</span><span className="max-w-full break-words text-[11px] leading-tight text-muted-foreground sm:text-xs">{level.description}</span>
              </button>;
            })}
          </div>
          <select aria-label="Maze icon set" value={availableThemeId} onChange={(event) => setThemeId(event.target.value)} className="mt-3 h-9 w-full min-w-0 max-w-full rounded-lg border border-teal-200 bg-background px-2 text-xs font-semibold text-foreground">
            {imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
          </select>
          <div className="mt-2 flex max-w-full flex-wrap justify-center gap-2" role="group" aria-label="Choose maze player icon">
            {imageTheme.symbols.slice(0, 8).map((_, index) => {
              const value = index + 1;
              const selected = playerIconValue === value;
              return <button key={value} type="button" aria-label={`Choose ${imageTheme.name} icon ${value}`} aria-pressed={selected} onClick={() => choosePlayerIcon(value)} className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border-2 bg-white transition dark:bg-slate-900 ${selected ? "border-teal-500 ring-2 ring-teal-300/50" : "border-border hover:border-teal-300"}`}><ThemeIcon themeId={availableThemeId} value={value} size={30} /></button>;
            })}
          </div>
        </section>
        <aside className="min-w-0 space-y-3">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button type="button" onClick={() => setLocation("/profile?tab=maze")} className="flex min-w-0 items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-teal-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-teal-600" /><span className="min-w-0"><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button type="button" onClick={() => setLocation("/leaderboard/maze")} className="flex min-w-0 items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-teal-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-teal-600" /><span className="min-w-0"><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button type="button" onClick={() => setLocation("/maze-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2.5 text-left transition hover:bg-teal-100 dark:border-teal-800/40 dark:bg-teal-950/40 dark:hover:bg-teal-950/30">
            <span className="text-lg leading-none">🧭</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Maze</span><span className="block text-xs text-muted-foreground">One shared maze each day</span></span>
            <span className="text-teal-500">→</span>
          </button>
          <ChallengeFriendButton gameType="maze" gameMode={gameMode} profileId={profileId} />
          <div className="home-info-links flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-xl border border-border bg-card px-3 py-2">
            <button type="button" onClick={() => setInfoModal("rules")} className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><BookOpen className="h-3.5 w-3.5 shrink-0" /> Rules</button>
            <span aria-hidden="true" className="text-border">·</span>
            <button type="button" onClick={() => setInfoModal("controls")} className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Keyboard className="h-3.5 w-3.5 shrink-0" /> Controls</button>
            <span aria-hidden="true" className="text-border">·</span>
            <button type="button" onClick={() => setInfoModal("backstory")} className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Scroll className="h-3.5 w-3.5 shrink-0" /> Backstory</button>
          </div>
          <div className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
            <h3 className="mb-2 font-semibold text-foreground">How to play</h3>
            <p>Move from the green start to the red exit. On a touch screen, press the animal and trace through open passages; it follows your finger and stops when you lift. Trace backward along your route to erase it and move back. You can also use the arrow keys, WASD, or the direction pad.</p>
          </div>
        </aside>
      </div>
    </section> : runFinished ? <section className="space-y-3">
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{state?.won ? "🏆" : "🚪"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{session.dailyDate ? "Daily Maze" : "Maze"} {state?.won ? "complete" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{state?.won ? "You found the exit!" : "Run ended"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg?.label} · {formatTime(elapsed)} · {state?.moves ?? 0} moves</p>
          {session.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {session.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4" /> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {session.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=maze")}><Trophy className="h-4 w-4" /> Return to Maze challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(session.difficulty, session.dailyDate, session.seed)}><RotateCcw className="h-4 w-4" /> Play again · {cfg?.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = MAZE_LEVELS[id];
            const active = id === session.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-teal-500 bg-teal-50 dark:bg-teal-950/30" : "border-border hover:border-teal-300 hover:bg-teal-50/60 dark:hover:bg-teal-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.size}×{level.size} maze</span>
            </button>;
          })}
        </div>
        <select aria-label="Maze icon set" value={availableThemeId} onChange={(event) => setThemeId(event.target.value)} className="h-9 w-full rounded-lg border border-teal-200 bg-background px-2 text-xs font-semibold text-foreground">
          {imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
        </select>
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Choose an animal and start a new maze">
          {imageTheme.symbols.slice(0, 8).map((_, index) => {
            const value = index + 1;
            const selected = playerIconValue === value;
            return <button key={value} type="button" aria-label={`Choose ${imageTheme.name} icon ${value} and start ${cfg?.label ?? "selected level"} maze`} aria-pressed={selected} onClick={() => { choosePlayerIcon(value); startGame(session.difficulty); }} className={`grid h-11 w-11 place-items-center rounded-lg border-2 bg-background transition ${selected ? "border-teal-500 ring-2 ring-teal-300/50" : "border-border hover:border-teal-300"}`}><ThemeIcon themeId={availableThemeId} value={value} size={30} /></button>;
          })}
        </div>
        <AchievementUnlockInline />
        {session.dailyDate && <DailyChallengePlayNav dailyDate={session.dailyDate} endpoint="/api/maze-daily-challenge" hrefFor={(item) => `/maze?start=1&dailyDate=${item.date}&difficulty=${item.difficulty}&seed=${item.seed}`} />}
        {!session.dailyDate && !session.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/maze-challenge")}><Flag className="h-4 w-4" /> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setSession(null)}><LayoutGrid className="h-4 w-4" /> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/maze")}><Trophy className="h-4 w-4" /> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=maze")}><LayoutGrid className="h-4 w-4" /> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4" /> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Clock3, label: "Time", value: formatTime(elapsed) },
          { icon: Check, label: "Moves", value: `${(state?.moves ?? 0).toLocaleString()}` },
          { icon: Flag, label: "Par", value: `${shortestMoves}` },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-teal-600" /><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {session.challengeId && <section className="rounded-xl border border-sky-200 bg-card p-4 text-center dark:border-sky-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished in {state?.moves ?? 0} moves. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </section> : <section className="space-y-3 rounded-3xl border border-border bg-card p-3 shadow-sm sm:p-5">
      <GameActionBar placement="primary" className="mb-2 border-teal-200/80 bg-teal-50 text-xs dark:border-teal-800/60 dark:bg-teal-950/30">
        <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={undo} disabled={!state || state.moves === 0 || paused} aria-label="Undo move"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
        <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={reset} disabled={paused} aria-label="Reset maze"><RotateCcw className="h-4 w-4" /><span className="hidden sm:inline">Reset</span></Button>
        <HintButton used={session.hintsUsed} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
        {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
        <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((value) => !value)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
        <GameSoundToggle sounds={sounds} />
      </GameActionBar>

      {state && <div className="mx-auto w-full max-w-[640px] touch-none" style={{ touchAction: "none" }}
        onPointerDown={handleBoardPointerDown}
        onPointerMove={handleBoardPointerMove}
        onPointerUp={clearBoardPointer}
        onPointerCancel={handleBoardPointerCancel}
        onLostPointerCapture={(event) => { if (tracePointerRef.current === event.pointerId) handleBoardPointerCancel(event); }}
      >
        <div className="mb-1 flex justify-between text-xs font-bold"><span className="text-emerald-700 dark:text-emerald-300">START</span><span className="text-rose-700 dark:text-rose-300">EXIT</span></div>
        <div role="grid" ref={mazeBoardRef} aria-label={`${cfg?.label} maze`} className="grid aspect-square w-full overflow-hidden rounded-lg border-2 border-slate-700 bg-slate-950" style={{ gridTemplateColumns: `repeat(${state.puzzle.size}, minmax(0, 1fr))` }}>
          {state.puzzle.walls.map((walls, index) => {
            const isStart = index === state.puzzle.start;
            const isExit = index === state.puzzle.exit;
            const isPlayer = index === state.player;
            const isTraveled = state.path.includes(index);
            const isHint = hintPath?.has(index);
            return <div
              key={index}
              role="gridcell"
              aria-label={isPlayer ? "You are here" : isStart ? "Start" : isExit ? "Exit" : `Maze cell ${index + 1}`}
              className={`grid aspect-square min-h-0 min-w-0 place-items-center text-[10px] sm:text-sm ${
                isPlayer ? "bg-slate-900" :
                  isStart ? "bg-emerald-400 text-emerald-950" :
                      isExit ? "bg-rose-400 text-rose-950" :
                      isTraveled ? "bg-teal-800/75" :
                      isHint ? "bg-amber-200/70 dark:bg-amber-500/50" : "bg-slate-900"
              }`}
              style={{
                borderTop: walls & WALLS.north ? "2px solid #cbd5e1" : "0",
                borderRight: walls & WALLS.east ? "2px solid #cbd5e1" : "0",
                borderBottom: walls & WALLS.south ? "2px solid #cbd5e1" : "0",
                borderLeft: walls & WALLS.west ? "2px solid #cbd5e1" : "0",
              }}
            >
              {isPlayer ? <span aria-hidden="true" className="grid h-full w-full place-items-center overflow-hidden"><ThemeIcon themeId={availableThemeId} value={playerIconValue} size={Math.max(10, Math.min(36, Math.floor(mazeBoardWidth / state.puzzle.size * 0.72)))} /></span> : isStart ? <ArrowRight aria-hidden="true" className="h-[70%] w-[70%]" strokeWidth={3} /> : isExit ? <Home aria-hidden="true" className="h-[70%] w-[70%]" strokeWidth={2.75} /> : null}
            </div>;
          })}
        </div>
      </div>}

      <div className="mx-auto grid w-fit grid-cols-3 gap-1" aria-label="Maze movement controls">
        <span />
        <Button variant="outline" size="icon" aria-label="Move up" title="Tap to step, hold to glide" disabled={paused} onPointerDown={(e) => { if (e.button === 0) startHoldMove("north"); }} onPointerUp={stopHoldMove} onPointerLeave={stopHoldMove} onPointerCancel={stopHoldMove} onContextMenu={(e) => e.preventDefault()} onClick={() => padClick("north")}><ArrowUp className="h-5 w-5" /></Button>
        <span />
        <Button variant="outline" size="icon" aria-label="Move left" title="Tap to step, hold to glide" disabled={paused} onPointerDown={(e) => { if (e.button === 0) startHoldMove("west"); }} onPointerUp={stopHoldMove} onPointerLeave={stopHoldMove} onPointerCancel={stopHoldMove} onContextMenu={(e) => e.preventDefault()} onClick={() => padClick("west")}><ArrowLeft className="h-5 w-5" /></Button>
        <Button variant="outline" size="icon" aria-label="Move down" title="Tap to step, hold to glide" disabled={paused} onPointerDown={(e) => { if (e.button === 0) startHoldMove("south"); }} onPointerUp={stopHoldMove} onPointerLeave={stopHoldMove} onPointerCancel={stopHoldMove} onContextMenu={(e) => e.preventDefault()} onClick={() => padClick("south")}><ArrowDown className="h-5 w-5" /></Button>
        <Button variant="outline" size="icon" aria-label="Move right" title="Tap to step, hold to glide" disabled={paused} onPointerDown={(e) => { if (e.button === 0) startHoldMove("east"); }} onPointerUp={stopHoldMove} onPointerLeave={stopHoldMove} onPointerCancel={stopHoldMove} onContextMenu={(e) => e.preventDefault()} onClick={() => padClick("east")}><ArrowRight className="h-5 w-5" /></Button>
      </div>
      <GameStatsBar accent="teal" className="flex-wrap justify-center" stats={[
        ...(session.dailyDate || session.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
        { key: "time", icon: Clock3, value: formatTime(elapsed) },
        { key: "moves", icon: Check, value: state?.moves ?? 0 },
        { key: "progress", icon: Flag, value: `${Math.min(100, progress)}%` },
      ]}>
        <GameSoundToggle sounds={sounds} />
        {!session.dailyDate && !session.challengeId && <select aria-label="Level" value={session.difficulty} onChange={(event) => startGame(event.target.value as MazeDifficulty)} className="h-8 shrink-0 rounded-lg border bg-background px-2 text-xs">
          {availableDifficulties.map((difficulty) => <option key={difficulty} value={difficulty}>{MAZE_LEVELS[difficulty].label}</option>)}
        </select>}
        <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-rose-700" onClick={() => setShowEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
      </GameStatsBar>
      <div className="w-full max-w-full space-y-1 overflow-x-auto rounded-xl border border-teal-200/70 bg-teal-50/70 px-2 py-1.5 dark:border-teal-800/50 dark:bg-teal-950/25" role="group" aria-label="Change maze player icon" style={{ scrollbarWidth: "thin", touchAction: "pan-x" }}>
        <select aria-label="Maze icon set" value={availableThemeId} onChange={(event) => setThemeId(event.target.value)} className="h-8 max-w-full rounded-lg border border-teal-200 bg-background px-2 text-xs font-semibold">{imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}</select>
        <div className="flex w-max min-w-full flex-nowrap justify-start gap-2 sm:justify-center">
          {imageTheme.symbols.slice(0, 8).map((_, index) => {
            const value = index + 1;
            const selected = playerIconValue === value;
            return <button key={value} type="button" aria-label={`Change player to ${imageTheme.name} icon ${value}`} aria-pressed={selected} onClick={() => choosePlayerIcon(value)} className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg border-2 bg-background transition ${selected ? "border-teal-500 ring-1 ring-teal-300/60" : "border-border hover:border-teal-300"}`}><ThemeIcon themeId={availableThemeId} value={value} size={28} /></button>;
          })}
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">{paused ? "Paused — resume when ready." : "Touch the animal and trace your route; lift to stop, or trace backward to erase and return. Tap a direction-pad arrow to step, or hold it to glide to the next wall. Arrow keys and WASD work too."}</p>
    </section>}

    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-teal-600" /> Maze rules</DialogTitle></DialogHeader>
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>Start at the green cell and navigate through open passages to the red exit. Walls block movement; each generated maze has a route to the goal.</p>
          <p>Faster solves and shorter routes earn more points. The daily maze uses the same layout for everyone, and challenges pit two players on the identical seed.</p>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-teal-600" /> Controls</DialogTitle></DialogHeader>
        <div className="space-y-3 text-sm text-muted-foreground">
          <p><Keyboard className="mr-1 inline h-4 w-4" /> On touch screens, press the animal and trace along open passages. It follows your finger, stops when you lift, and retraces backward when you move back over your route. You can also use the arrow keys, WASD, or the on-screen direction pad.</p>
          <p>Undo reverses your last step; reset restarts the same maze. Pause freezes the timer, and hints briefly highlight the solution route.</p>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "backstory"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-teal-600" /> Backstory</DialogTitle></DialogHeader>
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>Deep in the hedge-maze of the old estate, every corridor was planted the night before you arrived. The green gate marks where you woke up; the red door at the far side is the only way out.</p>
          <p>Trust your eyes, not your memory — the walls never change once the maze is grown, but the route between them is yours to find.</p>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={showEndConfirm} onOpenChange={setShowEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your current time and moves will be recorded. This run will not count as a win.</p>
        <div className="flex gap-2 pt-2"><Button variant="outline" className="flex-1" onClick={() => setShowEndConfirm(false)}>Keep playing</Button><Button className="flex-1 bg-rose-600 hover:bg-rose-700" onClick={() => finishRound(session!, false)}>End run</Button></div>
      </DialogContent>
    </Dialog>
  </main>;
}
