import type { MastermindDifficulty } from "@/lib/mastermind";

export interface MastermindCompletion {
  difficulty: MastermindDifficulty;
  guesses: number;
  elapsedSeconds: number;
  completedAt: string;
}

export interface MastermindStats {
  totalGames: number;
  totalTime: number;
  averageTime: number;
  bestTimes: Partial<Record<MastermindDifficulty, number>>;
  bestGuesses: Partial<Record<MastermindDifficulty, number>>;
  currentStreak: number;
  bestStreak: number;
  history: MastermindCompletion[];
}

const STORAGE_PREFIX = "brain-games-mastermind-stats";
export const MASTERMIND_STATS_UPDATED = "brain-games-mastermind-stats-updated";

function key(profileId?: number | null) {
  return `${STORAGE_PREFIX}:${profileId ?? "guest"}`;
}

export function getMastermindHistory(profileId?: number | null): MastermindCompletion[] {
  try {
    const value = JSON.parse(localStorage.getItem(key(profileId)) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is MastermindCompletion =>
      item && ["easy", "medium", "hard", "expert"].includes(item.difficulty) &&
      Number.isFinite(item.guesses) && Number.isFinite(item.elapsedSeconds) && typeof item.completedAt === "string",
    );
  } catch {
    return [];
  }
}

export function recordMastermindCompletion(
  profileId: number | null | undefined,
  difficulty: MastermindDifficulty,
  guesses: number,
  elapsedSeconds: number,
): void {
  const history = getMastermindHistory(profileId);
  history.push({
    difficulty,
    guesses: Math.max(1, Math.floor(guesses)),
    elapsedSeconds: Math.max(0, Math.floor(elapsedSeconds)),
    completedAt: new Date().toISOString(),
  });
  try {
    localStorage.setItem(key(profileId), JSON.stringify(history.slice(-500)));
    window.dispatchEvent(new CustomEvent(MASTERMIND_STATS_UPDATED, { detail: profileId ?? null }));
  } catch { /* Local statistics are best-effort when browser storage is disabled. */ }
}

export function summarizeMastermindStats(history: MastermindCompletion[]): MastermindStats {
  const bestTimes: MastermindStats["bestTimes"] = {};
  const bestGuesses: MastermindStats["bestGuesses"] = {};
  for (const game of history) {
    bestTimes[game.difficulty] = Math.min(bestTimes[game.difficulty] ?? Infinity, game.elapsedSeconds);
    bestGuesses[game.difficulty] = Math.min(bestGuesses[game.difficulty] ?? Infinity, game.guesses);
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
  const totalTime = history.reduce((sum, game) => sum + game.elapsedSeconds, 0);
  return {
    totalGames: history.length,
    totalTime,
    averageTime: history.length ? Math.round(totalTime / history.length) : 0,
    bestTimes,
    bestGuesses,
    currentStreak,
    bestStreak,
    history,
  };
}
