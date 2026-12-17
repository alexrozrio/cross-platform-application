import { Capacitor } from "@capacitor/core";

export const PUBLIC_SITE_ORIGIN = "https://playbraingames.online";
export const NATIVE_APP_SCHEME = "online.playbraingames.app";
const NATIVE_AUTH_CODE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=online.playbraingames.app";

const APP_LINK_PATHS = [
  /^\/$/,
  /^\/open$/,
  /^\/guides$/,
  /^\/about$/,
  /^\/themes$/,
  /^\/stats$/,
  /^\/profile$/,
  /^\/privacy$/,
  /^\/terms$/,
  /^\/account-deletion$/,
  /^\/sudoku(?:\/[^/]+){0,2}$/,
  /^\/memory(?:\/[^/]+)?$/,
  /^\/game\/[^/]+$/,
  /^\/daily-challenge$/,
  /^\/memory-challenge$/,
  /^\/leaderboard(?:\/[a-z0-9-]+)?$/,
  /^\/challenges$/,
  /^\/badges\/[^/]+$/,
  /^\/word-search(?:-challenge)?$/,
  /^\/minesweeper(?:-challenge)?$/,
  /^\/slide-puzzle(?:-challenge)?$/,
  /^\/game-2048(?:-challenge)?$/,
  /^\/jumble(?:-challenge)?$/,
  /^\/snake(?:-challenge)?$/,
  /^\/pipe-connect(?:-challenge)?$/,
  /^\/maths-operator(?:-challenge)?$/,
  /^\/light-connect(?:-challenge)?$/,
  /^\/ball-roll(?:-challenge)?$/,
  /^\/maze(?:-challenge)?$/,
  /^\/aptitude(?:-challenge)?$/,
  /^\/box-push(?:-challenge)?$/,
  /^\/liquid-tube(?:-challenge)?$/,
  /^\/ball-sort(?:-challenge)?$/,
  /^\/number-sums(?:-challenge)?$/,
  /^\/nonogram(?:-challenge)?$/,
  /^\/find-number(?:-challenge)?$/,
  /^\/solitaire(?:-challenge)?$/,
  /^\/spider(?:-challenge)?$/,
  /^\/freecell(?:-challenge)?$/,
  /^\/pyramid(?:-challenge)?$/,
  /^\/tripeaks(?:-challenge)?$/,
  /^\/crescent(?:-challenge)?$/,
  /^\/color-loops(?:-challenge)?$/,
  /^\/color-fill(?:-challenge)?$/,
  /^\/color-balls(?:-challenge)?$/,
  /^\/tens(?:-challenge)?$/,
  /^\/shikaku(?:-challenge)?$/,
  /^\/crossword(?:-challenge)?$/,
  /^\/number-search(?:-challenge)?$/,
  /^\/number-path(?:-challenge)?$/,
  /^\/typing-rush(?:-challenge)?$/,
  /^\/color-connect(?:-challenge)?$/,
  /^\/mastermind(?:-challenge)?$/,
  /^\/ring-sort(?:-challenge)?$/,
  /^\/bolt-sort(?:-challenge)?$/,
  /^\/odd-images(?:-challenge)?$/,
  /^\/memory-order(?:-challenge)?$/,
  /^\/mahjong(?:-challenge)?$/,
  /^\/quiz(?:-challenge)?(?:\/[^/]+)?$/,
  /^\/rubiks$/,
  /^\/jigsaw(?:-challenge|-challenges|-invite\/[^/]+)?$/,
  /^\/parking-lot(?:-challenge)?$/,
  /^\/players?\/[^/]+$/,
  /^\/invite\/[^/]+$/,
];

function isAppLinkPathname(pathname: string): boolean {
  return APP_LINK_PATHS.some((pattern) => pattern.test(pathname));
}

export function sanitizeAppLinkPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let value = raw.trim();
  try {
    value = decodeURIComponent(value);
  } catch {
    // Keep the raw value when it is not percent-encoded.
  }
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  try {
    const url = new URL(value, PUBLIC_SITE_ORIGIN);
    if (url.origin !== PUBLIC_SITE_ORIGIN) return null;
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    if (!isAppLinkPathname(pathname)) return null;
    return `${pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

export function nativeSchemeUrlForPath(path: string): string {
  const safe = sanitizeAppLinkPath(path) ?? "/challenges";
  const web = new URL(safe, PUBLIC_SITE_ORIGIN);
  const parts = (web.pathname.replace(/\/+$/, "") || "/").split("/").filter(Boolean);
  const native = new URL(`${NATIVE_APP_SCHEME}://x`);
  native.hostname = parts[0] ?? "";
  native.pathname = parts.length > 1 ? `/${parts.slice(1).join("/")}` : "";
  native.search = web.search;
  native.hash = web.hash;
  return native.toString();
}

export function androidIntentUrlForPath(path: string): string {
  const safe = sanitizeAppLinkPath(path) ?? "/challenges";
  const native = new URL(nativeSchemeUrlForPath(safe));
  const hostAndPath = `${native.host}${native.pathname === "/" ? "" : native.pathname}${native.search}`;
  const fallback = `${PUBLIC_SITE_ORIGIN}${safe}`;
  return `intent://${hostAndPath}#Intent;scheme=${NATIVE_APP_SCHEME};package=${NATIVE_APP_SCHEME};S.browser_fallback_url=${encodeURIComponent(fallback)};end`;
}

export function emailAppOpenUrl(path: string): string {
  const safe = sanitizeAppLinkPath(path) ?? "/challenges";
  return `${PUBLIC_SITE_ORIGIN}/open?to=${encodeURIComponent(safe)}`;
}

export function appOpenPathFromUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" || url.origin !== PUBLIC_SITE_ORIGIN) return null;
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    if (pathname !== "/open") return null;
    return sanitizeAppLinkPath(url.searchParams.get("to"));
  } catch {
    return null;
  }
}

export type NativeAuthCallback =
  | { code: string; error: null }
  | { code: null; error: "cancelled" | "failed" };

export function appShareUrlForPath(
  path: string,
  isNative = Capacitor.isNativePlatform(),
  webOrigin?: string,
): string {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("App share URLs must use an internal absolute path.");
  }

  if (isNative) {
    // Share the /open interstitial: installed apps deep-link straight to the
    // destination, everyone else lands on a page that hands off to the
    // Play Store listing.
    const safe = sanitizeAppLinkPath(path);
    if (!safe) {
      throw new Error("App share URLs must use a supported internal path.");
    }
    return `${PUBLIC_SITE_ORIGIN}/open?to=${encodeURIComponent(safe)}`;
  }

  const origin = webOrigin ?? (typeof window !== "undefined" ? window.location.origin : PUBLIC_SITE_ORIGIN);
  const url = new URL(path, origin);
  if (url.origin !== origin) {
    throw new Error("App share URLs must stay on the selected website origin.");
  }
  return url.toString();
}

export function challengeInviteUrl(token: string, isNative: boolean): string {
  return appShareUrlForPath(`/invite/${encodeURIComponent(token)}`, isNative);
}

export function invitePathFromAppUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    if (url.origin === PUBLIC_SITE_ORIGIN && /^\/invite\/[^/]+\/?$/.test(url.pathname)) {
      return `${url.pathname.replace(/\/$/, "")}${url.search}${url.hash}`;
    }

    // Custom-scheme fallback for installed apps when HTTPS App Links /
    // Universal Links are not verified by the OS yet.
    if (
      url.protocol === `${NATIVE_APP_SCHEME}:` &&
      url.hostname === "invite" &&
      /^\/[^/]+\/?$/.test(url.pathname)
    ) {
      return `/invite${url.pathname.replace(/\/$/, "")}${url.search}${url.hash}`;
    }

    return null;
  } catch {
    return null;
  }
}

export function appPathFromAppUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);

    if (url.protocol === "https:" && url.origin === PUBLIC_SITE_ORIGIN) {
      const pathname = url.pathname.replace(/\/+$/, "") || "/";
      if (pathname === "/open") return appOpenPathFromUrl(rawUrl);
      if (!isAppLinkPathname(pathname)) return null;
      return `${pathname}${url.search}${url.hash}`;
    }

    if (url.protocol === `${NATIVE_APP_SCHEME}:`) {
      if (url.hostname === "auth") return null;
      const pathname =
        `/${url.hostname}${url.pathname === "/" ? "" : url.pathname}`.replace(/\/+$/, "") ||
        "/";
      if (!isAppLinkPathname(pathname)) return null;
      return `${pathname}${url.search}${url.hash}`;
    }

    return null;
  } catch {
    return null;
  }
}

export function nativeAuthCallbackFromAppUrl(
  rawUrl: string,
): NativeAuthCallback | null {
  try {
    const url = new URL(rawUrl);
    if (
      url.protocol !== `${NATIVE_APP_SCHEME}:` ||
      url.hostname !== "auth" ||
      url.pathname !== "/google"
    ) {
      return null;
    }

    const code = url.searchParams.get("code");
    if (code && NATIVE_AUTH_CODE_PATTERN.test(code)) {
      return { code, error: null };
    }

    const error = url.searchParams.get("error");
    if (error === "cancelled" || error === "failed") {
      return { code: null, error };
    }

    return null;
  } catch {
    return null;
  }
}
