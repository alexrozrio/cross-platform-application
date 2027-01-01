import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, Check, Clock3, Flame, Hash, Home, Keyboard, LayoutGrid, Lightbulb, RotateCcw, Scroll, Share2, Shuffle, Trophy, X } from "lucide-react";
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
  createNumberSearch,
  getNumberSearchLineCells,
  numberSearchMatch,
  NUMBER_SEARCH_DIFFICULTIES,
  NUMBER_SEARCH_LEVELS,
  type NumberSearchDifficulty,
  type NumberSearchPuzzle,
} from "@/lib/number-search";
import { recordNumberSearchCompletion } from "@/lib/number-search-stats";
import { useInterstitialAfterGame } from "@/lib/interstitial-ads";
import { useRewardedInterstitialTip } from "@/lib/rewarded-interstitial-tips";
import { Button } from "@/components/ui/button";
import { GameCover } from "@/components/game-cover";
import { NumberSearch as NumberSearchIcon } from "@/components/number-search-icon";
import { GamePageHeader } from "@/components/game-page-header";
import { GameSoundToggle } from "@/components/game-sound-toggle";
import { DailyChallengePlayNav } from "@/components/daily-challenge-play-nav";
import { LevelTierIcon } from "@/components/level-tier-icon";
import { ChallengeFriendButton } from "@/components/challenge-friend-button";
import { AchievementUnlockInline } from "@/components/achievement-inline-unlock";

const SAVE_KEY = "brain-games-number-search-session";
const MAX_TIPS = 2;
const DIFFICULTIES: { id: NumberSearchDifficulty; detail: string }[] = NUMBER_SEARCH_DIFFICULTIES.map((id) => ({
  id,
  detail: `${NUMBER_SEARCH_LEVELS[id].size}×${NUMBER_SEARCH_LEVELS[id].size} · ${NUMBER_SEARCH_LEVELS[id].sequenceCount} sequences`,
}));
const SEQUENCE_COLORS = [
  "bg-rose-200 text-rose-950 dark:bg-rose-500/45 dark:text-rose-50",
  "bg-orange-200 text-orange-950 dark:bg-orange-500/45 dark:text-orange-50",
  "bg-amber-200 text-amber-950 dark:bg-amber-500/45 dark:text-amber-50",
  "bg-lime-200 text-lime-950 dark:bg-lime-500/45 dark:text-lime-50",
  "bg-green-200 text-green-950 dark:bg-green-500/45 dark:text-green-50",
  "bg-emerald-200 text-emerald-950 dark:bg-emerald-500/45 dark:text-emerald-50",
  "bg-teal-200 text-teal-950 dark:bg-teal-500/45 dark:text-teal-50",
  "bg-cyan-200 text-cyan-950 dark:bg-cyan-500/45 dark:text-cyan-50",
  "bg-sky-200 text-sky-950 dark:bg-sky-500/45 dark:text-sky-50",
  "bg-blue-200 text-blue-950 dark:bg-blue-500/45 dark:text-blue-50",
  "bg-indigo-200 text-indigo-950 dark:bg-indigo-500/45 dark:text-indigo-50",
  "bg-violet-200 text-violet-950 dark:bg-violet-500/45 dark:text-violet-50",
];
type SavedGame = { difficulty: NumberSearchDifficulty; puzzle: NumberSearchPuzzle; found: string[]; elapsed: number; savedAt: number; tries: number; tipsUsed: number; gameId?: number; dailyDate?: string; seed?: number; challengeId?: number };
type NumberSearchReward = { points: number; xpEarned: number; gemsEarned: number; isPersonalBest?: boolean; offline?: boolean };
type NumberSearchChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

function loadSaved(): SavedGame | null {
  try {
    const value = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as SavedGame | null;
    if (value && NUMBER_SEARCH_DIFFICULTIES.includes(value.difficulty) && value.puzzle?.grid?.length) {
      value.tries = Number.isFinite(value.tries) ? value.tries : 0;
      value.tipsUsed = Number.isFinite(value.tipsUsed) ? Math.max(0, Math.floor(value.tipsUsed)) : 0;
      return value;
    }
  } catch { /* Ignore an unavailable or invalid save. */ }
  return null;
}

export default function NumberSearchPage() {
  const [, setLocation] = useLocation();
  const {
    isShowingRewardedTip,
    showAdForExtraTip,
    isEnabled: canShowRewardedTip,
  } = useRewardedInterstitialTip();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = DIFFICULTIES.filter(({ id }) =>
    gameMode === "children" ? NUMBER_SEARCH_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? NUMBER_SEARCH_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  useInterstitialAfterGame(
    Boolean(game && game.found.length === game.puzzle.sequences.length),
    Boolean(game && game.found.length < game.puzzle.sequences.length),
  );
  const [selected, setSelected] = React.useState<number[]>([]);
  const [dragStart, setDragStart] = React.useState<number | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [hintSequence, setHintSequence] = React.useState<string | null>(null);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<NumberSearchReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<NumberSearchChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const dragCellRef = React.useRef<number | null>(null);
  const lastDragCellRef = React.useRef<number | null>(null);
  const finishSelectionRef = React.useRef<(end: number) => void>(() => {});
  const gridSizeRef = React.useRef(10);

  usePageMeta({
    title: "Number Search Game | Play Brain Games",
    description: "Find hidden number sequences in a 0–9 digit grid across four levels from Easy to Expert. Play free Number Search puzzles.",
    path: "/number-search",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      setGame(saved); setElapsed(saved.elapsed);
    }
    // The mount reads the browser's local save once; location state is encoded in the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, resumeNonce]);

  React.useEffect(() => {
    if (!game || game.found.length === game.puzzle.sequences.length) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [game]);

  React.useEffect(() => {
    if (game && game.found.length < game.puzzle.sequences.length) {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, elapsed })); setHasSavedGame(true); } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed]);

  const startGame = (level: NumberSearchDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? (dailyDate ? Number(dailyDate.replaceAll("-", "")) : Math.floor(Math.random() * 2_147_483_647) + 1);
    const nextGame: SavedGame = { difficulty: level, puzzle: createNumberSearch(level, boardSeed), found: [], elapsed: 0, savedAt, tries: 0, tipsUsed: 0, dailyDate, seed: boardSeed, challengeId, ...(existingGameId ? { gameId: existingGameId } : {}) };
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false);
    setElapsed(0); setSelected([]); setHintSequence(null); setLocation(dailyDate ? `/number-search?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}` : challengeId ? `/number-search?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}` : `/number-search?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/number-search-games", {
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
    const requestedDifficulty = query.get("difficulty") as NumberSearchDifficulty | null;
    const dailyDate = query.get("dailyDate");
    const challengeIdRaw = Number(query.get("challengeId"));
    const isShared = Boolean(dailyDate) || (Number.isInteger(challengeIdRaw) && challengeIdRaw > 0);
    const requestedValid = requestedDifficulty && NUMBER_SEARCH_LEVELS[requestedDifficulty] ? requestedDifficulty : null;
    const level = requestedValid && (isShared || availableDifficulties.some(({ id }) => id === requestedValid))
      ? requestedValid
      : availableDifficulties[0]?.id;
    if (!level) return;
    const seedValue = Number(query.get("seed"));
    const existingGameId = Number(query.get("gameId"));
    const challengeId = Number(query.get("challengeId"));
    startGame(level, dailyDate && /^\d{4}-\d{2}-\d{2}$/.test(dailyDate) ? dailyDate : undefined, Number.isInteger(seedValue) && seedValue > 0 ? seedValue : undefined,
      Number.isInteger(existingGameId) && existingGameId > 0 ? existingGameId : undefined,
      Number.isInteger(challengeId) && challengeId > 0 ? challengeId : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileLoading, profile?.gameMode, search]);

  const completeGame = async (completed: SavedGame, finalElapsed: number) => {
    setRewardLoading(true);
    setRewardError(null);
    try {
      const pending = pendingGameRef.current;
      let gameId = completed.gameId ?? (pending?.savedAt === completed.savedAt ? await pending.promise : null);
      // Recover if the game-create request failed or the player finished before
      // it returned so completed games still use server rewards.
      if (!gameId && profileId && navigator.onLine !== false) {
        const createController = new AbortController();
        const createTimeout = window.setTimeout(() => createController.abort(), 5000);
        try {
          const created = await customFetch<{ id: number }>("/api/number-search-games", {
            method: "POST",
            body: JSON.stringify({
              profileId,
              difficulty: completed.difficulty,
              ...(completed.dailyDate ? { dailyDate: completed.dailyDate } : {}),
            }),
            signal: createController.signal,
          });
          gameId = created.id;
        } finally {
          window.clearTimeout(createTimeout);
        }
      }
      if (!gameId) throw new Error("Game could not be saved");
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 7000);
      let result: NumberSearchReward;
      try {
        result = await customFetch<NumberSearchReward>(`/api/number-search-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({ elapsedSeconds: finalElapsed, tries: completed.tries, tipsUsed: completed.tipsUsed }),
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
        queryClient.invalidateQueries({ queryKey: [`/api/number-search-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["number-search-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Number Search] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const finishSelection = React.useCallback((end: number) => {
    if (dragStart === null || !game) return;
    const tries = game.tries + 1;
    const line = getNumberSearchLineCells(dragStart, end, game.puzzle.grid.length);
    const babyLevel = NUMBER_SEARCH_LEVELS[game.difficulty].mode === "baby";
    const foundSequence = numberSearchMatch(game.puzzle, line, game.found, babyLevel);
    if (foundSequence) {
      const next = { ...game, tries, found: [...game.found, foundSequence] };
      setGame(next); setSelected(game.puzzle.placements[foundSequence]); setHintSequence(null); sounds.complete();
      if (next.found.length === next.puzzle.sequences.length) {
        setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3200);
        recordNumberSearchCompletion(profileId, next.difficulty, elapsed);
        localStorage.removeItem(SAVE_KEY);
        setHasSavedGame(false);
        void completeGame(next, elapsed);
      }
    } else {
      setGame({ ...game, tries }); setSelected(line); sounds.error(); window.setTimeout(() => setSelected([]), 260);
    }
    setDragStart(null);
  }, [dragStart, game, sounds, profileId, elapsed, completeGame]);

  const finished = Boolean(game && game.found.length === game.puzzle.sequences.length);
  const size = game?.puzzle.grid.length ?? 10;
  gridSizeRef.current = size;
  finishSelectionRef.current = finishSelection;

  // Track the drag on window so touch pointers keep tracking after leaving the
  // first cell. Listeners read latest values through refs.
  React.useEffect(() => {
    const cellUnder = (clientX: number, clientY: number) =>
      document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>("[data-cell]");
    const updateDrag = (clientX: number, clientY: number) => {
      const start = dragCellRef.current;
      if (start === null) return;
      const cell = cellUnder(clientX, clientY);
      if (cell) {
        const index = Number(cell.dataset.cell);
        lastDragCellRef.current = index;
        setSelected(getNumberSearchLineCells(start, index, gridSizeRef.current));
      }
    };
    const endDrag = (clientX: number, clientY: number) => {
      const start = dragCellRef.current;
      if (start === null) return;
      dragCellRef.current = null;
      const cell = cellUnder(clientX, clientY);
      // Finish on the last crossed cell if the pointer lifts just past the grid.
      const endIndex = cell ? Number(cell.dataset.cell) : lastDragCellRef.current;
      lastDragCellRef.current = null;
      if (endIndex !== null) finishSelectionRef.current(endIndex);
      else setSelected([]);
      setDragStart(null);
    };
    const cancelDrag = () => { dragCellRef.current = null; lastDragCellRef.current = null; setDragStart(null); setSelected([]); };
    // Drive the same drag from Pointer Events and Touch Events; whichever stream
    // arrives first wins and duplicate delivery is harmless once dragCellRef clears.
    const onPointerMove = (event: PointerEvent) => updateDrag(event.clientX, event.clientY);
    const onPointerUp = (event: PointerEvent) => endDrag(event.clientX, event.clientY);
    const onPointerCancel = () => cancelDrag();
    const onTouchMove = (event: TouchEvent) => {
      if (dragCellRef.current === null) return;
      event.preventDefault();
      const touch = event.touches[0];
      if (touch) updateDrag(touch.clientX, touch.clientY);
    };
    const onTouchEnd = (event: TouchEvent) => { const touch = event.changedTouches[0]; if (touch) endDrag(touch.clientX, touch.clientY); };
    const onTouchCancel = () => cancelDrag();
    const onWheel = (event: WheelEvent) => { if (dragCellRef.current !== null) event.preventDefault(); };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchCancel);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchCancel);
      window.removeEventListener("wheel", onWheel);
    };
  }, []);

  React.useEffect(() => {
    const onUp = () => { setDragStart((start) => { if (start !== null) setSelected([]); return null; }); };
    window.addEventListener("pointerup", onUp);
    return () => window.removeEventListener("pointerup", onUp);
  }, []);

  const startDrag = (index: number) => {
    if (dragCellRef.current !== null) return;
    setHintSequence(null);
    dragCellRef.current = index;
    lastDragCellRef.current = index;
    setDragStart(index);
    setSelected([index]);
    sounds.click();
  };

  const issueHint = (earnedExtraTip = false) => {
    if (!game || (!earnedExtraTip && game.tipsUsed >= MAX_TIPS)) return;
    const next = game.puzzle.sequences.find((sequence) => !game.found.includes(sequence));
    if (next) { setGame({ ...game, tipsUsed: game.tipsUsed + 1 }); setHintSequence(next); setSelected(game.puzzle.placements[next]); sounds.click(); }
  };
  const hasHintTarget = Boolean(
    game && game.puzzle.sequences.some((sequence) => !game.found.includes(sequence)),
  );
  const canEarnExtraTip =
    canShowRewardedTip &&
    (game?.tipsUsed ?? 0) >= MAX_TIPS &&
    hasHintTarget;
  const handleRewardedHint = () => {
    if (!canEarnExtraTip) return;
    void showAdForExtraTip(() => issueHint(true));
  };
  const shuffleBoard = () => {
    if (!game || finished) return;
    sounds.click();
    dragCellRef.current = null;
    lastDragCellRef.current = null;
    setDragStart(null);
    setSelected([]);
    setHintSequence(null);
    try {
      const puzzle = createNumberSearch(game.difficulty, Math.floor(Math.random() * 2_147_483_647) + 1, game.puzzle.sequences);
      setGame({ ...game, puzzle });
    } catch {
      toast.error("Couldn't reshuffle this puzzle — try again.");
    }
  };
  const shareCardFallback = async (lines: string[]) => {
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Sharing didn't complete. Text copied — paste it into your message.", { duration: 3500 });
    } catch {
      // user cancelled or clipboard blocked — silent
    }
  };
  const shareResult = async () => {
    if (!game) return;
    const url = appShareUrlForPath("/number-search");
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🎉 Found all ${game.puzzle.sequences.length} number sequences in ${fmt(elapsed)}!`,
      `📐 ${NUMBER_SEARCH_LEVELS[game.difficulty].label} · ${game.tries} tries · ${game.tipsUsed} tips`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Number Search complete",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#059669",
        filename: "number-search-result.png",
      });
      if (result === "downloaded") toast.success("Result link copied — paste it into your message!", { duration: 3000 });
    } catch {
      await shareCardFallback(lines);
    }
  };
  const fmt = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  React.useEffect(() => {
    if (!finished || !game?.challengeId) { setChallengeResult(null); return; }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const detail = await customFetch<NumberSearchChallengeResult>(`/api/number-search-challenges/${game.challengeId}`);
        if (cancelled) return;
        setChallengeResult(detail);
        if (detail.status !== "completed") timer = setTimeout(refresh, 5000);
      } catch { if (!cancelled) timer = setTimeout(refresh, 5000); }
    };
    void refresh();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [finished, game?.challengeId]);

  if (game && finished) {
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">🎉</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Number Search complete" : "Number Search complete"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">You found every sequence!</h1>
          <p className="text-sm text-primary-foreground/85">{NUMBER_SEARCH_LEVELS[game.difficulty].label} · {game.puzzle.sequences.length} sequences · {game.tries} tries · {game.tipsUsed} tips</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=number-search")}><Trophy className="h-4 w-4"/> Return to Number Search challenge</Button> : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed)}><RotateCcw className="h-4 w-4"/> Play again · {NUMBER_SEARCH_LEVELS[game.difficulty].label}</Button>}
        <div className="space-y-4 rounded-xl border border-border bg-background p-3 sm:p-4">
          <div>
            <h2 className="text-center text-sm font-bold">Choose your next Number Search</h2>
            <p className="mt-1 text-center text-xs text-muted-foreground">Choosing another level starts a new sequence puzzle.</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Difficulty</legend>
            <div className="grid grid-cols-2 gap-2">
              {availableDifficulties.map(({ id, detail }) => {
                const level = NUMBER_SEARCH_LEVELS[id];
                const active = id === game.difficulty;
                return <button key={id} type="button" onClick={() => startGame(id)} aria-pressed={active} className={`min-h-16 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30" : "border-border hover:border-emerald-300 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/20"}`}>
                  <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{detail}</span>
                </button>;
              })}
            </div>
          </fieldset>
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/number-search-daily-challenge" hrefFor={(c) => `/number-search?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/number-search-challenge")}><Flame className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => { setGame(null); setSelected([]); setLocation("/number-search"); }}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/number-search")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=number-search")}><NumberSearchIcon className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="mb-3 text-center text-sm font-bold">Sequences you found</h2>
        <div className="flex flex-wrap justify-center gap-2">{game.puzzle.sequences.map((sequence) => <span key={sequence} className={`rounded-full px-3 py-1.5 text-xs font-bold tabular-nums ${SEQUENCE_COLORS[game.puzzle.sequences.indexOf(sequence) % SEQUENCE_COLORS.length]}`}>✓ {sequence}</span>)}</div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: Clock3, label: "Time", value: fmt(elapsed) },
          { icon: Hash, label: "Level", value: NUMBER_SEARCH_LEVELS[game.difficulty].label },
          { icon: Hash, label: "Tries", value: String(game.tries) },
          { icon: Lightbulb, label: "Tips used", value: String(game.tipsUsed) },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-emerald-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-emerald-200 bg-card p-4 text-center dark:border-emerald-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You completed in {fmt(elapsed)} and earned {reward?.points?.toLocaleString() ?? "…"} points. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">Completed in {fmt(elapsed)} · {challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}

    </main>;
  }

  // Live drag preview: digits being selected + pointer geometry for the chip/dotted line.
  const dragSelection =
    game && dragStart !== null && selected.length > 0
      ? (() => {
          const word = selected
            .map((i) => game.puzzle.grid[Math.floor(i / size)][i % size])
            .join("");
          return {
            word,
            colPct: ((dragStart % size) + 0.5) / size * 100,
            rowPct: (Math.floor(dragStart / size) / size) * 100,
          };
        })()
      : null;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-5xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Number Search"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Find every hidden number sequence"}
      backLabel={"Home"}
      onBack={() => setLocation("/")}
      gameId={"number-search"}
      className="border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-teal-100 shadow-emerald-500/10 dark:border-emerald-800/60 dark:from-emerald-950/60 dark:via-card dark:to-teal-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`flex flex-col gap-2.5 sm:gap-5 ${game ? "lg:grid lg:grid-cols-[minmax(0,1fr)_280px]" : ""}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && <button onClick={() => requestResume("/number-search?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-emerald-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-emerald-50 dark:border-emerald-800/50 dark:hover:bg-emerald-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-emerald-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-emerald-700 dark:text-emerald-300">Resume Number Search</span><span className="block text-xs text-muted-foreground">Pick up where you left off</span></span><span className="text-lg text-emerald-600">→</span></button>}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-emerald-200/80 bg-gradient-to-br from-white via-emerald-50 to-teal-50 p-3 shadow-xl shadow-emerald-500/10 dark:border-emerald-800/50 dark:from-card dark:via-emerald-950/35 dark:to-teal-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-teal-300/25 blur-2xl dark:bg-teal-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-emerald-200/70 bg-white/65 px-3 py-3 dark:border-emerald-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="number-search" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready for a number hunt?</h2><p className="text-xs leading-relaxed text-muted-foreground">Easy and Medium hide sequences left-to-right and top-to-bottom. Hard and Expert use diagonals, reverse reads and all eight directions.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-emerald-200/70 bg-white/70 p-1 sm:grid dark:border-emerald-800/50 dark:bg-slate-950/30">{["7", "2", "4", "9", "1", "8", "3", "5", "6"].map((digit, i) => <span key={i} className="grid h-5 w-5 place-items-center rounded bg-emerald-500/10 text-[9px] font-black text-emerald-700 dark:text-emerald-300">{digit}</span>)}</div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((item) => {
                const level = NUMBER_SEARCH_LEVELS[item.id];
                return <button key={item.id} onClick={() => startGame(item.id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-teal-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md active:scale-[0.98] dark:border-emerald-800/60 dark:from-emerald-950/45 dark:to-teal-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-emerald-500/10 text-emerald-600 group-hover:bg-emerald-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{item.detail}</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=number-search")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-emerald-300 hover:bg-muted/50"><NumberSearchIcon className="h-5 w-5 shrink-0 text-emerald-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best times & progress</span></span></button>
            <button onClick={() => setLocation("/leaderboard/number-search")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-emerald-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-emerald-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top number hunters</span></span></button>

          </div>
          <button onClick={() => setLocation("/number-search-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-emerald-100 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/30"><Flame className="h-5 w-5 shrink-0 text-emerald-500"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-emerald-700 dark:text-emerald-300">Daily Number Search</span><span className="block text-xs text-muted-foreground">One shared puzzle · refreshed at 00:00 UTC</span></span><span className="text-lg text-emerald-500">→</span></button>
          <ChallengeFriendButton
            gameType={"number-search"}
            gameMode={gameMode}
            profileId={profileId}
          />
          <div className="home-info-links flex items-center justify-center gap-4 lg:gap-3 rounded-xl border border-border bg-card px-3 py-2 sm:gap-6 sm:px-4 sm:py-2.5">
            <button
              onClick={() => setInfoModal("rules")}
              className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <BookOpen className="h-3.5 w-3.5" /> Rules
            </button>
            <span className="text-border">·</span>
            <button
              onClick={() => setInfoModal("controls")}
              className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <Keyboard className="h-3.5 w-3.5" /> Controls
            </button>
            <span className="text-border">·</span>
            <button
              onClick={() => setInfoModal("backstory")}
              className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <Scroll className="h-3.5 w-3.5" /> Backstory
            </button>
          </div>

          </div>
          </div>
          <MobileContentDisclosure
            id="number-search-guidance"
            title="More Number Search guidance"
            className="rounded-2xl border border-emerald-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">
                  How to play and improve at Number Search
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Number sequences are hidden inside a grid of digits 0–9 in
                  straight lines. Press on the first digit of a sequence and
                  drag to its last digit to reveal it.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Pick a level that fits</h3>
                  <p className="mt-1">
                    Easy (6×6, 5 sequences) and Medium (8×8, 7 sequences) hide
                    sequences left-to-right and top-to-bottom only. Hard (10×10,
                    9 sequences) and Expert (12×12, 12 sequences) use diagonals
                    and backward reads in all eight directions.
                  </p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Use the sequence list</h3>
                  <p className="mt-1">
                    The side panel lists every sequence you need to find. Cross
                    them off as you reveal them, and use a Hint (up to 2 per
                    game) if you get stuck on a tricky run of digits.
                  </p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Watch the digits</h3>
                  <p className="mt-1">
                    Sequences never begin with 0. On Hard and Expert the same
                    digits can be shared by crossing sequences, so read in both
                    directions before you drag.
                  </p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Understand your score</h3>
                  <p className="mt-1">
                    Ranked points use the unified level model: the level sets a
                    base scaled by game effort and par time, then a 0.60×–1.20×
                    performance curve where speed and selection efficiency each
                    add at most 10%. Extra selection tries beyond the sequence
                    count cost 2.5% each (floor 45%), and hints cost 20% each
                    (floor 60%). Finishing earns XP and 💎 gems, and daily
                    challenges give everyone the same puzzle.
                  </p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : <section className="flex flex-col rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          <div className="mx-auto w-full max-w-[560px] lg:max-w-[min(700px,calc(100dvh_-_15rem))] rounded-2xl bg-gradient-to-br from-emerald-300 via-teal-300 to-cyan-300 px-1.5 pb-1.5 pt-9 shadow-lg shadow-emerald-500/15 dark:from-emerald-800 dark:via-teal-800 dark:to-cyan-800">
            <div className="relative">
            {dragSelection && (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute z-30 -translate-x-1/2"
                  style={{ left: `clamp(76px, ${dragSelection.colPct}%, calc(100% - 76px))`, top: "-33px" }}
                >
                  <span className="inline-flex max-w-full items-center justify-center whitespace-nowrap rounded-full bg-blue-600 px-3 py-1 text-xs font-black uppercase leading-none tracking-[0.15em] text-white shadow-lg ring-2 ring-blue-200/90 dark:bg-blue-500 dark:ring-blue-200/70 sm:text-sm">
                    {dragSelection.word}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[-4px] z-20 border-l-2 border-dotted border-blue-400/80 dark:border-blue-300/70"
                  style={{
                    left: `${dragSelection.colPct}%`,
                    height: `calc(${dragSelection.rowPct}% + 4px)`,
                  }}
                />
              </>
            )}
            <div
              className="select-none touch-none overflow-hidden rounded-xl border border-white/70 bg-white/70 dark:border-slate-700 dark:bg-slate-950/70"
              style={{ display: "grid", gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
            >
              {game.puzzle.grid.flatMap((row, r) => row.map((digit, c) => {
                const index = r * size + c;
                const foundSequence = game.found.find((sequence) => game.puzzle.placements[sequence]?.includes(index));
                const foundColor = foundSequence ? SEQUENCE_COLORS[game.puzzle.sequences.indexOf(foundSequence) % SEQUENCE_COLORS.length] : null;
                const isPicked = selected.includes(index);
                const baseClass = foundColor ?? (isPicked
                  ? hintSequence
                    ? "bg-amber-300 text-amber-950 ring-2 ring-inset ring-amber-600 dark:bg-amber-400/80 dark:text-amber-950 dark:ring-amber-200"
                    : "bg-blue-500 text-white ring-2 ring-inset ring-blue-800 shadow-inner dark:bg-blue-400 dark:text-blue-950 dark:ring-blue-100"
                  : "bg-emerald-50 text-slate-800 hover:bg-emerald-100 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800");
                return <button key={index} data-cell={index} aria-label={`Row ${r + 1}, column ${c + 1}, ${digit}${foundSequence ? `, part of ${foundSequence}` : ""}`} onPointerDown={(e) => { if (e.pointerType !== "touch") e.preventDefault(); startDrag(index); }} onTouchStart={(e) => { if (e.touches.length === 1) startDrag(index); }} className={`aspect-square min-w-0 touch-none select-none border-[0.5px] border-emerald-200/70 text-[clamp(15px,4.6vw,18px)] font-bold transition-colors dark:border-emerald-800/60 sm:text-lg ${baseClass}`}>{digit}</button>;
              }))}
            </div>
            </div>
          </div>
          <GameActionBar placement="secondary" className="mt-2 mb-0 border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-teal-100 dark:border-emerald-800/60 dark:from-emerald-950/60 dark:via-card dark:to-teal-950/60 text-xs">
            <GameSoundToggle sounds={sounds} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={game.tipsUsed < MAX_TIPS ? () => issueHint() : handleRewardedHint} disabled={isShowingRewardedTip || (game.tipsUsed >= MAX_TIPS && !canEarnExtraTip)} aria-label={canEarnExtraTip ? "Watch an ad for one extra tip" : `Hint, ${Math.max(0, MAX_TIPS - game.tipsUsed)} left`}><Lightbulb className="h-4 w-4"/><span className="hidden sm:inline">{game.tipsUsed < MAX_TIPS ? "Hint" : !canShowRewardedTip ? "Hint (0)" : isShowingRewardedTip ? "Ad..." : "Watch ad +1"}</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={shuffleBoard} disabled={finished} aria-label="Shuffle the digits, keeping the same sequences" title="Shuffle the digits"><Shuffle className="h-4 w-4"/><span className="hidden sm:inline">Shuffle</span></Button>
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Difficulty" title="Changing options starts a new puzzle" value={game.difficulty} onChange={(event) => startGame(event.target.value as NumberSearchDifficulty)} className="h-8 w-[4.5rem] shrink-0 rounded-lg border border-emerald-200 bg-background px-1.5 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-emerald-400 dark:border-emerald-800">
                {availableDifficulties.map(({ id }) => <option key={id} value={id}>{NUMBER_SEARCH_LEVELS[id].label}</option>)}
              </select>
            ) : (
              <span className="shrink-0 truncate text-muted-foreground">fixed puzzle</span>
            )}
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => { setGame(null); setSelected([]); setLocation("/number-search"); }} aria-label="New puzzle" title="New puzzle"><RotateCcw className="h-4 w-4"/></Button>
          </GameActionBar>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>{game.found.length} of {game.puzzle.sequences.length} found · {game.tries} tries · {game.tipsUsed}/{MAX_TIPS} tips</span></div>
          <GameStatsBar
            accent="emerald"
            className="mt-2 flex-wrap justify-center"
            stats={[
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "found", icon: Check, value: `${game.found.length}/${game.puzzle.sequences.length}`, suffix: "found" },
              { key: "tries", icon: X, value: game.tries, suffix: "tries" },
              { key: "tips", icon: Lightbulb, value: `${game.tipsUsed}/${MAX_TIPS}`, suffix: "tips" },
            ]}
          />
        </section>}
      </section>
      {game && <aside className="order-first rounded-2xl border-2 border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-teal-100 p-2 shadow-lg shadow-emerald-500/10 dark:border-emerald-800/60 dark:from-emerald-950/60 dark:via-card dark:to-teal-950/60 sm:p-4 lg:order-none"><div className="mb-1 flex items-center justify-between sm:mb-3"><h2 className="text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300 sm:text-base sm:normal-case sm:tracking-normal sm:text-foreground">Sequences to find</h2><span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 sm:px-2 sm:py-1 sm:text-xs">{game.found.length}/{game.puzzle.sequences.length}</span></div>{hintSequence && <p className="mb-1.5 rounded-lg bg-amber-500/10 px-2 py-1 text-[11px] text-amber-800 dark:text-amber-200 sm:mb-2 sm:px-3 sm:py-2 sm:text-xs">Hint: look for <strong className="tabular-nums">{hintSequence}</strong></p>}<p className="text-[11px] font-medium leading-relaxed text-foreground tabular-nums lg:hidden">{game.puzzle.sequences.map((sequence, i) => { const found = game.found.includes(sequence); return <React.Fragment key={sequence}>{i > 0 && <span className="text-muted-foreground"> · </span>}<span className={found ? "text-muted-foreground line-through" : ""}>{sequence}</span></React.Fragment>; })}</p><div className="hidden grid-cols-1 gap-2 lg:grid">{game.puzzle.sequences.map((sequence) => { const foundIndex = game.found.indexOf(sequence); const color = foundIndex >= 0 ? SEQUENCE_COLORS[game.puzzle.sequences.indexOf(sequence) % SEQUENCE_COLORS.length] : "border border-emerald-100 bg-white/80 text-foreground dark:border-emerald-900/60 dark:bg-slate-950/40"; return <div key={sequence} className={`rounded-xl px-3 py-2 text-sm font-semibold tracking-wide tabular-nums transition-colors ${color} ${foundIndex >= 0 ? "line-through" : ""}`}>{foundIndex >= 0 ? "✓ " : ""}{sequence}</div>; })}</div><Button variant="ghost" className="mt-4 hidden w-full lg:flex" onClick={() => { setGame(null); setSelected([]); setLocation("/number-search"); }}><RotateCcw className="mr-2 h-4 w-4"/> New puzzle</Button></aside>}
    </div>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-emerald-600" /> Rules
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Number Search hides number sequences inside a grid of digits 0–9. Find them all to complete the puzzle.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty and start the puzzle.",
              "Easy and Medium hide sequences left-to-right and top-to-bottom only.",
              "Hard and Expert read forward or backward in all eight directions, including diagonals.",
              "Press on a sequence's first digit and drag in a straight line to its last digit, then release.",
              "Found sequences are coloured in and crossed off the sequence list.",
              "Finish when every sequence on the list has been found.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/10 text-xs font-bold text-emerald-700 dark:text-emerald-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Points are based on the level, completion time, tries, and hints used. Finishing awards XP and 💎 gems.</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-emerald-600" /> Controls
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Mouse / Touch</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Press on a digit", "Start selecting a line of cells"],
                ["Drag across digits", "Extend the selection in a straight line"],
                ["Release on the last digit", "Submit the selection"],
                ["Hint button", "Highlight one unfound sequence (2 per game)"],
                ["Shuffle button", "Rearrange the digits, keeping the same sequences"],
                ["Difficulty selector", "Start a new puzzle at that level"],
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
                ["Time", "Faster completion earns a bonus"],
                ["Tries", "Fewer wrong selections = better score"],
                ["Tips", "Each hint reduces the score"],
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
          <DialogTitle className="flex items-center gap-2">
            <Scroll className="h-5 w-5 text-emerald-600" /> Backstory
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Number searches take the familiar word-search format and swap
            letters for digits. Instead of spotting vocabulary, the solver
            scans the grid for runs of digits that match a target sequence.
          </p>
          <p>
            The appeal is the same pattern-hunting skill: your eyes learn to
            track straight lines of digits, notice promising starting numbers,
            and sweep across rows, columns, and diagonals for the next match.
          </p>
          <p>
            This Number Search adds four difficulty levels, fresh seeded
            puzzles, daily challenges, and head-to-head challenges against
            friends.
          </p>
        </div>
      </DialogContent>
    </Dialog>

  </main>;
}
