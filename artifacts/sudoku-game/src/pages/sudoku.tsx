import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useSearch } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { useImageTheme } from '@/hooks/use-image-theme';
import { useUnlockedImageThemes } from '@/hooks/use-unlocked-items';
import { usePageMeta } from '@/components/page-meta';
import { useCreateGame, useGetProfile, customFetch, generatePuzzle } from '@workspace/api-client-react';
import { generateOfflinePuzzle } from '@/lib/sudoku-generator';
import { ThemeIcon } from '@/components/theme-icons';
import { MobileContentDisclosure } from '@/components/mobile-content-disclosure';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { ChartBar as BarChart2, Trophy, Hash, Type, Palette, Flame, BookOpen, Keyboard, Scroll, RotateCcw, Grid3x3 } from 'lucide-react';
import { IMAGE_THEMES } from '@/lib/themes';
import {
  difficultyFromSlug,
  gridSizeFromSlug,
  modeFromQuery,
  sudokuGamePath,
  sudokuSetupPath,
  type SudokuDifficulty,
  type SudokuGridSize,
  type SudokuRouteMode,
} from '@/lib/sudoku-routes';
import {
  LAST_GRID_SIZE_KEY,
  getLastPlayedDifficulty,
  getLastPlayedGridSize,
  rememberSudokuDifficulty,
} from '@/lib/sudoku-preferences';
import gameFeatures from '@/config/game-features.json';
import { GameCover } from "@/components/game-cover";
import { GamePageHeader } from "@/components/game-page-header";
import { ChallengeFriendButton } from "@/components/challenge-friend-button";
import { useNativeAdPlacement } from "@/lib/native-portal-ad";

interface ActiveGame {
  id: number;
  puzzle?: { difficulty: string; gridSize: number };
  elapsedSeconds: number;
  mistakeCount: number;
}

type Difficulty = SudokuDifficulty;
type GridSize = SudokuGridSize;

const GRID_OPTIONS: { size: GridSize; label: string; sublabel: string; difficulties: Difficulty[] }[] = [
  { size: 3, label: '3×3', sublabel: 'Baby', difficulties: ['easy', 'medium', 'hard', 'expert'] },
  { size: 4, label: '4×4', sublabel: 'Mini', difficulties: ['easy', 'medium', 'hard', 'expert'] },
  { size: 6, label: '6×6', sublabel: 'Dual', difficulties: ['easy', 'medium', 'hard', 'expert'] },
  { size: 9, label: '9×9', sublabel: 'Classic', difficulties: ['easy', 'medium', 'hard', 'expert'] },
  { size: 16, label: '16×16', sublabel: 'Pro', difficulties: ['easy', 'medium', 'hard', 'expert'] },
];

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];

// sessionStorage flag: set when the bookmark URL is updated by an in-page
// selection control (play style / difficulty) so the auto-start bookmark
// effect does not treat it as an explicit "play this variant" navigation.
const SUDOKU_SKIP_AUTOSTART_KEY = 'sudoku-skip-bookmark-autostart';

type InfoModal = 'rules' | 'controls' | 'backstory' | null;

export interface SudokuHomeProps {
  gridSlug?: string;
  difficultySlug?: string;
  modeSlug?: SudokuRouteMode;
  autoStartFromBookmark?: boolean;
}

export default function SudokuHome({
  gridSlug,
  difficultySlug,
  modeSlug,
  autoStartFromBookmark = false,
}: SudokuHomeProps = {}) {
  useNativeAdPlacement(!autoStartFromBookmark);
  const bookmarkedSize = gridSizeFromSlug(gridSlug);
  const bookmarkedDifficulty = difficultyFromSlug(difficultySlug);
  const routeTitle = bookmarkedSize && bookmarkedDifficulty
    ? `${bookmarkedSize}×${bookmarkedSize} ${bookmarkedDifficulty} Sudoku Online | Play Brain Games . Online`
    : "Play Sudoku Online Free | Easy to Expert Puzzles";
  const routeDescription = bookmarkedSize && bookmarkedDifficulty
    ? `Play a ${bookmarkedDifficulty} ${bookmarkedSize}×${bookmarkedSize} Sudoku puzzle online on Play Brain Games . Online.`
    : "Play free online Sudoku on 3×3 to 16×16 grids. Learn a row, column, and box solving routine, use candidate notes, and play as a guest.";
  usePageMeta({
    title: routeTitle,
    description: routeDescription,
    path: bookmarkedSize && bookmarkedDifficulty
      ? `/sudoku/${gridSlug}/${difficultySlug}`
      : "/sudoku",
  });
  const { profileId, isReady } = useAuth();
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const urlParams = new URLSearchParams(search);
  const sizeParam = urlParams.get('size');
  const queryMode = modeFromQuery(urlParams.get('mode'));
  const bookmarkedMode = modeSlug ?? queryMode ?? 'number';
  const initialSize = (
    bookmarkedSize ??
    ([3, 4, 6, 9, 16].includes(Number(sizeParam))
      ? Number(sizeParam)
      : getLastPlayedGridSize() ?? 9)
  ) as GridSize;
  const [difficulty, setDifficulty] = useState<Difficulty>(bookmarkedDifficulty ?? getLastPlayedDifficulty);
  const [gridSize, setGridSize] = useState<GridSize>(initialSize);
  const { themeId, setThemeId } = useImageTheme();
  const { imageThemes } = useUnlockedImageThemes(profileId);
  const availableThemeId = imageThemes.some(theme => theme.id === themeId) ? themeId : imageThemes[0]?.id ?? 'shapes';
  const [infoModal, setInfoModal] = useState<InfoModal>(null);

  const { data: profile } = useGetProfile(profileId as number);

  const gameMode = (profile?.gameMode ?? '4all') as 'children' | 'adult' | '4all';
  const filteredGridOptions = GRID_OPTIONS.filter(opt =>
    gameMode === 'children' ? [3, 4, 6].includes(opt.size) :
    gameMode === 'adult'    ? [9, 16].includes(opt.size) :
    true
  );

  const createGame = useCreateGame();
  const [isGenerating, setIsGenerating] = useState(false);
  // Do NOT gate on !isReady — auth taking time is not a reason to block the
  // grid tiles. doStart() already handles the !profileId case by going offline.
  const isLoading = isGenerating || createGame.isPending;

  const [activeGame, setActiveGame] = useState<ActiveGame | null>(null);
  // Play style selected for the *next* game — grid-size buttons start the game immediately
  // using whichever style is currently selected.
  const [selectedMode, setSelectedMode] = useState<SudokuRouteMode>(bookmarkedMode);
  const [pendingStart, setPendingStart] = useState<{ size: GridSize; mode: 'number' | 'alpha' | 'image'; difficulty?: Difficulty } | null>(null);

  useEffect(() => {
    if (!filteredGridOptions.find(o => o.size === gridSize)) {
      setGridSize(filteredGridOptions[0].size);
    }
  }, [gameMode]);

  useEffect(() => {
    if (!profileId || !isReady) return;
    customFetch<ActiveGame>(`/api/sudoku-games/active/${profileId}`)
      .then(g => {
        // Check if this game was locally marked as abandoned (e.g. the API
        // call in game.tsx failed on a slow mobile network).
        try {
          const abandonedId = Number(sessionStorage.getItem('sudoku-abandoned-game-id'));
          if (abandonedId && g.id === abandonedId) {
            // Suppress the resume banner and retry the abandon API call.
            customFetch(`/api/sudoku-games/${g.id}/abandon`, { method: 'POST' }).catch(() => {});
            sessionStorage.removeItem('sudoku-abandoned-game-id');
            setActiveGame(null);
            return;
          }
          if (abandonedId && g.id !== abandonedId) {
            // A newer game already replaced the abandoned one.
            sessionStorage.removeItem('sudoku-abandoned-game-id');
          }
        } catch {}
        setActiveGame(g);
      })
      .catch(() => {
        try { sessionStorage.removeItem('sudoku-abandoned-game-id'); } catch {}
        setActiveGame(null);
      });
  }, [profileId, isReady, location]);

  const modesForSize = (size: GridSize): Array<'number' | 'alpha' | 'image'> => {
    const smallGrid = size === 3 || size === 4 || size === 6;
    const modes: Array<'number' | 'alpha' | 'image'> = ['number'];
    if (smallGrid || gameFeatures.alphabetModeEnabled) modes.push('alpha');
    if (smallGrid || gameFeatures.imageModeEnabled) modes.push('image');
    return modes;
  };
  const availableModes = modesForSize(gridSize);

  // Keep direct bookmark routes and browser navigation reflected in the
  // controls if the same component instance receives new route params.
  useEffect(() => {
    if (bookmarkedSize && bookmarkedSize !== gridSize) setGridSize(bookmarkedSize);
    if (bookmarkedDifficulty && bookmarkedDifficulty !== difficulty) setDifficulty(bookmarkedDifficulty);
    if (bookmarkedMode !== selectedMode) setSelectedMode(bookmarkedMode);
  }, [bookmarkedSize, bookmarkedDifficulty, bookmarkedMode]);

  const startInFlightRef = useRef(false);
  const bookmarkStartRef = useRef(false);

  const markInternalSelection = () => {
    try { sessionStorage.setItem(SUDOKU_SKIP_AUTOSTART_KEY, '1'); } catch { /* ignore */ }
  };

  const updateBookmarkUrl = (
    size: GridSize,
    nextDifficulty: Difficulty,
    mode: SudokuRouteMode = selectedMode,
  ) => {
    const safeMode = modesForSize(size).includes(mode) ? mode : 'number';
    setLocation(sudokuSetupPath(size, nextDifficulty, safeMode), { replace: true });
  };

  const abandonActiveServerGame = async (game: ActiveGame | null = activeGame) => {
    if (!game) return;

    // Clear the banner immediately so a delayed active-game refetch cannot
    // reopen the confirmation dialog while the replacement game is starting.
    setActiveGame(null);
    try {
      sessionStorage.setItem('sudoku-abandoned-game-id', String(game.id));
    } catch {}

    // Do not make starting a new game depend on a healthy API connection.
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500);
    try {
      await customFetch(`/api/sudoku-games/${game.id}/abandon`, {
        method: 'POST',
        signal: controller.signal,
      });
    } catch {
      // The sessionStorage marker lets Home retry after navigation.
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const doStart = async (size: GridSize, requestedMode: 'number' | 'alpha' | 'image', difficultyOverride?: Difficulty) => {
    if (startInFlightRef.current) return;
    startInFlightRef.current = true;
    const mode = modesForSize(size).includes(requestedMode) ? requestedMode : 'number';
    const effectiveDifficulty = difficultyOverride ?? difficulty;
    setPendingStart(null);
    await abandonActiveServerGame();
    const offlineRoute = () =>
      sudokuGamePath(size, effectiveDifficulty, 0, mode, Date.now());
    const clearLegacyOfflineStorage = () => {
      localStorage.removeItem('sudoku-grid-0');
      localStorage.removeItem('sudoku-notes-0');
      localStorage.removeItem('sudoku-elapsed-0');
    };

    // Always pre-generate an offline puzzle synchronously (instant from the
    // default bank) so the user can play immediately no matter what.
    try {
      generateOfflinePuzzle(effectiveDifficulty, size);
      localStorage.setItem(LAST_GRID_SIZE_KEY, String(size));
      rememberSudokuDifficulty(effectiveDifficulty);
    } catch { /* ignore */ }

    const browserIsOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (!isReady || !profileId || browserIsOffline) {
      // Guests, pending auth, and disconnected browsers should never wait for
      // an API request. The local puzzle is already generated above.
      clearLegacyOfflineStorage();
      setLocation(offlineRoute());
      startInFlightRef.current = false;
      return;
    }

    // Signed-in: race the API against a short timeout.
    // If the API wins → go to the tracked online game.
    // If the timer fires first → go to the offline game immediately.
    setIsGenerating(true);
    let settled = false;

    let controller: AbortController | null = null;
    const goOffline = () => {
      if (settled) return;
      settled = true;
      controller?.abort();
      setIsGenerating(false);
      startInFlightRef.current = false;
      setActiveGame(null);
      clearLegacyOfflineStorage();
      setLocation(offlineRoute());
    };

    // Keep the online path quick, but give the API enough time for a cold
    // start / slow network before falling back to the offline game. Two
    // sequential calls (puzzle + create game) commonly need 2-4 s.
    const fallbackTimer = setTimeout(goOffline, 5000);

    try {
      controller = new AbortController();
      const puzzle = await generatePuzzle(
        { difficulty: effectiveDifficulty, gridSize: size as any },
        { signal: controller.signal },
      );
      if (!puzzle) throw new Error('no puzzle');
      const game = await createGame.mutateAsync({
        data: { profileId, puzzleId: puzzle.id, difficulty: effectiveDifficulty },
      });
      clearTimeout(fallbackTimer);
      if (!settled) {
        settled = true;
        setIsGenerating(false);
        startInFlightRef.current = false;
        setActiveGame(null);
        setLocation(sudokuGamePath(size, effectiveDifficulty, game.id, mode));
      }
    } catch {
      clearTimeout(fallbackTimer);
      goOffline();
    }
  };

  // A canonical bookmark is an explicit request to play that exact variant.
  // Start it even while auth/profile sync is pending; doStart can open the
  // bundled offline puzzle immediately and sync results later if possible.
  useEffect(() => {
    if (!autoStartFromBookmark || !bookmarkedSize || !bookmarkedDifficulty) {
      return;
    }
    // Play-style / difficulty pill clicks update the bookmark URL via
    // setLocation, which remounts this screen on the auto-start route. The
    // flag marks that navigation as an internal selection change, not an
    // explicit "play this bookmark" request.
    let skipAutoStart = false;
    try {
      if (sessionStorage.getItem(SUDOKU_SKIP_AUTOSTART_KEY)) {
        sessionStorage.removeItem(SUDOKU_SKIP_AUTOSTART_KEY);
        skipAutoStart = true;
      }
    } catch { /* ignore */ }
    if (skipAutoStart || bookmarkStartRef.current) {
      bookmarkStartRef.current = true;
      return;
    }
    bookmarkStartRef.current = true;
    doStart(bookmarkedSize, bookmarkedMode, bookmarkedDifficulty);
  }, [
    autoStartFromBookmark,
    bookmarkedSize,
    bookmarkedDifficulty,
    bookmarkedMode,
  ]);

  // Grid-size selection starts a game at the current difficulty and play style.
  const handleSelectSize = (size: GridSize) => {
    if (startInFlightRef.current) return;
    setGridSize(size);
    const mode = modesForSize(size).includes(selectedMode) ? selectedMode : 'number';
    setSelectedMode(mode);
    const activeMatchesPick =
      activeGame?.puzzle?.gridSize === size &&
      activeGame?.puzzle?.difficulty === difficulty;
    if (activeGame && activeMatchesPick) {
      setPendingStart({ size, mode, difficulty });
    } else {
      doStart(size, mode, difficulty);
    }
  };

  // Difficulty selection changes the option used when a grid size is started.
  const handleSelectDifficulty = (value: Difficulty) => {
    if (startInFlightRef.current) return;
    setDifficulty(value);
    rememberSudokuDifficulty(value);
    const mode = modesForSize(gridSize).includes(selectedMode) ? selectedMode : 'number';
    markInternalSelection();
    updateBookmarkUrl(gridSize, value, mode);
  };

  const activeTheme = IMAGE_THEMES.find(t => t.id === availableThemeId) ?? IMAGE_THEMES[0];

  // Determine grid column layout based on number of options
  const getGridCols = () => {
    const count = filteredGridOptions.length;
    if (count === 2) return 'grid-cols-2';
    if (count === 3) return 'grid-cols-2 sm:grid-cols-3';
    if (count === 4) return 'grid-cols-2 sm:grid-cols-4';
    return 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';
  };

  return (
    <div className="max-w-lg md:max-w-2xl lg:max-w-6xl mx-auto w-full animate-in fade-in duration-500 flex flex-col gap-4 sm:gap-5">

      {/* ── Page header ── */}
      <GamePageHeader
        title="Sudoku"
        subtitle={profile ? `Welcome back, ${profile.username}` : "Fill the grid using logic"}
        backLabel="Home"
        onBack={() => setLocation("/")}
        gameId="sudoku"
        onHelp={() => setInfoModal('rules')}
        className="border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-indigo-100 shadow-sky-500/10 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-indigo-950/60"
      />

      {/* ── Resume active game ── */}
      {activeGame && (() => {
        const gs = activeGame.puzzle?.gridSize;
        const validForMode =
          gameMode === 'children' ? [3, 4, 6].includes(gs!) :
          gameMode === 'adult'    ? [9, 16].includes(gs!) :
          true;
        return validForMode;
      })() && (
        <div className="rounded-2xl border-2 border-cyan-200/70 bg-gradient-to-br from-cyan-50 via-sky-50 to-indigo-50 p-3 shadow-lg shadow-cyan-500/10 dark:border-cyan-800/50 dark:from-cyan-950/40 dark:via-card dark:to-indigo-950/50">
        <button
          onClick={() => {
            if (activeGame.puzzle) {
              setLocation(sudokuGamePath(
                activeGame.puzzle.gridSize,
                activeGame.puzzle.difficulty,
                activeGame.id,
              ));
            } else {
              setLocation(sudokuGamePath(gridSize, difficulty, activeGame.id));
            }
          }}
          className="w-full flex items-center gap-3 rounded-xl border-2 border-cyan-300/60 bg-gradient-to-r from-cyan-100/70 via-sky-100/60 to-indigo-100/70 p-3 text-left transition-all hover:border-primary/70 hover:from-cyan-200/80 hover:to-indigo-200/80 dark:border-cyan-700/50 dark:from-cyan-950/50 dark:via-sky-950/40 dark:to-indigo-950/50"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
            <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm text-primary">Resume Last Game</p>
            <p className="text-xs text-muted-foreground capitalize">
              {activeGame.puzzle ? `${activeGame.puzzle.gridSize}×${activeGame.puzzle.gridSize} · ${activeGame.puzzle.difficulty}` : 'In progress'}
              {activeGame.mistakeCount > 0 && ` · ${activeGame.mistakeCount} mistake${activeGame.mistakeCount !== 1 ? 's' : ''}`}
            </p>
          </div>
          <div className="text-primary text-lg shrink-0">→</div>
        </button>
        </div>
      )}

      {/* ══════════════════════════════════════════
          New-game hero card — unified responsive layout
          ══════════════════════════════════════════ */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="relative isolate overflow-hidden rounded-2xl border-2 border-sky-200/80 bg-gradient-to-br from-white via-sky-50 to-indigo-50 p-3 shadow-xl shadow-sky-500/10 dark:border-sky-800/50 dark:from-card dark:via-sky-950/35 dark:to-indigo-950/45 sm:p-5">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-400 via-sky-500 to-indigo-500" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-indigo-300/20 blur-2xl dark:bg-indigo-400/10" />

        {/* Card header — cover + title */}
        <div className="relative z-10 mb-4 hidden items-center gap-3 rounded-xl border border-sky-200/70 bg-white/65 px-3 py-3 dark:border-sky-800/50 dark:bg-slate-950/20 sm:flex">
          <GameCover game="sudoku" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-black/5 dark:ring-white/10" />
          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-lg font-bold">Ready to play?</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Choose a difficulty and play style, then tap a grid size to start
            </p>
          </div>
        </div>

        <div className="relative z-10 flex flex-col gap-4">

        {/* Difficulty — select the level for the next game */}
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-300">Difficulty</p>
          <div className="flex flex-wrap gap-2">
            {DIFFICULTIES.map(d => (
              <button
                key={d}
                type="button"
                disabled={isLoading}
                onClick={() => handleSelectDifficulty(d)}
                aria-pressed={difficulty === d}
                className={[
                  'rounded-full border-2 px-3 py-1.5 text-xs font-semibold transition-all disabled:opacity-60',
                  difficulty === d
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-sky-200/80 bg-white/50 hover:border-sky-400 dark:border-sky-800/60 dark:bg-slate-950/20',
                ].join(' ')}
              >
                {d[0].toUpperCase() + d.slice(1)}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[10px] text-muted-foreground">Tap a grid size to start a {difficulty} game</p>
        </div>

        {/* Grid size — selecting a size starts the game at the chosen difficulty */}
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-300">Grid Size</p>
          <div className={`grid gap-2 sm:gap-2.5 ${getGridCols()}`}>
            {filteredGridOptions.map(opt => (
              <button
                key={opt.size}
                type="button"
                disabled={isLoading}
                onClick={() => handleSelectSize(opt.size)}
                aria-label={`Start ${opt.label} ${difficulty} Sudoku`}
                aria-pressed={gridSize === opt.size}
                className={[
                  'group flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] disabled:opacity-60 sm:min-h-[92px] sm:p-3',
                  gridSize === opt.size
                    ? 'border-sky-500 bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md'
                    : 'border-sky-200/80 bg-gradient-to-br from-white to-sky-50 hover:border-sky-400 dark:border-sky-800/60 dark:from-slate-950/40 dark:to-sky-950/40',
                ].join(' ')}
              >
                <span className={`grid h-8 w-8 place-items-center rounded-xl sm:h-9 sm:w-9 ${gridSize === opt.size ? 'bg-white/15 text-white' : 'bg-sky-500/10 text-sky-600'}`}>
                  <Grid3x3 className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                </span>
                <span className="text-sm font-bold leading-tight sm:text-base">{opt.label}</span>
                <span className={`text-[10px] leading-tight ${gridSize === opt.size ? 'opacity-80' : 'text-muted-foreground'}`}>{opt.sublabel}</span>
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[10px] text-muted-foreground">Choose a grid size to start</p>
        </div>

        {/* Play style pills — only shown when multiple modes available (small grids) */}
        {availableModes.length > 1 && (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-sky-700 dark:text-sky-300">Play Style</p>
            <div className="flex gap-2 flex-wrap">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setSelectedMode('number');
                  markInternalSelection();
                  updateBookmarkUrl(gridSize, difficulty, 'number');
                }}
                aria-pressed={selectedMode === 'number'}
                className={[
                  'flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-semibold transition-all',
                     selectedMode === 'number' ? 'border-primary bg-primary text-primary-foreground' : 'border-sky-200/80 bg-white/50 hover:border-sky-400 dark:border-sky-800/60 dark:bg-slate-950/20',
                ].join(' ')}
              >
                <Hash className="w-3 h-3" /> Numbers
              </button>
              {availableModes.includes('alpha') && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setSelectedMode('alpha');
                    markInternalSelection();
                    updateBookmarkUrl(gridSize, difficulty, 'alpha');
                  }}
                  aria-pressed={selectedMode === 'alpha'}
                  className={[
                    'flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-semibold transition-all',
                     selectedMode === 'alpha' ? 'border-primary bg-primary text-primary-foreground' : 'border-sky-200/80 bg-white/50 hover:border-sky-400 dark:border-sky-800/60 dark:bg-slate-950/20',
                  ].join(' ')}
                >
                  <Type className="w-3 h-3" /> Text
                </button>
              )}
              {availableModes.includes('image') && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setSelectedMode('image');
                    markInternalSelection();
                    updateBookmarkUrl(gridSize, difficulty, 'image');
                  }}
                  aria-pressed={selectedMode === 'image'}
                  className={[
                    'flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-semibold transition-all',
                     selectedMode === 'image' ? 'border-primary bg-primary text-primary-foreground' : 'border-sky-200/80 bg-white/50 hover:border-sky-400 dark:border-sky-800/60 dark:bg-slate-950/20',
                  ].join(' ')}
                >
                  <ThemeIcon themeId={availableThemeId} value={1} size={12} /> Images or icons
                </button>
              )}
              {availableModes.includes('image') && (
                <button type="button" onClick={() => setLocation('/themes')} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2 ml-auto">
                  <Palette className="w-3 h-3" /> Change theme
                </button>
              )}
            </div>
            {selectedMode === 'image' && availableModes.includes('image') && (
              <div className="mt-2 space-y-2">
                {imageThemes.length > 1 && <select aria-label="Sudoku icon set" value={availableThemeId} onChange={event => setThemeId(event.target.value)} className="h-9 w-full rounded-lg border border-sky-200 bg-background px-2 text-xs font-semibold text-foreground dark:border-sky-800">{imageThemes.map(theme => <option key={theme.id} value={theme.id}>{theme.name}</option>)}</select>}
                <div className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-200/70 bg-white/65 px-3 py-2 dark:border-sky-800/50 dark:bg-slate-950/20" aria-hidden="true">
                  {[1, 2, 3, 4, 5, 6].map((value) => <ThemeIcon key={value} themeId={availableThemeId} value={value} size={22} />)}
                </div>
              </div>
            )}
          </div>
        )}
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">

      {/* ── Quick links ── */}
      <div className="game-home-actions grid grid-cols-2 gap-3 lg:grid-cols-1">
        <button
          onClick={() => setLocation('/profile?tab=sudoku')}
          className="flex items-center gap-3 rounded-xl border bg-card p-3 sm:p-4 hover:bg-muted/50 hover:border-primary/30 transition-all text-left"
        >
          <BarChart2 className="w-5 h-5 text-primary shrink-0" />
          <div>
            <p className="font-semibold text-sm">My Stats</p>
            <p className="text-xs text-muted-foreground hidden sm:block">Wins &amp; best times</p>
          </div>
        </button>
        <button
          onClick={() => setLocation('/leaderboard/sudoku/')}
          className="flex items-center gap-3 rounded-xl border bg-card p-3 sm:p-4 hover:bg-muted/50 hover:border-primary/30 transition-all text-left"
        >
          <Trophy className="w-5 h-5 text-primary shrink-0" />
          <div>
            <p className="font-semibold text-sm">Sudoku Leaderboard</p>
            <p className="text-xs text-muted-foreground hidden sm:block">All-time Sudoku scores</p>
          </div>
        </button>
      </div>

      {/* ── Daily Challenge banner ── */}
      <div className="bg-card border border-border rounded-2xl p-3 sm:bg-transparent sm:border-0 sm:rounded-none sm:p-0">
      <button
        onClick={() => setLocation('/daily-challenge')}
        className="w-full flex items-center gap-3 sm:gap-4 rounded-xl border-2 border-sky-200/70 bg-sky-50 dark:bg-sky-950/40 p-3 sm:p-4 hover:bg-sky-100 dark:hover:bg-sky-950/30 transition-all text-left"
      >
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-sky-100 dark:bg-sky-900/30 flex items-center justify-center shrink-0 ring-1 ring-sky-200 dark:ring-sky-800">
          <Flame className="w-4 h-4 sm:w-5 sm:h-5 text-sky-500" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">Daily Sudoku</p>
          <p className="text-xs text-muted-foreground">Same puzzle for everyone · Refreshes at 00:00 UTC</p>
        </div>
        <div className="text-sky-400 text-lg shrink-0">→</div>
      </button>
      </div>

      {/* ── Info links ── */}
      <ChallengeFriendButton
        gameType={"sudoku"}
        gameMode={gameMode}
        profileId={profileId}
        settings={{ difficulty, sudokuGridSize: gridSize }}
      />
      <div className="home-info-links flex items-center justify-center gap-6 bg-card rounded-2xl px-5 py-4 border border-border lg:gap-3 lg:px-3">
        <button onClick={() => setInfoModal('rules')} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <BookOpen className="w-3.5 h-3.5" /> Rules
        </button>
        <span className="text-border">·</span>
        <button onClick={() => setInfoModal('controls')} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <Keyboard className="w-3.5 h-3.5" /> Controls
        </button>
        <span className="text-border">·</span>
        <button onClick={() => setInfoModal('backstory')} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <Scroll className="w-3.5 h-3.5" /> Backstory
        </button>
      </div>
      </div>
      </div>

      {!bookmarkedSize && (
        <MobileContentDisclosure
          id="sudoku-guidance"
          title="More Sudoku guidance"
          className="rounded-2xl border border-primary/20 bg-card p-5 sm:p-6"
        >
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-foreground">
              A practical way to solve Sudoku
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Sudoku is a placement puzzle, not an arithmetic test. A correct
              move follows from the symbols already present in the same row,
              column, and box. This game offers boards from 3×3 to 16×16, so you
              can practise the same logic on a size that feels manageable.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 text-sm text-muted-foreground leading-relaxed">
            <article>
              <h3 className="font-semibold text-foreground">Look for the most constrained group</h3>
              <p className="mt-1">
                Scan a row, column, or box with only a few empty cells. Note
                which symbols are missing, then check each empty cell against
                its other two groups. If only one symbol can fit, place it and
                check the affected groups again.
              </p>
            </article>
            <article>
              <h3 className="font-semibold text-foreground">Use notes when a cell has options</h3>
              <p className="mt-1">
                If a cell could still hold more than one symbol, switch to
                pencil mode and record the candidates rather than guessing.
                After placing a value, revisit nearby notes and remove
                candidates that are no longer possible.
              </p>
            </article>
            <article>
              <h3 className="font-semibold text-foreground">Choose size before raising difficulty</h3>
              <p className="mt-1">
                Baby, Mini, and Dual grids use fewer cells; Classic 9×9 is the
                familiar format; Pro 16×16 uses a larger symbol set. If a board
                feels crowded, reduce its size or difficulty first, then move
                up when you can solve it without rushing.
              </p>
            </article>
            <article>
              <h3 className="font-semibold text-foreground">Keep the rules when you change symbols</h3>
              <p className="mt-1">
                Number mode follows the standard display. Letter and image
                symbols are available on smaller grids. The symbols look
                different, but every row, column, and marked box still needs
                one of each symbol.
              </p>
            </article>
          </div>
          <Link
            href="/guides/#sudoku-guide-title"
            className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Read the worked Sudoku guide
          </Link>
        </section>
        </MobileContentDisclosure>
      )}

      {/* Rules modal */}
      <Dialog open={infoModal === 'rules'} onOpenChange={o => !o && setInfoModal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" /> Rules
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
            <p>Sudoku is a logic puzzle played on a grid divided into rows, columns, and boxes.</p>
            <ul className="space-y-2 list-none">
              {[
                'Every row must contain each symbol exactly once.',
                'Every column must contain each symbol exactly once.',
                'Every box must contain each symbol exactly once.',
                'Each generated puzzle is designed to have one unique solution, so logical deduction is enough.',
                'Cells with pre-filled values are fixed and cannot be changed.',
              ].map((rule, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
            <p className="pt-1">
               Grid sizes range from 3×3 (9 cells) up to 16×16 (256 cells). Letters and image styles are available on 3×3, 4×4, and 6×6 grids.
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
                  ['Tap a cell', 'Select it'],
                  ['Tap a number / letter', 'Fill the selected cell'],
                  ['Tap the eraser', 'Clear the selected cell'],
                  ['Tap the pencil', 'Toggle note (candidate) mode'],
                ].map(([action, result]) => (
                  <div key={action} className="flex justify-between gap-4">
                    <span>{action}</span>
                    <span className="text-foreground font-medium text-right">{result}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t pt-3">
              <p className="font-semibold text-foreground mb-2">Keyboard</p>
              <div className="space-y-1.5 text-muted-foreground">
                {[
                  ['Arrow keys', 'Move between cells'],
                   ['1–9 / A–F', 'Fill selected cell (use the on-screen keypad for 16×16 values 10–16)'],
                  ['Backspace / Delete', 'Clear selected cell'],
                  ['N', 'Toggle note mode'],
                  ['Z (Ctrl+Z)', 'Undo last move'],
                ].map(([key, result]) => (
                  <div key={key} className="flex justify-between gap-4">
                    <kbd className="px-1.5 py-0.5 rounded bg-muted text-foreground font-mono text-xs border">{key}</kbd>
                    <span className="text-right">{result}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* New game confirmation when one is in progress */}
      <Dialog open={pendingStart !== null} onOpenChange={o => !o && setPendingStart(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Start a new game?</DialogTitle>
            <DialogDescription>
              You have an unfinished{' '}
              {activeGame?.puzzle
                ? `${activeGame.puzzle.gridSize}×${activeGame.puzzle.gridSize} ${activeGame.puzzle.difficulty}`
                : ''}{' '}
              Sudoku in progress. Starting a new game will abandon it.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" className="flex-1" disabled={isLoading} onClick={() => {
              setPendingStart(null);
               if (activeGame) {
                 if (activeGame.puzzle) {
                   setLocation(sudokuGamePath(
                     activeGame.puzzle.gridSize,
                     activeGame.puzzle.difficulty,
                     activeGame.id,
                   ));
                 } else {
                   setLocation(sudokuGamePath(gridSize, difficulty, activeGame.id));
                 }
               }
            }}>
              Resume Last Game
            </Button>
            <Button className="flex-1" disabled={isLoading} onClick={() => pendingStart && doStart(pendingStart.size, pendingStart.mode, pendingStart.difficulty)}>
              Start New Game
            </Button>
          </DialogFooter>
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
              Sudoku traces its roots to the 18th-century Swiss mathematician Leonhard Euler, who invented the concept of <em>Latin squares</em> — grids where each symbol appears exactly once in every row and column.
            </p>
            <p>
              The modern puzzle was popularised in 1979 by American architect Howard Garns, who published it as <em>Number Place</em> in Dell Magazines. It remained relatively obscure until 1984, when Japanese publisher Nikoli introduced it as <em>Sūji wa dokushin ni kagiru</em> — literally "the digits must remain single" — later shortened to <strong>Sudoku</strong>.
            </p>
            <p>
              The puzzle exploded globally after Wayne Gould, a retired New Zealand judge, wrote a computer program to generate puzzles and persuaded The Times of London to publish them in 2004. Within months Sudoku had become a worldwide phenomenon.
            </p>
            <p>
              Today billions of puzzles are solved every year, and the game has expanded far beyond classic 9×9 grids — into the multi-size, multi-symbol variants you can play right here.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
