const KEY_PREFIX = "brain-games-favorites:";
const CHANGE_EVENT = "brain-games-favorites-changed";
export const MAX_FAVORITES = 3;

function storageKey(profileId: number | null): string {
  return `${KEY_PREFIX}${profileId ?? "guest"}`;
}

function getFavoriteList(profileId: number | null): string[] {
  try {
    const raw = localStorage.getItem(storageKey(profileId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function getFavorites(profileId: number | null): Set<string> {
  return new Set(getFavoriteList(profileId));
}

export function isFavorite(profileId: number | null, gameId: string): boolean {
  return getFavorites(profileId).has(gameId);
}

/** Toggles the game and returns the new favorite state. Adding beyond MAX_FAVORITES evicts the oldest (FIFO). */
export function toggleFavorite(profileId: number | null, gameId: string): boolean {
  const list = getFavoriteList(profileId);
  const index = list.indexOf(gameId);
  const nowFavorite = index === -1;
  if (nowFavorite) {
    if (list.length >= MAX_FAVORITES) list.shift();
    list.push(gameId);
  } else {
    list.splice(index, 1);
  }
  try {
    localStorage.setItem(storageKey(profileId), JSON.stringify(list));
  } catch {
    // storage full/unavailable — keep in-memory state anyway
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return nowFavorite;
}

export function onFavoritesChanged(listener: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}
