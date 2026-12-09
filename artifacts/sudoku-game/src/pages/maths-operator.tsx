import React from "react";
import { useLocation, useSearch } from "wouter";
import { BookOpen, Check, Clock3, Flame, Home, Keyboard, LayoutGrid, Divide, Minus, Plus, RotateCcw, Scroll, Share2, Timer, Trophy, X } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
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
  createMathsOperatorRound, mathsOperatorScore, MATHS_OPERATOR_LEVELS, OPERATOR_SYMBOLS,
  type MathsOperator, type MathsOperatorDifficulty,
} from "@/lib/maths-operator";
import { recordMathsOperatorCompletion } from "@/lib/maths-operator-stats";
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

const SAVE_KEY = "brain-games-maths-operator-session";

type SavedGame = {
  difficulty: MathsOperatorDifficulty;
  seed: number;
  index: number;
  correct: number;
  wrongAttempts: number;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
  /** Hints used this run (free + ad-earned). */
  hintsUsed?: number;
  /** Per-question operators eliminated by hints. */
  eliminated?: MathsOperator[][];
  /** Set when the player ends the round before answering every question. */
  endedEarly?: boolean;
};

type MathsOperatorReward = { points: number; xpEarned: number; gemsEarned: number; correct: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type MathsOperatorChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerCorrect: number | null; challengedCorrect: number | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as SavedGame | null;
    if (!raw || typeof raw.difficulty !== "string" || !MATHS_OPERATOR_LEVELS[raw.difficulty]) return null;
    if (!Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    return {
      ...raw,
      index: Number.isFinite(raw.index) ? Math.max(0, Math.floor(raw.index)) : 0,
      correct: Number.isFinite(raw.correct) ? raw.correct : 0,
      wrongAttempts: Number.isFinite(raw.wrongAttempts) ? raw.wrongAttempts : 0,
      elapsed: Number.isFinite(raw.elapsed) ? raw.elapsed : 0,
      hintsUsed: Number.isFinite(raw.hintsUsed) ? Math.max(0, Math.floor(raw.hintsUsed!)) : 0,
      eliminated: Array.isArray(raw.eliminated)
        ? raw.eliminated.map((e) => (Array.isArray(e) ? e.filter((op): op is MathsOperator => OPERATOR_SYMBOLS.includes(op as MathsOperator)) : []))
        : [],
    };
  } catch { return null; }
}

const OP_ICONS: Record<MathsOperator, typeof Plus> = { "+": Plus, "-": Minus, "×": X, "÷": Divide };

export default function MathsOperatorPage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = (Object.keys(MATHS_OPERATOR_LEVELS) as MathsOperatorDifficulty[]).filter((id) =>
    gameMode === "children" ? MATHS_OPERATOR_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? MATHS_OPERATOR_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ op: MathsOperator; ok: boolean; answer: MathsOperator } | null>(null);
  const [reward, setReward] = React.useState<MathsOperatorReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<MathsOperatorChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const advanceLockRef = React.useRef(false);
  const pendingOkRef = React.useRef(false);
  const advanceTimerRef = React.useRef<number | null>(null);

  const questions = React.useMemo(
    () => (game ? createMathsOperatorRound(game.difficulty, game.seed) : []),
    [game?.difficulty, game?.seed],
  );
  const currentQuestion = game && game.index < questions.length ? questions[game.index] : null;

  usePageMeta({
    title: "Maths Operator Game | Play Brain Games",
    description: "Pick the missing operator — addition, subtraction, multiplication, or division — across four levels. Race the clock and climb the leaderboard.",
    path: "/maths-operator",
  });

  React.useEffect(() => {
    const saved = loadSaved();
    setHasSavedGame(Boolean(saved));
    if (query.get("resume") === "1" && saved) {
      setGame(saved); setElapsed(saved.elapsed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (!game || game.index >= MATHS_OPERATOR_LEVELS[game.difficulty].questions) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [game?.index, game?.difficulty]);

  React.useEffect(() => {
    if (game && game.index < MATHS_OPERATOR_LEVELS[game.difficulty].questions) {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, elapsed })); setHasSavedGame(true); } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed]);

  React.useEffect(() => () => { if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current); }, []);

  // Hint: eliminate wrong operators, keeping at least two choices. On the
  // two-operator Easy level there is nothing to eliminate, so the hint
  // briefly flashes the correct operator instead (does not lock the answer).
  const [peekedOp, setPeekedOp] = React.useState<{ index: number; op: MathsOperator } | null>(null);
  const applyHint = React.useCallback(() => {
    setGame((current) => {
      if (!current || current.index >= questions.length) return current;
      const q = questions[current.index];
      const levelOps = MATHS_OPERATOR_LEVELS[current.difficulty].ops;
      const already = current.eliminated?.[current.index] ?? [];
      const remaining = levelOps.filter((op) => !already.includes(op));
      const wrong = remaining.filter((op) => op !== q.op);
      if (wrong.length === 0) return current;
      // Leave at least two candidates; eliminate the rest (up to 2 per hint).
      const removable = Math.max(0, remaining.length - 2);
      if (removable === 0) {
        setPeekedOp({ index: current.index, op: q.op });
        window.setTimeout(() => setPeekedOp((p) => (p?.index === current.index ? null : p)), 1600);
        sounds.click();
        return { ...current, hintsUsed: (current.hintsUsed ?? 0) + 1 };
      }
      const picks = wrong.sort(() => Math.random() - 0.5).slice(0, Math.min(2, removable, wrong.length));
      const eliminated = [...(current.eliminated ?? [])];
      eliminated[current.index] = [...already, ...picks];
      sounds.click();
      return { ...current, hintsUsed: (current.hintsUsed ?? 0) + 1, eliminated };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions]);

  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);

  const advance = React.useCallback(() => {
    advanceLockRef.current = false;
    setFeedback(null);
    const current = activeGameRef.current;
    if (!current) { pendingOkRef.current = false; return; }
    const ok = pendingOkRef.current;
    pendingOkRef.current = false;
    const updated: SavedGame = {
      ...current,
      index: current.index + 1,
      correct: current.correct + (ok ? 1 : 0),
      wrongAttempts: current.wrongAttempts + (ok ? 0 : 1),
    };
    const total = MATHS_OPERATOR_LEVELS[current.difficulty].questions;
    setGame(updated);
    if (updated.index >= total) {
      sounds.complete();
      setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3200);
      finishRunRef.current?.(updated, elapsedRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const elapsedRef = React.useRef(elapsed);
  elapsedRef.current = elapsed;
  const finishRunRef = React.useRef<((completed: SavedGame, finalElapsed: number) => void) | null>(null);

  const pickOperator = (op: MathsOperator) => {
    if (!game || !currentQuestion || finishedRef.current || advanceLockRef.current) return;
    if ((game.eliminated?.[game.index] ?? []).includes(op)) return;
    const ok = op === currentQuestion.op;
    advanceLockRef.current = true;
    pendingOkRef.current = ok;
    setFeedback({ op, ok, answer: currentQuestion.op });
    if (ok) sounds.note(); else sounds.click();
    advanceTimerRef.current = window.setTimeout(advance, ok ? 450 : 850);
  };

  const completeGame = async (completed: SavedGame, finalElapsed: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setRewardLoading(true);
    setRewardError(null);
    const total = MATHS_OPERATOR_LEVELS[completed.difficulty].questions;
    const won = completed.index >= total;
    const finalScore = mathsOperatorScore(completed.difficulty, finalElapsed, completed.correct, total, completed.wrongAttempts);
    try {
      const pending = pendingGameRef.current;
      let gameId = completed.gameId ?? (pending?.savedAt === completed.savedAt ? await pending.promise : null);
      if (!gameId && profileId && navigator.onLine !== false) {
        const createController = new AbortController();
        const createTimeout = window.setTimeout(() => createController.abort(), 5000);
        try {
          const created = await customFetch<{ id: number }>("/api/maths-operator-games", {
            method: "POST",
            body: JSON.stringify({
              profileId,
              difficulty: completed.difficulty,
              seed: completed.seed,
              ...(completed.dailyDate ? { dailyDate: completed.dailyDate } : {}),
            }),
            signal: createController.signal,
          });
          const createdGameId = created.id;
          gameId = createdGameId;
          setGame((current) => current?.savedAt === completed.savedAt ? { ...current, gameId: createdGameId } : current);
        } finally {
          window.clearTimeout(createTimeout);
        }
      }
      if (!gameId) throw new Error("Game could not be saved");
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 7000);
      let result: MathsOperatorReward;
      try {
        result = await customFetch<MathsOperatorReward>(`/api/maths-operator-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            correct: completed.correct,
            wrongAttempts: completed.wrongAttempts,
            score: finalScore,
            progress: Math.min(1, completed.index / total),
            finished: completed.index >= total,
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
        queryClient.invalidateQueries({ queryKey: [`/api/maths-operator-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["maths-operator-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Maths Operator] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, correct: completed.correct, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const finishRun = (completed: SavedGame, finalElapsed: number) => {
    setRunFinished(true);
    recordMathsOperatorCompletion(profileId, completed.difficulty, MATHS_OPERATOR_LEVELS[completed.difficulty].questions, completed.correct, completed.wrongAttempts, finalElapsed, mathsOperatorScore(completed.difficulty, finalElapsed, completed.correct, MATHS_OPERATOR_LEVELS[completed.difficulty].questions, completed.wrongAttempts), completed.index >= MATHS_OPERATOR_LEVELS[completed.difficulty].questions);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(completed, finalElapsed);
  };
  finishRunRef.current = finishRun;

  const endRunEarly = () => {
    if (!game || finishedRef.current) return;
    const updated = { ...game, endedEarly: true };
    setGame(updated);
    finishRun(updated, elapsed);
  };

  const startGame = (level: MathsOperatorDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      index: 0, correct: 0, wrongAttempts: 0,
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setFeedback(null);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false; advanceLockRef.current = false; pendingOkRef.current = false;
    setLocation(dailyDate
      ? `/maths-operator?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/maths-operator?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/maths-operator?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/maths-operator-games", {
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
    const requestedDifficulty = query.get("difficulty") as MathsOperatorDifficulty | null;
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

  // Keyboard controls: 1-4 or the operator symbols pick an answer.
  React.useEffect(() => {
    if (!game || !currentQuestion) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key;
      let op: MathsOperator | null = null;
      if (key === "+") op = "+";
      else if (key === "-") op = "-";
      else if (key === "*" || key === "x" || key === "X") op = "×";
      else if (key === "/") op = "÷";
      else if (/^[1-4]$/.test(key)) op = OPERATOR_SYMBOLS[Number(key) - 1];
      if (op) { e.preventDefault(); pickOperator(op); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, currentQuestion]);

  React.useEffect(() => {
    if (!game || game.index >= MATHS_OPERATOR_LEVELS[game.difficulty].questions || !game.challengeId) { setChallengeResult(null); return; }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const detail = await customFetch<MathsOperatorChallengeResult>(`/api/maths-operator-challenges/${game.challengeId}`);
        if (cancelled) return;
        setChallengeResult(detail);
        if (detail.status !== "completed") timer = setTimeout(refresh, 5000);
      } catch { if (!cancelled) timer = setTimeout(refresh, 5000); }
    };
    void refresh();
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.index, game?.difficulty, game?.challengeId]);

  const shareResult = async () => {
    if (!game) return;
    const url = appShareUrlForPath("/maths-operator");
    const cfg = MATHS_OPERATOR_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const finalScore = mathsOperatorScore(game.difficulty, elapsed, game.correct, cfg.questions, game.wrongAttempts);
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🧮 ${cfg.label} Maths Operator: ${game.correct}/${cfg.questions} correct in ${fmt(elapsed)}!`,
      `Score ${finalScore.toLocaleString()}`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Maths Operator result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#4f46e5",
        filename: "maths-operator-result.png",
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

  const roundDone = Boolean(game && game.index >= MATHS_OPERATOR_LEVELS[game.difficulty].questions);
  const finished = Boolean(game && (roundDone || game.endedEarly) && runFinished);

  if (finished && game) {
    const cfg = MATHS_OPERATOR_LEVELS[game.difficulty];
    const won = game.index >= cfg.questions;
    const finalScore = mathsOperatorScore(game.difficulty, elapsed, game.correct, cfg.questions, game.wrongAttempts);
    return <main className="mx-auto w-full max-w-lg space-y-4 px-3 py-5 sm:px-6 sm:py-8">
      {showConfetti && <Confetti />}
      <section className={`relative isolate overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-center text-white shadow-xl sm:p-6 ${won ? "from-indigo-500 via-violet-500 to-purple-500 shadow-indigo-500/20" : "from-slate-600 via-slate-700 to-slate-800 shadow-slate-500/20"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🧮"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/75">{game.dailyDate ? "Daily Maths Operator" : "Maths Operator"} {won ? "round complete" : "round finished"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{game.correct}/{cfg.questions} operators found</h1>
          <p className="text-sm text-white/85">{cfg.label} · {fmt(elapsed)} · {game.wrongAttempts} wrong {game.wrongAttempts === 1 ? "answer" : "answers"} · Score {finalScore.toLocaleString()}</p>
          {game.dailyDate && <p className="text-sm font-semibold text-white/90">📅 Today&apos;s shared daily round</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-amber-100">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-white">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=maths-operator")}><Trophy className="h-4 w-4"/> Return to Maths Operator challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = MATHS_OPERATOR_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30" : "border-border hover:border-indigo-300 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.questions} questions · {level.mode === "baby" ? "Kids" : "Adult"}</span>
            </button>;
          })}
        </div>
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/maths-operator-daily-challenge" hrefFor={(c) => `/maths-operator?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/maths-operator-challenge")}><Flame className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/maths-operator")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=maths-operator")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Correct", value: `${game.correct}/${cfg.questions}` },
          { icon: LayoutGrid, label: "Score", value: finalScore.toLocaleString() },
          { icon: X, label: "Wrong answers", value: String(game.wrongAttempts) },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-indigo-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-indigo-200 bg-card p-4 text-center dark:border-indigo-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished with {game.correct}/{cfg.questions} correct. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? MATHS_OPERATOR_LEVELS[game.difficulty] : null;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Maths Operator"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Find the missing operator"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"maths-operator"}
      className="border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-white to-violet-100 shadow-indigo-500/10 dark:border-indigo-800/60 dark:from-indigo-950/60 dark:via-card dark:to-violet-950/60"
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => setLocation("/maths-operator?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-indigo-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-indigo-50 dark:border-indigo-800/50 dark:hover:bg-indigo-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-indigo-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-indigo-700 dark:text-indigo-300">Resume Maths Operator</span><span className="block text-xs text-muted-foreground">{MATHS_OPERATOR_LEVELS[saved.difficulty].label} · {saved.correct} correct</span></span><span className="text-lg text-indigo-600">→</span></button> : null; })()}
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-indigo-200/80 bg-gradient-to-br from-white via-indigo-50 to-violet-50 p-3 shadow-xl shadow-indigo-500/10 dark:border-indigo-800/50 dark:from-card dark:via-indigo-950/35 dark:to-violet-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-violet-300/25 blur-2xl dark:bg-violet-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-indigo-200/70 bg-white/65 px-3 py-3 dark:border-indigo-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="maths-operator" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to solve?</h2><p className="text-xs leading-relaxed text-muted-foreground">Each question shows two numbers and their answer — the operator is missing. Tap +, −, × or ÷ to complete the equation.</p></div>
              <div className="hidden grid-cols-4 gap-1 rounded-lg border border-indigo-200/70 bg-white/70 p-1 sm:grid dark:border-indigo-800/50 dark:bg-slate-950/30">{["+", "−", "×", "÷"].map((v) => <span key={v} className="grid h-5 w-5 place-items-center rounded bg-indigo-100 text-[10px] font-black text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200">{v}</span>)}</div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-indigo-700 dark:text-indigo-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {(Object.keys(MATHS_OPERATOR_LEVELS) as MathsOperatorDifficulty[]).filter((id) => availableDifficulties.includes(id)).map((id) => {
                const level = MATHS_OPERATOR_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-indigo-200/80 bg-gradient-to-br from-indigo-50 to-violet-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md active:scale-[0.98] dark:border-indigo-800/60 dark:from-indigo-950/45 dark:to-violet-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-indigo-500/10 text-indigo-600 group-hover:bg-indigo-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.questions} questions</span>
                </button>;
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setLocation("/profile?tab=maths-operator")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-indigo-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-indigo-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores & accuracy</span></span></button>
            <button onClick={() => setLocation("/leaderboard/maths-operator")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-indigo-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-indigo-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/maths-operator-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-indigo-100 dark:border-indigo-800/40 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Maths Operator</span><span className="block text-xs text-muted-foreground">One shared set of equations for everyone each day</span></span>
            <span className="text-indigo-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"maths-operator"}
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
            id="maths-operator-guidance"
            title="More Maths Operator guidance"
            className="rounded-2xl border border-indigo-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Maths Operator</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Every question hides one operator. Look at the numbers first —
                  a result bigger than both numbers means addition or
                  multiplication; a smaller result means subtraction or
                  division. Then pick the operator that fits.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Estimate before you tap</h3>
                  <p className="mt-1">Quick mental math beats guessing: 8 × 7 is near 56, while 87 − 29 lands near 58. A rough estimate usually eliminates two of the four operators instantly.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Division is the giveaway</h3>
                  <p className="mt-1">If the answer divides the first number evenly with a small second number, it&apos;s ÷. Watch for clean multiples — 72 ÷ 8 = 9 is instant once you spot it.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Speed vs accuracy</h3>
                  <p className="mt-1">Points reward correct answers, fast finishes, and few wrong guesses. One wrong tap costs an attempt but doesn&apos;t end the round — stay calm on the bigger Expert numbers.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Understand your score</h3>
                  <p className="mt-1">Points, XP, and gems scale with the level, your accuracy, completion time, and wrong answers. Daily challenges give everyone the same equations, and head-to-head challenges compare points.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

          <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-indigo-600" /> Rules</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>Find the missing operator in each equation to complete the round.</p>
                <ul className="list-none space-y-2">
                  {[
                    "Choose a difficulty — Easy, Medium, Hard, or Expert.",
                    "Each round has a fixed set of questions showing two numbers and their answer.",
                    "The operator between them is hidden — tap +, −, × or ÷ to pick it.",
                    "One tap per question: a wrong pick reveals the answer and moves on.",
                    "Finish all questions to complete the round — your accuracy, time, and wrong answers set your score.",
                  ].map((rule, index) => (
                    <li key={rule} className="flex gap-2">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-indigo-500/10 text-xs font-bold text-indigo-700 dark:text-indigo-300">{index + 1}</span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
                <p className="pt-1">Points, XP, and 💎 gems scale with the level, accuracy, completion time, and few wrong answers.</p>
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
                      ["Tap an operator button", "Answers the current question"],
                      ["End round button", "Finishes early — progress points only, no XP/gems or achievements"],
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
                      ["+  −  *  /", "Pick that operator"],
                      ["1 – 4", "Pick operators left to right, top to bottom"],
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
                  Missing-operator puzzles are a classroom classic — the kind
                  of quick mental workout that appears in textbooks and
                  brain-teaser books alike. Hide one symbol and the equation
                  becomes a small mystery: which operation turns these two
                  numbers into that answer?
                </p>
                <p>
                  The skill being trained is number sense — the ability to
                  estimate magnitudes and recognize which operation plausibly
                  produces a given result, long before you compute anything
                  exactly.
                </p>
                <p>
                  This version adds four difficulty levels from single-digit
                  addition and subtraction up to multi-digit division, daily
                  challenges where everyone gets the same equations,
                  head-to-head duels, and persistent stats.
                </p>
              </div>
            </DialogContent>
          </Dialog>
        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <div className="mb-2 flex flex-nowrap items-center gap-1 overflow-x-auto justify-center rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-white to-violet-100 px-2 py-1.5 dark:border-indigo-800/60 dark:from-indigo-950/60 dark:via-card dark:to-violet-950/60 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3">
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as MathsOperatorDifficulty)} className="flex h-8 shrink-0 items-center rounded-lg border border-indigo-200 bg-background px-1.5 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-indigo-400 dark:border-indigo-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{MATHS_OPERATOR_LEVELS[id].label}</option>)}
              </select>
            ) : null}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)}><X className="h-4 w-4"/> <span className="hidden sm:inline">End round</span></Button>
          </div>

          {/* Progress dots */}
          <div className="mb-3 flex items-center gap-1.5 px-1" aria-label="Round progress">
            {Array.from({ length: cfg?.questions ?? 0 }).map((_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < game.correct ? "bg-indigo-500" : i === game.index && !roundDone ? "bg-indigo-300 animate-pulse" : "bg-muted"}`} />
            ))}
          </div>

          <div className="mx-auto w-full max-w-[560px] space-y-4 rounded-2xl bg-gradient-to-br from-indigo-300 via-violet-300 to-purple-300 p-1.5 shadow-lg shadow-indigo-500/15 dark:from-indigo-800 dark:via-violet-800 dark:to-purple-800">
            <div className="rounded-xl border border-white/70 bg-white/90 p-4 dark:border-slate-700 dark:bg-slate-950/80 sm:p-6">
              <p className="text-center text-[10px] font-bold uppercase tracking-[.2em] text-indigo-700 dark:text-indigo-300">Question {Math.min(game.index + 1, cfg?.questions ?? 0)} of {cfg?.questions}</p>

              {currentQuestion && <div className="mt-4">
                {/* Equation */}
                <div className="flex items-center justify-center gap-2 sm:gap-3" aria-label="Equation">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-indigo-200 bg-indigo-50 text-2xl font-black tabular-nums text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-100 sm:h-16 sm:w-16 sm:text-3xl">{currentQuestion.a}</span>
                  <span className={`grid h-12 w-12 place-items-center rounded-xl border-2 text-2xl font-black sm:h-14 sm:w-14 sm:text-3xl ${feedback ? (feedback.ok ? "border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300" : "border-red-400 bg-red-50 text-red-600 dark:border-red-600 dark:bg-red-950/60 dark:text-red-300") : "border-dashed border-indigo-300 bg-indigo-50/60 text-indigo-400 dark:border-indigo-700 dark:bg-indigo-950/40"}`}>
                    {feedback && !feedback.ok ? feedback.answer : feedback?.ok ? feedback.op : "?"}
                  </span>
                  <span className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-indigo-200 bg-indigo-50 text-2xl font-black tabular-nums text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-100 sm:h-16 sm:w-16 sm:text-3xl">{currentQuestion.b}</span>
                  <span className="text-2xl font-black text-indigo-400 sm:text-3xl">=</span>
                  <span className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-emerald-300 bg-emerald-50 text-2xl font-black tabular-nums text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200 sm:h-16 sm:w-16 sm:text-3xl">{currentQuestion.answer}</span>
                </div>

                {/* Operator choices */}
                <div className="mt-6 flex items-stretch justify-center gap-2.5 sm:gap-4" role="group" aria-label="Choose the operator">
                  {OPERATOR_SYMBOLS.filter((op) => MATHS_OPERATOR_LEVELS[game.difficulty].ops.includes(op)).map((op, i) => {
                    const Icon = OP_ICONS[op];
                    const isFeedback = feedback !== null;
                    const eliminatedOp = (game.eliminated?.[game.index] ?? []).includes(op);
                    const isPeek = peekedOp?.index === game.index && peekedOp.op === op && feedback === null;
                    const state = eliminatedOp ? "eliminated"
                      : feedback?.op === op ? (feedback.ok ? "correct" : "wrong")
                      : feedback && !feedback.ok && feedback.answer === op ? "answer" : "idle";
                    return (
                      <button
                        key={op}
                        type="button"
                        disabled={isFeedback || eliminatedOp}
                        onClick={() => pickOperator(op)}
                        className={`group relative flex h-[4.25rem] w-[4.25rem] flex-col items-center justify-center gap-1 rounded-2xl border-2 transition active:scale-95 sm:h-24 sm:w-24 ${
                          state === "correct" ? "border-emerald-500 bg-emerald-500 text-white shadow-lg shadow-emerald-500/30" :
                          state === "wrong" ? "border-red-400 bg-red-50 text-red-500 dark:border-red-600 dark:bg-red-950/50" :
                          state === "answer" ? "border-emerald-400 bg-emerald-50 text-emerald-600 dark:border-emerald-600 dark:bg-emerald-950/50" :
                          state === "eliminated" ? "border-border bg-muted/40 text-muted-foreground/50 opacity-50" :
                          isPeek ? "border-amber-400 bg-amber-50 text-amber-700 shadow-lg shadow-amber-300/50 dark:border-amber-500 dark:bg-amber-950/50 dark:text-amber-300" :
                          "border-indigo-200 bg-gradient-to-b from-white to-indigo-50/60 text-indigo-700 shadow-md shadow-indigo-200/40 hover:-translate-y-1 hover:border-indigo-400 hover:from-indigo-50 hover:to-indigo-100 hover:shadow-lg hover:shadow-indigo-300/50 dark:border-indigo-800 dark:from-slate-900 dark:to-indigo-950/40 dark:text-indigo-300 dark:hover:from-indigo-950 dark:hover:to-indigo-900"
                        }`}
                      >
                        <Icon className={`h-7 w-7 sm:h-9 sm:w-9 ${state === "idle" ? "transition-transform group-hover:scale-110" : ""}`} />
                        <span className="text-[10px] font-bold uppercase tracking-wide opacity-70">{["plus", "minus", "times", "divide"][i]}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-4 text-center text-[11px] text-muted-foreground">Tap an operator or press + − * / · number keys also work</p>
              </div>}
            </div>
          </div>

          <GameStatsBar
            accent="indigo"
            className="mx-auto mt-2 w-full max-w-[560px] flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "correct", icon: Check, value: `${game.correct}/${cfg?.questions}`, suffix: "correct" },
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "wrong", icon: X, value: game.wrongAttempts, suffix: "wrong", title: `${game.wrongAttempts} wrong attempt${game.wrongAttempts === 1 ? "" : "s"}` },
            ]}
          />

          <div className="mt-3 hidden flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground sm:flex">
            <span>{cfg?.questions} questions · accuracy, speed, and few wrong answers score highest</span>
          </div>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this round?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.correct ?? 0}/{cfg?.questions ?? 0} correct) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End round</Button>
        </div>
      </DialogContent>
    </Dialog>

  </main>;
}
