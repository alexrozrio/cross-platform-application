import type { MazeDifficulty } from "@/lib/maze";

export interface MazeCompletion {
  difficulty: MazeDifficulty;
  moves: number;
  elapsedSeconds: number;
  score: number;
  won: boolean;
  completedAt: string;
}

export interface MazeStats {
  totalGames: number;
  wins: number;
  totalScore: number;
  bestScore: number;
  bestMoves: Partial<Record<MazeDifficulty, number>>;
  bestTimes: Partial<Record<MazeDifficulty, number>>;
  currentStreak: number;
  bestStreak: number;
  history: MazeCompletion[];
}

const STORAGE_KEY = "brain-games-maze-stats";
export const MAZE_STATS_UPDATED = "brain-games-maze-stats-updated";

function storageKey(profileId?: number | null): string {
  return `${STORAGE_KEY}:${profileId ?? "guest"}`;
}

export function getMazeHistory(profileId?: number | null): MazeCompletion[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKey(profileId)) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((item): item is MazeCompletion =>
      item && typeof item === "object" &&
      ["easy", "medium", "hard", "expert"].includes((item as MazeCompletion).difficulty) &&
      Number.isFinite((item as MazeCompletion).moves) &&
      Number.isFinite((item as MazeCompletion).elapsedSeconds) &&
      Number.isFinite((item as MazeCompletion).score) &&
      typeof (item as MazeCompletion).won === "boolean" &&
      typeof (item as MazeCompletion).completedAt === "string",
    );
  } catch {
    return [];
  }
}

export function recordMazeCompletion(profileId: number | null | undefined, completion: Omit<MazeCompletion, "completedAt">): void {
  const history = getMazeHistory(profileId);
  history.push({ ...completion, completedAt: new Date().toISOString() });
  try {
    localStorage.setItem(storageKey(profileId), JSON.stringify(history.slice(-500)));
    window.dispatchEvent(new CustomEvent(MAZE_STATS_UPDATED, { detail: profileId ?? null }));
  } catch {
    // Local history is optional when browser storage is disabled.
  }
}

export function summarizeMazeStats(history: MazeCompletion[]): MazeStats {
  const bestTimes: MazeStats["bestTimes"] = {};
  const bestMoves: MazeStats["bestMoves"] = {};
  let bestScore = 0;
  for (const game of history) {
    bestScore = Math.max(bestScore, game.score);
    bestMoves[game.difficulty] = Math.min(bestMoves[game.difficulty] ?? Infinity, game.moves);
    if (game.won) bestTimes[game.difficulty] = Math.min(bestTimes[game.difficulty] ?? Infinity, game.elapsedSeconds);
  }
  const days = [...new Set(history.map((game) => game.completedAt.slice(0, 10)))].sort();
  let bestStreak = 0, streak = 0, previous: Date | null = null;
  for (const day of days) {
    const date = new Date(`${day}T00:00:00Z`);
    streak = previous && (date.getTime() - previous.getTime()) / 86400000 === 1 ? streak + 1 : 1;
    bestStreak = Math.max(bestStreak, streak);
    previous = date;
  }
  let currentStreak = 0;
  if (days.length) {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const lastDay = days[days.length - 1];
    if (lastDay === today || lastDay === yesterday) {
      currentStreak = 1;
      for (let i = days.length - 1; i > 0; i--) {
        if ((new Date(`${days[i]}T00:00:00Z`).getTime() - new Date(`${days[i - 1]}T00:00:00Z`).getTime()) / 86400000 !== 1) break;
        currentStreak++;
      }
    }
  }
  return {
    totalGames: history.length,
    wins: history.filter((g) => g.won).length,
    totalScore: history.reduce((sum, g) => sum + g.score, 0),
    bestScore,
    bestMoves, bestTimes, currentStreak, bestStreak, history,
  };
}
