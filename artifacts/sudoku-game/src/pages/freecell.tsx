import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, Wand2, X, Zap } from "lucide-react";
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
  createFreecellGame, parseFreecellGame, freecellScore, serializeFreecellGame,
  undoFreecellMove, autoCompleteFreecellStep,
  moveFreecellTableauToTableau, moveFreecellTableauToFoundation, moveFreecellTableauToFreecell,
  moveFreecellFreecellToTableau, moveFreecellFreecellToFoundation, moveFreecellFreecellToFreecell,
  moveFreecellFoundationToTableau,
  freecellRunStart, freecellMaxRun,
  isRedCard,
  cardRank, cardSuit, RANK_LABELS, SUIT_SYMBOLS,
  freecellProgress, suggestFreecellHint,
  FREECELL_LEVELS, FREECELL_DIFFICULTIES,
  type FreecellDifficulty, type FreecellGameState,
} from "@/lib/freecell";
import { foundationAccepts } from "@/lib/solitaire";
import { recordFreecellCompletion } from "@/lib/freecell-stats";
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

const SAVE_KEY = "brain-games-freecell-session";

type FreecellReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type FreecellChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: FreecellDifficulty;
  seed: number;
  state: FreecellGameState;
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
    if (!raw || typeof raw.difficulty !== "string" || !FREECELL_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseFreecellGame(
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
  | { kind: "tableau"; col: number; startIdx: number }
  | { kind: "freecell"; cell: number }
  | { kind: "foundation"; slot: number }
  | null;

function sameSelection(a: Selection, b: Selection): boolean {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === "tableau" && b.kind === "tableau") return a.col === b.col && a.startIdx === b.startIdx;
  if (a.kind === "freecell" && b.kind === "freecell") return a.cell === b.cell;
  if (a.kind === "foundation" && b.kind === "foundation") return a.slot === b.slot;
  return true;
}

/** First foundation slot that accepts `card`, or -1. Used for tap-to-foundation. */
function foundationSlotForCard(state: FreecellGameState, card: number): number {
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
      style={{ width: "var(--card-w)", aspectRatio: "var(--card-ar, 5 / 7)" }}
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
      style={{ width: "var(--card-w)", aspectRatio: "var(--card-ar, 5 / 7)" }}
    >
      {children}
    </button>
  );
}

export default function FreecellPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = FREECELL_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? FREECELL_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? FREECELL_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<FreecellReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<FreecellChallengeResult | null>(null);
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
  const stateRef = React.useRef<FreecellGameState | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  const hintTimerRef = React.useRef<number | null>(null);
  const autoRunRef = React.useRef<number | null>(null);

  usePageMeta({
    title: "FreeCell Game | Play Brain Games",
    description: "FreeCell Solitaire — build all four foundations from Ace to King across eight columns. Four free-cell difficulties, daily challenges, and duels.",
    path: "/freecell",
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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeFreecellGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    if (autoRunRef.current !== null) window.clearTimeout(autoRunRef.current);
  }, []);

  const finishRound = React.useCallback((finalState: FreecellGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = freecellScore(finalState);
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
    recordFreecellCompletion(profileId, current.difficulty, FREECELL_LEVELS[current.difficulty].freeCells, finalState.moves, elapsedRef.current, score, won);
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
  const applyMove = (next: FreecellGameState | null) => {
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

  /** Number of cards a tableau selection would move (top `count` cards). */
  const selectionCount = (current: FreecellGameState, sel: NonNullable<Selection>): number => {
    if (sel.kind !== "tableau") return 1;
    return current.tableau[sel.col].length - sel.startIdx;
  };

  /** Try every legal destination for the current selection on column `col`. */
  const moveToTableau = (current: FreecellGameState, sel: NonNullable<Selection>, col: number): FreecellGameState | null => {
    if (sel.kind === "tableau") return moveFreecellTableauToTableau(current, sel.col, col, selectionCount(current, sel));
    if (sel.kind === "freecell") return moveFreecellFreecellToTableau(current, sel.cell, col);
    if (sel.kind === "foundation") return moveFreecellFoundationToTableau(current, sel.slot, col);
    return null;
  };

  const tapFreecell = (cell: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    setStarted(true);
    if (!selection) {
      const card = current.freeCells[cell];
      if (card !== null) {
        // Tap-to-foundation: a free-cell card that can go up goes up immediately.
        const slot = foundationSlotForCard(current, card);
        if (slot >= 0) {
          applyMove(moveFreecellFreecellToFoundation(current, cell, slot));
          return;
        }
        const sel: Selection = { kind: "freecell", cell };
        setSelection(sameSelection(selection, sel) ? null : sel);
      }
      return;
    }
    // Destination tap: only empty free cells accept cards.
    let next: FreecellGameState | null = null;
    if (selection.kind === "freecell" && current.freeCells[cell] === null) {
      next = moveFreecellFreecellToFreecell(current, selection.cell, cell);
    } else if (selection.kind === "tableau" && selection.startIdx === current.tableau[selection.col].length - 1) {
      next = moveFreecellTableauToFreecell(current, selection.col, cell);
    }
    // Foundation cards can't go to free cells.
    if (!applyMove(next)) {
      if (current.freeCells[cell] !== null) {
        const sel: Selection = { kind: "freecell", cell };
        setSelection(sameSelection(selection, sel) ? null : sel);
      } else {
        setSelection(null);
      }
    }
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
    let next: FreecellGameState | null = null;
    if (selection.kind === "tableau" && selection.startIdx === current.tableau[selection.col].length - 1) next = moveFreecellTableauToFoundation(current, selection.col, slot);
    else if (selection.kind === "freecell") next = moveFreecellFreecellToFoundation(current, selection.cell, slot);
    else if (selection.kind === "foundation" && selection.slot !== slot) {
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
    if (!selection) {
      // Only cards that can actually move are selectable: a valid run suffix
      // no longer than the supermove limit.
      const runStart = freecellRunStart(current, col);
      const count = pile.length - idx;
      if (idx < runStart || count > freecellMaxRun(current)) {
        // Buried under a broken run or too long — nudge toward the top card.
        const topIdx = pile.length - 1;
        const sel: Selection = { kind: "tableau", col, startIdx: topIdx };
        setSelection(sameSelection(selection, sel) ? null : sel);
        return;
      }
      // Tap-to-foundation: the exposed top card goes up automatically when legal.
      if (idx === pile.length - 1) {
        const slot = foundationSlotForCard(current, pile[pile.length - 1]);
        if (slot >= 0) {
          applyMove(moveFreecellTableauToFoundation(current, col, slot));
          return;
        }
      }
      const sel: Selection = { kind: "tableau", col, startIdx: idx };
      setSelection(sameSelection(selection, sel) ? null : sel);
      return;
    }
    // Attempt the move onto this column.
    let next: FreecellGameState | null = null;
    if (selection.kind === "tableau" && selection.col === col) {
      // Tapping inside the picked-up stack — cancel.
      setSelection(null);
      return;
    }
    next = moveToTableau(current, selection, col);
    if (!applyMove(next)) {
      // Illegal target — reselect the tapped card if it's movable.
      const runStart = freecellRunStart(current, col);
      const count = pile.length - idx;
      if (idx >= runStart && count <= freecellMaxRun(current)) {
        const sel: Selection = { kind: "tableau", col, startIdx: idx };
        setSelection(sameSelection(selection, sel) ? null : sel);
      } else {
        setSelection(null);
      }
    }
  };

  /** Tap an empty tableau column area → treated as a tableau target. */
  const tapTableauEmpty = (col: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    if (!selection) return;
    const next = moveToTableau(current, selection, col);
    if (!applyMove(next)) setSelection(null);
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || current.history.length === 0) return;
    sounds.click();
    const next = undoFreecellMove(current);
    if (!next) return;
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    setSelection(null);
  };

  /** Auto-finish: step cards to foundations one at a time so the board animates. */
  const runAutoFinish = () => {
    if (autoRunRef.current !== null) return;
    const step = () => {
      const current = stateRef.current;
      if (!current || runFinished || paused || current.won) { autoRunRef.current = null; return; }
      const next = autoCompleteFreecellStep(current);
      if (!next) { autoRunRef.current = null; return; }
      applyMove(next);
      autoRunRef.current = window.setTimeout(step, 260);
    };
    step();
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    sounds.click();
    if (autoRunRef.current !== null) { window.clearTimeout(autoRunRef.current); autoRunRef.current = null; }
    const fresh = createFreecellGame(current.difficulty, current.seed);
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
    const hint = suggestFreecellHint(current);
    if (!hint) return;
    let next: FreecellGameState | null = null;
    let label = "";
    let sel: Selection = null;
    switch (hint.kind) {
      case "tableau-to-foundation": next = moveFreecellTableauToFoundation(current, hint.fromCol, hint.slot); label = `Column ${hint.fromCol + 1} → foundation`; sel = { kind: "tableau", col: hint.fromCol, startIdx: current.tableau[hint.fromCol].length - 1 }; break;
      case "freecell-to-foundation": next = moveFreecellFreecellToFoundation(current, hint.cell, hint.slot); label = `Free cell ${hint.cell + 1} → foundation`; sel = { kind: "freecell", cell: hint.cell }; break;
      case "tableau-to-tableau": next = moveFreecellTableauToTableau(current, hint.fromCol, hint.toCol, hint.count); label = `Column ${hint.fromCol + 1} → column ${hint.toCol + 1}`; sel = { kind: "tableau", col: hint.fromCol, startIdx: current.tableau[hint.fromCol].length - hint.count }; break;
      case "freecell-to-tableau": next = moveFreecellFreecellToTableau(current, hint.cell, hint.toCol); label = `Free cell ${hint.cell + 1} → column ${hint.toCol + 1}`; sel = { kind: "freecell", cell: hint.cell }; break;
      case "tableau-to-freecell": next = moveFreecellTableauToFreecell(current, hint.fromCol, hint.cell); label = `Column ${hint.fromCol + 1} → free cell ${hint.cell + 1}`; sel = { kind: "tableau", col: hint.fromCol, startIdx: current.tableau[hint.fromCol].length - 1 }; break;
      case "freecell-to-freecell": next = moveFreecellFreecellToFreecell(current, hint.from, hint.to); label = `Free cell ${hint.from + 1} → free cell ${hint.to + 1}`; sel = { kind: "freecell", cell: hint.from }; break;
      case "foundation-to-tableau": next = moveFreecellFoundationToTableau(current, hint.slot, hint.toCol); label = `Foundation → column ${hint.toCol + 1}`; sel = { kind: "foundation", slot: hint.slot }; break;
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
          const created = await customFetch<{ id: number }>("/api/freecell-games", {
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
      let result: FreecellReward;
      try {
        result = await customFetch<FreecellReward>(`/api/freecell-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: freecellProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/freecell-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["freecell-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Freecell] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: FreecellDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createFreecellGame(level, boardSeed),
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
      ? `/freecell?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/freecell?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/freecell?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/freecell-games", {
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
    const requestedDifficulty = query.get("difficulty") as FreecellDifficulty | null;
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
        const detail = await customFetch<FreecellChallengeResult>(`/api/freecell-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/freecell");
    const cfg = FREECELL_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🃏 ${cfg.label} Freecell: ${game.state.won ? "won" : "gave up"} in ${fmt(elapsed)} with a score of ${freecellScore(game.state).toLocaleString()}!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Freecell result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#7c3aed",
        filename: "freecell-result.png",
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
    const cfg = FREECELL_LEVELS[game.difficulty];
    const won = game.state.won;
    const cardsDown = game.state.foundations.reduce((n, f) => n + f.length, 0);
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🃏"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Freecell" : "Freecell"} {won ? "won" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "All foundations filled!" : "Run ended"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} moves · {cardsDown}/52 on foundations</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily deal</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=freecell")}><Trophy className="h-4 w-4"/> Return to Freecell challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = FREECELL_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-violet-500 bg-violet-50 dark:bg-violet-950/30" : "border-border hover:border-violet-300 hover:bg-violet-50/60 dark:hover:bg-violet-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.freeCells} free cell{level.freeCells === 1 ? "" : "s"}</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/freecell-daily-challenge" hrefFor={(c) => `/freecell?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/freecell-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/freecell")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=freecell")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Moves", value: `${game.state.moves.toLocaleString()}` },
          { icon: Zap, label: "Result", value: won ? "Won" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-violet-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-violet-200 bg-card p-4 text-center dark:border-violet-800" aria-live="polite">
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

  const cfg = game ? FREECELL_LEVELS[game.difficulty] : null;
  const state = game?.state ?? null;
  const cardsDown = state ? state.foundations.reduce((n, f) => n + f.length, 0) : 0;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Freecell"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Fill all four foundations"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"freecell"}
      className="border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-amber-50 shadow-violet-500/10 dark:border-violet-800/60 dark:from-violet-950/60 dark:via-card dark:to-amber-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className="grid gap-4 sm:gap-5">
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/freecell?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-violet-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-violet-50 dark:border-violet-800/50 dark:hover:bg-violet-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-violet-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-violet-700 dark:text-violet-300">Resume Freecell</span><span className="block text-xs text-muted-foreground">{FREECELL_LEVELS[saved.difficulty].label} · {saved.state.moves} moves</span></span><span className="text-lg text-violet-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-violet-200/80 bg-gradient-to-br from-white via-violet-50 to-amber-50 p-3 shadow-xl shadow-violet-500/10 dark:border-violet-800/50 dark:from-card dark:via-violet-950/35 dark:to-amber-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-violet-300/25 blur-2xl dark:bg-violet-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-violet-200/70 bg-white/65 px-3 py-3 dark:border-violet-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="freecell" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to play?</h2><p className="text-xs leading-relaxed text-muted-foreground">Click a card to pick it up, then click where it should go. Build foundations Ace to King by suit — all 52 cards wins.</p></div>
              <div className="flex items-center gap-1 rounded-lg border border-violet-200/70 bg-white/70 p-1.5 dark:border-violet-800/50 dark:bg-slate-950/30">
                {["A", "K"].map((r) => <span key={r} className="grid h-6 w-5 place-items-center rounded bg-white text-[11px] font-black text-violet-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-violet-300 dark:ring-slate-600">{r}</span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-violet-700 dark:text-violet-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = FREECELL_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-violet-200/80 bg-gradient-to-br from-violet-50 to-amber-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-violet-400 hover:shadow-md active:scale-[0.98] dark:border-violet-800/60 dark:from-violet-950/45 dark:to-amber-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-violet-500/10 text-violet-600 group-hover:bg-violet-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.freeCells} free cell{level.freeCells === 1 ? "" : "s"}</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=freecell")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-violet-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-violet-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/freecell")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-violet-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-violet-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/freecell-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-violet-100 dark:border-violet-800/40 dark:bg-violet-950/40 dark:hover:bg-violet-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Freecell</span><span className="block text-xs text-muted-foreground">One shared deal each day</span></span>
            <span className="text-violet-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"freecell"}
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
            id="freecell-guidance"
            title="More Freecell guidance"
            className="rounded-2xl border border-violet-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Freecell</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Click a card to pick it up, then click a destination to play
                  it. Tableau piles build down in rank with alternating colors.
                  Use the free cells as parking spots and send cards to the
                  foundations Ace to King by suit — all 52 cards wins.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Free cells are fuel</h3>
                  <p className="mt-1">Every empty free cell grows how many cards you can move as one stack — you always get a base allowance, and each open cell adds more. Keep them open for the biggest supermoves.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Empty columns are highways</h3>
                  <p className="mt-1">Each empty column doubles your move range again. Clearing a column is often worth more than sending a safe card to a foundation.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Foundations can wait — usually</h3>
                  <p className="mt-1">Cards on foundations can go back to the tableau, but at a score cost. Build foundations when a card is truly stuck, not just because it fits.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Plan backwards from the Ace</h3>
                  <p className="mt-1">Foundations need each suit in order. Ask which card is blocking the next Ace — freeing that card usually opens the whole line.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <GameActionBar placement="primary" className="mb-2 border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-amber-100 dark:border-violet-800/60 dark:from-violet-950/60 dark:via-card dark:to-amber-950/60 text-xs">

            {paused && !state?.won && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-violet-100 px-2.5 font-bold text-violet-700 dark:bg-violet-950/50 dark:text-violet-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={Boolean(state?.won)} onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>

            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" disabled={state?.history.length === 0 || state?.won} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-3.5 w-3.5" /><span className="hidden sm:inline">Undo</span></Button>
          </GameActionBar>

          {/* Felt board */}
          <div className="relative mx-auto w-full max-w-[720px] lg:max-w-[800px]">
            <div
              className="freecell-board min-h-[calc(100dvh-25rem)] overflow-x-auto rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-900 to-emerald-950 p-2.5 shadow-lg shadow-emerald-950/30 sm:p-4 lg:min-h-0"
            >
              {state && cfg ? (
                <div className="mx-auto w-full" style={{ maxWidth: "calc(8 * var(--card-w) + 7 * 10px + 24px)", containerType: "inline-size" }}>
                  {/* Top row: free cells | foundations — sized smaller so 10 slots fit the board width */}
                  <div className="freecell-top-row mb-3 flex items-start justify-between gap-1.5 sm:gap-2" style={{ "--card-w": state.freeCells.length > 4 ? "clamp(16px, calc((100cqw - 3.375rem) / 10), 54px)" : "clamp(18px, min(7.6vw, 7dvh), 54px)" } as React.CSSProperties}>
                    <div className="flex items-start gap-1.5 sm:gap-2" aria-label={`${state.freeCells.filter((c) => c === null).length} of ${cfg.freeCells} free cells empty`}>
                      {state.freeCells.map((card, cell) => {
                        const selHere = selection?.kind === "freecell" && selection.cell === cell;
                        const hintedHere = hintFlash?.selection?.kind === "freecell" && hintFlash.selection.cell === cell;
                        return card === null ? (
                          <CardSlot
                            key={`fc-${cell}`}
                            label={`Free cell ${cell + 1} — empty`}
                            active={Boolean(selection && !state.won && !paused)}
                            onClick={() => tapFreecell(cell)}
                          >
                            <span className="text-[9px] font-bold text-slate-400">FREE</span>
                          </CardSlot>
                        ) : (
                          <PlayingCard
                            key={`fc-${cell}`}
                            card={card}
                            selected={selHere}
                            hinted={hintedHere}
                            dimmed={paused || Boolean(state.won) || (selection !== null && !selHere)}
                            onClick={() => tapFreecell(cell)}
                            label={`Free cell ${cell + 1}: ${RANK_LABELS[cardRank(card)]}${SUIT_SYMBOLS[cardSuit(card)]}`}
                          />
                        );
                      })}
                    </div>
                    {/* Foundations — build A→K by suit */}
                    <div className="flex items-start gap-1.5 sm:gap-2" aria-label={`${cardsDown} of 52 cards on foundations`}>
                      {state.foundations.map((pile, slot) => {
                        const top = pile.length ? pile[pile.length - 1] : null;
                        const selHere = selection?.kind === "foundation" && selection.slot === slot;
                        const hintedHere = hintFlash?.selection?.kind === "foundation" && hintFlash.selection.slot === slot;
                        return top === null ? (
                          <CardSlot
                            key={`fd-${slot}`}
                            label={`Foundation ${slot + 1} — empty (Ace starts it)`}
                            active={Boolean(selection && !state.won && !paused)}
                            onClick={() => tapFoundation(slot)}
                          >
                            <span className="text-[9px] font-bold text-slate-400">A</span>
                          </CardSlot>
                        ) : (
                          <PlayingCard
                            key={`fd-${slot}`}
                            card={top}
                            selected={selHere}
                            hinted={hintedHere}
                            dimmed={paused || Boolean(state.won) || (selection !== null && !selHere)}
                            onClick={() => tapFoundation(slot)}
                            label={`Foundation ${slot + 1}: ${RANK_LABELS[cardRank(top)]}${SUIT_SYMBOLS[cardSuit(top)]}`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Tableau columns */}
                  <div className="flex gap-1.5 sm:gap-2" role="grid">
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
                            <CardSlot label={`Column ${ci + 1} — empty (any card may start it)`} active={Boolean(selection && !state.won && !paused)}>
                              <span className="text-[9px] font-bold text-slate-400">ANY</span>
                            </CardSlot>
                          )}
                          {col.map((card, idx) => {
                            const selCard = selHere && selection?.kind === "tableau" && idx >= selection.startIdx;
                            const hintedCard = hintFlash?.selection?.kind === "tableau" && hintFlash.selection.col === ci && idx >= hintFlash.selection.startIdx;
                            const overlap = idx === 0 ? 0 : "calc(var(--card-w) * -1.02)";
                            return (
                              <div key={`${ci}-${idx}`} className={idx === 0 ? "" : "relative"} style={idx === 0 ? undefined : { marginTop: overlap }}>
                                <PlayingCard
                                  card={card}
                                  selected={selCard}
                                  hinted={hintedCard}
                                  dimmed={paused || Boolean(state.won) || (selection !== null && !selHere && selection.kind !== "freecell" && selection.kind !== "foundation")}
                                  onClick={() => tapTableauCard(ci, idx)}
                                  label={`Column ${ci + 1}: ${RANK_LABELS[cardRank(card)]}${SUIT_SYMBOLS[cardSuit(card)]}`}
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
            accent="violet"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: state?.moves ?? 0, suffix: "moves" },

              { key: "found", icon: LayoutGrid, value: `${cardsDown}/52`, suffix: "up" },
            ]}
          >

            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" onClick={resetBoard} aria-label="Redeal"><RotateCcw className="h-3.5 w-3.5" /> Redeal</Button>
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px] text-emerald-700 dark:text-emerald-300" disabled={Boolean(state?.won)} onClick={runAutoFinish} aria-label="Auto-finish"><Wand2 className="h-3.5 w-3.5" /> Auto</Button>

            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as FreecellDifficulty)} className="h-8 shrink-0 rounded-lg border border-violet-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{FREECELL_LEVELS[id].label}</option>)}
              </select>
            ) : null}

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>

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
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} moves, {cardsDown}/52 on foundations, score {game ? freecellScore(game.state) : 0}) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="end-run-actions flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-violet-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>FreeCell Solitaire — one deck, eight columns, four foundations, and a handful of free cells.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — it sets how many free cells you get to park cards in.",
              "Click a card to pick it up, then click where it should go — a free cell, a tableau column, or a foundation.",
              "Tableau piles build down in rank with alternating colors. Any card may start an empty column.",
              "A stack moves as one unit only when it&apos;s a clean descending alternating-color run — and only if your free cells and empty columns give you enough reach (each one doubles it).",
              "Foundations build up in suit from Ace to King. All 52 cards on the foundations wins the game.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-violet-500/10 text-xs font-bold text-violet-700 dark:text-violet-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">The classic table score follows FreeCell rules — every move earns points, moving a foundation card back costs points, and a win earns a big bonus. Leaderboard/challenge points use the unified level scoring model.</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog open={infoModal === "controls"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-violet-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Click a free cell", "Parks or retrieves a single card"],
                ["Click a card", "Picks it up (with its stack)"],
                ["Click destination", "Plays the picked-up cards there"],
                ["Click same card", "Puts it back down"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-violet-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            FreeCell is the patience game that proved every deal is
            winnable: a single deck dealt face-up across eight columns,
            four foundations to build Ace to King, and a few precious
            free cells to park cards in. It became a computing legend
            in 1991 when Microsoft shipped it with Windows — and
            mathematicians later proved that with perfect play, every
            deal can be won.
          </p>
          <p>
            The deal is honest — nothing is hidden. Every card is face
            up from the start, so the challenge is pure planning:
            which cards to park, which stacks to break, and how to
            stretch your free cells and empty columns into longer and
            longer moves. Remove a free cell and the same deal turns
            from a stroll into a puzzle.
          </p>
          <p>
            This version deals four free-cell counts — from a
            generous six-cell beginner table down to a tight three-cell
            expert game — plus a daily challenge with a shared seed,
            head-to-head duels, FreeCell scoring, and persistent stats.
          </p>
        </div>
      </DialogContent>
    </Dialog>

  </main>;
}
