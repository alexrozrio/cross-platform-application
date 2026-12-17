import type { TypingRushDifficulty } from "@/lib/typing-rush";

export interface TypingRushCompletion {
  difficulty: TypingRushDifficulty;
  elapsedSeconds: number;
  points: number;
  promptsCompleted: number;
  correctChars: number;
  mistakes: number;
  won: boolean;
  completedAt: string;
}

export interface TypingRushStats {
  totalGames: number;
  totalTime: number;
  averageTime: number;
  totalPrompts: number;
  totalPoints: number;
  averageAccuracy: number;
  bestWpm: number;
  bestPoints: Partial<Record<TypingRushDifficulty, number>>;
  currentStreak: number;
  bestStreak: number;
  history: TypingRushCompletion[];
}

const STORAGE_PREFIX = "brain-games-typing-rush-stats";
export const TYPING_RUSH_STATS_UPDATED = "brain-games-typing-rush-stats-updated";

function key(profileId?: number | null) {
  return `${STORAGE_PREFIX}:${profileId ?? "guest"}`;
}

export function getTypingRushHistory(profileId?: number | null): TypingRushCompletion[] {
  try {
    const value = JSON.parse(localStorage.getItem(key(profileId)) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is TypingRushCompletion =>
      item && ["easy", "medium", "hard", "expert"].includes(item.difficulty) &&
      Number.isFinite(item.elapsedSeconds) && Number.isFinite(item.points) &&
      typeof item.completedAt === "string",
    );
  } catch {
    return [];
  }
}

export function recordTypingRushCompletion(
  profileId: number | null | undefined,
  completion: Omit<TypingRushCompletion, "completedAt">,
): void {
  const history = getTypingRushHistory(profileId);
  history.push({
    ...completion,
    elapsedSeconds: Math.max(0, Math.floor(completion.elapsedSeconds)),
    points: Math.max(0, Math.floor(completion.points)),
    promptsCompleted: Math.max(0, Math.floor(completion.promptsCompleted)),
    correctChars: Math.max(0, Math.floor(completion.correctChars)),
    mistakes: Math.max(0, Math.floor(completion.mistakes)),
    completedAt: new Date().toISOString(),
  });
  try {
    localStorage.setItem(key(profileId), JSON.stringify(history.slice(-500)));
    window.dispatchEvent(new CustomEvent(TYPING_RUSH_STATS_UPDATED, { detail: profileId ?? null }));
  } catch { /* Local statistics are best-effort when browser storage is disabled. */ }
}

export function summarizeTypingRushStats(history: TypingRushCompletion[]): TypingRushStats {
  const bestPoints: TypingRushStats["bestPoints"] = {};
  for (const game of history) {
    bestPoints[game.difficulty] = Math.max(bestPoints[game.difficulty] ?? 0, game.points);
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
  const totalCorrect = history.reduce((sum, game) => sum + game.correctChars, 0);
  const totalMistakes = history.reduce((sum, game) => sum + game.mistakes, 0);
  const accuracyTotal = totalCorrect + totalMistakes;
  const bestWpm = history.reduce((best, game) => {
    const minutes = game.elapsedSeconds / 60;
    if (minutes <= 0) return best;
    return Math.max(best, Math.round(game.correctChars / 5 / minutes));
  }, 0);
  return {
    totalGames: history.length,
    totalTime,
    averageTime: history.length ? Math.round(totalTime / history.length) : 0,
    totalPrompts: history.reduce((sum, game) => sum + game.promptsCompleted, 0),
    totalPoints: history.reduce((sum, game) => sum + game.points, 0),
    averageAccuracy: accuracyTotal > 0 ? Math.round((totalCorrect / accuracyTotal) * 100) : 100,
    bestWpm,
    bestPoints,
    currentStreak,
    bestStreak,
    history,
  };
}
