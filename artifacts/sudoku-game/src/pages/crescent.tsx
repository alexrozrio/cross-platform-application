import React from "react";
import { useLocation, useSearch } from "wouter";
import { BookOpen, Check, Clock3, Flag, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, Wand2, X, Zap, RefreshCw } from "lucide-react";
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
  createCrescentGame, parseCrescentGame, crescentScore, serializeCrescentGame,
  undoCrescentMove, autoCompleteCrescent,
  moveTableauToTableau, moveTableauToFoundation, moveFoundationTransfer,
  redealCrescent, tableauTop, foundationTarget,
  isRedCard,
  cardRank, cardSuit, RANK_LABELS, SUIT_SYMBOLS,
  crescentProgress, suggestCrescentHint,
  CRESCENT_LEVELS, CRESCENT_DIFFICULTIES,
  type CrescentDifficulty, type CrescentGameState,
} from "@/lib/crescent";
import { recordCrescentCompletion } from "@/lib/crescent-stats";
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

const SAVE_KEY = "brain-games-crescent-session";

type CrescentReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type CrescentChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: CrescentDifficulty;
  seed: number;
  state: CrescentGameState;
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
    if (!raw || typeof raw.difficulty !== "string" || !CRESCENT_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseCrescentGame(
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
  | { kind: "tableau"; pile: number }
  | { kind: "foundation"; dir: "up" | "down"; suit: number }
  | null;

function sameSelection(a: Selection, b: Selection): boolean {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === "tableau" && b.kind === "tableau") return a.pile === b.pile;
  if (a.kind === "foundation" && b.kind === "foundation") return a.dir === b.dir && a.suit === b.suit;
  return true;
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
      } ${selected ? "-translate-y-1 ring-2 ring-sky-400 shadow-lg" : ""} ${hinted ? "ring-2 ring-sky-300 animate-pulse" : ""} ${dimmed ? "opacity-60" : ""}`}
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

/** Empty slot shown where a card could go (foundations). */
function CardSlot({ children, label, onClick, active = false }: { children?: React.ReactNode; label: string; onClick?: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`grid shrink-0 place-items-center rounded-[4px] border-2 border-dashed transition ${
        active ? "border-sky-400 bg-sky-50/60 dark:bg-sky-950/30" : "border-slate-400/40 bg-slate-700/30"
      }`}
      style={{ width: "var(--card-w)", aspectRatio: "5 / 7" }}
    >
      {children}
    </button>
  );
}

export default function CrescentPage() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = CRESCENT_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? CRESCENT_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? CRESCENT_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<CrescentReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<CrescentChallengeResult | null>(null);
  const [infoModal, setInfoModal] = React.useState<"rules" | "controls" | "backstory" | null>(null);
  const [endConfirm, setEndConfirm] = React.useState(false);
  const [runFinished, setRunFinished] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [selection, setSelection] = React.useState<Selection>(null);
  const [hintFlash, setHintFlash] = React.useState<{ selection: Selection; label: string } | null>(null);
  // Laptop (≥1024px) gets the radial layout — foundations in the center with the
  // 16 piles on an ellipse around them. Smaller screens keep the arc layout.
  const [isWide, setIsWide] = React.useState(false);
  React.useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setIsWide(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  useInterstitialAfterGame(Boolean(game && runFinished), Boolean(game && started && !runFinished));
  const activeGameRef = React.useRef(game);
  activeGameRef.current = game;
  const pendingGameRef = React.useRef<{ savedAt: number; promise: Promise<number | null> } | null>(null);
  const directStartHandledRef = React.useRef(false);
  const finishedRef = React.useRef(false);
  const winTimerRef = React.useRef<number | null>(null);
  const stateRef = React.useRef<CrescentGameState | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  const hintTimerRef = React.useRef<number | null>(null);

  usePageMeta({
    title: "Crescent Game | Play Brain Games",
    description: "Crescent Solitaire — build eight foundations from sixteen tableau piles across two decks. Four redeal difficulties, daily challenges, and duels.",
    path: "/crescent",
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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeCrescentGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
  }, []);

  const finishRound = React.useCallback((finalState: CrescentGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = crescentScore(finalState);
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setSelection(null);
    setHintFlash(null);
    if (won) {
      setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3200);
    }
    recordCrescentCompletion(profileId, current.difficulty, CRESCENT_LEVELS[current.difficulty].redeals, finalState.moves, elapsedRef.current, score, won);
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
  const applyMove = (next: CrescentGameState | null) => {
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

  /** Tap a tableau pile — select its top card, or move the selected card
   *  onto it when the tap lands on a different pile. */
  const tapPile = (pile: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    setStarted(true);
    const top = tableauTop(current, pile);
    if (top === null) {
      setSelection(null);
      return;
    }
    if (selection?.kind === "tableau" && selection.pile !== pile) {
      const card = tableauTop(current, selection.pile);
      if (card !== null) {
        const next = moveTableauToTableau(current, selection.pile, pile);
        if (next) { applyMove(next); return; }
        // Not a tableau build — try sending the selected card to a foundation.
        const target = foundationTarget(current, card);
        if (target) { applyMove(moveTableauToFoundation(current, selection.pile, target)); return; }
      }
    }
    if (selection?.kind === "foundation") {
      // A foundation card was selected — try transferring it to the
      // opposite foundation of the same suit.
      const next = moveFoundationTransfer(current, selection.dir, selection.suit);
      if (next) { applyMove(next); return; }
      setSelection(null);
    }
    // Re-select this pile's top card (or deselect when tapping it again).
    setSelection((sel) => (sel?.kind === "tableau" && sel.pile === pile ? null : { kind: "tableau", pile }));
  };

  /** Tap a foundation — send the selected tableau card to its foundation
   *  (the engine routes by the card's suit), or select the foundation's top
   *  card for an up↔down transfer. */
  const tapFoundation = (dir: "up" | "down", suit: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    setStarted(true);
    if (selection?.kind === "tableau") {
      const card = tableauTop(current, selection.pile);
      const target = card !== null ? foundationTarget(current, card) : null;
      if (target) { applyMove(moveTableauToFoundation(current, selection.pile, target)); return; }
      // Doesn't fit any foundation — flash the card's suit foundation as a hint.
      if (card !== null) {
        const cs = cardSuit(card);
        setHintFlash({ selection: { kind: "foundation", dir, suit: cs }, label: `${RANK_LABELS[cardRank(card)]}${SUIT_SYMBOLS[cs]} doesn't fit a foundation yet` });
        if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
        hintTimerRef.current = window.setTimeout(() => setHintFlash(null), 1200);
      }
      setSelection(null);
      return;
    }
    if (selection?.kind === "foundation" && selection.dir !== dir && selection.suit === suit) {
      const next = moveFoundationTransfer(current, selection.dir, selection.suit);
      if (next) { applyMove(next); return; }
      setSelection(null);
      return;
    }
    // Select this foundation's top card for a possible transfer (a lone base
    // card cannot move, so only piles with 2+ cards are selectable).
    const pile = dir === "up" ? current.upFoundations[suit] : current.downFoundations[suit];
    if (pile.length > 1) {
      setSelection((sel) =>
        sel?.kind === "foundation" && sel.dir === dir && sel.suit === suit ? null : { kind: "foundation", dir, suit });
    } else {
      setSelection(null);
    }
  };

  /** Redeal button: rotate every pile's bottom card to the top. */
  const tapRedeal = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won) return;
    setStarted(true);
    applyMove(redealCrescent(current));
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || current.history.length === 0) return;
    sounds.click();
    const next = undoCrescentMove(current);
    if (!next) return;
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    setSelection(null);
  };

  /** Foundation slot button — shared by the arc (mobile) and radial (laptop) layouts. */
  const foundationButton = (dir: "up" | "down", suit: number) => {
    if (!state) return null;
    const pile = dir === "up" ? state.upFoundations[suit] : state.downFoundations[suit];
    const topCard = pile[pile.length - 1];
    const selHere = selection?.kind === "foundation" && selection.dir === dir && selection.suit === suit;
    const hintedHere = hintFlash?.selection?.kind === "foundation" && hintFlash.selection.dir === dir && hintFlash.selection.suit === suit;
    return (
      <button
        key={dir}
        type="button"
        onClick={() => tapFoundation(dir, suit)}
        disabled={state.won || paused}
        aria-label={`${dir === "up" ? "Up" : "Down"} foundation ${SUIT_SYMBOLS[suit]} — ${pile.length} cards`}
        className={`relative rounded-[4px] transition ${selHere ? "-translate-y-1 ring-2 ring-sky-300" : ""} ${hintedHere ? "ring-2 ring-sky-300 animate-pulse" : ""}`}
        style={{ width: "calc(1.05 * (var(--card-w)))", aspectRatio: "5 / 7" }}
      >
        {topCard !== undefined ? (
          <span className={`absolute inset-0 grid place-items-center rounded-[4px] border bg-white shadow-sm ${isRedCard(topCard) ? "text-rose-600" : "text-slate-800"}`}>
            <span className="flex flex-col items-center leading-none">
              <span className="font-black" style={{ fontSize: "calc(var(--card-w) * 0.34)" }}>{RANK_LABELS[cardRank(topCard)]}</span>
              <span style={{ fontSize: "calc(var(--card-w) * 0.3)" }}>{SUIT_SYMBOLS[cardSuit(topCard)]}</span>
            </span>
          </span>
        ) : (
          <span className="absolute inset-0 rounded-[4px] border-2 border-dashed border-slate-400/40 bg-slate-700/30" />
        )}
        {pile.length > 1 && (
          <span className="absolute -bottom-1.5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-slate-700 px-1 font-black text-white" style={{ fontSize: "max(8px, calc(var(--card-w) * 0.24))" }}>
            {pile.length}
          </span>
        )}
        <span className={`absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full px-1 font-black text-white ${dir === "up" ? "bg-sky-600" : "bg-amber-600"}`} style={{ fontSize: "max(8px, calc(var(--card-w) * 0.24))" }}>
          {dir === "up" ? "A→K" : "K→A"}
        </span>
      </button>
    );
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused) return;
    sounds.click();
    const fresh = createCrescentGame(current.difficulty, current.seed);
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
    const hint = suggestCrescentHint(current);
    if (!hint) return;
    let next: CrescentGameState | null = null;
    let label = "";
    let sel: Selection = null;
    switch (hint.type) {
      case "foundation": next = moveTableauToFoundation(current, hint.pile, hint.target); label = "Send a card to a foundation"; sel = { kind: "tableau", pile: hint.pile }; break;
      case "tableau": next = moveTableauToTableau(current, hint.from, hint.to); label = "Build on a tableau pile"; sel = { kind: "tableau", pile: hint.from }; break;
      case "transfer": next = moveFoundationTransfer(current, hint.from, hint.suit); label = "Transfer between foundations"; sel = { kind: "foundation", dir: hint.from, suit: hint.suit }; break;
      case "redeal": next = redealCrescent(current); label = "Redeal — rotate every pile"; break;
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
        tapRedeal();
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
          const created = await customFetch<{ id: number }>("/api/crescent-games", {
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
      let result: CrescentReward;
      try {
        result = await customFetch<CrescentReward>(`/api/crescent-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: crescentProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/crescent-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["crescent-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Crescent] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: CrescentDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createCrescentGame(level, boardSeed),
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    winTimerRef.current = null;
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false); setSelection(null); setHintFlash(null);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/crescent?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/crescent?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/crescent?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/crescent-games", {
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
    const requestedDifficulty = query.get("difficulty") as CrescentDifficulty | null;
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
        const detail = await customFetch<CrescentChallengeResult>(`/api/crescent-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/crescent");
    const cfg = CRESCENT_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🃏 ${cfg.label} Crescent: ${game.state.won ? "won" : "gave up"} in ${fmt(elapsed)} with a score of ${crescentScore(game.state).toLocaleString()}!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Crescent result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#d97706",
        filename: "crescent-result.png",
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
    const cfg = CRESCENT_LEVELS[game.difficulty];
    const won = game.state.won;
    const finalScore = crescentScore(game.state);
    const cardsDown = 96 - game.state.tableau.reduce((n, pile) => n + pile.length, 0);
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-4 px-3 py-5 sm:px-6 sm:py-8">
      {showConfetti && <Confetti />}
      <section className={`relative isolate overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-center text-white shadow-xl sm:p-6 ${won ? "from-sky-500 via-orange-500 to-yellow-500 shadow-sky-500/20" : "from-slate-600 via-slate-700 to-slate-800 shadow-slate-500/20"}`}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🌙"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-white/75">{game.dailyDate ? "Daily Crescent" : "Crescent"} {won ? "won" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Crescent cleared!" : "Run ended"}</h1>
          <p className="text-sm text-white/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} moves · {cardsDown}/96 cleared · Score {finalScore.toLocaleString()}</p>
          {game.dailyDate && <p className="text-sm font-semibold text-white/90">📅 Today&apos;s shared daily deal</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-sky-100">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-white">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=crescent")}><Trophy className="h-4 w-4"/> Return to Crescent challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = CRESCENT_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-sky-500 bg-sky-50 dark:bg-sky-950/30" : "border-border hover:border-sky-300 hover:bg-sky-50/60 dark:hover:bg-sky-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.redeals} redeal{level.redeals === 1 ? "" : "s"}</span>
            </button>;
          })}
        </div>
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/crescent-daily-challenge" hrefFor={(c) => `/crescent?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/crescent-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/crescent")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=crescent")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Moves", value: `${game.state.moves.toLocaleString()}` },
          { icon: LayoutGrid, label: "Score", value: finalScore.toLocaleString() },
          { icon: Zap, label: "Result", value: won ? "Won" : "Open" },
        ].map(({ icon: Icon, label, value }) => <div key={label} className="space-y-1 rounded-xl border bg-card p-3 text-center sm:p-4"><Icon className="mx-auto h-4 w-4 text-sky-600"/><p className="text-base font-black tabular-nums sm:text-lg">{value}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>)}
      </div>

      {game.challengeId && <section className="rounded-xl border border-sky-200 bg-card p-4 text-center dark:border-sky-800" aria-live="polite">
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

  const cfg = game ? CRESCENT_LEVELS[game.difficulty] : null;
  const state = game?.state ?? null;
  const cardsDown = state ? 96 - state.tableau.reduce((n, pile) => n + pile.length, 0) : 0;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Crescent"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Clear all 96 tableau cards"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"crescent"}
      className="border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-sky-50 shadow-sky-500/10 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-sky-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className="grid gap-4 sm:gap-5">
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => setLocation("/crescent?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-sky-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-sky-50 dark:border-sky-800/50 dark:hover:bg-sky-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-sky-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-sky-700 dark:text-sky-300">Resume Crescent</span><span className="block text-xs text-muted-foreground">{CRESCENT_LEVELS[saved.difficulty].label} · {saved.state.moves} moves</span></span><span className="text-lg text-sky-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-sky-200/80 bg-gradient-to-br from-white via-sky-50 to-sky-50 p-3 shadow-xl shadow-sky-500/10 dark:border-sky-800/50 dark:from-card dark:via-sky-950/35 dark:to-sky-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-sky-300/25 blur-2xl dark:bg-sky-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-sky-200/70 bg-white/65 px-3 py-3 dark:border-sky-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="crescent" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to play?</h2><p className="text-xs leading-relaxed text-muted-foreground">Move cards onto foundations and matching tableau piles — same suit, one rank apart (A↔K wraps). Clear all 96 tableau cards to win.</p></div>
              <div className="flex items-center gap-1 rounded-lg border border-sky-200/70 bg-white/70 p-1.5 dark:border-sky-800/50 dark:bg-slate-950/30">
                {["A", "K"].map((r) => <span key={r} className="grid h-6 w-5 place-items-center rounded bg-white text-[11px] font-black text-sky-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-sky-300 dark:ring-slate-600">{r}</span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = CRESCENT_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-sky-200/80 bg-gradient-to-br from-sky-50 to-sky-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md active:scale-[0.98] dark:border-sky-800/60 dark:from-sky-950/45 dark:to-sky-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-sky-500/10 text-sky-600 group-hover:bg-sky-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.redeals} redeal{level.redeals === 1 ? "" : "s"}</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=crescent")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-sky-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-sky-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/crescent")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-sky-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-sky-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/crescent-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-sky-100 dark:border-sky-800/40 dark:bg-sky-950/40 dark:hover:bg-sky-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Crescent</span><span className="block text-xs text-muted-foreground">One shared deal each day</span></span>
            <span className="text-sky-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"crescent"}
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
            id="crescent-guidance"
            title="More Crescent guidance"
            className="rounded-2xl border border-sky-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Crescent</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Crescent deals two decks into sixteen piles of six, with eight foundations —
                  one building up from each Ace, one down from each King. Only a pile's top card
                  can move, and empty piles can't be refilled. The puzzle is sequencing the
                  in-suit chains and spending redeals wisely.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Foundations first</h3>
                  <p className="mt-1">Every card you send to a foundation is permanent progress. When a pile's top card fits a foundation, take it before hunting for tableau builds.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Keep suits paired</h3>
                  <p className="mt-1">Each suit has two foundations — one climbing A→K, one descending K→A. A card that doesn't fit its own tableau chain may still belong on a foundation.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Ranks wrap A↔K</h3>
                  <p className="mt-1">A King builds on an Ace and an Ace on a King, so a pile's top card often unlocks the card buried beneath it.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Spend redeals late</h3>
                  <p className="mt-1">A redeal rotates every pile's bottom card to the top — a fresh set of playable cards. Save them for when no foundation or tableau move exists.</p>
                </article>
              </div>
            </section>
          </MobileContentDisclosure>

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <div className="game-top-controls mb-2 flex flex-nowrap items-center gap-1 overflow-x-auto justify-center rounded-xl border border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-sky-100 px-2 py-1.5 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-sky-950/60 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3">
            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as CrescentDifficulty)} className="h-8 shrink-0 rounded-lg border border-sky-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-sky-400 dark:border-sky-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{CRESCENT_LEVELS[id].label}</option>)}
              </select>
            ) : null}
            <Button variant="outline" size="sm" className="hidden h-8 shrink-0 gap-1 px-2 lg:inline-flex" disabled={state?.won || paused || state === null || state.redealsLeft <= 0} onClick={tapRedeal} aria-label={`Shuffle piles — ${state?.redealsLeft ?? 0} redeals left`}><RefreshCw className="h-4 w-4" /><span>Shuffle</span>{state && state.redealsLeft > 0 ? <span className="rounded-full bg-sky-100 px-1.5 text-[10px] font-black text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">{state.redealsLeft}</span> : null}</Button>
            {paused && !state?.won && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-sky-100 px-2.5 font-bold text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" disabled={Boolean(state?.won)} onClick={() => setPaused((p) => !p)}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)}><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </div>

          {/* Felt board */}
          <div className="relative mx-auto w-full max-w-[720px] lg:max-w-[800px]">
            <div
              className="overflow-x-auto rounded-2xl bg-gradient-to-br from-sky-800 via-sky-900 to-sky-950 p-2.5 shadow-lg shadow-sky-950/30 sm:p-4"
              style={{ "--card-w": isWide ? "clamp(32px, min(5.5vw, 8dvh), 46px)" : "clamp(24px, min(8.7vw, 10dvh), 40px)" } as React.CSSProperties}
            >
              {state && cfg ? (
                <div className="relative mx-auto w-full" style={{ maxWidth: "100%" }}>
                  <Button variant="outline" size="sm" className="absolute left-1/2 top-1/2 z-20 h-8 -translate-x-1/2 -translate-y-1/2 gap-1 rounded-full border-sky-300 bg-sky-50/95 px-2.5 text-[11px] text-sky-800 shadow-md backdrop-blur-sm dark:border-sky-700 dark:bg-slate-900/95 dark:text-sky-200 lg:hidden" disabled={state.won || paused || state.redealsLeft <= 0} onClick={tapRedeal} aria-label={`Shuffle piles — ${state.redealsLeft} redeals left`}><RefreshCw className="h-3.5 w-3.5" /> Shuffle{state.redealsLeft > 0 ? <span className="rounded-full bg-sky-100 px-1.5 text-[10px] font-black text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">{state.redealsLeft}</span> : null}</Button>
                  {isWide ? (
                    /* Laptop radial layout — foundations in the center, 16 piles on an
                       ellipse around them. Each pile's stack points away from center
                       so top cards stay on the inner ring, clear of neighbors. */
                    <div className="relative mx-auto" style={{ width: "calc(12.6 * (var(--card-w)))", height: "calc(13.8 * (var(--card-w)))" }}>
                      <div role="grid" aria-label="Tableau">
                        {/* Paint order follows anchor height — sets lower on screen
                            render on top, so edge piles tuck under their neighbors. */}
                        {[...state.tableau.keys()].sort((a, b) =>
                          Math.sin(a * (Math.PI / 8)) - Math.sin(b * (Math.PI / 8))
                        ).map((pileIndex) => {
                          const pile = state.tableau[pileIndex];
                          const phi = pileIndex * (Math.PI / 8);
                          const ax = 6.3 + 5.6 * Math.cos(phi);
                          const ay = 6.9 + 4.0 * Math.sin(phi);
                          const dir = Math.sin(phi) < 0 ? -1 : 1;
                          // Buried cards are border-only — a tight step tucks them
                          // under the top card so neighboring pile stacks don't collide.
                          const step = 0.13;
                          const selHere = selection?.kind === "tableau" && selection.pile === pileIndex;
                          const hintedHere = hintFlash?.selection?.kind === "tableau" && hintFlash.selection.pile === pileIndex;
                          return (
                            <div key={pileIndex} className="absolute" style={{ left: `calc(${(ax - 0.5).toFixed(3)} * (var(--card-w)))`, top: `calc(${(ay - 0.7).toFixed(3)} * (var(--card-w)))`, width: "var(--card-w)" }}>
                              {pile.length === 0 ? (
                                <div className="rounded-[4px] border border-dashed border-white/15 bg-white/5" style={{ width: "var(--card-w)", aspectRatio: "5 / 7", opacity: 0.35 }} aria-hidden="true" />
                              ) : pile.map((card, ci) => {
                                const isTop = ci === pile.length - 1;
                                const off = Number((dir * (pile.length - 1 - ci) * step).toFixed(3));
                                if (!isTop) {
                                  // Buried cards render as plain card backs — count only.
                                  return (
                                    <div key={ci} className="absolute left-0" style={{ top: `calc(${off} * (var(--card-w)))`, width: "var(--card-w)" }}>
                                      <div className="rounded-[4px] border border-white/15 bg-white/5 shadow-sm" style={{ width: "var(--card-w)", aspectRatio: "5 / 7" }} aria-hidden="true" />
                                    </div>
                                  );
                                }
                                return (
                                  <div key={ci} className="absolute left-0" style={{ top: `calc(${off} * (var(--card-w)))`, width: "var(--card-w)" }}>
                                    <PlayingCard
                                      card={card}
                                      selected={isTop && selHere}
                                      hinted={isTop && hintedHere}
                                      dimmed={paused || Boolean(state.won)}
                                      onClick={() => tapPile(pileIndex)}
                                      label={`Pile ${pileIndex + 1} top: ${RANK_LABELS[cardRank(card)]}${SUIT_SYMBOLS[cardSuit(card)]}`}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                      {/* Foundations — center deck: up row (A→K) over down row (K→A) */}
                      <div className="absolute left-1/2 top-1/2 z-10 grid -translate-x-1/2 -translate-y-1/2 grid-cols-4 justify-items-center gap-x-[0.15em] gap-y-[0.4em]" role="group" aria-label="Foundations" style={{ width: "calc(4.6 * (var(--card-w)))" }}>
                        {[0, 1, 2, 3].map((suit) => <React.Fragment key={`u${suit}`}>{foundationButton("up", suit)}</React.Fragment>)}
                        {[0, 1, 2, 3].map((suit) => <React.Fragment key={`d${suit}`}>{foundationButton("down", suit)}</React.Fragment>)}
                      </div>
                    </div>
                  ) : (
                    <>
                  {/* Foundations — 4 suits × (up A→K, down K→A), inside the arc */}
                  <div className="absolute left-1/2 top-[5%] z-10 flex -translate-x-1/2 gap-[0.1em]" role="group" aria-label="Foundations">
                    {[0, 1, 2, 3].map((suit) => (
                      <React.Fragment key={suit}>
                        {foundationButton("up", suit)}
                        {foundationButton("down", suit)}
                      </React.Fragment>
                    ))}
                  </div>

                  {/* Mobile: two rows of 8 piles — a shallow cap row on top and a
                      smile row below — so the board fits phone width while using
                      the spare vertical space. Buried cards are border-only. */}
                  <div className="relative mx-auto" role="grid" aria-label="Tableau" style={{ width: "calc(9.7 * (var(--card-w)))", height: "calc(9.9 * (var(--card-w)))" }}>
                    {state.tableau.map((pile, pileIndex) => {
                      const topRow = pileIndex < 8;
                      const j = topRow ? pileIndex : pileIndex - 8;
                      const t = j / 7;
                      // Row spans 9.05 card-widths — inset 0.325w centers it in the 9.7w board.
                      const x = 0.325 + j * 1.15;
                      const y = topRow ? 2.7 - 0.8 * Math.sin(Math.PI * t) : 6.2 + 0.8 * Math.sin(Math.PI * t);
                      const selHere = selection?.kind === "tableau" && selection.pile === pileIndex;
                      const hintedHere = hintFlash?.selection?.kind === "tableau" && hintFlash.selection.pile === pileIndex;
                      const step = 0.18;
                      return (
                        <div key={pileIndex} className="absolute" style={{ left: `calc(${x} * (var(--card-w)))`, top: `calc(${y} * (var(--card-w)))`, width: "var(--card-w)" }}>
                          {pile.length === 0 ? (
                            <div className="rounded-[4px] border border-dashed border-white/15 bg-white/5" style={{ width: "var(--card-w)", aspectRatio: "5 / 7", opacity: 0.35 }} aria-hidden="true" />
                          ) : pile.map((card, ci) => {
                            const isTop = ci === pile.length - 1;
                            const off = ci * step;
                            if (!isTop) {
                              return (
                                <div key={ci} className="absolute left-0" style={{ top: `calc(${off} * (var(--card-w)))`, width: "var(--card-w)" }}>
                                  <div className="rounded-[4px] border border-white/15 bg-white/5 shadow-sm" style={{ width: "var(--card-w)", aspectRatio: "5 / 7" }} aria-hidden="true" />
                                </div>
                              );
                            }
                            return (
                              <div key={ci} className="absolute left-0" style={{ top: `calc(${off} * (var(--card-w)))`, width: "var(--card-w)" }}>
                                <PlayingCard
                                  card={card}
                                  selected={selHere}
                                  hinted={hintedHere}
                                  dimmed={paused || Boolean(state.won)}
                                  onClick={() => tapPile(pileIndex)}
                                  label={`Pile ${pileIndex + 1} top: ${RANK_LABELS[cardRank(card)]}${SUIT_SYMBOLS[cardSuit(card)]}`}
                                />
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                    </>
                  )}
                </div>
              ) : null}
            </div>
          </div>
          <GameStatsBar
            accent="sky"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: state?.moves ?? 0, suffix: "moves" },
              { key: "score", icon: Check, value: `${state ? crescentScore(state) : 0}`, suffix: "pts" },
              { key: "found", icon: LayoutGrid, value: `${cardsDown}/96`, suffix: "cleared" },
            ]}
          >
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" disabled={state?.history.length === 0 || state?.won} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-3.5 w-3.5" /> Undo</Button>
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" onClick={resetBoard} aria-label="Restart"><RotateCcw className="h-3.5 w-3.5" /> Restart</Button>
            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px] text-sky-700 dark:text-sky-300" disabled={Boolean(state?.won)} onClick={() => { const next = autoCompleteCrescent(stateRef.current!); if (next !== stateRef.current) applyMove(next); }} aria-label="Auto-finish"><Wand2 className="h-3.5 w-3.5" /> Auto</Button>
          </GameStatsBar>

          <p className="mt-1 text-center text-[11px] text-muted-foreground">
            {hintFlash
              ? `Hint: ${hintFlash.label}`
              : "Click a pile top, then a destination · Z undo · R shuffle"}
          </p>
        </section>}
      </section>
    </div>

    <Dialog open={endConfirm} onOpenChange={setEndConfirm}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>End this run?</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} moves, {cardsDown}/96 cleared, score {game ? crescentScore(game.state) : 0}) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setEndConfirm(false)}>Keep playing</Button>
          <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={endRunEarly}>End run</Button>
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={infoModal === "rules"} onOpenChange={(open) => !open && setInfoModal(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-sky-600" /> Rules</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Crescent Solitaire — two decks: 96 cards in sixteen piles of six, eight foundations.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — it sets how many pile-rotating redeals you get.",
              "Click a pile to pick up its top card, then click a destination: a foundation, or another pile whose top card is the same suit and one rank away (A↔K wraps).",
              "Empty piles cannot be refilled — plan moves so you never strand a card.",
              "Each suit has two foundations: one builds up from Ace to King, the other down from King to Ace.",
              "When stuck, use a redeal to rotate every pile — the bottom card of each pile becomes its new top. You get a limited number.",
              "Clear all 96 tableau cards onto the foundations to win.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sky-500/10 text-xs font-bold text-sky-700 dark:text-sky-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">Score follows Crescent rules — foundation cards earn the most, tableau moves earn a little, redeals cost points, and a win earns a big bonus.</p>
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
            <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Click a tableau pile", "Picks up its top card"],
                ["Click a foundation or pile", "Moves the picked-up card there if it fits"],
                ["Click a foundation twice", "Selects its top card for an up-down transfer"],
                ["Click Shuffle", "Rotates every pile — costs one redeal"],
                ["Auto button", "Sends every playable card to foundations"],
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
                ["R", "Shuffle every pile (uses a redeal)"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-sky-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Crescent Solitaire — also known as La Demi-Lune or Refuge —
            is a classic patience game played with two full decks. Its
            name comes from the crescent-shaped arc the sixteen tableau
            piles form, and it has been a fixture of card-game collections
            for well over a century.
          </p>
          <p>
            The rules are deceptively simple: only a pile's top card can
            move, and it can land on a foundation of its suit — one
            climbing from Ace to King, one descending from King to Ace —
            or on another pile whose top card shares its suit and sits
            exactly one rank away, with Kings wrapping to Aces. Empty
            piles can never be refilled, so every move must be planned.
            When no move exists, a redeal rotates the bottom card of
            every pile to the top, dealing a fresh set of options.
          </p>
          <p>
            This version deals four redeal counts — from six generous
            rotations for relaxed play down to the classic three for
            experts — plus a daily challenge with a shared seed,
            head-to-head duels, Crescent scoring, and persistent stats.
          </p>
        </div>
      </DialogContent>
    </Dialog>

  </main>;
}
