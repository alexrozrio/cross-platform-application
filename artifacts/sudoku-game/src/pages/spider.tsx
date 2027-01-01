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
  createSpiderGame, parseSpiderGame, spiderScore, serializeSpiderGame,
  dealSpiderStock, undoSpiderMove,
  moveSpiderTableauToTableau,
  isRedCard,
  cardRank, cardSuit, RANK_LABELS, SUIT_SYMBOLS,
  spiderProgress, suggestSpiderHint,
  spiderTableauRuns, collectSpiderRuns,
  SPIDER_LEVELS, SPIDER_DIFFICULTIES,
  type SpiderDifficulty, type SpiderGameState, type SpiderTableauRun,
} from "@/lib/spider";
import { recordSpiderCompletion } from "@/lib/spider-stats";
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

const SAVE_KEY = "brain-games-spider-session";

type SpiderReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type SpiderChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: SpiderDifficulty;
  seed: number;
  state: SpiderGameState;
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
    if (!raw || typeof raw.difficulty !== "string" || !SPIDER_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseSpiderGame(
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
  | null;

function sameSelection(a: Selection, b: Selection): boolean {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === "tableau" && b.kind === "tableau") return a.col === b.col && a.startIdx === b.startIdx;
  return true;
}

type RunGhost = { key: string; card: number; x: number; y: number; tx: number; ty: number; delay: number };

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
      className={`relative aspect-[5/9] shrink-0 select-none rounded-[4px] border text-left transition-all duration-100 sm:aspect-[5/8] ${
        faceDown
          ? "border-slate-500/60 bg-[repeating-linear-gradient(45deg,#1e3a8a_0_3px,#1d4ed8_3px_6px)] shadow-sm"
          : `bg-white shadow-sm ${red ? "text-red-600" : "text-slate-800"}`
      } ${selected ? "-translate-y-1 ring-2 ring-amber-400 shadow-lg" : ""} ${hinted ? "ring-2 ring-amber-300 animate-pulse" : ""} ${dimmed ? "opacity-60" : ""}`}
      style={{ width: "var(--card-w)" }}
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
      className={`grid aspect-[5/9] shrink-0 place-items-center rounded-[4px] border-2 border-dashed transition sm:aspect-[5/8] ${
        active ? "border-amber-400 bg-amber-50/60 dark:bg-amber-950/30" : "border-slate-400/40 bg-slate-700/30"
      }`}
      style={{ width: "var(--card-w)" }}
    >
      {children}
    </button>
  );
}

export default function SpiderPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = SPIDER_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? SPIDER_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? SPIDER_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<SpiderReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<SpiderChallengeResult | null>(null);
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
  const stateRef = React.useRef<SpiderGameState | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  const hintTimerRef = React.useRef<number | null>(null);
  const [runGhosts, setRunGhosts] = React.useState<RunGhost[] | null>(null);
  const [ghostFly, setGhostFly] = React.useState(false);
  const [dealAnim, setDealAnim] = React.useState<number[] | null>(null);
  const dealTimerRef = React.useRef<number | null>(null);
  const collectAnimRef = React.useRef(false);
  const colRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const runsRowRef = React.useRef<HTMLDivElement | null>(null);
  const boardRef = React.useRef<HTMLDivElement | null>(null);

  usePageMeta({
    title: "Spider Game | Play Brain Games",
    description: "Spider Solitaire — clear all eight same-suit King-to-Ace runs across ten columns. Four difficulty levels from 1-suit to deep 4-suit deals, daily challenges, and duels.",
    path: "/spider",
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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeSpiderGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    if (dealTimerRef.current) window.clearTimeout(dealTimerRef.current);
  }, []);

  const finishRound = React.useCallback((finalState: SpiderGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    const won = finalState.won;
    const score = spiderScore(finalState);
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
    recordSpiderCompletion(profileId, current.difficulty, SPIDER_LEVELS[current.difficulty].suitCount, finalState.moves, elapsedRef.current, score, won);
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

  /** Commit a fully-resolved engine state (collections already applied). */
  const commitState = (next: SpiderGameState) => {
    sounds.click();
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    setSelection(null);
    if (next.won) {
      sounds.note();
      winTimerRef.current = window.setTimeout(() => finishRound(next), 900);
    }
  };

  /**
   * Animate completed K→A runs: ghost cards fly one-by-one from the column
   * to the cleared-run indicator, then the collection is committed.
   */
  const launchRunClear = (next: SpiderGameState, runs: SpiderTableauRun[]) => {
    const board = boardRef.current;
    const row = runsRowRef.current;
    if (!board) {
      commitState(collectSpiderRuns(next));
      return;
    }
    const cardW = parseFloat(getComputedStyle(board).getPropertyValue("--card-w")) || 52;
    const isSm = window.matchMedia("(min-width: 640px)").matches;
    const cardH = cardW * (isSm ? 1.6 : 1.8);
    const step = cardW * (isSm ? 0.58 : 0.78); // net vertical offset between stacked cards (card height minus 1.02 overlap)
    const ghosts: RunGhost[] = [];
    let delay = 0;
    runs.forEach((run, runIdx) => {
      const colEl = colRefs.current[run.col];
      const colRect = colEl?.getBoundingClientRect();
      const badgeEl = row?.children[Math.min(next.foundationsCleared + runIdx, 7)] as HTMLElement | undefined;
      const target = badgeEl?.getBoundingClientRect() ?? row?.getBoundingClientRect();
      run.cards.forEach((card, j) => {
        const sx = colRect ? colRect.left + (colRect.width - cardW) / 2 : 0;
        const sy = colRect ? colRect.top + (run.startIdx + j) * step : 0;
        const tx = target ? target.left + target.width / 2 - cardW / 2 : 0;
        const ty = target ? target.top + target.height / 2 - cardH / 2 : 0;
        ghosts.push({ key: `${run.col}-${run.startIdx}-${j}`, card, x: sx, y: sy, tx, ty, delay });
        delay += 130;
      });
    });
    collectAnimRef.current = true;
    setRunGhosts(ghosts);
    setGhostFly(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setGhostFly(true)));
    window.setTimeout(() => {
      setRunGhosts(null);
      setGhostFly(false);
      collectAnimRef.current = false;
      const collected = collectSpiderRuns(next);
      const gained = collected.score - next.score;
      commitState(collected);
      if (gained > 0) toast.success(`Run cleared! +${gained} pts`);
      sounds.note();
    }, delay + 380);
  };

  /**
   * Player-move path: engine moves run with collection deferred so completed
   * runs can animate before being removed from the tableau.
   */
  const applyEngineMove = (next: SpiderGameState | null): boolean => {
    if (!next || collectAnimRef.current) return false;
    const runs = spiderTableauRuns(next);
    if (!runs.length) {
      commitState(next);
      return true;
    }
    sounds.click();
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    setSelection(null);
    launchRunClear(next, runs);
    return true;
  };

  const tapStock = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || collectAnimRef.current) return;
    setStarted(true);
    if (selection) { setSelection(null); return; }
    // Cards land one-by-one per column: remember which stock cards were dealt
    // so the render can stagger their deal-in animation (state commits atomically).
    const dealCards = current.stock.length >= 10 && current.tableau.every((col) => col.length > 0)
      ? current.stock.slice(-10)
      : null;
    if (!applyEngineMove(dealSpiderStock(current, { collect: false }))) return;
    if (dealCards) {
      setDealAnim(dealCards);
      if (dealTimerRef.current) window.clearTimeout(dealTimerRef.current);
      dealTimerRef.current = window.setTimeout(() => setDealAnim(null), 1400);
    }
  };

  const tapTableauCard = (col: number, idx: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || collectAnimRef.current) return;
    setStarted(true);
    const pile = current.tableau[col];
    if (idx < current.tableauHidden[col]) return; // face-down cards are not movable
    if (!selection) {
      const sel: Selection = { kind: "tableau", col, startIdx: idx };
      setSelection(sameSelection(selection, sel) ? null : sel);
      return;
    }
    // Attempt the move onto this column.
    let next: SpiderGameState | null = null;
    if (selection.kind === "tableau") next = moveSpiderTableauToTableau(current, selection.col, col, selection.startIdx, { collect: false });
    if (!applyEngineMove(next)) {
      // Illegal target — reselect the tapped card instead (common solitaire UX).
      const sel: Selection = { kind: "tableau", col, startIdx: idx };
      setSelection(sameSelection(selection, sel) ? null : sel);
    }
  };

  /** Tap an empty tableau column area → treated as a tableau target. */
  const tapTableauEmpty = (col: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || collectAnimRef.current) return;
    if (!selection || selection.kind !== "tableau") return;
    const next = moveSpiderTableauToTableau(current, selection.col, col, selection.startIdx, { collect: false });
    if (!applyEngineMove(next)) setSelection(null);
  };

  const undoMove = () => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || current.history.length === 0 || collectAnimRef.current) return;
    sounds.click();
    const next = undoSpiderMove(current);
    if (!next) return;
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
    setSelection(null);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused || collectAnimRef.current) return;
    sounds.click();
    const fresh = createSpiderGame(current.difficulty, current.seed);
    stateRef.current = fresh;
    setSelection(null);
    setHintFlash(null);
    setGame((g) => g ? { ...g, state: fresh } : g);
  };

  // Hint: applies the engine's suggested move, then flashes what happened.
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || collectAnimRef.current) return;
    const hint = suggestSpiderHint(current);
    if (!hint) return;
    let next: SpiderGameState | null = null;
    let label = "";
    let sel: Selection = null;
    switch (hint.type) {
      case "deal": next = dealSpiderStock(current); label = "Deal a stock row"; break;
      case "tableau-tableau": next = moveSpiderTableauToTableau(current, hint.fromCol, hint.toCol, hint.startIdx); label = `Column ${hint.fromCol + 1} → column ${hint.toCol + 1}`; sel = { kind: "tableau", col: hint.fromCol, startIdx: hint.startIdx }; break;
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
          const created = await customFetch<{ id: number }>("/api/spider-games", {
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
      let result: SpiderReward;
      try {
        result = await customFetch<SpiderReward>(`/api/spider-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: spiderProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/spider-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["spider-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Spider] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: SpiderDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createSpiderGame(level, boardSeed),
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    winTimerRef.current = null;
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false); setSelection(null); setHintFlash(null);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/spider?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/spider?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/spider?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/spider-games", {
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
    const requestedDifficulty = query.get("difficulty") as SpiderDifficulty | null;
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
        const detail = await customFetch<SpiderChallengeResult>(`/api/spider-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/spider");
    const cfg = SPIDER_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `🃏 ${cfg.label} Spider: ${game.state.won ? "won" : "gave up"} in ${fmt(elapsed)} with a score of ${spiderScore(game.state).toLocaleString()}!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Spider result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#7c3aed",
        filename: "spider-result.png",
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
    const cfg = SPIDER_LEVELS[game.difficulty];
    const won = game.state.won;
    const runsDown = game.state.foundationsCleared;
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "🃏"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Spider" : "Spider"} {won ? "won" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "All eight runs cleared!" : "Run ended"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} moves · {runsDown}/8 runs cleared</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily deal</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=spider")}><Trophy className="h-4 w-4"/> Return to Spider challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = SPIDER_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-violet-500 bg-violet-50 dark:bg-violet-950/30" : "border-border hover:border-violet-300 hover:bg-violet-50/60 dark:hover:bg-violet-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.suitCount} suit{level.suitCount === 1 ? "" : "s"} · {level.stockDeals} stock deal{level.stockDeals === 1 ? "" : "s"}</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/spider-daily-challenge" hrefFor={(c) => `/spider?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/spider-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/spider")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=spider")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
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

  const cfg = game ? SPIDER_LEVELS[game.difficulty] : null;
  const state = game?.state ?? null;
  const runsDown = state ? state.foundationsCleared : 0;

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Spider"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Clear all eight runs"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"spider"}
      className="border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-amber-50 shadow-violet-500/10 dark:border-violet-800/60 dark:from-violet-950/60 dark:via-card dark:to-amber-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className="grid gap-4 sm:gap-5">
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/spider?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-violet-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-violet-50 dark:border-violet-800/50 dark:hover:bg-violet-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-violet-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-violet-700 dark:text-violet-300">Resume Spider</span><span className="block text-xs text-muted-foreground">{SPIDER_LEVELS[saved.difficulty].label} · {saved.state.moves} moves</span></span><span className="text-lg text-violet-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-violet-200/80 bg-gradient-to-br from-white via-violet-50 to-amber-50 p-3 shadow-xl shadow-violet-500/10 dark:border-violet-800/50 dark:from-card dark:via-violet-950/35 dark:to-amber-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-violet-300/25 blur-2xl dark:bg-violet-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-violet-200/70 bg-white/65 px-3 py-3 dark:border-violet-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="spider" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to play?</h2><p className="text-xs leading-relaxed text-muted-foreground">Click a card to pick it up, then click where it should go. Build same-suit sequences down to Ace — eight complete runs wins.</p></div>
              <div className="flex items-center gap-1 rounded-lg border border-violet-200/70 bg-white/70 p-1.5 dark:border-violet-800/50 dark:bg-slate-950/30">
                {["A", "K"].map((r) => <span key={r} className="grid h-6 w-5 place-items-center rounded bg-white text-[11px] font-black text-violet-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-violet-300 dark:ring-slate-600">{r}</span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-violet-700 dark:text-violet-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = SPIDER_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-violet-200/80 bg-gradient-to-br from-violet-50 to-amber-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-violet-400 hover:shadow-md active:scale-[0.98] dark:border-violet-800/60 dark:from-violet-950/45 dark:to-amber-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-violet-500/10 text-violet-600 group-hover:bg-violet-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.suitCount} suit{level.suitCount === 1 ? "" : "s"} · {level.stockDeals} stock deal{level.stockDeals === 1 ? "" : "s"}</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=spider")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-violet-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-violet-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/spider")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-violet-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-violet-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/spider-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-violet-100 dark:border-violet-800/40 dark:bg-violet-950/40 dark:hover:bg-violet-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Spider</span><span className="block text-xs text-muted-foreground">One shared deal each day</span></span>
            <span className="text-violet-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"spider"}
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
            id="spider-guidance"
            title="More Spider guidance"
            className="rounded-2xl border border-violet-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Spider</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Click a card to pick it up, then click a destination to play
                  it. Tableau piles build down in rank regardless of suit, but
                  only same-suit sequences move as a stack. Complete
                  King-to-Ace runs of one suit are cleared automatically.
                </p>
              </div>
              <div className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
                <article>
                  <h3 className="font-semibold text-foreground">Free the face-down cards</h3>
                  <p className="mt-1">Every face-down card in the tableau is potential. Moves that uncover them are almost always worth more than tidy stacks.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Any card fills an empty column</h3>
                  <p className="mt-1">Unlike Klondike, any card or sequence can start a column. Empty columns are precious — the stock can&apos;t be dealt while one exists.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Build same-suit runs</h3>
                  <p className="mt-1">A stack only moves as a unit when every card shares one suit in descending order. Mixing suits strands cards until you split them back out.</p>
                </article>
                <article>
                  <h3 className="font-semibold text-foreground">Spend stock deals wisely</h3>
                  <p className="mt-1">Each stock deal drops one card on every column. Dealing into a messier board is almost always better than dealing into a tidy one.</p>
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
              ref={boardRef}
              className="min-h-[calc(100dvh-25rem)] max-h-[calc(100dvh-16rem)] overflow-auto rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-900 to-emerald-950 p-2.5 shadow-lg shadow-emerald-950/30 sm:p-4 lg:min-h-0 lg:max-h-none"
              style={{ "--card-w": "clamp(18px, min(calc((100cqw - 54px) / 10), 9dvh), 66px)", containerType: "inline-size" } as React.CSSProperties}
            >
              {state && cfg ? (
                <div className="mx-auto w-full" style={{ maxWidth: "calc(10 * var(--card-w) + 9 * 6px + 24px)" }}>
                  {/* Top row: stock deal button | cleared-run indicators */}
                  <div className="mb-3 flex items-start justify-between gap-1 sm:gap-3">
                    <div className="flex items-start gap-1 sm:gap-3">
                      {/* Stock — deals one row of 10 when no column is empty */}
                      {(() => {
                        const dealsLeft = Math.floor(state.stock.length / 10);
                        const canDeal = dealsLeft > 0 && state.tableau.every((col) => col.length > 0);
                        const blockedByEmpty = dealsLeft > 0 && !canDeal;
                        return state.stock.length > 0 ? (
                          <div className="flex items-start gap-1.5">
                            <PlayingCard card={-1} faceDown label={`Stock, ${dealsLeft} deal${dealsLeft === 1 ? "" : "s"} left`} onClick={tapStock} dimmed={paused || Boolean(state.won) || !canDeal} />
                            <span className={`pt-1 text-[10px] font-bold ${blockedByEmpty ? "text-amber-300/90" : "text-slate-300/80"}`}>
                              {blockedByEmpty ? "fill columns first" : `${dealsLeft} deal${dealsLeft === 1 ? "" : "s"}`}
                            </span>
                          </div>
                        ) : (
                          <CardSlot label="Stock empty" active={false}>
                            <span className="text-[10px] font-bold text-slate-400">EMPTY</span>
                          </CardSlot>
                        );
                      })()}
                    </div>
                    {/* Cleared same-suit runs — mini card indicators */}
                    <div ref={runsRowRef} className="flex items-center gap-1.5" aria-label={`${state.foundationsCleared} of 8 runs cleared`}>
                      {Array.from({ length: 8 }, (_, i) => {
                        const cleared = i < state.foundationsCleared;
                        return (
                          <span
                            key={i}
                            title={cleared ? `Run ${i + 1} cleared` : `Run ${i + 1} pending`}
                            className={`relative grid w-[clamp(18px,5.5vw,40px)] place-items-center rounded-md border aspect-[5/7] text-[9px] font-black shadow-sm sm:w-10 sm:text-[10px] ${
                              cleared
                                ? "border-emerald-200/80 bg-gradient-to-b from-emerald-300 to-emerald-500 text-emerald-950"
                                : "border-white/15 bg-slate-800/80 text-white/30"
                            }`}
                          >
                            {cleared ? <Check className="h-3 w-3 sm:h-4 sm:w-4" strokeWidth={3.5} /> : i + 1}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tableau columns */}
                  <div className="flex gap-1 sm:gap-2 lg:min-h-[54dvh]" role="grid">
                    {state.tableau.map((col, ci) => {
                      const selHere = selection?.kind === "tableau" && selection.col === ci;
                      return (
                        <div
                          key={`col-${ci}`}
                          ref={(el) => { colRefs.current[ci] = el; }}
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
                            const faceDown = idx < state.tableauHidden[ci];
                            const selCard = selHere && selection?.kind === "tableau" && idx >= selection.startIdx;
                            const hintedCard = hintFlash?.selection?.kind === "tableau" && hintFlash.selection.col === ci && idx >= hintFlash.selection.startIdx;
                            const overlap = idx === 0 ? 0 : "calc(var(--card-w) * -1.02)";
                            const isDealt = dealAnim !== null && !faceDown && idx === col.length - 1 && card === dealAnim[ci];
                            return (
                              <div
                                key={`${ci}-${idx}`}
                                className={`${idx === 0 ? "" : "relative"} ${isDealt ? "spider-deal-in" : ""}`}
                                style={{ ...(idx === 0 ? {} : { marginTop: overlap }), ...(isDealt ? { animationDelay: `${ci * 80}ms` } : {}) }}
                              >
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
              {/* Flying cards for animated run collection */}
              {runGhosts?.map((g) => (
                <div
                  key={g.key}
                  className="pointer-events-none fixed z-50"
                  style={{
                    left: g.x,
                    top: g.y,
                    transform: ghostFly ? `translate(${g.tx - g.x}px, ${g.ty - g.y}px)` : "none",
                    opacity: ghostFly ? 0 : 1,
                    transition: `transform 300ms ease-in ${g.delay}ms, opacity 300ms ease-in ${g.delay}ms`,
                  }}
                >
                  <PlayingCard card={g.card} />
                </div>
              ))}
            </div>
          </div>
          <GameStatsBar
            accent="violet"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: state?.moves ?? 0, suffix: "moves" },

              { key: "runs", icon: LayoutGrid, value: `${runsDown}/8`, suffix: "cleared" },
            ]}
          >

            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" onClick={resetBoard} aria-label="Redeal"><RotateCcw className="h-3.5 w-3.5" /> Redeal</Button>

            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as SpiderDifficulty)} className="h-8 shrink-0 rounded-lg border border-violet-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{SPIDER_LEVELS[id].label}</option>)}
              </select>
            ) : null}

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>

          {/* Stock deals remaining */}
          {state && state.stock.length > 0 && (
            <p className="mt-1 text-center text-[11px] text-muted-foreground">
              Stock deals left: <span className="font-bold text-foreground">{Math.floor(state.stock.length / 10)}</span>
              {state.tableau.some((col) => col.length === 0) ? " — fill every column before dealing" : ""}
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
        <p className="text-sm text-muted-foreground">Your progress ({game?.state.moves ?? 0} moves, {runsDown}/8 runs cleared, score {game ? spiderScore(game.state) : 0}) will be saved now. Only points for progress made are earned — no XP, gems, or achievements.</p>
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
          <p>Spider Solitaire — two decks, ten columns, and eight complete runs to clear.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — it sets how many suits are in play and how deep the tableau starts.",
              "Click the stock to deal one card onto every column (only when no column is empty). Click a card to pick it up, then click where it should go.",
              "Tableau piles build down in rank regardless of suit. A multi-card stack only moves when every card shares one suit in descending order.",
              "Any card or sequence may fill an empty column. When a column&apos;s top thirteen cards form a same-suit King-to-Ace run, they are cleared automatically.",
              "You win when all eight runs are cleared. Stuck? Undo (Z), reset (R), or use a hint.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-violet-500/10 text-xs font-bold text-violet-700 dark:text-violet-300">{index + 1}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <p className="pt-1">The classic table score follows Spider rules — tableau moves earn points and each cleared run earns a big bonus, with a win bonus on top. Leaderboard/challenge points use the unified level scoring model.</p>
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
                ["Click stock", "Deals one card onto each column"],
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
            Spider Solitaire is the patience classic that trades
            foundations for a single, sprawling goal: two decks dealt
            across ten columns, where every completed same-suit
            King-to-Ace run vanishes from the board. With one, two or
            four suits in play, the same deal can be a gentle stroll or
            a brutal logic puzzle — and it has challenged card players
            for over a century.
          </p>
          <p>
            The deal is simple: ten columns of face-down and face-up
            cards, and a stock that deals one row at a time — but only
            while every column stays occupied. The challenge is pure
            sequencing: every face-down card is a locked door, every
            mixed-suit stack is a knot, and every stock deal is a
            commitment you can&apos;t take back.
          </p>
          <p>
            This version deals four rule sets from a forgiving
            single-suit beginner table to a deep four-suit expert deal —
            plus a daily challenge with a shared seed, head-to-head
            duels, Spider scoring, and persistent stats.
          </p>
        </div>
      </DialogContent>
    </Dialog>

  </main>;
}
