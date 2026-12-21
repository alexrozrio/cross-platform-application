import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useLocation, useSearch } from "wouter";
import {
  useGetGame,
  getGetGameQueryKey,
  useSaveGame,
  useCompleteGame,
  useGetProfile,
  useGeneratePuzzle,
  useCreateGame,
  customFetch,
  generatePuzzle,
} from "@workspace/api-client-react";
import { generateOfflinePuzzle, getOfflinePuzzle } from "@/lib/sudoku-generator";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useGameTimer } from "@/hooks/use-game-logic";
import { useImageTheme } from "@/hooks/use-image-theme";
import { useUnlockedImageThemes } from "@/hooks/use-unlocked-items";
import { useFontSize } from "@/hooks/use-font-size";
import { ThemeIcon } from "@/components/theme-icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ArrowRight, BookOpen, CalendarDays, Clock, TriangleAlert as AlertTriangle, Lightbulb, Eraser, PenLine, Hash, Type, Flame, Loader as Loader2, RotateCcw, Undo2, Pause, Play, Share2, Zap, Gem, Trophy, LayoutGrid, BarChart3, Home } from "lucide-react";
import { useSound } from "@/hooks/use-sound";
import { Confetti } from "@/components/confetti";
import { FavoriteButton } from "@/components/favorite-button";
import { GameSoundToggle } from "@/components/game-sound-toggle";
import { GameActionBar, GameStatsBar } from "@/components/game-stats-bar";
import { GamePageHeader } from "@/components/game-page-header";
import { usePageMeta } from "@/components/page-meta";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { pickCompletionMessage, type CompletionMessage } from "@/lib/completion-messages";
import { getLevelFromXp } from "@/lib/levels";
import gameFeatures from "@/config/game-features.json";
import { sudokuGamePath, sudokuSetupPath } from "@/lib/sudoku-routes";
import { IMAGE_THEMES } from "@/lib/themes";
import { rememberSudokuDifficulty } from "@/lib/sudoku-preferences";
import { shareOrDownloadShareCard } from "@/lib/share-card";
import { appShareUrlForPath } from "@/lib/app-links";
import { useGameResultVisibility } from "@/components/game-result-visibility-context";
import { ACHIEVEMENT_COMPLETION_EVENT } from "@/lib/achievement-events";
import { DailyChallengePlayNav } from "@/components/daily-challenge-play-nav";
import { useInterstitialAfterGame } from "@/lib/interstitial-ads";
import {
  useRewardedInterstitialTip,
} from "@/lib/rewarded-interstitial-tips";

interface DailyChallengeLookup { date: string | null; }
interface StreakData { currentStreak: number; longestStreak: number; completedToday: boolean; }

function milestoneMessage(streak: number): string | null {
  if (streak === 3)   return "3-day streak! You're on a roll 🔥";
  if (streak === 7)   return "One week streak! Incredible consistency 🏆";
  if (streak === 14)  return "Two weeks straight! You're unstoppable 💪";
  if (streak === 30)  return "30-day streak! A whole month — legendary! 👑";
  if (streak === 50)  return "50 days! You're a Sudoku machine 🤖";
  if (streak === 100) return "100-day streak! Hall of fame material 🌟";
  if (streak > 100 && streak % 50 === 0) return `${streak} days! Absolute legend 🌟`;
  return null;
}

// ─── Alphabet mode helpers ────────────────────────────────────────────────────

const ALPHA_COLORS = [
  "#E53935", "#1E88E5", "#43A047", "#FB8C00",
  "#8E24AA", "#00897B", "#D81B60", "#F4511E",
  "#3949AB", "#00ACC1", "#7CB342", "#F9A825",
  "#6D4C41", "#546E7A", "#5E35B1", "#E53935",
];

// Grid encoding helpers (mirror of server-side encoding)
// '1'-'9' for 1-9, 'a'-'g' for 10-16, '0' for empty
function encodeForGrid(n: number): string {
  if (n <= 9) return n.toString();
  return String.fromCharCode(87 + n); // 10→'a', 11→'b', ..., 16→'g'
}
function decodeFromGrid(c: string): number {
  const n = parseInt(c, 10);
  if (!isNaN(n)) return n;
  return c.charCodeAt(0) - 87;
}

// ─── Smart hint helpers ───────────────────────────────────────────────────────

function getPossibleValues(grid: string[], idx: number, size: number, boxRows: number, boxCols: number): number[] {
  const row = Math.floor(idx / size);
  const col = idx % size;
  const used = new Set<number>();
  for (let c = 0; c < size; c++) { const v = grid[row * size + c]; if (v !== "0") used.add(decodeFromGrid(v)); }
  for (let r = 0; r < size; r++) { const v = grid[r * size + col]; if (v !== "0") used.add(decodeFromGrid(v)); }
  if (boxRows > 0 && boxCols > 0) {
    const br = Math.floor(row / boxRows) * boxRows;
    const bc = Math.floor(col / boxCols) * boxCols;
    for (let r = br; r < br + boxRows; r++)
      for (let c = bc; c < bc + boxCols; c++) { const v = grid[r * size + c]; if (v !== "0") used.add(decodeFromGrid(v)); }
  }
  return Array.from({ length: size }, (_, i) => i + 1).filter(n => !used.has(n));
}

type HintTechnique = "naked-single" | "hidden-single-row" | "hidden-single-col" | "hidden-single-box" | "fallback";
interface HintResult {
  cell: number;
  value: number;
  technique: HintTechnique;
  techniqueLabel: string;
  reason: string;
}

/**
 * Tries logical Sudoku techniques in order of difficulty and returns the
 * simplest deduction available, with a plain-English explanation.
 *
 * Order:
 *   1. Naked Single  — only one candidate remains for a cell
 *   2. Hidden Single in Row  — a value fits in exactly one cell of a row
 *   3. Hidden Single in Column  — a value fits in exactly one cell of a column
 *   4. Hidden Single in Box  — a value fits in exactly one cell of a box
 *   5. Fallback  — too complex; reveal from the solution
 */
function findLogicalHint(
  grid: string[],
  initialGrid: string[],
  solution: string[],
  size: number,
  boxRows: number,
  boxCols: number,
  displayVal: (n: number) => string,
): HintResult | null {

  // ── 1. Naked Single ──────────────────────────────────────────────────────
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== "0" || initialGrid[i] !== "0") continue;
    const possible = getPossibleValues(grid, i, size, boxRows, boxCols);
    if (possible.length === 1) {
      const row = Math.floor(i / size) + 1;
      const col = (i % size) + 1;
      const v = possible[0];
      const boxPart = boxRows > 0 ? ", and its box" : "";
      return {
        cell: i, value: v, technique: "naked-single",
        techniqueLabel: "Naked Single",
        reason: `Row ${row}, Col ${col} can only be ${displayVal(v)}.\n`
          + `Every other number already appears somewhere in its row, column${boxPart} — ${displayVal(v)} is the only one left.`,
      };
    }
  }

  // ── 2. Hidden Single in Row ───────────────────────────────────────────────
  for (let r = 0; r < size; r++) {
    const seen: Record<number, number[]> = {};
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      if (grid[idx] !== "0" || initialGrid[idx] !== "0") continue;
      for (const v of getPossibleValues(grid, idx, size, boxRows, boxCols)) {
        (seen[v] ??= []).push(idx);
      }
    }
    for (const [vs, cells] of Object.entries(seen)) {
      if (cells.length === 1) {
        const idx = cells[0];
        const row = Math.floor(idx / size) + 1;
        const col = (idx % size) + 1;
        const v = Number(vs);
        return {
          cell: idx, value: v, technique: "hidden-single-row",
          techniqueLabel: "Hidden Single (Row)",
          reason: `Row ${row}, Col ${col} must be ${displayVal(v)}.\n`
            + `Look at Row ${row} — ${displayVal(v)} can only fit in this one cell because every other empty cell in that row is blocked by a ${displayVal(v)} already in its column or box.`,
        };
      }
    }
  }

  // ── 3. Hidden Single in Column ────────────────────────────────────────────
  for (let c = 0; c < size; c++) {
    const seen: Record<number, number[]> = {};
    for (let r = 0; r < size; r++) {
      const idx = r * size + c;
      if (grid[idx] !== "0" || initialGrid[idx] !== "0") continue;
      for (const v of getPossibleValues(grid, idx, size, boxRows, boxCols)) {
        (seen[v] ??= []).push(idx);
      }
    }
    for (const [vs, cells] of Object.entries(seen)) {
      if (cells.length === 1) {
        const idx = cells[0];
        const row = Math.floor(idx / size) + 1;
        const col = (idx % size) + 1;
        const v = Number(vs);
        return {
          cell: idx, value: v, technique: "hidden-single-col",
          techniqueLabel: "Hidden Single (Column)",
          reason: `Row ${row}, Col ${col} must be ${displayVal(v)}.\n`
            + `Look at Column ${col} — ${displayVal(v)} can only fit in this one cell because every other empty cell in that column is blocked by a ${displayVal(v)} already in its row or box.`,
        };
      }
    }
  }

  // ── 4. Hidden Single in Box ───────────────────────────────────────────────
  if (boxRows > 0 && boxCols > 0) {
    for (let br = 0; br < size; br += boxRows) {
      for (let bc = 0; bc < size; bc += boxCols) {
        const seen: Record<number, number[]> = {};
        for (let r = br; r < br + boxRows; r++) {
          for (let c = bc; c < bc + boxCols; c++) {
            const idx = r * size + c;
            if (grid[idx] !== "0" || initialGrid[idx] !== "0") continue;
            for (const v of getPossibleValues(grid, idx, size, boxRows, boxCols)) {
              (seen[v] ??= []).push(idx);
            }
          }
        }
        for (const [vs, cells] of Object.entries(seen)) {
          if (cells.length === 1) {
            const idx = cells[0];
            const row = Math.floor(idx / size) + 1;
            const col = (idx % size) + 1;
            const v = Number(vs);
            return {
              cell: idx, value: v, technique: "hidden-single-box",
              techniqueLabel: `Hidden Single (${boxRows}×${boxCols} Box)`,
              reason: `Row ${row}, Col ${col} must be ${displayVal(v)}.\n`
                + `Look at the ${boxRows}×${boxCols} box containing this cell — ${displayVal(v)} can only fit here because every other empty cell in that box is blocked by a ${displayVal(v)} in its row or column.`,
            };
          }
        }
      }
    }
  }

  // ── 5. Fallback — too complex for basic logic; reveal from solution ────────
  const empties: number[] = [];
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] === "0" && initialGrid[i] === "0") empties.push(i);
  }
  if (empties.length === 0) return null;
  const idx = empties[Math.floor(Math.random() * empties.length)];
  const row = Math.floor(idx / size) + 1;
  const col = (idx % size) + 1;
  const v = decodeFromGrid(solution[idx]);
  return {
    cell: idx, value: v, technique: "fallback",
    techniqueLabel: "Reveal",
    reason: `Row ${row}, Col ${col} = ${displayVal(v)}.\n`
      + `This cell needs an advanced technique — here's a free reveal!`,
  };
}

function computeAutoNotes(grid: string[], initialGrid: string[], size: number, boxRows: number, boxCols: number): Record<number, Set<string>> {
  const result: Record<number, Set<string>> = {};
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== "0" || initialGrid[i] !== "0") continue;
    const possible = getPossibleValues(grid, i, size, boxRows, boxCols);
    if (possible.length > 0) result[i] = new Set(possible.map(n => encodeForGrid(n)));
  }
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────

function AlphaLetter({ value, size = 32 }: { value: number; size?: number }) {
  const letter = String.fromCharCode(64 + value); // 1→A, 2→B …
  const color = ALPHA_COLORS[(value - 1) % ALPHA_COLORS.length];
  return (
    <span
      style={{
        color,
        fontSize: size,
        fontWeight: 900,
        lineHeight: 1,
        fontFamily: '"Inter", monospace',
        letterSpacing: "-0.02em",
      }}
    >
      {letter}
    </span>
  );
}

// ─── Modes ────────────────────────────────────────────────────────────────────

type GameMode = "number" | "image" | "alpha";

// ─── Cell content ─────────────────────────────────────────────────────────────

function CellContent({
  val,
  mode,
  themeId,
  gridSize,
  cellNotes,
}: {
  val: string;
  mode: GameMode;
  themeId: ReturnType<typeof useImageTheme>["themeId"];
  gridSize: number;
  cellNotes?: Set<string>;
}) {
  // alphaSize drives inline font-size in AlphaLetter; scale ~80% of cell px
  const alphaSize = gridSize === 3 ? 88 : gridSize === 4 ? 64 : gridSize === 6 ? 48 : gridSize === 16 ? 13 : 28;

  if (val !== "0") {
    const n = decodeFromGrid(val);
    if (mode === "image")
      // Wrapper fills 82% of the cell; CSS overrides the SVG's fixed width/height attrs
      return (
        <div className="w-[82%] h-[82%] flex items-center justify-center [&_svg]:w-full [&_svg]:h-full [&_img]:!w-full [&_img]:!h-full">
          <ThemeIcon themeId={themeId} value={n} size={48} />
        </div>
      );
    if (mode === "alpha") return <AlphaLetter value={n} size={alphaSize} />;
    return <>{gridSize === 16 ? n : val}</>;
  }

  if (cellNotes && cellNotes.size > 0) {
    const cols = gridSize <= 3 ? gridSize : gridSize === 4 ? 2 : gridSize === 6 ? 3 : gridSize === 16 ? 4 : 3;
    return (
      <div
        className="grid w-full h-full p-0.5 pointer-events-none"
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
      >
        {Array.from({ length: gridSize }, (_, i) => i + 1).map((n) => (
          <div key={n} className="flex items-center justify-center">
            {cellNotes.has(encodeForGrid(n)) ? (
              mode === "image" ? (
                <ThemeIcon themeId={themeId} value={n} size={10} />
              ) : mode === "alpha" ? (
                <AlphaLetter value={n} size={9} />
              ) : (
                <span
                  style={{ fontSize: "0.45rem", lineHeight: 1, opacity: 0.7 }}
                >
                  {n}
                </span>
              )
            ) : null}
          </div>
        ))}
      </div>
    );
  }

  return null;
}

// ─── Main game page ───────────────────────────────────────────────────────────

export default function Game({ id }: { id: string }) {
  const gameId = parseInt(id, 10);
  const [, setLocation] = useLocation();
  const {
    isShowingRewardedTip,
    showAdForExtraTip,
    isEnabled: canShowRewardedTip,
  } = useRewardedInterstitialTip();
  const search = useSearch();
  usePageMeta({
    title: "Play Sudoku Online | Play Brain Games . Online",
    description:
      "Play a responsive Sudoku puzzle online with multiple grid sizes, difficulty levels, notes, and progress tracking.",
    path: `/game/${id}`,
  });
  const params = new URLSearchParams(search);
  const isOfflineRoute = gameId === 0;
  // Offline games use gameId=0, so include the route's unique offlineGame
  // timestamp to prevent a new puzzle from inheriting another puzzle's entries.
  // Keeping this stable for the same URL still allows refresh/resume to work.
  const storageGameKey = isOfflineRoute
    ? `offline-${params.get("offlineGame") ?? "legacy"}`
    : String(gameId);
  const storageKeyGrid = `sudoku-grid-${storageGameKey}`;
  const storageKeyNotes = `sudoku-notes-${storageGameKey}`;
  const storageKeyElapsed = `sudoku-elapsed-${storageGameKey}`;
  const storageKeyHints = `sudoku-hints-${storageGameKey}`;
  const modeParam = params.get("mode");
  const rawMode: GameMode =
    modeParam === "image"
      ? "image"
      : modeParam === "alpha"
        ? "alpha"
        : "number";

  const switchMode = (newMode: GameMode) => {
    if (newMode === "image" && !imageModeAllowed) return;
    if (newMode === "alpha" && !alphaModeAllowed) return;
    setLocation(
      sudokuGamePath(
        game?.puzzle?.gridSize ?? 9,
        game?.puzzle?.difficulty ?? "easy",
        gameId,
        newMode,
        isOffline ? params.get("offlineGame") ?? undefined : undefined,
      ),
      { replace: true },
    );
  };

  const { profileId } = useAuth();
  const { themeId, setThemeId } = useImageTheme();
  const { imageThemes } = useUnlockedImageThemes(profileId);
  const availableThemeId = imageThemes.some((theme) => theme.id === themeId) ? themeId : imageThemes[0]?.id ?? "shapes";
  const { fontSizeId } = useFontSize();

  const { data: profile } = useGetProfile(profileId as number);
  // gameId === 0 means offline mode (API was unavailable when game was started)
  const isOffline = gameId === 0;
  const {
    data: apiGame,
    isLoading: apiLoading,
    error: apiError,
  } = useGetGame(gameId, { query: { queryKey: getGetGameQueryKey(gameId), enabled: !isOffline && !!gameId, retry: 1, retryDelay: 500 } });

  // If the API hasn't responded within 2 s, stop waiting and fall back to
  // whatever is in localStorage. Home page already waited up to 1.5 s before
  // navigating here, so 2 s extra is more than enough for a working API.
  const [apiTimedOut, setApiTimedOut] = useState(false);
  useEffect(() => {
    setApiTimedOut(false);
    if (isOffline || !apiLoading) return;
    const t = setTimeout(() => setApiTimedOut(true), 2000);
    return () => clearTimeout(t);
  }, [isOffline, apiLoading, gameId]);

  // Keep the offline object stable across renders. Parsing localStorage and
  // rebuilding this object inline meant a cell click could make the loading
  // effect below think a new game had arrived, causing React error #185
  // (maximum update depth exceeded).
  //
  // A started game should also remain playable if the API drops after the
  // route has loaded, rather than replacing the board with an error page.
  const offlineMode = isOffline || apiTimedOut || !!apiError;
  const offlinePuzzleData = useMemo(() => {
    if (!offlineMode) return null;
    return getOfflinePuzzle() ?? generateOfflinePuzzle("easy", 9);
  }, [offlineMode]);
  const game = useMemo(() => {
    if (!offlineMode) return apiGame;
    if (!offlinePuzzleData) return null;
    return {
      id: 0,
      status: "active",
      currentGrid: offlinePuzzleData.grid,
      elapsedSeconds: 0,
      mistakeCount: 0,
      hintsUsed: 0,
      puzzle: {
        id: 0,
        grid: offlinePuzzleData.grid,
        solution: offlinePuzzleData.solution,
        gridSize: offlinePuzzleData.gridSize,
        difficulty: offlinePuzzleData.difficulty,
        createdAt: "",
      },
    } as any;
  }, [apiGame, offlineMode, offlinePuzzleData]);
  const isLoading = offlineMode ? false : apiLoading;
  const error = offlineMode ? null : apiError;

  const saveGame = useSaveGame();
  const completeGame = useCompleteGame();
  const queryClient = useQueryClient();

  const urlDailyDateParam = params.get("dailyDate");
  const urlDailyDate =
    urlDailyDateParam && /^\d{4}-\d{2}-\d{2}$/.test(urlDailyDateParam)
      ? urlDailyDateParam
      : null;
  const gamePuzzleId = game?.puzzle?.id;
  const { data: dailyChallengeLookup } = useQuery<DailyChallengeLookup>({
    queryKey: ["daily-challenge-for-puzzle", gamePuzzleId],
    queryFn: () => customFetch<DailyChallengeLookup>(`/api/daily-challenge/for-puzzle/${gamePuzzleId}`),
    enabled: Boolean(gamePuzzleId && gamePuzzleId > 0),
    staleTime: 5 * 60 * 1000,
  });
  const dailyChallengeDate = dailyChallengeLookup?.date ?? urlDailyDate;
  const isDailyChallengeGame = Boolean(profileId && dailyChallengeDate);

  const gridSize = game?.puzzle?.gridSize ?? 9;
  const totalCells = gridSize * gridSize;
  // Box geometry — 6×6 uses 2×3 (non-square) boxes, so rows/cols are separate.
  const boxRows = gridSize === 3 ? 0 : gridSize === 4 ? 2 : gridSize === 6 ? 2 : gridSize === 9 ? 3 : gridSize === 16 ? 4 : 0;
  const boxCols = gridSize === 3 ? 0 : gridSize === 4 ? 2 : gridSize === 6 ? 3 : gridSize === 9 ? 3 : gridSize === 16 ? 4 : 0;
  const boxSize = Math.max(boxRows, boxCols);

  // 3×3 and 4×4 grids always offer all three play styles.
  // On 9×9 and 16×16, alphabet/image availability is controlled by the global config flags.
  const smallGrid = gridSize === 3 || gridSize === 4 || gridSize === 6;
  const alphaModeAllowed = smallGrid || gameFeatures.alphabetModeEnabled;
  const imageModeAllowed = smallGrid || gameFeatures.imageModeEnabled;
  const availableModes: GameMode[] = (
    ["number", "alpha", "image"] as GameMode[]
  ).filter(
    (m) =>
      m === "number" ||
      (m === "alpha" && alphaModeAllowed) ||
      (m === "image" && imageModeAllowed),
  );
  const mode: GameMode =
    (rawMode === "alpha" && !alphaModeAllowed) ||
    (rawMode === "image" && !imageModeAllowed)
      ? "number"
      : rawMode;

  // Mode availability depends on the target grid size (small grids always allow
  // all styles; large grids follow the global feature flags).
  const modeAllowedForSize = (m: GameMode, size: number) => {
    const small = size === 3 || size === 4 || size === 6;
    return (
      m === "number" ||
      (m === "alpha" && (small || gameFeatures.alphabetModeEnabled)) ||
      (m === "image" && (small || gameFeatures.imageModeEnabled))
    );
  };

  const [grid, setGrid] = useState<string[]>(Array(totalCells).fill("0"));
  const [initialGrid, setInitialGrid] = useState<string[]>(
    Array(totalCells).fill("0"),
  );
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const sounds = useSound(profile?.soundEnabled);
  const [notesMode, setNotesMode] = useState(false);
  const [notes, setNotes] = useState<Record<number, Set<string>>>({});
  const [mistakes, setMistakes] = useState(0);
  const [hints, setHints] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const setGameResultVisible = useGameResultVisibility();
  useEffect(() => {
    return () => setGameResultVisible(false);
  }, [setGameResultVisible]);
  useEffect(() => {
    if (isCompleted) window.scrollTo(0, 0);
  }, [isCompleted]);
  const [isGameOver, setIsGameOver] = useState(false);
  useInterstitialAfterGame(
    isCompleted || isGameOver,
    Boolean(!isCompleted && !isGameOver && (game?.status === "active" || offlineMode)),
  );
  const [challengeResult, setChallengeResult] = useState<null | {
    id: number; status: string; winnerId: number | null;
    challengerId: number; challengedId: number;
    challengerUsername: string; challengedUsername: string;
    challengerPoints: number | null; challengedPoints: number | null;
  }>(null);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [showNewGameDialog, setShowNewGameDialog] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [showHelpDialog, setShowHelpDialog] = useState(false);
  const [wrongCells, setWrongCells] = useState<Set<number>>(new Set());
  const [flashCells, setFlashCells] = useState<Set<number>>(new Set());
  const [highlightedNumber, setHighlightedNumber] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{
    grid: string[];
    notes: Record<number, Set<string>>;
    wrongCells: Set<number>;
  }>>([]);
  // Ref holds a fresh snapshot fn every render — lets useCallback handlers call it
  // without stale-closure issues and without adding snapshot state to their deps.
  const pushHistoryRef = useRef<() => void>(() => {});
  // Chosen exactly once at the moment of completion; refetches and revisits
  // must never re-randomize it or the celebration text changes on screen.
  const [completionMessage, setCompletionMessage] = useState<CompletionMessage>({
    headline: "Well done!",
    emoji: "🎉",
  });

  const MAX_MISTAKES = 3;
  const MAX_HINTS = 2;

  // Count placed cells per value; numbers at gridSize are fully placed → disable pad button
  const numberCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (let n = 1; n <= gridSize; n++) {
      const encoded = encodeForGrid(n);
      counts.set(encoded, grid.filter((c) => c === encoded).length);
    }
    return counts;
  }, [grid, gridSize]);

  const completedNumbers = useMemo(() => {
    const done = new Set<string>();
    numberCounts.forEach((count, encoded) => {
      if (count >= gridSize) done.add(encoded);
    });
    return done;
  }, [numberCounts, gridSize]);

  // Cells the player can fill (non-given) vs how many are currently filled —
  // drives the progress bar in the bottom stats bar.
  const fillProgress = useMemo(() => {
    let fillable = 0;
    let filled = 0;
    for (let i = 0; i < totalCells; i++) {
      if (initialGrid[i] === "0") {
        fillable++;
        if (grid[i] !== "0") filled++;
      }
    }
    return fillable === 0 ? 100 : (filled / fillable) * 100;
  }, [grid, initialGrid, totalCells]);
  const [isPaused, setIsPaused] = useState(false);

  // ─── Mobile browser-chrome collapse ──────────────────────────────────────────
  // Keeping the app header/nav visible (just shrunk) means the board needs the
  // extra room the browser's own address bar is holding onto. Nudging a scroll
  // into the game section (like jumping to a `#anchor`) prompts mobile Safari/
  // Chrome to auto-hide that bar, which grows the dvh-based layout to fill in.
  const gameViewRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const nudge = () => {
      if (!gameViewRef.current) return;
      // Measure the sticky nav so we never scroll the game header under it.
      // scrollIntoView({ block:"start" }) was used before but ignored the nav
      // height, causing the difficulty row to disappear under the header on load.
      const navH = (document.querySelector("header") as HTMLElement | null)?.offsetHeight ?? 44;
      const elemTop = gameViewRef.current.getBoundingClientRect().top + window.scrollY;
      // The +1 nudge prompts mobile Safari/Chrome to collapse their address bar
      // (growing the dvh layout). Subtracting navH keeps the header row visible.
      window.scrollTo({ top: Math.max(0, elemTop - navH) + 1, behavior: "auto" });
    };
    const raf = requestAnimationFrame(nudge);
    const t = setTimeout(nudge, 250);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, [gameId]);

  // ─── Board pinch-zoom & pan ──────────────────────────────────────────────────
  const [boardScale, setBoardScale] = useState(1);
  const [boardOffset, setBoardOffset] = useState({ x: 0, y: 0 });
  // Mutable ref tracks mid-gesture state without causing re-renders
  const boardGesture = useRef({
    isPinching: false, startDist: 0, startScale: 1,
    lastTap: 0,
    isPanning: false, panStartX: 0, panStartY: 0, offsetStartX: 0, offsetStartY: 0,
    totalMovement: 0, suppressNextClick: false,
  });
  // Stable refs so gesture callbacks never go stale
  const scaleRef  = useRef(boardScale);  scaleRef.current  = boardScale;
  const offsetRef = useRef(boardOffset); offsetRef.current = boardOffset;

  // Derive game mode from profile
  const rawGameMode = (profile?.gameMode ?? '4all') as 'children' | 'adult' | '4all';
  const visibleSizes = ([3, 4, 6, 9, 16] as const).filter(s =>
    rawGameMode === 'children' ? [3, 4, 6].includes(s) :
    rawGameMode === 'adult'    ? [9, 16].includes(s) :
    true
  );
  const visibleDiffs = ['easy', 'medium', 'hard', 'expert'] as const;

  // New-game switcher state — synced to the current game's size/difficulty once loaded
  const [newSize, setNewSize] = useState<3 | 4 | 6 | 9 | 16>(3);
  const [newDiff, setNewDiff] = useState<"easy" | "medium" | "hard" | "expert">("easy");
  const [newMode, setNewMode] = useState<GameMode>("number");
  const [newGameFetching, setNewGameFetching] = useState(false);

  // Sync to current game once data arrives
  useEffect(() => {
    if (game?.puzzle) {
      setNewSize(game.puzzle.gridSize as 3 | 4 | 6 | 9 | 16);
      setNewDiff((game.puzzle.difficulty ?? "easy") as "easy" | "medium" | "hard" | "expert");
      setNewMode(mode);
    }
  }, [game?.puzzle?.gridSize, game?.puzzle?.difficulty, mode]);

  // If the chosen play style isn't available for the selected grid size, fall back to Numbers.
  useEffect(() => {
    if (!modeAllowedForSize(newMode, newSize)) setNewMode("number");
  }, [newSize, newMode]);

  // Keep Home's quick-start difficulty aligned with the last Sudoku the player
  // actually opened, including games started from bookmarks or game controls.
  useEffect(() => {
    const currentDifficulty = game?.puzzle?.difficulty;
    if (
      currentDifficulty === "easy" ||
      currentDifficulty === "medium" ||
      currentDifficulty === "hard" ||
      currentDifficulty === "expert"
    ) {
      rememberSudokuDifficulty(currentDifficulty);
    }
  }, [game?.puzzle?.difficulty]);

  const createNewGame = useCreateGame();
  const newGameLoading = newGameFetching || createNewGame.isPending;

  const abandonCurrentServerGame = () => {
    if (gameId <= 0 || game?.status !== "active") return;
    try {
      sessionStorage.setItem("sudoku-abandoned-game-id", String(gameId));
    } catch {}
    void customFetch(`/api/games/${gameId}/abandon`, { method: "POST" }).catch(() => {});
  };

  // Accepts explicit overrides so callers don't have to wait for state to flush
  const handleNewGame = async (sizeOverride?: 3 | 4 | 6 | 9 | 16, diffOverride?: "easy" | "medium" | "hard" | "expert", modeOverride?: GameMode) => {
    const size = sizeOverride ?? newSize;
    const diff = diffOverride ?? newDiff;
    const wantedMode = modeOverride ?? mode;
    const nextMode = modeAllowedForSize(wantedMode, size) ? wantedMode : "number";
    if (newGameLoading) return;
    rememberSudokuDifficulty(diff);
    abandonCurrentServerGame();
    setNewGameFetching(true);
    const offlineRoute = () =>
      sudokuGamePath(size, diff, 0, nextMode, Date.now());
    const clearStorage = () => {
      localStorage.removeItem(storageKeyGrid);
      localStorage.removeItem(storageKeyNotes);
      localStorage.removeItem(storageKeyElapsed);
    };
    try {
      if (profileId) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        let puzzle: Awaited<ReturnType<typeof generatePuzzle>>;
        try {
          puzzle = await generatePuzzle(
            { difficulty: diff, gridSize: size as any },
            { signal: controller.signal },
          );
        } finally {
          clearTimeout(timeoutId);
        }
        if (!puzzle) throw new Error("No puzzle");
        const newGameResult = await createNewGame.mutateAsync({
          data: { profileId, puzzleId: puzzle.id, difficulty: diff },
        });
        clearStorage();
        setLocation(sudokuGamePath(size, diff, newGameResult.id, nextMode));
        return;
      }
      throw new Error("Not signed in");
    } catch (err) {
      console.warn("API unavailable, starting offline game:", err);
      generateOfflinePuzzle(diff, size);
      clearStorage();
      setLocation(offlineRoute());
    } finally {
      setNewGameFetching(false);
    }
  };

  // 9×9/16×16 with only Numbers available: the mode-switcher slot is replaced by a
  // Difficulty picker — changing it starts a new game immediately at the current grid size.
  const quickDifficultyInFlightRef = useRef(false);
  const [quickDifficultyLoading, setQuickDifficultyLoading] = useState(false);
  const handleQuickDifficultyChange = async (nextDifficulty: "easy" | "medium" | "hard" | "expert") => {
    if (quickDifficultyInFlightRef.current) return;
    quickDifficultyInFlightRef.current = true;
    setQuickDifficultyLoading(true);
    rememberSudokuDifficulty(nextDifficulty);
    abandonCurrentServerGame();
    const offlineRoute = () =>
      sudokuGamePath(gridSize, nextDifficulty, 0, mode, Date.now());
    const clearStorage = () => {
      localStorage.removeItem(storageKeyGrid);
      localStorage.removeItem(storageKeyNotes);
      localStorage.removeItem(storageKeyElapsed);
    };
    try {
      if (profileId) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
        let puzzle: Awaited<ReturnType<typeof generatePuzzle>>;
        try {
          puzzle = await generatePuzzle(
            { difficulty: nextDifficulty, gridSize: gridSize as any },
            { signal: controller.signal },
          );
        } finally {
          clearTimeout(timeoutId);
        }
        if (!puzzle) throw new Error("Failed to generate puzzle");
        const newGame = await createNewGame.mutateAsync({
          data: { profileId, puzzleId: puzzle.id, difficulty: nextDifficulty },
        });
        clearStorage();
        setLocation(sudokuGamePath(gridSize, nextDifficulty, newGame.id, mode));
        return;
      }
      throw new Error("Not signed in");
    } catch (err) {
      console.warn("API unavailable, starting offline game:", err);
      generateOfflinePuzzle(nextDifficulty, gridSize);
      clearStorage();
      setLocation(offlineRoute());
    } finally {
      setQuickDifficultyLoading(false);
      quickDifficultyInFlightRef.current = false;
    }
  };

  // Holds the elapsed seconds resolved once when the game first loads.
  // Using state (not an inline read) prevents re-running on every render.
  const [resumedElapsed, setResumedElapsed] = useState(0);
  const { seconds, formattedTime } = useGameTimer(
    resumedElapsed,
    !isCompleted && !isGameOver && !isPaused && game?.status === "active",
  );
  const saveTimeoutRef = useRef<number | null>(null);
  const gameLoadedRef = useRef(false);

  // Sync new-game size pill to the current game's grid size (only if valid for current mode)
  useEffect(() => {
    if (gridSize && visibleSizes.includes(gridSize as any)) {
      setNewSize(gridSize as 3 | 4 | 6 | 9 | 16);
    } else if (visibleSizes.length > 0) {
      setNewSize(visibleSizes[0]);
    }
  }, [gridSize]);

  // Clamp size when game mode changes
  useEffect(() => {
    if (!visibleSizes.includes(newSize)) {
      setNewSize(visibleSizes[0] ?? 9);
    }
  }, [rawGameMode]);

  useEffect(() => {
    if (game && !isCompleted && !isGameOver) {
      if (game.status === "completed") {
        setGameResultVisible(true);
        setIsCompleted(true);
        setCompletionMessage(pickCompletionMessage(game.puzzle?.difficulty, game.puzzle?.gridSize));
        setPointsEarned(game.points ?? null);
        setXpEarned(game.xpEarned ?? null);
        localStorage.removeItem(storageKeyGrid);
        localStorage.removeItem(storageKeyNotes);
        localStorage.removeItem(storageKeyElapsed);
        localStorage.removeItem(storageKeyHints);
        return;
      }
      const serverGrid = (game.currentGrid ?? game.puzzle?.grid ?? "").split("");
      const loadedInitial = game.puzzle?.grid.split("") || Array(totalCells).fill("0");

      // Restore elapsed time — prefer localStorage (saved every second) over
      // the server value (only updated when the grid changes).
      const savedElapsed = localStorage.getItem(storageKeyElapsed);
      const localElapsed = savedElapsed ? parseInt(savedElapsed, 10) : NaN;
      setResumedElapsed(!isNaN(localElapsed) ? localElapsed : (game.elapsedSeconds || 0));

      // Prefer localStorage grid if it has more filled cells (handles quick-refresh data loss)
      const savedGrid = localStorage.getItem(storageKeyGrid);
      const localGrid = savedGrid && savedGrid.length === serverGrid.length ? savedGrid.split("") : null;
      const serverFilled = serverGrid.filter((c: string) => c !== "0").length;
      const localFilled = localGrid ? localGrid.filter((c: string) => c !== "0").length : -1;
      const loadedGrid = localFilled > serverFilled ? localGrid! : serverGrid;

      setGrid(loadedGrid);
      setInitialGrid(loadedInitial);
      gameLoadedRef.current = true;

      // Restore notes from localStorage
      const savedNotes = localStorage.getItem(storageKeyNotes);
      if (savedNotes) {
        try {
          const parsed = JSON.parse(savedNotes) as Record<string, string[]>;
          const notesMap: Record<number, Set<string>> = {};
          for (const [k, v] of Object.entries(parsed)) {
            notesMap[Number(k)] = new Set(v);
          }
          setNotes(notesMap);
        } catch { /* ignore corrupt data */ }
      }

      const loadedMistakes = game.mistakeCount || 0;
      setMistakes(loadedMistakes);
      const savedHints = Number.parseInt(localStorage.getItem(storageKeyHints) ?? "", 10);
      setHints(Math.max(game.hintsUsed || 0, Number.isFinite(savedHints) ? savedHints : 0));
      const solution = game.puzzle?.solution;
      if (solution) {
        const wrong = new Set<number>();
        loadedGrid.forEach((val: string, i: number) => {
          if (val !== "0" && loadedInitial[i] === "0" && val !== solution[i]) {
            wrong.add(i);
          }
        });
        setWrongCells(wrong);
      }
      if (loadedMistakes >= MAX_MISTAKES) {
        setIsGameOver(true);
        if (!offlineMode) customFetch(`/api/games/${gameId}/abandon`, { method: "POST" }).catch(() => {});
      }
    }
  }, [game, isCompleted, isGameOver, totalCells, storageKeyGrid, storageKeyNotes, storageKeyHints]);

  // Immediately persist grid to localStorage on every change (no debounce).
  // Guard with gameLoadedRef so the initial empty-grid render does NOT overwrite saved data.
  useEffect(() => {
    if (!gameLoadedRef.current || isCompleted || isGameOver) return;
    localStorage.setItem(storageKeyGrid, grid.join(""));
  }, [grid, isCompleted, isGameOver, storageKeyGrid]);

  // Persist elapsed seconds to localStorage every second so resuming the game
  // continues the timer from where the user left off (server only updates
  // elapsedSeconds when the grid changes, which could leave it stale).
  useEffect(() => {
    if (!gameLoadedRef.current || isCompleted || isGameOver) return;
    localStorage.setItem(storageKeyElapsed, String(seconds));
  }, [seconds, isCompleted, isGameOver, storageKeyElapsed]);

  // Immediately persist notes to localStorage on every change.
  useEffect(() => {
    if (!gameLoadedRef.current) return;
    const serialized: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(notes)) {
      serialized[k] = Array.from(v);
    }
    localStorage.setItem(storageKeyNotes, JSON.stringify(serialized));
  }, [notes, storageKeyNotes]);

  useEffect(() => {
    if (!gameLoadedRef.current || isCompleted || isGameOver) return;
    localStorage.setItem(storageKeyHints, String(hints));
  }, [hints, isCompleted, isGameOver, storageKeyHints]);

  useEffect(() => {
    if (offlineMode || isCompleted || !game || grid.join("") === game.currentGrid) return;
    if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = window.setTimeout(() => {
      saveGame.mutate({
        id: gameId,
        data: {
          currentGrid: grid.join(""),
          elapsedSeconds: seconds,
          mistakeCount: mistakes,
          hintsUsed: hints,
        },
      });
    }, 2000);
    return () => {
      if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
    };
  }, [grid, seconds, mistakes, hints, gameId, isCompleted, game]);

  const [pointsEarned, setPointsEarned] = useState<number | null>(null);
  const [xpEarned, setXpEarned] = useState<number | null>(null);
  const [isPersonalBest, setIsPersonalBest] = useState(false);
  const completionStartedRef = useRef(false);
  useEffect(() => {
    completionStartedRef.current = false;
  }, [storageGameKey]);

  const checkCompletion = useCallback(
    (currentGrid: string[], solution?: string) => {
      if (!solution) return;
      if (currentGrid.join("") === solution) {
        if (completionStartedRef.current) return;
        completionStartedRef.current = true;
        sounds.complete();
        setGameResultVisible(true);
        setIsCompleted(true);
        setCompletionMessage(pickCompletionMessage(game?.puzzle?.difficulty, game?.puzzle?.gridSize));
        if (offlineMode) {
          localStorage.removeItem(storageKeyGrid);
          localStorage.removeItem(storageKeyNotes);
          localStorage.removeItem(storageKeyElapsed);
          setPointsEarned(null);

          // An offline route has no server game ID. If the connection came
          // back while the user was solving, create a tracked game now and
          // use the normal server completion path so score, XP, gems, stats,
          // and achievements are recorded. The request itself is the
          // connectivity check; navigator.onLine avoids an unnecessary wait
          // when the browser already knows it is disconnected.
          const trySyncingCompletion = async (): Promise<boolean> => {
            const browserIsOffline = typeof navigator !== "undefined" && navigator.onLine === false;
            if (browserIsOffline || (gameId === 0 && !profileId)) return false;

            try {
              let completionGameId = gameId;
              if (completionGameId === 0) {
                const offlinePuzzle = game?.puzzle;
                if (!offlinePuzzle || !profileId) return false;

                const controller = new AbortController();
                const timeoutId = window.setTimeout(() => controller.abort(), 8000);
                try {
                  const puzzle = await generatePuzzle(
                    {
                      difficulty: offlinePuzzle.difficulty as any,
                      gridSize: offlinePuzzle.gridSize as any,
                    },
                    { signal: controller.signal },
                  );
                  if (!puzzle) throw new Error("No puzzle returned");

                  const createdGame = await customFetch<{ id: number }>("/api/games", {
                    method: "POST",
                    body: JSON.stringify({
                      profileId,
                      puzzleId: puzzle.id,
                      difficulty: offlinePuzzle.difficulty,
                    }),
                    signal: controller.signal,
                  });
                  completionGameId = createdGame.id;
                } finally {
                  window.clearTimeout(timeoutId);
                }
              }

              const completionController = new AbortController();
              const completionTimeoutId = window.setTimeout(() => completionController.abort(), 3000);
              let data: { points?: number; xpEarned?: number; isPersonalBest?: boolean };
              try {
                data = await customFetch<{ points?: number; xpEarned?: number; isPersonalBest?: boolean }>(
                  `/api/games/${completionGameId}/complete`,
                  {
                    method: "POST",
                    body: JSON.stringify({
                      elapsedSeconds: seconds,
                      mistakeCount: mistakes,
                      hintsUsed: hints,
                    }),
                    signal: completionController.signal,
                  },
                );
              } finally {
                window.clearTimeout(completionTimeoutId);
              }

              const pts = data.points ?? null;
              setPointsEarned(pts);
              setXpEarned((data as { xpEarned?: number }).xpEarned ?? null);
              setIsPersonalBest((data as any).isPersonalBest === true);
              if (profileId) {
                 window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, {
                   detail: { profileId },
                 }));
                queryClient.invalidateQueries({ queryKey: [`/api/profiles/${profileId}`] });
                await queryClient.refetchQueries({
                  queryKey: [`/api/profiles/${profileId}`],
                  type: "active",
                });
                queryClient.invalidateQueries({ queryKey: [`/api/achievements/${profileId}`] });
                queryClient.invalidateQueries({ queryKey: [`/api/stats/${profileId}`] });
                queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
                queryClient.invalidateQueries({ queryKey: ["tournament-breakdown"] });
              }

              return true;
            } catch {
              return false;
            }
          };

          void trySyncingCompletion();
          return;
        }
        completeGame.mutate(
          {
            id: gameId,
            data: {
              elapsedSeconds: seconds,
              mistakeCount: mistakes,
              hintsUsed: hints,
            },
          },
          {
            onSuccess: async (data) => {
              localStorage.removeItem(storageKeyGrid);
              localStorage.removeItem(storageKeyNotes);
              localStorage.removeItem(storageKeyElapsed);
              if (profileId) {
                window.dispatchEvent(new CustomEvent(ACHIEVEMENT_COMPLETION_EVENT, {
                  detail: { profileId },
                }));
                queryClient.invalidateQueries({ queryKey: [`/api/profiles/${profileId}`] });
                await queryClient.refetchQueries({
                  queryKey: [`/api/profiles/${profileId}`],
                  type: "active",
                });
                queryClient.invalidateQueries({ queryKey: [`/api/achievements/${profileId}`] });
                queryClient.invalidateQueries({ queryKey: [`/api/stats/${profileId}`] });
                queryClient.invalidateQueries({ queryKey: ["/api/tournaments/leaderboard"] });
                queryClient.invalidateQueries({ queryKey: ["tournament-breakdown"] });
              }

              const pts = data.points ?? null;
              setPointsEarned(pts);
              setXpEarned((data as { xpEarned?: number }).xpEarned ?? null);
              setIsPersonalBest((data as any).isPersonalBest === true);
              // Resolve the local score first, then keep the result current while the opponent plays.
              const refreshChallengeResult = async () => {
                try {
                  const cr = await customFetch<NonNullable<typeof challengeResult>>(`/api/challenges/for-game/${gameId}`);
                  setChallengeResult(cr);
                  if (cr.status !== "completed") window.setTimeout(() => void refreshChallengeResult(), 5000);
                } catch {}
              };
              window.setTimeout(() => void refreshChallengeResult(), 800);

              if (isDailyChallengeGame) {
                try {
                  const streak = await customFetch<StreakData>(
                    `/api/daily-challenge/streak/${profileId}`,
                  );
                  queryClient.setQueryData(
                    ["daily-challenge-streak", profileId],
                    streak,
                  );
                  const milestone = milestoneMessage(streak.currentStreak);
                  setTimeout(() => {
                    if (milestone) {
                      toast(`🔥 ${streak.currentStreak}-day streak!`, {
                        description: milestone,
                        duration: 6000,
                        icon: <Flame className="w-4 h-4 text-orange-500" />,
                      });
                    } else {
                      toast(`🔥 ${streak.currentStreak}-day streak!`, {
                        description:
                          streak.currentStreak === 1
                            ? "Daily challenge complete! Come back tomorrow to keep it going."
                            : `Keep it up — come back tomorrow for day ${streak.currentStreak + 1}!`,
                        duration: 5000,
                      });
                    }
                  }, 1200);
                } catch {
                }
              }
            },
          },
        );
      }
    },
    [gameId, seconds, mistakes, hints, formattedTime, completeGame, profileId, game, queryClient, offlineMode, isDailyChallengeGame],
  );

  const handleNumberInput = useCallback(
    (num: string) => {
      if (selectedCell === null || isCompleted || isGameOver || isPaused) return;
      if (initialGrid[selectedCell] !== "0") return;

      // Snapshot before any modification so Undo can restore it
      pushHistoryRef.current();

      if (notesMode) {
        sounds.note();
        setNotes((prev) => {
          const cellNotes = new Set(prev[selectedCell] || []);
          cellNotes.has(num) ? cellNotes.delete(num) : cellNotes.add(num);
          return { ...prev, [selectedCell]: cellNotes };
        });
        return;
      }

      const solution = game?.puzzle?.solution;
      const newGrid = [...grid];
      newGrid[selectedCell] = num;
      setGrid(newGrid);
      setNotes((prev) => {
        const n = { ...prev };
        delete n[selectedCell!];
        return n;
      });

      if (solution && solution[selectedCell] !== num) {
        // Wrong answer — place it (highlighted red) and count mistake
        sounds.error();
        const newMistakes = mistakes + 1;
        setMistakes(newMistakes);
        setWrongCells((prev) => new Set([...prev, selectedCell]));
        if (newMistakes >= MAX_MISTAKES) {
          sounds.gameover();
          setIsGameOver(true);
          if (!offlineMode) customFetch(`/api/games/${gameId}/abandon`, { method: "POST" }).catch(() => {});
          toast.error("Game Over! 3 mistakes reached.", { duration: 5000 });
        } else {
          toast.error(`Wrong! ${MAX_MISTAKES - newMistakes} mistake${MAX_MISTAKES - newMistakes !== 1 ? "s" : ""} left.`, { duration: 1200 });
        }
      } else {
        // Correct — remove from wrong cells if it was wrong before
        sounds.place();
        setWrongCells((prev) => {
          const s = new Set(prev);
          s.delete(selectedCell);
          return s;
        });

        // ── Check for newly completed row / column / box ──────────────────
        // Only fire when the puzzle is not about to fully complete (that has its own animation)
        if (solution && newGrid.join("") !== solution) {
          const effectiveWrong = new Set(wrongCells);
          effectiveWrong.delete(selectedCell);

          const cellRow = Math.floor(selectedCell / gridSize);
          const cellCol = selectedCell % gridSize;

          const regionFull = (cells: number[]) =>
            cells.every(i => newGrid[i] !== "0" && !effectiveWrong.has(i));
          const wasEmpty = (cells: number[]) =>
            cells.some(i => grid[i] === "0");

          const rowCells = Array.from({ length: gridSize }, (_, c) => cellRow * gridSize + c);
          const colCells = Array.from({ length: gridSize }, (_, r) => r * gridSize + cellCol);
          const boxCells: number[] = [];
          if (boxRows > 0 && boxCols > 0) {
            const br = Math.floor(cellRow / boxRows) * boxRows;
            const bc = Math.floor(cellCol / boxCols) * boxCols;
            for (let r = br; r < br + boxRows; r++)
              for (let c = bc; c < bc + boxCols; c++)
                boxCells.push(r * gridSize + c);
          }

          const newFlash = new Set<number>();
          const labels: string[] = [];

          if (wasEmpty(rowCells) && regionFull(rowCells)) {
            rowCells.forEach(i => newFlash.add(i));
            labels.push("Row");
          }
          if (wasEmpty(colCells) && regionFull(colCells)) {
            colCells.forEach(i => newFlash.add(i));
            labels.push("Column");
          }
          if (boxCells.length > 0 && wasEmpty(boxCells) && regionFull(boxCells)) {
            boxCells.forEach(i => newFlash.add(i));
            labels.push("Box");
          }

          if (newFlash.size > 0) {
            setFlashCells(newFlash);
            toast.success(`✨ ${labels.join(" + ")} complete!`, { duration: 1400 });
            setTimeout(() => setFlashCells(new Set()), 1600);
          }
        }

        checkCompletion(newGrid, solution);
      }
    },
    [
      selectedCell,
      isCompleted,
      isGameOver,
      isPaused,
      initialGrid,
      notesMode,
      game,
      grid,
      mistakes,
      wrongCells,
      gridSize,
      boxRows,
      boxCols,
      checkCompletion,
      offlineMode,
    ],
  );

  const handleErase = useCallback(() => {
    if (
      selectedCell === null ||
      isCompleted ||
      isGameOver ||
      initialGrid[selectedCell] !== "0"
    )
      return;
    pushHistoryRef.current(); // snapshot before erase
    sounds.erase();
    const newGrid = [...grid];
    newGrid[selectedCell] = "0";
    setGrid(newGrid);
    setWrongCells((prev) => {
      const s = new Set(prev);
      s.delete(selectedCell);
      return s;
    });
  }, [selectedCell, isCompleted, isGameOver, initialGrid, grid, sounds]);

  const handleReset = useCallback(() => {
    setGrid([...initialGrid]);
    setNotes({});
    setMistakes(0);
    setHints(0);
    setWrongCells(new Set());
    setSelectedCell(null);
    setHighlightedNumber(null);
    setHistory([]); // clear undo history on full reset
    localStorage.removeItem(storageKeyGrid);
    localStorage.removeItem(storageKeyNotes);
    localStorage.removeItem(storageKeyElapsed);
    localStorage.removeItem(storageKeyHints);
  }, [initialGrid, storageKeyGrid, storageKeyNotes, storageKeyElapsed, storageKeyHints]);

  const handleHint = (earnedExtraTip = false) => {
    if (isCompleted || isGameOver || (!earnedExtraTip && hints >= MAX_HINTS)) return;
    const solution = game?.puzzle?.solution;
    if (!solution) return;

    const newHints = hints + 1;

    // Notes mode: auto-fill all possible pencil marks
    if (notesMode) {
      const autoNotes = computeAutoNotes(grid, initialGrid, gridSize, boxRows, boxCols);
      if (Object.keys(autoNotes).length === 0) {
        toast.error("There aren't any pencil marks to fill in.");
        return;
      }
      setHints(newHints);
      setNotes(prev => {
        const merged = { ...prev };
        for (const [k, v] of Object.entries(autoNotes)) merged[Number(k)] = v;
        return merged;
      });
      toast.success("📝 Notes auto-filled!", {
        description: "All possible values have been pencilled into empty cells.",
        duration: 3500,
      });
      if (newHints >= MAX_HINTS && !canShowRewardedTip) {
        setTimeout(() => toast.error("No more hints available!", { duration: 2000 }), 400);
      }
      return;
    }

    // Value mode: find the logically simplest deduction and explain it
    const displayVal = (n: number) =>
      mode === "alpha" ? String.fromCharCode(64 + n) : String(n);

    const hint = findLogicalHint(grid, initialGrid, solution, gridSize, boxRows, boxCols, displayVal);
    if (hint === null) return;

    setHints(newHints);
    const newGrid = [...grid];
    newGrid[hint.cell] = encodeForGrid(hint.value);
    setGrid(newGrid);
    setWrongCells(prev => { const s = new Set(prev); s.delete(hint.cell); return s; });
    setSelectedCell(hint.cell);

    toast.success(`💡 ${hint.techniqueLabel}`, {
      description: hint.reason,
      duration: 5000,
    });

    if (newHints >= MAX_HINTS && !canShowRewardedTip) {
      setTimeout(() => toast.error("No more hints available!", { duration: 2000 }), 400);
    }
    checkCompletion(newGrid, solution);
  };

  const handleRewardedHint = () => {
    if (hints < MAX_HINTS || isCompleted || isGameOver) return;
    if (notesMode) {
      if (Object.keys(computeAutoNotes(grid, initialGrid, gridSize, boxRows, boxCols)).length === 0) {
        toast.error("There aren't any pencil marks to fill in.");
        return;
      }
    } else {
      const solution = game?.puzzle?.solution;
      const displayVal = (n: number) =>
        mode === "alpha" ? String.fromCharCode(64 + n) : String(n);
      if (
        !solution ||
        findLogicalHint(grid, initialGrid, solution, gridSize, boxRows, boxCols, displayVal) === null
      ) {
        toast.error("There isn't another hint available for this puzzle.");
        return;
      }
    }
    void showAdForExtraTip(() => handleHint(true));
  };

  const handleShare = useCallback(async () => {
    const diff = game?.puzzle?.difficulty ?? "medium";
    const size = game?.puzzle?.gridSize ?? 9;
    const diffLabel = diff.charAt(0).toUpperCase() + diff.slice(1);
    const sizeLabel = `${size}×${size}`;
    const xpGain = ({ easy: 1, medium: 2, hard: 3, expert: 5 } as Record<string, number>)[diff] ?? 1;
    const rank = profile ? getLevelFromXp(profile.xp ?? 0).name : null;
    const appUrl = appShareUrlForPath(sudokuSetupPath(size, diff, mode));
    const lines = [
      `${completionMessage.emoji} Solved a ${sizeLabel} ${diffLabel} Sudoku in ${formattedTime}!`,
      `❌ ${mistakes} mistake${mistakes !== 1 ? "s" : ""} · 💡 ${hints} hint${hints !== 1 ? "s" : ""}`,
      pointsEarned !== null ? `+${pointsEarned.toLocaleString()} pts · +${xpGain} XP` : `+${xpGain} XP`,
      rank ? `🏅 ${rank} · Play Brain Games . Online` : "🧠 Play Brain Games . Online",
      `🔗 ${appUrl}`,
    ];
    const text = lines.join("\n");

    try {
      const result = await shareOrDownloadShareCard({
        title: `${sizeLabel} ${diffLabel} Sudoku`,
        lines,
        shareText: text,
        shareUrl: appUrl,
        accent: "#f3b63f",
        filename: "sudoku-result.png",
      });
      if (result === "downloaded") {
        toast.success("Result link copied — paste it into your message!", { duration: 3000 });
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        toast.success("Sharing didn't complete. Result text copied — paste it into your message.", { duration: 3500 });
      } catch {
        // user cancelled or clipboard blocked — silent
      }
    }
  }, [game, profile, completionMessage, formattedTime, mistakes, hints, pointsEarned, mode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (mode === "alpha") {
        const idx = e.key.toUpperCase().charCodeAt(0) - 64;
        if (idx >= 1 && idx <= Math.min(gridSize, 9)) {
          handleNumberInput(encodeForGrid(idx));
          return;
        }
      } else {
        // For 16×16 only support keyboard 1-9; use on-screen pad for 10-16
        const maxKey = Math.min(gridSize, 9);
        const validKeys = Array.from({ length: maxKey }, (_, i) => (i + 1).toString());
        if (validKeys.includes(e.key)) {
          handleNumberInput(encodeForGrid(parseInt(e.key)));
          return;
        }
      }
      if (e.key === "Backspace" || e.key === "Delete") handleErase();
      else if (e.key === "ArrowUp" && selectedCell !== null)
        setSelectedCell(
          selectedCell >= gridSize ? selectedCell - gridSize : selectedCell,
        );
      else if (e.key === "ArrowDown" && selectedCell !== null)
        setSelectedCell(
          selectedCell < totalCells - gridSize
            ? selectedCell + gridSize
            : selectedCell,
        );
      else if (e.key === "ArrowLeft" && selectedCell !== null)
        setSelectedCell(
          selectedCell % gridSize !== 0 ? selectedCell - 1 : selectedCell,
        );
      else if (e.key === "ArrowRight" && selectedCell !== null)
        setSelectedCell(
          selectedCell % gridSize !== gridSize - 1
            ? selectedCell + 1
            : selectedCell,
        );
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    selectedCell,
    handleNumberInput,
    handleErase,
    gridSize,
    totalCells,
    mode,
  ]);

  const selectedValue =
    selectedCell !== null && grid[selectedCell] !== "0"
      ? grid[selectedCell]
      : null;

  if (isLoading)
    return (
      <div className="p-8 text-center text-muted-foreground">Loading game…</div>
    );
  if (error || !game)
    return (
      <div className="min-h-[50vh] flex items-center justify-center px-4">
        <div className="bg-card border border-border rounded-2xl p-8 max-w-sm w-full text-center space-y-4 shadow-md">
          <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
            <span className="text-2xl">⚠️</span>
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold">Game not found</h2>
            <p className="text-sm text-muted-foreground">
              This game couldn't be loaded. It may have expired or the connection dropped.
            </p>
          </div>
          <div className="flex gap-2 justify-center">
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted hover:bg-muted/80 text-sm font-medium transition-colors"
            >
              🔄 Retry
            </button>
            <button
              onClick={() => setLocation("/")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium transition-colors"
            >
              🏠 Go Home
            </button>
          </div>
        </div>
      </div>
    );

  const MODE_LABELS: Record<GameMode, string> = {
    number: "",
    image: "🖼 Image",
    alpha: "🔤 Letters",
  };
  const activeTheme = IMAGE_THEMES.find((t) => t.id === themeId) ?? IMAGE_THEMES[0];
  const newGameModes: GameMode[] = (["number", "alpha", "image"] as GameMode[]).filter((m) =>
    modeAllowedForSize(m, newSize),
  );
  const SUDOKU_DIFFICULTIES: { id: "easy" | "medium" | "hard" | "expert"; label: string; color: string }[] = [
    { id: "easy", label: "Easy", color: "text-green-600" },
    { id: "medium", label: "Medium", color: "text-amber-600" },
    { id: "hard", label: "Hard", color: "text-orange-600" },
    { id: "expert", label: "Expert", color: "text-red-600" },
  ];
  const GRID_LABELS: Record<number, string> = {
    3: "3×3 Child",
    4: "4×4 Mini",
    6: "6×6 Dual",
    9: "9×9 Classic",
    16: "16×16 Pro",
  };

  // ─── Board touch handlers (pinch-zoom + pan + double-tap reset) ────────────
  // Plain functions (not useCallback) so they can live after the early-return guards
  // without violating the Rules of Hooks. All values are read from stable refs.
  const handleBoardTouchStart = (e: React.TouchEvent) => {
    const g = boardGesture.current;
    if (e.touches.length === 2) {
      const [t1, t2] = [e.touches[0], e.touches[1]];
      g.isPinching = true;
      g.isPanning  = false;
      g.startDist  = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      g.startScale = scaleRef.current;
    } else if (e.touches.length === 1) {
      const now = Date.now();
      const t   = e.touches[0];
      // Double-tap → reset zoom & pan, suppress the ensuing click
      if (now - g.lastTap < 300 && scaleRef.current > 1) {
        setBoardScale(1);
        setBoardOffset({ x: 0, y: 0 });
        g.lastTap = 0;
        g.suppressNextClick = true;
        return;
      }
      g.lastTap           = now;
      g.totalMovement     = 0;
      g.suppressNextClick = false;
      if (scaleRef.current > 1) {
        g.isPanning    = true;
        g.panStartX    = t.clientX;
        g.panStartY    = t.clientY;
        g.offsetStartX = offsetRef.current.x;
        g.offsetStartY = offsetRef.current.y;
      }
    }
  };

  const handleBoardTouchMove = (e: React.TouchEvent) => {
    const g = boardGesture.current;
    if (e.touches.length === 2 && g.isPinching) {
      const [t1, t2] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const next = Math.min(3, Math.max(1, g.startScale * (dist / g.startDist)));
      setBoardScale(next);
      if (next <= 1) setBoardOffset({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && g.isPanning) {
      const t  = e.touches[0];
      const dx = t.clientX - g.panStartX;
      const dy = t.clientY - g.panStartY;
      g.totalMovement = Math.max(g.totalMovement, Math.abs(dx) + Math.abs(dy));
      if (g.totalMovement > 8) {
        g.suppressNextClick = true;
        setBoardOffset({ x: g.offsetStartX + dx, y: g.offsetStartY + dy });
      }
    }
  };

  const handleBoardTouchEnd = (e: React.TouchEvent) => {
    const g = boardGesture.current;
    if (e.touches.length < 2) g.isPinching = false;
    if (e.touches.length === 0) g.isPanning  = false;
  };

  const handleBoardTouchCancel = () => {
    const g = boardGesture.current;
    g.isPinching = false;
    g.isPanning  = false;
  };

  // Capture-phase click guard — fires before any cell onClick after a pan/double-tap
  const handleBoardClickCapture = (e: React.MouseEvent) => {
    if (boardGesture.current.suppressNextClick) {
      boardGesture.current.suppressNextClick = false;
      e.stopPropagation();
    }
  };

  // Keep pushHistoryRef current every render — reads live state so snapshots are always fresh
  pushHistoryRef.current = () => {
    setHistory(prev => [...prev.slice(-29), {
      grid: [...grid],
      notes: Object.fromEntries(
        Object.entries(notes).map(([k, v]) => [k, new Set(v as Set<string>)])
      ) as Record<number, Set<string>>,
      wrongCells: new Set(wrongCells),
    }]);
  };

  const handleUndo = () => {
    if (history.length === 0 || isCompleted || isGameOver) return;
    const prev = history[history.length - 1];
    setHistory(h => h.slice(0, -1));
    setGrid(prev.grid);
    setNotes(prev.notes);
    setWrongCells(prev.wrongCells);
    setSelectedCell(null);
  };

  // Cell sizing — width is driven by the 1fr grid, height matches via aspect-square
  const cellText =
    mode === "number"
      ? gridSize === 3 ? "text-5xl sm:text-7xl"
        : gridSize === 4 ? "text-4xl sm:text-5xl"
        : gridSize === 6 ? "text-3xl sm:text-4xl"
        : gridSize === 16 ? "text-[11px] sm:text-[13px] font-bold"
        : "text-2xl sm:text-3xl"
      : "";

  const diff = game?.puzzle?.difficulty ?? "";
  const diffLabel = diff.charAt(0).toUpperCase() + diff.slice(1);
  const sizeLabel = `${gridSize}×${gridSize}`;
  const newDiffLabel = newDiff.charAt(0).toUpperCase() + newDiff.slice(1);
  const useThreeRowKeypad =
    gridSize === 9 && (fontSizeId === "large" || fontSizeId === "extra-large");
  const gemsEarned = pointsEarned !== null
    ? (({ easy: 1, medium: 2, hard: 3, expert: 3 } as Record<string, number>)[diff] ?? 1)
    : null;

  // ── Full-page Game Over result screen ────────────────────────────────────────
  if (isGameOver) {
    return (
      <div className="max-w-lg mx-auto w-full space-y-4 animate-in fade-in duration-500 pt-2">
        <div className="flex justify-end"><FavoriteButton gameId={"sudoku"} /></div>
        <div className="rounded-2xl bg-destructive text-destructive-foreground p-6 text-center space-y-3 shadow-lg">
          <div className="text-5xl mb-1">💀</div>
          <h1 className="text-3xl font-serif font-bold">Game Over</h1>
          <p className="opacity-80 text-sm">
            {MAX_MISTAKES} mistakes made — better luck next time!
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            { icon: Clock, label: "Time", value: formattedTime },
            { icon: AlertTriangle, label: "Mistakes", value: `${mistakes} / ${MAX_MISTAKES}` },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl border bg-card p-4 text-center space-y-1">
              <Icon className="w-4 h-4 text-primary mx-auto" />
              <p className="text-xl font-black tabular-nums">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 space-y-3">
          <Button
            className="w-full gap-2"
            onClick={() => handleNewGame(newSize, newDiff, newMode)}
            disabled={newGameLoading}
          >
            {newGameLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
            Try again ({newSize}×{newSize} {newDiffLabel})
          </Button>

          <div className="space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground text-center">Or start a new game</p>
            <div className="grid grid-cols-2 gap-2">
              {visibleSizes.map((s) => (
                <button
                  key={s}
                  onClick={() => handleNewGame(s, newDiff, newMode)}
                  disabled={newGameLoading}
                  className={[
                    "flex flex-col items-center gap-1 rounded-xl border-2 py-3 px-2 text-center transition-all",
                    s === gridSize
                      ? "border-primary bg-primary/10 shadow-sm"
                      : "border-border bg-background hover:border-primary/40 hover:bg-muted/50",
                  ].join(" ")}
                >
                  <span className="font-black text-base text-primary">{s}×{s}</span>
                  <span className="text-[10px] text-muted-foreground leading-tight">
                    {s === 3 ? "Child" : s === 4 ? "Mini" : s === 6 ? "Dual" : s === 9 ? "Classic" : "Pro"}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground text-center">Difficulty</p>
              <div className="grid grid-cols-4 gap-1.5">
                {SUDOKU_DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    disabled={newGameLoading}
                    onClick={() => {
                      if (d.id === newDiff) return;
                      setNewDiff(d.id);
                      void handleNewGame(newSize, d.id, newMode);
                    }}
                    className={[
                      "rounded-lg border-2 py-1.5 text-[11px] font-bold transition-all",
                      newDiff === d.id
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border bg-background hover:border-primary/40 hover:bg-muted/50",
                    ].join(" ")}
                  >
                    <span className={newDiff === d.id ? "" : d.color}>{d.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {newGameModes.length > 1 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground text-center">Play style</p>
                <div className="flex gap-2 flex-wrap justify-center">
                  {newGameModes.map((m) => (
                    <button
                      key={m}
                      disabled={newGameLoading}
                      onClick={() => {
                        if (m === newMode) return;
                        setNewMode(m);
                        void handleNewGame(newSize, newDiff, m);
                      }}
                      className={[
                        "flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-semibold transition-all",
                        newMode === m
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background hover:border-primary/40 hover:bg-muted/50",
                      ].join(" ")}
                    >
                      {m === "number" ? (
                        <><Hash className="w-3 h-3" /> Numbers</>
                      ) : m === "alpha" ? (
                        <><Type className="w-3 h-3" /> Letters</>
                      ) : (
                        <><ThemeIcon themeId={themeId} value={1} size={12} /> {activeTheme.name}</>
                      )}
                    </button>
                  ))}
                  {newMode === "image" && imageThemes.length > 1 && <select aria-label="Sudoku icon set" value={availableThemeId} onChange={(event) => setThemeId(event.target.value)} className="h-9 max-w-full rounded-lg border border-sky-200 bg-background px-2 text-xs font-semibold text-foreground dark:border-sky-800">{imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}</select>}
                </div>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/sudoku")}><LayoutGrid className="h-4 w-4" /> Game home</Button>
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/sudoku")}><Trophy className="h-4 w-4" /> Leaderboard</Button>
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=sudoku")}><BarChart3 className="h-4 w-4" /> My stats</Button>
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4" /> Home</Button>
          </div>
        </div>

      </div>
    );
  }

  // ── Full-page Completion result screen ───────────────────────────────────────
  if (isCompleted) {
    return (
      <div className="max-w-lg mx-auto w-full space-y-4 animate-in fade-in duration-500 pt-2 sm:pt-3">
        <Confetti />
        <div className="flex justify-end"><FavoriteButton gameId={"sudoku"} /></div>

        <div className="rounded-2xl bg-primary text-primary-foreground p-3.5 sm:p-4 text-center space-y-1.5 sm:space-y-2 shadow-lg">
          <div className="text-3xl sm:text-4xl">{completionMessage.emoji}</div>
          <h1 className="text-xl sm:text-2xl leading-tight font-serif font-bold">{completionMessage.headline}</h1>
          <button
            onClick={handleShare}
            className="inline-flex min-h-10 items-center gap-2 mt-1 rounded-lg bg-white/20 px-4 py-2 text-sm font-semibold hover:bg-white/30 transition-colors"
          >
            <Share2 className="w-4 h-4" />
            Share your result
          </button>
          <p className="opacity-80 text-xs sm:text-sm">
            {sizeLabel} {diffLabel} · {formattedTime} · {mistakes} mistake{mistakes !== 1 ? "s" : ""}
          </p>
          {pointsEarned !== null && (
            <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm sm:text-base font-black text-primary-foreground">
              <span>+{pointsEarned.toLocaleString()} pts</span>
              <span>+{gemsEarned} 💎</span>
              {xpEarned !== null && <span>+{xpEarned} XP</span>}
            </p>
          )}
        </div>

        {isPersonalBest && (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-yellow-300/60 bg-card px-4 py-2.5">
            <span className="text-lg">🏆</span>
            <span className="font-bold text-yellow-700 dark:text-yellow-400 text-sm">New Personal Best!</span>
          </div>
        )}

        <div className="bg-card border border-border rounded-2xl p-3 sm:p-4 space-y-2 sm:space-y-3">
          <Button
            variant="outline"
            className="w-full gap-2"
            onClick={() => handleNewGame(newSize, newDiff, newMode)}
            disabled={newGameLoading}
          >
            {newGameLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
            Play again ({newSize}×{newSize} {newDiffLabel})
          </Button>

          <div className="space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground text-center">Or start a new game</p>
            <div className="grid grid-cols-2 gap-2">
              {visibleSizes.map((s) => (
                <button
                  key={s}
                  onClick={() => handleNewGame(s, newDiff, newMode)}
                  disabled={newGameLoading}
                  className={[
                    "flex flex-col items-center gap-1 rounded-xl border-2 py-2.5 sm:py-3 px-2 text-center transition-all",
                    s === gridSize
                      ? "border-primary bg-primary/10 shadow-sm"
                      : "border-border bg-background hover:border-primary/40 hover:bg-muted/50",
                  ].join(" ")}
                >
                  <span className="font-black text-base text-primary">{s}×{s}</span>
                  <span className="text-[10px] text-muted-foreground leading-tight">
                    {s === 3 ? "Child" : s === 4 ? "Mini" : s === 6 ? "Dual" : s === 9 ? "Classic" : "Pro"}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground text-center">Difficulty</p>
              <div className="grid grid-cols-4 gap-1.5">
                {SUDOKU_DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    disabled={newGameLoading}
                    onClick={() => {
                      if (d.id === newDiff) return;
                      setNewDiff(d.id);
                      void handleNewGame(newSize, d.id, newMode);
                    }}
                    className={[
                      "rounded-lg border-2 py-1.5 text-[11px] font-bold transition-all",
                      newDiff === d.id
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border bg-background hover:border-primary/40 hover:bg-muted/50",
                    ].join(" ")}
                  >
                    <span className={newDiff === d.id ? "" : d.color}>{d.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {newGameModes.length > 1 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground text-center">Play style</p>
                <div className="flex gap-2 flex-wrap justify-center">
                  {newGameModes.map((m) => (
                    <button
                      key={m}
                      disabled={newGameLoading}
                      onClick={() => {
                        if (m === newMode) return;
                        setNewMode(m);
                        void handleNewGame(newSize, newDiff, m);
                      }}
                      className={[
                        "flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-xs font-semibold transition-all",
                        newMode === m
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background hover:border-primary/40 hover:bg-muted/50",
                      ].join(" ")}
                    >
                      {m === "number" ? (
                        <><Hash className="w-3 h-3" /> Numbers</>
                      ) : m === "alpha" ? (
                        <><Type className="w-3 h-3" /> Letters</>
                      ) : (
                        <><ThemeIcon themeId={themeId} value={1} size={12} /> {activeTheme.name}</>
                      )}
                    </button>
                  ))}
                  {newMode === "image" && imageThemes.length > 1 && <select aria-label="Sudoku icon set" value={availableThemeId} onChange={(event) => setThemeId(event.target.value)} className="h-9 max-w-full rounded-lg border border-sky-200 bg-background px-2 text-xs font-semibold text-foreground dark:border-sky-800">{imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}</select>}
                </div>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/sudoku")}><LayoutGrid className="h-4 w-4" /> Game home</Button>
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/leaderboard/sudoku")}><Trophy className="h-4 w-4" /> Leaderboard</Button>
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/profile?tab=sudoku")}><BarChart3 className="h-4 w-4" /> My stats</Button>
            <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setLocation("/")}><Home className="h-4 w-4" /> Home</Button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: Clock, label: "Time", value: formattedTime },
            { icon: AlertTriangle, label: "Mistakes", value: `${mistakes} / ${MAX_MISTAKES}` },
            { icon: Trophy, label: "Points", value: pointsEarned !== null ? pointsEarned.toLocaleString() : "—" },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl border bg-card p-3 sm:p-4 text-center space-y-1">
              <Icon className="w-4 h-4 text-primary mx-auto" />
              <p className="text-lg sm:text-xl font-black tabular-nums">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>

        {pointsEarned !== null && (
          <div className="rounded-xl border-2 border-primary/20 bg-card p-4 flex items-center justify-center gap-6">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-500" />
              <span className="font-black text-lg">+{pointsEarned.toLocaleString()} pts</span>
            </div>
            <div className="flex items-center gap-2">
              <Gem className="w-5 h-5 text-cyan-500" />
              <span className="font-black text-lg">+{gemsEarned} 💎</span>
            </div>
          </div>
        )}

        {/* Challenge result card */}
        {challengeResult && (() => {
          const isChallenger = challengeResult.challengerId === profileId;
          const opponentName = isChallenger ? challengeResult.challengedUsername : challengeResult.challengerUsername;
          const myPoints = isChallenger ? challengeResult.challengerPoints : challengeResult.challengedPoints;
          const opponentPoints = isChallenger ? challengeResult.challengedPoints : challengeResult.challengerPoints;
          const isWinner = challengeResult.winnerId === profileId;
          const isTie = challengeResult.status === "completed" && challengeResult.winnerId === null;
          const isPending = challengeResult.status !== "completed";

          return (
            <div className={[
              "rounded-2xl border-2 p-4 space-y-3",
              isWinner ? "border-yellow-400 bg-yellow-50 dark:bg-yellow-950/30" :
              isTie ? "border-blue-400 bg-blue-50 dark:bg-blue-950/30" :
              isPending ? "border-slate-300 bg-slate-50 dark:bg-slate-900/60 dark:border-slate-600" :
              "border-red-300 bg-red-50 dark:bg-red-950/30",
            ].join(" ")}>
              <div className="flex items-center gap-2">
                <span className="text-xl">
                  {isPending ? "⏳" : isWinner ? "🏆" : isTie ? "🤝" : "😔"}
                </span>
                <div>
                  <p className="font-bold text-sm">
                    {isPending
                      ? `Challenge vs ${opponentName}`
                      : isWinner ? "You won the challenge!"
                      : isTie ? "It's a tie!"
                      : "You lost the challenge"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {isPending
                      ? `Waiting for ${opponentName} to finish…`
                      : `vs ${opponentName}`}
                  </p>
                </div>
              </div>
              {!isPending && (
                <div className="grid grid-cols-2 gap-2 text-center text-sm">
                  <div className="rounded-xl bg-background/60 p-2">
                    <p className="font-black text-base">{myPoints?.toLocaleString() ?? "—"}</p>
                    <p className="text-xs text-muted-foreground">Your points</p>
                  </div>
                  <div className="rounded-xl bg-background/60 p-2">
                    <p className="font-black text-base">{opponentPoints?.toLocaleString() ?? "—"}</p>
                    <p className="text-xs text-muted-foreground">{opponentName}'s points</p>
                  </div>
                </div>
              )}
              {isWinner && (
                <p className="text-xs text-yellow-700 dark:text-yellow-400 font-semibold text-center">+10 💎 bonus awarded!</p>
              )}
              {!isPending && (
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => setLocation(`/challenges?rematchChallengeId=${challengeResult.id}`)}
                >
                  <RotateCcw className="w-4 h-4" /> Rematch
                </Button>
              )}
            </div>
          );
        })()}

        {isDailyChallengeGame ? (
          <div className="rounded-2xl border-2 border-orange-200/70 bg-gradient-to-r from-orange-50 to-amber-50 p-4 space-y-3 dark:border-orange-800/50 dark:from-orange-950/35 dark:to-amber-950/25">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-orange-100 p-2 text-orange-600 dark:bg-orange-900/50 dark:text-orange-300">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-orange-800 dark:text-orange-200">Daily Challenge Complete! 🎊</p>
                <p className="text-sm text-orange-700/80 dark:text-orange-300/80">
                  Come back tomorrow for a new puzzle and keep your streak going.
                </p>
              </div>
            </div>
            {dailyChallengeDate && (
              <DailyChallengePlayNav
                dailyDate={dailyChallengeDate}
                endpoint="/api/daily-challenge"
                hrefFor={(c, d) => `/daily-challenge?date=${d}`}
              />
            )}
            <Button
              variant="outline"
              className="w-full gap-2 border-orange-300/70 bg-background/70 hover:bg-orange-100/70 dark:border-orange-700/60 dark:hover:bg-orange-900/40"
              onClick={() => setLocation(dailyChallengeDate ? `/daily-challenge?date=${dailyChallengeDate}` : "/daily-challenge")}
            >
              View Daily Challenge
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-orange-200/70 bg-gradient-to-r from-orange-50 to-amber-50 p-4 space-y-3 dark:border-orange-800/50 dark:from-orange-950/35 dark:to-amber-950/25">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-orange-100 p-2 text-orange-600 dark:bg-orange-900/50 dark:text-orange-300">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-orange-800 dark:text-orange-200">Try Today's Daily Challenge</p>
                <p className="text-sm text-orange-700/80 dark:text-orange-300/80">
                  Solve the shared Sudoku puzzle and build your daily streak.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              className="w-full gap-2 border-orange-300/70 bg-background/70 hover:bg-orange-100/70 dark:border-orange-700/60 dark:hover:bg-orange-900/40"
              onClick={() => setLocation("/daily-challenge")}
            >
              Play Daily Challenge
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}

      </div>
    );
  }

  // Play-style switcher (Numbers / Letters / Images) lives in the bottom stats
  // bar to keep the top control row from overflowing on narrow screens.
  const modeSwitcher = availableModes.length > 1 ? (
    <div className="flex items-center gap-0.5 rounded-lg border border-border bg-muted/40 p-0.5 shrink-0">
      {availableModes.map((m) => (
        <button
          key={m}
          onClick={() => switchMode(m)}
          className={[
            "flex items-center justify-center w-7 h-7 rounded text-[10px] font-bold transition-all",
            mode === m
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          ].join(" ")}
          title={m === "number" ? "Numbers" : m === "alpha" ? "Letters" : "Images"}
        >
          {m === "number" ? "123" : m === "alpha" ? "ABC" : "\u{1F5BC}"}
        </button>
      ))}
    </div>
  ) : null;

  return (
    <div ref={gameViewRef} className="flex flex-col w-full gap-1.5 md:gap-3 animate-in fade-in duration-300 pb-16 sm:pb-20 md:pb-4 scroll-mt-2">
      <GamePageHeader
        title="Sudoku"
        subtitle={profile?.username ? `Welcome back, ${profile.username}` : "Fill the grid using logic"}
        backLabel="Back"
        onBack={() => setShowLeaveDialog(true)}
        gameId="sudoku"
        onHelp={() => setShowHelpDialog(true)}
        className="border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-indigo-100 shadow-sky-500/10 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-indigo-950/60"
      />
      {/* Top controls — single line */}
      <GameActionBar placement="primary" className="border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-indigo-100 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-indigo-950/60 text-xs">
        {mode === "image" && <select aria-label="Sudoku icon set" value={availableThemeId} onChange={(event) => setThemeId(event.target.value)} className="h-8 max-w-32 shrink-0 rounded-lg border border-sky-200 bg-background px-2 text-[11px] font-semibold text-foreground">{imageThemes.map((theme) => <option key={theme.id} value={theme.id}>{theme.name}</option>)}</select>}

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={() => setIsPaused((p) => !p)}
          aria-label={isPaused ? "Resume" : "Pause"}
          title={isPaused ? "Resume" : "Pause"}
        >
          {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </Button>
      </GameActionBar>

      {/* Leave-game confirmation dialog */}
      <Dialog open={showLeaveDialog} onOpenChange={setShowLeaveDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Leave this game?</DialogTitle>
            <DialogDescription>
               Leaving abandons this game. You won’t be able to resume it from the game screen.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" className="flex-1" onClick={() => setShowLeaveDialog(false)}>
              Keep Playing
            </Button>
            <Button className="flex-1" onClick={() => {
              // Mark locally as abandoned so the home screen suppresses
              // the resume banner even if the API call hasn't landed yet.
              try { sessionStorage.setItem('sudoku-abandoned-game-id', String(gameId)); } catch {}
              // Fire abandon in the background — don't await so navigation
              // is instant on mobile. Home screen will retry if it fails.
              if (!offlineMode) customFetch(`/api/games/${gameId}/abandon`, { method: "POST" }).catch(() => {});
              setLocation("/sudoku");
            }}>
              Leave Game
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset confirmation dialog */}
      <AlertDialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <AlertDialogContent className="max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Reset this puzzle?</AlertDialogTitle>
            <AlertDialogDescription>
               Your filled numbers and notes will be cleared, and this same puzzle will start over.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Playing</AlertDialogCancel>
            <AlertDialogAction onClick={handleReset}>Reset</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Two-column layout: board left, controls right on desktop ── */}
      <div className="flex flex-col md:flex-row md:items-start gap-3 w-full">

        {/* LEFT — Board (fills remaining width on desktop) */}
        <div className="w-full md:flex-1 min-w-0">
          <Card
            className="w-full shadow-lg border-2 border-foreground/15 overflow-hidden relative lg:max-w-[min(700px,calc(100dvh_-_15rem))] lg:mx-auto"
            style={{ touchAction: 'none' }}
            onTouchStart={handleBoardTouchStart}
            onTouchMove={handleBoardTouchMove}
            onTouchEnd={handleBoardTouchEnd}
            onClickCapture={handleBoardClickCapture}
          >
            {/* Pause overlay */}
            {isPaused && (
              <div
                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/80 backdrop-blur-md cursor-pointer"
                onClick={() => setIsPaused(false)}
              >
                <div className="rounded-full bg-primary/10 p-5">
                  <Play className="h-10 w-10 text-primary" />
                </div>
                <p className="text-sm font-semibold text-muted-foreground uppercase tracking-widest">
                  Paused — tap to resume
                </p>
              </div>
            )}
            {/* Zoom-level badge — visible only when zoomed in */}
            {boardScale > 1.05 && (
              <div className="absolute top-2 right-2 z-20 bg-black/55 text-white text-[10px] px-2 py-0.5 rounded-full pointer-events-none select-none">
                {boardScale.toFixed(1)}× · double-tap to reset
              </div>
            )}
            {/* Transform wrapper — scales & pans the grid */}
            <div
              style={{
                transform: `translate(${boardOffset.x}px, ${boardOffset.y}px) scale(${boardScale})`,
                transformOrigin: 'center center',
                willChange: boardScale !== 1 ? 'transform' : 'auto',
              }}
            >
            <div
              className="grid w-full p-0"
              style={{
                gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
                gap: "1px",
                background: "hsl(var(--foreground) / 0.12)",
              }}
            >
              {grid.map((val, index) => {
                const row = Math.floor(index / gridSize);
                const col = index % gridSize;
                const isSelected = selectedCell === index;
                const isRelated =
                  selectedCell !== null &&
                  !isSelected &&
                  (Math.floor(selectedCell / gridSize) === row ||
                    selectedCell % gridSize === col ||
                    (boxRows > 0 && boxCols > 0 &&
                      Math.floor(Math.floor(selectedCell / gridSize) / boxRows) ===
                        Math.floor(row / boxRows) &&
                      Math.floor((selectedCell % gridSize) / boxCols) ===
                        Math.floor(col / boxCols)));
                const activeHighlight = selectedValue ?? highlightedNumber;
                const isSameValue =
                  activeHighlight && val === activeHighlight && !isSelected;
                const isInitial = initialGrid[index] !== "0";
                const isWrong = wrongCells.has(index);
                const isFlashing = flashCells.has(index) && !isWrong && !isSelected;
                const rightBorder =
                  boxCols > 0 && (col + 1) % boxCols === 0 && col !== gridSize - 1;
                const bottomBorder =
                  boxRows > 0 && (row + 1) % boxRows === 0 && row !== gridSize - 1;

                return (
                  <div
                    key={index}
                    onClick={() => { if (!isCompleted && !isGameOver) { sounds.click(); setSelectedCell(index); setHighlightedNumber(null); } }}
                    className={[
                      "flex items-center justify-center cursor-pointer select-none transition-colors aspect-square min-w-0 min-h-0",
                      cellText,
                      rightBorder ? "border-r-2 border-r-foreground/40" : "",
                      bottomBorder ? "border-b-2 border-b-foreground/40" : "",
                      isWrong && isSelected
                        ? "bg-red-200 ring-2 ring-inset ring-red-500"
                        : "",
                      isWrong && !isSelected
                        ? "bg-red-100"
                        : "",
                      !isWrong && isSelected
                        ? "bg-primary/20 ring-2 ring-inset ring-primary"
                        : "",
                      !isWrong && !isSelected && isFlashing ? "bg-emerald-100 dark:bg-emerald-900/40" : "",
                      !isWrong && !isSelected && !isFlashing && isSameValue ? "bg-primary/15" : "",
                      !isWrong && !isSelected && !isFlashing && !isSameValue && isRelated
                        ? "bg-primary/5"
                        : "",
                      !isWrong && !isSelected && !isFlashing && !isRelated && !isSameValue
                        ? "bg-background"
                        : "",
                      isInitial && !isSelected ? "font-bold text-foreground" : "",
                      isWrong && !isSelected
                        ? "font-medium text-red-600"
                        : !isInitial && val !== "0" && !isSelected && mode === "number"
                        ? "font-medium text-primary"
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <CellContent
                      val={val}
                      mode={mode}
                      themeId={themeId}
                      gridSize={gridSize}
                      cellNotes={notes[index]}
                    />
                  </div>
                );
              })}
            </div>
            </div>{/* end transform wrapper */}
          </Card>
          {offlineMode && (
            <div className="hidden md:block mt-2 w-full rounded-lg border border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/30 px-3 py-2 text-center">
              <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                Connection unavailable — this local puzzle is still playable.
              </p>
            </div>
          )}
          <GameStatsBar
            accent="sky"
            className="mt-2 hidden md:flex"
            leading={modeSwitcher}
            progress={fillProgress}
            progressLabel="Cells filled"
            stats={[
              ...(profile?.showTimer !== false ? [{ key: "time", icon: Clock, value: formattedTime, title: "Elapsed time" }] : []),
              ...(isDailyChallengeGame ? [{ key: "puzzle", icon: Hash, value: `${sizeLabel} ${diffLabel}`, title: "Daily puzzle" }] : []),
            ]}
          >
            <GameSoundToggle sounds={sounds} />
            {!isDailyChallengeGame && (
          <>
            <Select
              value={game.puzzle?.difficulty ?? "easy"}
              onValueChange={(v) => handleQuickDifficultyChange(v as "easy" | "medium" | "hard" | "expert")}
              disabled={quickDifficultyLoading}
            >
              <SelectTrigger className="h-8 w-[4.5rem] shrink-0 px-1.5 text-[11px] font-semibold sm:w-auto sm:px-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {visibleDiffs.map((d) => (
                  <SelectItem key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={String(gridSize)}
              onValueChange={(v) => {
                const s = Number(v) as 3 | 4 | 6 | 9 | 16;
                setNewSize(s);
                void handleNewGame(s, newDiff);
              }}
              disabled={newGameLoading}
            >
              <SelectTrigger className="h-8 w-[6.25rem] shrink-0 px-1.5 text-[11px] font-semibold sm:w-auto sm:px-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {visibleSizes.map((s) => (
                  <SelectItem key={s} value={String(s)}>{GRID_LABELS[s] ?? `${s}×${s}`}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        )}

            <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={() => setShowResetDialog(true)}
          aria-label="Reset puzzle"
          title="Reset puzzle"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
          </GameStatsBar>
        </div>

        {/* RIGHT — Controls sidebar (full width on mobile, fixed 260px on desktop) */}
        <div className="flex flex-col gap-3 w-full md:w-[260px] shrink-0">

          {/* Controls + numpad card */}
          {!isCompleted && (
          <div className="bg-card border border-border rounded-2xl p-2 flex flex-col gap-2">
            <div className="order-2 md:order-1 grid grid-cols-5 gap-1.5 w-full">
              <Button
                variant={notesMode ? "default" : "secondary"}
                className="flex-col h-12 gap-0.5"
                onClick={() => setNotesMode(!notesMode)}
              >
                <PenLine className="h-4 w-4" />
                <span className="text-[11px]">Notes</span>
              </Button>

              <Button
                variant="secondary"
                className="flex-col h-12 gap-0.5"
                onClick={handleErase}
                disabled={isGameOver || selectedCell === null || initialGrid[selectedCell] !== "0"}
              >
                <Eraser className="h-4 w-4" />
                <span className="text-[11px]">Erase</span>
              </Button>

              <Button
                variant="secondary"
                className="flex-col h-12 gap-0.5"
                onClick={handleUndo}
                disabled={isGameOver || history.length === 0}
              >
                <Undo2 className="h-4 w-4" />
                <span className="text-[11px]">Undo</span>
              </Button>

              <Button
                variant="secondary"
                className="flex-col h-12 gap-0.5 relative"
                onClick={hints < MAX_HINTS ? () => handleHint() : handleRewardedHint}
                disabled={
                  isGameOver ||
                  isShowingRewardedTip ||
                  (hints >= MAX_HINTS && !canShowRewardedTip)
                }
                title={
                  hints < MAX_HINTS
                    ? notesMode
                      ? "Auto-fill pencil marks (uses 1 hint)"
                      : "Reveal a recommended empty cell (uses 1 hint)"
                    : canShowRewardedTip
                      ? "Watch an ad to earn one extra hint"
                      : "No hints left"
                }
              >
                <Lightbulb className={`h-4 w-4 ${hints >= MAX_HINTS && !canShowRewardedTip ? "opacity-40" : ""}`} />
                <span className="text-[11px]">
                  {hints < MAX_HINTS
                    ? notesMode ? "Auto✏️" : "Hint"
                    : !canShowRewardedTip ? "0 left" : isShowingRewardedTip ? "Ad..." : "Ad +1"}
                </span>
                <span className={`text-[9px] font-bold leading-none ${hints >= MAX_HINTS && !canShowRewardedTip ? "text-red-400" : "text-primary"}`}>
                  {Math.max(0, MAX_HINTS - hints)} left
                </span>
              </Button>

              <div className={[
                "flex flex-col items-center justify-center h-12 rounded-md border gap-0.5 select-none",
                mistakes === 0
                  ? "bg-muted/50 border-border text-muted-foreground"
                  : mistakes === 1
                  ? "bg-orange-50 border-orange-200 text-orange-600"
                  : "bg-red-50 border-red-200 text-red-600",
              ].join(" ")}>
                <AlertTriangle className="h-4 w-4" />
                <span className="text-[10px] font-semibold leading-none">{MAX_MISTAKES - mistakes} left</span>
              </div>
            </div>

            {/* Input pad */}
            <div
              className={`order-1 md:order-2 grid w-full ${
                gridSize === 16
                  ? "gap-1 grid-cols-8 md:grid-cols-8"
                  : gridSize === 6
                  ? "gap-1.5 grid-cols-6"
                  : gridSize === 4
                  ? "gap-1.5 grid-cols-4"
                  : gridSize === 3
                  ? "gap-1.5 grid-cols-3"
                  : useThreeRowKeypad
                  ? "gap-1.5 grid-cols-9 md:grid-cols-3"
                  : "gap-1 grid-cols-9 md:gap-1.5 md:grid-cols-5"
              }`}
            >
              {Array.from({ length: gridSize }, (_, i) => i + 1).map((num) => {
                const encoded = encodeForGrid(num);
                const done = completedNumbers.has(encoded);
                const remaining = gridSize - (numberCounts.get(encoded) ?? 0);
                return (
                  <Button
                    key={num}
                    variant="outline"
                    disabled={done || isGameOver}
                    className={[
                      "flex flex-col items-center justify-center relative gap-0",
                      mode !== "number"
                        ? gridSize === 9 ? "h-10 md:h-12 p-0.5" : gridSize === 6 ? "h-11 p-0.5" : "h-12 p-0.5"
                        : gridSize === 16 ? "h-10"
                        : gridSize === 9 ? "h-10 md:h-12"
                        : gridSize === 6 ? "h-11"
                        : "h-12",
                      done ? "opacity-30" : "",
                      highlightedNumber === encoded && !done ? "ring-2 ring-primary" : "",
                    ].join(" ")}
                    onClick={() => { setHighlightedNumber(encoded); handleNumberInput(encoded); }}
                  >
                    {mode === "image" ? (
                      <div className={`flex items-center justify-center [&_svg]:w-full [&_svg]:h-full [&_img]:!w-full [&_img]:!h-full ${
                        gridSize === 16 ? "w-3.5 h-3.5" : gridSize === 9 ? "w-6 h-6" : gridSize === 6 ? "w-7 h-7" : "w-8 h-8"
                      }`}>
                        <ThemeIcon themeId={themeId} value={num} size={48} />
                      </div>
                    ) : mode === "alpha" ? (
                      <AlphaLetter value={num} size={gridSize === 3 ? 28 : gridSize === 4 ? 24 : gridSize === 6 ? 20 : gridSize === 16 ? 10 : 18} />
                    ) : (
                      <span className={gridSize === 16 ? "text-xs font-semibold leading-none" : gridSize === 9 ? "text-lg font-semibold leading-none" : gridSize === 6 ? "text-base font-semibold leading-none" : "text-xl font-semibold leading-none"}>{num}</span>
                    )}
                    {!done && (
                      <span className="text-[9px] leading-none text-muted-foreground font-medium mt-0.5">{remaining}</span>
                    )}
                  </Button>
                );
              })}
            </div>
          </div>
          )}

          {offlineMode && (
            <div className="md:hidden mt-1 w-full rounded-lg border border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/30 px-3 py-2 text-center">
              <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                Connection unavailable — this local puzzle is still playable.
              </p>
            </div>
          )}

        </div>{/* end right sidebar */}

        {/* Mobile stats bar — sits below the number pad; desktop keeps the one under the board */}
        <GameStatsBar
          accent="sky"
          className="mt-2 md:hidden"
          leading={modeSwitcher}
          progress={fillProgress}
          progressLabel="Cells filled"
          stats={[
            ...(profile?.showTimer !== false ? [{ key: "time", icon: Clock, value: formattedTime, title: "Elapsed time" }] : []),
            ...(isDailyChallengeGame ? [{ key: "puzzle", icon: Hash, value: `${sizeLabel} ${diffLabel}`, title: "Daily puzzle" }] : []),
          ]}
        >
          <GameSoundToggle sounds={sounds} />
          {!isDailyChallengeGame && (
          <>
            <Select
              value={game.puzzle?.difficulty ?? "easy"}
              onValueChange={(v) => handleQuickDifficultyChange(v as "easy" | "medium" | "hard" | "expert")}
              disabled={quickDifficultyLoading}
            >
              <SelectTrigger className="h-8 w-[4.5rem] shrink-0 px-1.5 text-[11px] font-semibold sm:w-auto sm:px-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {visibleDiffs.map((d) => (
                  <SelectItem key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={String(gridSize)}
              onValueChange={(v) => {
                const s = Number(v) as 3 | 4 | 6 | 9 | 16;
                setNewSize(s);
                void handleNewGame(s, newDiff);
              }}
              disabled={newGameLoading}
            >
              <SelectTrigger className="h-8 w-[6.25rem] shrink-0 px-1.5 text-[11px] font-semibold sm:w-auto sm:px-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {visibleSizes.map((s) => (
                  <SelectItem key={s} value={String(s)}>{GRID_LABELS[s] ?? `${s}×${s}`}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        )}

          <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={() => setShowResetDialog(true)}
          aria-label="Reset puzzle"
          title="Reset puzzle"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
        </GameStatsBar>
      </div>{/* end two-column */}

      {/* How to play dialog */}
      <Dialog open={showHelpDialog} onOpenChange={setShowHelpDialog}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-md overflow-y-auto overscroll-contain">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-sky-600" /> How to play
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm text-muted-foreground">
            <div className="space-y-2 leading-relaxed">
              <p>Sudoku is a logic puzzle played on a grid divided into rows, columns, and boxes.</p>
              <ul className="list-none space-y-2">
                {[
                  'Every row must contain each symbol exactly once.',
                  'Every column must contain each symbol exactly once.',
                  'Every box must contain each symbol exactly once.',
                  'Each puzzle has one unique solution, so logical deduction is enough.',
                  'Pre-filled cells are fixed and cannot be changed.',
                ].map((rule, i) => (
                  <li key={rule} className="flex gap-2">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sky-500/10 text-xs font-bold text-sky-700 dark:text-sky-300">{i + 1}</span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t pt-3">
              <p className="mb-2 font-semibold text-foreground">Controls</p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {[
                  ['Tap / click a cell', 'Select it'],
                  ['Tap a number', 'Fill the selected cell'],
                  ['Pencil tool', 'Toggle note (candidate) mode'],
                  ['Eraser tool', 'Clear the selected cell'],
                  ['Arrow keys', 'Move between cells'],
                  ['N', 'Toggle note mode'],
                  ['Z (Ctrl+Z)', 'Undo last move'],
                ].map(([action, result]) => (
                  <div key={action} className="flex justify-between gap-3">
                    <span>{action}</span>
                    <span className="text-right font-medium text-foreground">{result}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
