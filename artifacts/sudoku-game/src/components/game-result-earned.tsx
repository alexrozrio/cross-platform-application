export interface GameResultEarnedReward {
  points: number;
  xpEarned: number;
  gemsEarned: number;
  offline?: boolean;
}

/**
 * Points / gems / XP earned strip shown inside the top (hero) card of a game
 * result screen — matches the Sudoku result screen style. Inherits the hero's
 * text color (white on the gradient card).
 */
export function GameResultEarned({
  reward,
  loading,
  error,
  className = "",
}: {
  reward?: GameResultEarnedReward | null;
  loading?: boolean;
  error?: string | null;
  className?: string;
}) {
  if (loading) {
    return (
      <p className={`text-xs font-semibold opacity-80 ${className}`}>
        Calculating rewards…
      </p>
    );
  }
  if (reward?.offline) {
    return (
      <p className={`text-xs font-semibold opacity-90 ${className}`}>
        Rewards could not be saved{error ? ` — ${error}` : ""}
      </p>
    );
  }
  if (!reward) return null;
  return (
    <p
      className={`flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm font-black sm:text-base ${className}`}
    >
      <span>+{reward.points.toLocaleString()} pts</span>
      <span>+{reward.gemsEarned} 💎</span>
      {reward.xpEarned > 0 && <span>+{reward.xpEarned} XP</span>}
    </p>
  );
}
