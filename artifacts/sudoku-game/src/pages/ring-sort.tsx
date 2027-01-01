import React from "react";
import { useLocation } from "wouter";
import { useResumeSearch } from "@/hooks/use-resume-search";
import { BookOpen, Check, CircleDot, Clock3, Flag, Home, Keyboard, LayoutGrid, Move, Pause, Play, RotateCcw, Scroll, Share2, Timer, Trophy, Undo2, X, Zap } from "lucide-react";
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
  createRingSortGame, parseRingSortGame, ringSortScore, serializeRingSortGame,
  applyRingSortRunMove, ringSortRunMoveCount, findRingSortAutoFinish,
  undoRingSortMove, canMoveRing, suggestRingSortMove, isPegUniform,
  RING_SORT_LEVELS, RING_SORT_COLORS, RING_SORT_DIFFICULTIES,
  type RingSortDifficulty, type RingSortGameState, type RingSortHintMove,
  ringSortProgress,
} from "@/lib/ring-sort";
import { recordRingSortCompletion } from "@/lib/ring-sort-stats";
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

const SAVE_KEY = "brain-games-ring-sort-session";
const MOVE_MS = 550;
const RING_GAP_MS = 70;

// Donut ring geometry (viewBox 48x34, center 24,13): closed annulus — outer
// ellipse rx21/ry11, inner hole rx8/ry4.2 — so the pole shows through the hole.
const DONUT_PATH =
  "M45 13a21 11 0 1 1-42 0 21 11 0 1 1 42 0Z" +
  "M32 13a8 4.2 0 1 0-16 0 8 4.2 0 1 0 16 0Z";
// Top/bottom halves of the same annulus, split at the horizontal midline —
// the pole renders between them so the far arc sits behind it and the near
// arc in front, like a real ring on a stick.
const DONUT_TOP = "M16 13L3 13A21 11 0 0 1 45 13L32 13A8 4.2 0 0 0 16 13Z";
const DONUT_BOTTOM = "M16 13L3 13A21 11 0 0 0 45 13L32 13A8 4.2 0 0 1 16 13Z";

const darkenHex = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  if (Number.isNaN(n)) return hex;
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
};

function RingDonut({ hex, half = "full", className, x, y, width, height }: { hex: string; half?: "full" | "top" | "bottom"; className?: string; x?: number; y?: number; width?: number; height?: number }) {
  const dark = darkenHex(hex, 0.45);
  return (
    <svg viewBox="0 0 48 34" className={className} x={x} y={y} width={width} height={height} aria-hidden="true">
      <defs>
        <linearGradient id="rs-shade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="33.6" y2="34">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="38%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id="rs-hole" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0.72" />
        </linearGradient>
        <radialGradient id="rs-sheen" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {half === "full" && (<>
        {/* side wall — darker copy shifted down gives the donut its thickness */}
        <path d={DONUT_PATH} fillRule="evenodd" fill={dark} transform="translate(0 2.6)" />
        {/* top face */}
        <path d={DONUT_PATH} fillRule="evenodd" fill={hex} />
        {/* cylindrical shading for roundness */}
        <path d={DONUT_PATH} fillRule="evenodd" fill="url(#rs-shade)" />
        {/* deep hole — translucent so the pole shows through the middle */}
        <ellipse cx="24" cy="13" rx="8" ry="4.2" fill="url(#rs-hole)" />
        {/* inner edge shadow (bottom) and light (top) */}
        <path d="M16 13a8 4.2 0 0 0 16 0" fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth="1.4" />
        <path d="M16 13a8 4.2 0 0 1 16 0" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
        {/* polished specular sheen on the upper band */}
        <ellipse cx="17" cy="9" rx="6.2" ry="2.1" fill="url(#rs-sheen)" opacity="0.9" transform="rotate(-18 17 9)" />
        {/* outer rim light on top, shadow on bottom */}
        <path d="M3 13a21 11 0 0 1 42 0" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="1.6" />
        <path d="M3 13a21 11 0 0 0 42 0" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="1.6" />
      </>)}
      {half === "top" && (<>
        {/* far arc of the band — renders behind the pole */}
        <path d={DONUT_TOP} fill={hex} />
        <path d={DONUT_TOP} fill="url(#rs-shade)" />
        {/* polished specular sheen on the upper band */}
        <ellipse cx="17" cy="9" rx="6.2" ry="2.1" fill="url(#rs-sheen)" opacity="0.9" transform="rotate(-18 17 9)" />
        {/* inner edge light + outer rim light */}
        <path d="M16 13a8 4.2 0 0 1 16 0" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
        <path d="M3 13a21 11 0 0 1 42 0" fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="1.6" />
      </>)}
      {half === "bottom" && (<>
        {/* near arc of the band — renders in front of the pole; darker copy
            shifted down gives the donut its side-wall thickness */}
        <path d={DONUT_BOTTOM} fill={dark} transform="translate(0 2.6)" />
        <path d={DONUT_BOTTOM} fill={hex} />
        <path d={DONUT_BOTTOM} fill="url(#rs-shade)" />
        {/* inner edge shadow + outer rim shadow */}
        <path d="M16 13a8 4.2 0 0 0 16 0" fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth="1.4" />
        <path d="M3 13a21 11 0 0 0 42 0" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="1.6" />
      </>)}
    </svg>
  );
}

type RingSortReward = { points: number; xpEarned: number; gemsEarned: number; moves: number; score: number; won?: boolean; isPersonalBest?: boolean; offline?: boolean };
type RingSortChallengeResult = { id: number; status: string; challengerId: number; challengedId: number; winnerId: number | null; challengerUsername: string; challengedUsername: string; challengerPoints: number | null; challengedPoints: number | null; challengerScore: number | null; challengedScore: number | null; challengerWon: boolean | null; challengedWon: boolean | null; challengerElapsedSeconds: number | null; challengedElapsedSeconds: number | null };

type SavedGame = {
  difficulty: RingSortDifficulty;
  seed: number;
  state: RingSortGameState;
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
    if (!raw || typeof raw.difficulty !== "string" || !RING_SORT_LEVELS[raw.difficulty]) return null;
    if (typeof raw.seed !== "number" || !Number.isInteger(raw.seed) || raw.seed <= 0) return null;
    const state = parseRingSortGame(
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

export default function RingSortPage() {
  const [, setLocation] = useLocation();
  const { search, resumeNonce, requestResume } = useResumeSearch();
  const query = new URLSearchParams(search);
  const { profileId } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId as number);
  const queryClient = useQueryClient();
  const sounds = useSound(profile?.soundEnabled);
  const gameMode = profile?.gameMode ?? "4all";
  const availableDifficulties = RING_SORT_DIFFICULTIES.filter((id) =>
    gameMode === "children" ? RING_SORT_LEVELS[id].mode === "baby" :
      gameMode === "adult" ? RING_SORT_LEVELS[id].mode === "adult" : true,
  );
  const [game, setGame] = React.useState<SavedGame | null>(null);
  const [elapsed, setElapsed] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [hasSavedGame, setHasSavedGame] = React.useState(false);
  const [reward, setReward] = React.useState<RingSortReward | null>(null);
  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardError, setRewardError] = React.useState<string | null>(null);
  const [challengeResult, setChallengeResult] = React.useState<RingSortChallengeResult | null>(null);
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
  const stateRef = React.useRef<RingSortGameState | null>(null);
  const selectedRef = React.useRef<number | null>(null);
  const elapsedRef = React.useRef(0);
  elapsedRef.current = elapsed;
  // Move animation: each ring of the moved same-color run arcs src→dst in
  // sequence; the state commits once when the last ring lands.
  const [moveAnim, setMoveAnim] = React.useState<{ src: number; dst: number; color: number; ringIdx: number; total: number } | null>(null);
  // Same-color rings adjacent to a landed ring do a small settle hop once the move commits.
  const [settleAnim, setSettleAnim] = React.useState<{ peg: number; slot: number }[] | null>(null);
  const movingRef = React.useRef(false);
  const settleTimerRef = React.useRef<number | null>(null);
  const ringStepRef = React.useRef<number | null>(null);
  const autoTimerRef = React.useRef<number | null>(null);
  const autoQueueRef = React.useRef<RingSortHintMove[] | null>(null);
  const autoPlayingRef = React.useRef(false);
  const pegsWrapRef = React.useRef<HTMLDivElement | null>(null);
  const pegRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  usePageMeta({
    title: "Ring Sort Game | Play Brain Games",
    description: "Slide colored rings between pegs until every peg holds a single color. Plan each move carefully — a classic ring-sort puzzle with four difficulty levels, daily challenges, and duels.",
    path: "/ring-sort",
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
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...game, state: serializeRingSortGame(game.state), elapsed }));
        setHasSavedGame(true);
      } catch { /* Storage is optional. */ }
    }
  }, [game, elapsed, runFinished]);

  React.useEffect(() => () => {
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    if (ringStepRef.current) window.clearTimeout(ringStepRef.current);
    if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
  }, []);

  const finishRound = React.useCallback((finalState: RingSortGameState) => {
    const current = activeGameRef.current;
    if (!current || finishedRef.current) return;
    finishedRef.current = true;
    autoQueueRef.current = null;
    autoPlayingRef.current = false;
    if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    if (ringStepRef.current) window.clearTimeout(ringStepRef.current);
    const won = finalState.won;
    const score = ringSortScore(current.difficulty, elapsedRef.current, finalState.moves);
    const updated: SavedGame = { ...current, state: { ...finalState, won } };
    setGame(updated);
    setRunFinished(true);
    setSelectedPeg(null);
    if (won) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
      sounds.complete();
    } else {
      sounds.gameover();
    }
    const level = RING_SORT_LEVELS[current.difficulty];
    recordRingSortCompletion(profileId, current.difficulty, level.colors, finalState.moves, elapsedRef.current, score, won);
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

  // Plays the arc animation for a run move ring-by-ring, then commits `next`.
  // onDone fires after commit only when the game wasn't won.
  const playMoveAnim = (src: number, dst: number, color: number, total: number, next: RingSortGameState, onDone?: () => void) => {
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    setSettleAnim(null);
    setSelectedPeg(null);
    movingRef.current = true;
    setMoveAnim({ src, dst, color, ringIdx: 0, total });
    sounds.click();
    const step = (idx: number) => {
      ringStepRef.current = window.setTimeout(() => {
        if (idx + 1 < total) {
          sounds.place();
          setMoveAnim((a) => (a ? { ...a, ringIdx: idx + 1 } : a));
          step(idx + 1);
          return;
        }
        ringStepRef.current = null;
        movingRef.current = false;
        setMoveAnim(null);
        stateRef.current = next;
        setGame((g) => g ? { ...g, state: next } : g);
        // Same-color rings next to the move also settle: the ring now exposed on
        // the source peg (if it matches) and the ring the moved ring landed on.
        const settle: { peg: number; slot: number }[] = [];
        const srcLen = next.pegs[src].length;
        if (srcLen > 0 && next.pegs[src][srcLen - 1] === color) settle.push({ peg: src, slot: srcLen - 1 });
        const dstLen = next.pegs[dst].length;
        if (dstLen >= 2 && next.pegs[dst][dstLen - 2] === color) settle.push({ peg: dst, slot: dstLen - 2 });
        if (settle.length > 0) {
          setSettleAnim(settle);
          settleTimerRef.current = window.setTimeout(() => setSettleAnim(null), 520);
        }
        if (next.won) {
          sounds.note();
          winTimerRef.current = window.setTimeout(() => finishRound(next), 950);
        } else {
          onDone?.();
        }
      }, MOVE_MS + RING_GAP_MS);
    };
    step(0);
  };

  // Auto-finish: when the remaining position can be won by pure same-color
  // merges, play those moves automatically with the same animation.
  const runAutoStep = () => {
    const queue = autoQueueRef.current;
    const current = stateRef.current;
    if (!queue || queue.length === 0 || !current || current.won) {
      autoQueueRef.current = null;
      autoPlayingRef.current = false;
      return;
    }
    const { src, dst } = queue[0];
    autoQueueRef.current = queue.slice(1);
    const next = applyRingSortRunMove(current, src, dst);
    if (!next) { runAutoStep(); return; }
    const level = RING_SORT_LEVELS[current.difficulty];
    const count = ringSortRunMoveCount(current.pegs, level.capacity, src, dst);
    const color = current.pegs[src][current.pegs[src].length - 1];
    playMoveAnim(src, dst, color, count, next, () => {
      if (autoQueueRef.current && autoQueueRef.current.length > 0) {
        autoTimerRef.current = window.setTimeout(runAutoStep, 380);
      } else {
        autoQueueRef.current = null;
        autoPlayingRef.current = false;
      }
    });
  };

  const maybeAutoFinish = () => {
    const current = stateRef.current;
    if (!current || current.won || autoPlayingRef.current) return;
    // Auto-finish only when every pole already holds a single color but a
    // color is still split across pegs — then smaller same-color stacks merge
    // into bigger ones automatically until each color sits on one pole.
    if (!current.pegs.every(isPegUniform)) return;
    const level = RING_SORT_LEVELS[current.difficulty];
    const seq = findRingSortAutoFinish(current.pegs, level.capacity, true);
    if (!seq || seq.length === 0) return;
    autoQueueRef.current = seq;
    autoPlayingRef.current = true;
    autoTimerRef.current = window.setTimeout(runAutoStep, 420);
  };

  const move = (src: number, dst: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || movingRef.current || autoPlayingRef.current) return;
    const level = RING_SORT_LEVELS[current.difficulty];
    const count = ringSortRunMoveCount(current.pegs, level.capacity, src, dst);
    if (count === 0) return;
    const next = applyRingSortRunMove(current, src, dst);
    if (!next) return;
    setStarted(true);
    const color = current.pegs[src][current.pegs[src].length - 1];
    playMoveAnim(src, dst, color, count, next, maybeAutoFinish);
  };

  const tapPeg = (index: number) => {
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || movingRef.current || autoPlayingRef.current) return;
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
    if (!current || !game || runFinished || paused || current.won || movingRef.current || autoPlayingRef.current || current.history.length === 0) return;
    sounds.click();
    const next = undoRingSortMove(current);
    if (!next) return;
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    setSettleAnim(null);
    stateRef.current = next;
    setGame((g) => g ? { ...g, state: next } : g);
  };

  const resetBoard = () => {
    const current = game;
    if (!current || runFinished || paused || movingRef.current || autoPlayingRef.current) return;
    sounds.click();
    const fresh = createRingSortGame(current.difficulty, current.seed);
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    setSettleAnim(null);
    stateRef.current = fresh;
    setSelectedPeg(null);
    setGame((g) => g ? { ...g, state: fresh } : g);
  };

  // Hint: 1-ply solver suggests the best peg-to-peg ring move.
  const [hintMove, setHintMove] = React.useState<RingSortHintMove | null>(null);
  const hintTimerRef = React.useRef<number | null>(null);
  const applyHint = React.useCallback((earnedViaAd: boolean) => {
    void earnedViaAd;
    const current = stateRef.current;
    if (!current || !game || runFinished || paused || current.won || movingRef.current || autoPlayingRef.current) return;
    const move = suggestRingSortMove(current);
    if (!move) return;
    sounds.click();
    setHintMove(move);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintMove(null), 3500);
    setGame((g) => (g ? { ...g, hintsUsed: (g.hintsUsed ?? 0) + 1 } : g));
  }, [game, runFinished, paused, sounds]);
  const hint = useGameHint(game?.hintsUsed ?? 0, applyHint);
  React.useEffect(() => () => { if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current); }, []);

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
          const created = await customFetch<{ id: number }>("/api/ring-sort-games", {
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
      let result: RingSortReward;
      try {
        result = await customFetch<RingSortReward>(`/api/ring-sort-games/${gameId}/complete`, {
          method: "POST",
          body: JSON.stringify({
            elapsedSeconds: finalElapsed,
            moves: completed.state.moves,
            score: finalScore,
            won,
            progress: ringSortProgress(completed.state),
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
        queryClient.invalidateQueries({ queryKey: [`/api/ring-sort-daily-challenge/status/${profileId}`] });
        queryClient.invalidateQueries({ queryKey: ["ring-sort-challenges"] });
        queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
        window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, { detail: { profileId } }));
      }
    } catch (error) {
      console.error("[Ring Sort] Could not save completion rewards:", error);
      if (activeGameRef.current?.savedAt === completed.savedAt) {
        setReward({ points: 0, xpEarned: 0, gemsEarned: 0, moves: completed.state.moves, score: finalScore, won, offline: true });
        setRewardError(error instanceof Error ? error.message : "Unknown API error");
      }
    } finally {
      if (activeGameRef.current?.savedAt === completed.savedAt) setRewardLoading(false);
    }
  };

  const startGame = (level: RingSortDifficulty, dailyDate?: string, seed?: number, existingGameId?: number, challengeId?: number) => {
    sounds.click();
    directStartHandledRef.current = true;
    const savedAt = Date.now();
    const boardSeed = seed ?? Math.floor(Math.random() * 2_147_483_647) + 1;
    const nextGame: SavedGame = {
      difficulty: level, seed: boardSeed,
      state: createRingSortGame(level, boardSeed),
      elapsed: 0, savedAt,
      ...(dailyDate ? { dailyDate } : {}), ...(existingGameId ? { gameId: existingGameId } : {}), ...(challengeId ? { challengeId } : {}),
    };
    stateRef.current = nextGame.state;
    if (winTimerRef.current) window.clearTimeout(winTimerRef.current);
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    if (ringStepRef.current) window.clearTimeout(ringStepRef.current);
    if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    setSettleAnim(null);
    setMoveAnim(null);
    autoQueueRef.current = null;
    autoPlayingRef.current = false;
    setGame(nextGame); setReward(null); setRewardError(null); setRewardLoading(false); setRunFinished(false); setPaused(false); setStarted(false); setSelectedPeg(null);
    setElapsed(0); setChallengeResult(null); finishedRef.current = false;
    setLocation(dailyDate
      ? `/ring-sort?play=1&dailyDate=${dailyDate}&difficulty=${level}&seed=${boardSeed}`
      : challengeId
        ? `/ring-sort?play=1&challengeId=${challengeId}&gameId=${existingGameId}&difficulty=${level}&seed=${boardSeed}`
        : `/ring-sort?play=1&difficulty=${level}&seed=${boardSeed}`);
    if (existingGameId) {
      pendingGameRef.current = { savedAt, promise: Promise.resolve(existingGameId) };
      return;
    }
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5000);
      try {
        const { id } = await customFetch<{ id: number }>("/api/ring-sort-games", {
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
    const requestedDifficulty = query.get("difficulty") as RingSortDifficulty | null;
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
        const detail = await customFetch<RingSortChallengeResult>(`/api/ring-sort-challenges/${game.challengeId}`);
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
    const url = appShareUrlForPath("/ring-sort");
    const cfg = RING_SORT_LEVELS[game.difficulty];
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const rewardLine = reward && !reward.offline
      ? `+${reward.points.toLocaleString()} pts · +${reward.xpEarned} XP · +${reward.gemsEarned} 💎`
      : null;
    const lines = [
      `💍 ${cfg.label} Ring Sort: ${game.state.won ? "all pegs sorted!" : "gave up"} in ${fmt(elapsed)} with ${game.state.moves} moves!`,
      rewardLine,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${url}`,
    ].filter((line): line is string => Boolean(line));
    try {
      const result = await shareOrDownloadShareCard({
        title: "Ring Sort result",
        lines,
        shareText: lines.join("\n"),
        shareUrl: url,
        accent: "#0891b2",
        filename: "ring-sort-result.png",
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
    const cfg = RING_SORT_LEVELS[game.difficulty];
    const won = game.state.won;
    const sortedCount = game.state.pegs.filter((t) => t.length === cfg.capacity && t.every((c) => c === t[0])).length;
    return <main className="mx-auto w-full max-w-lg md:max-w-2xl lg:max-w-4xl space-y-3 px-3 pt-3 pb-5 sm:px-6 sm:pt-4 sm:pb-8">
      {showConfetti && <Confetti />}
      <section className="relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-center text-primary-foreground shadow-lg sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/15" />
        <div className="relative z-10 space-y-2">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/20 text-3xl">{won ? "🏆" : "💍"}</div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary-foreground/75">{game.dailyDate ? "Daily Ring Sort" : "Ring Sort"} {won ? "sorted" : "ended"}</p>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{won ? "Every peg sorted!" : "Run ended"}</h1>
          <p className="text-sm text-primary-foreground/85">{cfg.label} · {fmt(elapsed)} · {game.state.moves.toLocaleString()} moves · {sortedCount}/{game.state.pegs.length} pegs clean</p>
          {game.dailyDate && <p className="text-sm font-semibold text-primary-foreground/90">📅 Today&apos;s shared daily puzzle</p>}
          {reward?.isPersonalBest && <p className="pt-1 text-sm font-bold text-primary-foreground">🏆 New personal best score!</p>}
          {game.challengeId && <p className="pt-1 text-sm font-bold text-primary-foreground">⚔️ Challenge score submitted</p>}
          <GameResultEarned reward={reward} loading={rewardLoading} error={rewardError} className="pt-1" />
          <Button variant="secondary" className="mt-2 gap-2" onClick={() => void shareResult()}><Share2 className="h-4 w-4"/> Share your result</Button>
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        {game.challengeId
          ? <Button className="w-full gap-2" onClick={() => setLocation("/challenges?tab=ring-sort")}><Trophy className="h-4 w-4"/> Return to Ring Sort challenge</Button>
          : <Button className="w-full gap-2" onClick={() => startGame(game.difficulty, game.dailyDate, game.seed, undefined, undefined)}><RotateCcw className="h-4 w-4"/> Play again · {cfg.label}</Button>}
        <div className="grid grid-cols-2 gap-2">
          {availableDifficulties.map((id) => {
            const level = RING_SORT_LEVELS[id];
            const active = id === game.difficulty;
            return <button key={id} type="button" onClick={() => startGame(id)} className={`min-h-14 rounded-xl border-2 px-3 py-2 text-left transition ${active ? "border-violet-500 bg-violet-50 dark:bg-violet-950/30" : "border-border hover:border-violet-300 hover:bg-violet-50/60 dark:hover:bg-violet-950/20"}`}>
              <span className="block text-sm font-bold">{level.label}{active ? " · Current" : ""}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{level.colors} colors · {level.pegs} pegs</span>
            </button>;
          })}
        </div>
        <AchievementUnlockInline />
        {game.dailyDate && <DailyChallengePlayNav dailyDate={game.dailyDate} endpoint="/api/ring-sort-daily-challenge" hrefFor={(c) => `/ring-sort?start=1&dailyDate=${c.date}&difficulty=${c.difficulty}&seed=${c.seed}`} />}
        {!game.dailyDate && !game.challengeId && <Button variant="outline" className="w-full gap-2" onClick={() => setLocation("/ring-sort-challenge")}><Flag className="h-4 w-4"/> Try today&apos;s daily challenge</Button>}
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setGame(null)}><LayoutGrid className="h-4 w-4"/> Game home</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/ring-sort")}><Trophy className="h-4 w-4"/> Leaderboard</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=ring-sort")}><LayoutGrid className="h-4 w-4"/> My stats</Button>
          <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4"/> Home</Button>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3">
        {[
          {icon: Timer, label: "Time", value: fmt(elapsed) },
          { icon: Check, label: "Moves", value: `${game.state.moves.toLocaleString()}` },
          { icon: Zap, label: "Result", value: won ? "Sorted" : "Open" },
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

  const cfg = game ? RING_SORT_LEVELS[game.difficulty] : null;
  const capacity = cfg?.capacity ?? 4;
  const pegBaseH = capacity * 25 + 14;
  const pegMaxH = capacity * 44 + 26;
  const pegHeight = `clamp(${pegBaseH}px, ${(pegMaxH / 12.8).toFixed(2)}vw, ${pegMaxH}px)`;
  const sortedCount = game ? game.state.pegs.filter((t) => t.length === capacity && t.every((c) => c === t[0])).length : 0;
  // While rings arc between pegs, render a preview: src already popped the
  // departed rings, dst shows only the rings that have already landed.
  // Plain computation (not a hook) — this component has early result-screen returns.
  const viewPegs = !game || !moveAnim ? game?.state.pegs : (() => {
    const pegs = game.state.pegs.map((p) => [...p]);
    const { src, dst, color, ringIdx } = moveAnim;
    pegs[src] = pegs[src].slice(0, Math.max(0, pegs[src].length - ringIdx - 1));
    for (let i = 0; i < ringIdx; i++) pegs[dst].push(color);
    return pegs;
  })();

  return <main className={`mx-auto w-full px-3 py-3 sm:px-6 sm:py-8 ${game ? "max-w-3xl" : "max-w-lg md:max-w-2xl lg:max-w-6xl"}`}>
    {showConfetti && <Confetti />}
    <GamePageHeader
      title={"Ring Sort"}
      subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Sort every color"}
      backLabel={game ? "Back" : "Home"}
      onBack={() => (game ? setGame(null) : setLocation("/"))}
      gameId={"ring-sort"}
      className="border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-purple-50 shadow-violet-500/10 dark:border-violet-800/60 dark:from-violet-950/60 dark:via-card dark:to-purple-950/60"
      onHelp={() => setInfoModal("rules")}
    />
    <div className={`grid gap-4 sm:gap-5 ${game ? "" : "grid-cols-1"}`}>
      <section className="min-w-0 space-y-3 sm:space-y-4">
        {!game ? <>
          {hasSavedGame && (() => { const saved = loadSaved(); return saved ? <button onClick={() => requestResume("/ring-sort?resume=1")} className="flex w-full items-center gap-3 rounded-xl border-2 border-violet-300/60 bg-card px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-violet-50 dark:border-violet-800/50 dark:hover:bg-violet-950/30"><RotateCcw className="h-4 w-4 shrink-0 text-violet-600"/><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-violet-700 dark:text-violet-300">Resume Ring Sort</span><span className="block text-xs text-muted-foreground">{RING_SORT_LEVELS[saved.difficulty].label} · {saved.state.moves} moves</span></span><span className="text-lg text-violet-600">→</span></button> : null; })()}
          <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="relative isolate overflow-hidden rounded-2xl border-2 border-violet-200/80 bg-gradient-to-br from-white via-violet-50 to-purple-50 p-3 shadow-xl shadow-violet-500/10 dark:border-violet-800/50 dark:from-card dark:via-violet-950/35 dark:to-purple-950/40 sm:p-5">
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-violet-300/25 blur-2xl dark:bg-violet-400/10" />
            <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-violet-200/70 bg-white/65 px-3 py-3 dark:border-violet-800/50 dark:bg-slate-950/20 sm:flex">
              <GameCover game="ring-sort" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
              <div className="min-w-0 flex-1"><h2 className="font-serif text-lg font-bold">Ready to move?</h2><p className="text-xs leading-relaxed text-muted-foreground">Tap a peg, then tap another to move. Group every color into its own peg to win.</p></div>
              <div className="hidden grid-cols-3 gap-1 rounded-lg border border-violet-200/70 bg-white/70 p-1 sm:grid dark:border-violet-800/50 dark:bg-slate-950/30">
                {[0, 1, 2].map((i) => <span key={i} className="grid h-3 w-3 place-items-center"><span className={`h-2.5 w-2.5 rounded-sm ${RING_SORT_COLORS[i].bg}`} /></span>)}
              </div>
            </div>
            <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-violet-700 dark:text-violet-300 sm:block">Choose Difficulty</p>
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
              {availableDifficulties.map((id) => {
                const level = RING_SORT_LEVELS[id];
                return <button key={id} onClick={() => startGame(id)} className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-violet-200/80 bg-gradient-to-br from-violet-50 to-purple-50 p-2 text-center shadow-sm sm:p-3 transition-all hover:-translate-y-0.5 hover:border-violet-400 hover:shadow-md active:scale-[0.98] dark:border-violet-800/60 dark:from-violet-950/45 dark:to-purple-950/40">
                  <span className="grid h-8 w-8 place-items-center sm:h-9 sm:w-9 rounded-xl bg-violet-500/10 text-violet-600 group-hover:bg-violet-500/20"><LevelTierIcon label={level.label} /></span>
                  <span className="text-sm font-bold leading-tight">{level.label}</span>
                  <span className="text-[10px] leading-tight text-muted-foreground">{level.colors} colors · {level.pegs} pegs</span>
                </button>;
              })}
            </div>
          </div>
          <div className="min-w-0 space-y-3 sm:space-y-4">
          <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
            <button onClick={() => setLocation("/profile?tab=ring-sort")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-violet-300 hover:bg-muted/50"><LayoutGrid className="h-5 w-5 shrink-0 text-violet-600"/><span><span className="block text-sm font-semibold">My Stats</span><span className="hidden text-xs text-muted-foreground sm:block">Best scores &amp; streaks</span></span></button>
            <button onClick={() => setLocation("/leaderboard/ring-sort")} className="flex items-center gap-3 rounded-xl border bg-card p-2.5 text-left sm:p-3 transition hover:border-violet-300 hover:bg-muted/50"><Trophy className="h-5 w-5 shrink-0 text-violet-600"/><span><span className="block text-sm font-semibold">Leaderboard</span><span className="hidden text-xs text-muted-foreground sm:block">Top scores</span></span></button>
          </div>
          <button onClick={() => setLocation("/ring-sort-challenge")} className="flex w-full items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition hover:bg-violet-100 dark:border-violet-800/40 dark:bg-violet-950/40 dark:hover:bg-violet-950/30">
            <span className="text-lg leading-none">🔥</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Daily Ring Sort</span><span className="block text-xs text-muted-foreground">One shared puzzle each day</span></span>
            <span className="text-violet-500">→</span>
          </button>
          <ChallengeFriendButton
            gameType={"ring-sort"}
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
            id="ring-sort-guidance"
            title="More Ring Sort guidance"
            className="rounded-2xl border border-violet-400/25 bg-card p-5 sm:p-6"
          >
            <section className="space-y-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-foreground">How to play and improve at Ring Sort</h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                  Tap a peg to lift its top rings, then tap another peg to slide them on.
                  Matching rings travel together — your job is to gather each color onto its own peg.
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

        </> : <section className="rounded-3xl border border-border bg-card p-2 shadow-sm sm:p-5">
          {/* Top controls */}
          <GameActionBar placement="primary" className="mb-2 border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-purple-100 dark:border-violet-800/60 dark:from-violet-950/60 dark:via-card dark:to-purple-950/60 text-xs">

            {paused && <span className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-violet-100 px-2.5 font-bold text-violet-700 dark:bg-violet-950/50 dark:text-violet-300"><Pause className="h-3.5 w-3.5" />Paused</span>}
            <HintButton used={game.hintsUsed ?? 0} canRequest={hint.canRequest} isShowingRewardedTip={hint.isShowingRewardedTip} canShowRewardedTip={hint.canShowRewardedTip} onClick={hint.requestHint} />
            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume" : "Pause"}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}<span className="hidden sm:inline">{paused ? "Resume" : "Pause"}</span></Button>

            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" disabled={game.state.history.length === 0 || game.state.won} onClick={undoMove} aria-label="Undo move"><Undo2 className="h-3.5 w-3.5" /><span className="hidden sm:inline">Undo</span></Button>
          </GameActionBar>

          {/* Pegs */}
          <div ref={pegsWrapRef} className="relative mx-auto w-full max-w-[560px] lg:max-w-[min(700px,calc(100dvh_-_15rem))]">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-900 via-slate-900 to-slate-950 px-3 pb-3 pt-12 shadow-lg shadow-slate-900/30 sm:px-4 sm:pb-4 sm:pt-14 lg:pt-28">
              <div aria-hidden="true" className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-violet-400/10 blur-3xl" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 -right-8 h-44 w-44 rounded-full bg-fuchsia-500/10 blur-3xl" />
              <div className="ring-sort-pegs-scroll overflow-x-auto overflow-y-hidden pt-6">
              <div className="ring-sort-peg-row relative mx-auto flex w-max min-w-full items-end justify-center gap-2 sm:gap-3 lg:gap-4" role="group" aria-label="Ring pegs">
                {(viewPegs ?? game.state.pegs).map((peg, index) => {
                  const complete = peg.length === capacity && peg.every((c) => c === peg[0]);
                  const isSelected = selectedPeg === index;
                  const isHintSrc = hintMove?.src === index;
                  const isHintDst = hintMove?.dst === index;
                  const canReceive = selectedPeg !== null && selectedPeg !== index && canMoveRing(game.state.pegs, capacity, selectedPeg, index);
                  const empty = peg.length === 0;
                  // One ring slot; rendered twice per peg — "top" halves behind
                  // the pole, "bottom" halves in front of it.
                  const ringSlot = (slot: number, half: "top" | "bottom") => {
                    // flex-col-reverse: slot 0 renders at the bottom = peg[0].
                    const colorIndex = slot < peg.length ? peg[slot] : null;
                    const isTopRing = colorIndex !== null && slot === peg.length - 1;
                    const isSettle = settleAnim?.some((s) => s.peg === index && s.slot === slot) ?? false;
                    return (
                      <span key={`${half}-${slot}`} className="flex flex-1 items-center justify-center">
                        {colorIndex !== null && (
                          <span className={`relative mx-auto block h-[118%] w-[118%] max-w-[70px] transition-transform lg:max-w-[88px] ${isSettle ? "rs-settle" : ""} ${isSelected && isTopRing ? "-translate-y-1 scale-110 brightness-110" : ""} ${(isSelected || isHintSrc || isHintDst) && isTopRing ? "drop-shadow-[0_0_8px_rgba(167,139,250,0.9)]" : ""}`}>
                            <RingDonut hex={RING_SORT_COLORS[colorIndex].hex} half={half} className="block h-full w-full overflow-visible" />
                            {half === "top" && isSelected && isTopRing && (
                              <span className="absolute inset-x-1 top-0 h-2 rounded-full bg-white/70 blur-[3px]" aria-hidden="true" />
                            )}
                          </span>
                        )}
                      </span>
                    );
                  };
                  return (
                    <button
                      key={index}
                      type="button"
                      disabled={paused || Boolean(game.state.won)}
                      ref={(el) => { pegRefs.current[index] = el; }}
                      onClick={() => tapPeg(index)}
                      aria-label={`Peg ${index + 1}${empty ? " (empty)" : `, top color ${peg[peg.length - 1] + 1}`}${complete ? ", sorted" : ""}${isSelected ? ", selected" : ""}`}
                      className={`group relative flex w-12 shrink-0 flex-col justify-end px-[3px] pb-[3px] pt-1 transition-all duration-150 sm:w-14 lg:w-16 ${
                        isHintSrc || isHintDst || isSelected
                          ? "-translate-y-1"
                          : "hover:-translate-y-0.5"
                      } ${paused ? "opacity-80" : ""}`}
                      style={{ height: pegHeight }}
                    >
                      {/* Contact shadow grounding the peg on the base rail */}
                      <span className="pointer-events-none absolute bottom-0 left-1/2 h-2 w-[120%] -translate-x-1/2 rounded-[50%] bg-black/50 blur-[3px]" aria-hidden="true" />
                      {/* Selection / drop-target / hint / sorted glow behind the rings */}
                      {(isSelected || canReceive || isHintSrc || isHintDst || complete) && (
                        <span
                          className={`absolute inset-x-0 bottom-2 top-8 rounded-full blur-lg transition-colors animate-pulse ${
                            isHintSrc || isHintDst
                              ? "bg-amber-400/50"
                              : isSelected
                                ? "bg-violet-400/50"
                                : canReceive
                                  ? "bg-violet-300/30"
                                  : "bg-emerald-400/20"
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      {/* Rings, bottom -> top — far (top) halves render behind the pole */}
                      <span className="relative flex w-full flex-1 flex-col-reverse justify-start">
                        {Array.from({ length: capacity }, (_, slot) => ringSlot(slot, "top"))}
                      </span>
                      {/* Peg rod between the ring halves — the pole shows through
                          each donut's hole and covers the far arc of the band */}
                      <span className="pointer-events-none absolute left-1/2 -top-2 bottom-1 z-10 w-2 -translate-x-1/2 rounded-full bg-gradient-to-r from-slate-200/70 via-slate-400/60 to-slate-500/80 shadow-[2px_0_3px_rgba(0,0,0,0.45)]" aria-hidden="true" />
                      {/* Rod specular highlight */}
                      <span className="pointer-events-none absolute left-[calc(50%-2px)] -top-1.5 bottom-2 z-10 w-[3px] rounded-full bg-gradient-to-b from-white/25 via-white/10 to-transparent" aria-hidden="true" />
                      {/* Finial knob on top of the pole */}
                      <span className="pointer-events-none absolute left-1/2 -top-3.5 z-10 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-gradient-to-br from-slate-200/90 to-slate-500/90 shadow-[0_1px_2px_rgba(0,0,0,0.5)]" aria-hidden="true" />
                      {/* Near (bottom) halves render in front of the pole, aligned
                          with the same slot layout as the back layer */}
                      <span className="pointer-events-none absolute bottom-[3px] left-[3px] right-[3px] top-1 z-20 flex flex-col-reverse justify-start">
                        {Array.from({ length: capacity }, (_, slot) => ringSlot(slot, "bottom"))}
                      </span>
                      {/* Sorted check */}
                      {complete && !game.state.won && (
                        <span className="absolute right-0.5 top-4 z-30 grid h-4 w-4 place-items-center rounded-full bg-emerald-400/90 text-[9px] font-black text-emerald-950" aria-hidden="true">✓</span>
                      )}
                      {/* Peg number */}
                      <span className="pointer-events-none absolute bottom-0.5 left-1/2 z-30 -translate-x-1/2 text-[9px] font-bold text-slate-400">{index + 1}</span>
                    </button>
                  );
                })}
              </div>
              {/* Base rail the pegs stand on */}
              <div className="relative mx-1 mt-1 h-2.5 rounded-full bg-gradient-to-r from-slate-600/80 via-slate-400/70 to-slate-600/80 shadow-[0_2px_4px_rgba(0,0,0,0.4)]" aria-hidden="true">
                <span className="absolute inset-x-2 top-0 h-px rounded-full bg-white/20" aria-hidden="true" />
              </div>
              </div>
            </div>
            {moveAnim && (() => {
              const wrap = pegsWrapRef.current;
              const a = pegRefs.current[moveAnim.src];
              const b = pegRefs.current[moveAnim.dst];
              if (!wrap || !a || !b) return null;
              const wr = wrap.getBoundingClientRect();
              const ar = a.getBoundingClientRect();
              const br = b.getBoundingClientRect();
              // game.state.pegs is still the pre-move layout during the animation.
              const preSrc = game.state.pegs[moveAnim.src];
              const preDst = game.state.pegs[moveAnim.dst];
              // Ring i departs from pre-src slot (len-1-i) and lands on pre-dst slot (len+i).
              const srcSlot = preSrc.length - moveAnim.ringIdx - 1;
              const dstSlot = preDst.length + moveAnim.ringIdx;
              const ringY = (r: DOMRect, slot: number) => r.top - wr.top + 4 + (capacity - slot - 0.5) * ((r.height - 7) / capacity);
              const x1 = ar.left + ar.width / 2 - wr.left;
              const x2 = br.left + br.width / 2 - wr.left;
              const y1 = ringY(ar, srcSlot);
              const y2 = ringY(br, dstSlot);
              const lift = Math.min(56, Math.max(30, Math.abs(x2 - x1) * 0.35));
              const cx = (x1 + x2) / 2;
              const cy = Math.min(y1, y2) - lift;
              const d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
              const hex = RING_SORT_COLORS[moveAnim.color]?.hex ?? "#a78bfa";
              return (
                <svg className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible" aria-hidden="true">
                  <path d={d} fill="none" stroke={hex} strokeWidth="7" strokeLinecap="round" opacity="0.55" />
                  <path d={d} fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
                  <g key={moveAnim.ringIdx}>
                    <animateMotion dur={`${MOVE_MS}ms`} repeatCount="1" fill="freeze" path={d} />
                    <RingDonut hex={hex} x={-23} y={-16.5} width={46} height={33} />
                  </g>
                </svg>
              );
            })()}
          </div>

          <GameStatsBar
            accent="violet"
            className="mt-2 flex-wrap justify-center"
            stats={[
              ...(game.dailyDate || game.challengeId ? [{ key: "level", icon: LayoutGrid, value: cfg?.label }] : []),
              { key: "time", icon: Clock3, value: fmt(elapsed) },
              { key: "moves", icon: Move, value: game.state.moves, suffix: "moves" },
              { key: "sorted", icon: CircleDot, value: `${sortedCount}/${cfg?.colors ?? 0}`, suffix: "colors sorted" },
            ]}
          >

            <Button variant="outline" size="sm" className="h-7 shrink-0 gap-1 px-2 text-[11px]" onClick={resetBoard} aria-label="Reset pegs"><RotateCcw className="h-3.5 w-3.5" /> Reset</Button>

            <GameSoundToggle sounds={sounds} />
            {!game.dailyDate && !game.challengeId ? (
              <select aria-label="Level" title="Changing level starts a new game" value={game.difficulty} onChange={(event) => startGame(event.target.value as RingSortDifficulty)} className="h-8 shrink-0 rounded-lg border border-violet-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800">
                {availableDifficulties.map((id) => <option key={id} value={id}>{RING_SORT_LEVELS[id].label}</option>)}
              </select>
            ) : null}

            <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-red-600" onClick={() => setEndConfirm(true)} aria-label="End run"><X className="h-4 w-4" /> <span className="hidden sm:inline">End run</span></Button>
          </GameStatsBar>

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
          <p>Sort the colors — move rings between pegs until every color sits on a single peg.</p>
          <ul className="list-none space-y-2">
            {[
              "Choose a difficulty — Easy, Medium, Hard, or Expert.",
              "Tap a peg to lift its top rings, then tap another peg to slide them on — same-color rings travel together.",
              "You can only move onto a matching top color or an empty peg.",
              "The round ends when every color is gathered on one peg — or when you give up.",
              "Every puzzle is solvable; undo (Z) and reset (R) are always available.",
            ].map((rule, index) => (
              <li key={rule} className="flex gap-2">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-violet-500/10 text-xs font-bold text-violet-700 dark:text-violet-300">{index + 1}</span>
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
          <DialogTitle className="flex items-center gap-2"><Keyboard className="h-5 w-5 text-violet-600" /> Controls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold text-foreground">Touch / Mouse</p>
            <div className="space-y-1.5 text-muted-foreground">
              {[
                ["Tap a peg", "Lifts its top rings"],
                ["Tap another peg", "Slides the ring stack on if the color matches or it's empty"],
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
          <DialogTitle className="flex items-center gap-2"><Scroll className="h-5 w-5 text-violet-600" /> Backstory</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>
            Ring Sort is the mobile-era descendant of the classic ring-sort
            puzzle that swept puzzle apps in the early 2010s. Its rule
            is beautifully simple: slide the top ring of one peg onto another,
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

  </main>;
}
