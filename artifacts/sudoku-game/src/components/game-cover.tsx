import { GAME_IMAGES, gameImage } from "@/lib/game-images";
import { gameIcon, gameIconColor } from "@/lib/game-icons";
import type { LucideIcon } from "lucide-react";

/**
 * Game cover-art thumbnail. Renders the game's WebP illustration when one
 * exists, otherwise falls back to the shared Lucide icon so every game id
 * still produces a sensible visual.
 */
export function GameCover({
  game,
  className = "",
  iconClassName = "h-1/2 w-1/2",
}: {
  game: string;
  className?: string;
  iconClassName?: string;
}) {
  const src = gameImage(game);
  if (src) {
    // object-contain shows the full illustration — callers still pass
    // object-cover for legacy reasons, so strip any object-fit class.
    const fitClassName = className.replace(/\bobject-(cover|contain|fill|none|scale-down)\b/g, "").replace(/\s+/g, " ").trim();
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        draggable={false}
        className={`shrink-0 select-none object-contain ${fitClassName}`}
      />
    );
  }
  const Icon: LucideIcon = gameIcon(game);
  return (
    <span className={`grid shrink-0 place-items-center ${className}`}>
      <Icon className={`${iconClassName} ${gameIconColor(game)}`} />
    </span>
  );
}

export { GAME_IMAGES };
