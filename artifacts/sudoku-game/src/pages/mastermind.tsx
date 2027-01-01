import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import {
  BookOpen, Check, Clock3, Cloud, Delete, Flag, Hash, Heart, Home, Keyboard,
  LayoutGrid, Leaf, Moon, Palette, Pause, Play, RotateCcw, Scroll, Send, Shapes,
  Share2, Sparkles, Star, Sun, Timer, Trophy, Type, Undo2, Zap,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useImageTheme } from "@/hooks/use-image-theme";
import { useUnlockedImageThemes } from "@/hooks/use-unlocked-items";
import { ThemeIcon } from "@/components/theme-icons";
import { getSymbol, getTheme } from "@/lib/themes";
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
  MASTERMIND_LEVELS, MASTERMIND_DIFFICULTIES, MASTERMIND_VARIANTS, MASTERMIND_VARIANT_IDS,
  MASTERMIND_HINT_CAP, createMastermindGame, parseMastermindGame, serializeMastermindGame,
  setMastermindPeg, removeLastMastermindPeg, clearMastermindDraft, canSubmitMastermindGuess,
  submitMastermindGuess, canUseMastermindHint, useMastermindHint,
  mastermindSymbolSet, mastermindVariantById,
  type MastermindDifficulty, type MastermindVariant, type MastermindGameState, type MastermindSymbolDef,
} from "@/lib/mastermind";
import { recordMastermindCompletion } from "@/lib/mastermind-stats";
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

const SAVE_KEY = "brain-games-mastermind-session";
const ACCENT = "#e11d48";

type MastermindReward = { points: number; xpEarned: number; gemsEarned: number; isPersonalBest?: boolean; offline?: boolean; solved?: boolean };
type MastermindChallengeResult = {
  id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null;
  challengerUsername: string; challengedUsername: string;
  challengerPoints: number | null; challengedPoints: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  challengerTries?: number | null; challengedTries?: number | null;
  challengerSolved?: boolean | null; challengedSolved?: boolean | null;
};

type SavedGame = {
  difficulty: MastermindDifficulty;
  variant: MastermindVariant;
  seed: number;
  state: MastermindGameState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
};

const VARIANT_ICONS: Record<MastermindVariant, LucideIcon> = {
  numbers: Hash,
  colors: Palette,
  letters: Type,
  icons: Shapes,
};

const SYMBOL_ICONS: Record<string, LucideIcon> = {
  star: Star,
  heart: Heart,
  moon: Moon,
  sun: Sun,
  cloud: Cloud,
  leaf: Leaf,
  zap: Zap,
};

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Omit<SavedGame, "state"> & { state?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !MASTERMIND_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseMastermindGame(raw.difficulty, typeof raw.state === "string" ? raw.state : null);
    if (!state) return null;
    const variant = MASTERMIND_VARIANTS[raw.variant as MastermindVariant] ? raw.variant as MastermindVariant : "numbers";
    return {
      difficulty: raw.difficulty,
      variant,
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

const PEG_SIZES = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  palette: "h-9 w-9 text-xs sm:h-8 sm:w-8 sm:text-xs",
} as const;

const PEG_ICON_SIZES = { xs: 16, sm: 22, md: 28, lg: 34, palette: 18 } as const;

function Peg({
  def,
  size = "md",
  className = "",
  label,
  iconThemeId,
}: {
  def: MastermindSymbolDef;
  size?: keyof typeof PEG_SIZES;
  className?: string;
  label?: string;
  iconThemeId?: string;
}) {
  const displayLabel = label ?? def.label;
  if (def.icon) {
    const Icon = SYMBOL_ICONS[def.icon];
    return (
      <span
        className={`inline-grid shrink-0 place-items-center rounded-full border-2 font-bold shadow-sm ${PEG_SIZES[size]} ${className}`}
        style={{ color: def.color, borderColor: def.color, backgroundColor: `${def.color}1f` }}
        title={displayLabel}
        aria-label={displayLabel}
      >
        {iconThemeId
          ? <ThemeIcon themeId={iconThemeId} value={def.value + 1} size={PEG_ICON_SIZES[size]} />
          : Icon ? <Icon className="h-1/2 w-1/2" strokeWidth={2.5} /> : def.label.slice(0, 1)}
      </span>
    );
  }
  if (def.text) {
    return (
      <span
        className={`inline-grid shrink-0 place-items-center rounded-full font-black text-white shadow-sm ${PEG_SIZES[size]} ${className}`}
        style={{ backgroundColor: def.color }}
        title={displayLabel}
        aria-label={displayLabel}
      >
        {def.text}
      </span>
    );
  }
  return (
    <span
      className={`inline-block shrink-0 rounded-full border-2 border-white/70 shadow-sm ${PEG_SIZES[size]} ${className}`}
      style={{ backgroundColor: def.color }}
      title={displayLabel}
      aria-label={displayLabel}
    />
  );
}

function FeedbackDots({ exact, misplaced, total }: { exact: number; misplaced: number; total: number }) {
  const dots = Array.from({ length: total }, (_, i) =>
    i < exact ? "exact" : i < exact + misplaced ? "misplaced" : "miss",
  );
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="grid grid-cols-2 gap-0.5" aria-hidden="true">
        {dots.map((kind, i) => (
          <span
            key={i}
            className={`h-2.5 w-2.5 rounded-full ${
              kind === "exact" ? "bg-emerald-400" : kind === "misplaced" ? "bg-amber-400" : "bg-white/15"
            }`}
          />
        ))}
      </span>
      <span className="sr-only">{exact} exact, {misplaced} misplaced</span>
      <span className="hidden text-[10px] font-semibold tabular-nums text-white/75 sm:inline">
        {exact}<span className="text-emerald-300">●</span> {misplaced}<span className="text-amber-300">●</span>
      </span>
    </span>
  );
}

export default function MastermindPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { themeId: imageThemeId, setThemeId } = useImageTheme();
  const { imageThemes } = useUnlockedImageThemes(profileId);
  const availableThemeId = imageThemes.some((theme) => theme.id === imageThemeId) ? imageThemeId : imageThemes[0]?.id ?? "shapes";
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = MASTERMIND_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? MASTERMIND_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? MASTERMIND_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [selectedVariant, setSelectedVariant] = React.useState<MastermindVariant>("numbers");
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<MastermindReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<MastermindChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [hintMessage, setHintMessage] = React.useState<string | null>(null);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [selectedSlot, setSelectedSlot] = React.useState<number | null>(null);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const finishTimerRef = React.useRef<number | null>(null);
  const hintTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<MastermindGameState | null>(null);
  const elapsedRef = React.useRef(0);
  const historyScrollRef = React.useRef<HTMLDivElement | null>(null);
  elapsedRef.current = elapsed;

  usePageMeta({
    title: "Mastermind Game | Play Brain Games",
    description: "Crack the hidden code using exact and misplaced feedback — numbers, colors, letters, and icons across four difficulty levels, with daily challenges and duels.",
    path: "/mastermind",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      setGame(saved); setElapsed(saved.elapsed); stateRef.current = saved.state; setSelectedVariant(saved.variant);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, resumeNonce]);

  React.useEffect(() => {
    stateRef.current = game?.state ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.state]);

  React.useEffect(() => {
    if (!game || !started || runFinished || paused || game.state.status !== "playing") return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.savedAt, started, runFinished, paused, game?.state.status]);

  React.useEffect(() => {
    if (game && !runFinished) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeMastermindGame(game.state), elapsed, savedAt: game.savedAt }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
  }, []);

  const applyState = (next: MastermindGameState) => {
    stateRef.current = next;
    setGame((current) => current ? { ...current, state: next } : current);
  };

  const labelForSymbol = React.useCallback((variant: MastermindVariant, def: MastermindSymbolDef | undefined) => {
    if (!def) return "?";
    return variant === "icons" ? getSymbol(getTheme(imageThemeId), def.value + 1) : def.label;
  }, [imageThemeId]);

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
          const created = await customFetch<{ id: number }>("/api/mastermind-games", {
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
      let result: MastermindReward;
      try {
        result = await customFetch<MastermindReward>(`/api/mastermind-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            tries: completed.state.guesses.length,
            tipsUsed: completed.state.hintsUsed,
            solved: completed.state.status === "won",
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
        queryClient.invalidateQueries({ queryKey: [`/api/mastermind-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["mastermind-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Mastermind] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const finishRound = React.useCallback((finalState: MastermindGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.status === "won";
    const updated: SavedGame = { ...current, state: finalState };
    setGame(updated);
    setRunFinished(true);
    if (won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.note();
      recordMastermindCompletion(profileId, current.difficulty, finalState.guesses.length, elapsedRef.current);
    } else {
      sounds.gameover();
    }
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated, elapsedRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const scheduleFinish = React.useCallback((state: MastermindGameState) => {
    if (state.status === "playing" || finishedRef.current || finishTimerRef.current !== null) return;
    finishTimerRef.current = window.setTimeout(() => {
      finishTimerRef.current = null;
      const latest = stateRef.current;
      if (latest && latest.status !== "playing") finishRound(latest);
    }, 650);
  }, [finishRound]);

  const placePeg = (value: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused) return;
    const target = current.draft.length < current.codeLength
      ? selectedSlot !== null && selectedSlot < current.draft.length
        ? selectedSlot
        : current.draft.length
      : selectedSlot !== null && selectedSlot < current.codeLength
        ? selectedSlot
        : current.codeLength - 1;
    const next = setMastermindPeg(current, target, value);
    if (!next) return;
    if (!started) setStarted(true);
    setHintMessage(null);
    setSelectedSlot(next.draft.length >= next.codeLength ? target : null);
    sounds.click();
    applyState(next);
  };

  const selectDraftSlot = (slot: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.status !== "playing") return;
    if (slot < 0 || slot >= current.draft.length) return;
    sounds.click();
    setSelectedSlot(slot);
  };

  const removePeg = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused) return;
    const next = removeLastMastermindPeg(current);
    if (!next) return;
    setSelectedSlot((slot) => slot !== null && slot >= next.draft.length ? null : slot);
    sounds.click();
    applyState(next);
  };

  const clearDraft = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused) return;
    const next = clearMastermindDraft(current);
    if (!next) return;
    setSelectedSlot(null);
    sounds.click();
    applyState(next);
  };

  const submitDraft = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused) return;
    if (!canSubmitMastermindGuess(current)) return;
    const next = submitMastermindGuess(current);
    if (!next) return;
    if (!started) setStarted(true);
    if (next.status === "won") sounds.note(); else sounds.click();
    setSelectedSlot(null);
    applyState(next);
    if (next.status !== "playing") scheduleFinish(next);
  };

  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = activeGameRef.current;
    const state = stateRef.current;
    if (!current || !state || runFinished || paused || state.status !== "playing") return;
    if (!canUseMastermindHint(state)) {
      setHintMessage(`All ${MASTERMIND_HINT_CAP} hints used for this code.`);
      return;
    }
    const next = useMastermindHint(state);
    if (!next) return;
    sounds.click();
    const position = next.revealed[next.revealed.length - 1];
    const symbols = mastermindSymbolSet(current.variant, state.symbolCount);
    setHintMessage(`Hint: position ${position + 1} is ${labelForSymbol(current.variant, symbols[state.secret[position]])}.`);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintMessage(null), 4000);
    applyState(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runFinished, paused, sounds, labelForSymbol]);
  const hint = useGameHint(game?.state.hintsUsed ?? 0, applyHint);

  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) return;
      const key = event.key.toLowerCase();
      if (key === "p" || key === " ") { event.preventDefault(); setPaused((p) => !p); return; }
      if (paused || game.state.status !== "playing") return;
      const current = stateRef.current;
      if (!current) return;
      if (key === "backspace") { event.preventDefault(); removePeg(); }
      else if (key === "enter") { event.preventDefault(); submitDraft(); }
      else if (key === "escape" || key === "c") { event.preventDefault(); clearDraft(); }
      else if (key === "z" || key === "u") { event.preventDefault(); removePeg(); }
      else if (/^[1-7]$/.test(key)) {
        const value = Number(key) - 1;
        if (value < current.symbolCount) placePeg(value);
      } else if (/^[a-g]$/.test(key)) {
        const value = key.charCodeAt(0) - 97;
        if (value < current.symbolCount) placePeg(value);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, runFinished, paused, selectedSlot]);

  const startGame = (
    level: MastermindDifficulty,
    variant: MastermindVariant = selectedVariant,
    dailyDate?: string,
    seed?: number,
    existingGameId?: number,
    challengeId?: number,
  ) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? (dailyDate ? Number(dailyDate.replaceAll("-", "")) : Math.floor(Math.random() * 2_147_483_647) + 1);
    const nextState = createMastermindGame(level, boardSeed);
    const nextGame: SavedGame = {
      difficulty: level, variant, seed: boardSeed, state: nextState, elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    stateRef.current = nextState;
    finishedRef.current = false;
    setSelectedVariant(variant);
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false);
    setRunFinished(false); setPaused(false); setStarted(false); setSelectedSlot(null);
    setElapsed(0); setHintMessage(null); setChallengeResult(null);
    setLocation(dailyDate
      ? `/mastermind?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}&variant=${variant}`
      : challengeId
        ? `/mastermind?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}&variant=${variant}`
        : `/mastermind?play=1&difficulty=${level}&seed=${boardSeed}&variant=${variant}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/mastermind-games", {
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
    const requestedDifficulty = query.get("difficulty") as MastermindDifficulty | null;
    const dailyDate = query.get("dailyDate");
    const challengeIdRaw = Number(query.get("challengeId"));
    const isShared = Boolean(dailyDate) || (Number.isInteger(challengeIdRaw) && challengeIdRaw > 0);
    const requestedValid = requestedDifficulty && MASTERMIND_LEVELS[requestedDifficulty] ? requestedDifficulty : null;
    const level = requestedValid && (isShared || availableDifficulties.includes(requestedValid))
      ? requestedValid
      : availableDifficulties[0];
    if (!level) return;
    const variantRaw = query.get("variant");
    const variant = variantRaw && mastermindVariantById(variantRaw) ? variantRaw as MastermindVariant : selectedVariant;
    const seedValue = Number(query.get("seed"));
    const existingGameId = Number(query.get("gameId"));
    const challengeId = Number(query.get("challengeId"));
    startGame(level, variant, dailyDate && /^\d{4}-\d{2}-\d{2}$/.test(dailyDate) ? dailyDate : undefined,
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
        const detail = await customFetch<MastermindChallengeResult>(`/api/mastermind-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/mastermind");
    const cfg = MASTERMIND_LEVELS[game.difficulty];
    const variant = mastermindVariantById(game.variant) ?? MASTERMIND_VARIANTS.numbers;
    const symbols = mastermindSymbolSet(game.variant, game.state.symbolCount);
    const secret = game.state.secret.map((value) => labelForSymbol(game.variant, symbols[value])).join(" · ");
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline && game.state.status === "won"
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      game.state.status === "won"
        ? `🔐 ${cfg.label} Mastermind (${variant.label}): cracked the code in ${game.state.guesses.length}/${cfg.maxGuesses} tries and ${fmt(elapsed)}!`
        : `🔐 ${cfg.label} Mastermind (${variant.label}): the code was ${secret}. Can you crack yours faster?`,
      `🎯 ${game.state.guesses.length} tries · 💡 ${game.state.hintsUsed} hints`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Mastermind result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: ACCENT,
        filename: "mastermind-result.png",
      });
      if (result === "downloaded") toast.success("Result link copied — paste it into your message!", { duration: 3000 });
    } catch {
      await shareCardFallback(lines);
    }
  };
  const fmt = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
  const currentRow = game ? game.state.guesses.length : 0;

  React.useEffect(() => {
    const container = historyScrollRef.current;
    const row = container?.querySelector<HTMLElement>('[data-current-row="true"]');
    if (!container || !row) return;
    const cRect = container.getBoundingClientRect();
    const rRect = row.getBoundingClientRect();
    if (rRect.bottom > cRect.bottom) container.scrollTop += rRect.bottom - cRect.bottom + 8;
    else if (rRect.top < cRect.top) container.scrollTop -= cRect.top - rRect.top + 8;
  }, [currentRow, game?.state.status, game?.savedAt]);

  const finished = Boolean(game && runFinished);

  if (finished && game) {
    const cfg = MASTERMIND_LEVELS[game.difficulty];
    const won = game.state.status === "won";
    const variantDef = mastermindVariantById(game.variant) ?? MASTERMIND_VARIANTS.numbers;
    const symbols = mastermindSymbolSet(game.variant, game.state.symbolCount);
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className={`relative isolate overflow-hidden rounded-2xl p-5 text-center shadow-lg sm:p-6 ${won ? "bg-primary text-primary-foreground" : "bg-slate-800 text-white"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🔒"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/75">{game.dailyDate ? "Daily Mastermind complete" : won ? "Mastermind solved" : "Out of tries"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "You cracked the code!" : "The code got away"}</h1>
          <p className="text-sm text-white/85">{cfg.label} · {cfg.codeLength} pegs · {cfg.symbolCount} symbols · {fmt(elapsed)} · {game.state.guesses.length}/{cfg.maxGuesses} tries · {game.state.hintsUsed} hints</p>
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1" aria-label={`Secret code: ${game.state.secret.map((v) => labelForSymbol(game.variant, symbols[v])).join(", ")}`}>
            <span className="text-xs font-semibold uppercase tracking-wide text-white/70">Secret</span>
            {game.state.secret.map((value, i) => <Peg key={i} def={symbols[value]} size="sm" label={labelForSymbol(game.variant, symbols[value])} iconThemeId={game.variant === "icons" ? imageThemeId : undefined} />)}
          </div>
          {game.dailyDate && <p className="text-sm font-semibold text-white/90">📅 Today&apos;s shared daily code</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-white">🏆 New personal best!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-white">⚔️ Challenge result submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          {!won && <p className="text-xs text-white/70">Failed codes score 0 points — try again to earn rewards and XP.</p>}
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=mastermind")}><Trophy className="h-4 w-4"/> Return to Mastermind challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.variant, game.dailyDate, game.seed)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="space-y-4 rounded-xl border border-border bg-background p-3 sm:p-4">
          <div>
            <h2 className="text-center text-sm font-bold">Choose your next Mastermind code</h2>
            <p className="mt-1 text-center text-xs text-muted-foreground">Your display style stays {variantDef.label}. Choosing another level starts a new secret code.</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Difficulty</legend>
            <div className="grid grid-cols-2 gap-2">
              {availableDifficulties.map((id) => {
                const level = MASTERMIND_LEVELS[id];
                const active = id === game.difficulty;
                return <button key={id} type="button" onClick={() => startGame(id, game.variant)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-rose-500 bg-rose-50 dark:bg-rose-950/30" : "border-border hover:border-rose-300 hover:bg-rose-50/60 dark:hover:bg-rose-950/20"}`}>
                  <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{level.description}</span>
                </button>;
              })}
            </div>
          </fieldset>
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/mastermind-daily-challenge" hrefFor={(c) => `/mastermind?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}&variant=${game.variant}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/mastermind-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/mastermind")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=mastermind")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Hash, label: "Tries", value: `${game.state.guesses.length}/${cfg.maxGuesses}` },
          { icon: Sparkles, label: "Hints used", value: `${game.state.hintsUsed}/${MASTERMIND_HINT_CAP}` },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-rose-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-rose-200 bg-card p-4 text-center dark:border-rose-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished in {fmt(elapsed)}. Waiting for your opponent to finish…</p> : (() => {
          const isChallenger = challengeResult.challengerId === profileId;
          const mine = isChallenger ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = isChallenger ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const myTries = isChallenger ? challengeResult.challengerTries : challengeResult.challengedTries;
          const theirTries = isChallenger ? challengeResult.challengedTries : challengeResult.challengerTries;
          const opponent = isChallenger ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points{myTries != null ? ` (${myTries} tries)` : ""} · {opponent}: {theirs ?? 0} points{theirTries != null ? ` (${theirTries} tries)` : ""}</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? MASTERMIND_LEVELS[game.difficulty] : null;
  const activeVariant = game?.variant ?? selectedVariant;
  const variantDef = mastermindVariantById(activeVariant) ?? MASTERMIND_VARIANTS.numbers;
  const symbols = game ? mastermindSymbolSet(activeVariant, game.state.symbolCount) : mastermindSymbolSet(activeVariant, 7);
  const canUseHintNow = Boolean(game && game.state.status === "playing" && !paused && canUseMastermindHint(game.state));
  const canSubmit = Boolean(game && canSubmitMastermindGuess(game.state));
  const canPlace = Boolean(game && game.state.status === "playing" && !paused);

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title="Mastermind"
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Crack the hidden code"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId="mastermind"
      className="border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-amber-50 shadow-rose-500/10 dark:border-rose-800/60 dark:from-rose-950/60 dark:via-card dark:to-amber-950/50"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/mastermind?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-rose-300/60 bg-card px-3 py-2.5 text-left transition hover:bg-rose-50 dark:border-rose-800/50 dark:hover:bg-rose-950/30 sm:px-4 sm:py-3"><RotateCcw className="h-4 w-4 shrink-0 text-rose-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-rose-700 dark:text-rose-300">Resume Mastermind</span><span className="block text-xs text-muted-foreground">{MASTERMIND_LEVELS[saved.difficulty].label} · {mastermindVariantById(saved.variant)?.label ?? "Numbers"} · {saved.state.guesses.length}/{saved.state.maxGuesses} tries used</span></span><span className="text-lg text-rose-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="relative isolate overflow-hidden rounded-2xl border-2 border-rose-200/80 bg-gradient-to-br from-white via-rose-50 to-amber-50 p-3 shadow-xl shadow-rose-500/10 dark:border-rose-800/50 dark:from-card dark:via-rose-950/35 dark:to-amber-950/30 sm:p-5">
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-rose-300/25 blur-2xl dark:bg-rose-400/10" />
              <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-rose-200/70 bg-white/65 px-3 py-3 dark:border-rose-800/50 dark:bg-slate-950/20 sm:flex">
                <GameCover game="mastermind" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
                <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to crack the code?</h2><p className="text-xs leading-relaxed text-muted-foreground">Guess the secret order. Green feedback = right peg, right place; amber = right peg, wrong place.</p></div>
                <div className="hidden items-center gap-1 rounded-lg border border-rose-200/70 bg-white/70 p-1.5 sm:flex dark:border-rose-800/50 dark:bg-slate-950/30">
                  {mastermindSymbolSet(selectedVariant, 4).map((def) => <Peg key={def.value} def={def} size="xs" label={labelForSymbol(selectedVariant, def)} iconThemeId={selectedVariant === "icons" ? imageThemeId : undefined} />)}
                </div>
              </div>
              <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-rose-700 dark:text-rose-300 sm:block">Choose Difficulty</p>
              <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
                {availableDifficulties.map((id) => {
                  const level = MASTERMIND_LEVELS[id];
                  return <button key={id} onClick={() => startGame(id, selectedVariant)} className="group flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-rose-200/80 bg-gradient-to-br from-rose-50 to-amber-50 p-2 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md active:scale-[0.98] sm:min-h-[92px] sm:p-3 dark:border-rose-800/60 dark:from-rose-950/45 dark:to-amber-950/35">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-rose-500/10 text-rose-600 group-hover:bg-rose-500/20 sm:h-9 sm:w-9"><LevelTierIcon label={level.label} /></span>
                    <span className="text-sm font-bold leading-tight">{level.label}</span>
                    <span className="text-[10px] leading-tight text-muted-foreground">{level.description}</span>
                  </button>;
                })}
              </div>
              <div className="relative z-10 mt-4 border-t border-rose-200/70 pt-3 dark:border-rose-800/50">
                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-rose-700 dark:text-rose-300">Peg Style</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {MASTERMIND_VARIANT_IDS.map((id) => {
                    const def = MASTERMIND_VARIANTS[id];
                    const Icon = VARIANT_ICONS[id];
                    const selected = selectedVariant === id;
                    return <button key={id} type="button" onClick={() => setSelectedVariant(id)} aria-pressed={selected} className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-2 py-1.5 text-center transition ${selected ? "border-rose-500 bg-rose-50 dark:bg-rose-950/40" : "border-border bg-card hover:border-rose-300"}`}>
                      <span className="flex items-center gap-1 text-xs font-bold"><Icon className="h-3.5 w-3.5" /> {def.label}</span>
                      <span className="text-[10px] leading-tight text-muted-foreground">{def.description}</span>
                    </button>;
                  })}
                </div>
                {selectedVariant === "icons" && <select aria-label="Mastermind icon set" value={availableThemeId} onChange={(event) => setThemeId(event.target.value)} className="mt-2 h-9 w-full rounded-lg border border-rose-200 bg-background px-2 text-xs font-semibold text-foreground">{imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}</select>}
                <div className="mt-2 flex items-center justify-center gap-1.5 rounded-lg border border-rose-200/70 bg-white/60 px-2 py-1.5 dark:border-rose-800/50 dark:bg-slate-950/20">
                  {mastermindSymbolSet(selectedVariant, 7).map((def) => <Peg key={def.value} def={def} size="sm" label={labelForSymbol(selectedVariant, def)} iconThemeId={selectedVariant === "icons" ? imageThemeId : undefined} />)}
                </div>
              </div>
            </div>
            <div className="min-w-0 space-y-3 sm:space-y-4">
              <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
                <button onClick={() => setLocation("/profile?tab=mastermind")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-rose-300 hover:bg-muted/50 sm:p-3"><LayoutGrid className="h-5 w-5 shrink-0 text-rose-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best tries &amp; times</span></span></button>
                <button onClick={() => setLocation("/leaderboard/mastermind")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-rose-300 hover:bg-muted/50 sm:p-3"><Trophy className="h-5 w-5 shrink-0 text-rose-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
              </div>
              <button onClick={() => setLocation("/mastermind-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-left transition hover:bg-rose-100 sm:px-4 sm:py-3 dark:border-rose-800/40 dark:bg-rose-950/40 dark:hover:bg-rose-950/30">
                <span className="text-lg leading-none">🔥</span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Mastermind</span><span className="block text-xs text-muted-foreground">One shared secret code each day</span></span>
                <span className="text-rose-500">→</span>
              </button>
              <ChallengeFriendButton gameType="mastermind" gameMode={gameMode} profileId={profileId} />
              <div className="home-info-links flex items-center justify-center gap-4 rounded-xl border border-border bg-card px-3 py-2 sm:gap-6 sm:px-4 sm:py-2.5 lg:gap-3">
                <button onClick={() => setInfoModal("rules")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><BookOpen className="h-3.5 w-3.5" /> Rules</button>
                <span className="text-border">·</span>
                <button onClick={() => setInfoModal("controls")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Keyboard className="h-3.5 w-3.5" /> Controls</button>
                <span className="text-border">·</span>
                <button onClick={() => setInfoModal("backstory")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Scroll className="h-3.5 w-3.5" /> Backstory</button>
              </div>
            </div>
          </div>
          <MobileContentDisclosure id="mastermind-guidance" title="More Mastermind guidance" className="rounded-2xl border border-rose-400/25 bg-card p-5 sm:p-6">
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Mastermind</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  A secret code is hidden in a specific order. Place one peg in each slot and
                  submit your guess to learn how many pegs are exact matches and how many are
                  misplaced. Use the feedback to crack the code before you run out of tries.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Green means exact</h3>
                  <p className="mt-1">A green dot means that peg appears in the secret and is already in the right position. Leave it where it is.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Amber means misplaced</h3>
                  <p className="mt-1">An amber dot means the symbol is in the code but belongs in a different slot. Rearrange it on your next guess.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Use your first guess wisely</h3>
                  <p className="mt-1">Duplicates are capped by how often a symbol appears in the secret. Start with different symbols to gather information quickly.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and duels deal both players the identical secret code, regardless of the peg style you pick — changing style restarts with the same shared code. Only your deduction decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>
        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          <div className="relative mx-auto w-full max-w-[540px]">
            <div className="relative rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-rose-950 p-2.5 shadow-lg shadow-slate-900/30 sm:p-4">
              <div className="mb-2 flex items-center justify-between gap-2 px-1 text-[11px] text-white/65">
                <span className="font-semibold uppercase tracking-wider">Secret code</span>
                <span>{game.state.guesses.length}/{game.state.maxGuesses} tries</span>
              </div>
              <div className="mb-3 flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2">
                {game.state.secret.map((value, i) => {
                  const shown = game.state.revealed.includes(i);
                  return shown
                    ? <Peg key={i} def={symbols[value]} size="md" className="ring-2 ring-amber-300" label={labelForSymbol(activeVariant, symbols[value])} iconThemeId={activeVariant === "icons" ? imageThemeId : undefined} />
                    : <span key={i} className="inline-grid h-10 w-10 place-items-center rounded-full border-2 border-dashed border-white/20 text-sm font-bold text-white/35" aria-label="Hidden peg">?</span>;
                })}
              </div>
              <div ref={historyScrollRef} className="relative max-h-[196px] space-y-1.5 overflow-y-auto overscroll-contain pr-0.5 sm:max-h-[360px]" role="list" aria-label="Guess history">
                {Array.from({ length: game.state.maxGuesses }, (_, rowIndex) => {
                  const entry = game.state.guesses[rowIndex];
                  const isCurrent = rowIndex === currentRow && game.state.status === "playing";
                  const isActive = entry !== undefined || isCurrent;
                  const pegs = entry ? entry.guess : isCurrent ? game.state.draft : [];
                  return (
                    <div
                      key={rowIndex}
                      role="listitem"
                      data-current-row={isCurrent ? "true" : undefined}
                      className={`grid min-h-11 grid-cols-[1.1rem_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border px-2 py-1 transition ${isCurrent ? "border-rose-400/60 bg-rose-400/[0.08]" : isActive ? "border-white/10 bg-white/[0.05]" : "border-transparent bg-white/[0.015]"}`}
                    >
                      <span className={`text-center text-[10px] font-bold tabular-nums ${isCurrent ? "text-rose-300" : "text-white/35"}`}>{rowIndex + 1}</span>
                      <div className="flex items-center gap-1.5">
                        {Array.from({ length: game.state.codeLength }, (_, slot) => {
                          const value = pegs[slot];
                          if (value === undefined) {
                            return <span key={slot} className={`inline-block h-8 w-8 rounded-full border-2 border-dashed ${isCurrent && slot === pegs.length ? "border-rose-300/60" : "border-white/12"}`} />;
                          }
                          const label = labelForSymbol(activeVariant, symbols[value]);
                          const peg = <Peg def={symbols[value]} size="sm" label={label} iconThemeId={activeVariant === "icons" ? imageThemeId : undefined} />;
                          if (!isCurrent || entry) {
                            return <React.Fragment key={slot}>{peg}</React.Fragment>;
                          }
                          const selected = selectedSlot === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              disabled={paused}
                              onClick={() => selectDraftSlot(slot)}
                              aria-label={`Position ${slot + 1}: ${label}. Tap to change this peg`}
                              aria-pressed={selected}
                              title="Tap to change this peg"
                              className={`rounded-full p-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${selected ? "ring-2 ring-amber-300 ring-offset-2 ring-offset-slate-900" : "hover:ring-2 hover:ring-white/40"}`}
                            >
                              {peg}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex min-w-12 justify-end">
                        {entry ? <FeedbackDots exact={entry.exact} misplaced={entry.misplaced} total={game.state.codeLength} /> : <span className="text-[10px] font-semibold uppercase tracking-wide text-white/30">{isCurrent ? "Your guess" : ""}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
              {paused && <div className="absolute inset-0 grid place-items-center rounded-2xl bg-slate-950/75 backdrop-blur-sm">
                <div className="text-center text-white"><Pause className="mx-auto mb-1 h-7 w-7" /><p className="font-bold">Paused</p><p className="text-xs text-white/65">The timer is frozen</p></div>
              </div>}
            </div>
          </div>

          <div className="mx-auto mt-3 w-full max-w-[540px] space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-muted-foreground">{selectedSlot !== null ? "Pick a replacement peg" : "Pick a peg"}</span>
              <span className="text-[11px] text-muted-foreground">{selectedSlot !== null && game.state.draft.length > 0 ? `Editing peg ${selectedSlot + 1}` : `${game.state.draft.length}/${game.state.codeLength} placed`}</span>
            </div>
            <div className="mx-auto w-full overflow-x-auto overscroll-x-contain rounded-2xl border bg-background/70 p-1.5 sm:max-w-[300px] sm:p-1.5">
              <div className="flex w-max flex-nowrap gap-1">
                {symbols.map((def) => {
                  const label = labelForSymbol(activeVariant, def);
                  return (
                    <button
                      key={def.value}
                      type="button"
                      disabled={!canPlace}
                      onClick={() => placePeg(def.value)}
                      aria-label={`Place ${label}`}
                      title={label}
                      className="shrink-0 rounded-full p-0 transition hover:scale-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 sm:p-0.5"
                    >
                      <Peg def={def} size="palette" label={label} iconThemeId={activeVariant === "icons" ? imageThemeId : undefined} />
                    </button>
                  );
                })}
              </div>
            </div>
            <Button onClick={submitDraft} disabled={!canSubmit || paused} className="w-full gap-2 bg-rose-600 text-white hover:bg-rose-700">
              <Send className="h-4 w-4" /> Submit guess
            </Button>
            <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 pt-1 text-center text-[11px] text-muted-foreground">
              {paused
                ? "Game paused — press P or Resume to continue"
                : game.state.status !== "playing"
                  ? (game.state.status === "won" ? "Code cracked!" : "Out of tries — revealing the secret…")
                  : game.state.draft.length === game.state.codeLength
                    ? "Guess ready — tap a peg to change it, or submit"
                    : <>
                        <span>Row {currentRow + 1} of {game.state.maxGuesses}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
                          exact match
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" aria-hidden="true" />
                          misplaced
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{variantDef.label} style</span>
                      </>}
            </p>
          </div>

          <GameStatsBar
            accent="rose"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "tries", icon: Check, value: `${game.state.guesses.length}/${game.state.maxGuesses}`, suffix: "tries" },
              { key: "hints", icon: Sparkles, value: `${game.state.hintsUsed}/${MASTERMIND_HINT_CAP}`, suffix: "hints" },
            ]}
          >
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={game.state.draft.length === 0 || game.state.status !== "playing" || paused} onClick={removePeg} aria-label="Remove last peg"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={game.state.draft.length === 0 || game.state.status !== "playing" || paused} onClick={clearDraft} aria-label="Clear guess"><Delete className="h-4 w-4" /><span className="hidden sm:inline">Clear</span></Button>
            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.state.hintsUsed} canRequest={hint.canRequest && canUseHintNow} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
            <GameSoundToggle sounds={sounds} />
            {game.state.status === "playing" && (
              <select aria-label="Peg style" title="Changing peg style starts a new game" value={game.variant} onChange={(event) => { const next = event.target.value as MastermindVariant; if (game.dailyDate || game.challengeId) startGame(game.difficulty, next, game.dailyDate, game.seed, game.gameId, game.challengeId); else startGame(game.difficulty, next); }} className="h-8 shrink-0 rounded-lg border border-rose-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-rose-400 dark:border-rose-800">
                {MASTERMIND_VARIANT_IDS.map((id) => <option key={id} value={id}>{MASTERMIND_VARIANTS[id].label}</option>)}
              </select>
            )}
            {game.variant === "icons" && <select aria-label="Mastermind icon set" value={availableThemeId} onChange={(event) => setThemeId(event.target.value)} className="h-8 max-w-28 shrink-0 rounded-lg border border-rose-200 bg-background px-2 text-[11px] font-semibold text-foreground">{imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}</select>}
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as MastermindDifficulty, game.variant)} className="h-8 shrink-0 rounded-lg border border-rose-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-rose-400 dark:border-rose-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{MASTERMIND_LEVELS[id].label}</option>)}
              </select>
            ) : null}
          </GameStatsBar>
          {hintMessage && <p className="mt-2 text-center text-xs font-semibold text-amber-600 dark:text-amber-400" role="status">{hintMessage}</p>}
        </section>}
      </section>
    </div>

    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-rose-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Crack the hidden ordered code by submitting guesses and using exact / misplaced feedback.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy, Medium, Hard, or Expert. Every level gives 12 tries; higher levels add more pegs and symbols.",
              "Pick a peg style: numbers, colors, letters, or icons. Icon pegs use the icon set selected in Theme. Changing style during a game starts a new game.",
              "Fill every slot in the current row with a symbol, then submit the guess. Repeats are allowed.",
              "Green dots show exact matches: the right symbol in the right position. Amber dots show misplaced matches: the right symbol in the wrong position.",
              "Each symbol counts only as many times as it appears in the secret, so duplicates never over-count.",
              "Crack the exact code to win. Run out of tries and the game ends with no points.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-500/10 text-xs font-bold text-rose-700 dark:text-rose-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Ranked points use the unified level model: the level sets a base scaled by game effort and par time, then a 0.60×–1.20× curve where fewer guesses supply the move/guess bonus (up to +10%) and hints cost 20% each (floor 40%). An unsolved code scores 0; a solved code has a 10-point floor. Solving awards XP and 💎 gems.</p>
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
                ["Tap a symbol", "Adds that peg to the next empty slot in the current guess"],
                ["Undo button", "Removes the last peg from the current guess"],
                ["Clear button", "Removes every peg from the current guess"],
                ["Submit guess", "Locks in a full row and shows exact / misplaced feedback"],
                ["Hint button", "Reveals one position of the secret code (max 3 per game)"],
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
                ["1–7", "Place the matching symbol (numbers, colors, icons, or letters A–G)"],
                ["A–G", "Place the matching letter when playing with Letters"],
                ["Backspace or Z", "Remove the last peg"],
                ["Enter", "Submit the current guess"],
                ["C or Esc", "Clear the current guess"],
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
            Mastermind is the classic code-breaking duel of pure deduction. A
            secret code is chosen with a fixed length and a limited set of
            symbols — your job is to reconstruct it one guess at a time.
          </p>
          <p>
            After each guess, the board tells you how many pegs are exact
            matches and how many are misplaced. There is no luck in the
            feedback: with careful guesses you can narrow the code down to one
            answer before your tries run out.
          </p>
          <p>
            Four levels grow from a 4-peg, 4-symbol Easy code up to a 5-peg,
            7-symbol Expert code, and every level gives you 12 tries. Choose
            numbers, colors, letters, or icons for how pegs look — icon pegs use
            the icon set selected in Theme — then take on the shared daily
            challenge or a head-to-head duel.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
