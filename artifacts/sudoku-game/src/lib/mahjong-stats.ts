import { MAHJONG_LEVEL_ORDER, type MahjongLevel } from "@/lib/mahjong";

export interface MahjongCompletion {
  level: MahjongLevel;
  elapsedSeconds: number;
  pairs: number;
  hintsUsed: number;
  undos: number;
  completedAt: string;
}

export interface MahjongStats {
  totalGames: number;
  totalPairs: number;
  totalHints: number;
  totalUndos: number;
  totalTime: number;
  averageTime: number;
  bestTimes: Partial<Record<MahjongLevel, number>>;
  bestPairs: Partial<Record<MahjongLevel, number>>;
  currentStreak: number;
  bestStreak: number;
  history: MahjongCompletion[];
}

const STORAGE_PREFIX = "brain-games-mahjong-stats";
export const MAHJONG_STATS_UPDATED = "brain-games-mahjong-stats-updated";

function key(profileId?: number | null) {
  return `${STORAGE_PREFIX}:${profileId ?? "guest"}`;
}

export function getMahjongHistory(profileId?: number | null): MahjongCompletion[] {
  try {
    const value = JSON.parse(localStorage.getItem(key(profileId)) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is MahjongCompletion =>
      item && MAHJONG_LEVEL_ORDER.includes(item.level) &&
      Number.isFinite(item.elapsedSeconds) && Number.isFinite(item.pairs) &&
      item.pairs > 0 && typeof item.completedAt === "string",
    ).map((item) => ({
      ...item,
      hintsUsed: Number.isFinite(item.hintsUsed) ? item.hintsUsed : 0,
      undos: Number.isFinite(item.undos) ? item.undos : 0,
    }));
  } catch {
    return [];
  }
}

export function recordMahjongCompletion(
  profileId: number | null | undefined,
  level: MahjongLevel,
  elapsedSeconds: number,
  pairs: number,
  hintsUsed: number,
  undos: number,
): void {
  const history = getMahjongHistory(profileId);
  history.push({
    level,
    elapsedSeconds: Math.max(0, Math.floor(elapsedSeconds)),
    pairs: Math.max(1, Math.floor(pairs)),
    hintsUsed: Math.max(0, Math.floor(hintsUsed)),
    undos: Math.max(0, Math.floor(undos)),
    completedAt: new Date().toISOString(),
  });
  try {
    localStorage.setItem(key(profileId), JSON.stringify(history.slice(-500)));
    window.dispatchEvent(new CustomEvent(MAHJONG_STATS_UPDATED, { detail: profileId ?? null }));
  } catch { /* Local statistics are best-effort when browser storage is disabled. */ }
}

export function summarizeMahjongStats(history: MahjongCompletion[]): MahjongStats {
  const bestTimes: MahjongStats["bestTimes"] = {};
  const bestPairs: MahjongStats["bestPairs"] = {};
  let totalPairs = 0;
  let totalHints = 0;
  let totalUndos = 0;
  for (const game of history) {
    totalPairs += game.pairs;
    totalHints += game.hintsUsed;
    totalUndos += game.undos;
    bestTimes[game.level] = Math.min(bestTimes[game.level] ?? Infinity, game.elapsedSeconds);
    bestPairs[game.level] = Math.max(bestPairs[game.level] ?? -Infinity, game.pairs);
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
    totalPairs,
    totalHints,
    totalUndos,
    totalTime,
    averageTime: history.length ? Math.round(totalTime / history.length) : 0,
    bestTimes,
    bestPairs,
    currentStreak,
    bestStreak,
    history,
  };
}
