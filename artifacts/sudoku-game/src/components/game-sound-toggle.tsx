import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { useSound } from "@/hooks/use-sound";

type Sounds = ReturnType<typeof useSound>;

/** Compact mute/unmute button for in-game top control bars. */
export function GameSoundToggle({ sounds, className, testId }: { sounds: Sounds; className?: string; testId?: string }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn("h-7 w-7 shrink-0", className)}
      onClick={sounds.toggle}
      data-testid={testId}
      aria-label={sounds.enabled ? "Mute sounds" : "Enable sounds"}
      title={sounds.enabled ? "Mute sounds" : "Enable sounds"}
    >
      {sounds.enabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
    </Button>
  );
}
