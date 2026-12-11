import type { ReactNode } from "react";
import { ArrowLeft, CircleHelp } from "lucide-react";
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
  /** Optional help callback — renders a "?" button beside the favorite star. */
  onHelp?: () => void;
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
export function GamePageHeader({ title, subtitle, backLabel, onBack, gameId, onHelp, backTestId, className }: GamePageHeaderProps) {
  return (
    <div
      className={cn(
        "relative isolate mb-3 flex items-center justify-between gap-3 overflow-hidden rounded-2xl border-2 px-3 py-2 shadow-lg sm:mb-4 sm:px-4 sm:py-3",
        className,
      )}
    >
      <Button variant="ghost" size="sm" className="game-page-header-back relative z-10 shrink-0 px-1" onClick={onBack} aria-label={typeof backLabel === "string" ? backLabel : "Go back"} data-testid={backTestId}>
        <ArrowLeft className="game-page-header-back-icon mr-1 h-4 w-4" />
        <span className="game-page-header-back-label">{backLabel}</span>
      </Button>
      <div className="relative z-10 min-w-0 flex-1 text-center">
        <h1 className="break-words whitespace-normal font-serif text-lg font-bold leading-tight tracking-tight sm:whitespace-nowrap sm:text-2xl">{title}</h1>
        {subtitle ? <p className="hidden text-xs text-muted-foreground sm:block">{subtitle}</p> : null}
      </div>
      <div className="game-page-header-actions relative z-10 flex shrink-0 items-center gap-1 sm:gap-2">
        {onHelp ? (
          <Button
            variant="ghost"
            size="sm"
            className="game-page-header-help shrink-0 px-2 sm:hidden"
            onClick={onHelp}
            aria-label="How to play"
            data-testid="button-game-help"
          >
            <CircleHelp className="h-5 w-5" />
          </Button>
        ) : null}
        <FavoriteButton gameId={gameId} className="game-page-header-favorite shrink-0" />
      </div>
    </div>
  );
}
