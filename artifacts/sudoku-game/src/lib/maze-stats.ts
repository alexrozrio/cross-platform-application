import type { MazeDifficulty } from "@/lib/maze";

export interface MazeCompletion {
  difficulty: MazeDifficulty;
  moves: number;
  elapsedSeconds: number;
  score: number;
  won: boolean;
  completedAt: string;
}

const STORAGE_KEY = "brain-games-maze-stats";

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
  } catch {
    // Local history is optional when browser storage is disabled.
  }
}
