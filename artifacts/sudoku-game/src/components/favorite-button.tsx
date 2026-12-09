import { Star } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { MAX_FAVORITES } from "@/lib/favorites";
import { useFavorites } from "@/hooks/use-favorites";

export function FavoriteButton({
  gameId,
  className,
  onClick,
}: {
  gameId: string;
  className?: string;
  onClick?: (event: React.MouseEvent) => void;
}) {
  const { favorites, isFavorite, toggle } = useFavorites();
  const favorite = isFavorite(gameId);

  return (
    <button
      type="button"
      aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
      aria-pressed={favorite}
      onClick={(event) => {
        event.stopPropagation();
        if (!favorite && favorites.size >= MAX_FAVORITES) {
          toast.info(`Favorites are limited to ${MAX_FAVORITES} — the oldest one was removed`);
        }
        toggle(gameId);
        onClick?.(event);
      }}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
        favorite
          ? "text-amber-500 hover:bg-amber-100 dark:hover:bg-amber-950/40"
          : "text-muted-foreground/60 hover:bg-black/5 hover:text-amber-500 dark:hover:bg-white/10",
        className,
      )}
    >
      <Star className={cn("h-5 w-5", favorite && "fill-amber-400 text-amber-400")} />
    </button>
  );
}
