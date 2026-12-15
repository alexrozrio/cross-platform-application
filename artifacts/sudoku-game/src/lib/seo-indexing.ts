const NOINDEX_EXACT = new Set([
  "/leaderboard",
  "/daily-challenge",
  "/themes",
  "/challenges",
  "/jigsaw-challenges",
  "/account-deletion",
  "/profile",
  "/open",
  "/stats",
]);

export function shouldNoindexPath(rawPath: string): boolean {
  const pathname = (rawPath.split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/";
  if (pathname === "/") return false;
  if (NOINDEX_EXACT.has(pathname)) return true;
  if (pathname.startsWith("/leaderboard/")) return true;
  if (pathname.startsWith("/badges/") || pathname.startsWith("/invite/") || pathname.startsWith("/jigsaw-invite/")) return true;
  if (pathname.startsWith("/player/") || pathname.startsWith("/players/")) return true;
  if (pathname.startsWith("/game/")) return true;
  if (/\/[^/]*-challenge(?:\/|$)/.test(pathname)) return true;
  if (/^\/sudoku\/[^/]+\/[^/]+$/.test(pathname)) return true;
  if (/^\/memory\/[^/]+$/.test(pathname)) return true;
  return false;
}
