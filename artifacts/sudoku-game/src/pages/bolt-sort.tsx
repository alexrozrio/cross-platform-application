import React from "react";
import { useLocation, useSearch } from "wouter";
import { BookOpen, Check, CircleDot, Clock3, Flag, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useSound } from "@/hooks/use-sound";
import { usePageMeta } from "@/components/page-meta";
import { Confetti } from "@/components/confetti";
import { GameResultEarned } from "@/components/game-result-earned";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MobileContentDisclosure } from "@/components/mobile-content-disclosure";
import { customFetch, useGetProfile } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { appShareUrlForPath } from "@/lib/app-links";
import { shareOrDownloadShareCard } from "@/lib/share-card";
import { getLevelFromXp } from "@/lib/levels";
import { toast } from "sonner";
import { ACHIEVEMENT_COMPLETION_EVENT } from "@/lib/achievement-events";
import {
  createBoltSortGame, parseBoltSortGame, boltSortScore, serializeBoltSortGame,
  applyBoltSortMove, undoBoltSortMove, canMoveBolt,
  BOLT_SORT_LEVELS, BOLT_SORT_COLORS, BOLT_SORT_DIFFICULTIES,
  type BoltSortDifficulty, type BoltSortGameState,
  boltSortProgress,
} from "@/lib/bolt-sort";
import { recordBoltSortCompletion } from "@/lib/bolt-sort-stats";
import { useInterstitialAfterGame } from "@/lib/interstitial-ads";
import { Button } from "@/components/ui/button";
import { GameCover } from "@/components/game-cover";
import { GamePageHeader } from "@/components/game-page-header";
import { GameSoundToggle } from "@/components/game-sound-toggle";
import { DailyChallengePlayNav } from "@/components/daily-challenge-play-nav";
import { LevelTierIcon } from "@/components/level-tier-icon";
import { ChallengeFriendButton } from "@/components/challenge-friend-button";

const SAVE_KEY = "brain-games-bolt-sort-session";

type BoltSortReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type BoltSortChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: BoltSortDifficulty;
  seed: number;
  state: BoltSortGameState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
};

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Omit<SavedGame, "state"> & { state?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !BOLT_SORT_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseBoltSortGame(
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
    };
  } catch { return null; }
}

export default function BoltSortPage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = BOLT_SORT_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? BOLT_SORT_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? BOLT_SORT_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<BoltSortReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<BoltSortChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [selectedPeg, setSelectedPeg] = React.useState<number | null>(null);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<BoltSortGameState | null>(null);
  const selectedRef = React.useRef<number | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;

  usePageMeta({
    title: "Bolt Sort Game | Play Brain Games",
    description: "Slide colored bolts between pegs until every peg holds a single color. Plan each move carefully — a classic bolt-sort puzzle with four difficulty levels, daily challenges, and duels.",
    path: "/bolt-sort",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      setGame(saved); setElapsed(saved.elapsed); stateRef.current = saved.state;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    stateRef.current = game?.state ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.state]);

  React.useEffect(() => {
    selectedRef.current = selectedPeg;
  }, [selectedPeg]);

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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeBoltSortGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => { if (winTimerRef.current) window.clearTimeout(winTimerRef.current); }, []);

  const finishRound = React.useCallback((finalState: BoltSortGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = boltSortScore(current.difficulty, elapsedRef.current, finalState.moves);
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setSelectedPeg(null);
    if (won) {
      setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3200);
    }
    const level = BOLT_SORT_LEVELS[current.difficulty];
    recordBoltSortCompletion(profileId, current.difficulty, level.colors, finalState.moves, elapsedRef.current, score, won);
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

  const move = (src: number, dst: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    const level = BOLT_SORT_LEVELS[current.difficulty];
    if (!canMoveBolt(current.pegs, level.capacity, src, dst)) return;
    setStarted(true);
    const next = applyBoltSortMove(current, src, dst);
    if (!next) return;
    sounds.click();
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    setSelectedPeg(null);
    if (next.won) {
      sounds.note();
      winTimerRef.current = window.setTimeout(() => finishRound(next), 700);
    }
  };

  const tapPeg = (index: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    if (selectedRef.current === null) {
      if (current.pegs[index].length === 0) return;
      setStarted(true);
      setSelectedPeg(index);
      sounds.click();
      return;
    }
    if (selectedRef.current === index) {
      setSelectedPeg(null);
      return;
    }
    move(selectedRef.current, index);
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || current.history.length === 0) return;
    sounds.click();
    const next = undoBoltSortMove(current);
    if (!next) return;
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    sounds.click();
    const fresh = createBoltSortGame(current.difficulty, current.seed);
    stateRef.current = fresh;
    setSelectedPeg(null);
    setGame((g) => g ? { ...g, state: fresh } : g);
  };

  // Keyboard controls: digits select/move pegs, Z or U undo, R reset.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      const digit = Number(key);
      if (Number.isInteger(digit) && digit >= 1 && digit <= 8 && stateRef.current) {
        const index = digit - 1;
        if (index < stateRef.current.pegs.length) {
          event.preventDefault();
          tapPeg(index);
        }
        return;
      }
      if (key === "z" || key === "u") {
        undoMove();
      } else if (key === "r") {
        resetBoard();
      } else if (key === "escape") {
        setSelectedPeg(null);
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
          const created = await customFetch<{ id: number }>("/api/bolt-sort-games", {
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
      let result: BoltSortReward;
      try {
        result = await customFetch<BoltSortReward>(`/api/bolt-sort-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: boltSortProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/bolt-sort-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["bolt-sort-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Bolt Sort] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: BoltSortDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createBoltSortGame(level, boardSeed),
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false); setSelectedPeg(null);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/bolt-sort?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/bolt-sort?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/bolt-sort?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/bolt-sort-games", {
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
    const requestedDifficulty = query.get("difficulty") as BoltSortDifficulty | null;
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
        const detail = await customFetch<BoltSortChallengeResult>(`/api/bolt-sort-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/bolt-sort");
    const cfg = BOLT_SORT_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `💍 ${cfg.label} Bolt Sort: ${game.state.won ? "all pegs sorted!" : "gave up"} in ${fmt(elapsed)} with ${game.state.moves} moves!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Bolt Sort result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#0891b2",
        filename: "bolt-sort-result.png",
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

  const finished = Boolean(game && runFinished);

  if (finished && game) {
    const cfg = BOLT_SORT_LEVELS[game.difficulty];
    const won = game.state.won;
    const finalScore = boltSortScore(game.difficulty, elapsed, game.state.moves);
    const sortedCount = game.state.pegs.filter((t) => t.length === cfg.capacity && t.every((c) => c === t[0])).length;
    return <main className="mx-auto w-full max-w-lg space-y-4 px-3 py-5 sm:px-6 sm:py-8">
      {showConfetti && <Confetti />}
      <section className={`relative isolate overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-center text-white shadow-xl sm:p-6 ${won ? "from-orange-500 via-amber-500 to-blue-600 shadow-orange-500/20" : "from-slate-600 via-slate-700 to-slate-800 shadow-slate-500/20"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "💍"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/75">{game.dailyDate ? "Daily Bolt Sort" : "Bolt Sort"} {won ? "sorted" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Every peg sorted!" : "Run ended"}</h1>
          <p className="text-sm text-white/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} moves · {sortedCount}/{game.state.pegs.length} pegs clean · Score {finalScore.toLocaleString()}</p>
          {game.dailyDate && <p className="text-sm font-semibold text-white/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-orange-100">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-white">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=bolt-sort")}><Trophy className="h-4 w-4"/> Return to Bolt Sort challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = BOLT_SORT_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-orange-500 bg-orange-50 dark:bg-orange-950/30" : "border-border hover:border-orange-300 hover:bg-orange-50/60 dark:hover:bg-orange-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.colors} colors · {level.pegs} pegs</span>
            </button>;
          })}
        </div>
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/bolt-sort-daily-challenge" hrefFor={(c) => `/bolt-sort?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/bolt-sort-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/bolt-sort")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=bolt-sort")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Moves", value: `${game.state.moves.toLocaleString()}` },
          { icon: LayoutGrid, label: "Score", value: finalScore.toLocaleString() },
          { icon: Zap, label: "Result", value: won ? "Sorted" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-orange-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-orange-200 bg-card p-4 text-center dark:border-orange-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished with {game.state.moves} moves. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? BOLT_SORT_LEVELS[game.difficulty] : null;
  const capacity = cfg?.capacity ?? 4;
  const sortedCount = game ? game.state.pegs.filter((t) => t.length === capacity && t.every((c) => c === t[0])).length : 0;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title="Bolt Sort"
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Sort every color"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId="bolt-sort"
      className="border-orange-200/80 bg-gradient-to-br from-orange-50 via-white to-amber-50 shadow-orange-500/10 dark:border-orange-800/60 dark:from-orange-950/60 dark:via-card dark:to-amber-950/60"
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => setLocation("/bolt-sort?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-orange-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-orange-50 dark:border-orange-800/50 dark:hover:bg-orange-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-orange-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-orange-700 dark:text-orange-300">Resume Bolt Sort</span><span className="block text-xs text-muted-foreground">{BOLT_SORT_LEVELS[saved.difficulty].label} · {saved.state.moves} moves</span></span><span className="text-lg text-orange-600">→</span></button> : null; })()}
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-orange-200/80 bg-gradient-to-br from-white via-orange-50 to-amber-50 p-3 shadow-xl shadow-orange-500/10 dark:border-orange-800/50 dark:from-card dark:via-orange-950/35 dark:to-amber-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-orange-300/25 blur-2xl dark:bg-orange-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-orange-200/70 bg-white/65 px-3 py-3 dark:border-orange-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="bolt-sort" className="h-12 w-12 shrink-0 rounded-xl object-cover bolt-1 bolt-black/5 dark:bolt-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to move?</h2><p className="text-xs leading-relaxed text-muted-foreground">Tap a peg, then tap another to move. Group every color into its own peg to win.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-orange-200/70 bg-white/70 p-1 sm:grid dark:border-orange-800/50 dark:bg-slate-950/30">
                {[0, 1, 2].map((i) => <span key={i} className="grid h-3 w-3 place-items-center"><span className={`h-2.5 w-2.5 rounded-sm ${BOLT_SORT_COLORS[i].bg}`} /></span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-orange-700 dark:text-orange-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = BOLT_SORT_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-orange-200/80 bg-gradient-to-br from-orange-50 to-amber-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-orange-400 hover:shadow-md active:scale-[0.98] dark:border-orange-800/60 dark:from-orange-950/45 dark:to-amber-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-orange-500/10 text-orange-600 group-hover:bg-orange-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.colors} colors · {level.pegs} pegs</span>
                </button>;
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setLocation("/profile?tab=bolt-sort")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-orange-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-orange-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/bolt-sort")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-orange-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-orange-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/bolt-sort-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-orange-100 dark:border-orange-800/40 dark:bg-orange-950/40 dark:hover:bg-orange-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Bolt Sort</span><span className="block text-xs text-muted-foreground">One shared puzzle each day</span></span>
            <span className="text-orange-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"bolt-sort"}
            gameMode={gameMode}
            profileId={profileId}
          />
          <div className="home-info-links flex items-center justify-center gap-4 rounded-xl border border-border bg-card px-3 py-2 sm:gap-6 sm:px-4 sm:py-2.5">
            <button onClick={() => setInfoModal("rules")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><BookOpen className="h-3.5 w-3.5" /> Rules</button>
            <span className="text-border">·</span>
            <button onClick={() => setInfoModal("controls")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Keyboard className="h-3.5 w-3.5" /> Controls</button>
            <span className="text-border">·</span>
            <button onClick={() => setInfoModal("backstory")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Scroll className="h-3.5 w-3.5" /> Backstory</button>
          </div>

          <MobileContentDisclosure
            id="bolt-sort-guidance"
            title="More Bolt Sort guidance"
            className="rounded-2xl border border-orange-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Bolt Sort</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Tap a peg to lift its top bolt, then tap another peg to slide it on.
                  Bolts only slide onto a matching color or an empty peg —
                  your job is to gather each color into a single peg.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Match the top color</h3>
                  <p className="mt-1">You can only move onto a peg whose top layer matches the color you're moving — or an empty peg. Plan which color goes where before you commit.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Use the empty pegs</h3>
                  <p className="mt-1">Empty pegs are precious. Move a blocking color aside, free the peg you need, then move back. Wasting an empty peg early makes puzzles much harder.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Fewer moves, more points</h3>
                  <p className="mt-1">Score rewards clean solves — every move counts. Undo (Z) is free, so experiment freely, but try to see two or three moves ahead.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Daily and duels share a seed</h3>
                  <p className="mt-1">The daily challenge and head-to-head duels deal everyone the identical pegs — pure puzzle skill decides the winner.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

          <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-orange-600" /> Rules</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>Sort the colors — move bolts between pegs until every peg holds a single color.</p>
                <ul className="list-none space-y-2">
                  {[
                    "Choose a difficulty — Easy, Medium, Hard, or Expert.",
                    "Tap a peg to lift its top bolt, then tap another peg to slide it on.",
                    "You can only move onto a matching top color or an empty peg.",
                    "The round ends when every peg is a single color — or when you give up.",
                    "Every puzzle is solvable; undo (Z) and reset (R) are always available.",
                  ].map((rule, index) => (
                    <li key={rule} className="flex gap-2">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-orange-500/10 text-xs font-bold text-orange-700 dark:text-orange-300">{index + 1}</span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
                <p className="pt-1">Points, XP, and 💎 gems scale with the level, solve time, and move efficiency.</p>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-orange-600" /> Controls</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div>
                  <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
                  <div className="space-y-1.5 text-muted-foreground">
                    {[
                      ["Tap a peg", "Lifts its top bolt"],
                      ["Tap another peg", "Slides the bolt on if the color matches or it's empty"],
                      ["Tap the same peg", "Deselects it"],
                      ["Undo button", "Reverses the last move"],
                      ["Reset button", "Restores the starting pegs"],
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
                      ["1 – 8", "Select a peg, then another to move"],
                      ["Z or U", "Undo the last move"],
                      ["R", "Reset the pegs to the start"],
                      ["Esc", "Deselect the current peg"],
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
                <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-orange-600" /> Backstory</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>
                  Bolt Sort is the mobile-era descendant of the classic bolt-sort
                  puzzle that swept puzzle apps in the early 2010s. Its rule
                  is beautifully simple: slide the top bolt of one peg onto another,
                  but only onto a matching color or an empty peg — then sort
                  every color into its own peg.
                </p>
                <p>
                  The constraint is what makes it devilish. A single careless
                  move can trap a color beneath another, and the two spare
                  empty pegs are your only escape route. Experts think in
                  terms of "unblocking" — freeing the colors you need before
                  you need them.
                </p>
                <p>
                  This version deals four board sizes from a gentle 3-color
                  starter to a brain-melting 6-color expert layout, a daily
                  challenge with a shared seed, head-to-head duels, and
                  persistent stats.
                </p>
              </div>
            </DialogContent>
          </Dialog>
        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <div className="mb-2 flex flex-nowrap items-center justify-center gap-1 overflow-x-auto rounded-xl border border-orange-200/80 bg-gradient-to-br from-orange-50 via-white to-amber-100 px-2 py-1.5 dark:border-orange-800/60 dark:from-orange-950/60 dark:via-card dark:to-amber-950/60 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3">
            <GameSoundToggle sounds={sounds} />
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-background px-2 py-1 font-bold tabular-nums sm:px-2.5"><Clock3 className="h-3.5 w-3.5 text-orange-600" />{fmt(elapsed)}</span>
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-background px-2 py-1 font-bold tabular-nums sm:px-2.5"><Move className="h-3.5 w-3.5 text-orange-600" />{game.state.moves} moves</span>
            <span className="hidden shrink-0 items-center gap-1 rounded-full bg-background px-2 py-1 font-bold tabular-nums sm:flex"><CircleDot className="h-3.5 w-3.5 text-orange-600" />{sortedCount}/{cfg?.colors ?? 0} colors sorted</span>
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as BoltSortDifficulty)} className="flex h-8 shrink-0 items-center rounded-lg border border-orange-200 bg-background px-1.5 text-[11px] font-semibold text-foreground outline-none focus:bolt-2 focus:bolt-orange-400 dark:border-orange-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{BOLT_SORT_LEVELS[id].label}</option>)}
              </select>
            ) : (
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-background px-2 py-1 font-bold tabular-nums sm:px-2.5"><LayoutGrid className="h-3.5 w-3.5 text-orange-600" />{cfg?.label}</span>
            )}
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={game.state.history.length === 0 || game.state.won} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-4 w-4" /><span className="hidden sm:inline">Undo</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={resetBoard} aria-label="Reset pegs"><RotateCcw className="h-4 w-4" /><span className="hidden sm:inline">Reset</span></Button>
            {paused && <span className="flex shrink-0 items-center gap-1 rounded-full bg-orange-100 px-2 py-1 font-bold text-orange-700 dark:bg-orange-950/50 dark:text-orange-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((p) => !p)}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)}><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </div>

          {/* Pegs */}
          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="rounded-2xl bg-gradient-to-br from-orange-900 via-slate-900 to-slate-950 p-3 shadow-lg shadow-slate-900/30 sm:p-4">
              <div className="flex items-end justify-center gap-2 sm:gap-3" role="group" aria-label="Bolt pegs">
                {game.state.pegs.map((peg, index) => {
                  const uniform = peg.length === 0 || peg.every((c) => c === peg[0]);
                  const isSelected = selectedPeg === index;
                  const canReceive = selectedPeg !== null && selectedPeg !== index && canMoveBolt(game.state.pegs, capacity, selectedPeg, index);
                  const empty = peg.length === 0;
                  return (
                    <button
                      key={index}
                      type="button"
                      disabled={paused || Boolean(game.state.won)}
                      onClick={() => tapPeg(index)}
                      aria-label={`Peg ${index + 1}${empty ? " (empty)" : `, top color ${peg[peg.length - 1] + 1}`}${uniform && !empty ? ", sorted" : ""}${isSelected ? ", selected" : ""}`}
                      className={`group relative flex w-12 flex-col justify-end px-[3px] pb-[3px] pt-1 transition-all duration-150 sm:w-14 ${
                        isSelected ? "-translate-y-1" : ""
                      } ${paused ? "opacity-80" : ""}`}
                      style={{ height: `${capacity * 34 + 18}px` }}
                    >
                      {/* Selection / drop-target glow behind the bolts */}
                      {(isSelected || canReceive) && (
                        <span
                          className={`absolute inset-x-0 bottom-2 top-8 rounded-full blur-lg transition-colors ${isSelected ? "bg-orange-400/40" : "bg-orange-300/20"}`}
                          aria-hidden="true"
                        />
                      )}
                      {/* Peg rod — fixed full height, hidden behind the bolts */}
                      <span className="absolute left-1/2 top-1 bottom-1 w-2 -translate-x-1/2 rounded-full bg-gradient-to-r from-slate-200/70 via-slate-400/60 to-slate-500/80 shadow-[2px_0_3px_rgba(0,0,0,0.45)]" aria-hidden="true" />
                      {/* Finial knob on top of the pole */}
                      <span className="absolute left-1/2 top-0.5 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-gradient-to-br from-slate-200/90 to-slate-500/90 shadow-[0_1px_2px_rgba(0,0,0,0.5)]" aria-hidden="true" />
                      {/* Bolts, bottom -> top */}
                      <span className="relative flex w-full flex-1 flex-col-reverse justify-start">
                        {Array.from({ length: capacity }, (_, slot) => {
                          // flex-col-reverse: slot 0 renders at the bottom = peg[0].
                          const colorIndex = slot < peg.length ? peg[slot] : null;
                          const isTopItem = colorIndex !== null && slot === peg.length - 1;
                          return (
                            <span key={slot} className="flex flex-1 items-center justify-center">
                              {colorIndex !== null && (
                                <span className={`relative mx-auto block h-[104%] w-[104%] max-w-[60px] transition-transform ${isSelected && isTopItem ? "-translate-y-1 scale-110 brightness-110" : ""}`}>
                                  <svg viewBox="0 0 48 34" className="block h-full w-full overflow-visible" aria-hidden="true">
                                    <defs>
                                      <linearGradient id="bs-shade" x1="0" y1="0" x2="0.7" y2="1">
                                        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
                                        <stop offset="40%" stopColor="#ffffff" stopOpacity="0" />
                                        <stop offset="100%" stopColor="#000000" stopOpacity="0.5" />
                                      </linearGradient>
                                    </defs>
                                    {slot % 2 === 0 ? (
                                      /* Bolt — hex head, colored like an anodized fastener */
                                      <g>
                                        <path d="M44 17 34 27 14 27 4 17 14 7 34 7Z" fill="rgba(2,6,23,0.55)" transform="translate(0 2.5)" />
                                        <path d="M44 17 34 27 14 27 4 17 14 7 34 7Z" fill={BOLT_SORT_COLORS[colorIndex].hex} />
                                        <path d="M44 17 34 27 14 27 4 17 14 7 34 7Z" fill="url(#bs-shade)" />
                                        {/* recessed shaft end */}
                                        <circle cx="24" cy="17" r="5.5" fill="rgba(2,6,23,0.4)" />
                                        <circle cx="24" cy="17" r="5.5" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
                                        {/* top face highlight */}
                                        <path d="M14 8.5 24 4.5 34 8.5" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.6" strokeLinecap="round" />
                                      </g>
                                    ) : (
                                      /* Nut — hexagonal ring, pole shows through the threaded hole */
                                      <g>
                                        <path d="M44 17 34 27 14 27 4 17 14 7 34 7Z" fill="none" stroke="rgba(2,6,23,0.55)" strokeWidth="9" strokeLinejoin="round" transform="translate(0 2.5)" />
                                        <path d="M44 17 34 27 14 27 4 17 14 7 34 7Z" fill="none" stroke={BOLT_SORT_COLORS[colorIndex].hex} strokeWidth="8" strokeLinejoin="round" />
                                        {/* thread detail on the inner edge */}
                                        <path d="M36.5 12.5 29 9 19 9 11.5 12.5 M36.5 21.5 29 25 19 25 11.5 21.5" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="1.3" />
                                        <path d="M14 8.5 24 4.5 34 8.5" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.6" strokeLinecap="round" />
                                      </g>
                                    )}
                                  </svg>
                                  {isSelected && isTopItem && (
                                    <span className="absolute inset-x-1 top-0 h-2 rounded-full bg-white/70 blur-[3px]" aria-hidden="true" />
                                  )}
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </span>
                      {/* Sorted check */}
                      {uniform && !empty && !game.state.won && (
                        <span className="absolute right-0.5 top-4 grid h-4 w-4 place-items-center rounded-full bg-emerald-400/90 text-[9px] font-black text-emerald-950" aria-hidden="true">✓</span>
                      )}
                      {/* Peg number */}
                      <span className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-slate-400">{index + 1}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {selectedPeg !== null
              ? `Peg ${selectedPeg + 1} selected — tap a highlighted peg to move (Esc to cancel)`
              : "Tap a peg, then tap another to move · digits 1-" + game.state.pegs.length + " also work · Z undo · R reset"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} moves, {sortedCount} peg{sortedCount === 1 ? "" : "s"} sorted) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
