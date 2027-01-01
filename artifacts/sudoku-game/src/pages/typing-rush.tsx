import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, Flag, Gauge, Home, Keyboard, LayoutGrid, ListChecks, Pause, Play, RotateCcw, Scroll, Share2, SkipForward, Target, Timer, Trophy, Zap } from "lucide-react";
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
  createTypingRushGame, parseTypingRushGame, serializeTypingRushGame,
  typingRushRemainingSeconds, typingRushDuration, typingRushInputStatus,
  typingRushAccuracy, typingRushWpm, typingRushScore, typingRushGameScore,
  currentTypingRushPrompt, registerTypingRushMistake,
  highlightTypingRushPrompt,
  completeTypingRushPrompt, skipTypingRushPrompt, advanceTypingRushClock,
  applyTypingRushTimeHint,
  TYPING_RUSH_LEVELS, TYPING_RUSH_DIFFICULTIES, TYPING_RUSH_TIME_HINT_SECONDS, TYPING_RUSH_MAX_TIME_HINTS,
  type TypingRushDifficulty, type TypingRushGameState,
} from "@/lib/typing-rush";
import { recordTypingRushCompletion } from "@/lib/typing-rush-stats";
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

const SAVE_KEY = "brain-games-typing-rush-session";
const ACCENT = "#0284c7";

type TypingRushReward = { points: number; xpEarned: number; gemsEarned: number; isPersonalBest?: boolean; offline?: boolean };
type TypingRushChallengeResult = {
  id: number; status: string; challengerId: number; challengedId: number | null; winnerId: number | null;
  challengerUsername: string; challengedUsername: string;
  challengerPoints: number | null; challengedPoints: number | null;
  challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null;
  challengerPromptsCompleted: number | null; challengedPromptsCompleted: number | null;
};

type SavedGame = {
  difficulty: TypingRushDifficulty;
  seed: number;
  state: TypingRushGameState;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
};

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Omit<SavedGame, "state"> & { state?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !TYPING_RUSH_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseTypingRushGame(raw.difficulty, typeof raw.state === "string" ? raw.state : null);
    if (!state || state.finishedAt !== null) return null;
    return {
      difficulty: raw.difficulty,
      seed: raw.seed,
      state,
      savedAt: Number.isFinite(raw.savedAt) ? raw.savedAt : Date.now(),
      ...(typeof raw.gameId === "number" ? { gameId: raw.gameId } : {}),
      ...(typeof raw.dailyDate === "string" ? { dailyDate: raw.dailyDate } : {}),
      ...(typeof raw.challengeId === "number" ? { challengeId: raw.challengeId } : {}),
    };
  } catch { return null; }
}

const fmt = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${Math.floor(seconds % 60).toString().padStart(2, "0")}`;

function highlightPrompt(prompt: string, input: string) {
  const mask = highlightTypingRushPrompt(prompt, input);
  return Array.from(prompt).map((ch, index) => ({ ch, index, typed: Boolean(mask[index]) }));
}

export default function TypingRushPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = TYPING_RUSH_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? TYPING_RUSH_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? TYPING_RUSH_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [input, setInput] = React.useState("");
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<TypingRushReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<TypingRushChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const finishTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<TypingRushGameState | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = game?.state.elapsedSeconds ?? 0;
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const inputValueRef = React.useRef("");
  inputValueRef.current = input;
  const prevInputLengthRef = React.useRef(0);

  usePageMeta({
    title: "Typing Rush Game | Play Brain Games",
    description: "Type words and sentences before the countdown runs out — four levels from short words to long sentences, daily challenges, and duels.",
    path: "/typing-rush",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      setGame(saved); stateRef.current = saved.state;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, resumeNonce]);

  React.useEffect(() => {
    if (!game || !started || runFinished || paused) return;
    const timer = window.setInterval(() => {
      const current = stateRef.current;
      if (!current || current.finishedAt !== null) return;
      const next = advanceTypingRushClock(current, 1);
      if (next !== current) {
        applyState(next);
        if (next.finishedAt !== null) finishRound(next);
      }
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.savedAt, started, runFinished, paused]);

  React.useEffect(() => {
    if (game && !runFinished) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeTypingRushGame(game.state) }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, runFinished]);

  React.useEffect(() => () => {
    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
  }, []);

  React.useEffect(() => {
    if (game && !runFinished && !paused) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [game?.savedAt, runFinished, paused]);

  const applyState = (next: TypingRushGameState) => {
    stateRef.current = next;
    const base = activeGameRef.current;
    if (base) {
      const updated = { ...base, state: next };
      activeGameRef.current = updated;
      setGame(updated);
    } else {
      setGame((current) => current ? { ...current, state: next } : current);
    }
  };

  const completeGame = async (completed: SavedGame) => {
    setRewardLoading(true);
    setRewardError(null);
    const finalState = completed.state;
    try {
      const pending = pendingGameRef.current;
      let gameId = completed.gameId ?? (pending?.savedAt === completed.savedAt ? await pending.promise : null);
      if (!gameId && profileId && navigator.onLine !== false) {
        const createController = new AbortController();
        const createTimeout = window.setTimeout(() => createController.abort(), 5000);
        try {
          const created = await customFetch<{ id: number }>("/api/typing-rush-games", {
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
      let result: TypingRushReward;
      try {
        result = await customFetch<TypingRushReward>(`/api/typing-rush-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalState.elapsedSeconds,
            completedPrompts: finalState.completedPrompts,
            correctChars: finalState.correctChars,
            mistakes: finalState.mistakes,
            skipped: finalState.skipped,
            tipsUsed: finalState.hintsUsed,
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
        queryClient.invalidateQueries({ queryKey: [`/api/typing-rush-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["typing-rush-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Typing Rush] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: typingRushGameScore(finalState), xpEarned: 0, gemsEarned: 0, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const finishRound = React.useCallback((finalState: TypingRushGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    if (finishTimerRef.current) { window.clearTimeout(finishTimerRef.current); finishTimerRef.current = null; }
    const finishedState = { ...finalState };
    const updated: SavedGame = { ...current, state: finishedState };
    activeGameRef.current = updated;
    stateRef.current = finishedState;
    setGame(updated);
    setRunFinished(true);
    setInput("");
    inputRef.current?.blur();
    if (finishedState.won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.complete();
    } else {
      sounds.gameover();
    }
    const points = typingRushScore(finishedState.difficulty, {
      elapsedSeconds: finishedState.elapsedSeconds,
      completedPrompts: finishedState.completedPrompts,
      correctChars: finishedState.correctChars,
      mistakes: finishedState.mistakes,
      hintsUsed: finishedState.hintsUsed,
    });
    recordTypingRushCompletion(profileId, {
      difficulty: finishedState.difficulty,
      elapsedSeconds: finishedState.elapsedSeconds,
      points,
      promptsCompleted: finishedState.completedPrompts,
      correctChars: finishedState.correctChars,
      mistakes: finishedState.mistakes,
      won: finishedState.won,
    });
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const scheduleFinish = React.useCallback((state: TypingRushGameState, delay: number) => {
    if (finishedRef.current || finishTimerRef.current !== null) return;
    finishTimerRef.current = window.setTimeout(() => {
      finishTimerRef.current = null;
      const latest = stateRef.current ?? state;
      finishRound(latest);
    }, delay);
  }, [finishRound]);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const current = stateRef.current;
    if (!current || runFinished || paused || current.finishedAt !== null) return;
    const value = event.target.value;
    const prompt = currentTypingRushPrompt(current);
    if (!prompt) return;
    if (!started) setStarted(true);
    const prevLength = prevInputLengthRef.current;
    let next = current;
    if (value.length > prevLength) {
      const status = typingRushInputStatus(prompt, value);
      if (status === "mismatch") {
        next = registerTypingRushMistake(next);
        sounds.error();
      }
    }
    prevInputLengthRef.current = value.length;
    if (typingRushInputStatus(prompt, value) === "complete") {
      const completed = completeTypingRushPrompt(next, value);
      if (completed) {
        sounds.place();
        setInput("");
        prevInputLengthRef.current = 0;
        applyState(completed);
        if (completed.finishedAt !== null) scheduleFinish(completed, completed.won ? 350 : 150);
        return;
      }
    }
    setInput(value);
    if (next !== current) applyState(next);
  };

  const skipPrompt = () => {
    const current = stateRef.current;
    if (!current || runFinished || paused || current.finishedAt !== null) return;
    if (!started) setStarted(true);
    const next = skipTypingRushPrompt(current);
    if (!next) return;
    sounds.click();
    setInput("");
    prevInputLengthRef.current = 0;
    applyState(next);
    inputRef.current?.focus();
  };

  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = stateRef.current;
    if (!current || runFinished || paused || current.finishedAt !== null) return;
    const next = applyTypingRushTimeHint(current);
    if (!next) return;
    sounds.note();
    toast.success(`+${TYPING_RUSH_TIME_HINT_SECONDS} seconds added!`, { duration: 1800 });
    applyState(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runFinished, paused, sounds]);
  const hint = useGameHint(game?.state.hintsUsed ?? 0, applyHint);

  const startGame = (level: TypingRushDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const gameSeed = seed ?? (dailyDate ? Number(dailyDate.replaceAll("-", "")) : Math.floor(Math.random() * 2_147_483_647) + 1);
    const nextState = createTypingRushGame(level, gameSeed);
    const nextGame: SavedGame = {
      difficulty: level, seed: gameSeed, state: nextState, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    if (finishTimerRef.current) { window.clearTimeout(finishTimerRef.current); finishTimerRef.current = null; }
    stateRef.current = nextState;
    activeGameRef.current = nextGame;
    finishedRef.current = false;
    prevInputLengthRef.current = 0;
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false);
    setRunFinished(false); setPaused(false); setStarted(false);
    setInput(""); setChallengeResult(null);
    setLocation(dailyDate
      ? `/typing-rush?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${gameSeed}`
      : challengeId
        ? `/typing-rush?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${gameSeed}`
        : `/typing-rush?play=1&difficulty=${level}&seed=${gameSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/typing-rush-games", {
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
    const requestedDifficulty = query.get("difficulty") as TypingRushDifficulty | null;
    const dailyDate = query.get("dailyDate");
    const challengeIdRaw = Number(query.get("challengeId"));
    const isShared = Boolean(dailyDate) || (Number.isInteger(challengeIdRaw) && challengeIdRaw > 0);
    const requestedValid = requestedDifficulty && TYPING_RUSH_LEVELS[requestedDifficulty] ? requestedDifficulty : null;
    const level = requestedValid && (isShared || availableDifficulties.includes(requestedValid))
      ? requestedValid
      : availableDifficulties[0];
    if (!level) return;
    const seedValue = Number(query.get("seed"));
    const existingGameId = Number(query.get("gameId"));
    startGame(level, dailyDate && /^\d{4}-\d{2}-\d{2}$/.test(dailyDate) ? dailyDate : undefined,
      Number.isInteger(seedValue) && seedValue > 0 ? seedValue : undefined,
      Number.isInteger(existingGameId) && existingGameId > 0 ? existingGameId : undefined,
      Number.isInteger(challengeIdRaw) && challengeIdRaw > 0 ? challengeIdRaw : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileLoading, profile?.gameMode, search]);

  React.useEffect(() => {
    if (!runFinished || !game?.challengeId) { setChallengeResult(null); return; }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const detail = await customFetch<TypingRushChallengeResult>(`/api/typing-rush-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/typing-rush");
    const cfg = TYPING_RUSH_LEVELS[game.difficulty];
    const state = game.state;
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const wpm = typingRushWpm(state.elapsedSeconds, state.correctChars);
    const accuracy = Math.round(typingRushAccuracy(state.correctChars, state.mistakes) * 100);
    const finalScore = typingRushGameScore(state);
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `⌨️ ${cfg.label} Typing Rush: ${state.completedPrompts}/${cfg.targetPrompts} prompts · ${wpm} WPM · ${accuracy}% accuracy · ${fmt(state.elapsedSeconds)}`,
      `⭐ ${finalScore.toLocaleString()} points · 💡 ${state.hintsUsed} hints`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Typing Rush complete",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: ACCENT,
        filename: "typing-rush-result.png",
      });
      if (result === "downloaded") toast.success("Result link copied — paste it into your message!", { duration: 3000 });
    } catch {
      await shareCardFallback(lines);
    }
  };

  const finished = Boolean(game && runFinished);

  if (finished && game) {
    const cfg = TYPING_RUSH_LEVELS[game.difficulty];
    const state = game.state;
    const wpm = typingRushWpm(state.elapsedSeconds, state.correctChars);
    const accuracy = Math.round(typingRushAccuracy(state.correctChars, state.mistakes) * 100);
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{state.won ? "🏆" : "⏰"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Typing Rush complete" : "Typing Rush complete"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{state.won ? "Rush complete!" : "Time's up!"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {state.completedPrompts}/{cfg.targetPrompts} prompts · {wpm} WPM · {accuracy}% accuracy · {fmt(state.elapsedSeconds)}</p>
          <p className="text-xs text-primary-foreground/75">{state.mistakes} mistakes · {state.skipped} skipped · {state.hintsUsed} hints</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily challenge</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=typing-rush")}><Trophy className="h-4 w-4"/> Return to Typing Rush challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="space-y-4 rounded-xl border border-border bg-background p-3 sm:p-4">
          <div>
            <h2 className="text-center text-sm font-bold">Choose your next Typing Rush</h2>
            <p className="mt-1 text-center text-xs text-muted-foreground">Choosing another level starts a new typing challenge.</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Difficulty</legend>
            <div className="grid grid-cols-2 gap-2">
              {availableDifficulties.map((id) => {
                const level = TYPING_RUSH_LEVELS[id];
                const active = id === game.difficulty;
                return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-sky-500 bg-sky-50 dark:bg-sky-950/30" : "border-border hover:border-sky-300 hover:bg-sky-50/60 dark:hover:bg-sky-950/20"}`}>
                  <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{level.description}</span>
                </button>;
              })}
            </div>
          </fieldset>
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/typing-rush-daily-challenge" hrefFor={(c) => `/typing-rush?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/typing-rush-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/typing-rush")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=typing-rush")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Timer, label: "Time", value: fmt(state.elapsedSeconds) },
          { icon: ListChecks, label: "Prompts", value: `${state.completedPrompts}/${cfg.targetPrompts}` },
          { icon: Gauge, label: "WPM", value: `${wpm}` },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-sky-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-sky-200 bg-card p-4 text-center dark:border-sky-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished with {state.completedPrompts}/{cfg.targetPrompts} prompts. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It's a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? TYPING_RUSH_LEVELS[game.difficulty] : null;
  const activeState = game?.state ?? null;
  const awaitingResult = Boolean(activeState && activeState.finishedAt !== null);
  const prompt = activeState && !awaitingResult ? currentTypingRushPrompt(activeState) : null;
  const inputStatus = prompt ? typingRushInputStatus(prompt, input) : "empty";
  const remaining = activeState ? typingRushRemainingSeconds(activeState) : 0;
  const duration = activeState ? typingRushDuration(activeState) : 0;
  const timePercent = duration > 0 ? Math.max(0, Math.min(100, (remaining / duration) * 100)) : 0;
  const completedPrompts = activeState?.completedPrompts ?? 0;
  const livePoints = activeState ? typingRushGameScore(activeState) : 0;
  const liveAccuracy = activeState ? Math.round(typingRushAccuracy(activeState.correctChars, activeState.mistakes) * 100) : 100;
  const liveWpm = activeState ? typingRushWpm(activeState.elapsedSeconds, activeState.correctChars) : 0;
  const targetPrompts = cfg?.targetPrompts ?? 0;
  const progressPercent = targetPrompts > 0 ? Math.min(100, (completedPrompts / targetPrompts) * 100) : 0;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title="Typing Rush"
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Type fast, beat the clock"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId="typing-rush"
      className="border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-cyan-50 shadow-sky-500/10 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-cyan-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/typing-rush?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-sky-300/60 bg-card px-3 py-2.5 text-left transition hover:bg-sky-50 dark:border-sky-800/50 dark:hover:bg-sky-950/30 sm:px-4 sm:py-3"><RotateCcw className="h-4 w-4 shrink-0 text-sky-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-sky-700 dark:text-sky-300">Resume Typing Rush</span><span className="block text-xs text-muted-foreground">{TYPING_RUSH_LEVELS[saved.difficulty].label} · {saved.state.completedPrompts}/{TYPING_RUSH_LEVELS[saved.difficulty].targetPrompts} prompts · {fmt(typingRushRemainingSeconds(saved.state))} left</span></span><span className="text-lg text-sky-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="relative isolate overflow-hidden rounded-2xl border-2 border-sky-200/80 bg-gradient-to-br from-white via-sky-50 to-cyan-50 p-3 shadow-xl shadow-sky-500/10 dark:border-sky-800/50 dark:from-card dark:via-sky-950/35 dark:to-cyan-950/40 sm:p-5">
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-sky-300/25 blur-2xl dark:bg-sky-400/10" />
              <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-sky-200/70 bg-white/65 px-3 py-3 dark:border-sky-800/50 dark:bg-slate-950/20 sm:flex">
                <GameCover game="typing-rush" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
                <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to type?</h2><p className="text-xs leading-relaxed text-muted-foreground">Read the word or sentence, type it into the box, and finish as many prompts as you can before the countdown ends.</p></div>
                <div className="hidden items-center gap-1 rounded-lg border border-sky-200/70 bg-white/70 p-1.5 sm:flex dark:border-sky-800/50 dark:bg-slate-950/30">
                  {["A", "B", "C"].map((letter) => <span key={letter} className="grid h-6 w-6 place-items-center rounded-md border border-sky-300/70 bg-white font-mono text-[10px] font-black text-sky-700 shadow-sm dark:border-sky-700 dark:bg-slate-900 dark:text-sky-300">{letter}</span>)}
                </div>
              </div>
              <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-300 sm:block">Choose Difficulty</p>
              <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
                {availableDifficulties.map((id) => {
                  const level = TYPING_RUSH_LEVELS[id];
                  return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-sky-200/80 bg-gradient-to-br from-sky-50 to-cyan-50 p-2 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md active:scale-[0.98] sm:min-h-[92px] sm:p-3 dark:border-sky-800/60 dark:from-sky-950/45 dark:to-cyan-950/40">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-sky-500/10 text-sky-600 group-hover:bg-sky-500/20 sm:h-9 sm:w-9"><LevelTierIcon label={level.label} /></span>
                    <span className="text-sm font-bold leading-tight">{level.label}</span>
                    <span className="text-[10px] leading-tight text-muted-foreground">{level.description}</span>
                  </button>;
                })}
              </div>
            </div>
            <div className="min-w-0 space-y-3 sm:space-y-4">
              <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
                <button onClick={() => setLocation("/profile?tab=typing-rush")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-sky-300 hover:bg-muted/50 sm:p-3"><LayoutGrid className="h-5 w-5 shrink-0 text-sky-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">WPM, accuracy &amp; streaks</span></span></button>
                <button onClick={() => setLocation("/leaderboard/typing-rush")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-sky-300 hover:bg-muted/50 sm:p-3"><Trophy className="h-5 w-5 shrink-0 text-sky-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
              </div>
              <button onClick={() => setLocation("/typing-rush-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-left transition hover:bg-sky-100 sm:px-4 sm:py-3 dark:border-sky-800/40 dark:bg-sky-950/40 dark:hover:bg-sky-950/30">
                <span className="text-lg leading-none">🔥</span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Typing Rush</span><span className="block text-xs text-muted-foreground">One shared set of prompts each day</span></span>
                <span className="text-sky-500">→</span>
              </button>
              <ChallengeFriendButton gameType="typing-rush" gameMode={gameMode} profileId={profileId} />
              <div className="home-info-links flex items-center justify-center gap-4 rounded-xl border border-border bg-card px-3 py-2 sm:gap-6 sm:px-4 sm:py-2.5 lg:gap-3">
                <button onClick={() => setInfoModal("rules")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><BookOpen className="h-3.5 w-3.5" /> Rules</button>
                <span className="text-border">·</span>
                <button onClick={() => setInfoModal("controls")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Keyboard className="h-3.5 w-3.5" /> Controls</button>
                <span className="text-border">·</span>
                <button onClick={() => setInfoModal("backstory")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Scroll className="h-3.5 w-3.5" /> Backstory</button>
              </div>
            </div>
          </div>
          <MobileContentDisclosure id="typing-rush-guidance" title="More Typing Rush guidance" className="rounded-2xl border border-sky-400/25 bg-card p-5 sm:p-6">
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Typing Rush</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  A word or sentence appears with a countdown timer. Type it into
                  the box below and finish as many prompts as you can before time
                  runs out. Easy and Hard are forgiving on accuracy — small typos
                  barely dent your score.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Levels change the prompts</h3>
                  <p className="mt-1">Easy gives you short words and 90 seconds. Medium moves to longer words, Hard to short sentences, and Expert to long sentences with 4 minutes.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Score is based on speed and output</h3>
                  <p className="mt-1">Ranked points use the unified level model: completed prompts and accuracy set efficiency, saved time adds a speed bonus of at most 10%, and time hints cost 10% each (floor 70%). There is no separate per-character point total. An incomplete round earns 25% × prompt progress (0 with none), with a 10-point floor for any positive score.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Mistakes are forgiving on Easy and Hard</h3>
                  <p className="mt-1">Mismatched input is flagged in red and counts as a mistake, but Easy and Hard keep most of your points even with a few slips. Skip a prompt if you get stuck.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels give both players the identical prompt sequence — pure typing speed and accuracy decide the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>
        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          <GameActionBar placement="primary" className="mb-2 border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-cyan-100 text-xs dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-cyan-950/60">
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={paused || !prompt} onClick={skipPrompt} aria-label="Skip prompt" title="Skip this prompt (no points)"><SkipForward className="h-4 w-4" /><span className="hidden sm:inline">Skip</span></Button>
            <HintButton used={game.state.hintsUsed} canRequest={hint.canRequest && game.state.hintsUsed < TYPING_RUSH_MAX_TIME_HINTS} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={!started} onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
          </GameActionBar>

          <div className="rounded-2xl bg-gradient-to-br from-sky-950 via-slate-900 to-slate-950 p-3 shadow-lg shadow-slate-900/30 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2 text-white">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-200/80" aria-label={`${completedPrompts} of ${targetPrompts} prompts completed`}><ListChecks className="h-4 w-4" /> {completedPrompts}/{targetPrompts}</span>
              <span className={`font-mono text-2xl font-black tabular-nums sm:text-3xl ${remaining <= 10 && started ? "text-rose-400" : "text-white"}`} aria-live="off">{fmt(remaining)}</span>
            </div>
            <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={duration} aria-valuenow={remaining} aria-label="Time remaining">
              <div className={`h-full rounded-full transition-[width] duration-700 ease-linear ${remaining <= 10 && started ? "bg-rose-400" : "bg-sky-400"}`} style={{ width: `${timePercent}%` }} />
            </div>

            {paused ? <div className="flex min-h-[170px] flex-col items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-center text-white sm:min-h-[210px]">
              <Pause className="h-8 w-8 text-sky-300" />
              <p className="text-lg font-bold">Paused</p>
              <p className="text-xs text-sky-100/70">The countdown is frozen. Take your time.</p>
              <Button size="sm" className="gap-1.5 bg-sky-500 text-white hover:bg-sky-600" onClick={() => setPaused(false)}><Play className="h-4 w-4" /> Resume</Button>
            </div> : <div className="flex min-h-[170px] flex-col items-center justify-center rounded-xl border border-white/10 bg-white/5 p-4 text-center sm:min-h-[210px]">
              {awaitingResult ? <p className="text-2xl font-bold text-sky-300 sm:text-3xl">{activeState?.won ? "All prompts complete!" : "Time's up!"}</p> : prompt ? <>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-[.2em] text-sky-200/70">Type this {cfg?.promptKind === "word" ? "word" : "sentence"}</p>
                <p className={`font-semibold leading-snug tracking-wide ${cfg?.promptKind === "word" ? "text-3xl sm:text-4xl" : game.difficulty === "expert" ? "text-lg sm:text-2xl" : "text-xl sm:text-2xl"}`} aria-label={prompt}>
                  {highlightPrompt(prompt, input).map(({ ch, index, typed }) => (
                    <span key={index} className={typed ? "text-sky-300" : "text-white"}>{ch}</span>
                  ))}
                </p>
              </> : <p className="text-sm text-sky-100/70">Loading prompt…</p>}
            </div>}

            <div className="mt-3">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={handleInputChange}
                disabled={paused || awaitingResult}
                placeholder={paused ? "Paused" : awaitingResult ? "Finished" : started ? "Type here…" : "Start typing to begin the countdown…"}
                aria-label="Typing input"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="done"
                className={`w-full rounded-xl border-2 bg-white/95 px-4 py-3 text-lg font-semibold text-slate-900 shadow-inner outline-none transition placeholder:font-normal placeholder:text-slate-400 disabled:opacity-60 sm:text-xl ${inputStatus === "mismatch" ? "border-rose-400 ring-2 ring-rose-400/40" : inputStatus === "complete" ? "border-emerald-400 ring-2 ring-emerald-400/40" : inputStatus === "prefix" ? "border-sky-400 ring-2 ring-sky-400/30" : "border-white/20 focus:border-sky-400 focus:ring-2 focus:ring-sky-400/30"}`}
              />
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-sky-100/70">
                <span>{inputStatus === "mismatch" ? "Mismatch — fix the typo or clear the box" : cfg?.promptKind === "word" ? "Spaces and capitals are ignored" : "Punctuation and capitals are ignored"}</span>
                <span className="flex shrink-0 items-center gap-1"><Zap className="h-3 w-3" /> +{TYPING_RUSH_TIME_HINT_SECONDS}s per hint</span>
              </div>
            </div>
          </div>
          <GameStatsBar
            accent="sky"
            className="mt-2 flex-wrap justify-center"
            progress={progressPercent}
            progressLabel={`${completedPrompts}/${targetPrompts} prompts`}
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "prompts", icon: ListChecks, value: `${completedPrompts}/${targetPrompts}`, suffix: "prompts" },
              { key: "wpm", icon: Gauge, value: `${liveWpm}`, suffix: "WPM" },
              { key: "acc", icon: Target, value: `${liveAccuracy}%`, suffix: "acc" },
              { key: "points", icon: Zap, value: livePoints.toLocaleString(), suffix: "pts" },
            ]}
          >
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as TypingRushDifficulty)} className="h-8 shrink-0 rounded-lg border border-sky-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-sky-400 dark:border-sky-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{TYPING_RUSH_LEVELS[id].label}</option>)}
              </select>
            ) : null}
          </GameStatsBar>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {!started
              ? `Type the ${cfg?.promptKind === "word" ? "word" : "sentence"} above to start the timer · ${cfg?.description}`
              : `${completedPrompts}/${targetPrompts} prompts completed · ${game.state.mistakes} mistakes · ${game.state.skipped} skipped · ${game.state.hintsUsed}/${TYPING_RUSH_MAX_TIME_HINTS} hints`}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-sky-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Type each word or sentence exactly as shown before the countdown reaches zero.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy gives short words in 90s, Medium longer words in 2:00, Hard short sentences in 3:00, and Expert long sentences in 4:00.",
              "The countdown starts when you type your first character. Capitals, punctuation, and extra spaces are ignored.",
              "Finish the prompt shown to move to the next one. A mismatched letter is marked in red and counts as a mistake.",
              "Complete the target number of prompts before time runs out to win; finishing ahead of par adds a speed bonus of at most +10%.",
              "Skip a prompt if you get stuck. Hints add +5 seconds each, up to three per game.",
              "Easy and Hard are lenient on accuracy — small mistakes barely affect your score.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sky-500/10 text-xs font-bold text-sky-700 dark:text-sky-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Points, XP, and 💎 gems scale with level, prompts completed, typing speed, accuracy, and time saved.</p>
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
            <p className="mb-2 font-semibold text-foreground">Touch / Keyboard</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Type in the box", "Each matching character is highlighted on the prompt"],
                ["Finish the prompt", "Advances automatically to the next prompt"],
                ["Skip button", "Moves to the next prompt without awarding progress"],
                ["Hint button", "Adds +5 seconds to the countdown (max 3 per game)"],
                ["Pause button", "Freezes the countdown while you pause"],
                ["Level selector", "Choosing another level starts a new game"],
              ].map(([action, result]) => (
                <div key={action} className="flex justify-between gap-4">
                  <span>{action}</span>
                  <span className="text-right font-medium text-foreground">{result}</span>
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
            Typing Rush is a classic speed typing challenge: a word or sentence
            appears with a long countdown, and you race to type as many prompts
            as you can before the timer runs out.
          </p>
          <p>
            The prompts come from deterministic seeded banks, so the daily
            challenge and head-to-head duels give every player the exact same
            sequence. Points reward prompts completed, characters typed, and the
            seconds you save by beating the clock.
          </p>
          <p>
            Four levels grow from short words in 90 seconds up to long sentences
            in four minutes, with lenient scoring on Easy and Hard, time hints,
            persistent stats, leaderboards, and friend challenges.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
