import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import { useImageTheme } from '@/hooks/use-image-theme';
import { useUnlockedImageThemes } from '@/hooks/use-unlocked-items';
import { usePageMeta } from '@/components/page-meta';
import { MobileContentDisclosure } from '@/components/mobile-content-disclosure';
import { GameStatsBar } from '@/components/game-stats-bar';
import { getTheme } from '@/lib/themes';
import { useThemeImageSrc } from '@/components/theme-icons';
import { customFetch, useGetProfile } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { CircleHelp, ArrowRight, CalendarDays, Flame, Timer, Repeat2, Trophy, Gem, RotateCcw, Zap, Brain, BarChart2, BookOpen, Keyboard, Scroll, Lightbulb, Share2, Home, LayoutGrid } from 'lucide-react';
import { useSound } from '@/hooks/use-sound';
import { Confetti } from '@/components/confetti';
import { FavoriteButton } from '@/components/favorite-button';
import { GamePageHeader } from '@/components/game-page-header';
import { GameCover } from '@/components/game-cover';
import { GameSoundToggle } from '@/components/game-sound-toggle';
import { HintButton } from '@/components/hint-button';
import { pickCompletionMessage, type CompletionMessage } from '@/lib/completion-messages';
import { getLevelFromXp } from '@/lib/levels';
import { toast } from 'sonner';
import { shareOrDownloadShareCard } from '@/lib/share-card';
import { appShareUrlForPath } from '@/lib/app-links';
import { ACHIEVEMENT_COMPLETION_EVENT } from '@/lib/achievement-events';
import { DailyChallengePlayNav } from '@/components/daily-challenge-play-nav';
import { LevelTierIcon } from '@/components/level-tier-icon';
import { useInterstitialAfterGame } from '@/lib/interstitial-ads';
import {
  useRewardedInterstitialTip,
} from '@/lib/rewarded-interstitial-tips';
import {
  type GridSize, type DisplayMode, type Card,
  shuffle, getPairs, buildDeck, formatTime, ALPHA_LABELS, getCardLabel,
  WORD_LABELS, WORD_IMAGE_PICTURES, getWordImagePicture,
} from '@/lib/memory-utils';
import { ChallengeFriendButton } from "@/components/challenge-friend-button";


// ─── Types ────────────────────────────────────────────────────────────────────

type GamePhase = 'setup' | 'playing' | 'won';
type InfoModal = 'rules' | 'controls' | 'backstory' | null;

interface WinResult {
  points: number;
  xpEarned: number;
  isPersonalBest?: boolean;
  gemsEarned: number;
  tipsUsed?: number;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const MAX_TIPS = 2;
const MEMORY_COMPLETION_REWARDS: Record<GridSize, { xp: number; gems: number }> = {
  2: { xp: 1, gems: 1 },
  4: { xp: 1, gems: 2 },
  6: { xp: 2, gems: 3 },
  8: { xp: 3, gems: 3 },
};

const GRID_OPTIONS: { size: GridSize; name: string; label: string; pairs: number; desc: string }[] = [
  { size: 2, name: 'Easy',    label: '2×4', pairs: 4,  desc: '2×4 · 4 pairs' },
  { size: 4, name: 'Medium',  label: '4×4', pairs: 8,  desc: '4×4 · 8 pairs' },
  { size: 6, name: 'Hard',    label: '8×4', pairs: 16, desc: '8×4 · 16 pairs' },
  { size: 8, name: 'Expert',  label: '8×8', pairs: 32, desc: '8×8 · 32 pairs' },
];

const MEMORY_DIFFICULTY_SLUGS: Record<GridSize, string> = {
  2: 'beginner',
  4: 'easy',
  6: 'medium',
  8: 'hard',
};

const MEMORY_SIZE_BY_SLUG: Record<string, GridSize> = Object.fromEntries(
  Object.entries(MEMORY_DIFFICULTY_SLUGS).map(([size, slug]) => [slug, Number(size)]),
) as Record<string, GridSize>;

function memorySizeFromSlug(slug?: string): GridSize | null {
  return slug ? MEMORY_SIZE_BY_SLUG[slug.toLowerCase()] ?? null : null;
}

function memoryBookmarkPath(size: GridSize): string {
  return `/memory/${MEMORY_DIFFICULTY_SLUGS[size]}`;
}

const DISPLAY_MODES: DisplayMode[] = ['image', 'number', 'alpha', 'word', 'word-image'];

function isDisplayMode(value: unknown): value is DisplayMode {
  return typeof value === 'string' && (DISPLAY_MODES as string[]).includes(value);
}

function capitalizeWord(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

const WORD_FONT_CLASSES: Record<GridSize, [string, string, string]> = {
  2: ['text-4xl sm:text-5xl', 'text-3xl sm:text-4xl', 'text-2xl sm:text-3xl'],
  4: ['text-3xl sm:text-4xl', 'text-2xl sm:text-3xl', 'text-xl sm:text-2xl'],
  6: ['text-xl sm:text-2xl', 'text-lg sm:text-xl', 'text-base sm:text-lg'],
  8: ['text-sm sm:text-lg', 'text-xs sm:text-base', 'text-[10px] sm:text-sm'],
};

function wordFontClass(size: GridSize, length: number): string {
  const bucket = length <= 3 ? 0 : length === 4 ? 1 : 2;
  return WORD_FONT_CLASSES[size][bucket];
}

// ─── Card component ───────────────────────────────────────────────────────────

function MemoryCard({
  card,
  themeId,
  onClick,
  disabled,
  size,
  displayMode,
  hinted,
  fillHeight,
  isPictureFace,
}: {
  card: Card;
  themeId: string;
  onClick: () => void;
  disabled: boolean;
  size: GridSize;
  displayMode: DisplayMode;
  hinted?: boolean;
  fillHeight?: boolean;
  isPictureFace?: boolean;
}) {
  const theme = getTheme(themeId as any);
  const symbol = theme.symbols[(card.value - 1) % theme.symbols.length];
  const imageSrc = useThemeImageSrc(themeId, card.value);
  const wordImagePic = getWordImagePicture(card.value);
  const wordImageSrc = useThemeImageSrc(wordImagePic.themeId, wordImagePic.value);
  const showingWordImagePicture = displayMode === 'word-image' && isPictureFace === true;
  const isPictureMode = displayMode === 'image' || showingWordImagePicture;
  const isWordFace = displayMode === 'word' || (displayMode === 'word-image' && !showingWordImagePicture);

  // Font sizes scale with grid: 2×4 biggest, 8×8 smallest — sized to fill ~70–80% of each card
  const imgSize = size === 8 ? 'text-3xl sm:text-4xl' : size === 6 ? 'text-4xl sm:text-5xl' : size === 4 ? 'text-5xl sm:text-6xl' : 'text-6xl sm:text-7xl';
  const txtSizeSingle = size === 8 ? 'text-2xl sm:text-3xl' : size === 6 ? 'text-3xl sm:text-4xl' : size === 4 ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-6xl';
  const txtSizeMulti  = size === 8 ? 'text-lg sm:text-xl'  : size === 6 ? 'text-xl sm:text-2xl'  : size === 4 ? 'text-2xl sm:text-3xl'  : 'text-4xl sm:text-5xl';
  // Pixel size for real images, matched to the emoji text sizes above
  const imgPx = size === 8 ? 40 : size === 6 ? 52 : size === 4 ? 64 : 76;

  // Front face content
  const themeColor = theme.colors.length > 0
    ? theme.colors[(card.value - 1) % theme.colors.length]
    : undefined;

  let frontContent: React.ReactNode;
  if (isPictureMode) {
    const picSrc = showingWordImagePicture ? wordImageSrc : imageSrc;
    const picSymbol = showingWordImagePicture ? wordImagePic.emoji : symbol;
    const picAlt = showingWordImagePicture ? wordImagePic.word : symbol;
    // Real image file takes precedence; fall back to emoji if no image found
    frontContent = picSrc
      ? <img src={picSrc} alt={picAlt} draggable={false}
          style={{ width: imgPx, height: imgPx, objectFit: 'contain', userSelect: 'none' }} />
      : <span className={`${imgSize} leading-none`}>{picSymbol}</span>;
  } else if (isWordFace) {
    const label = capitalizeWord(getCardLabel(card.value, displayMode));
    frontContent = (
      <span
        className={`${wordFontClass(size, label.length)} font-extrabold leading-[1.05] tracking-tight break-words text-center max-w-full px-0.5 text-violet-700 dark:text-violet-200`}
      >
        {label}
      </span>
    );
  } else {
    const label = getCardLabel(card.value, displayMode);
    frontContent = (
      <span
        className={`${label.length > 1 ? txtSizeMulti : txtSizeSingle} font-black leading-none tabular-nums`}
        style={themeColor ? { color: themeColor } : undefined}
      >
        {label}
      </span>
    );
  }

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled || card.flipped || card.matched}
      className={`relative w-full ${fillHeight ? 'h-full' : 'aspect-square'} rounded-xl cursor-pointer select-none focus:outline-none`}
      style={{ perspective: 600 }}
      whileTap={!disabled && !card.flipped && !card.matched ? { scale: 0.93 } : {}}
    >
      <motion.div
        className="w-full h-full"
        style={{ transformStyle: 'preserve-3d', position: 'relative' }}
        animate={{ rotateY: card.flipped || card.matched ? 180 : 0 }}
        transition={{ duration: 0.32, ease: 'easeInOut' }}
      >
        {/* Back face */}
        <div
          className={[
            'absolute inset-0 rounded-xl flex items-center justify-center border-2 transition-all',
            hinted
              ? 'border-amber-400 bg-gradient-to-br from-amber-100 via-fuchsia-50 to-violet-100 shadow-[0_0_0_3px_rgba(251,191,36,0.4)] animate-pulse dark:from-amber-950/60 dark:via-fuchsia-950/50 dark:to-violet-950/60'
              : 'border-violet-300/50 bg-gradient-to-br from-violet-100 via-fuchsia-50 to-amber-50 hover:from-violet-200 hover:to-fuchsia-100 dark:border-violet-700/50 dark:from-violet-950/60 dark:via-fuchsia-950/50 dark:to-amber-950/40 dark:hover:from-violet-900/70',
          ].join(' ')}
          style={{ backfaceVisibility: 'hidden' }}
        >
          <span className={`text-2xl font-black ${hinted ? 'text-amber-500' : 'text-primary/40'}`}>?</span>
        </div>
        {/* Front face */}
        <div
          className={`absolute inset-0 rounded-xl flex items-center justify-center border-2 transition-colors
            ${card.matched
              ? 'border-green-400/70 bg-gradient-to-br from-emerald-100 via-green-50 to-cyan-50 dark:from-emerald-950/60 dark:via-green-950/50 dark:to-cyan-950/50'
              : 'border-fuchsia-300/50 bg-gradient-to-br from-white via-violet-50 to-fuchsia-50 dark:border-fuchsia-700/50 dark:from-slate-950/60 dark:via-violet-950/50 dark:to-fuchsia-950/50'}`}
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          {frontContent}
        </div>
      </motion.div>
    </motion.button>
  );
}

// ─── Setup-screen theme preview symbol ───────────────────────────────────────
// Shows a real image file when one exists in /public/themes/<id>/<value>.<ext>,
// otherwise falls back to the emoji symbol from the config.
function MemoryThemeSymbol({ themeId, value, sym }: { themeId: string; value: number; sym: string }) {
  const imageSrc = useThemeImageSrc(themeId, value);
  if (imageSrc) {
    return (
      <img
        src={imageSrc}
        alt={sym}
        draggable={false}
        style={{ width: 32, height: 32, objectFit: 'contain', userSelect: 'none' }}
      />
    );
  }
  return <span className="text-2xl leading-none">{sym}</span>;
}

// ─── Main page ────────────────────────────────────────────────────────────────

export interface MemoryMatchProps {
  difficultySlug?: string;
}

export default function MemoryMatchPage({ difficultySlug }: MemoryMatchProps = {}) {
  const bookmarkedSize = memorySizeFromSlug(difficultySlug);
  const memoryMetaLabel = bookmarkedSize
    ? GRID_OPTIONS.find((option) => option.size === bookmarkedSize)?.desc ?? "Puzzle"
    : "all difficulty levels";
  usePageMeta({
    title: `Play Memory Match Online Free | ${memoryMetaLabel}`,
    description:
      "Play Memory Match with image, number, letter, word, or word-and-picture cards. Learn a repeatable recall strategy and choose a 2×4, 4×4, 8×4, or 8×8 board.",
    path: bookmarkedSize && difficultySlug ? `/memory/${difficultySlug}` : "/memory",
  });
  const [, setLocation] = useLocation();
  const {
    isShowingRewardedTip,
    showAdForExtraTip,
    isEnabled: canShowRewardedTip,
  } = useRewardedInterstitialTip();
  const search = useSearch();
  const { profileId } = useAuth();
  const { themeId, setThemeId } = useImageTheme();
  const { imageThemes, isLoading: imageThemesLoading } = useUnlockedImageThemes(profileId);
  const availableThemeId = imageThemes.find(theme => theme.id === themeId)?.id ?? imageThemes[0]?.id ?? 'shapes';
  useEffect(() => {
    if (!imageThemesLoading && themeId !== availableThemeId) setThemeId(availableThemeId);
  }, [imageThemesLoading, themeId, availableThemeId, setThemeId]);
  const queryClient = useQueryClient();

  const { data: profile } = useGetProfile(profileId as number);

  const sounds = useSound(profile?.soundEnabled);

  const [phase, setPhase] = useState<GamePhase>('setup');
  useInterstitialAfterGame(phase === 'won', phase === 'playing');
  const [gridSize, setGridSize] = useState<GridSize>(bookmarkedSize ?? 2);
  const [infoModal, setInfoModal] = useState<InfoModal>(null);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('image');
  const [pendingAction, setPendingAction] = useState<{ type: 'reset' } | { type: 'new'; size: GridSize } | null>(null);
  const [tipsUsed, setTipsUsed] = useState(0);
  const [hintedIds, setHintedIds] = useState<number[]>([]);

  const gameMode = (profile?.gameMode ?? '4all') as 'children' | 'adult' | '4all';
  // Options the user can see and start — hidden entirely when out of their mode
  const renderGridOptions = GRID_OPTIONS.filter(o =>
    gameMode === 'children' ? o.size <= 4 :
    gameMode === 'adult'    ? o.size >= 6 :
    true
  );
  const filteredGridOptions = renderGridOptions;

  useEffect(() => {
    if (filteredGridOptions.length > 0 && !filteredGridOptions.find(o => o.size === gridSize)) {
      setGridSize(filteredGridOptions[0].size);
    }
  }, [gameMode]);

  const [cards, setCards] = useState<Card[]>([]);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [matchedCount, setMatchedCount] = useState(0);
  const [flips, setFlips] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [lockBoard, setLockBoard] = useState(false);
  const [winResult, setWinResult] = useState<WinResult | null>(null);
  const [winMessage, setWinMessage] = useState<CompletionMessage | null>(null);
  const [gameId, setGameId] = useState<number | null>(null);
  const [challengeBonus, setChallengeBonus] = useState<{ bonusXp: number; bonusGems: number } | null>(null);
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const [completedDuelId, setCompletedDuelId] = useState<number | null>(null);
  const [duelResult, setDuelResult] = useState<{ id: number; status: string; challengerId: number; winnerId: number | null; challengerGameId: number | null; challengedGameId: number | null; challengerPoints: number | null; challengedPoints: number | null; challengerUsername: string; challengedUsername: string } | null>(null);

  // Read ?challenge=daily|weekly from URL
  const challengeType = (() => {
    const p = new URLSearchParams(search);
    const c = p.get('challenge');
    return c === 'daily' || c === 'weekly' ? c : null;
  })();

  // Optional ?date=YYYY-MM-DD for replaying a past daily challenge
  const challengeDate = (() => {
    const d = new URLSearchParams(search).get('date');
    return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
  })();

  // Read ?duelGameId=X&gridSize=Y from URL (when starting from a challenge duel)
  const duelGameId = (() => {
    const p = new URLSearchParams(search);
    const d = parseInt(p.get('duelGameId') ?? '', 10);
    return isNaN(d) ? null : d;
  })();

  useEffect(() => {
    setCompletedDuelId(null);
    setDuelResult(null);
    if (phase !== 'won' || !duelGameId || !profileId) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      try {
        const duels = await customFetch<Array<{ id: number; challengerGameId: number | null; challengedGameId: number | null; status: string; challengerId: number; winnerId: number | null; challengerPoints: number | null; challengedPoints: number | null; challengerUsername: string; challengedUsername: string }>>(`/api/memory-duels/for/${profileId}`);
        if (cancelled) return;
        const duel = duels.find((item) => item.challengerGameId === duelGameId || item.challengedGameId === duelGameId) ?? null;
        setDuelResult(duel);
        setCompletedDuelId(duel?.status === 'completed' ? duel.id : null);
        if (duel && duel.status !== 'completed') timer = setTimeout(refresh, 5000);
      } catch { if (!cancelled) timer = setTimeout(refresh, 5000); }
    };
    void refresh();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [duelGameId, phase, profileId]);

  const hasSpecialGameQuery = Boolean(challengeType || duelGameId);

  const updateMemoryBookmarkUrl = useCallback((size: GridSize, startImmediately = false) => {
    if (!hasSpecialGameQuery) {
      const path = memoryBookmarkPath(size);
      setLocation(startImmediately ? `${path}?start=1` : path, { replace: true });
    }
  }, [hasSpecialGameQuery, setLocation]);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // A fast game can finish before the server create request resolves.
  // Retaining the promise lets completion wait for the game ID instead of
  // silently losing the result and its gem reward.
  const gameCreationRef = useRef<Promise<number> | null>(null);
  const completionStartedRef = useRef(false);
  const lastPersistedProgressRef = useRef<{
    gameId: number | null;
    elapsed: number;
    flips: number;
  }>({ gameId: null, elapsed: 0, flips: 0 });
  const [showAbandonConfirm, setShowAbandonConfirm] = useState(false);
  const restoredRef = useRef(false);

  const STORAGE_KEY = 'brain-games-memory-session';

  // Restore from localStorage on mount (before URL auto-start)
  useEffect(() => {
    if (hasSpecialGameQuery) return;
    const urlParams = new URLSearchParams(window.location.search);
    const isBareMemoryHome =
      !bookmarkedSize &&
      window.location.pathname.replace(/\/+$/, "") === "/memory" &&
      !["size", "gridSize", "start", "challenge", "duelGameId"].some((key) => urlParams.has(key));
    if (isBareMemoryHome) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (!s.savedAt || Date.now() - s.savedAt > 12 * 60 * 60 * 1000) {
        localStorage.removeItem(STORAGE_KEY);
        return;
      }
      // If the URL is requesting a specific size that differs from the saved
      // game, discard the saved game and let the URL auto-start run instead.
      const requestedSize = bookmarkedSize ?? parseInt(urlParams.get('size') ?? urlParams.get('gridSize') ?? '', 10);
      if (!isNaN(requestedSize) && requestedSize !== s.gridSize) {
        localStorage.removeItem(STORAGE_KEY);
        return;
      }
      restoredRef.current = true;
      setGridSize(s.gridSize);
      setCards((s.cards as Card[]).map((c) => ({ ...c, flipped: c.matched })));
      setFlippedIds([]);
      setLockBoard(false);
      setFlips(s.flips ?? 0);
      setElapsed(s.elapsed ?? 0);
      setGameId(s.gameId ?? null);
      if (isDisplayMode(s.displayMode)) setDisplayMode(s.displayMode);
      setTipsUsed(Number.isFinite(s.tipsUsed) ? Math.max(0, Math.floor(s.tipsUsed ?? 0)) : 0);
      setHintedIds(s.hintedIds ?? []);
      setMatchedCount((s.cards as Card[]).filter((c) => c.matched).length);
      setPhase('playing');
      toast.info('Resuming your last game…', { duration: 2500 });
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookmarkedSize, hasSpecialGameQuery]);

  // Save to localStorage on every move during playing phase
  useEffect(() => {
    if (phase !== 'playing' || cards.length === 0 || hasSpecialGameQuery) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        gridSize, cards, flips, elapsed, gameId, displayMode, tipsUsed, hintedIds, savedAt: Date.now(),
      }));
    } catch { /* quota exceeded — ignore */ }
  }, [phase, gridSize, cards, flips, elapsed, gameId, displayMode, tipsUsed, hintedIds, hasSpecialGameQuery]);

  // Timer
  useEffect(() => {
    if (phase === 'playing') {
      timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase]);

  // Persist enough progress for statistics to distinguish a real attempt from
  // a setup auto-start that was immediately replaced or abandoned.
  useEffect(() => {
    if (
      phase !== 'playing' ||
      gameId === null ||
      completionStartedRef.current ||
      (flips === 0 && elapsed < 10)
    ) {
      return;
    }

    const previous = lastPersistedProgressRef.current;
    if (previous.gameId !== gameId) {
      lastPersistedProgressRef.current = { gameId, elapsed: 0, flips: 0 };
    }
    const current = lastPersistedProgressRef.current;
    const shouldPersist =
      flips > current.flips ||
      elapsed >= 10 && elapsed >= current.elapsed + 5;
    if (!shouldPersist) return;

    lastPersistedProgressRef.current = { gameId, elapsed, flips };
    customFetch(`/api/memory-games/${gameId}/progress`, {
      method: 'PATCH',
      body: JSON.stringify({ elapsedSeconds: elapsed, flips }),
    }).catch(() => {});
  }, [phase, gameId, elapsed, flips]);

  const startGame = useCallback(async (size: GridSize, presetGameId?: number) => {
    // Keep the canonical level in the URL while telling a remounted route
    // that this navigation came from a "start game" action, not a setup
    // bookmark visit.
    const currentParams = new URLSearchParams(search);
    const alreadyStartingThisLevel =
      bookmarkedSize === size && currentParams.get('start') === '1';
    if (!alreadyStartingThisLevel) {
      updateMemoryBookmarkUrl(size, true);
    }
    setGridSize(size);
    const dailySeed =
      challengeType === 'daily'
        ? `${challengeDate ?? new Date().toISOString().slice(0, 10)}-${size}`
        : undefined;
    setCards(buildDeck(size, dailySeed));
    setFlippedIds([]);
    setMatchedCount(0);
    setFlips(0);
    setElapsed(0);
    setLockBoard(false);
    setWinResult(null);
    setChallengeBonus(null);
    setChallengeCompleted(false);
    setGameId(presetGameId ?? null);
    gameCreationRef.current = presetGameId ? Promise.resolve(presetGameId) : null;
    completionStartedRef.current = false;
    setTipsUsed(0);
    setHintedIds([]);
    setPhase('playing');

    // If a duel game ID was pre-created by the server, skip creation
    if (presetGameId) return;

    // Create server-side game record (best-effort)
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 3000);
    const creation = customFetch<{ id: number }>('/api/memory-games', {
      method: 'POST',
      body: JSON.stringify({ profileId: profileId ?? undefined, gridSize: size }),
      signal: controller.signal,
    }).then((res) => {
      setGameId(res.id);
      return res.id;
    });
    gameCreationRef.current = creation;
    try {
      await creation;
    } catch {
      gameCreationRef.current = null;
      // non-fatal — game still plays locally
    } finally {
      window.clearTimeout(timeoutId);
    }
  }, [profileId, search, bookmarkedSize, updateMemoryBookmarkUrl, challengeType, challengeDate]);

  // Auto-start when ?size= or ?duelGameId= is in the URL (skip if restored from localStorage)
  const startGameRef = useRef(startGame);
  const autoStartTriggeredRef = useRef(false);
  useEffect(() => { startGameRef.current = startGame; }, [startGame]);
  useEffect(() => {
    if (restoredRef.current || autoStartTriggeredRef.current) return;
    const params = new URLSearchParams(search);
    const duelId = parseInt(params.get('duelGameId') ?? '', 10);
    const gs = bookmarkedSize ?? parseInt(params.get('gridSize') ?? params.get('size') ?? '', 10);
    const startImmediately = params.get('start') === '1';
    // Canonical bookmark URLs show the setup screen with the selected
    // difficulty highlighted; legacy query URLs retain their auto-start
    // behavior.
    if (bookmarkedSize && !startImmediately) return;
    if (bookmarkedSize && startImmediately) {
      autoStartTriggeredRef.current = true;
      startGameRef.current(bookmarkedSize);
      return;
    }
    if (!isNaN(duelId) && [2, 4, 6, 8].includes(gs)) {
      autoStartTriggeredRef.current = true;
      startGameRef.current(gs as GridSize, duelId);
      return;
    }
    const s = gs;
    if ([2, 4, 6, 8].includes(s)) {
      autoStartTriggeredRef.current = true;
      startGameRef.current(s as GridSize);
    }
  }, [search, bookmarkedSize]);

  useEffect(() => {
    if (bookmarkedSize && phase === 'setup' && bookmarkedSize !== gridSize) {
      setGridSize(bookmarkedSize);
    }
  }, [bookmarkedSize, phase, gridSize]);

  const hasHintablePair = React.useMemo(() => {
    const seenValues = new Set<number>();
    for (const card of cards) {
      if (card.matched || card.flipped) continue;
      if (seenValues.has(card.value)) return true;
      seenValues.add(card.value);
    }
    return false;
  }, [cards]);
  const canEarnExtraTip =
    canShowRewardedTip &&
    tipsUsed >= MAX_TIPS &&
    phase === 'playing' &&
    hasHintablePair;

  const handleTip = useCallback((earnedExtraTip = false) => {
    if ((!earnedExtraTip && tipsUsed >= MAX_TIPS) || lockBoard) return;

    // Pick one unmatched, face-down pair to highlight
    setCards(currentCards => {
      const unmatched = currentCards.filter(c => !c.matched && !c.flipped);
      if (unmatched.length < 2) return currentCards;

      // Find any value that has 2+ unmatched face-down cards
      const valueCounts = new Map<number, number[]>();
      for (const c of unmatched) {
        const ids = valueCounts.get(c.value) ?? [];
        ids.push(c.id);
        valueCounts.set(c.value, ids);
      }
      const pairEntry = Array.from(valueCounts.entries()).find(([, ids]) => ids.length >= 2);
      if (!pairEntry) return currentCards;

      const [, pairIds] = pairEntry;
      const chosen = pairIds.slice(0, 2);
      setHintedIds(chosen);
      setTipsUsed(t => t + 1);

      // Clear the highlight after 2 seconds
      setTimeout(() => setHintedIds([]), 2000);
      sounds.note();

      return currentCards; // no card state change — just highlighting
    });
  }, [tipsUsed, lockBoard]);

  const handleRewardedTip = () => {
    if (!canEarnExtraTip) return;
    void showAdForExtraTip(() => handleTip(true));
  };

  const handleCardClick = useCallback((cardId: number) => {
    if (lockBoard) return;

    setFlippedIds(prev => {
      if (prev.includes(cardId)) return prev;
      const next = [...prev, cardId];

      if (next.length === 2) {
        setFlips(f => f + 1);
        setLockBoard(true);

        const [a, b] = next;
        setCards(cards => {
          const ca = cards.find(c => c.id === a)!;
          const cb = cards.find(c => c.id === b)!;

          if (ca.value === cb.value) {
            // Match
            sounds.place();
            const updated = cards.map(c =>
              c.id === a || c.id === b ? { ...c, flipped: true, matched: true } : c,
            );
            const newMatchedCount = updated.filter(c => c.matched).length / 2;
            setMatchedCount(newMatchedCount);

            // Check win
            const totalPairs = getPairs(gridSize);
            if (newMatchedCount === totalPairs) {
              setTimeout(() => completeGame(updated), 400);
            } else {
              setTimeout(() => {
                setFlippedIds([]);
                setLockBoard(false);
              }, 400);
            }
            return updated;
          } else {
            // No match — flip back after delay
            sounds.error();
            const flippedTemp = cards.map(c =>
              c.id === a || c.id === b ? { ...c, flipped: true } : c,
            );
            setTimeout(() => {
              setCards(prev => prev.map(c =>
                c.id === a || c.id === b ? { ...c, flipped: false } : c,
              ));
              setFlippedIds([]);
              setLockBoard(false);
            }, 900);
            return flippedTemp;
          }
        });
        return [];
      }

      // First card flipped
      sounds.click();
      setCards(cards => cards.map(c => c.id === cardId ? { ...c, flipped: true } : c));
      return next;
    });
  }, [lockBoard, gridSize]);

  const completeGame = useCallback(async (finalCards: Card[]) => {
    if (completionStartedRef.current) return;
    completionStartedRef.current = true;
    setPhase('won');
    sounds.complete();
    if (timerRef.current) clearInterval(timerRef.current);
    if (!hasSpecialGameQuery) localStorage.removeItem('brain-games-memory-session');

    // Pick a congratulation message based on grid difficulty
    const diffBySize: Record<GridSize, string> = { 2: 'easy', 4: 'medium', 6: 'hard', 8: 'expert' };
    setWinMessage(pickCompletionMessage(diffBySize[gridSize]));

    const currentElapsed = elapsed;
    const currentFlips = flips + 1;

    const browserIsOffline = typeof navigator !== "undefined" && navigator.onLine === false;
    // Wait for an in-flight create request so very quick games are recorded,
    // but only while the browser reports a possible connection. startGame
    // aborts this request after three seconds if the API is unreachable.
    let completedGameId = gameId;
    if (completedGameId === null && !browserIsOffline) {
      completedGameId = await gameCreationRef.current?.catch(() => null) ?? null;
    }

    // A game can start while disconnected, leaving no server game ID. If the
    // connection is back by the time the board is solved, create the record
    // now and complete it through the normal scoring/reward path. The request
    // itself verifies that the API is reachable; if it fails, retain the
    // existing offline result.
    if (completedGameId === null && profileId && !browserIsOffline) {
      try {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 3000);
        try {
          const createdGame = await customFetch<{ id: number }>('/api/memory-games', {
            method: 'POST',
            body: JSON.stringify({ profileId, gridSize }),
            signal: controller.signal,
          });
          completedGameId = createdGame.id;
        } finally {
          window.clearTimeout(timeoutId);
        }
      } catch {
        // The browser may report itself online while the API is unreachable.
        // Keep the game completion local in that case.
      }
    }

    let pts = 0;
    if (completedGameId !== null) {
      try {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 3000);
        let result: WinResult;
        try {
          result = await customFetch<WinResult>(`/api/memory-games/${completedGameId}/complete`, {
            method: 'POST',
            body: JSON.stringify({ elapsedSeconds: currentElapsed, flips: currentFlips, tipsUsed }),
            signal: controller.signal,
          });
        } finally {
          window.clearTimeout(timeoutId);
        }
        setWinResult(result);
        pts = result.points;
        if (profileId) {
          queryClient.invalidateQueries({ queryKey: [`/api/profiles/${profileId}`] });
          await queryClient.refetchQueries({
            queryKey: [`/api/profiles/${profileId}`],
            type: 'active',
          });
          queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
          queryClient.invalidateQueries({ queryKey: ["tournament-breakdown"] });
        }
      } catch {
        setWinResult({ points: 0, xpEarned: 0, gemsEarned: 0 });
      }
    } else {
      setWinResult({ points: 0, xpEarned: 0, gemsEarned: 0 });
    }

    // Trigger achievement detection and refresh profile XP/gems
    if (profileId) {
      window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, {
        detail: { profileId },
      }));
      queryClient.invalidateQueries({ queryKey: [`/api/profiles/${profileId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/achievements/${profileId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/stats/${profileId}`] });
    }

    // Claim challenge bonus if this game was started from a challenge
    if (challengeType && profileId) {
      try {
        const bonus = await customFetch<{ alreadyClaimed: boolean; bonusXp: number; bonusGems: number }>(
          '/api/memory-challenges/complete',
          { method: 'POST', body: JSON.stringify({ profileId, type: challengeType, elapsedSeconds: currentElapsed, flips: currentFlips, points: pts, ...(challengeDate ? { date: challengeDate } : {}) }) }
        );
        setChallengeCompleted(true);
        if (!bonus.alreadyClaimed) {
          setChallengeBonus({ bonusXp: bonus.bonusXp, bonusGems: bonus.bonusGems });
        }
      } catch { /* non-fatal */ }
    }
  }, [gameId, elapsed, flips, challengeType, challengeDate, profileId, gridSize, tipsUsed, queryClient, hasSpecialGameQuery]);

  // Wrap completeGame in a ref so the card-click closure captures it fresh
  const completeGameRef = useRef(completeGame);
  useEffect(() => { completeGameRef.current = completeGame; }, [completeGame]);

  const handleShare = useCallback(async () => {
    const sizeLabel = GRID_OPTIONS.find(o => o.size === gridSize)?.label ?? `${gridSize}×${gridSize}`;
    const diffLabel = GRID_OPTIONS.find(o => o.size === gridSize)?.name ?? '';
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const appUrl = appShareUrlForPath(`${memoryBookmarkPath(gridSize)}?start=1`);
    const lines = [
      `${winMessage?.emoji ?? '🎉'} Matched all ${getPairs(gridSize)} pairs (${sizeLabel} ${diffLabel}) in ${formatTime(elapsed)}!`,
      `🔄 ${flips} flip${flips !== 1 ? 's' : ''}`,
      winResult && winResult.points > 0 ? `+${winResult.points.toLocaleString()} pts` : null,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : '🧠 Play Brain Games . Online',
      `🔗 ${appUrl}`,
    ].filter(Boolean).join('\n');
    try {
      const result = await shareOrDownloadShareCard({
        title: `Memory Match ${sizeLabel}`,
        lines: lines.split('\n'),
        shareText: lines,
        shareUrl: appUrl,
        accent: '#8b7cf6',
        filename: 'memory-match-result.png',
      });
      if (result === 'downloaded') {
        toast.success('Result link copied — paste it into your message!', { duration: 3000 });
      }
    } catch {
      try {
        await navigator.clipboard.writeText(lines);
        toast.success('Result copied to clipboard!', { duration: 2500 });
      } catch {
        // user cancelled or clipboard blocked — silent
      }
    }
  }, [gridSize, profile, winMessage, elapsed, flips, winResult]);

  const totalPairs = getPairs(gridSize);
  const theme = getTheme(availableThemeId as any);

  const infoDialogs = (
    <>
  {/* Rules modal */}
  <Dialog open={infoModal === 'rules'} onOpenChange={o => !o && setInfoModal(null)}>
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-primary" /> Rules
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
        <p>Memory Match is a classic concentration game where all cards start face-down.</p>
        <ul className="space-y-2 list-none">
          {[
            'Tap any face-down card to flip it and reveal its symbol, number, letter, or word.',
            'Tap a second card — if the cards match (picture to picture, or word to picture), both stay face-up.',
            'If they don\'t match, both cards flip back after a short delay.',
            'Match all pairs to complete the game.',
            'Fewer flips and less time earns a higher score.',
          ].map((rule, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-0.5 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>
        <p className="pt-1">
          Grid sizes range from 2×4 (4 pairs) up to 8×8 (32 pairs). Points, XP, and 💎 gems are awarded on completion.
        </p>
      </div>
    </DialogContent>
  </Dialog>

  {/* Controls modal */}
  <Dialog open={infoModal === 'controls'} onOpenChange={o => !o && setInfoModal(null)}>
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Keyboard className="w-5 h-5 text-primary" /> Controls
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-4 text-sm">
        <div>
          <p className="font-semibold text-foreground mb-2">Mouse / Touch</p>
          <div className="space-y-1.5 text-muted-foreground">
            {[
              ['Tap a face-down card', 'Flip it to reveal its symbol, number, letter, or word'],
              ['Tap a second card', 'Attempt a match'],
              ['Wait after a mismatch', 'Cards auto-flip back'],
              ['Reset button', 'Start the same grid over'],
            ].map(([action, result]) => (
              <div key={action} className="flex justify-between gap-4">
                <span>{action}</span>
                <span className="text-foreground font-medium text-right">{result}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="border-t pt-3">
          <p className="font-semibold text-foreground mb-2">Scoring</p>
          <div className="space-y-1.5 text-muted-foreground">
            {[
              ['Base score', 'Increases with grid size'],
              ['Time bonus', 'Faster completion = more points'],
              ['Flip bonus', 'Fewer flips = more points'],
              ['XP & Gems', 'Awarded on game completion'],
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
  <Dialog open={infoModal === 'backstory'} onOpenChange={o => !o && setInfoModal(null)}>
    <DialogContent className="max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Scroll className="w-5 h-5 text-primary" /> Backstory
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
        <p>
          Memory Match — also known as Concentration, Pairs, or Pelmanism — is one of the oldest card games in the world, with roots stretching back to 19th-century Japan.
        </p>
        <p>
          The game was popularised in the West as <em>Concentration</em>, named after the mental effort required to hold multiple card positions in mind simultaneously. It appeared in parlour game books as early as the 1890s and became a staple of children's toy boxes throughout the 20th century.
        </p>
        <p>
          Memory Match is a practice game for recalling positions and spotting matching symbols; any learning benefit varies by player.
        </p>
        <p>
          In the digital era the game has evolved far beyond a standard 52-card deck. Here you can play with themed images, numbers, letters, short words, or word-and-picture pairs across grids from a quick 2×4 sprint to a challenging 8×8 marathon, then compare your results on the leaderboard.
        </p>
      </div>
    </DialogContent>
  </Dialog>
    </>
  );

  // ── Setup screen ─────────────────────────────────────────────────────────────
  if (phase === 'setup') {
    return (
      <div className="max-w-lg md:max-w-2xl lg:max-w-6xl mx-auto w-full animate-in fade-in duration-500 flex flex-col gap-4 sm:gap-6 pb-20 sm:pb-8">

        <GamePageHeader
          title="Memory Match"
          subtitle={profile ? `Welcome back, ${profile.username}` : 'Flip cards to find matching pairs'}
          backLabel="Home"
          onBack={() => setLocation('/')}
          gameId="memory"
          onHelp={() => setInfoModal('rules')}
          className="border-fuchsia-200/80 bg-gradient-to-br from-fuchsia-50 via-white to-violet-100 shadow-violet-500/10 dark:border-fuchsia-800/60 dark:from-fuchsia-950/60 dark:via-card dark:to-violet-950/60"
        />

        {/* ── Grid size hero card — same pattern as other games ── */}
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="relative isolate overflow-hidden rounded-2xl border-2 border-violet-200/80 bg-gradient-to-br from-white via-violet-50 to-fuchsia-50 p-3 shadow-xl shadow-violet-500/10 dark:border-violet-800/50 dark:from-card dark:via-violet-950/35 dark:to-fuchsia-950/40 sm:p-5">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-amber-300/25 blur-2xl dark:bg-amber-400/10" />
          <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-violet-200/70 bg-white/65 px-3 py-3 dark:border-violet-800/50 dark:bg-slate-950/20 sm:flex">
            <GameCover game="memory" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
            <div className="min-w-0 flex-1">
              <h2 className="font-serif text-lg font-bold">Ready to match?</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">Flip two cards at a time and find every pair. Pick a grid size to start.</p>
            </div>
          </div>
          <p className="relative z-10 mb-2 hidden text-xs font-semibold uppercase tracking-widest text-violet-700 dark:text-violet-300 sm:block">Choose Grid Size</p>
          <div className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5">
            {renderGridOptions.map(opt => (
              <button
                key={opt.size}
                onClick={() => startGame(opt.size)}
                className="group flex min-h-[72px] sm:min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-violet-200/80 bg-gradient-to-br from-violet-50 to-fuchsia-50 p-2 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-violet-400 hover:shadow-md active:scale-[0.98] dark:border-violet-800/60 dark:from-violet-950/45 dark:to-fuchsia-950/40"
              >
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-violet-500/10 text-violet-600 group-hover:bg-violet-500/20 sm:h-9 sm:w-9"><LevelTierIcon label={opt.name} /></span>
                <span className="text-sm font-bold leading-tight">{opt.name}</span>
                <span className="text-[10px] leading-tight text-muted-foreground">{opt.desc} · +{MEMORY_COMPLETION_REWARDS[opt.size].xp} XP · {MEMORY_COMPLETION_REWARDS[opt.size].gems} 💎</span>
              </button>
            ))}
          </div>

          {/* Display mode options, then symbol samples — below level selection */}
          <div className="relative z-10 mt-3 flex flex-col items-center gap-2 rounded-xl border border-violet-200/70 bg-white/65 px-3 py-2.5 dark:border-violet-800/50 dark:bg-slate-950/20">
            <div className="memory-display-toggle grid w-full max-w-md grid-cols-5 gap-0.5 rounded-xl border border-violet-200 bg-white/60 p-0.5 shadow-sm dark:border-violet-700/50 dark:bg-slate-950/30">
              {([
                { id: 'image'      as DisplayMode, label: '🎴'        , title: 'Images' },
                { id: 'number'     as DisplayMode, label: '123'       , title: 'Numbers' },
                { id: 'alpha'      as DisplayMode, label: 'ABC'       , title: 'Letters' },
                { id: 'word'       as DisplayMode, label: 'Words'     , title: 'Short words' },
                { id: 'word-image' as DisplayMode, label: 'Word+Pic'  , title: 'Word ↔ Image: match each word with its picture' },
              ] as const).map(m => (
                <button
                  key={m.id}
                  type="button"
                  title={m.title}
                  aria-label={m.title}
                  aria-pressed={displayMode === m.id}
                  onClick={() => setDisplayMode(m.id)}
                  className={[
                    'min-w-0 w-full rounded-lg px-1 py-1.5 text-[10px] font-bold leading-none whitespace-nowrap transition-all sm:text-xs',
                    displayMode === m.id
                      ? 'bg-violet-500 text-white shadow'
                      : 'text-muted-foreground hover:text-foreground',
                  ].join(' ')}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {displayMode === 'image' && (
              <label className="flex w-full max-w-md items-center gap-2 text-xs font-semibold text-muted-foreground">
                <span className="shrink-0">Image set</span>
                <select value={availableThemeId} onChange={event => setThemeId(event.target.value)} aria-label="Memory Match image set" className="h-9 min-w-0 flex-1 rounded-lg border border-violet-200 bg-background px-2 text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800">
                  {imageThemes.map(theme => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
                </select>
              </label>
            )}
            <div className="memory-symbol-preview flex flex-wrap items-center justify-center gap-1.5">
              {displayMode === 'image'
                ? theme.symbols.slice(0, 5).map((sym, i) => (
                    <MemoryThemeSymbol key={i} themeId={themeId} value={i + 1} sym={sym} />
                  ))
                : displayMode === 'word'
                  ? WORD_LABELS.slice(0, 4).map((word) => (
                      <span key={word} className="text-sm font-extrabold tracking-tight text-violet-700 dark:text-violet-200">{capitalizeWord(word)}</span>
                    ))
                  : displayMode === 'word-image'
                    ? WORD_IMAGE_PICTURES.slice(0, 2).map((pic, i) => (
                        <React.Fragment key={pic.word}>
                          {i > 0 && <span className="text-muted-foreground">·</span>}
                          <MemoryThemeSymbol themeId={pic.themeId} value={pic.value} sym={pic.emoji} />
                          <span className="text-sm font-extrabold tracking-tight text-violet-700 dark:text-violet-200">{capitalizeWord(pic.word)}</span>
                        </React.Fragment>
                      ))
                    : (displayMode === 'number'
                        ? ['1','2','3','4','5']
                        : ALPHA_LABELS.slice(0, 5)
                      ).map((lbl, i) => (
                        <span key={i} className={`text-xl font-black leading-none ${displayMode === 'alpha' ? 'font-mono' : ''}`}>{lbl}</span>
                      ))
              }
            </div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-4 sm:gap-6">

        {/* Quick links — Stats & Leaderboard */}
        <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
          <button
            onClick={() => setLocation('/profile?tab=memory')}
            className="flex items-center gap-3 rounded-xl border bg-card p-3 sm:p-4 hover:bg-muted/50 hover:border-primary/30 transition-all text-left"
          >
            <BarChart2 className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="font-semibold text-sm">My Stats</p>
              <p className="text-xs text-muted-foreground hidden sm:block">Wins &amp; best times</p>
            </div>
          </button>
          <button
            onClick={() => setLocation('/leaderboard/memory/')}
            className="flex items-center gap-3 rounded-xl border bg-card p-3 sm:p-4 hover:bg-muted/50 hover:border-primary/30 transition-all text-left"
          >
            <Trophy className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="font-semibold text-sm">Memory Match Leaderboard</p>
              <p className="text-xs text-muted-foreground hidden sm:block">All-time Memory scores</p>
            </div>
          </button>
        </div>

        {/* Challenge banner */}
        <button
          onClick={() => setLocation('/memory-challenge/')}
          className="w-full flex items-center justify-between rounded-xl border-2 border-violet-300/50 bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-950/20 dark:to-purple-950/20 dark:border-violet-800/30 hover:border-violet-400/60 hover:from-violet-100 hover:to-purple-100 dark:hover:from-violet-950/30 dark:hover:to-purple-950/30 transition-all px-4 py-3 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-violet-500/15 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-violet-600" />
            </div>
            <div>
              <p className="font-semibold text-sm">Daily Memory Match</p>
              <p className="text-xs text-muted-foreground">One shared deck for everyone each day · weekly challenges too</p>
            </div>
          </div>
          <span className="text-violet-500 font-bold shrink-0">→</span>
        </button>

        {/* Info links */}
        <ChallengeFriendButton
          gameType={"memory"}
          gameMode={gameMode}
          profileId={profileId}
          settings={{ memoryGridSize: gridSize }}
        />
        <div className="home-info-links flex items-center justify-center gap-6 lg:gap-3 bg-card border border-border rounded-xl px-4 py-2.5">
          <button
            onClick={() => setInfoModal('rules')}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" /> Rules
          </button>
          <span className="text-border">·</span>
          <button
            onClick={() => setInfoModal('controls')}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <Keyboard className="w-3.5 h-3.5" /> Controls
          </button>
          <span className="text-border">·</span>
          <button
            onClick={() => setInfoModal('backstory')}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <Scroll className="w-3.5 h-3.5" /> Backstory
          </button>
        </div>

        </div>
        </div>
        <MobileContentDisclosure
          id="memory-guidance"
          title="More Memory Match guidance"
          className="rounded-2xl border border-violet-400/25 bg-card p-5 sm:p-6"
        >
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-foreground">
              How to play and improve at Memory Match
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Every card begins face-down. Turn over two cards per move: a
              matching pair stays visible, while a mismatch turns back over
              after a short pause. The useful information is not only the
              symbol—it is the position where you saw it.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 text-sm text-muted-foreground leading-relaxed">
            <article>
              <h3 className="font-semibold text-foreground">Build a location map</h3>
              <p className="mt-1">
                Scan the board in a consistent order, such as left to right
                across each row. When two cards do not match, remember both
                locations. If one of those symbols appears again, use the
                earlier position instead of turning over a random card.
              </p>
            </article>
            <article>
              <h3 className="font-semibold text-foreground">Pick a board that fits your session</h3>
              <p className="mt-1">
                The 2×4 Easy board has 4 pairs, 4×4 Medium has 8, 8×4 Hard
                has 16, and 8×8 Expert has 32. Start smaller while learning the
                routine; larger boards ask you to keep more locations in mind.
              </p>
            </article>
            <article>
              <h3 className="font-semibold text-foreground">Choose how cards look</h3>
              <p className="mt-1">
                Switch between numbers, letters, short words, themed image
                symbols, or Word ↔ Image, where one card shows a picture and
                its partner shows the matching word. Display style changes the
                cards, not the matching rule: find the two cards with the same
                value.
              </p>
            </article>
            <article>
              <h3 className="font-semibold text-foreground">Understand your result</h3>
              <p className="mt-1">
                The result records your completion time and flips. A faster
                finish with fewer flips earns a stronger score. You can start
                as a guest; signing in is optional for profile statistics and
                synced progress.
              </p>
            </article>
          </div>
          <Link
            href="/guides/#memory-guide-title"
            className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Read the full Memory Match guide
          </Link>
        </section>
        </MobileContentDisclosure>

        {infoDialogs}

      </div>
    );
  }

  // ── Win screen ───────────────────────────────────────────────────────────────
  if (phase === 'won') {
    return (
      <div className="max-w-lg mx-auto w-full space-y-4 animate-in fade-in duration-500 pt-2 sm:pt-3">
        <Confetti />
        <div className="flex justify-end gap-1"><Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setInfoModal('rules')} aria-label="How to play"><CircleHelp className="h-5 w-5" /></Button><FavoriteButton gameId={"memory"} /></div>
        <div className="rounded-2xl bg-primary text-primary-foreground p-3.5 sm:p-4 text-center space-y-1.5 sm:space-y-2 shadow-lg">
          <div className="text-3xl sm:text-4xl">{winMessage?.emoji ?? '🎉'}</div>
          <h1 className="text-xl sm:text-2xl leading-tight font-serif font-bold">{winMessage?.headline ?? 'You won!'}</h1>
          <p className="opacity-80 text-xs sm:text-sm">
            All {totalPairs} pairs matched · {formatTime(elapsed)} · {flips} flip{flips !== 1 ? "s" : ""}
          </p>
          {winResult && (
            <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm sm:text-base font-black text-primary-foreground">
              <span>+{winResult.points.toLocaleString()} pts</span>
              <span>+{winResult.gemsEarned} 💎</span>
              {winResult.xpEarned > 0 && <span>+{winResult.xpEarned} XP</span>}
            </p>
          )}
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-2 mt-0.5 text-xs sm:text-sm opacity-80 hover:opacity-100 transition-opacity bg-white/15 hover:bg-white/25 rounded-lg px-3 sm:px-4 py-1"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share your result
          </button>
        </div>

        {winResult?.isPersonalBest && (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-yellow-300/60 bg-card px-4 py-2.5">
            <span className="text-lg">🏆</span>
            <span className="font-bold text-yellow-700 dark:text-yellow-400 text-sm">New Personal Best!</span>
          </div>
        )}

        {duelGameId && <section className="rounded-xl border border-primary/25 bg-card p-4 text-center" aria-live="polite">
          <h2 className="font-bold">Challenge result</h2>
          {!duelResult || duelResult.status !== 'completed' ? <p className="mt-1 text-sm text-muted-foreground">You completed in {formatTime(elapsed)} and earned {winResult?.points.toLocaleString() ?? '…'} points. Waiting for your opponent to finish…</p> : (() => {
            const mine = duelResult.challengerId === profileId ? duelResult.challengerPoints : duelResult.challengedPoints;
            const theirs = duelResult.challengerId === profileId ? duelResult.challengedPoints : duelResult.challengerPoints;
            const opponent = duelResult.challengerId === profileId ? duelResult.challengedUsername : duelResult.challengerUsername;
            const outcome = duelResult.winnerId === null ? 'It’s a tie!' : duelResult.winnerId === profileId ? 'You won the challenge!' : 'You lost the challenge.';
            return <><p className="mt-1 text-lg font-black">{outcome}</p><p className="mt-1 text-sm text-muted-foreground">You: {mine ?? 0} points · {opponent}: {theirs ?? 0} points</p><p className="mt-1 text-xs text-muted-foreground">Completed in {formatTime(elapsed)} · {duelResult.winnerId === null ? 'Both players earned 2 bonus gems.' : duelResult.winnerId === profileId ? 'You earned 10 bonus gems.' : `${opponent} earned 10 bonus gems.`}</p></>;
          })()}
        </section>}

        <div className="bg-card border border-border rounded-2xl p-3 sm:p-4 space-y-2 sm:space-y-3">
          <Button variant="outline" className="w-full gap-2" onClick={() => startGame(gridSize)}>
            <RotateCcw className="w-4 h-4" /> Play again ({GRID_OPTIONS.find(o => o.size === gridSize)?.name} · {GRID_OPTIONS.find(o => o.size === gridSize)?.desc})
          </Button>
          {completedDuelId && (
            <Button
              variant="outline"
              className="w-full gap-2"
              onClick={() => setLocation(`/challenges?rematchDuelId=${completedDuelId}`)}
            >
              <RotateCcw className="w-4 h-4" /> Rematch
            </Button>
          )}

          <div className="space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground text-center">Or start a new game</p>
            <div className="grid grid-cols-2 gap-2">
              {filteredGridOptions.map(opt => (
                <button
                  key={opt.size}
                  onClick={() => startGame(opt.size)}
                  className={[
                    'flex flex-col items-center gap-1 rounded-xl border-2 py-2.5 sm:py-3 px-2 text-center transition-all',
                    opt.size === gridSize
                      ? 'border-primary bg-primary/10 shadow-sm'
                      : 'border-border bg-background hover:border-primary/40 hover:bg-muted/50',
                  ].join(' ')}
                >
                  <span className="font-black text-base text-primary">{opt.name}</span>
                  <span className="text-[10px] text-muted-foreground leading-tight">{opt.desc}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2 rounded-xl border border-border bg-background/60 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Game style · starts a new game</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {([
                { id: 'image' as DisplayMode, label: '🃏 Images' },
                { id: 'number' as DisplayMode, label: '123 Numbers' },
                { id: 'alpha' as DisplayMode, label: 'ABC Letters' },
                { id: 'word' as DisplayMode, label: 'Words' },
                { id: 'word-image' as DisplayMode, label: 'Word + Picture' },
              ] as const).map((option) => (
                <button key={option.id} type="button" aria-pressed={displayMode === option.id}
                  onClick={() => { setDisplayMode(option.id); void startGame(gridSize); }}
                  className={`min-h-10 rounded-lg border px-2 py-2 text-xs font-semibold transition ${displayMode === option.id ? 'border-violet-500 bg-violet-50 text-violet-800 dark:bg-violet-950/40 dark:text-violet-200' : 'border-border bg-card text-muted-foreground hover:border-violet-300'}`}>
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          {displayMode === 'image' && (
            <label className="flex items-center gap-2 rounded-xl border border-violet-200 bg-background px-3 py-2 text-xs font-semibold text-muted-foreground dark:border-violet-800">
              <span>Image set</span>
              <select value={availableThemeId} onChange={event => setThemeId(event.target.value)} aria-label="Memory Match image set" className="h-8 min-w-0 flex-1 rounded-lg border border-violet-200 bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800">
                {imageThemes.map(theme => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
              </select>
            </label>
          )}
          <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
            <Button variant="ghost" size="sm" className="justify-start gap-1.5" onClick={() => setLocation('/memory')}><LayoutGrid className="w-4 h-4" /> Game home</Button>
            <Button variant="ghost" size="sm" className="justify-start gap-1.5" onClick={() => setLocation('/leaderboard/memory')}><Trophy className="w-4 h-4" /> Leaderboard</Button>
            <Button variant="ghost" size="sm" className="justify-start gap-1.5" onClick={() => setLocation('/profile?tab=memory')}><BarChart2 className="w-4 h-4" /> My stats</Button>
            <Button variant="ghost" size="sm" className="justify-start gap-1.5" onClick={() => setLocation('/')}><Home className="w-4 h-4" /> Home</Button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: Timer, label: 'Time', value: formatTime(elapsed) },
            { icon: Repeat2, label: 'Flips', value: flips.toString() },
            { icon: Trophy, label: 'Points', value: winResult ? winResult.points.toLocaleString() : '—' },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl border bg-card p-3 sm:p-4 text-center space-y-1">
              <Icon className="w-4 h-4 text-primary mx-auto" />
              <p className="text-lg sm:text-xl font-black tabular-nums">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>

        {winResult && (winResult.xpEarned > 0 || winResult.gemsEarned > 0) && (
          <div className="rounded-xl border-2 border-primary/20 bg-card p-4 flex items-center justify-center gap-6">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-500" />
              <span className="font-black text-lg">+{winResult.xpEarned} XP</span>
            </div>
            <div className="flex items-center gap-2">
              <Gem className="w-5 h-5 text-cyan-500" />
              <span className="font-black text-lg">+{winResult.gemsEarned} 💎</span>
            </div>
          </div>
        )}

        {tipsUsed > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800/40 px-4 py-3 flex items-center gap-3">
            <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
            <p className="text-sm text-amber-700 dark:text-amber-400">
              <span className="font-semibold">{tipsUsed} tip{tipsUsed > 1 ? 's' : ''} used</span>
              {' '}— −{Math.min(40, tipsUsed * 15)}% score penalty applied
            </p>
          </div>
        )}

        {challengeCompleted && challengeType && (
          <div className="rounded-2xl border-2 border-violet-300/50 bg-gradient-to-r from-violet-50 via-fuchsia-50 to-amber-50 p-4 space-y-3 dark:border-violet-800/50 dark:from-violet-950/35 dark:via-fuchsia-950/25 dark:to-amber-950/20">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-violet-100 p-2 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300">
                {challengeType === 'daily' ? <CalendarDays className="w-5 h-5" /> : <Brain className="w-5 h-5" />}
              </div>
              <div>
                <p className="font-bold text-violet-800 dark:text-violet-200">
                  {challengeType === 'daily' ? 'Daily' : 'Weekly'} Challenge Complete! 🎊
                </p>
                <p className="text-sm text-violet-700/80 dark:text-violet-300/80">
                  {challengeType === 'daily'
                    ? 'Come back tomorrow for a new challenge.'
                    : 'Come back next week for a new challenge.'}
                </p>
              </div>
            </div>
            {challengeBonus && (
              <div className="flex items-center gap-5">
                <div className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-yellow-500" />
                  <span className="font-black">+{challengeBonus.bonusXp} bonus XP</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Gem className="w-4 h-4 text-cyan-500" />
                  <span className="font-black">+{challengeBonus.bonusGems} bonus 💎</span>
                </div>
              </div>
            )}
            {challengeType === 'daily' && (
              <DailyChallengePlayNav
                dailyDate={challengeDate ?? new Date().toISOString().slice(0, 10)}
                endpoint="/api/memory-challenges/info"
                hrefFor={(c, d) => `/memory?size=${c.daily.gridSize}&challenge=daily&date=${d}`}
              />
            )}
            <Button
              variant="outline"
              className="w-full gap-2 border-violet-300/70 bg-background/70 hover:bg-violet-100/70 dark:border-violet-700/60 dark:hover:bg-violet-900/40"
              onClick={() => setLocation('/memory-challenge/')}
            >
              View Memory Challenges
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}

        {challengeType !== 'daily' && (
          <div className="rounded-2xl border-2 border-violet-300/50 bg-gradient-to-r from-violet-50 via-fuchsia-50 to-amber-50 p-4 space-y-3 dark:border-violet-800/50 dark:from-violet-950/35 dark:via-fuchsia-950/25 dark:to-amber-950/20">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-violet-100 p-2 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-violet-800 dark:text-violet-200">Try Today's Daily Challenge</p>
                <p className="text-sm text-violet-700/80 dark:text-violet-300/80">
                  Match today's shared cards and keep your daily challenge streak going.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              className="w-full gap-2 border-violet-300/70 bg-background/70 hover:bg-violet-100/70 dark:border-violet-700/60 dark:hover:bg-violet-900/40"
              onClick={() => setLocation('/memory-challenge/')}
            >
              Play Daily Challenge
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}

        {infoDialogs}
      </div>
    );
  }

  // ── Game board ───────────────────────────────────────────────────────────────
  const colClass = gridSize === 2 ? 'grid-cols-4' : gridSize === 4 ? 'grid-cols-4' : gridSize === 6 ? 'grid-cols-4' : 'grid-cols-8';
  // In Word ↔ Image each pair shows one picture and one word. The first card
  // of each value in the stable deck order is the picture.
  const wordImagePictureIds = new Set<number>();
  {
    const seenValues = new Set<number>();
    for (const c of cards) {
      if (!seenValues.has(c.value)) {
        seenValues.add(c.value);
        wordImagePictureIds.add(c.id);
      }
    }
  }

  return (
    <div className="max-w-2xl w-full space-y-4 animate-in fade-in duration-300 -mx-2 px-2 sm:mx-auto sm:px-0">
      <GamePageHeader
        title="Memory Match"
        subtitle={profile ? `Welcome back, ${profile.username}` : 'Flip cards to find matching pairs'}
        backLabel="Back"
        onBack={() => setShowAbandonConfirm(true)}
        gameId="memory"
        onHelp={() => setInfoModal('rules')}
        className="border-fuchsia-200/80 bg-gradient-to-br from-fuchsia-50 via-white to-violet-100 shadow-violet-500/10 dark:border-fuchsia-800/60 dark:from-fuchsia-950/60 dark:via-card dark:to-violet-950/60"
      />
      {/* Abandon game confirmation */}
      <Dialog open={showAbandonConfirm} onOpenChange={setShowAbandonConfirm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Abandon this game?</DialogTitle>
            <DialogDescription>
              You have {matchedCount} of {totalPairs} pairs matched. Your progress will be lost if you go back to setup.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" className="flex-1" onClick={() => setShowAbandonConfirm(false)}>
              Keep Playing
            </Button>
            <Button variant="destructive" className="flex-1" onClick={() => {
              if (!hasSpecialGameQuery) localStorage.removeItem('brain-games-memory-session');
              setShowAbandonConfirm(false);
              setPhase('setup');
            }}>
              Abandon Game
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset / new-game confirmation */}
      <AlertDialog open={!!pendingAction} onOpenChange={(open) => { if (!open) setPendingAction(null); }}>
        <AlertDialogContent className="max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction?.type === 'reset' ? 'Reset this game?' : 'Start a new game?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.type === 'reset'
                 ? 'The current board will be reshuffled and your current progress will be lost.'
                 : `This starts a new shuffled ${GRID_OPTIONS.find(o => o.size === (pendingAction as any)?.size)?.desc ?? 'game'} board. Your current progress will be lost.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Playing</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!pendingAction) return;
                if (pendingAction.type === 'reset') startGame(gridSize);
                else startGame(pendingAction.size);
                setPendingAction(null);
              }}
            >
              {pendingAction?.type === 'reset' ? 'Reset' : 'Start New Game'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Card grid */}
      {/* For 8×4: fix grid height to viewport so 8 rows fit without scrolling */}
      <div
        className={`memory-card-grid ${gridSize !== 2 ? 'memory-card-grid-fixed-height' : ''} grid ${colClass} gap-1 sm:gap-2`}
        style={(gridSize === 4 || gridSize === 6 || gridSize === 8) ? {
          height: 'calc(100dvh - 280px)',
          gridTemplateRows: gridSize === 4 ? 'repeat(4, 1fr)' : 'repeat(8, 1fr)',
        } : undefined}
      >
        {cards.map(card => (
          <MemoryCard
            // Card ids are reused by every new deck. Including the board size
            // prevents React from carrying a previous game's image component
            // across a 4-pair → 8-pair switch.
            key={`${gridSize}-${card.id}-${card.value}`}
            card={card}
            themeId={themeId}
            onClick={() => handleCardClick(card.id)}
            disabled={lockBoard}
            size={gridSize}
            displayMode={displayMode}
            hinted={hintedIds.includes(card.id)}
            fillHeight={gridSize === 4 || gridSize === 6 || gridSize === 8}
            isPictureFace={wordImagePictureIds.has(card.id)}
          />
        ))}
      </div>

      <GameStatsBar
        accent="violet"
        className="flex-wrap justify-center"
        progress={(matchedCount / totalPairs) * 100}
        progressLabel="Pairs matched"
        stats={[
          ...(profile?.showTimer !== false ? [{ key: "time", icon: Timer, value: formatTime(elapsed) }] : []),
          { key: "flips", icon: Repeat2, value: flips, suffix: "flips" },
          { key: "pairs", icon: Trophy, value: `${matchedCount}/${totalPairs}`, suffix: "matched" },
        ]}
      >
        <div className="w-full basis-full rounded-lg border border-border bg-muted/40 p-1">
          <div className="grid w-full grid-cols-5 gap-0.5">
            {([
              { id: 'image' as DisplayMode, label: '\u{1F3B4}', tooltip: 'Image mode' },
              { id: 'number' as DisplayMode, label: '123', tooltip: 'Number mode' },
              { id: 'alpha' as DisplayMode, label: 'ABC', tooltip: 'Alpha mode' },
              { id: 'word' as DisplayMode, label: 'Word', tooltip: 'Word mode' },
              { id: 'word-image' as DisplayMode, label: 'Word+Pic', tooltip: 'Word ↔ Image mode' },
            ] as const).map(m => (
              <button key={m.id} type="button" onClick={() => setDisplayMode(m.id)} aria-label={m.tooltip} aria-pressed={displayMode === m.id} title={m.tooltip}
                className={`min-w-0 w-full rounded-md px-0.5 py-2 text-[10px] font-bold leading-none whitespace-nowrap transition-all sm:text-xs ${displayMode === m.id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                {m.label}
              </button>
            ))}
          </div>
        </div>
        {displayMode === 'image' && imageThemes.length > 1 && (
          <select aria-label="Memory Match image set" title="Change image set" value={availableThemeId} onChange={event => setThemeId(event.target.value)} className="h-9 max-w-full shrink-0 rounded-lg border border-violet-200 bg-background px-2 text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800">
            {imageThemes.map(theme => <option key={theme.id} value={theme.id}>{theme.name}</option>)}
          </select>
        )}
        <HintButton
          used={tipsUsed}
          canRequest={!lockBoard && (tipsUsed < MAX_TIPS || canEarnExtraTip)}
          isShowingRewardedTip={isShowingRewardedTip}
          canShowRewardedTip={canEarnExtraTip}
          onClick={() => tipsUsed < MAX_TIPS ? handleTip() : handleRewardedTip()}
        />

        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0"
          onClick={() => setPendingAction({ type: 'reset' })}
          aria-label="Reset game"
          title="Reset game"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>

        <GameSoundToggle sounds={sounds} />
        {!hasSpecialGameQuery && filteredGridOptions.length > 1 && (
          <select
            aria-label="Grid size"
            title="Changing grid size starts a new game"
            value={gridSize}
            onChange={(e) => startGame(Number(e.target.value) as GridSize)}
            className="h-8 w-[5.5rem] shrink-0 rounded-lg border border-violet-200 bg-background px-1.5 text-[11px] font-semibold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800 sm:w-auto sm:px-2"
          >
            {filteredGridOptions.map(opt => (
              <option key={opt.size} value={opt.size}>{opt.name}</option>
            ))}
          </select>
        )}
      </GameStatsBar>

      <p className="text-center text-xs text-muted-foreground bg-card border border-border rounded-lg px-4 py-2">
        {displayMode === 'image'
          ? <>Theme: {theme.name} · <button onClick={() => setLocation('/themes')} className="underline underline-offset-2 hover:text-foreground transition-colors">Change</button></>
          : displayMode === 'number'
            ? 'Number mode · 1 – 32'
            : displayMode === 'alpha'
              ? 'Alpha mode · A–Z + a–f'
              : displayMode === 'word'
                ? 'Word mode · 32 short words'
                : 'Word ↔ Image mode · match each word to its picture'
        }
      </p>
      {infoDialogs}
    </div>
  );
}
