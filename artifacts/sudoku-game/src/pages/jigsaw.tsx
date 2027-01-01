import { useCallback, useEffect, useId, useMemo, useRef, useState, type DragEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { BarChart2, BookOpen, CalendarDays, Check, Eye, Flame, Gem, Grip, Hash, Home, Image as ImageIcon, Keyboard, LayoutGrid, Lightbulb, Move, RotateCcw, Scroll, Share2, Sparkles, Timer, Trophy, Zap } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useImageTheme } from "@/hooks/use-image-theme";
import { useUnlockedImageThemes } from "@/hooks/use-unlocked-items";
import { useThemeImageSrc } from "@/components/theme-icons";
import { MobileContentDisclosure } from "@/components/mobile-content-disclosure";
import { GameStatsBar } from "@/components/game-stats-bar";
import { Confetti } from "@/components/confetti";
import { GamePageHeader } from "@/components/game-page-header";
import { GameSoundToggle } from "@/components/game-sound-toggle";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/components/page-meta";
import { getTheme } from "@/lib/themes";
import { useGetProfile, customFetch } from "@workspace/api-client-react";
import { calculateJigsawPoints, getJigsawGemsEarned, getJigsawXpEarned } from "@workspace/api-zod/jigsaw-scoring";
import { appShareUrlForPath } from "@/lib/app-links";
import { shareOrDownloadShareCard } from "@/lib/share-card";
import { ACHIEVEMENT_COMPLETION_EVENT } from "@/lib/achievement-events";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  JIGSAW_ASSISTED_LEVEL,
  JIGSAW_MAX_PIECE_NUMBER_HINTS,
  JIGSAW_MAX_REFERENCE_PEEKS,
  JIGSAW_SESSION_STORAGE_KEY,
  JIGSAW_SIZE_NAMES,
  jigsawSizeLabel,
  parseSavedJigsawSession,
  type SavedJigsawSession,
} from "@/lib/jigsaw-session";
import { getJigsawPiecePath } from "@/lib/jigsaw-piece-shapes";
import { useInterstitialAfterGame } from "@/lib/interstitial-ads";
import {
  useRewardedInterstitialTip,
} from "@/lib/rewarded-interstitial-tips";
import { getLevelFromXp } from "@/lib/levels";
import { useSound } from "@/hooks/use-sound";
import { toast } from "sonner";
import { GameCover } from "@/components/game-cover";
import { LevelTierIcon } from "@/components/level-tier-icon";
import { DailyChallengePlayNav } from "@/components/daily-challenge-play-nav";
import { ChallengeFriendButton } from "@/components/challenge-friend-button";
import { AchievementUnlockInline } from "@/components/achievement-inline-unlock";

type GridSize = 2 | 3 | 4 | 5;
type Phase = "setup" | "playing" | "complete";
type InfoModal = "rules" | "controls" | "backstory" | null;
type Result = {
  id?: number;
  points: number;
  xpEarned: number;
  gemsEarned: number;
  isPersonalBest?: boolean;
  elapsedSeconds: number;
  moves: number;
  tipsUsed: number;
  gridSize: GridSize;
  level: 1 | 2 | 3;
  imageKey: number;
};
type JigsawChallengeResult = { id: number; status: string; challengerId: number; challengedId: number | null; winnerId: number | null; challengerUsername: string; challengedUsername: string | null; challengerPoints: number | null; challengedPoints: number | null };
type Config = { gridSize: GridSize; level: 1 | 2 | 3; imageKey: number; dailyDate?: string };

const SIZES: GridSize[] = [2, 3, 4, 5];
const REFERENCE_PEEK_DURATION_MS = 5000;

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}

function shuffledTiles(count: number) {
  const pieces = Array.from({ length: count }, (_, index) => index);
  for (let i = pieces.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
  }
  if (pieces.every((piece, index) => piece === index)) [pieces[0], pieces[1]] = [pieces[1], pieces[0]];
  return pieces;
}

function PuzzlePiece({ themeId, imageKey, piece, gridSize, className = "", isPlacedCorrectly = false }: {
  themeId: string; imageKey: number; piece: number; gridSize: GridSize; className?: string; isPlacedCorrectly?: boolean;
}) {
  const src = useThemeImageSrc(themeId, imageKey);
  const row = Math.floor(piece / gridSize);
  const col = piece % gridSize;
  const clipId = `jigsaw-piece-${useId().replaceAll(":", "")}`;
  const path = getJigsawPiecePath(gridSize, piece);
  return (
    <div aria-hidden="true" className={`relative h-full w-full overflow-visible ${className}`}>
      <svg className="absolute -inset-[12%] h-[124%] w-[124%] overflow-visible" viewBox="-12 -12 124 124" preserveAspectRatio="none">
        <defs>
          <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
            <path d={path} />
          </clipPath>
        </defs>
        <path d={path} fill="hsl(var(--card))" stroke={isPlacedCorrectly ? "hsl(var(--border) / 0.4)" : "hsl(var(--border))"} strokeWidth={isPlacedCorrectly ? "1" : "3"} strokeLinejoin="round" />
        {src && (
          <image
            href={src}
            x={-col * 100}
            y={-row * 100}
            width={gridSize * 100}
            height={gridSize * 100}
            preserveAspectRatio="none"
            clipPath={`url(#${clipId})`}
          />
        )}
        <path d={path} fill="none" stroke={isPlacedCorrectly ? "hsl(var(--border) / 0.4)" : "hsl(var(--border))"} strokeWidth={isPlacedCorrectly ? "1" : "3"} strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function ReferenceImage({ themeId, imageKey, className = "" }: { themeId: string; imageKey: number; className?: string }) {
  const src = useThemeImageSrc(themeId, imageKey);
  return src
    ? <img src={src} alt="Puzzle reference" className={className} />
    : <div aria-label="Puzzle artwork loading" className={`${className} bg-muted`} />;
}

function Tile({ piece, index, gridSize, themeId, imageKey, selected, showNumber, onClick, onDragStart, onDragEnd, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, label }: {
  piece: number; index: number; gridSize: GridSize; themeId: string; imageKey: number; selected: boolean; showNumber: boolean;
  onClick: () => void; onDragStart: (event: DragEvent) => void; onDragEnd: () => void; label: string;
  onPointerDown?: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerMove?: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerUp?: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerCancel?: (event: ReactPointerEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      draggable
      onClick={onClick}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      aria-label={label}
      aria-pressed={selected}
      data-testid={`tile-piece-${piece}`}
      className={`group relative aspect-square h-full w-full overflow-visible rounded-lg border border-border bg-card shadow-sm [touch-action:pan-x] transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring ${selected ? "border-primary ring-2 ring-primary/25" : ""}`}
    >
      <PuzzlePiece themeId={themeId} imageKey={imageKey} piece={piece} gridSize={gridSize} />
      {showNumber && <span className="absolute bottom-1 right-1 z-20 grid h-5 w-5 place-items-center rounded-full bg-foreground/85 text-[10px] font-semibold text-background">{index + 1}</span>}
    </button>
  );
}

export default function JigsawPage() {
  const [, setLocation] = useLocation();
  const {
    isShowingRewardedTip,
    showAdForExtraTip,
    isEnabled: canShowRewardedTip,
  } = useRewardedInterstitialTip();
  const search = useSearch();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  usePageMeta({
    title: "Play Jigsaw Puzzle Online Free | Play Brain Games . Online",
    description: "Rebuild picture puzzles, choose your board size, and play daily or friend challenges.",
    path: "/jigsaw",
  });
  const { profileId } = useAuth();
  const { themeId, setThemeId } = useImageTheme();
  const { imageThemes, isLoading: imageThemesLoading } = useUnlockedImageThemes(profileId);
  const availableThemeId = imageThemes.find((theme) => theme.id === themeId)?.id ?? imageThemes[0]?.id ?? "shapes";
  useEffect(() => {
    if (!imageThemesLoading && themeId !== availableThemeId) setThemeId(availableThemeId);
  }, [imageThemesLoading, themeId, availableThemeId, setThemeId]);
  const { data: profile } = useGetProfile(profileId as number);
  const sounds = useSound(profile?.soundEnabled);
  const soundsRef = useRef(sounds);
  soundsRef.current = sounds;
  const queryClient = useQueryClient();
  const gameMode = profile?.gameMode ?? "4all";
  const availableSizes = SIZES.filter((size) => gameMode === "children" ? size <= 3 : gameMode === "adult" ? size >= 4 : true);
  const requestedSize = Number(params.get("gridSize") ?? params.get("size"));
  const requestedImage = Number(params.get("imageKey"));
  const requestedDailyDate = params.get("dailyDate");
  const shouldStartDailyChallenge = params.get("start") === "1" && Boolean(requestedDailyDate);
  const [config, setConfig] = useState<Config>({
    gridSize: SIZES.includes(requestedSize as GridSize) ? requestedSize as GridSize : availableSizes[0] ?? 2,
    level: JIGSAW_ASSISTED_LEVEL,
    imageKey: Number.isInteger(requestedImage) && requestedImage > 0 ? requestedImage : 1,
    dailyDate: requestedDailyDate ?? undefined,
  });
  const requestedGameId = Number(params.get("gameId"));
  const shouldAutoStartGame = params.get("play") === "1"
    && !requestedDailyDate
    && !(Number.isInteger(requestedGameId) && requestedGameId > 0);
  const [challengeId, setChallengeId] = useState<number | null>(
    Number.isInteger(Number(params.get("challengeId"))) && Number(params.get("challengeId")) > 0
      ? Number(params.get("challengeId"))
      : null,
  );
  const [shareToken, setShareToken] = useState<string | null>(params.get("shareToken"));
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const hasLinkedChallenge = challengeId !== null;
  const hasFixedPuzzle = hasLinkedChallenge || Boolean(config.dailyDate);
  const [phase, setPhase] = useState<Phase>("setup");
  const [infoModal, setInfoModal] = useState<InfoModal>(null);
  const [board, setBoard] = useState<(number | null)[]>([]);
  const [tray, setTray] = useState<number[]>([]);
  const [selected, setSelected] = useState<{ piece: number; from: "tray" | "board"; slot?: number } | null>(null);
  const [moves, setMoves] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [clueOpen, setClueOpen] = useState(false);
  const [referencePeeksUsed, setReferencePeeksUsed] = useState(0);
  const [revealedPieceNumbers, setRevealedPieceNumbers] = useState<number[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  useInterstitialAfterGame(phase === "complete" && Boolean(result), phase === "playing");
  const [challengeResult, setChallengeResult] = useState<JigsawChallengeResult | null>(null);
  const [dragged, setDragged] = useState<{ piece: number; from: "tray" | "board"; slot?: number } | null>(null);
  const touchDrag = useRef<{ source: { piece: number; from: "tray" | "board"; slot?: number }; pointerId: number; startX: number; startY: number; dragging: boolean } | null>(null);
  const suppressPieceClick = useRef(false);
  const [savedSession, setSavedSession] = useState<SavedJigsawSession | null>(null);
  const [sessionThemeId, setSessionThemeId] = useState<string | null>(null);
  const startedAt = useRef<number | null>(null);
  const completedRef = useRef(false);
  const restoreCheckedRef = useRef(false);
  const autoStartedGameIdRef = useRef<number | null>(null);
  const autoStartedDailyDateRef = useRef<string | null>(null);
  const autoStartedPlayRef = useRef(false);
  const gameIdRef = useRef<number | null>(null);
  const activeGameProgressRef = useRef({ elapsed: 0, moves: 0 });
  const lastProgressSyncRef = useRef({ gameId: null as number | null, elapsed: 0, moves: 0 });
  const referencePeeksUsedRef = useRef(0);
  const revealedPieceNumbersRef = useRef<number[]>([]);
  const referencePeekTimeoutRef = useRef<number | null>(null);
  const pendingCompletion = useRef<{ elapsedSeconds: number; moves: number; tipsUsed: number } | null>(null);
  const puzzleThemeId = sessionThemeId ?? availableThemeId;
  const themeLength = getTheme(puzzleThemeId as never).symbols.length;
  const resultImageSrc = useThemeImageSrc(puzzleThemeId, result?.imageKey ?? config.imageKey);
  const tileCount = config.gridSize * config.gridSize;
  const isSolved = board.length > 0 && board.every((piece, index) => piece === index);

  const clearReferencePeekTimer = useCallback(() => {
    if (referencePeekTimeoutRef.current !== null) {
      window.clearTimeout(referencePeekTimeoutRef.current);
      referencePeekTimeoutRef.current = null;
    }
  }, []);

  const openCluePreview = () => {
    if (
      referencePeeksUsedRef.current >= JIGSAW_MAX_REFERENCE_PEEKS ||
      referencePeekTimeoutRef.current !== null
    ) return;
    soundsRef.current.click();
    clearReferencePeekTimer();
    const nextPeeksUsed = referencePeeksUsedRef.current + 1;
    referencePeeksUsedRef.current = nextPeeksUsed;
    setReferencePeeksUsed(nextPeeksUsed);
    setClueOpen(true);
    referencePeekTimeoutRef.current = window.setTimeout(() => {
      referencePeekTimeoutRef.current = null;
      setClueOpen(false);
    }, REFERENCE_PEEK_DURATION_MS);
  };

  const closeCluePreview = () => {
    clearReferencePeekTimer();
    setClueOpen(false);
  };

  useEffect(() => () => clearReferencePeekTimer(), [clearReferencePeekTimer]);

  useEffect(() => {
    if (config.dailyDate || (Number.isInteger(requestedGameId) && requestedGameId > 0)) return;
    if (!availableSizes.includes(config.gridSize)) setConfig((current) => ({ ...current, gridSize: availableSizes[0] ?? 2 }));
  }, [gameMode, config.dailyDate, config.gridSize, requestedGameId, availableSizes]);

  useEffect(() => {
    if (phase !== "playing") return;
    const timer = window.setInterval(() => {
      if (startedAt.current !== null) setElapsed(Math.floor((Date.now() - startedAt.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "complete" || !challengeId) { setChallengeResult(null); return; }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const detail = await customFetch<JigsawChallengeResult>(`/api/jigsaw-challenges/${challengeId}`);
        if (cancelled) return;
        setChallengeResult(detail);
        if (detail.status !== "completed") timer = setTimeout(refresh, 5000);
      } catch { if (!cancelled) timer = setTimeout(refresh, 5000); }
    };
    void refresh();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [challengeId, phase]);

  const pointsFor = useCallback((seconds: number, moveCount: number, tipsUsed: number) =>
    calculateJigsawPoints(config.gridSize, seconds, moveCount, tipsUsed),
  [config.gridSize]);

  const submitCompletion = useCallback((id: number, elapsedSeconds: number, moveCount: number, tipsUsed: number) => {
    void customFetch<{ id: number; points: number; xpEarned: number; gemsEarned: number; tipsUsed: number; isPersonalBest?: boolean; completedAt: string }>(
      `/api/jigsaw-games/${id}/complete`,
      { method: "POST", body: JSON.stringify({ elapsedSeconds, moves: moveCount, tipsUsed }) },
    ).then((server) => {
      setResult((current) => current ? { ...current, ...server } : current);
      if (profileId) {
        queryClient.invalidateQueries({ queryKey: [`/api/profiles/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/stats/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/achievements/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/jigsaw-daily-challenge/status/${profileId}`] });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/jigsaw-games/leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/jigsaw-daily-challenge/leaderboard"] });
      pendingCompletion.current = null;
    }).catch(() => undefined);
  }, [profileId, queryClient]);

  const saveJigsawProgress = useCallback((gameId: number, elapsedSeconds: number, moveCount: number) => {
    if (elapsedSeconds <= 0 && moveCount <= 0) return;
    void customFetch<{ id: number; saved: boolean }>(`/api/jigsaw-games/${gameId}/progress`, {
      method: "PATCH",
      body: JSON.stringify({ elapsedSeconds, moves: moveCount }),
    }).then(() => {
      if (profileId) queryClient.invalidateQueries({ queryKey: [`/api/stats/${profileId}`] });
    }).catch(() => undefined);
  }, [profileId, queryClient]);

  const syncJigsawProgress = useCallback((elapsedSeconds: number, moveCount: number) => {
    const gameId = gameIdRef.current;
    if (!gameId || (elapsedSeconds <= 0 && moveCount <= 0)) return;

    const lastSync = lastProgressSyncRef.current;
    if (
      lastSync.gameId === gameId &&
      moveCount <= lastSync.moves &&
      elapsedSeconds - lastSync.elapsed < 5
    ) return;

    lastProgressSyncRef.current = { gameId, elapsed: elapsedSeconds, moves: moveCount };
    saveJigsawProgress(gameId, elapsedSeconds, moveCount);
  }, [saveJigsawProgress]);

  useEffect(() => {
    activeGameProgressRef.current.elapsed = elapsed;
    activeGameProgressRef.current.moves = moves;
    if (phase === "playing") syncJigsawProgress(elapsed, moves);
  }, [elapsed, moves, phase, syncJigsawProgress]);

  const startGame = useCallback((
    linkedGameId?: number,
    linkedChallenge?: { challengeId: number; shareToken: string },
    resetReferencePeeks = true,
    gameConfig: Config = config,
    forceNewGame = false,
    nextThemeId: string = themeId,
  ) => {
    soundsRef.current.click();
    clearReferencePeekTimer();
    const gameProgress = { elapsed: 0, moves: 0 };
    activeGameProgressRef.current = gameProgress;
    lastProgressSyncRef.current = { gameId: null, elapsed: 0, moves: 0 };
    const pieces = shuffledTiles(gameConfig.gridSize * gameConfig.gridSize);
    setConfig(gameConfig);
    setBoard(Array(gameConfig.gridSize * gameConfig.gridSize).fill(null));
    setTray(pieces);
    setSelected(null);
    setMoves(0);
    setElapsed(0);
    setResult(null);
    gameIdRef.current = linkedGameId ?? (!forceNewGame && Number.isInteger(requestedGameId) && requestedGameId > 0 ? requestedGameId : null);
    pendingCompletion.current = null;
    if (linkedChallenge) {
      setChallengeId(linkedChallenge.challengeId);
      setShareToken(linkedChallenge.shareToken);
    }
    if (resetReferencePeeks) {
      referencePeeksUsedRef.current = 0;
      setReferencePeeksUsed(0);
      revealedPieceNumbersRef.current = [];
      setRevealedPieceNumbers([]);
    }
    setClueOpen(false);
    if (forceNewGame) {
      setChallengeId(null);
      setShareToken(null);
    }
    completedRef.current = false;
    startedAt.current = Date.now();
    setSessionThemeId(nextThemeId);
    setPhase("playing");

    const nextParams = new URLSearchParams({
      gridSize: String(gameConfig.gridSize),
      level: String(gameConfig.level),
      imageKey: String(gameConfig.imageKey),
      play: "1",
    });
    if (gameConfig.dailyDate) nextParams.set("dailyDate", gameConfig.dailyDate);
    if (gameIdRef.current) nextParams.set("gameId", String(gameIdRef.current));
    const nextChallengeId = linkedChallenge?.challengeId ?? (forceNewGame ? null : challengeId);
    const nextShareToken = linkedChallenge?.shareToken ?? (forceNewGame ? null : shareToken);
    if (nextChallengeId !== null) nextParams.set("challengeId", String(nextChallengeId));
    if (nextShareToken) nextParams.set("shareToken", nextShareToken);
    setLocation(`/jigsaw?${nextParams.toString()}`);

    if (gameIdRef.current) return;
    const body = {
      ...(profileId ? { profileId } : {}),
      gridSize: gameConfig.gridSize,
      level: gameConfig.level,
      imageKey: gameConfig.imageKey,
      ...(gameConfig.dailyDate ? { dailyDate: gameConfig.dailyDate } : {}),
    };
    void customFetch<{ id: number }>("/api/jigsaw-games", { method: "POST", body: JSON.stringify(body) })
      .then((session) => {
        if (activeGameProgressRef.current !== gameProgress) {
          saveJigsawProgress(session.id, gameProgress.elapsed, gameProgress.moves);
          return;
        }
        gameIdRef.current = session.id;
        syncJigsawProgress(gameProgress.elapsed, gameProgress.moves);
        if (pendingCompletion.current) submitCompletion(session.id, pendingCompletion.current.elapsedSeconds, pendingCompletion.current.moves, pendingCompletion.current.tipsUsed);
      })
      .catch(() => undefined);
  }, [challengeId, clearReferencePeekTimer, config, profileId, requestedGameId, saveJigsawProgress, setLocation, shareToken, submitCompletion, syncJigsawProgress, themeId]);

  const startNewGameWithOptions = (changes: Partial<Config>, nextThemeId: string = themeId) => {
    const nextConfig = { ...config, ...changes, dailyDate: undefined };
    if (
      nextConfig.gridSize === config.gridSize &&
      nextConfig.level === config.level &&
      nextConfig.imageKey === config.imageKey
    ) {
      setIsOptionsOpen(false);
      return;
    }
    setIsOptionsOpen(false);
    syncJigsawProgress(elapsed, moves);
    startGame(undefined, undefined, true, nextConfig, true, nextThemeId);
  };

  const restoreSession = useCallback((session: SavedJigsawSession) => {
    clearReferencePeekTimer();
    setConfig({
      gridSize: session.gridSize,
      level: session.level,
      imageKey: session.imageKey,
      dailyDate: session.dailyDate,
    });
    setBoard(session.board);
    setTray(session.tray);
    setSelected(null);
    setDragged(null);
    setMoves(session.moves);
    setElapsed(session.elapsed);
    activeGameProgressRef.current = { elapsed: session.elapsed, moves: session.moves };
    referencePeeksUsedRef.current = session.referencePeeksUsed;
    setReferencePeeksUsed(session.referencePeeksUsed);
    revealedPieceNumbersRef.current = session.revealedPieceNumbers;
    setRevealedPieceNumbers(session.revealedPieceNumbers);
    setClueOpen(false);
    setResult(null);
    setChallengeId(session.challengeId);
    setShareToken(session.shareToken);
    setSessionThemeId(session.themeId);
    setSavedSession(session);
    gameIdRef.current = session.gameId;
    pendingCompletion.current = null;
    completedRef.current = false;
    startedAt.current = Date.now() - session.elapsed * 1000;
    const resumeParams = new URLSearchParams({
      gridSize: String(session.gridSize),
      level: String(session.level),
      imageKey: String(session.imageKey),
      play: "1",
    });
    if (session.dailyDate) resumeParams.set("dailyDate", session.dailyDate);
    if (session.gameId) resumeParams.set("gameId", String(session.gameId));
    if (session.challengeId !== null) resumeParams.set("challengeId", String(session.challengeId));
    if (session.shareToken) resumeParams.set("shareToken", session.shareToken);
    setLocation(`/jigsaw?${resumeParams.toString()}`);
    setPhase("playing");
    toast.info("Resuming your Jigsaw puzzle…", { duration: 2500 });
  }, [clearReferencePeekTimer, setLocation]);

  useEffect(() => {
    if (restoreCheckedRef.current) return;
    restoreCheckedRef.current = true;

    let session: SavedJigsawSession | null = null;
    try {
      session = parseSavedJigsawSession(localStorage.getItem(JIGSAW_SESSION_STORAGE_KEY));
      if (!session) localStorage.removeItem(JIGSAW_SESSION_STORAGE_KEY);
    } catch {
      session = null;
    }
    setSavedSession(session);

    if (Number.isInteger(requestedGameId) && requestedGameId > 0) {
      if (session?.gameId === requestedGameId) {
        restoreSession(session);
      } else {
        autoStartedGameIdRef.current = requestedGameId;
        startGame(requestedGameId);
      }
      return;
    }

    if (params.get("dailyDate")) return;
    if (params.get("play") === "1") {
      setSavedSession(null);
      return;
    }

    const requestedSize = Number(params.get("gridSize") ?? params.get("size"));
    if (session && Number.isInteger(requestedSize) && requestedSize > 0 && requestedSize !== session.gridSize) {
      try {
        localStorage.removeItem(JIGSAW_SESSION_STORAGE_KEY);
      } catch {}
      setSavedSession(null);
      return;
    }

    if (session) restoreSession(session);
  }, [params, requestedGameId, restoreSession, startGame]);

  useEffect(() => {
    if (
      !Number.isInteger(requestedGameId) ||
      requestedGameId <= 0 ||
      phase !== "setup" ||
      autoStartedGameIdRef.current === requestedGameId
    ) return;
    autoStartedGameIdRef.current = requestedGameId;
    startGame(requestedGameId);
  }, [phase, requestedGameId, startGame]);

  useEffect(() => {
    if (
      !shouldStartDailyChallenge ||
      !requestedDailyDate ||
      (Number.isInteger(requestedGameId) && requestedGameId > 0) ||
      phase !== "setup" ||
      autoStartedDailyDateRef.current === requestedDailyDate
    ) return;
    autoStartedDailyDateRef.current = requestedDailyDate;
    startGame();
  }, [phase, requestedDailyDate, requestedGameId, shouldStartDailyChallenge, startGame]);

  useEffect(() => {
    if (!shouldAutoStartGame || phase !== "setup" || autoStartedPlayRef.current) return;
    autoStartedPlayRef.current = true;
    startGame();
  }, [phase, shouldAutoStartGame, startGame]);

  useEffect(() => {
    if (phase !== "playing" || board.length !== tileCount) return;
    const session: SavedJigsawSession = {
      gridSize: config.gridSize,
      level: config.level,
      imageKey: config.imageKey,
      themeId: puzzleThemeId,
      board,
      tray,
      moves,
      elapsed,
      showReference: false,
      referencePeeksUsed,
      revealedPieceNumbers,
      gameId: gameIdRef.current,
      challengeId,
      shareToken,
      dailyDate: config.dailyDate,
      savedAt: Date.now(),
    };
    setSavedSession(session);
    try {
      localStorage.setItem(JIGSAW_SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {}
  }, [board, challengeId, config, elapsed, moves, phase, puzzleThemeId, referencePeeksUsed, revealedPieceNumbers, shareToken, tileCount, tray]);

  const finishGame = useCallback((finalElapsed: number, finalMoves: number) => {
    if (completedRef.current) return;
    soundsRef.current.complete();
    clearReferencePeekTimer();
    completedRef.current = true;
    const tipsUsed = revealedPieceNumbersRef.current.length + referencePeeksUsedRef.current;
    const offline: Result = {
      points: pointsFor(finalElapsed, finalMoves, tipsUsed),
      xpEarned: getJigsawXpEarned(config.gridSize),
      gemsEarned: getJigsawGemsEarned(config.gridSize),
      elapsedSeconds: finalElapsed, moves: finalMoves, tipsUsed, gridSize: config.gridSize, level: config.level, imageKey: config.imageKey,
    };
    setResult(offline);
    setPhase("complete");
    setSavedSession(null);
    try {
      localStorage.removeItem(JIGSAW_SESSION_STORAGE_KEY);
    } catch {}
    if (profileId) {
      window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
    }
    pendingCompletion.current = { elapsedSeconds: finalElapsed, moves: finalMoves, tipsUsed };
    if (gameIdRef.current) submitCompletion(gameIdRef.current, finalElapsed, finalMoves, tipsUsed);
  }, [clearReferencePeekTimer, config, pointsFor, profileId, submitCompletion]);

  const placePiece = useCallback((source: { piece: number; from: "tray" | "board"; slot?: number }, targetSlot: number) => {
    setBoard((current) => {
      const next = [...current];
      const displaced = next[targetSlot];
      if (source.from === "board" && source.slot !== undefined) {
        const sourceSlot = source.slot;
        const targetPiece = next[targetSlot];
        next[targetSlot] = source.piece;
        next[sourceSlot] = targetPiece;
        if (targetSlot !== sourceSlot) setMoves((value) => value + 1);
        return next;
      }
      next[targetSlot] = source.piece;
      setTray((currentTray) => {
        const remaining = currentTray.filter((piece) => piece !== source.piece);
        if (displaced !== null && displaced !== undefined) remaining.push(displaced);
        return remaining;
      });
      setMoves((value) => value + 1);
      return next;
    });
    if (source.from === "tray") soundsRef.current.place();
    else soundsRef.current.click();
    setSelected(null);
  }, []);

  useEffect(() => {
    if (phase === "playing" && isSolved) finishGame(elapsed, moves);
  }, [phase, isSolved, elapsed, moves, finishGame]);

  const chooseSlot = (slot: number) => {
    const existingPiece = board[slot];
    if (!selected) {
      if (existingPiece !== null && existingPiece !== undefined) {
        setSelected({ piece: existingPiece, from: "board", slot });
        soundsRef.current.click();
      }
      return;
    }
    if (selected.from === "board" && selected.slot === slot) {
      setSelected(null);
      soundsRef.current.click();
      return;
    }
    placePiece(selected, slot);
  };

  const handleShare = async () => {
    if (!result) return;
    // The invite link names the challenger, so only share it when the current
    // player created the challenge — an invitee's shareToken belongs to the
    // opponent's challenge and would show the other user's name.
    let inviteToken: string | null = null;
    if (shareToken) {
      const detail = await customFetch<JigsawChallengeResult>(
        `/api/jigsaw-challenges/invite/${encodeURIComponent(shareToken)}`,
      ).catch(() => null);
      if (detail?.challengerId === profileId) inviteToken = shareToken;
    }
    const url = appShareUrlForPath(inviteToken ? `/jigsaw-invite/${inviteToken}` : "/jigsaw");
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const lines = [
      `🧩 Finished a ${jigsawSizeLabel(result.gridSize)} picture puzzle.`,
      `🔄 ${result.moves} moves · 💡 ${result.tipsUsed} assists · ⏱ ${formatTime(result.elapsedSeconds)}`,
      `+${result.points.toLocaleString()} points · +${result.xpEarned} XP · +${result.gemsEarned} gems`,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ];
    try {
      const shareResult = await shareOrDownloadShareCard({
        title: "Jigsaw puzzle complete",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#d7804d",
        filename: "jigsaw-result.png",
        imageUrl: resultImageSrc ?? undefined,
      });
      if (shareResult === "downloaded") toast.success("Result card downloaded.");
    } catch {
      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        toast.success("Puzzle result copied.");
      } catch {
        toast.error("Sharing is not available right now.");
      }
    }
  };

  const exitToSetup = () => {
    clearReferencePeekTimer();
    setPhase("setup");
    setSelected(null);
    setDragged(null);
    setConfig((current) => ({ ...current, dailyDate: undefined }));
    setLocation("/jigsaw");
  };

  const infoDialogs = (
    <>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Scroll className="h-5 w-5 text-amber-600" /> Rules
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Rebuild the complete picture by placing each shuffled tile in its original board position.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a board from 2×2 to 5×5; each square is one picture tile.",
              "Move tiles from the loose-piece tray onto the matching board positions.",
              "A tile placed on an occupied position sends the displaced tile back to the tray; board tiles can be swapped.",
              "Finish when every tile is in its correct position and the full image is restored.",
              "Tap the clue button to preview the picture for five seconds — up to three times per game.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-xs font-bold text-amber-700 dark:text-amber-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Ranked points use the unified level model: board size sets the level base, scaled by effort and par time, then a 0.60×–1.20× curve where speed and move efficiency each add at most 10%. Each clue preview or piece tip costs 10% (floor 50%). An incomplete board scores 25% × piece progress (0 with none), with a 10-point floor for any positive score. Wins award XP and gems based on board size.</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-amber-600" /> Controls
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Mouse / Touch</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Tap or click a loose piece", "Select it"],
                ["Tap or click a board position", "Place the selected piece"],
                ["Drag a tile", "Move it to a board position"],
                ["Clue button", "Preview the picture for 5 seconds (3 uses)"],
                ["Restart", "Shuffle and restart this puzzle"],
              ].map(([action, result]) => (
                <div key={action} className="flex justify-between gap-4">
                  <span>{action}</span>
                  <span className="text-right font-medium text-foreground">{result}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="border-t pt-3 text-muted-foreground">You can also select a tile already on the board, then select another position to swap them.</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={infoModal === "backstory"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto overscroll-contain">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-amber-600" /> Backstory
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Picture puzzles are often traced to 18th-century “dissected maps.” English mapmaker John Spilsbury is commonly credited with making early examples around the 1760s by mounting maps on wood and cutting them into pieces for geography lessons.
          </p>
          <p>
            Those teaching tools inspired a pastime: assemble the pieces to recover the map or picture. As printing and manufacturing changed, puzzles became available in many subjects and difficulty levels, from familiar scenes to intricate designs.
          </p>
          <p>
            This digital Jigsaw keeps the same picture-reconstruction idea in a square-tile format. The pieces begin shuffled in a tray; your task is to place each image fragment back where it belongs.
          </p>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );

  if (phase === "setup") {
    return (
      <main className="mx-auto flex min-h-0 w-full min-w-0 max-w-lg md:max-w-2xl lg:max-w-6xl flex-col gap-4 px-3 pb-6 pt-3 text-foreground sm:gap-5 sm:px-5 sm:pt-4">
        {/* Top bar */}
        <GamePageHeader
          title="Jigsaw Puzzle"
          subtitle={profile ? `Welcome back, ${profile.username}` : null}
          backLabel="Home"
          onBack={() => setLocation("/")}
          gameId="jigsaw"
          className="border-amber-200/80 bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 shadow-amber-500/10 dark:border-amber-800/60 dark:from-amber-950/60 dark:via-card dark:to-yellow-950/60"
          onHelp={() => setInfoModal("rules")}
        />

        {/* Resume session */}
        {savedSession && !config.dailyDate && (
          <button
            type="button"
            onClick={() => restoreSession(savedSession)}
            data-testid="button-resume-jigsaw"
            className="w-full flex items-center gap-3 rounded-xl border-2 border-amber-300/60 bg-card px-4 py-2.5 text-left hover:bg-muted transition-all"
          >
            <RotateCcw className="w-4 h-4 text-amber-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                Resume Jigsaw
              </span>
              <span className="text-xs text-muted-foreground ml-2">
                {jigsawSizeLabel(savedSession.gridSize)} · {savedSession.moves} moves · {formatTime(savedSession.elapsed)}
              </span>
            </div>
            <span className="text-amber-500 text-sm shrink-0">→</span>
          </button>
        )}

        {/* Hero card — board size + picture pickers, same pattern as other games */}
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="relative isolate overflow-hidden rounded-2xl border-2 border-amber-200/80 bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 p-3 shadow-xl shadow-amber-500/10 dark:border-amber-800/50 dark:from-amber-950/70 dark:via-orange-950/65 dark:to-yellow-950/70 sm:p-5">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -left-8 h-28 w-28 rounded-full bg-amber-300/35 blur-2xl dark:bg-amber-400/15" />
          <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-amber-200/70 bg-white/65 px-3 py-3 dark:border-amber-800/50 dark:bg-slate-950/20 sm:flex">
            <GameCover game="jigsaw" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
            <div className="min-w-0 flex-1">
              <h2 className="font-serif text-lg font-bold">Choose your puzzle</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">Pick a board size and picture, then start placing pieces.</p>
            </div>
          </div>
          <div className="relative z-10 space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-300">Board Size</p>
              <div className={`relative z-10 grid gap-2 ${availableSizes.length <= 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"}`}>
                {availableSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => startGame(undefined, undefined, true, { ...config, gridSize: size, dailyDate: undefined }, true)}
                    data-testid={`select-grid-${size}`}
                    className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50 p-2 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md active:scale-[0.98] sm:p-3 dark:border-amber-800/60 dark:from-amber-950/45 dark:to-orange-950/40"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-500/10 text-amber-600 group-hover:bg-amber-500/20 sm:h-9 sm:w-9"><LevelTierIcon label={JIGSAW_SIZE_NAMES[size]} /></span>
                    <span className="text-sm font-bold leading-tight">{JIGSAW_SIZE_NAMES[size]}</span>
                    <span className="text-[10px] leading-tight text-muted-foreground">{size}×{size} · {size * size} pieces</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-300">Picture</p>
                <select value={availableThemeId} onChange={(event) => { const nextThemeId = event.target.value; setThemeId(nextThemeId); setConfig((old) => ({ ...old, imageKey: 1 })); }} aria-label="Jigsaw image set" className="h-9 max-w-[60%] rounded-lg border border-amber-200 bg-background px-2 text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-amber-400 dark:border-amber-800">
                  {imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
                </select>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {Array.from({ length: themeLength }, (_, index) => index + 1).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setConfig((old) => ({ ...old, imageKey: key }))}
                    aria-label={`Choose picture ${key}`}
                    aria-pressed={config.imageKey === key}
                    data-testid={`select-image-${key}`}
                    className={[
                      'h-10 w-10 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-12 sm:w-12',
                      config.imageKey === key ? 'border-amber-600 bg-amber-600 text-white' : 'border-border bg-background hover:border-amber-400 text-muted-foreground',
                    ].join(' ')}
                  >
                    <ReferenceImage themeId={themeId} imageKey={key} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-4 sm:gap-5">

        {/* Quick links — Stats & Leaderboard */}
        <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
          <Link
            href="/profile?tab=jigsaw"
            className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-amber-300 hover:bg-muted/50"
          >
            <BarChart2 className="h-5 w-5 shrink-0 text-amber-600" />
            <span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Wins &amp; best times</span></span>
          </Link>
          <Link
            href="/leaderboard/jigsaw"
            className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-amber-300 hover:bg-muted/50"
          >
            <Trophy className="h-5 w-5 shrink-0 text-amber-600" />
            <span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top puzzle times</span></span>
          </Link>
        </div>

        {/* Daily challenge banner */}
        <Link
          href="/jigsaw-challenge"
          data-testid="link-daily-jigsaw"
          className="flex w-full items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-orange-100 dark:border-orange-800/40 dark:bg-orange-950/40 dark:hover:bg-orange-950/30"
        >
          <span className="text-lg leading-none"><Flame size={18} className="text-orange-500" /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Challenge</span><span className="block text-xs text-muted-foreground">Same picture &amp; board for everyone each day</span></span>
          <span className="text-orange-500">→</span>
        </Link>

        <ChallengeFriendButton
          gameType="jigsaw"
          gameMode={gameMode}
          profileId={profileId}
          settings={{ jigsawGridSize: config.gridSize, jigsawImageKey: config.imageKey }}
        />

        {/* Info links */}
        <div className="home-info-links flex items-center justify-center gap-6 lg:gap-3 rounded-xl border border-border bg-card px-4 py-2.5">
          <button onClick={() => setInfoModal("rules")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><BookOpen className="h-3.5 w-3.5" /> Rules</button>
          <span className="text-border">·</span>
          <button onClick={() => setInfoModal("controls")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Keyboard className="h-3.5 w-3.5" /> Controls</button>
          <span className="text-border">·</span>
          <button onClick={() => setInfoModal("backstory")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Scroll className="h-3.5 w-3.5" /> Backstory</button>
        </div>

        </div>
        </div>
        <MobileContentDisclosure
          id="jigsaw-guidance"
          title="More about Jigsaw puzzles"
          className="rounded-2xl border border-amber-400/25 bg-card p-5 sm:p-6"
        >
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-serif font-bold text-foreground">How to solve picture puzzles</h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                Each tile is a square crop from the finished picture. Rebuild the image by placing every tile in its original board position. Look for distinctive colors, shapes, and neighboring details, then use the picture clue whenever you need a quick reminder.
              </p>
            </div>
            <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
              <article>
                <h3 className="font-semibold text-foreground">Choose a comfortable board</h3>
                <p className="mt-1">
                  A 2×2 board has 4 pieces, 3×3 has 9, 4×4 has 16, and 5×5 has 25. Starter mode offers 2×2 and 3×3, Game Master mode offers 4×4 and 5×5, and default 4 All mode offers every size. Smaller boards are a quick way to learn the placement flow; larger boards ask you to compare more details at once.
                </p>
              </article>
              <article>
                <h3 className="font-semibold text-foreground">Use the picture clue</h3>
                <p className="mt-1">
                  Tap the clue button in the top bar to pop open the full picture for five seconds — up to three times per game. Clues and piece-number tips both count as assists and reduce your score.
                </p>
              </article>
              <article>
                <h3 className="font-semibold text-foreground">Place and rearrange</h3>
                <p className="mt-1">
                  Select a loose piece and its board position, or drag the piece into place. If a board tile is already there, placing another tile sends the displaced piece back to the tray; board tiles can also be swapped.
                </p>
              </article>
              <article>
                <h3 className="font-semibold text-foreground">Build a personal best</h3>
                <p className="mt-1">
                  Board size sets the base score. Faster times add a bonus, while extra moves and used assists reduce it. Finishing earns XP and gems based on board size.
                </p>
              </article>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                <Hash size={10} /> Spatial reasoning
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                <Timer size={10} /> Time-based scoring
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                <Trophy size={10} /> Daily challenges
              </span>
            </div>
            <Link
              href="/guides/#jigsaw-guide-title"
              className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              Read the full Jigsaw guide
            </Link>
          </section>
        </MobileContentDisclosure>

            {infoDialogs}
      </main>
    );
  }

  if (phase === "complete" && result) {
    const startWithResultOptions = (changes: Partial<Config> = {}, nextThemeId: string = themeId) => {
      const nextConfig: Config = {
        ...config,
        gridSize: result.gridSize,
        level: result.level,
        imageKey: result.imageKey,
        dailyDate: undefined,
        ...changes,
      };
      startGame(undefined, undefined, true, nextConfig, true, nextThemeId);
    };

    return (
      <main className="mx-auto min-h-0 w-full max-w-lg px-3 pb-6 pt-3 text-foreground animate-in fade-in duration-500 sm:px-5 sm:pt-5">
        <Confetti />
        <GamePageHeader
          title="Jigsaw Puzzle"
          subtitle={profile ? `Welcome back, ${profile.username}` : `${jigsawSizeLabel(result.gridSize)} · ${result.gridSize * result.gridSize} pieces`}
          backLabel="Home"
          onBack={exitToSetup}
          gameId="jigsaw"
          backTestId="link-exit-jigsaw"
          className="border-amber-200/80 bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 shadow-amber-500/10 dark:border-amber-800/60 dark:from-amber-950/60 dark:via-card dark:to-yellow-950/60"
          onHelp={() => setInfoModal("rules")}
        />
        <section className="relative overflow-hidden rounded-2xl bg-primary p-3 text-center text-primary-foreground shadow-lg sm:p-5">
          <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 hidden h-40 w-40 rounded-full border border-white/15 sm:block" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 hidden h-40 w-40 rounded-full border border-white/10 sm:block" />
          <div className="relative z-10 space-y-1.5 sm:space-y-2">
            <h1 className="font-serif text-xl font-bold leading-tight sm:text-3xl">Every piece, in place!</h1>
            <p className="text-xs text-primary-foreground/80">{jigsawSizeLabel(result.gridSize)} · {formatTime(result.elapsedSeconds)} · {result.moves} moves · {result.tipsUsed} assists</p>
            {config.dailyDate && <p className="text-xs font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
            <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-1 text-sm font-black sm:text-base" data-testid="result-rewards">
              <span data-testid="result-points">+{result.points.toLocaleString()} pts</span>
              <span>+{result.xpEarned} XP</span>
              <span>+{result.gemsEarned} 💎</span>
            </p>
            <button type="button" onClick={() => void handleShare()} data-testid="button-share-result" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/30">
              <Share2 size={16} /> Share your result
            </button>
          </div>
        </section>

        {result.isPersonalBest && (
          <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-yellow-300/60 bg-card px-4 py-2.5">
            <span className="text-lg">🏆</span>
            <span className="text-sm font-bold text-yellow-700 dark:text-yellow-400">New Personal Best!</span>
          </div>
        )}

        <section className="mt-4 min-w-0 space-y-2 overflow-hidden rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
          <button type="button" onClick={() => startWithResultOptions()} data-testid="button-play-again" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition hover:opacity-90">
            <RotateCcw size={16} /> Play again ({jigsawSizeLabel(result.gridSize)})
          </button>
          <AchievementUnlockInline />
          {config.dailyDate && <DailyChallengePlayNav dailyDate={config.dailyDate} endpoint="/api/jigsaw-daily-challenge" hrefFor={(c) => `/jigsaw?gridSize=${c.gridSize}&level=${c.level}&imageKey=${c.imageKey}&dailyDate=${c.date}&start=1`} />}
          <div className="min-w-0 space-y-4 rounded-xl border border-border bg-background p-3 sm:p-4">
            <div>
              <h2 className="text-center text-sm font-bold">Choose your next Jigsaw</h2>
              <p className="mt-1 text-center text-xs text-muted-foreground">Tap any option to start. Your other selections stay the same.</p>
            </div>
            <fieldset className="min-w-0">
              <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Board size</legend>
              <div className="grid grid-cols-2 gap-2">
                {availableSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => startWithResultOptions({ gridSize: size })}
                    aria-label={`Start a ${jigsawSizeLabel(size)} Jigsaw`}
                    aria-pressed={result.gridSize === size}
                    data-testid={`result-select-grid-${size}`}
                    className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${result.gridSize === size ? "border-amber-500 bg-amber-50 dark:bg-amber-950/30" : "border-border hover:border-amber-300 hover:bg-amber-50/60 dark:hover:bg-amber-950/20"}`}
                  >
                    <span className="block text-sm font-bold">{JIGSAW_SIZE_NAMES[size]}{result.gridSize === size ? " · Current" : ""}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{size}×{size} · {size * size} pieces</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="min-w-0">
              <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Image set</legend>
              <select value={availableThemeId} onChange={(event) => { const nextThemeId = event.target.value; setThemeId(nextThemeId); startWithResultOptions({ imageKey: 1 }, nextThemeId); }} aria-label="Jigsaw image set" className="h-10 w-full rounded-lg border border-amber-200 bg-background px-3 text-sm font-semibold text-foreground outline-none focus:ring-2 focus:ring-amber-400 dark:border-amber-800">
                {imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
              </select>
            </fieldset>

            <fieldset className="min-w-0">
              <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Picture</legend>
              <div className="flex w-full min-w-0 max-w-full snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-2">
                {Array.from({ length: themeLength }, (_, index) => index + 1).map((imageKey) => (
                  <button
                    key={imageKey}
                    type="button"
                    onClick={() => startWithResultOptions({ imageKey })}
                    aria-label={`Start with picture ${imageKey}`}
                    aria-pressed={result.imageKey === imageKey}
                    data-testid={`result-select-image-${imageKey}`}
                    className={`relative h-12 w-12 shrink-0 snap-start overflow-hidden rounded-lg border-2 transition ${result.imageKey === imageKey ? "border-amber-600 ring-2 ring-amber-500/30" : "border-border hover:border-amber-400"}`}
                  >
                    <ReferenceImage themeId={themeId} imageKey={imageKey} className="h-full w-full object-cover" />
                    {result.imageKey === imageKey && <span className="absolute inset-0 grid place-items-center bg-black/25 text-white"><Check size={18} /></span>}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
          <div className="mt-4 flex flex-col items-center gap-2 text-center">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary"><Sparkles size={22} /></div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-muted-foreground">{config.dailyDate ? "Daily Jigsaw challenge complete" : "Picture complete"}</p>
            <div className="aspect-square w-full max-w-[180px] overflow-hidden rounded-xl border-4 border-background shadow-md">
              <ReferenceImage themeId={puzzleThemeId} imageKey={result.imageKey} className="h-full w-full object-cover" />
            </div>
          </div>
          {!config.dailyDate && !hasLinkedChallenge && <Link href="/jigsaw-challenge" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-primary/30 bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition hover:border-primary"><CalendarDays size={16} /> Try today&apos;s daily challenge</Link>}
          <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 sm:grid-cols-4">
            <Button variant="ghost" size="sm" className="justify-start gap-1.5" onClick={() => setLocation("/jigsaw")}><LayoutGrid className="h-4 w-4" /> Game home</Button>
            <Button variant="ghost" size="sm" className="justify-start gap-1.5" onClick={() => setLocation("/leaderboard/jigsaw")}><Trophy className="h-4 w-4" /> Leaderboard</Button>
            <Button variant="ghost" size="sm" className="justify-start gap-1.5" onClick={() => setLocation("/profile?tab=jigsaw")}><BarChart2 className="h-4 w-4" /> My stats</Button>
            <Button variant="ghost" size="sm" className="justify-start gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4" /> Home</Button>
          </div>
        </section>

        {hasLinkedChallenge && <section className="mt-3 rounded-xl border border-primary/25 bg-card p-4 text-center" aria-live="polite">
          <h2 className="font-bold">Challenge result</h2>
          {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You completed the puzzle in {formatTime(result.elapsedSeconds)} and earned {result.points.toLocaleString()} points. Waiting for your opponent to finish…</p> : (() => {
            const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
            const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
            const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
            const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
            return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent ?? "Opponent"}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">Completed in {formatTime(result.elapsedSeconds)} · {challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent ?? "Your opponent"} earned 10 bonus gems.`}</p></>;
          })()}
        </section>}

        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            { icon: Timer, label: "Time", value: formatTime(result.elapsedSeconds) },
            { icon: Move, label: "Moves", value: result.moves.toString() },
            { icon: Trophy, label: "Points", value: result.points.toLocaleString() },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center">
              <Icon className="mx-auto h-4 w-4 text-primary" />
              <p className="text-lg font-black tabular-nums sm:text-xl">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>

        <section className="mt-3 flex items-center justify-center gap-6 rounded-xl border-2 border-primary/20 bg-card p-4">
          <div className="flex items-center gap-2"><Zap className="h-5 w-5 text-yellow-500" /><span className="font-black text-lg">+{result.xpEarned} XP</span></div>
          <div className="flex items-center gap-2"><Gem className="h-5 w-5 text-cyan-500" /><span className="font-black text-lg">+{result.gemsEarned} 💎</span></div>
        </section>

            {infoDialogs}
      </main>
    );
  }

  const hintablePieces = [
    ...tray,
    ...board.flatMap((piece, slot) => piece !== null && piece !== slot ? [piece] : []),
  ].filter((piece) => !revealedPieceNumbers.includes(piece));
  const revealPieceNumber = (earnedExtraTip = false) => {
    if (!earnedExtraTip && revealedPieceNumbersRef.current.length >= JIGSAW_MAX_PIECE_NUMBER_HINTS) return;
    const availablePieces = [
      ...tray,
      ...board.flatMap((piece, slot) => piece !== null && piece !== slot ? [piece] : []),
    ].filter((piece) => !revealedPieceNumbersRef.current.includes(piece));
    if (availablePieces.length === 0) return;
    const piece = selected && availablePieces.includes(selected.piece) ? selected.piece : availablePieces[0];
    soundsRef.current.note();
    const nextRevealed = [...revealedPieceNumbersRef.current, piece];
    revealedPieceNumbersRef.current = nextRevealed;
    setRevealedPieceNumbers(nextRevealed);
  };
  const canEarnExtraTip =
    canShowRewardedTip &&
    revealedPieceNumbers.length >= JIGSAW_MAX_PIECE_NUMBER_HINTS &&
    hintablePieces.length > 0;
  const handleRewardedTip = () => {
    if (!canEarnExtraTip) return;
    void showAdForExtraTip(() => revealPieceNumber(true));
  };
  const dragStart = (source: { piece: number; from: "tray" | "board"; slot?: number }) => (event: DragEvent) => {
    setDragged(source);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(source.piece));
  };
  const dropOnSlot = (slot: number) => (event: DragEvent) => {
    event.preventDefault();
    const source = dragged;
    if (source) placePiece(source, slot);
    setDragged(null);
  };

  // Touch drag-and-drop: HTML5 drag events don't fire on mobile, so track
  // pointer events on tray pieces and resolve the drop target on release.
  const TOUCH_DRAG_THRESHOLD = 10;
  const handlePiecePointerDown = (source: { piece: number; from: "tray" | "board"; slot?: number }) => (event: ReactPointerEvent<HTMLElement>) => {
    suppressPieceClick.current = false;
    if (event.pointerType === "mouse") return;
    touchDrag.current = { source, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, dragging: false };
  };
  const handlePiecePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = touchDrag.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (!drag.dragging && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > TOUCH_DRAG_THRESHOLD) drag.dragging = true;
  };
  const handlePiecePointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = touchDrag.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    touchDrag.current = null;
    if (!drag.dragging) return;
    suppressPieceClick.current = true;
    const slotEl = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-testid^='board-slot-']");
    const slotMatch = slotEl?.getAttribute("data-testid")?.match(/^board-slot-(\d+)$/);
    if (slotMatch) placePiece(drag.source, Number(slotMatch[1]));
  };
  const handlePiecePointerCancel = (event: ReactPointerEvent<HTMLElement>) => {
    if (touchDrag.current?.pointerId === event.pointerId) touchDrag.current = null;
  };

  return (
    <main className="mx-auto min-h-0 w-full max-w-7xl px-2 pb-4 pt-2 text-foreground sm:px-4 sm:pt-3">
      <GamePageHeader
        title="Jigsaw Puzzle"
        subtitle={profile ? `Welcome back, ${profile.username}` : `${jigsawSizeLabel(config.gridSize)} · ${tileCount} pieces`}
        backLabel="Back"
        onBack={exitToSetup}
        gameId="jigsaw"
        backTestId="link-exit-jigsaw"
        className="border-amber-200/80 bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 shadow-amber-500/10 dark:border-amber-800/60 dark:from-amber-950/60 dark:via-card dark:to-yellow-950/60"
        onHelp={() => setInfoModal("rules")}
      />

      {/* Loose pieces tray — compact strip above the board */}
      <section className="mb-3 rounded-2xl border border-border bg-card px-3 py-2">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="text-[10px] font-bold uppercase tracking-[.18em] text-muted-foreground">Loose pieces · On the table</p>
          <span className="shrink-0 font-mono text-sm text-primary" data-testid="status-pieces-left">{tray.length} left</span>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tray.map((piece) => (
            <div key={piece} className="h-11 w-11 shrink-0 sm:h-14 sm:w-14">
              <Tile piece={piece} index={piece} gridSize={config.gridSize} themeId={puzzleThemeId} imageKey={config.imageKey} selected={selected?.from === "tray" && selected.piece === piece} showNumber={revealedPieceNumbers.includes(piece)}
                onClick={() => { if (suppressPieceClick.current) { suppressPieceClick.current = false; return; } soundsRef.current.click(); setSelected((current) => current?.from === "tray" && current.piece === piece ? null : { piece, from: "tray" }); }}
                onDragStart={dragStart({ piece, from: "tray" })} onDragEnd={() => setDragged(null)}
                onPointerDown={handlePiecePointerDown({ piece, from: "tray" })}
                onPointerMove={handlePiecePointerMove}
                onPointerUp={handlePiecePointerUp}
                onPointerCancel={handlePiecePointerCancel}
                label={`Piece ${piece + 1}, select to place`} />
            </div>
          ))}
          {tray.length === 0 && <p className="py-2 text-xs text-muted-foreground">All pieces are on the board. Adjust any that need a new home.</p>}
        </div>
      </section>

      {/* Game board */}
      <section className="rounded-2xl border border-border bg-card p-2 shadow-sm sm:p-4">
          <div className="mb-3 px-1">
            <h1 className="font-serif text-xl font-bold sm:text-2xl">Find the picture.</h1>
          </div>
          <div className="mx-auto grid aspect-square w-full max-w-[min(90vw,640px,calc(100dvh_-_21rem))] gap-0 rounded-xl bg-muted p-1 sm:rounded-2xl sm:p-2" style={{ gridTemplateColumns: `repeat(${config.gridSize}, minmax(0, 1fr))` }} role="grid" aria-label={`${config.gridSize} by ${config.gridSize} puzzle board`}>
            {board.map((piece, slot) => (
              <button key={slot} type="button" role="gridcell" onClick={() => { if (suppressPieceClick.current) { suppressPieceClick.current = false; return; } chooseSlot(slot); }} onDragOver={(event) => event.preventDefault()} onDrop={dropOnSlot(slot)}
                draggable={piece !== null} onDragStart={piece === null ? undefined : dragStart({ piece, from: "board", slot })} onDragEnd={() => setDragged(null)}
                aria-label={`Puzzle position ${slot + 1}${piece !== null ? `, piece ${piece + 1}` : ", empty"}`} aria-pressed={selected?.from === "board" && selected.slot === slot}
                data-testid={`board-slot-${slot}`}
                className={`relative min-h-0 transition ${piece === null ? "z-20 overflow-hidden rounded-md border-2 border-dashed border-amber-500/70 bg-amber-100/70 shadow-inner dark:border-amber-600/70 dark:bg-amber-950/40" : piece === slot ? "z-10 overflow-visible rounded-md border-border/30 bg-transparent shadow-none" : "z-10 overflow-visible rounded-md border border-border bg-card shadow-sm"} ${selected?.from === "board" && selected.slot === slot ? "ring-4 ring-primary/40" : ""} focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring`}>
                {piece !== null && <PuzzlePiece themeId={puzzleThemeId} imageKey={config.imageKey} piece={piece} gridSize={config.gridSize} isPlacedCorrectly={piece === slot} />}
                {piece !== null && piece !== slot && revealedPieceNumbers.includes(piece) && <span className="absolute bottom-1 right-1 z-20 grid h-5 w-5 place-items-center rounded-full bg-foreground/85 text-[10px] font-semibold text-background">{piece + 1}</span>}
                {piece === null && <span className="absolute inset-0 grid place-items-center"><span className="grid h-7 w-7 place-items-center rounded-full border border-dashed border-amber-500/70 bg-background/90 text-xs font-bold tabular-nums text-amber-800 shadow-sm dark:border-amber-500/60 dark:bg-background/90 dark:text-amber-300">{String(slot + 1).padStart(2, "0")}</span></span>}
              </button>
            ))}
          </div>
          <p className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground"><Move size={14} /> Select a piece, then its home. You can also drag it into place.</p>
      </section>

      <GameStatsBar
        accent="amber"
        className="mt-3 flex-wrap justify-center"
        progress={tileCount > 0 ? ((tileCount - tray.length) / tileCount) * 100 : 0}
        progressLabel="Pieces placed"
        stats={[
          { key: "board", icon: Hash, value: `${config.gridSize}×${config.gridSize}` },
          { key: "time", icon: Timer, value: formatTime(elapsed) },
          { key: "moves", icon: Move, value: moves, suffix: "moves" },
          { key: "left", icon: Grip, value: tray.length, suffix: "loose" },
        ]}
      >
        {!hasLinkedChallenge && (
          <button
            type="button"
            onClick={openCluePreview}
            disabled={referencePeeksUsed >= JIGSAW_MAX_REFERENCE_PEEKS || clueOpen}
            aria-label={`Show picture clue, ${JIGSAW_MAX_REFERENCE_PEEKS - referencePeeksUsed} clues remaining`}
            title={`${JIGSAW_MAX_REFERENCE_PEEKS - referencePeeksUsed} clues remaining · 5s preview`}
            data-testid="button-jigsaw-clue"
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-sky-300 bg-sky-50 px-2 text-xs font-semibold text-sky-800 transition hover:border-sky-500 disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:px-2.5 dark:bg-sky-950/30 dark:text-sky-200"
          >
            <Eye size={14} />
            <span className="hidden sm:inline">Clue</span>
            <span className="tabular-nums">{Math.max(0, JIGSAW_MAX_REFERENCE_PEEKS - referencePeeksUsed)}</span>
          </button>
        )}
        <button
          type="button"
          onClick={revealedPieceNumbers.length < JIGSAW_MAX_PIECE_NUMBER_HINTS ? () => revealPieceNumber() : handleRewardedTip}
          disabled={
            isShowingRewardedTip ||
            (revealedPieceNumbers.length >= JIGSAW_MAX_PIECE_NUMBER_HINTS && !canEarnExtraTip) ||
            hintablePieces.length === 0
          }
          aria-label={canEarnExtraTip ? "Watch an ad for one extra piece tip" : `Reveal a piece number, ${Math.max(0, JIGSAW_MAX_PIECE_NUMBER_HINTS - revealedPieceNumbers.length)} tips remaining`}
          title={revealedPieceNumbers.length < JIGSAW_MAX_PIECE_NUMBER_HINTS ? "Reveal the number of one unmatched piece" : "Watch an ad to reveal one extra piece number"}
          data-testid="button-jigsaw-tip"
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 text-xs font-semibold text-amber-800 transition hover:border-amber-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-amber-950/30 dark:text-amber-200 sm:h-9 sm:px-2.5"
        >
          <Lightbulb size={14} />
          <span className="hidden sm:inline">
            {revealedPieceNumbers.length < JIGSAW_MAX_PIECE_NUMBER_HINTS
              ? "Tip"
              : !canShowRewardedTip ? "0" : isShowingRewardedTip ? "Ad..." : "Watch ad +1"}
          </span>
          <span className="tabular-nums">{Math.max(0, JIGSAW_MAX_PIECE_NUMBER_HINTS - revealedPieceNumbers.length)}</span>
        </button>

        {!hasLinkedChallenge && <button type="button" onClick={() => startGame(undefined, undefined, false)} aria-label="Restart puzzle" data-testid="button-restart-jigsaw" className="inline-flex h-7 w-7 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border bg-background text-foreground transition hover:border-primary hover:text-primary sm:h-auto sm:w-auto sm:px-4 sm:py-2 sm:text-sm"><RotateCcw size={13} /><span className="hidden sm:inline">Restart</span></button>}

        <GameSoundToggle sounds={sounds} testId="button-jigsaw-sound" />
        {!hasFixedPuzzle && availableSizes.length > 1 && (
          <select
            aria-label="Board size"
            title="Changing board size starts a new game"
            value={config.gridSize}
            onChange={(e) => startNewGameWithOptions({ gridSize: Number(e.target.value) as GridSize })}
            className="h-8 w-[5.5rem] shrink-0 rounded-lg border border-amber-200 bg-background px-1.5 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-amber-400 dark:border-amber-800 sm:w-auto sm:px-2"
          >
            {availableSizes.map((size) => (
              <option key={size} value={size}>{JIGSAW_SIZE_NAMES[size]}</option>
            ))}
          </select>
        )}
        {!hasFixedPuzzle && (
            <Popover open={isOptionsOpen} onOpenChange={setIsOptionsOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Change puzzle picture or size"
                  title="Change puzzle options"
                  data-testid="button-jigsaw-options"
                  className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border-2 border-border bg-background transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:w-9"
                >
                  <ReferenceImage themeId={themeId} imageKey={config.imageKey} className="h-full w-full object-cover" />
                  <ImageIcon size={12} className="absolute bottom-0 right-0 rounded-tl bg-background/90 p-0.5 text-foreground" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-[min(22rem,calc(100vw-1rem))] space-y-4 p-3">
                <section>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="jigsaw-image-set">Image set</label>
                  <select id="jigsaw-image-set" value={availableThemeId} onChange={(event) => { const nextThemeId = event.target.value; setThemeId(nextThemeId); startNewGameWithOptions({ imageKey: 1 }, nextThemeId); }} aria-label="Jigsaw image set" className="h-9 w-full rounded-lg border border-amber-200 bg-background px-2 text-sm font-semibold text-foreground outline-none focus:ring-2 focus:ring-amber-400 dark:border-amber-800">
                    {imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
                  </select>
                </section>
                <section>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Picture</p>
                  <div className="grid max-h-36 grid-cols-6 gap-1.5 overflow-y-auto">
                    {Array.from({ length: themeLength }, (_, index) => index + 1).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => startNewGameWithOptions({ imageKey: key })}
                        aria-label={`Start a new game with picture ${key}`}
                        aria-pressed={config.imageKey === key}
                        title={`Picture ${key}`}
                        className={`aspect-square overflow-hidden rounded-md border-2 transition ${config.imageKey === key ? "border-amber-600 ring-2 ring-amber-500/30" : "border-border hover:border-amber-400"}`}
                      >
                        <ReferenceImage themeId={themeId} imageKey={key} className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </section>
              </PopoverContent>
            </Popover>
          )}
      </GameStatsBar>

      {/* Picture clue modal — auto-closes after a short preview */}
      <Dialog open={clueOpen} onOpenChange={(open) => { if (!open) closeCluePreview(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-sky-600" /> Picture clue
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="mx-auto aspect-square w-full max-w-[320px] overflow-hidden rounded-xl border-4 border-background">
              <ReferenceImage themeId={puzzleThemeId} imageKey={config.imageKey} className="h-full w-full object-cover" />
            </div>
            <p className="text-center text-xs text-muted-foreground">
              This preview closes automatically — {JIGSAW_MAX_REFERENCE_PEEKS - referencePeeksUsed} of {JIGSAW_MAX_REFERENCE_PEEKS} clues left.
            </p>
          </div>
        </DialogContent>
      </Dialog>
      {infoDialogs}


    </main>
  );
}
