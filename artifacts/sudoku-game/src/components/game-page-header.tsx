import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FavoriteButton } from "@/components/favorite-button";
import { cn } from "@/lib/utils";

interface GamePageHeaderProps {
  /** Game name shown on a single line (never truncated). */
  title: ReactNode;
  /** Optional subtitle — desktop only. */
  subtitle?: ReactNode;
  /** "Back" while a game is running, "Home" on the setup screen. */
  backLabel: ReactNode;
  onBack: () => void;
  /** Portal game id used by the favorite star. */
  gameId: string;
  /** Optional data-testid for the back/home button. */
  backTestId?: string;
  /** Per-game color classes (border, gradient, shadow, dark variants). */
  className?: string;
}

/**
 * Shared game-page banner: back/home button · game name · favorite star.
 * Nothing else belongs here — sound, stats, and actions live in the
 * in-game top controls bar.
 */
export function GamePageHeader({ title, subtitle, backLabel, onBack, gameId, backTestId, className }: GamePageHeaderProps) {
  return (
    <div
      className={cn(
        "relative isolate mb-3 flex items-center justify-between gap-3 overflow-hidden rounded-2xl border-2 px-3 py-2 shadow-lg sm:mb-4 sm:px-4 sm:py-3",
        className,
      )}
    >
      <Button variant="ghost" size="sm" className="relative z-10 shrink-0 px-1" onClick={onBack} data-testid={backTestId}>
        <ArrowLeft className="mr-1 h-4 w-4" /> {backLabel}
      </Button>
      <div className="relative z-10 min-w-0 flex-1 text-center">
        <h1 className="whitespace-nowrap font-serif text-lg font-bold leading-tight tracking-tight sm:text-2xl">{title}</h1>
        {subtitle ? <p className="hidden text-xs text-muted-foreground sm:block">{subtitle}</p> : null}
      </div>
      <FavoriteButton gameId={gameId} className="relative z-10 shrink-0" />
    </div>
  );
}
