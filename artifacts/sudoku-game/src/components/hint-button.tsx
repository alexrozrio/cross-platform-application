import { Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FREE_HINTS_PER_GAME } from "@/lib/game-hints";

interface HintButtonProps {
  used: number;
  canRequest: boolean;
  isShowingRewardedTip: boolean;
  canShowRewardedTip: boolean;
  onClick: () => void;
  /** Extra classes merged onto the button (size tweaks per game). */
  className?: string;
  /** Compact variant: icon + count only, no text label. */
  compact?: boolean;
}

/** Standard top-bar hint button: shows free hints left, then "Ad +1". */
export function HintButton({ used, canRequest, isShowingRewardedTip, canShowRewardedTip, onClick, className, compact }: HintButtonProps) {
  const freeLeft = Math.max(0, FREE_HINTS_PER_GAME - used);
  const label = hintLabel(freeLeft, canShowRewardedTip, isShowingRewardedTip);
  return (
    <Button
      variant="outline"
      size="sm"
      className={className ?? "h-8 shrink-0 gap-1 px-2"}
      onClick={onClick}
      disabled={!canRequest || isShowingRewardedTip}
      aria-label={canShowRewardedTip ? "Get a hint (watch an ad after free hints)" : `Hint, ${freeLeft} left`}
      title={canShowRewardedTip ? "Watch an ad for unlimited hints" : "No hints left"}
    >
      <Lightbulb className={`h-4 w-4 ${!canRequest ? "opacity-40" : ""}`} />
      {!compact && <span className="hidden sm:inline">{label}</span>}
      <span className="text-[9px] font-bold leading-none tabular-nums sm:hidden">{freeLeft > 0 ? freeLeft : canShowRewardedTip ? "Ad" : "0"}</span>
    </Button>
  );
}

function hintLabel(freeLeft: number, canShowRewardedTip: boolean, isShowingRewardedTip: boolean): string {
  if (freeLeft > 0) return `Hint (${freeLeft})`;
  if (!canShowRewardedTip) return "Hint (0)";
  return isShowingRewardedTip ? "Ad..." : "Watch ad +1";
}
