import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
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
  createPyramidGame, parsePyramidGame, pyramidScore, serializePyramidGame,
  undoPyramidMove,
  drawPyramidStock, recyclePyramidWaste,
  removePyramidPair, removePyramidKing, removeWasteWithPyramid, discardWasteKing,
  pyramidExposed, pyramidIndex,
  isRedCard,
  cardRank, cardSuit, RANK_LABELS, SUIT_SYMBOLS,
  pyramidProgress, suggestPyramidHint, pyramidValue,
  PYRAMID_LEVELS, PYRAMID_DIFFICULTIES,
  type PyramidDifficulty, type PyramidGameState,
} from "@/lib/pyramid";
import { recordPyramidCompletion } from "@/lib/pyramid-stats";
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

const SAVE_KEY = "brain-games-pyramid-session";

type PyramidReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type PyramidChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: PyramidDifficulty;
  seed: number;
  state: PyramidGameState;
  elapsed: number;
  savedAt: number;
  gameId?: number;
  dailyDate?: string;
  challengeId?: number;
  hintsUsed?: number;
};

function loadSaved(): SavedGame | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as (Omit<SavedGame, "state"> & { state?: unknown }) | null;
    if (!raw || typeof raw.difficulty !== "string" || !PYRAMID_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parsePyramidGame(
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
      hintsUsed: Number.isFinite(raw.hintsUsed) ? Math.max(0, Math.floor(raw.hintsUsed as number)) : 0,
    };
  } catch { return null; }
}

/** Which card is currently picked up (click-to-move selection). */
type Selection =
  | { kind: "pyramid"; index: number }
  | { kind: "waste" }
  | null;

function sameSelection(a: Selection, b: Selection): boolean {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === "pyramid" && b.kind === "pyramid") return a.index === b.index;
  return true;
}

/** A playing card face. `faceDown` renders the card back. */
function PlayingCard({ card, faceDown = false, selected = false, hinted = false, dimmed = false, onClick, label }: {
  card: number;
  faceDown?: boolean;
  selected?: boolean;
  hinted?: boolean;
  dimmed?: boolean | "soft";
  onClick?: () => void;
  label?: string;
}) {
  const red = isRedCard(card);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`relative shrink-0 select-none rounded-[4px] border text-left transition-all duration-100 ${
        faceDown
          ? "border-slate-500/60 bg-[repeating-linear-gradient(45deg,#1e3a8a_0_3px,#1d4ed8_3px_6px)] shadow-sm"
          : dimmed === "soft"
            ? `bg-slate-200 shadow-sm ${red ? "text-red-400" : "text-slate-500"}`
            : `bg-white shadow-sm ${red ? "text-red-600" : "text-slate-800"}`
      } ${selected ? "-translate-y-1 ring-2 ring-amber-400 shadow-lg z-10" : ""} ${hinted ? "ring-2 ring-amber-300 animate-pulse z-10" : ""} ${dimmed === true ? "brightness-[0.72] saturate-[0.85]" : ""} ${dimmed === "soft" ? "brightness-[0.85]" : ""}`}
      style={{ width: "var(--card-w)", aspectRatio: "5 / 7" }}
    >
      {!faceDown && (
        <span className="absolute inset-0">
          <span className="absolute left-[6%] top-[4%] flex flex-col items-center leading-none">
            <span className="text-[clamp(9px,2.6vw,13px)] font-black">{RANK_LABELS[cardRank(card)]}</span>
            <span className="text-[clamp(8px,2.2vw,11px)]">{SUIT_SYMBOLS[cardSuit(card)]}</span>
          </span>
          <span className="absolute inset-0 grid place-items-center text-[clamp(14px,4vw,22px)]">{SUIT_SYMBOLS[cardSuit(card)]}</span>
          <span className="absolute bottom-[4%] right-[6%] rotate-180 flex flex-col items-center leading-none">
            <span className="text-[clamp(9px,2.6vw,13px)] font-black">{RANK_LABELS[cardRank(card)]}</span>
            <span className="text-[clamp(8px,2.2vw,11px)]">{SUIT_SYMBOLS[cardSuit(card)]}</span>
          </span>
        </span>
      )}
    </button>
  );
}

/** Empty slot shown where a card could go (stock, foundations). */
function CardSlot({ children, label, onClick, active = false }: { children?: React.ReactNode; label: string; onClick?: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`grid shrink-0 place-items-center rounded-[4px] border-2 border-dashed transition ${
        active ? "border-amber-400 bg-amber-50/60 dark:bg-amber-950/30" : "border-slate-400/40 bg-slate-700/30"
      }`}
      style={{ width: "var(--card-w)", aspectRatio: "5 / 7" }}
    >
      {children}
    </button>
  );
}

export default function PyramidPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = PYRAMID_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? PYRAMID_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? PYRAMID_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<PyramidReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<PyramidChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [selection, setSelection] = React.useState<Selection>(null);
  const [hintFlash, setHintFlash] = React.useState<{ selection: Selection; label: string } | null>(null);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<PyramidGameState | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  const hintTimerRef = React.useRef<number | null>(null);

  usePageMeta({
    title: "Pyramid Game | Play Brain Games",
    description: "Pyramid Solitaire — pair exposed cards that add to 13 and clear the pyramid. Four stock-pass difficulties, daily challenges, and duels.",
    path: "/pyramid",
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

  // Persist the live game.
  React.useEffect(() => {
    if (game && !runFinished) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializePyramidGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
  }, []);

  const finishRound = React.useCallback((finalState: PyramidGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = pyramidScore(finalState);
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setSelection(null);
    setHintFlash(null);
    if (won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.complete();
    } else {
      sounds.gameover();
    }
    recordPyramidCompletion(profileId, current.difficulty, PYRAMID_LEVELS[current.difficulty].maxPasses, finalState.moves, elapsedRef.current, score, won);
    localStorage.removeItem(SAVE_KEY);
    setHasSavedGame(false);
    void completeGame(updated, elapsedRef.current, score, won);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const endRunEarly = () => {
    if (!game || finishedRef.current) return;
    setEndConfirm(false);
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    winTimerRef.current = null;
    const current = stateRef.current;
    if (current) finishRound(current);
  };

  /** Apply a state transition produced by an engine move function. */
  const applyMove = (next: PyramidGameState | null) => {
    if (!next) return false;
    sounds.click();
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    setSelection(null);
    if (next.won) {
      sounds.note();
      winTimerRef.current = window.setTimeout(() => finishRound(next), 900);
    }
    return true;
  };

  /** Tap an exposed pyramid card — select it, or pair/remove it. */
  const tapPyramidCard = (index: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    setStarted(true);
    if (current.removed[index] || !pyramidExposed(current, index)) return;
    if (!selection) {
      // Kings remove solo on a single tap — no need to select first.
      if (pyramidValue(current.pyramid[index]) === 13) {
        applyMove(removePyramidKing(current, index));
        return;
      }
      const sel: Selection = { kind: "pyramid", index };
      setSelection(sameSelection(selection, sel) ? null : sel);
      return;
    }
    if (selection.kind === "pyramid") {
      if (selection.index === index) {
        // Second tap on a lone King removes it solo; otherwise deselect.
        if (pyramidValue(current.pyramid[index]) === 13) {
          applyMove(removePyramidKing(current, index));
        } else {
          setSelection(null);
        }
        return;
      }
      // Try pairing the two pyramid cards; fall back to removing a King solo.
      let next = removePyramidPair(current, selection.index, index);
      if (!next) {
        const selCard = current.pyramid[selection.index];
        const tapCard = current.pyramid[index];
        if (pyramidValue(selCard) === 13) next = removePyramidKing(current, selection.index);
        else if (pyramidValue(tapCard) === 13) next = removePyramidKing(current, index);
      }
      if (!applyMove(next)) {
        const sel: Selection = { kind: "pyramid", index };
        setSelection(sameSelection(selection, sel) ? null : sel);
      }
      return;
    }
    // Waste selected → pair waste top with this pyramid card.
    const next = removeWasteWithPyramid(current, index);
    if (!applyMove(next)) {
      const sel: Selection = { kind: "pyramid", index };
      setSelection(sameSelection(selection, sel) ? null : sel);
    }
  };

  /** Tap the waste pile — select it, discard a King, or pair with selection. */
  const tapWaste = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || current.waste.length === 0) return;
    setStarted(true);
    if (!selection) {
      const sel: Selection = { kind: "waste" };
      setSelection(sel);
      return;
    }
    if (selection.kind === "waste") {
      // Tapping the waste again discards a King solo.
      applyMove(discardWasteKing(current));
      return;
    }
    if (selection.kind === "pyramid") {
      const next = removeWasteWithPyramid(current, selection.index);
      if (!applyMove(next)) setSelection(null);
    }
  };

  /** Stock button: draw one card, or recycle the waste when stock is empty. */
  const tapStock = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    setStarted(true);
    const next = current.stock.length > 0 ? drawPyramidStock(current) : recyclePyramidWaste(current);
    if (!applyMove(next)) setSelection(null);
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || current.history.length === 0) return;
    sounds.click();
    const next = undoPyramidMove(current);
    if (!next) return;
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    setSelection(null);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    sounds.click();
    const fresh = createPyramidGame(current.difficulty, current.seed);
    stateRef.current = fresh;
    setSelection(null);
    setHintFlash(null);
    setGame((g) => g ? { ...g, state: fresh } : g);
  };

  // Hint: applies the engine's suggested move, then flashes what happened.
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    const hint = suggestPyramidHint(current);
    if (!hint) return;
    let next: PyramidGameState | null = null;
    let label = "";
    let sel: Selection = null;
    switch (hint.type) {
      case "draw": next = drawPyramidStock(current); label = "Draw from stock"; break;
      case "recycle": next = recyclePyramidWaste(current); label = "Recycle the waste"; break;
      case "pair": next = removePyramidPair(current, hint.a, hint.b); label = "Pair two pyramid cards"; sel = { kind: "pyramid", index: hint.a }; break;
      case "king": next = removePyramidKing(current, hint.index); label = "Remove the King"; sel = { kind: "pyramid", index: hint.index }; break;
      case "waste-pair": next = removeWasteWithPyramid(current, hint.index); label = "Pair waste with pyramid"; sel = { kind: "waste" }; break;
      case "waste-king": next = discardWasteKing(current); label = "Discard the waste King"; sel = { kind: "waste" }; break;
    }
    if (!next) return;
    sounds.click();
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g);
    setSelection(null);
    setHintFlash({ selection: sel, label });
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintFlash(null), 1600);
    if (next.won) {
      sounds.note();
      winTimerRef.current = window.setTimeout(() => finishRound(next), 900);
    }
  }, [game, runFinished, paused, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);
  React.useEffect(() => () => { if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current); }, []);

  // Keyboard controls: Z or U undo, R reset.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!game || runFinished) return;
      const key = event.key.toLowerCase();
      if (key === "z" || key === "u") {
        undoMove();
      } else if (key === "r") {
        resetBoard();
      } else if (key === "escape") {
        setSelection(null); setHintFlash(null);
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
          const created = await customFetch<{ id: number }>("/api/pyramid-games", {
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
      let result: PyramidReward;
      try {
        result = await customFetch<PyramidReward>(`/api/pyramid-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: pyramidProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/pyramid-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["pyramid-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Pyramid] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: PyramidDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createPyramidGame(level, boardSeed),
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    winTimerRef.current = null;
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false); setSelection(null); setHintFlash(null);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/pyramid?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/pyramid?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/pyramid?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/pyramid-games", {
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
    const requestedDifficulty = query.get("difficulty") as PyramidDifficulty | null;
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
        const detail = await customFetch<PyramidChallengeResult>(`/api/pyramid-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/pyramid");
    const cfg = PYRAMID_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🃏 ${cfg.label} Pyramid: ${game.state.won ? "won" : "gave up"} in ${fmt(elapsed)} with a score of ${pyramidScore(game.state).toLocaleString()}!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Pyramid result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#d97706",
        filename: "pyramid-result.png",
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
    const cfg = PYRAMID_LEVELS[game.difficulty];
    const won = game.state.won;
    const cardsDown = game.state.removed.filter(Boolean).length;
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🔺"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Pyramid" : "Pyramid"} {won ? "won" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Pyramid cleared!" : "Run ended"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} moves · {cardsDown}/28 cleared</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily deal</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=pyramid")}><Trophy className="h-4 w-4"/> Return to Pyramid challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = PYRAMID_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-amber-500 bg-amber-50 dark:bg-amber-950/30" : "border-border hover:border-amber-300 hover:bg-amber-50/60 dark:hover:bg-amber-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.maxPasses === -1 ? "Unlimited passes" : `${level.maxPasses} pass${level.maxPasses === 1 ? "" : "es"}`}</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/pyramid-daily-challenge" hrefFor={(c) => `/pyramid?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/pyramid-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/pyramid")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=pyramid")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Moves", value: `${game.state.moves.toLocaleString()}` },
          { icon: Zap, label: "Result", value: won ? "Won" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-amber-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-amber-200 bg-card p-4 text-center dark:border-amber-800" aria-live="polite">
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

  const cfg = game ? PYRAMID_LEVELS[game.difficulty] : null;
  const state = game?.state ?? null;
  const cardsDown = state ? state.removed.filter(Boolean).length : 0;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Pyramid"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Clear all 28 pyramid cards"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"pyramid"}
      className="border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-amber-50 shadow-amber-500/10 dark:border-amber-800/60 dark:from-amber-950/60 dark:via-card dark:to-amber-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className="grid gap-4 sm:gap-5">
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/pyramid?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-amber-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-amber-50 dark:border-amber-800/50 dark:hover:bg-amber-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-amber-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-amber-700 dark:text-amber-300">Resume Pyramid</span><span className="block text-xs text-muted-foreground">{PYRAMID_LEVELS[saved.difficulty].label} · {saved.state.moves} moves</span></span><span className="text-lg text-amber-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-amber-200/80 bg-gradient-to-br from-white via-amber-50 to-amber-50 p-3 shadow-xl shadow-amber-500/10 dark:border-amber-800/50 dark:from-card dark:via-amber-950/35 dark:to-amber-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-amber-300/25 blur-2xl dark:bg-amber-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-amber-200/70 bg-white/65 px-3 py-3 dark:border-amber-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="pyramid" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to play?</h2><p className="text-xs leading-relaxed text-muted-foreground">Click two exposed cards that add up to 13 — or pair the waste card with a pyramid card. Kings come off alone. Clear all 28 cards to win.</p></div>
              <div className="flex items-center gap-1 rounded-lg border border-amber-200/70 bg-white/70 p-1.5 dark:border-amber-800/50 dark:bg-slate-950/30">
                {["A", "K"].map((r) => <span key={r} className="grid h-6 w-5 place-items-center rounded bg-white text-[11px] font-black text-amber-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-amber-300 dark:ring-slate-600">{r}</span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = PYRAMID_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-amber-200/80 bg-gradient-to-br from-amber-50 to-amber-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md active:scale-[0.98] dark:border-amber-800/60 dark:from-amber-950/45 dark:to-amber-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-amber-500/10 text-amber-600 group-hover:bg-amber-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.maxPasses === -1 ? "Unlimited" : `${level.maxPasses} pass${level.maxPasses === 1 ? "" : "es"}`}</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=pyramid")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-amber-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-amber-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/pyramid")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-amber-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-amber-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/pyramid-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-amber-100 dark:border-amber-800/40 dark:bg-amber-950/40 dark:hover:bg-amber-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Pyramid</span><span className="block text-xs text-muted-foreground">One shared deal each day</span></span>
            <span className="text-amber-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"pyramid"}
            gameMode={gameMode}
            profileId={profileId}
          />
          <div className="home-info-links flex items-center justify-center gap-4 lg:gap-3 rounded-xl border border-border bg-card px-3 py-2 sm:gap-6 sm:px-4 sm:py-2.5">
            <button onClick={() => setInfoModal("rules")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><BookOpen className="h-3.5 w-3.5" /> Rules</button>
            <span className="text-border">·</span>
            <button onClick={() => setInfoModal("controls")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Keyboard className="h-3.5 w-3.5" /> Controls</button>
            <span className="text-border">·</span>
            <button onClick={() => setInfoModal("backstory")} className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"><Scroll className="h-3.5 w-3.5" /> Backstory</button>
          </div>

          </div>
          </div>
          <MobileContentDisclosure
            id="pyramid-guidance"
            title="More Pyramid guidance"
            className="rounded-2xl border border-amber-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Pyramid</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  All 28 pyramid cards are face-up — the puzzle is which pairs
                  to remove and when to dip into the stock. Two exposed cards
                  whose values add to 13 come off together; Kings come off
                  alone. Clear the whole pyramid to win.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Work from the bottom up</h3>
                  <p className="mt-1">Only the bottom row and uncovered cards can be played. Removing bottom-row pairs is what unlocks the rows above — think of the pyramid as a lock you open from the base.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">The stock is your clock</h3>
                  <p className="mt-1">Only 24 stock cards exist, and each pass through them costs one of your limited flips. Pair pyramid cards eagerly so you need fewer stock cards overall.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Kings are free removals</h3>
                  <p className="mt-1">A King needs no partner — exposed Kings should almost always come off immediately, since every removed card can uncover new plays above it.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Save flexible cards for the waste</h3>
                  <p className="mt-1">The waste top pairs with any exposed card summing to 13. When choosing between two pyramid pairs, keep the card that matches more waste possibilities.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <GameActionBar placement="primary" className="mb-2 border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-amber-100 dark:border-amber-800/60 dark:from-amber-950/60 dark:via-card dark:to-amber-950/60 text-xs">

            {paused && !state?.won && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={Boolean(state?.won)} onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>

            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" disabled={state?.history.length === 0 || state?.won} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-3.5 w-3.5" /><span className="hidden sm:inline">Undo</span></Button>
          </GameActionBar>

          {/* Felt board */}
          <div className="relative mx-auto w-full max-w-[720px] lg:max-w-[800px]">
            <div
              className="overflow-x-auto rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-900 to-emerald-950 p-2.5 shadow-lg shadow-emerald-950/30 sm:p-4"
              style={{ "--card-w": "clamp(28px, min(9vw, 11dvh), 70px)" } as React.CSSProperties}
            >
              {state && cfg ? (
                <div className="relative mx-auto w-full lg:min-h-[58dvh]" style={{ maxWidth: "calc(7 * var(--card-w) + 6 * 6px + 24px)" }}>
                  {/* Pairing hint — shows what the selected card needs (top-left). */}
                  {(() => {
                    if (!selection || state.won || paused) return null;
                    const selCard = selection.kind === "pyramid"
                      ? state.pyramid[selection.index]
                      : selection.kind === "waste" && state.waste.length
                        ? state.waste[state.waste.length - 1]
                        : null;
                    if (selCard === null || selCard === undefined) return null;
                    const v = pyramidValue(selCard);
                    const selRed = isRedCard(selCard);
                    const selRank = RANK_LABELS[cardRank(selCard)];
                    const selSuit = SUIT_SYMBOLS[cardSuit(selCard)];
                    const partner = v === 13 ? null : RANK_LABELS[12 - v];
                    const miniTile = "grid h-7 w-5 shrink-0 place-items-center rounded-[3px] border border-slate-300/70 bg-white shadow-sm";
                    return (
                      <div className="pointer-events-none absolute left-0 top-0 z-10 flex origin-top-left scale-[0.85] items-center gap-1 rounded-xl border border-amber-300/50 bg-emerald-950/85 px-1.5 py-1 shadow">
                        {/* Selected card — real face */}
                        <span className={`${miniTile} ${selRed ? "text-red-600" : "text-slate-800"}`}>
                          <span className="flex flex-col items-center leading-none">
                            <span className="text-[9px] font-black">{selRank}</span>
                            <span className="text-[8px]">{selSuit}</span>
                          </span>
                        </span>
                        <span className="text-[10px] font-black text-amber-300">+</span>
                        {partner ? (
                          <>
                            {/* Needed rank — any suit works, so show all four pips */}
                            <span className={`${miniTile} text-slate-800`}>
                              <span className="flex flex-col items-center leading-none">
                                <span className="text-[9px] font-black">{partner}</span>
                                <span className="grid grid-cols-2 text-[5px] leading-none text-slate-500">
                                  <span>♥</span><span>♦</span><span>♣</span><span>♠</span>
                                </span>
                              </span>
                            </span>
                            <span className="text-[9px] font-black text-emerald-300/80">=13</span>
                          </>
                        ) : (
                          <span className="text-[9px] font-bold text-amber-200">removes alone</span>
                        )}
                      </div>
                    );
                  })()}
                  {/* Top row: stock + waste */}
                  <div className="mb-4 flex items-start justify-center gap-4 sm:gap-8">
                    {/* Stock — click to draw; flips waste when empty */}
                    <button
                      type="button"
                      onClick={tapStock}
                      disabled={state.won || paused || (state.stock.length === 0 && state.waste.length === 0)}
                      aria-label={state.stock.length > 0 ? `Stock — ${state.stock.length} cards left, click to draw` : `Recycle waste — ${state.passesLeft === -1 ? "unlimited" : state.passesLeft} passes left`}
                      className="relative grid place-items-center rounded-[4px] border-2 border-dashed border-slate-400/40 bg-slate-700/30 transition hover:border-amber-400/70 disabled:opacity-50"
                      style={{ width: "var(--card-w)", aspectRatio: "5 / 7" }}
                    >
                      {state.stock.length > 0 ? (
                        <div className="absolute inset-0 rounded-[4px] border border-slate-500/60 bg-[repeating-linear-gradient(45deg,#1e3a8a_0_3px,#1d4ed8_3px_6px)]" />
                      ) : null}
                      <span className="relative z-10 text-[10px] font-bold text-slate-300">
                        {state.stock.length > 0 ? state.stock.length : "↻"}
                      </span>
                      {state.stock.length === 0 && state.waste.length > 0 && (
                        <span className="absolute -bottom-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-black text-white">
                          {state.passesLeft === -1 ? "∞" : state.passesLeft} pass{state.passesLeft === 1 ? "" : "es"}
                        </span>
                      )}
                    </button>
                    {/* Waste — top card is playable */}
                    <div className="relative">
                      {(() => {
                        const top = state.waste.length ? state.waste[state.waste.length - 1] : null;
                        const selHere = selection?.kind === "waste";
                        const hintedHere = hintFlash?.selection?.kind === "waste";
                        return top === null ? (
                          <CardSlot label="Waste — empty" active={false}>
                            <span className="text-[9px] font-bold text-slate-400">WASTE</span>
                          </CardSlot>
                        ) : (
                          <PlayingCard
                            card={top}
                            selected={selHere}
                            hinted={hintedHere}
                            dimmed={paused || Boolean(state.won) || (selection !== null && selection.kind !== "waste")}
                            onClick={tapWaste}
                            label={`Waste top: ${RANK_LABELS[cardRank(top)]}${SUIT_SYMBOLS[cardSuit(top)]} — ${state.waste.length} card${state.waste.length === 1 ? "" : "s"} drawn`}
                          />
                        );
                      })()}
                      {state.waste.length > 1 && (
                        <span className="absolute -bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-slate-700 px-1.5 py-0.5 text-[9px] font-black text-white">
                          {state.waste.length}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pyramid — 7 rows, apex on top */}
                  <div className="flex flex-col items-center" role="grid" aria-label="Pyramid">
                    {Array.from({ length: 7 }, (_, row) => (
                      <div
                        key={`row-${row}`}
                        className="flex justify-center"
                        style={{
                          gap: "6px",
                          ...(row === 0 ? {} : { marginTop: "calc(var(--card-w) * -0.52)" }),
                        }}
                        role="row"
                      >
                        {Array.from({ length: row + 1 }, (_, pos) => {
                          const index = pyramidIndex(row, pos);
                          const card = state.pyramid[index];
                          const removed = state.removed[index];
                          const exposed = pyramidExposed(state, index);
                          const selHere = selection?.kind === "pyramid" && selection.index === index;
                          const hintedHere = hintFlash?.selection?.kind === "pyramid" && hintFlash.selection.index === index;
                          return removed ? (
                            <div
                              key={index}
                              className="rounded-[4px] border border-dashed border-white/25 bg-white/10"
                              style={{ width: "var(--card-w)", aspectRatio: "5 / 7", opacity: 0.6 }}
                              aria-hidden="true"
                            />
                          ) : (
                            <PlayingCard
                              key={index}
                              card={card}
                              selected={selHere}
                              hinted={hintedHere}
                              dimmed={paused || Boolean(state.won) || (selection !== null && !selHere && selection.kind !== "waste") ? true : !exposed ? "soft" : false}
                              onClick={() => tapPyramidCard(index)}
                              label={`Pyramid row ${row + 1} card ${pos + 1}: ${RANK_LABELS[cardRank(card)]}${SUIT_SYMBOLS[cardSuit(card)]}${exposed ? "" : " (covered)"}`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          <GameStatsBar
            accent="amber"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: state?.moves ?? 0, suffix: "moves" },

              { key: "found", icon: LayoutGrid, value: `${cardsDown}/28`, suffix: "cleared" },
            ]}
          >

            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" onClick={resetBoard} aria-label="Redeal"><RotateCcw className="h-3.5 w-3.5" /> Redeal</Button>

            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as PyramidDifficulty)} className="h-8 shrink-0 rounded-lg border border-amber-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-amber-400 dark:border-amber-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{PYRAMID_LEVELS[id].label}</option>)}
              </select>
            ) : null}

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>

          <p className="mt-1 text-center text-[11px] text-muted-foreground">
            {hintFlash
              ? `Hint: ${hintFlash.label}`
              : selection
                ? selection.kind === "waste"
                  ? "Now click an exposed pyramid card — Esc to cancel"
                  : "Now click a second card to pair — Esc to cancel"
                : "Click two cards adding to 13 · Z undo · R redeal"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} moves, {cardsDown}/28 cleared, score {game ? pyramidScore(game.state) : 0}) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="end-run-actions flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-amber-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Pyramid Solitaire — one deck: 28 cards in a pyramid, 24 in the stock.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — it sets how many times you can flip the stock back over.",
              "Click two exposed pyramid cards whose values add to 13 (A=1 … Q=12) to remove them.",
              "Kings are removed alone — no partner needed.",
              "A card is exposed when nothing covers it: the bottom row always is, and removing the two cards below uncovers the one above.",
              "Draw from the stock to the waste one card at a time; the waste top can pair with an exposed pyramid card. When the stock runs out, flip the waste back — that's a pass, and you only get a few.",
              "Clear all 28 pyramid cards to win.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-500/10 text-xs font-bold text-amber-700 dark:text-amber-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">The classic table score follows Pyramid rules — every removal earns points, recycling the stock costs points, and a win earns a big bonus. Leaderboard/challenge points use the unified level scoring model.</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-amber-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Click a pyramid card", "Picks it up (exposed cards only)"],
                ["Click a second card", "Removes the pair if they add to 13"],
                ["Click a King twice", "Removes it alone — no partner needed"],
                ["Click the waste", "Pairs it with the picked-up card"],
                ["Stock button", "Draws one card — flips the waste when empty"],
                ["Undo button", "Reverses the last move"],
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
                ["Z or U", "Undo the last move"],
                ["R", "Redeal the same layout from scratch"],
                ["Esc", "Put the picked-up card down"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-amber-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Pyramid is one of the oldest patience games on record —
            its name evokes the triangular heaps of cards themselves,
            and references to it appear in gaming books as far back as
            the 1700s. The layout is unmistakable: a single deck dealt
            face-up into a seven-tier pyramid, with the remaining 24
            cards stacked beside it as the stock.
          </p>
          <p>
            The rule is elegant arithmetic: two exposed cards whose
            values add to thirteen are swept away — Ace with Queen,
            deuce with Jack, and so on down to sixes and sevens — while
            every King removes itself. Each cleared pair can uncover
            new cards above, so the pyramid collapses upward like a
            controlled demolition. The catch is the stock: only 24
            cards and a handful of passes through them stand between
            you and a perfect clear.
          </p>
          <p>
            This version deals four pass counts — from unlimited
            flips for relaxed play down to a single pass for experts —
            plus a daily challenge with a shared seed, head-to-head
            duels, Pyramid scoring, and persistent stats.
          </p>
        </div>
      </DialogContent>
    </Dialog>

  </main>;
}
