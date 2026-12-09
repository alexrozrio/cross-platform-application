import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getFavorites, onFavoritesChanged, toggleFavorite } from "@/lib/favorites";

export function useFavorites() {
  const { profileId } = useAuth();
  const [favorites, setFavorites] = useState<Set<string>>(() => getFavorites(profileId));

  useEffect(() => {
    setFavorites(getFavorites(profileId));
  }, [profileId]);

  useEffect(() => onFavoritesChanged(() => setFavorites(getFavorites(profileId))), [profileId]);

  const toggle = useCallback(
    (gameId: string) => {
      toggleFavorite(profileId, gameId);
    },
    [profileId],
  );

  const isFavorite = useCallback((gameId: string) => favorites.has(gameId), [favorites]);

  return { favorites, toggle, isFavorite };
}
