import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, CalendarDays, Check, Clock3, Flame, Home, Keyboard, Layers, LayoutGrid, Lightbulb, MousePointerClick, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, X } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useSound } from "@/hooks/use-sound";
import { usePageMeta } from "@/components/page-meta";
import { Confetti } from "@/components/confetti";
import { GameResultEarned } from "@/components/game-result-earned";
import { customFetch, useGetProfile } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { appShareUrlForPath } from "@/lib/app-links";
import { shareOrDownloadShareCard } from "@/lib/share-card";
import { getLevelFromXp } from "@/lib/levels";
import { toast } from "sonner";
import { ACHIEVEMENT_COMPLETION_EVENT } from "@/lib/achievement-events";
import { applyMahjongMatch, isMahjongCleared, MAHJONG_LEVEL_ORDER, MAHJONG_LEVELS, mahjongAvailablePairs, mahjongFreeTiles, mahjongHint, mahjongLayout, mahjongRemainingCount, mahjongShuffle, type MahjongLevel, type MahjongTile } from "@/lib/mahjong";
import { getMahjongHistory, recordMahjongCompletion, summarizeMahjongStats } from "@/lib/mahjong-stats";
import { useInterstitialAfterGame } from "@/lib/interstitial-ads";
import { useRewardedInterstitialTip } from "@/lib/rewarded-interstitial-tips";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MobileContentDisclosure } from "@/components/mobile-content-disclosure";
import { GameActionBar, GameStatsBar } from "@/components/game-stats-bar";
import { GameCover } from "@/components/game-cover";
import { FavoriteButton } from "@/components/favorite-button";
import { GamePageHeader } from "@/components/game-page-header";
import { GameSoundToggle } from "@/components/game-sound-toggle";
import { DailyChallengePlayNav } from "@/components/daily-challenge-play-nav";
import { LevelTierIcon } from "@/components/level-tier-icon";
import { ChallengeFriendButton } from "@/components/challenge-friend-button";
import { AchievementUnlockInline } from "@/components/achievement-inline-unlock";

const SAVE_KEY = "brain-games-mahjong-session";
const PENDING_COMPLETION_KEY = "brain-games-mahjong-pending-completion";
const MAX_SHUFFLES = 2;

type PendingCompletion = {
  gameId?: number;
  profileId: number | null;
  level: MahjongLevel;
  seed: number;
  dailyDate?: string;
  challengeId?: number;
  elapsedSeconds: number;
  hintsUsed: number;
  undos: number;
  progress?: number;
};

type SavedGame = {
  level: MahjongLevel;
  seed: number;
  tiles: MahjongTile[];
  history: [number, number][];
  selected: number | null;
  hintsUsed: number;
  undos: number;
  shufflesUsed: number;
  elapsed: number;
  savedAt: number;
  status: "playing" | "done" | "ended";
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
};

type MahjongReward = { points: number; xpEarned: number; gemsEarned: number; elapsedSeconds: number; pairs: number; hintsUsed: number; undos: number; isPersonalBest?: boolean; offline?: boolean };
type MahjongChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null };

function isMahjongTile(value: unknown): value is MahjongTile {
  if (!value || typeof value !== "object") return false;
  const tile = value as MahjongTile;
  return Number.isInteger(tile.id) && Number.isInteger(tile.x) && Number.isInteger(tile.y) && Number.isInteger(tile.z) &&
    Number.isInteger(tile.face) && typeof tile.removed === "boolean";
}

function isSavedGame(value: unknown): value is SavedGame {
  if (!value || typeof value !== "object") return false;
  const game = value as SavedGame;
  return MAHJONG_LEVEL_ORDER.includes(game.level) && Number.isInteger(game.seed) && Array.isArray(game.tiles) && game.tiles.length > 0 && game.tiles.every(isMahjongTile) &&
    Array.isArray(game.history) && typeof game.elapsed === "number" && typeof game.savedAt === "number";
}

function loadSaved(): SavedGame | null {
  try {
    const value = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as unknown;
    if (isSavedGame(value)) {
      if (value.tiles.length !== mahjongLayout(value.level, value.seed).length) {
        localStorage.removeItem(SAVE_KEY);
        return null;
      }
      value.history = Array.isArray(value.history) ? value.history.filter((pair): pair is [number, number] => Array.isArray(pair) && pair.length === 2 && pair.every((id) => Number.isInteger(id))) : [];
      value.hintsUsed = Number.isFinite(value.hintsUsed) ? Math.max(0, value.hintsUsed) : 0;
      value.undos = Number.isFinite(value.undos) ? Math.max(0, value.undos) : 0;
      value.shufflesUsed = Number.isFinite(value.shufflesUsed) ? Math.max(0, value.shufflesUsed) : 0;
      value.selected = Number.isInteger(value.selected) ? value.selected : null;
      value.status = value.status === "done" || value.status === "ended" ? value.status : "playing";
      return value;
    }
  } catch { /* Ignore an unavailable or invalid save. */ }
  return null;
}

const fmt = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

// Tile face palette — each face gets a distinct glyph + unique generated hue so matches are easy to spot.
// The small corner index guarantees every face looks unique even when glyphs repeat.
const FACE_GLYPHS = [
  "\u4e00","\u4e8c","\u4e09","\u56db","\u4e94","\u516d","\u4e03","\u516b","\u4e5d","\u5341",
  "\u767e","\u5343","\u842c","\u5104","\u4e2d","\u767c","\u6771","\u5357","\u897f","\u5317",
  "\u767d","\u7b52","\u7d22","\u65b5","\u4e91","\u5c71","\u6c34","\u706b","\u6728","\u91d1",
];
// Every face gets a unique pastel hue (golden-angle spacing) so up to 110 faces
// never look alike — glyph cycles for texture, colour is the real distinguisher.
function faceColors(face: number, dimmed = false): { background: string; borderColor: string; color: string } {
  const hue = (face * 137.508) % 360;
  if (dimmed) {
    // Blocked tiles stay fully opaque so tiles underneath never show through —
    // the face hue is kept, just nudged toward muted tones to read as
    // "not playable" while staying close to the free-tile look.
    return {
      background: "linear-gradient(180deg, #fdfcf8 0%, #f2eee1 100%)",
      borderColor: `hsl(${hue} 18% 78%)`,
      color: `hsl(${hue} 16% 46%)`,
    };
  }
  return {
    background: "linear-gradient(180deg, #fffdf4 0%, #f2e8cf 100%)",
    borderColor: `hsl(${hue} 42% 60%)`,
    color: `hsl(${hue} 48% 24%)`,
  };
}

function faceStyle(face: number, dimmed = false): { glyph: string; colors: ReturnType<typeof faceColors> } {
  const index = ((face - 1) % FACE_GLYPHS.length + FACE_GLYPHS.length) % FACE_GLYPHS.length;
  return { glyph: FACE_GLYPHS[index], colors: faceColors(face, dimmed) };
}

export default function MahjongPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const levels = MAHJONG_LEVEL_ORDER.filter((level) =>
    gameMode === "children" ? MAHJONG_LEVELS[level].mode === "baby" :
    gameMode === "adult" ? MAHJONG_LEVELS[level].mode === "adult" : true,
  );

  const [game, setGame] = React.useState<SavedGame | null>(null);
  useInterstitialAfterGame(!!game && game.status !== "playing", game?.status === "playing");
  const {
    isShowingRewardedTip,
    showAdForExtraTip,
    isEnabled: canShowRewardedTip,
  } = useRewardedInterstitialTip();
  const [elapsed, setElapsed] = React.useState(0);
  const elapsedRef = React.useRef(elapsed);
  elapsedRef.current = elapsed;
  const [hintIds, setHintIds] = React.useState<number[]>([]);
  const [vanishing, setVanishing] = React.useState<MahjongTile[]>([]);
  const vanishTimerRef = React.useRef<number | null>(null);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<MahjongReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<MahjongChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const hintTimerRef = React.useRef<number | null>(null);

  usePageMeta({
    title: "Mahjong Solitaire Game | Play Brain Games",
    description: "Clear the mahjong tile pyramid by matching free pairs. Play free Mahjong Solitaire from Easy to Expert with daily challenges and friend duels.",
    path: "/mahjong",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (saved && (query.get("resume") === "1" || query.get("play") === "1")) {
      setGame(saved);
      setElapsed(saved.elapsed);
    }
    // The mount reads the browser's local save once; location state is encoded in the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, resumeNonce]);

  React.useEffect(() => {
    if (!game || game.status !== "playing") return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [game?.status]);

  React.useEffect(() => {
    if (game && game.status === "playing") {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, elapsed })); setHasSavedGame(true); } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed]);

  React.useEffect(() => () => {
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
  }, []);

  const config = game ? MAHJONG_LEVELS[game.level] : null;
  const remaining = game ? mahjongRemainingCount(game.tiles) : 0;
  const freeIds = React.useMemo(() => {
    if (!game || game.status !== "playing") return new Set<number>();
    return new Set(mahjongFreeTiles(game.tiles).map((tile) => tile.id));
  }, [game?.tiles, game?.status]);
  const availablePairs = React.useMemo(() => (game && game.status === "playing" ? mahjongAvailablePairs(game.tiles) : []), [game?.tiles, game?.status]);
  const deadlocked = game?.status === "playing" && remaining > 0 && availablePairs.length === 0;
  // Free tiles sharing the selected tile's face — highlighted so matches are easy to spot.
  const matchIds = React.useMemo(() => {
    const ids = new Set<number>();
    if (!game || game.status !== "playing" || game.selected === null) return ids;
    const selected = game.tiles.find((tile) => tile.id === game.selected);
    if (!selected) return ids;
    for (const tile of game.tiles) {
      if (tile.id !== game.selected && !tile.removed && tile.face === selected.face && freeIds.has(tile.id)) ids.add(tile.id);
    }
    return ids;
  }, [game?.tiles, game?.status, game?.selected, freeIds]);

  const savePendingCompletion = (record: PendingCompletion) => {
    try { localStorage.setItem(PENDING_COMPLETION_KEY, JSON.stringify(record)); } catch { /* Storage is optional. */ }
  };
  const clearPendingCompletion = () => {
    try { localStorage.removeItem(PENDING_COMPLETION_KEY); } catch { /* Ignore. */ }
  };

  // Retry a completion that failed to reach the server (cold start, dropped
  // connection). Runs on mount, every minute, and whenever the browser reports
  // it's back online, so points are never silently lost.
  const flushPendingCompletion = React.useCallback(async () => {
    if (navigator.onLine === false) return;
    let pending: PendingCompletion | null = null;
    try { pending = JSON.parse(localStorage.getItem(PENDING_COMPLETION_KEY) ?? "null") as PendingCompletion | null; } catch { /* Ignore. */ }
    if (!pending || typeof pending !== "object" || !MAHJONG_LEVEL_ORDER.includes(pending.level)) return;
    try {
      let gameId = typeof pending.gameId === "number" ? pending.gameId : null;
      // Challenge games can't be recreated here — their row already exists
      // server-side, so only auto-create for regular/daily games.
      if (!gameId && !pending.challengeId && pending.profileId) {
        const createController = new AbortController();
        const createTimeout = window.setTimeout(() => createController.abort(), 8000);
        try {
          const created = await customFetch<{ id: number }>("/api/mahjong-games", {
            method: "POST",
            body: JSON.stringify({ profileId: pending.profileId, level: pending.level, seed: pending.seed, ...(pending.dailyDate ? { dailyDate: pending.dailyDate } : {}) }),
            signal: createController.signal,
          });
          gameId = created.id;
        } finally {
          window.clearTimeout(createTimeout);
        }
      }
      if (!gameId) return;
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      try {
        await customFetch<MahjongReward>(`/api/mahjong-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({ elapsedSeconds: pending.elapsedSeconds, hintsUsed: pending.hintsUsed, undos: pending.undos, progress: pending.progress }),
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timeout);
      }
      clearPendingCompletion();
      const pid = pending.profileId;
      if (pid) {
        queryClient.invalidateQueries({ queryKey: [`/api/profiles/${pid}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/stats/${pid}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/achievements/${pid}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/mahjong-games/daily-challenge/status/${pid}`] });
        queryClient.invalidateQueries({ queryKey: ["mahjong-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId: pid } }));
      }
    } catch { /* Keep the record and retry on the next trigger. */ }
  }, [queryClient]);

  React.useEffect(() => {
    void flushPendingCompletion();
    const onOnline = () => void flushPendingCompletion();
    window.addEventListener("online", onOnline);
    const timer = window.setInterval(() => void flushPendingCompletion(), 60_000);
    return () => {
      window.removeEventListener("online", onOnline);
      window.clearInterval(timer);
    };
  }, [flushPendingCompletion, profileId]);

  const completeGame = async (completed: SavedGame, finalElapsed: number) => {
    const progress = completed.tiles.length ? (completed.tiles.length - mahjongRemainingCount(completed.tiles)) / completed.tiles.length : 0;
    setRewardLoading(true);
    setReward(null);
    setRewardError(null);
    let resolvedGameId: number | undefined;
    try {
      const pending = pendingGameRef.current;
      let gameId = completed.gameId ?? (pending?.savedAt === completed.savedAt ? await pending.promise : null);
      if (!gameId && profileId && navigator.onLine !== false) {
        const createController = new AbortController();
        const createTimeout = window.setTimeout(() => createController.abort(), 5000);
        try {
          const created = await customFetch<{ id: number }>("/api/mahjong-games", {
            method: "POST",
            body: JSON.stringify({ profileId, level: completed.level, seed: completed.seed, ...(completed.dailyDate ? { dailyDate: completed.dailyDate } : {}) }),
            signal: createController.signal,
          });
          gameId = created.id;
          const createdGameId = created.id;
          setGame((current) => current?.savedAt === completed.savedAt ? { ...current, gameId: createdGameId } : current);
        } finally {
          window.clearTimeout(createTimeout);
        }
      }
      resolvedGameId = gameId ?? undefined;
      if (!gameId) throw new Error("Game could not be saved");
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 7000);
      let result: MahjongReward;
      try {
        result = await customFetch<MahjongReward>(`/api/mahjong-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({ elapsedSeconds: finalElapsed, hintsUsed: completed.hintsUsed, undos: completed.undos, progress }),
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timeout);
      }
      clearPendingCompletion();
      if (activeGameRef.current?.savedAt === completed.savedAt) setReward(result);
      if (profileId) {
        queryClient.invalidateQueries({ queryKey: [`/api/profiles/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/stats/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/achievements/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/mahjong-games/daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["mahjong-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Mahjong] Could not save completion rewards:", error);
      // Queue the completion so the retry effect can deliver it once the API
      // is reachable again — points must not be lost to a transient failure.
      savePendingCompletion({
        gameId: resolvedGameId,
        profileId: profileId ?? null,
        level: completed.level,
        seed: completed.seed,
        ...(completed.dailyDate ? { dailyDate: completed.dailyDate } : {}),
        ...(completed.challengeId ? { challengeId: completed.challengeId } : {}),
        elapsedSeconds: finalElapsed,
        hintsUsed: completed.hintsUsed,
        undos: completed.undos,
        progress,
      });
      setRewardError(error instanceof Error ? error.message : "The game server could not save this result.");
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, elapsedSeconds: finalElapsed, pairs: completed.history.length, hintsUsed: completed.hintsUsed, undos: completed.undos, offline: true });
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const finishRound = React.useCallback((completed: SavedGame, finalElapsed: number) => {
    const done: SavedGame = { ...completed, status: "done", selected: null };
    setGame(done);
    setHintIds([]);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 3200);
    recordMahjongCompletion(profileId, done.level, finalElapsed, done.history.length, done.hintsUsed, done.undos);
    void completeGame(done, finalElapsed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const endRunEarly = () => {
    if (!game || game.status !== "playing") return;
    setEndConfirm(false);
    const ended: SavedGame = { ...game, status: "ended", selected: null };
    setGame(ended);
    setHintIds([]);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    recordMahjongCompletion(profileId, ended.level, elapsed, ended.history.length, ended.hintsUsed, ended.undos);
    void completeGame(ended, elapsed);
  };

  const startGame = (level: MahjongLevel, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const gameSeed = seed ?? (Math.floor(Math.random() * 2_147_483_646) + 1);
    const savedAt = Date.now();
    const nextGame: SavedGame = {
      level,
      seed: gameSeed,
      tiles: mahjongLayout(level, gameSeed),
      history: [],
      selected: null,
      hintsUsed: 0,
      undos: 0,
      shufflesUsed: 0,
      elapsed: 0,
      savedAt,
      status: "playing",
      ...(dailyDate ? { dailyDate } : {}),
      ...(challengeId ? { challengeId } : {}),
      ...(existingGameId ? { gameId: existingGameId } : {}),
    };
    setGame(nextGame);
    setReward(null);
    setRewardError(null);
    setChallengeResult(null);
    setHintIds([]);
    setRewardLoading(false);
    setElapsed(0);
    const params = new URLSearchParams({ play: "1", level, seed: String(gameSeed) });
    if (dailyDate) params.set("dailyDate", dailyDate);
    if (existingGameId) params.set("gameId", String(existingGameId));
    if (challengeId) params.set("challengeId", String(challengeId));
    setLocation(`/mahjong?${params.toString()}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/mahjong-games", {
          method: "POST",
          body: JSON.stringify({ profileId: profileId ?? null, level, seed: gameSeed, ...(dailyDate ? { dailyDate } : {}) }),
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
    const requestedLevel = query.get("level");
    const level = MAHJONG_LEVEL_ORDER.includes(requestedLevel as MahjongLevel) ? requestedLevel as MahjongLevel : levels[0];
    if (!level) return;
    const seedValue = Number(query.get("seed"));
    const dailyDate = query.get("dailyDate");
    const existingGameId = Number(query.get("gameId"));
    const challengeId = Number(query.get("challengeId"));
    startGame(
      level,
      dailyDate && /^\d{4}-\d{2}-\d{2}$/.test(dailyDate) ? dailyDate : undefined,
      Number.isInteger(seedValue) && seedValue > 0 ? seedValue : undefined,
      Number.isInteger(existingGameId) && existingGameId > 0 ? existingGameId : undefined,
      Number.isInteger(challengeId) && challengeId > 0 ? challengeId : undefined,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileLoading, profile?.gameMode, search]);

  const pickTile = (tileId: number) => {
    if (!game || game.status !== "playing") return;
    const tile = game.tiles.find((item) => item.id === tileId);
    if (!tile || tile.removed || !freeIds.has(tileId)) return;
    sounds.click();
    setHintIds([]);
    if (game.selected === tileId) {
      setGame({ ...game, selected: null });
      return;
    }
    if (game.selected === null) {
      setGame({ ...game, selected: tileId });
      return;
    }
    const first = game.tiles.find((item) => item.id === game.selected);
    if (first && first.face === tile.face) {
      const nextTiles = applyMahjongMatch(game.tiles, game.selected, tileId);
      if (!nextTiles) return;
      const next: SavedGame = { ...game, tiles: nextTiles, history: [...game.history, [game.selected, tileId]], selected: null };
      sounds.place();
      setVanishing([first, tile]);
      if (vanishTimerRef.current) window.clearTimeout(vanishTimerRef.current);
      vanishTimerRef.current = window.setTimeout(() => setVanishing([]), 400);
      setGame(next);
      if (isMahjongCleared(nextTiles)) {
        sounds.complete();
        finishRound(next, elapsedRef.current);
      }
      return;
    }
    sounds.error();
    setGame({ ...game, selected: tileId });
  };

  const freeHintLimit = config?.hints ?? 0;

  const issueHint = (earnedExtraHint = false) => {
    if (!game || game.status !== "playing") return;
    if (!earnedExtraHint && game.hintsUsed >= freeHintLimit) return;
    const pair = mahjongHint(game.tiles, game.seed + game.hintsUsed);
    if (!pair) return;
    setGame({ ...game, hintsUsed: game.hintsUsed + 1 });
    setHintIds(pair);
    sounds.click();
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintIds([]), 1800);
  };

  const canEarnExtraHint =
    canShowRewardedTip &&
    game?.status === "playing" &&
    !!config &&
    game.hintsUsed >= freeHintLimit &&
    !isShowingRewardedTip;

  const handleRewardedHint = () => {
    if (!canEarnExtraHint) return;
    void showAdForExtraTip(() => issueHint(true), "You unlocked one extra hint!");
  };

  // Shuffle is limited to MAX_SHUFFLES per game.
  const shufflesLeft = Math.max(0, MAX_SHUFFLES - (game?.shufflesUsed ?? 0));
  const canShuffle = !!game && game.status === "playing" && !!config && remaining > 0 && shufflesLeft > 0 && !isShowingRewardedTip;

  const shuffleTiles = () => {
    if (!canShuffle || !game) return;
    sounds.click();
    setGame({ ...game, tiles: mahjongShuffle(game.tiles, game.seed + game.shufflesUsed * 7919 + 13), selected: null, shufflesUsed: game.shufflesUsed + 1 });
    setHintIds([]);
  };

  const undoMove = () => {
    if (!game || game.status !== "playing" || game.history.length === 0) return;
    sounds.click();
    const [a, b] = game.history[game.history.length - 1];
    const nextTiles = game.tiles.map((tile) => (tile.id === a || tile.id === b ? { ...tile, removed: false } : tile));
    setGame({ ...game, tiles: nextTiles, history: game.history.slice(0, -1), selected: null, undos: game.undos + 1 });
  };

  const exitToGameHome = () => {
    setGame(null);
    setHintIds([]);
    setLocation("/mahjong");
  };

  const shareResult = async () => {
    if (!game) return;
    const url = appShareUrlForPath("/mahjong");
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🀄 Mahjong Solitaire: cleared ${game.history.length} pairs on ${MAHJONG_LEVELS[game.level].label} in ${fmt(elapsed)}!`,
      game.dailyDate ? "📅 Today's shared daily puzzle" : null,
      game.challengeId ? "⚔️ Challenge score submitted" : null,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🀄 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Mahjong result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#059669",
        filename: "mahjong-result.png",
      });
      if (result === "downloaded") toast.success("Result link copied — paste it into your message!", { duration: 3000 });
    } catch {
      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        toast.success("Sharing didn't complete. Text copied — paste it into your message.", { duration: 3500 });
      } catch { /* silent */ }
    }
  };

  React.useEffect(() => {
    const finished = game?.status === "done";
    if (!finished || !game?.challengeId) { setChallengeResult(null); return; }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const detail = await customFetch<MahjongChallengeResult>(`/api/mahjong-challenges/${game.challengeId}`);
        if (cancelled) return;
        setChallengeResult(detail);
        if (detail.status !== "completed") timer = setTimeout(refresh, 5000);
      } catch {
        if (!cancelled) timer = setTimeout(refresh, 8000);
      }
    };
    void refresh();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [game?.status, game?.challengeId]);

  const stats = React.useMemo(() => summarizeMahjongStats(getMahjongHistory(profileId)), [profileId, game?.status, hasSavedGame]);

  const header = (
    <GamePageHeader
      title={"Mahjong Solitaire"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Match free pairs, clear the tiles"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"mahjong"}
      className="border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-teal-100 shadow-emerald-500/10 dark:border-emerald-800/60 dark:from-emerald-950/60 dark:via-card dark:to-teal-950/60"
      onHelp={() => setInfoModal("rules")}
    />
  );

  // ---------- Result screen ----------
  if (game && game.status !== "playing") {
    const doneConfig = MAHJONG_LEVELS[game.level];
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <div className="flex justify-end"><FavoriteButton gameId={"mahjong"} /></div>
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">🀄</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Mahjong" : "Mahjong"}{game.status === "ended" ? " run ended" : " complete"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{game.status === "ended" ? "Run ended" : "Board cleared!"}</h1>
          <p className="text-sm text-primary-foreground/85">{doneConfig.label} · {doneConfig.detail} · {fmt(elapsed)}</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=mahjong")}><Trophy className="h-4 w-4"/> Return to Mahjong challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.level, game.dailyDate, game.seed)}><RotateCcw className="h-4 w-4"/> Play again · {doneConfig.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {levels.map((level) => {
            const option = MAHJONG_LEVELS[level];
            const active = level === game.level;
            return <button key={level} type="button" onClick={() => startGame(level)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30" : "border-border hover:border-emerald-300 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/20"}`}>
              <span className="block text-sm font-bold">{option.label}{option.mode === "baby" ? " · Starter" : " · Game Master"}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{option.detail}</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/mahjong-games/daily-challenge" hrefFor={(c) => `/mahjong?play=1&dailyDate=${c.date}&level=${c.level}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/mahjong-challenge")}><Flame className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/mahjong")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=mahjong")}><Layers className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: Clock3, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Pairs", value: `${game.history.length}/${doneConfig.pairCount}` },
          { icon: MousePointerClick, label: "Hints used", value: String(game.hintsUsed) },
          { icon: Undo2, label: "Undos used", value: String(game.undos) },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-emerald-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-violet-200 bg-card p-4 text-center dark:border-violet-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You cleared the board in {fmt(elapsed)} and earned {reward?.points?.toLocaleString() ?? "…"} points. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  // ---------- Setup / gameplay ----------
  const playing = game && game.status === "playing" && config;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-6xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    {header}
    <div className={`grid gap-4 sm:gap-5 ${game ? "lg:grid-cols-[minmax(0,1fr)_280px]" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && <button onClick={() => requestResume("/mahjong?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-emerald-300/60 bg-card px-3 py-2.5 text-left transition hover:bg-emerald-50 dark:border-emerald-800/50 dark:hover:bg-emerald-950/30 sm:px-4 sm:py-3"><RotateCcw className="h-4 w-4 shrink-0 text-emerald-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-emerald-700 dark:text-emerald-300">Resume Mahjong</span><span className="block text-xs text-muted-foreground">Pick up where you left off</span></span><span className="text-lg text-emerald-600">→</span></button>}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-emerald-200/80 bg-gradient-to-br from-white via-emerald-50 to-teal-50 p-3 shadow-xl shadow-emerald-500/10 dark:border-emerald-800/50 dark:from-card dark:via-emerald-950/35 dark:to-teal-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-teal-300/25 blur-2xl dark:bg-teal-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-emerald-200/70 bg-white/65 px-3 py-3 dark:border-emerald-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="mahjong" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to clear the tiles?</h2><p className="text-xs leading-relaxed text-muted-foreground">Tap two matching free tiles to remove them — a tile is free when nothing covers it and at least one side is open.</p></div>
              <div className="hidden grid-cols-4 gap-1 rounded-lg border border-emerald-200/70 bg-white/70 p-1 sm:grid dark:border-emerald-800/50 dark:bg-slate-950/30">{["", "", "", ""].map((glyph) => <span key={glyph} className="grid h-5 w-5 place-items-center rounded bg-emerald-500/10 text-[10px] font-bold text-emerald-700">{glyph}</span>)}</div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-300 sm:block">Choose Level</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {levels.map((level) => {
                const option = MAHJONG_LEVELS[level];
                return <button key={level} onClick={() => startGame(level)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-teal-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md active:scale-[0.98] dark:border-emerald-800/60 dark:from-emerald-950/45 dark:to-teal-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-emerald-500/10 text-emerald-600 group-hover:bg-emerald-500/20"><LevelTierIcon label={option.label} /></span>
                  <span className="text-sm font-bold leading-tight">{option.label}{option.mode === "baby" ? " · Starter" : " · Game Master"}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{option.detail}</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <button onClick={() => setLocation("/mahjong-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-left transition hover:bg-emerald-50 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/30 sm:px-4 sm:py-3"><Flame className="h-5 w-5 shrink-0 text-emerald-500"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-emerald-700 dark:text-emerald-300">Daily Mahjong</span><span className="block text-xs text-muted-foreground">One shared layout · refreshed at 00:00 UTC</span></span><span className="text-lg text-emerald-500">→</span></button>
          <div className="game-home-actions grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=mahjong")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-emerald-300 hover:bg-muted/50 sm:p-3"><Trophy className="h-5 w-5 shrink-0 text-emerald-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best times & progress</span></span></button>
            <button onClick={() => setLocation("/leaderboard/mahjong")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-emerald-300 hover:bg-muted/50 sm:p-3"><Trophy className="h-5 w-5 shrink-0 text-emerald-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top mahjong players</span></span></button>
          </div>
          {/* Info links */}
          <ChallengeFriendButton
            gameType={"mahjong"}
            gameMode={gameMode}
            profileId={profileId}
          />
          <div className="home-info-links flex items-center justify-center gap-4 lg:gap-3 rounded-xl border border-border bg-card px-3 py-2 sm:gap-6 sm:px-4 sm:py-2.5">
            <button onClick={() => setInfoModal("rules")} className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground sm:gap-1.5"><BookOpen className="h-3.5 w-3.5" /> Rules</button>
            <span className="text-border">·</span>
            <button onClick={() => setInfoModal("controls")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Keyboard className="h-3.5 w-3.5" /> Controls</button>
            <span className="text-border">·</span>
            <button onClick={() => setInfoModal("backstory")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Scroll className="h-3.5 w-3.5" /> Backstory</button>
          </div>

          </div>
          </div>
          <MobileContentDisclosure
            id="mahjong-guidance"
            title="More Mahjong guidance"
            className="rounded-2xl border border-emerald-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Mahjong Solitaire</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Tiles are stacked in layers — a tile can only be removed when nothing sits on top of it
                  and at least one side is open. Match two free tiles with the same face to clear them.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Free the edges first</h3>
                  <p className="mt-1">Tiles on the outer edges and top layers are almost always free — clear them early to unlock the tiles buried underneath.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Pick the right level</h3>
                  <p className="mt-1">Easy is a 52-tile two-layer stack, Medium is a 100-tile two-layer board, Hard is a dense three-layer stack of 152 tiles, and Expert is the four-layer pyramid with 216 tiles.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Watch for deadlocks</h3>
                  <p className="mt-1">Removing pairs in the wrong order can leave no legal moves. Shuffle redeals the remaining faces (2 per game), or use Undo to step back — every undo is counted and slightly reduces your efficiency bonus.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Understand your score</h3>
                  <p className="mt-1">Ranked points use the unified level model: the level sets a base scaled by layout effort and par time, then a 0.60×–1.20× performance curve where speed and move efficiency each add at most 10%. Hints cost 4% each and undos 1% each, with efficiency floored at 0.6. An unfinished board earns 25% × tiles cleared (0 with none), with a 10-point floor for any positive score. Daily challenges share one seeded layout.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

          {/* Rules modal */}

        </> : playing ? <>
          <GameActionBar placement="primary" className="mb-2 border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-teal-100 dark:border-emerald-800/60 dark:from-emerald-950/60 dark:via-card dark:to-teal-950/60 text-xs">

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={game.history.length === 0} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 shrink-0 gap-1.5 px-2"
            disabled={game.hintsUsed >= freeHintLimit && !canEarnExtraHint}
            onClick={() => (game.hintsUsed < freeHintLimit ? issueHint() : handleRewardedHint())}
            aria-label={game.hintsUsed < freeHintLimit ? `Hint, ${freeHintLimit - game.hintsUsed} left` : canShowRewardedTip ? "Watch an ad for an extra hint" : "No hints left"}
          >
            <Lightbulb className="h-4 w-4" />
            {game.hintsUsed < freeHintLimit
              ? `Hint (${freeHintLimit - game.hintsUsed})`
              : canShowRewardedTip ? "Watch ad +1 hint" : "No hints left"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 shrink-0 gap-1.5 px-2"
            disabled={!canShuffle}
            onClick={shuffleTiles}
            aria-label={shufflesLeft > 0 ? `Shuffle tiles, ${shufflesLeft} left` : "No shuffles left"}
          >
            <RotateCcw className="h-4 w-4" />
            {shufflesLeft > 0 ? `Shuffle (${shufflesLeft})` : "No shuffles left"}
          </Button>

          </GameActionBar>
          {deadlocked && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200" role="alert">
              <Lightbulb className="h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1">No legal moves — shuffle the tiles or use Undo.</span>
            </div>
          )}

          <Card className="border-emerald-200/70 shadow-sm dark:border-emerald-800/50">
            <CardContent className="p-2 sm:p-5">
              <MahjongBoard game={game} freeIds={freeIds} matchIds={matchIds} hintIds={hintIds} vanishing={vanishing} onPick={pickTile} />
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <span className="flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-bold tabular-nums text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"><Layers className="h-3.5 w-3.5" />{remaining} tiles</span>
              </div>
              <p className="mt-2 text-center text-xs text-muted-foreground">Green-ringed tiles are free — select one and its matches glow blue. Match two identical faces to remove them.</p>
            </CardContent>
          </Card>

          <GameStatsBar
            accent="emerald"
            className="flex-wrap justify-center"
            progress={(game.history.length / Math.max(1, config.pairCount)) * 100}
            progressLabel="Pairs cleared"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "mode", icon: game.dailyDate ? CalendarDays : Trophy, value: game.dailyDate ? "Daily" : "Challenge" }] : []),
              { key: "time", icon: Timer, value: fmt(elapsed) },
              { key: "pairs", icon: Check, value: `${game.history.length}/${config.pairCount}`, suffix: "pairs" },
              { key: "tiles", icon: Layers, value: remaining, suffix: "tiles" },
            ]}
          >
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId && (
              <select aria-label="Mahjong level" title="Changing options starts a new game" value={game.level} onChange={(event) => startGame(event.target.value as MahjongLevel)} className="h-8 w-[5rem] shrink-0 rounded-lg border border-emerald-200 bg-background px-1.5 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-emerald-400 dark:border-emerald-800 sm:w-auto sm:px-2">
                {levels.map((level) => <option key={level} value={level}>{MAHJONG_LEVELS[level].label}</option>)}
              </select>
            )}

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>
        </> : null}
      </section>

      {game && config && (
        <aside className="hidden space-y-3 lg:block">
          <div className="rounded-2xl border bg-card p-4 shadow-sm">
            <h2 className="text-sm font-bold">Current game</h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Level</span><span className="font-semibold">{config.label}{config.mode === "baby" ? " · Starter" : " · Game Master"}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Layout</span><span className="font-semibold">{config.detail}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Par time</span><span className="font-semibold">{fmt(config.parSeconds)}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Hints left</span><span className="font-semibold">{Math.max(0, config.hints - game.hintsUsed)}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Undos used</span><span className="font-semibold">{game.undos}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Shuffles used</span><span className="font-semibold">{game.shufflesUsed}</span></div>
            </div>
          </div>
          <div className="rounded-2xl border bg-card p-4 shadow-sm">
            <h2 className="text-sm font-bold">Your Mahjong stats</h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Games cleared</span><span className="font-semibold">{stats.totalGames}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Pairs matched</span><span className="font-semibold">{stats.totalPairs.toLocaleString()}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Best streak</span><span className="font-semibold">{stats.bestStreak} day{stats.bestStreak === 1 ? "" : "s"}</span></div>
            </div>
          </div>
        </aside>
      )}
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.history.length ?? 0} pairs cleared so far) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="end-run-actions flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-emerald-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Mahjong Solitaire is a tile-clearing puzzle. Remove matching pairs of free tiles until the board is empty.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a level — each stacks more layers and more tiles.",
              "A tile is free when no tile sits on top of it and at least one side is open.",
              "Tap one free tile, then tap a second free tile with the same face to remove both.",
              "Use Hint to highlight a legal pair (2 per game, then watch an ad), Undo to reverse your last match, or Shuffle (2 per game) when no moves remain.",
              "Clear every tile to complete the game and earn points, XP, and gems.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/10 text-xs font-bold text-emerald-700 dark:text-emerald-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Points, XP, and 💎 gems are based on the level, completion time, and how few hints and undos you needed.</p>
        </div>
      </DialogContent>
    </Dialog>

    {/* Controls modal */}
    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-emerald-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Mouse / Touch</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Click / tap a free tile", "Select it (highlighted ring)"],
                ["Click / tap a matching free tile", "Remove both tiles as a pair"],
                ["Click the same tile again", "Deselect it"],
                ["Hint", "Highlights a legal pair (limited per level)"],
                ["Undo", "Restores your last matched pair"],
                ["Resume button", "Continue an unfinished Mahjong game"],
              ].map(([action, result]) => (
                <div key={action} className="flex justify-between gap-4">
                  <span>{action}</span>
                  <span className="text-right font-medium text-foreground">{result}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t pt-3">
            <p className="mb-2 font-semibold text-foreground">Scoring</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Level", "Higher levels award more points"],
                ["Time", "Faster clears under par earn a bonus"],
                ["Efficiency", "Each hint and undo reduces the multiplier"],
                ["Daily / challenge", "Shared seeds and friend duels compare points"],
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

    {/* Backstory modal */}
    <Dialog open={infoModal === "backstory"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto overscroll-contain">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-emerald-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Mahjong Solitaire — also called Shanghai solitaire — is a
            single-player tile game inspired by the ancient Chinese game
            of Mahjong. Instead of four players building hands, you
            clear a stacked pyramid of tiles by matching identical free
            pairs.
          </p>
          <p>
            The puzzle comes from thinking ahead: every match changes
            which tiles are uncovered, and a careless pair can strand
            the board with no legal moves left.
          </p>
          <p>
            This version adds four layouts from a gentle 52-tile two-layer stack
            to the 216-tile four-layer Expert pyramid, daily challenges with shared
            seeds, leaderboards, and head-to-head friend challenges.
          </p>
        </div>
      </DialogContent>
    </Dialog>

  </main>;
}

function MahjongBoardBase({ game, freeIds, matchIds, hintIds, vanishing, onPick }: { game: SavedGame; freeIds: Set<number>; matchIds: Set<number>; hintIds: number[]; vanishing: MahjongTile[]; onPick: (id: number) => void }) {
  const visible = game.tiles.filter((tile) => !tile.removed);
  if (!visible.length) return null;
  const zCount = Math.max(...game.tiles.map((tile) => tile.z)) + 1;
  // Tiles fill their grid cells (tiny overlap hides hairline gaps) so the
  // board reads as one solid block — felt shows only around the outside.
  const boxW = 1.01;
  const boxH = 1.01;
  const zMid = (zCount - 1) / 2;
  // Pseudo-3D: each higher layer shifts up and slightly sideways, centred on the stack.
  // Small offsets keep buried layers tucked under the tiles above so deep stacks
  // stay readable — only a slim edge of the next layer shows.
  const posX = (tile: MahjongTile) => tile.x + (tile.z - zMid) * 0.1;
  const posY = (tile: MahjongTile) => tile.y + (zCount - 1 - tile.z) * 0.1;
  // Normalise to the full board bounds (all tiles, removed included) so positions
  // stay fixed as tiles are cleared — holes remain where pairs were matched.
  const PAD_X = 0.05;
  const PAD_Y = 0.4;
  const minX = Math.min(...game.tiles.map(posX));
  const maxX = Math.max(...game.tiles.map((tile) => posX(tile) + boxW));
  const minY = Math.min(...game.tiles.map(posY));
  const maxY = Math.max(...game.tiles.map((tile) => posY(tile) + boxH));
  const W = maxX - minX + PAD_X * 2;
  const H = maxY - minY + PAD_Y * 2;
  const sorted = [...visible].sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
  const place = (tile: MahjongTile) => ({
    left: `${((posX(tile) - minX + PAD_X) / W) * 100}%`,
    top: `${((posY(tile) - minY + PAD_Y) / H) * 100}%`,
    width: `${(boxW / W) * 100}%`,
    height: `${(boxH / H) * 100}%`,
  });
  return (
    <div
      className="relative mx-auto w-full select-none"
      style={{ aspectRatio: `${W} / ${H}`, maxWidth: `min(96vw, 760px, calc((100dvh - 16rem) * ${(W / H).toFixed(3)}))` }}
      role="grid"
      aria-label="Mahjong tile board"
    >
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-emerald-900/90 via-emerald-800 to-teal-900 shadow-inner" />
      {sorted.map((tile) => {
        const isFree = freeIds.has(tile.id);
        const { glyph, colors } = faceStyle(tile.face, !isFree);
        const isMatch = matchIds.has(tile.id);
        const isSelected = game.selected === tile.id;
        const isHinted = hintIds.includes(tile.id);
        // Buried tiles get a depth shadow that grows with layer height plus a
        // dimming filter so covered faces read as partially hidden. Free tiles
        // keep their emerald glow instead.
        const depthShadow = !isFree
          ? `drop-shadow(0 ${2 + (tile.z / Math.max(1, zCount - 1)) * 4}px ${4 + (tile.z / Math.max(1, zCount - 1)) * 4}px rgba(0,0,0,0.45)) brightness(0.82) saturate(0.85)`
          : undefined;
        const style = { ...place(tile), ...colors, ...(depthShadow ? { filter: depthShadow } : {}) };
        return (
          <button
            key={tile.id}
            type="button"
            onClick={() => onPick(tile.id)}
            disabled={!isFree}
            aria-label={`Tile ${tile.id}${isFree ? " (free)" : " (blocked)"}`}
            className={`absolute rounded-[14%] border-2 shadow-[inset_0_2px_0_rgba(255,255,255,0.5),inset_0_-4px_0_rgba(0,0,0,0.14),0_4px_8px_rgba(0,0,0,0.35)] transition-all duration-150 ${
              isSelected
                ? "z-20 -translate-y-[8%] scale-[1.06] border-white ring-4 ring-amber-300 shadow-xl dark:ring-amber-400/60"
                : isHinted
                  ? "z-10 animate-pulse ring-4 ring-sky-300 dark:ring-sky-400/60"
                  : isMatch
                    ? "z-10 cursor-pointer ring-2 ring-sky-400/80 drop-shadow-[0_0_6px_rgba(56,189,248,0.45)] hover:-translate-y-[5%] hover:scale-[1.04] dark:ring-sky-300/60"
                    : isFree
                    ? "z-10 cursor-pointer ring-2 ring-emerald-300/70 drop-shadow-[0_0_6px_rgba(16,185,129,0.4)] hover:-translate-y-[5%] hover:scale-[1.04] hover:shadow-lg hover:ring-emerald-400 active:scale-100 dark:ring-emerald-300/50 dark:drop-shadow-[0_0_6px_rgba(16,185,129,0.55)]"
                    : "cursor-not-allowed"
            }`}
            style={style}
          >
            <span className="relative flex h-full w-full items-center justify-center font-serif font-bold leading-none" style={{ fontSize: "min(4.6vw, 24px)" }}>
              {glyph}
            </span>
            <span className={`absolute left-[7%] top-[6%] rounded-[3px] bg-black/10 px-0.5 text-[7px] font-bold leading-tight text-current dark:bg-white/10 ${isFree ? "opacity-60" : "opacity-30"}`}>{tile.face}</span>
          </button>
        );
      })}
      {vanishing.map((tile) => {
        const { glyph, colors } = faceStyle(tile.face);
        return (
          <div
            key={`ghost-${tile.id}`}
            aria-hidden="true"
            className="mahjong-vanish absolute z-30 flex items-center justify-center rounded-[14%] border-2 font-serif font-bold leading-none"
            style={{ ...place(tile), ...colors, fontSize: "min(4.6vw, 24px)" }}
          >
            {glyph}
          </div>
        );
      })}
    </div>
  );
}

// The board only needs to re-render when its own data changes — not on every
// timer tick — so the elapsed-time update doesn't re-render every tile.
const MahjongBoard = React.memo(MahjongBoardBase, (prev, next) =>
  prev.game === next.game &&
  prev.freeIds === next.freeIds &&
  prev.matchIds === next.matchIds &&
  prev.hintIds === next.hintIds &&
  prev.vanishing === next.vanishing
);
