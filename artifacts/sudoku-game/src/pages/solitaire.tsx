import React from "react";
import { useLocation, useSearch } from "wouter";
import { BookOpen, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Spade, Timer, Trophy, Undo2, Wand2, X, Zap } from "lucide-react";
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
  createSolitaireGame, parseSolitaireGame, solitaireScore, serializeSolitaireGame,
  drawSolitaireStock, undoSolitaireMove,
  moveSolitaireWasteToTableau, moveSolitaireWasteToFoundation,
  moveSolitaireTableauToTableau, moveSolitaireTableauToFoundation,
  moveSolitaireFoundationToTableau, autoCompleteSolitaireStep,
  foundationAccepts, isRedCard,
  cardRank, cardSuit, RANK_LABELS, SUIT_SYMBOLS,
  solitaireProgress, suggestSolitaireHint,
  SOLITAIRE_LEVELS, SOLITAIRE_DIFFICULTIES,
  type SolitaireDifficulty, type SolitaireGameState, type SolitaireHint,
} from "@/lib/solitaire";
import { recordSolitaireCompletion } from "@/lib/solitaire-stats";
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

const SAVE_KEY = "brain-games-solitaire-session";

type SolitaireReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type SolitaireChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: SolitaireDifficulty;
  seed: number;
  state: SolitaireGameState;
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
    if (!raw || typeof raw.difficulty !== "string" || !SOLITAIRE_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseSolitaireGame(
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

/** Which cards are currently picked up (click-to-move selection). */
type Selection =
  | { kind: "waste" }
  | { kind: "tableau"; col: number; startIdx: number }
  | { kind: "foundation"; slot: number }
  | null;

function sameSelection(a: Selection, b: Selection): boolean {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === "tableau" && b.kind === "tableau") return a.col === b.col && a.startIdx === b.startIdx;
  if (a.kind === "foundation" && b.kind === "foundation") return a.slot === b.slot;
  return true;
}

/** First foundation slot that accepts `card`, or -1. Used for tap-to-foundation. */
function foundationSlotForCard(state: SolitaireGameState, card: number): number {
  for (let slot = 0; slot < 4; slot++) {
    if (foundationAccepts(state.foundations[slot], card)) return slot;
  }
  return -1;
}

/** A playing card face. `faceDown` renders the card back. */
function PlayingCard({ card, faceDown = false, selected = false, hinted = false, dimmed = false, onClick, label }: {
  card: number;
  faceDown?: boolean;
  selected?: boolean;
  hinted?: boolean;
  dimmed?: boolean;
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
          : `bg-white shadow-sm ${red ? "text-red-600" : "text-slate-800"}`
      } ${selected ? "-translate-y-1 ring-2 ring-amber-400 shadow-lg" : ""} ${hinted ? "ring-2 ring-amber-300 animate-pulse" : ""} ${dimmed ? "opacity-60" : ""}`}
      style={{ width: "var(--card-w)", aspectRatio: "5 / 7" }}
    >
      {!faceDown && (
        <>
          <span className="absolute left-[6%] top-[4%] flex flex-col items-center leading-none">
            <span className="text-[clamp(9px,2.6vw,13px)] font-black">{RANK_LABELS[cardRank(card)]}</span>
            <span className="text-[clamp(8px,2.2vw,11px)]">{SUIT_SYMBOLS[cardSuit(card)]}</span>
          </span>
          <span className="absolute inset-0 grid place-items-center text-[clamp(14px,4vw,22px)]">{SUIT_SYMBOLS[cardSuit(card)]}</span>
          <span className="absolute bottom-[4%] right-[6%] rotate-180 flex flex-col items-center leading-none">
            <span className="text-[clamp(9px,2.6vw,13px)] font-black">{RANK_LABELS[cardRank(card)]}</span>
            <span className="text-[clamp(8px,2.2vw,11px)]">{SUIT_SYMBOLS[cardSuit(card)]}</span>
          </span>
        </>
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

export default function SolitairePage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = SOLITAIRE_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? SOLITAIRE_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? SOLITAIRE_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<SolitaireReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<SolitaireChallengeResult | null>(null);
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
  const autoRunRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<SolitaireGameState | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  const hintTimerRef = React.useRef<number | null>(null);

  usePageMeta({
    title: "Solitaire Game | Play Brain Games",
    description: "Classic Klondike Solitaire — build the foundations from Ace to King. Four difficulty levels with draw-1/draw-3 rules, daily challenges, and duels.",
    path: "/solitaire",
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
    if (!game || !started || runFinished || paused) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.savedAt, started, runFinished, paused]);

  // Persist the live game.
  React.useEffect(() => {
    if (game && !runFinished) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeSolitaireGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    if (autoRunRef.current !== null) window.clearTimeout(autoRunRef.current);
  }, []);

  const finishRound = React.useCallback((finalState: SolitaireGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = solitaireScore(finalState);
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setSelection(null);
    setHintFlash(null);
    if (won) {
      setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3200);
    }
    recordSolitaireCompletion(profileId, current.difficulty, SOLITAIRE_LEVELS[current.difficulty].drawCount, finalState.moves, elapsedRef.current, score, won);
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
  const applyMove = (next: SolitaireGameState | null) => {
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

  const tapStock = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    setStarted(true);
    if (selection) { setSelection(null); return; }
    applyMove(drawSolitaireStock(current));
  };

  const tapWaste = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || !current.waste.length) return;
    setStarted(true);
    if (!selection) {
      // Tap-to-foundation: a waste card that can go up goes up immediately.
      const slot = foundationSlotForCard(current, current.waste[current.waste.length - 1]);
      if (slot >= 0) {
        applyMove(moveSolitaireWasteToFoundation(current, slot));
        return;
      }
    }
    const sel: Selection = { kind: "waste" };
    if (sameSelection(selection, sel)) setSelection(null);
    else setSelection(sel);
  };

  const tapFoundation = (slot: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    setStarted(true);
    if (!selection) {
      if (current.foundations[slot].length) {
        const sel: Selection = { kind: "foundation", slot };
        setSelection(sameSelection(selection, sel) ? null : sel);
      }
      return;
    }
    // Try to place the selected cards on this foundation slot.
    let next: SolitaireGameState | null = null;
    if (selection.kind === "waste") next = moveSolitaireWasteToFoundation(current, slot);
    else if (selection.kind === "tableau") next = moveSolitaireTableauToFoundation(current, selection.col, slot);
    else if (selection.kind === "foundation" && selection.slot !== slot) {
      // Foundation → foundation is never legal; just reselect.
      setSelection({ kind: "foundation", slot });
      return;
    }
    if (!applyMove(next)) setSelection(null);
  };

  const tapTableauCard = (col: number, idx: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    setStarted(true);
    const pile = current.tableau[col];
    if (idx < current.tableauHidden[col]) return; // face-down cards are not movable
    if (!selection) {
      // Tap-to-foundation: the exposed top card goes up automatically when legal.
      if (idx === pile.length - 1) {
        const slot = foundationSlotForCard(current, pile[pile.length - 1]);
        if (slot >= 0) {
          applyMove(moveSolitaireTableauToFoundation(current, col, slot));
          return;
        }
      }
      const sel: Selection = { kind: "tableau", col, startIdx: idx };
      setSelection(sameSelection(selection, sel) ? null : sel);
      return;
    }
    // Attempt the move onto this column.
    let next: SolitaireGameState | null = null;
    if (selection.kind === "waste") next = moveSolitaireWasteToTableau(current, col);
    else if (selection.kind === "tableau") next = moveSolitaireTableauToTableau(current, selection.col, col, selection.startIdx);
    else if (selection.kind === "foundation") next = moveSolitaireFoundationToTableau(current, selection.slot, col);
    if (!applyMove(next)) {
      // Illegal target — reselect the tapped card instead (common solitaire UX).
      const sel: Selection = { kind: "tableau", col, startIdx: idx };
      setSelection(sameSelection(selection, sel) ? null : sel);
    }
  };

  /** Tap an empty tableau column area → treated as a tableau target for King drops. */
  const tapTableauEmpty = (col: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    if (!selection) return;
    let next: SolitaireGameState | null = null;
    if (selection.kind === "waste") next = moveSolitaireWasteToTableau(current, col);
    else if (selection.kind === "tableau") next = moveSolitaireTableauToTableau(current, selection.col, col, selection.startIdx);
    else if (selection.kind === "foundation") next = moveSolitaireFoundationToTableau(current, selection.slot, col);
    if (!applyMove(next)) setSelection(null);
  };

  /** Auto-finish: step cards to foundations one at a time so the board animates. */
  const runAutoFinish = () => {
    if (autoRunRef.current !== null) return;
    const step = () => {
      const current = stateRef.current;
      if (!current || runFinished || paused || current.won) { autoRunRef.current = null; return; }
      const next = autoCompleteSolitaireStep(current);
      if (!next) { autoRunRef.current = null; return; }
      applyMove(next);
      autoRunRef.current = window.setTimeout(step, 260);
    };
    step();
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || current.history.length === 0) return;
    sounds.click();
    const next = undoSolitaireMove(current);
    if (!next) return;
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    setSelection(null);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    sounds.click();
    const fresh = createSolitaireGame(current.difficulty, current.seed);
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
    const hint = suggestSolitaireHint(current);
    if (!hint) return;
    let next: SolitaireGameState | null = null;
    let label = "";
    let sel: Selection = null;
    switch (hint.type) {
      case "draw": next = drawSolitaireStock(current); label = "Draw from the stock"; break;
      case "waste-tableau": next = moveSolitaireWasteToTableau(current, hint.col); label = `Waste → column ${hint.col + 1}`; sel = { kind: "waste" }; break;
      case "waste-foundation": next = moveSolitaireWasteToFoundation(current, hint.slot); label = "Waste → foundation"; sel = { kind: "waste" }; break;
      case "tableau-tableau": next = moveSolitaireTableauToTableau(current, hint.fromCol, hint.toCol, hint.startIdx); label = `Column ${hint.fromCol + 1} → column ${hint.toCol + 1}`; sel = { kind: "tableau", col: hint.fromCol, startIdx: hint.startIdx }; break;
      case "tableau-foundation": next = moveSolitaireTableauToFoundation(current, hint.fromCol, hint.slot); label = `Column ${hint.fromCol + 1} top → foundation`; sel = { kind: "tableau", col: hint.fromCol, startIdx: current.tableau[hint.fromCol].length - 1 }; break;
      case "foundation-tableau": next = moveSolitaireFoundationToTableau(current, hint.slot, hint.toCol); label = `Foundation → column ${hint.toCol + 1}`; sel = { kind: "foundation", slot: hint.slot }; break;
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
          const created = await customFetch<{ id: number }>("/api/solitaire-games", {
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
      let result: SolitaireReward;
      try {
        result = await customFetch<SolitaireReward>(`/api/solitaire-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: solitaireProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/solitaire-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["solitaire-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Solitaire] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: SolitaireDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createSolitaireGame(level, boardSeed),
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    winTimerRef.current = null;
    if (autoRunRef.current !== null) { window.clearTimeout(autoRunRef.current); autoRunRef.current = null; }
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false); setSelection(null); setHintFlash(null);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/solitaire?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/solitaire?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/solitaire?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/solitaire-games", {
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
    const requestedDifficulty = query.get("difficulty") as SolitaireDifficulty | null;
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
        const detail = await customFetch<SolitaireChallengeResult>(`/api/solitaire-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/solitaire");
    const cfg = SOLITAIRE_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🃏 ${cfg.label} Solitaire: ${game.state.won ? "won" : "gave up"} in ${fmt(elapsed)} with a score of ${solitaireScore(game.state).toLocaleString()}!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Solitaire result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#e11d48",
        filename: "solitaire-result.png",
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
    const cfg = SOLITAIRE_LEVELS[game.difficulty];
    const won = game.state.won;
    const finalScore = solitaireScore(game.state);
    const cardsDown = game.state.foundations.flat().length;
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-4 px-3 py-5 sm:px-6 sm:py-8">
      {showConfetti && <Confetti />}
      <section className={`relative isolate overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-center text-white shadow-xl sm:p-6 ${won ? "from-rose-500 via-red-500 to-orange-500 shadow-rose-500/20" : "from-slate-600 via-slate-700 to-slate-800 shadow-slate-500/20"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🃏"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/75">{game.dailyDate ? "Daily Solitaire" : "Solitaire"} {won ? "won" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "All foundations complete!" : "Run ended"}</h1>
          <p className="text-sm text-white/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} moves · {cardsDown}/52 cards down · Score {finalScore.toLocaleString()}</p>
          {game.dailyDate && <p className="text-sm font-semibold text-white/90">📅 Today&apos;s shared daily deal</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-rose-100">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-white">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=solitaire")}><Trophy className="h-4 w-4"/> Return to Solitaire challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = SOLITAIRE_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-rose-500 bg-rose-50 dark:bg-rose-950/30" : "border-border hover:border-rose-300 hover:bg-rose-50/60 dark:hover:bg-rose-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.drawCount === 1 ? "Draw 1" : "Draw 3"} · {level.maxRedeals === -1 ? "∞ redeals" : `${level.maxRedeals} redeal${level.maxRedeals === 1 ? "" : "s"}`}</span>
            </button>;
          })}
        </div>
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/solitaire-daily-challenge" hrefFor={(c) => `/solitaire?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/solitaire-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/solitaire")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=solitaire")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Moves", value: `${game.state.moves.toLocaleString()}` },
          { icon: LayoutGrid, label: "Score", value: finalScore.toLocaleString() },
          { icon: Zap, label: "Result", value: won ? "Won" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-rose-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-rose-200 bg-card p-4 text-center dark:border-rose-800" aria-live="polite">
        <h2 className="font-bold">Challenge result</h2>
        {!challengeResult || challengeResult.status !== "completed" ? <p className="mt-1 text-sm text-muted-foreground">You finished with {finalScore.toLocaleString()} points. Waiting for your opponent to finish…</p> : (() => {
          const mine = challengeResult.challengerId === profileId ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const theirs = challengeResult.challengerId === profileId ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const opponent = challengeResult.challengerId === profileId ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const outcome = challengeResult.winnerId === null ? "It’s a tie!" : challengeResult.winnerId === profileId ? "You won the challenge!" : "You lost the challenge.";
          return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">{challengeResult.winnerId === null ? "Both players earned 2 bonus gems." : challengeResult.winnerId === profileId ? "You earned 10 bonus gems." : `${opponent} earned 10 bonus gems.`}</p></>;
        })()}
      </section>}
    </main>;
  }

  const cfg = game ? SOLITAIRE_LEVELS[game.difficulty] : null;
  const state = game?.state ?? null;
  const cardsDown = state ? state.foundations.flat().length : 0;
  const autoFinishReady = Boolean(state && !state.won && state.stock.length === 0 && state.waste.length === 0 && state.tableauHidden.every((h) => h === 0));

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Solitaire"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Build the foundations"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"solitaire"}
      className="border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-amber-50 shadow-rose-500/10 dark:border-rose-800/60 dark:from-rose-950/60 dark:via-card dark:to-amber-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className="grid gap-4 sm:gap-5">
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => setLocation("/solitaire?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-rose-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-rose-50 dark:border-rose-800/50 dark:hover:bg-rose-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-rose-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-rose-700 dark:text-rose-300">Resume Solitaire</span><span className="block text-xs text-muted-foreground">{SOLITAIRE_LEVELS[saved.difficulty].label} · {saved.state.moves} moves</span></span><span className="text-lg text-rose-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-rose-200/80 bg-gradient-to-br from-white via-rose-50 to-amber-50 p-3 shadow-xl shadow-rose-500/10 dark:border-rose-800/50 dark:from-card dark:via-rose-950/35 dark:to-amber-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-rose-300/25 blur-2xl dark:bg-rose-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-rose-200/70 bg-white/65 px-3 py-3 dark:border-rose-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="solitaire" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to play?</h2><p className="text-xs leading-relaxed text-muted-foreground">Click a card to pick it up, then click where it should go. Build all four foundations from Ace to King.</p></div>
              <div className="flex items-center gap-1 rounded-lg border border-rose-200/70 bg-white/70 p-1.5 dark:border-rose-800/50 dark:bg-slate-950/30">
                {["A", "K"].map((r) => <span key={r} className="grid h-6 w-5 place-items-center rounded bg-white text-[11px] font-black text-rose-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-rose-300 dark:ring-slate-600">{r}</span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-rose-700 dark:text-rose-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = SOLITAIRE_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-rose-200/80 bg-gradient-to-br from-rose-50 to-amber-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-md active:scale-[0.98] dark:border-rose-800/60 dark:from-rose-950/45 dark:to-amber-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-rose-500/10 text-rose-600 group-hover:bg-rose-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.drawCount === 1 ? "Draw 1" : "Draw 3"} · {level.maxRedeals === -1 ? "∞ redeals" : `${level.maxRedeals} redeal${level.maxRedeals === 1 ? "" : "s"}`}</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=solitaire")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-rose-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-rose-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/solitaire")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-rose-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-rose-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/solitaire-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-rose-100 dark:border-rose-800/40 dark:bg-rose-950/40 dark:hover:bg-rose-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Solitaire</span><span className="block text-xs text-muted-foreground">One shared deal each day</span></span>
            <span className="text-rose-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"solitaire"}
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
            id="solitaire-guidance"
            title="More Solitaire guidance"
            className="rounded-2xl border border-rose-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Solitaire</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Click a card to pick it up, then click a destination to play
                  it. Tableau piles build down in alternating colors; the four
                  foundations build up from Ace to King in each suit.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Free the face-down cards</h3>
                  <p className="mt-1">Every face-down card in the tableau is potential. Moves that uncover them are almost always worth more than safe foundation dumps.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Kings fill empty columns</h3>
                  <p className="mt-1">Only a King (or a stack starting with one) can go on an empty column. Keep at least one column open for reshuffling stuck cards.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Don&apos;t fear the foundation penalty</h3>
                  <p className="mt-1">Moving a card back from a foundation costs points, but a blocked tableau costs the game. Undo is free — experiment freely.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Watch your redeals</h3>
                  <p className="mt-1">On Hard and Expert you only get a few passes through the stock. Plan draws — don&apos;t burn redeals chasing one buried card.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <div className="mb-2 flex flex-nowrap items-center gap-1 overflow-x-auto justify-center rounded-xl border border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-amber-100 px-2 py-1.5 dark:border-rose-800/60 dark:from-rose-950/60 dark:via-card dark:to-amber-950/60 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3">
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as SolitaireDifficulty)} className="h-8 shrink-0 rounded-lg border border-rose-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-rose-400 dark:border-rose-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{SOLITAIRE_LEVELS[id].label}</option>)}
              </select>
            ) : null}
            {paused && !state?.won && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={Boolean(state?.won)} onClick={() => setPaused((p) => !p)}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)}><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </div>

          {/* Felt board */}
          <div className="relative mx-auto w-full max-w-[720px] lg:max-w-[800px]">
            <div
              className="overflow-x-auto rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-900 to-emerald-950 p-2.5 shadow-lg shadow-emerald-950/30 sm:p-4"
              style={{ "--card-w": "clamp(36px, min(11vw, 11dvh), 78px)" } as React.CSSProperties}
            >
              {state && cfg ? (
                <div className="mx-auto w-full" style={{ maxWidth: "calc(7 * var(--card-w) + 6 * 10px + 24px)" }}>
                  {/* Top row: stock + waste fan | foundations */}
                  <div className="mb-3 flex items-start justify-between gap-1 sm:gap-3" style={{ "--card-w": "clamp(28px, min(10vw, 10dvh), 78px)" } as React.CSSProperties}>
                    <div className="flex items-start gap-1 sm:gap-3">
                      {/* Stock */}
                      {state.stock.length > 0 ? (
                        <PlayingCard card={-1} faceDown label={`Stock, ${state.stock.length} cards — draw`} onClick={tapStock} dimmed={paused || Boolean(state.won)} />
                      ) : (
                        <CardSlot label={state.redealsLeft !== 0 && state.waste.length ? "Redeal waste into stock" : "Stock empty"} onClick={tapStock} active={state.redealsLeft !== 0 && state.waste.length > 0 && !state.won && !paused}>
                          {state.redealsLeft !== 0 && state.waste.length ? <RotateCcw className="h-5 w-5 text-slate-300" /> : <span className="text-[10px] font-bold text-slate-400">{state.redealsLeft === 0 ? "NO REDEALS" : "EMPTY"}</span>}
                        </CardSlot>
                      )}
                      {state.stock.length > 0 && state.stock.length <= cfg.drawCount && (
                        <span className="pt-1 text-[10px] font-bold text-amber-300/90">{state.stock.length} left</span>
                      )}
                      {/* Waste fan — up to 3 cards, only top is interactive */}
                      <div className="relative ml-0.5 flex items-start sm:ml-1" style={{ minWidth: "calc(var(--card-w) + 18px)", minHeight: "calc(var(--card-w) * 1.4)" }}>
                        {state.waste.length === 0 ? (
                          <CardSlot label="Waste empty"><span className="text-[9px] font-bold text-slate-400">WASTE</span></CardSlot>
                        ) : (
                          state.waste.slice(-3).map((card, i, arr) => {
                            const isTop = i === arr.length - 1;
                            return (
                              <div key={`${state.waste.length - arr.length + i}-${card}`} className="absolute" style={{ left: `${i * 7}px`, zIndex: i }}>
                                <PlayingCard
                                  card={card}
                                  selected={isTop && sameSelection(selection, { kind: "waste" })}
                                  hinted={isTop && hintFlash?.selection?.kind === "waste"}
                                  dimmed={!isTop || paused || Boolean(state.won)}
                                  onClick={isTop ? tapWaste : undefined}
                                  label={isTop ? `Waste top: ${RANK_LABELS[cardRank(card)]}${SUIT_SYMBOLS[cardSuit(card)]}` : undefined}
                                />
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                    {/* Foundations */}
                    <div className="flex gap-1 sm:gap-2">
                      {state.foundations.map((pile, slot) => {
                        const top = pile.length ? pile[pile.length - 1] : null;
                        const selFoundation = selection?.kind === "foundation" && selection.slot === slot;
                        const hintedFoundation = hintFlash?.selection?.kind === "foundation" && hintFlash.selection.slot === slot;
                        const canAccept = selection ? (
                          selection.kind === "waste" ? foundationAccepts(pile, state.waste[state.waste.length - 1])
                            : selection.kind === "tableau" ? foundationAccepts(pile, state.tableau[selection.col][state.tableau[selection.col].length - 1])
                            : false
                        ) : false;
                        return top !== null ? (
                          <PlayingCard
                            key={`f${slot}-${top}`}
                            card={top}
                            selected={selFoundation}
                            hinted={hintedFoundation}
                            dimmed={paused || Boolean(state.won)}
                            onClick={() => tapFoundation(slot)}
                            label={`Foundation ${slot + 1}, ${pile.length} cards`}
                          />
                        ) : (
                          <CardSlot key={`f${slot}-empty`} label={`Foundation ${slot + 1} — empty`} onClick={() => tapFoundation(slot)} active={canAccept && !state.won && !paused}>
                            <Spade className="h-4 w-4 text-slate-400/60" />
                          </CardSlot>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tableau columns */}
                  <div className="flex gap-1.5 sm:gap-2 lg:min-h-[54dvh]" role="grid">
                    {state.tableau.map((col, ci) => {
                      const selHere = selection?.kind === "tableau" && selection.col === ci;
                      return (
                        <div
                          key={`col-${ci}`}
                          className="relative min-w-0 flex-1"
                          role="gridcell"
                          onClick={() => { if (!col.length) tapTableauEmpty(ci); }}
                        >
                          {col.length === 0 && (
                            <CardSlot label={`Column ${ci + 1} — empty (Kings only)`} active={Boolean(selection && !state.won && !paused)}>
                              <span className="text-[9px] font-bold text-slate-400">K</span>
                            </CardSlot>
                          )}
                          {col.map((card, idx) => {
                            const faceDown = idx < state.tableauHidden[ci];
                            const selCard = selHere && selection?.kind === "tableau" && idx >= selection.startIdx;
                            const hintedCard = hintFlash?.selection?.kind === "tableau" && hintFlash.selection.col === ci && idx >= hintFlash.selection.startIdx;
                            const overlap = idx === 0 ? 0 : "calc(var(--card-w) * -1.02)";
                            return (
                              <div key={`${ci}-${idx}-${card}`} className={idx === 0 ? "" : "relative"} style={idx === 0 ? undefined : { marginTop: overlap }}>
                                <PlayingCard
                                  card={card}
                                  faceDown={faceDown}
                                  selected={selCard}
                                  hinted={hintedCard}
                                  dimmed={paused || Boolean(state.won) || (!faceDown && !selHere && selection !== null && selection.kind !== "tableau")}
                                  onClick={faceDown ? undefined : () => tapTableauCard(ci, idx)}
                                  label={faceDown ? `Column ${ci + 1}, face-down card` : `Column ${ci + 1}: ${RANK_LABELS[cardRank(card)]}${SUIT_SYMBOLS[cardSuit(card)]}`}
                                />
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          <GameStatsBar
            accent="rose"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: state?.moves ?? 0, suffix: "moves" },
              { key: "score", icon: Check, value: `${state ? solitaireScore(state) : 0}`, suffix: "pts" },
              { key: "down", icon: Spade, value: `${cardsDown}/52`, suffix: "down" },
            ]}
          >
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" disabled={state?.history.length === 0 || state?.won} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-3.5 w-3.5" /><span className="hidden sm:inline">Undo</span></Button>
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" onClick={resetBoard} aria-label="Redeal"><RotateCcw className="h-3.5 w-3.5" /> Redeal</Button>
            {autoFinishReady && !state?.won && (
              <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px] text-emerald-700 dark:text-emerald-300" onClick={runAutoFinish} aria-label="Auto-finish"><Wand2 className="h-3.5 w-3.5" /> Auto</Button>
            )}
          </GameStatsBar>

          {/* Redeal counter */}
          {state && state.redealsLeft !== -1 && (
            <p className="mt-1 text-center text-[11px] text-muted-foreground">
              Redeals left: <span className="font-bold text-foreground">{state.redealsLeft}</span>
              {state.stock.length === 0 && state.waste.length > 0 && state.redealsLeft > 0 ? " — click the stock to recycle the waste" : ""}
            </p>
          )}

          <p className="mt-1 text-center text-[11px] text-muted-foreground">
            {hintFlash
              ? `Hint: ${hintFlash.label}`
              : selection
                ? "Now click a destination — Esc to cancel"
                : "Click a card to pick it up · Z undo · R redeal"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} moves, {cardsDown} card{cardsDown === 1 ? "" : "s"} down, score {game ? solitaireScore(game.state) : 0}) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-rose-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Classic Klondike — clear the tableau and build all four foundations from Ace to King.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — it sets how many cards you draw and how many times you can redeal the stock.",
              "Click the stock to turn cards onto the waste. Click a card to pick it up, then click where it should go.",
              "Tableau piles build down in alternating colors (red on black, black on red). Only Kings start an empty column.",
              "Foundations build up from Ace to King, one suit per pile. Empty foundation slots take any Ace.",
              "You win when all 52 cards reach the foundations. Stuck? Undo (Z), reset (R), or use a hint.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-500/10 text-xs font-bold text-rose-700 dark:text-rose-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Score follows classic Klondike rules — tableau and waste plays earn points, foundation plays earn more, and redeals cost points.</p>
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
                ["Click stock", "Turns cards onto the waste (or redeals)"],
                ["Click a card", "Picks it up (with its stack)"],
                ["Click destination", "Plays the picked-up cards there"],
                ["Click same card", "Puts it back down"],
                ["Undo button", "Reverses the last move"],
                ["Auto button", "Sends all safe cards to foundations"],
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
                ["Esc", "Put the picked-up cards down"],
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
            Klondike Solitaire is the most famous patience card game in
            the world — the version bundled with every Windows PC for
            decades and a fixture of corner-table card players for over a
            century. Its name comes from the Klondike gold rush of the
            1890s, when patience games swept through the American West.
          </p>
          <p>
            The deal is simple: seven tableau columns of one to seven
            cards, only the top card face-up, and a stock of twenty-four
            waiting in the wings. The challenge is pure sequencing —
            every face-down card is a locked door, and every move either
            opens one or quietly closes another.
          </p>
          <p>
            This version deals four rule sets from a forgiving draw-1
            beginner table to a ruthless draw-3 expert deal with a
            single redeal — plus a daily challenge with a shared seed,
            head-to-head duels, classic Klondike scoring, and persistent
            stats.
          </p>
        </div>
      </DialogContent>
    </Dialog>

  </main>;
}
