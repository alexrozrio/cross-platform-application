import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, CalendarDays, Check, Clock3, Flame, Home, Images, Keyboard, LayoutGrid, MousePointerClick, RotateCcw, Scroll, Share2, Target, Timer, Trophy, X } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useImageTheme } from "@/hooks/use-image-theme";
import { useUnlockedImageThemes } from "@/hooks/use-unlocked-items";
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
import { ODD_IMAGE_LEVEL_ORDER, ODD_IMAGE_LEVELS, oddImageRound, type OddImageLevel, type OddImageQuestion } from "@/lib/odd-images";
import { getOddImageHistory, recordOddImageCompletion, summarizeOddImageStats } from "@/lib/odd-image-stats";
import { useInterstitialAfterGame } from "@/lib/interstitial-ads";
import { getTheme, IMAGE_THEMES, type ThemeId } from "@/lib/themes";
import { ThemeIcon } from "@/components/theme-icons";
import { OddImageTile, prefetchOddImage } from "@/components/odd-image-tile";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MobileContentDisclosure } from "@/components/mobile-content-disclosure";
import { GameActionBar, GameStatsBar } from "@/components/game-stats-bar";
import { GameCover } from "@/components/game-cover";
import { FavoriteButton } from "@/components/favorite-button";
import { GamePageHeader } from "@/components/game-page-header";
import { GameSoundToggle } from "@/components/game-sound-toggle";
import { HintButton } from "@/components/hint-button";
import { useGameHint } from "@/lib/game-hints";
import { DailyChallengePlayNav } from "@/components/daily-challenge-play-nav";
import { LevelTierIcon } from "@/components/level-tier-icon";
import { ChallengeFriendButton } from "@/components/challenge-friend-button";
import { AchievementUnlockInline } from "@/components/achievement-inline-unlock";

const SAVE_KEY = "brain-games-odd-images-session";

type SavedGame = {
  level: OddImageLevel;
  themeId: string;
  questions: OddImageQuestion[];
  answers: number[];
  index: number;
  correct: number;
  elapsed: number;
  savedAt: number;
  status: "playing" | "done";
  /** True when every question was answered; false when the run ended early. */
  completedAll?: boolean;
  seed: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
  hintsUsed?: number;
};

type OddImageReward = { points: number; xpEarned: number; gemsEarned: number; elapsedSeconds: number; questions: number; correct: number; isPersonalBest?: boolean; offline?: boolean };
type OddImageChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

function isOddImageQuestion(value: unknown): value is OddImageQuestion {
  if (!value || typeof value !== "object") return false;
  const question = value as OddImageQuestion;
  return Array.isArray(question.values) && question.values.length > 0 && question.values.every((item) => Number.isInteger(item)) &&
    Number.isInteger(question.oddIndex) && question.oddIndex >= 0 && question.oddIndex < question.values.length;
}

function loadSaved(): SavedGame | null {
  try {
    const value = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as SavedGame | null;
    if (value && ODD_IMAGE_LEVEL_ORDER.includes(value.level) && Array.isArray(value.questions) && value.questions.length > 0 && value.questions.every(isOddImageQuestion)) {
      value.answers = Array.isArray(value.answers) ? value.answers : [];
      value.index = Number.isFinite(value.index) ? Math.min(value.questions.length - 1, Math.max(0, value.index)) : 0;
      value.correct = Number.isFinite(value.correct) ? Math.max(0, value.correct) : 0;
      value.status = value.status === "done" ? "done" : "playing";
      value.themeId = IMAGE_THEMES.some((theme) => theme.id === value.themeId) ? value.themeId : "shapes";
      value.hintsUsed = Number.isFinite(value.hintsUsed) ? Math.max(0, Math.floor(value.hintsUsed as number)) : 0;
      return value;
    }
  } catch { /* Ignore an unavailable or invalid save. */ }
  return null;
}

const fmt = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

export default function OddImagesPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const { themeId: imageThemeId, setThemeId } = useImageTheme();
  const { imageThemes, isLoading: imageThemesLoading } = useUnlockedImageThemes(profileId);
  const availableImageThemeId = imageThemes.find((theme) => theme.id === imageThemeId)?.id ?? imageThemes[0]?.id ?? "shapes";
  React.useEffect(() => {
    if (!imageThemesLoading && imageThemeId !== availableImageThemeId) setThemeId(availableImageThemeId as ThemeId);
  }, [imageThemesLoading, imageThemeId, availableImageThemeId, setThemeId]);
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const levels = ODD_IMAGE_LEVEL_ORDER.filter((level) =>
    gameMode === "children" ? ODD_IMAGE_LEVELS[level].mode === "baby" :
    gameMode === "adult" ? ODD_IMAGE_LEVELS[level].mode === "adult" : true,
  );

  const [game, setGame] = React.useState<SavedGame | null>(null);
  useInterstitialAfterGame(game?.status === "done", game?.status === "playing");
  const [elapsed, setElapsed] = React.useState(0);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<OddImageReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<OddImageChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [picked, setPicked] = React.useState<number | null>(null);
  const [eliminated, setEliminated] = React.useState<ReadonlySet<number>>(new Set());
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const advanceTimerRef = React.useRef<number | null>(null);

  usePageMeta({
    title: "Odd Images Game | Play Brain Games",
    description: "Find the one different image in grids from Easy to Expert. Play free Odd Images puzzles.",
    path: "/odd-images",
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

  React.useEffect(() => () => { if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current); }, []);

  const completeGame = async (completed: SavedGame, finalElapsed: number) => {
    setRewardLoading(true);
    setReward(null);
    setRewardError(null);
    try {
      const pending = pendingGameRef.current;
      let gameId = completed.gameId ?? (pending?.savedAt === completed.savedAt ? await pending.promise : null);
      if (!gameId && profileId && navigator.onLine !== false) {
        const createController = new AbortController();
        const createTimeout = window.setTimeout(() => createController.abort(), 5000);
        try {
          const created = await customFetch<{ id: number }>("/api/odd-image-games", {
            method: "POST",
            body: JSON.stringify({ profileId, level: completed.level, theme: completed.themeId, seed: completed.seed, ...(completed.dailyDate ? { dailyDate: completed.dailyDate } : {}) }),
            signal: createController.signal,
          });
          gameId = created.id;
          const createdGameId = created.id;
          setGame((current) => current?.savedAt === completed.savedAt ? { ...current, gameId: createdGameId } : current);
        } finally {
          window.clearTimeout(createTimeout);
        }
      }
      if (!gameId) throw new Error("Game could not be saved");
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 7000);
      let result: OddImageReward;
      try {
        result = await customFetch<OddImageReward>(`/api/odd-image-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({ elapsedSeconds: finalElapsed, answers: completed.answers }),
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
        queryClient.invalidateQueries({ queryKey: [`/api/odd-image-games/daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["odd-image-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Odd Images] Could not save completion rewards:", error);
      setRewardError(error instanceof Error ? error.message : "The game server could not save this result.");
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, elapsedSeconds: finalElapsed, questions: completed.questions.length, correct: completed.correct, offline: true });
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const finishRound = React.useCallback((completed: SavedGame, finalElapsed: number, completedAll: boolean) => {
    const done: SavedGame = { ...completed, status: "done", answers: [...completed.answers], completedAll };
    setGame(done);
    setPicked(null);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    if (completedAll) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
    }
    recordOddImageCompletion(profileId, done.level, finalElapsed, done.correct, done.questions.length, done.themeId);
    void completeGame(done, finalElapsed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const endRunEarly = () => {
    if (!game || game.status !== "playing") return;
    setEndConfirm(false);
    finishRound({ ...game, answers: Array.from(game.answers, (a) => a ?? -1) }, elapsed, false);
  };

  const startGame = (level: OddImageLevel, themeId: string = imageThemeId, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const gameSeed = seed ?? (Math.floor(Math.random() * 2_147_483_646) + 1);
    const savedAt = Date.now();
    const nextGame: SavedGame = {
      level,
      themeId: IMAGE_THEMES.some((theme) => theme.id === themeId) ? themeId : "shapes",
      questions: oddImageRound(level, gameSeed),
      answers: [],
      index: 0,
      correct: 0,
      elapsed: 0,
      savedAt,
      status: "playing",
      seed: gameSeed,
      ...(dailyDate ? { dailyDate } : {}),
      ...(challengeId ? { challengeId } : {}),
      ...(existingGameId ? { gameId: existingGameId } : {}),
    };
    setGame(nextGame);
    setReward(null);
    setRewardError(null);
    setChallengeResult(null);
    setPicked(null);
    setRewardLoading(false);
    setElapsed(0);
    const params = new URLSearchParams({ play: "1", level, theme: nextGame.themeId, seed: String(gameSeed) });
    if (dailyDate) params.set("dailyDate", dailyDate);
    if (existingGameId) params.set("gameId", String(existingGameId));
    if (challengeId) params.set("challengeId", String(challengeId));
    setLocation(`/odd-images?${params.toString()}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/odd-image-games", {
          method: "POST",
          body: JSON.stringify({ profileId: profileId ?? null, level, theme: nextGame.themeId, seed: gameSeed, ...(dailyDate ? { dailyDate } : {}) }),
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
    const level = ODD_IMAGE_LEVEL_ORDER.includes(requestedLevel as OddImageLevel) ? requestedLevel as OddImageLevel : levels[0];
    if (!level) return;
    const requestedTheme = query.get("theme");
    const themeId = IMAGE_THEMES.some((theme) => theme.id === requestedTheme) ? requestedTheme! : imageThemeId;
    const seedValue = Number(query.get("seed"));
    const dailyDate = query.get("dailyDate");
    const existingGameId = Number(query.get("gameId"));
    const challengeId = Number(query.get("challengeId"));
    startGame(
      level,
      themeId,
      dailyDate && /^\d{4}-\d{2}-\d{2}$/.test(dailyDate) ? dailyDate : undefined,
      Number.isInteger(seedValue) && seedValue > 0 ? seedValue : undefined,
      Number.isInteger(existingGameId) && existingGameId > 0 ? existingGameId : undefined,
      Number.isInteger(challengeId) && challengeId > 0 ? challengeId : undefined,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileLoading, profile?.gameMode, search, imageThemeId]);

  // Hint eliminations are per-question — reset whenever the question changes.
  React.useEffect(() => { setEliminated(new Set()); }, [game?.index, game?.savedAt]);
  React.useEffect(() => () => { if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current); }, []);

  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    if (!game || game.status !== "playing" || picked !== null) return;
    const question = game.questions[game.index];
    if (!question) return;
    const wrong = question.values.map((_, i) => i).filter((i) => i !== question.oddIndex && !eliminated.has(i));
    if (!wrong.length) return;
    // Deterministic shuffle seeded by game seed + question + hint count.
    const rand = (() => { let s = (game.seed ^ (game.index * 7919) ^ ((game.hintsUsed ?? 0) * 104729)) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
    for (let i = wrong.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [wrong[i], wrong[j]] = [wrong[j], wrong[i]]; }
    const count = Math.min(wrong.length, Math.max(1, Math.floor((question.values.length - 1) / 2)));
    const next = new Set(eliminated);
    for (let i = 0; i < count; i++) next.add(wrong[i]);
    sounds.click();
    setEliminated(next);
    setGame((g) => (g ? { ...g, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
  }, [game, picked, eliminated, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);

  const answerCell = (cellIndex: number) => {
    if (!game || game.status !== "playing" || picked !== null || eliminated.has(cellIndex)) return;
    const question = game.questions[game.index];
    if (!question) return;
    const correct = cellIndex === question.oddIndex;
    if (correct) sounds.place(); else sounds.error();
    setPicked(cellIndex);
    const nextAnswers = [...game.answers];
    nextAnswers[game.index] = cellIndex;
    const next: SavedGame = { ...game, answers: nextAnswers, correct: game.correct + (correct ? 1 : 0) };
    setGame(next);
    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    advanceTimerRef.current = window.setTimeout(() => {
      setPicked(null);
      if (game.index + 1 >= game.questions.length) {
        sounds.complete();
        finishRound(next, elapsed, true);
      } else {
        setGame({ ...next, index: next.index + 1 });
      }
    }, 900);
  };

  const exitToGameHome = () => {
    if (advanceTimerRef.current) { window.clearTimeout(advanceTimerRef.current); advanceTimerRef.current = null; }
    setGame(null);
    setPicked(null);
    setLocation("/odd-images");
  };

  const shareResult = async () => {
    if (!game) return;
    const url = appShareUrlForPath("/odd-images");
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🖼️ Odd Images: ${game.correct}/${game.questions.length} correct on ${ODD_IMAGE_LEVELS[game.level].label} in ${fmt(elapsed)}!`,
      game.dailyDate ? "📅 Today's shared daily puzzle" : null,
      game.challengeId ? "⚔️ Challenge score submitted" : null,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🖼️ Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Odd Images result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#0d9488",
        filename: "odd-images-result.png",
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
        const detail = await customFetch<OddImageChallengeResult>(`/api/odd-image-challenges/${game.challengeId}`);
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

  // Warm the odd-cell mutation cache for the current and next question so the
  // mutated image is ready before the grid renders — otherwise the plain icon
  // shows first and the swap itself reveals which cell is odd.
  React.useEffect(() => {
    if (!game) return;
    for (const q of [game.questions[game.index], game.questions[game.index + 1]]) {
      if (!q?.variants?.length) continue;
      prefetchOddImage(game.themeId, q.values[q.oddIndex], q.variants, q.mutationSeed ?? 1);
    }
  }, [game?.index, game?.themeId, game?.questions]);

  const header = (
    <GamePageHeader
      title={"Odd Images"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Find the one different image"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"odd-images"}
      className="border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-cyan-100 shadow-teal-500/10 dark:border-teal-800/60 dark:from-teal-950/60 dark:via-card dark:to-cyan-950/60"
      onHelp={() => setInfoModal("rules")}
    />
  );

  // ---------- Result screen ----------
  if (game && game.status === "done") {
    const config = ODD_IMAGE_LEVELS[game.level];
    const theme = getTheme(game.themeId);
    const completedAll = game.completedAll !== false;
    const finished = true;
    void finished;
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <div className="flex justify-end"><FavoriteButton gameId={"odd-images"} /></div>
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl"><Images className="h-7 w-7" /></div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Odd Images" : "Odd Images"} {completedAll ? "complete" : "ended early"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{completedAll ? `You found ${game.correct} odd image${game.correct === 1 ? "" : "s"}!` : "Round ended early — try again!"}</h1>
          <p className="text-sm text-primary-foreground/85">{theme.name} · {config.label} · {config.detail} · {fmt(elapsed)}</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=odd-images")}><Trophy className="h-4 w-4"/> Return to Odd Images challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.level, game.themeId, game.dailyDate, game.seed)}><RotateCcw className="h-4 w-4"/> Play again · {config.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {levels.map((level) => {
            const option = ODD_IMAGE_LEVELS[level];
            const active = level === game.level;
            return <button key={level} type="button" onClick={() => startGame(level, game.themeId)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-teal-500 bg-teal-50 dark:bg-teal-950/30" : "border-border hover:border-teal-300 hover:bg-teal-50/60 dark:hover:bg-teal-950/20"}`}>
              <span className="block text-sm font-bold">{option.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{option.detail}</span>
            </button>;
          })}
        </div>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Theme</span>
          <select value={game.themeId} onChange={(event) => startGame(game.level, event.target.value)} className="w-full rounded-lg border border-teal-200 bg-background px-3 py-2.5 text-sm font-semibold text-foreground outline-none focus:ring-2 focus:ring-teal-400 dark:border-teal-800">
            {imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
          </select>
        </label>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/odd-image-games/daily-challenge" hrefFor={(c) => `/odd-images?play=1&dailyDate=${c.date}&level=${c.level}&theme=${encodeURIComponent(c.theme)}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/odd-images-challenge")}><Flame className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/odd-images")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=odd-images")}><Images className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: Clock3, label: "Time", value: fmt(elapsed) },
          { icon: LayoutGrid, label: "Level", value: config.label },
          { icon: Check, label: "Correct", value: `${game.correct}/${game.questions.length}` },
          { icon: MousePointerClick, label: "Questions", value: String(game.questions.length) },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-teal-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-teal-200 bg-card p-4 text-center dark:border-teal-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You completed in {fmt(elapsed)} and earned {reward?.points?.toLocaleString() ?? "…"} points. Waiting for your opponent to finish…</p> : (() => {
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
  const config = game ? ODD_IMAGE_LEVELS[game.level] : null;
  const question = game?.questions[game.index];
  const gridSize = config?.gridSize ?? 3;
  const iconSize = gridSize <= 3 ? 58 : gridSize === 4 ? 48 : gridSize === 5 ? 40 : 34;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-5xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    {header}
    <div className={`grid gap-4 sm:gap-5 ${game ? "lg:grid-cols-[minmax(0,1fr)_280px]" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && <button onClick={() => requestResume("/odd-images?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-teal-300/60 bg-card px-3 py-2.5 text-left transition hover:bg-teal-50 dark:border-teal-800/50 dark:hover:bg-teal-950/30 sm:px-4 sm:py-3"><RotateCcw className="h-4 w-4 shrink-0 text-teal-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-teal-700 dark:text-teal-300">Resume Odd Images</span><span className="block text-xs text-muted-foreground">Pick up where you left off</span></span><span className="text-lg text-teal-600">→</span></button>}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-teal-200/80 bg-gradient-to-br from-white via-teal-50 to-cyan-50 p-3 shadow-xl shadow-teal-500/10 dark:border-teal-800/50 dark:from-card dark:via-teal-950/35 dark:to-cyan-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-cyan-300/25 blur-2xl dark:bg-cyan-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-teal-200/70 bg-white/65 px-3 py-3 dark:border-teal-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="odd-images" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to spot the odd one?</h2><p className="text-xs leading-relaxed text-muted-foreground">Each grid repeats one image theme. Find the single tile that does not belong.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-teal-200/70 bg-white/70 p-1 sm:grid dark:border-teal-800/50 dark:bg-slate-950/30">{[1, 2, 3, 4, 5, 6, 7, 8].map((value) => <span key={value} className="grid h-5 w-5 place-items-center rounded bg-teal-500/10"><ThemeIcon themeId={getTheme(imageThemeId).id} value={value} size={14} /></span>)}</div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-300 sm:block">Choose Level</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {levels.map((level) => {
                const option = ODD_IMAGE_LEVELS[level];
                return <button key={level} onClick={() => startGame(level)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-teal-200/80 bg-gradient-to-br from-teal-50 to-cyan-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md active:scale-[0.98] dark:border-teal-800/60 dark:from-teal-950/45 dark:to-cyan-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-teal-500/10 text-teal-600 group-hover:bg-teal-500/20"><LevelTierIcon label={option.label} /></span>
                  <span className="text-sm font-bold leading-tight">{option.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{option.detail}</span>
                </button>;
              })}
            </div>

            {/* Image set options, then samples — below level selection */}
            <div className="relative z-10 mt-3 space-y-2 rounded-xl border border-teal-200/70 bg-white/65 px-3 py-2.5 dark:border-teal-800/50 dark:bg-slate-950/20">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-300">Image set</p><p className="mt-0.5 hidden text-[11px] text-muted-foreground sm:block">Applied to your next Odd Images game</p></div>
                <select value={availableImageThemeId} onChange={(event) => setThemeId(event.target.value as ThemeId)} aria-label="Choose image set" className="rounded-lg border border-teal-200 bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground shadow-sm outline-none focus:ring-2 focus:ring-teal-400 dark:border-teal-800 sm:text-sm">
                  {imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
                </select>
              </div>
              <div className="flex items-center justify-center gap-1" aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => i + 1).map((value) => (
                  <ThemeIcon key={value} themeId={getTheme(imageThemeId).id} value={value} size={22} />
                ))}
              </div>
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <button onClick={() => setLocation("/odd-images-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2.5 text-left transition hover:bg-teal-50 dark:border-teal-800/40 dark:bg-teal-950/40 dark:hover:bg-teal-950/30 sm:px-4 sm:py-3"><Flame className="h-5 w-5 shrink-0 text-teal-500"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-teal-700 dark:text-teal-300">Daily Odd Images</span><span className="block text-xs text-muted-foreground">One shared puzzle · refreshed at 00:00 UTC</span></span><span className="text-lg text-teal-500">→</span></button>
          <div className="game-home-actions grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=odd-images")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-teal-300 hover:bg-muted/50 sm:p-3"><Trophy className="h-5 w-5 shrink-0 text-teal-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best times & progress</span></span></button>
            <button onClick={() => setLocation("/leaderboard/odd-images")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left transition hover:border-teal-300 hover:bg-muted/50 sm:p-3"><Trophy className="h-5 w-5 shrink-0 text-teal-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top odd-image hunters</span></span></button>
          </div>
          {/* Info links */}
          <ChallengeFriendButton
            gameType={"odd-images"}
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
            id="odd-images-guidance"
            title="More Odd Images guidance"
            className="rounded-2xl border border-teal-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Odd Images</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Each question shows one grid filled with repeats of the same
                  picture theme. Exactly one tile does not belong — tap it before
                  moving to the next grid.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Scan in patterns</h3>
                  <p className="mt-1">On larger grids, compare row by row or quadrant by quadrant instead of jumping randomly. The odd image usually differs by color, orientation, or a missing feature.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Pick the right level</h3>
                  <p className="mt-1">Easy uses a 3×3 grid and 5 questions, Medium 4×4 with 8, Hard 5×5 with 10, and Expert 6×6 with 12. Higher levels add subtler changes and more tiles to inspect.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Use the image theme</h3>
                  <p className="mt-1">The game uses your selected picture theme, so practice with familiar icons to learn what each mutation looks like before switching themes.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Understand your score</h3>
                  <p className="mt-1">Ranked points use the unified level model: the level sets a base scaled by game effort and par time, then a 0.60×–1.20× performance curve where correct answers set efficiency and speed adds at most 10%; wrong picks and hints apply game-specific penalties. An incomplete round earns 25% × accuracy/progress (0 with none), with a 10-point floor for any positive score. Daily challenges give everyone the same seed, and friend challenges compare points.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

          {/* Rules modal */}

        </> : game && config && question ? <>
          <GameActionBar placement="primary" className="mb-2 border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-cyan-100 dark:border-teal-800/60 dark:from-teal-950/60 dark:via-card dark:to-cyan-950/60 text-xs">

            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />

          </GameActionBar>
          <Card className="border-teal-200/70 shadow-sm dark:border-teal-800/50">
            <CardContent className="p-2 sm:p-5">
              <div className="mx-auto grid w-full max-w-xl lg:max-w-[min(680px,calc(100dvh_-_15rem))] gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }} role="grid" aria-label={`Odd image grid ${game.index + 1} of ${game.questions.length}`}>
                {question.values.map((value, cellIndex) => {
                  const isPicked = picked === cellIndex;
                  const wasCorrectPick = picked !== null && cellIndex === question.oddIndex;
                  const missedOdd = picked !== null && cellIndex === question.oddIndex && picked !== cellIndex;
                  const isEliminated = eliminated.has(cellIndex);
                  return <button key={cellIndex} type="button" onClick={() => answerCell(cellIndex)} disabled={picked !== null || isEliminated}
                    className={`flex aspect-square items-center justify-center rounded-xl border-2 transition ${isEliminated ? "border-border/50 bg-muted/40 opacity-30 grayscale dark:border-slate-800" : isPicked ? cellIndex === question.oddIndex ? "border-emerald-500 bg-emerald-50 shadow-md dark:bg-emerald-950/40" : "border-rose-500 bg-rose-50 shadow-md dark:bg-rose-950/40" : wasCorrectPick || missedOdd ? "border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30" : "border-border bg-white hover:border-teal-400 hover:bg-teal-50/70 dark:bg-slate-950/50 dark:hover:border-teal-600 dark:hover:bg-teal-950/30"} ${picked !== null || isEliminated ? "cursor-default" : "cursor-pointer"}`}
                    aria-label={`Image ${cellIndex + 1}${isEliminated ? " (eliminated)" : ""}`}>
                    <OddImageTile themeId={game.themeId} value={value} size={iconSize} variants={cellIndex === question.oddIndex ? question.variants : undefined} mutationSeed={question.mutationSeed} />
                  </button>;
                })}
              </div>
              <div className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground"><Clock3 className="h-4 w-4" /> Tap the image that does not belong.</div>
            </CardContent>
          </Card>
          <GameStatsBar
            accent="teal"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "mode", icon: game.dailyDate ? CalendarDays : Trophy, value: game.dailyDate ? "Daily" : "Challenge" }] : []),
              { key: "time", icon: Timer, value: fmt(elapsed) },
              { key: "correct", icon: Check, value: `${game.correct}/${game.questions.length}`, suffix: "correct" },
              { key: "question", icon: MousePointerClick, value: `${game.index + 1}/${game.questions.length}`, suffix: "question" },
            ]}
          >
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId && (
              <>
                <select aria-label="Odd Images level" title="Changing options starts a new puzzle" value={game.level} onChange={(event) => startGame(event.target.value as OddImageLevel, game.themeId)} className="h-8 w-[5rem] shrink-0 rounded-lg border border-teal-200 bg-background px-1.5 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-teal-400 dark:border-teal-800 sm:w-auto sm:px-2">
                  {levels.map((level) => <option key={level} value={level}>{ODD_IMAGE_LEVELS[level].label}</option>)}
                </select>
                <select aria-label="Odd Images theme" title="Changing options starts a new puzzle" value={game.themeId} onChange={(event) => startGame(game.level, event.target.value)} className="h-8 min-w-0 flex-1 rounded-lg border border-teal-200 bg-background px-1.5 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-teal-400 dark:border-teal-800 sm:flex-none sm:px-2">
                  {imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
                </select>
              </>
            )}

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>
        </> : null}
      </section>

      {game && config && (
        <aside className="hidden space-y-3 lg:block">
          <div className="rounded-2xl border bg-card p-4 shadow-sm">
            <h2 className="text-sm font-bold">Current puzzle</h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Level</span><span className="font-semibold">{config.label}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Grid</span><span className="font-semibold">{config.gridSize}×{config.gridSize}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Questions</span><span className="font-semibold">{game.questions.length}</span></div>
              <div className="flex items-center justify-between"><span className="text-muted-foreground">Theme</span><span className="font-semibold">{getTheme(game.themeId).name}</span></div>
            </div>
          </div>
          {!game.dailyDate && !game.challengeId && (
            <div className="rounded-2xl border bg-card p-4 shadow-sm">
              <h2 className="text-sm font-bold">Change options</h2>
              <div className="mt-3 grid grid-cols-2 gap-1.5">
                {levels.map((level) => {
                  const option = ODD_IMAGE_LEVELS[level];
                  const active = level === game.level;
                  return <button key={level} type="button" onClick={() => startGame(level, game.themeId)} className={`min-h-11 rounded-lg border-2 px-2 py-2 text-left text-xs font-semibold transition ${active ? "border-teal-500 bg-teal-50 text-teal-800 dark:bg-teal-950/30 dark:text-teal-200" : "border-border hover:border-teal-300"}`}>
                    <span className="block">{option.label}{active ? " · Current" : ""}</span>
                    <span className="mt-0.5 block text-[10px] font-normal text-muted-foreground">{option.detail}</span>
                  </button>;
                })}
              </div>
              <label className="mt-3 block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Theme</span>
                <select value={imageThemes.some((theme) => theme.id === game.themeId) ? game.themeId : availableImageThemeId} onChange={(event) => startGame(game.level, event.target.value)} className="w-full rounded-lg border border-teal-200 bg-background px-3 py-2 text-sm font-semibold text-foreground outline-none focus:ring-2 focus:ring-teal-400 dark:border-teal-800">
                  {imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
                </select>
              </label>
            </div>
          )}
          {game.dailyDate && <div className="flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700 dark:border-orange-800/60 dark:bg-orange-950/30 dark:text-orange-300"><CalendarDays className="h-4 w-4" /> Daily puzzle · {game.dailyDate}</div>}
          {game.challengeId && <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-700 dark:border-teal-800/60 dark:bg-teal-950/30 dark:text-teal-300"><Trophy className="h-4 w-4" /> Friend challenge active</div>}
          <Button variant="outline" className="w-full gap-2" onClick={exitToGameHome}><Home className="h-4 w-4" /> Exit to levels</Button>
        </aside>
      )}
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.correct ?? 0}/{game?.questions.length ?? 0} correct so far) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="end-run-actions flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-teal-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Odd Images is a visual spot-the-difference game. Each question shows a grid of repeated pictures with one tile that does not belong.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a level — each has its own grid size and question count.",
              "Look for the single image that differs in color, orientation, or a missing feature.",
              "Tap the odd tile to answer; the grid advances after each pick.",
              "Answer every question to complete the round and earn points, XP, and gems.",
              "Daily challenges use the same seed for every player, and friend challenges compare points head-to-head.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-teal-500/10 text-xs font-bold text-teal-700 dark:text-teal-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Points, XP, and 💎 gems are based on the level, correct answers, and completion time — faster, cleaner runs earn more of each.</p>
        </div>
      </DialogContent>
    </Dialog>

    {/* Controls modal */}
    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-teal-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Mouse / Touch</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Click / tap a tile", "Select the image you think is odd"],
                ["Resume button", "Continue an unfinished Odd Images round"],
                ["Daily Odd Images", "Play today's shared seed"],
                ["Leaderboard", "See top scores for this game"],
                ["Exit to levels", "Return to the level picker"],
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
                ["Correct answers", "Each correct pick adds to the score"],
                ["Time", "Faster completions earn a bonus"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-teal-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Odd Images is inspired by classic "spot the difference" and
            visual search puzzles. It asks players to find the single
            image that does not belong in a grid of near-identical
            pictures — a quick test of attention and pattern recognition.
          </p>
          <p>
            The game starts gentle with clearly different images, then
            adds subtler changes like recolors, flips, rotations, and
            missing features as you move from Easy to Expert.
          </p>
          <p>
            This version keeps the core visual hunt and adds four levels,
            themed image sets, daily challenges, leaderboards, and
            head-to-head friend challenges.
          </p>
        </div>
      </DialogContent>
    </Dialog>

  </main>;
}
