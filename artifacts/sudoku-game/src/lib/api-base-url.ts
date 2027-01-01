import { Capacitor } from "@capacitor/core";

const DEPLOYED_API_BASE_URL = "https://cross-platform-application.onrender.com";

const LOCAL_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "[::1]",
  "10.0.2.2", // Android emulator's loopback to the host machine
]);

function isLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    LOCAL_HOSTNAMES.has(host) ||
    host.endsWith(".localhost") ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host)
  );
}

/** A public HTTPS origin — never localhost, an emulator, a LAN IP, or plain HTTP. */
function isLiveHttpsOrigin(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !isLocalHostname(url.hostname);
  } catch {
    return false;
  }
}

// Central place that decides which API server the frontend talks to.
//
// Browser development requests stay relative and use Vite's /api proxy. In
// production, VITE_API_BASE_URL can point at a separate API host.
//
// Native builds (including debug APKs) have no dev-server proxy and run on
// http://localhost inside the WebView, so they must always use a live HTTPS
// API. Local env overrides are ignored on native to prevent login and all
// other requests from trying to reach localhost on a phone.
//
// This must be set at build/dev-start time (Vite inlines VITE_* env vars),
// so restart the dev server / rebuild after changing it.
export function getConfiguredApiBaseUrl(): string | null {
  const isNative = Capacitor.isNativePlatform();

  // In a browser dev session, keep requests same-origin so Vite can proxy
  // them. This avoids browser CORS and cookie issues when the UI talks to a
  // remotely hosted API. The proxy target is configured in vite.config.ts.
  if (import.meta.env.DEV && !isNative) return null;

  if (isNative) {
    // Production web builds call the API same-origin: the Cloudflare Worker
    // (src/worker.ts) proxies /api/* to the deployed API, which keeps the
    // session cookie first-party — browsers block third-party cookies, which
    // broke Google sign-in when the frontend called the API cross-origin.
    // Native builds have no proxy, so they call the deployed API directly.
    // Only an explicit live HTTPS override is honored; local debug env vars
    // (VITE_API_BASE_URL_LOCAL or localhost VITE_API_BASE_URL) are ignored.
    const override = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, "");
    return isLiveHttpsOrigin(override) ? override : DEPLOYED_API_BASE_URL;
  }

  // An explicit local override is useful for pointing a local web UI at a
  // chosen API (e.g. Vite's /api proxy target).
  const raw = import.meta.env.VITE_API_BASE_URL_LOCAL || import.meta.env.VITE_API_BASE_URL;
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, "");
  return trimmed === "" ? null : trimmed;
}

/**
 * Prefixes a relative API path (e.g. "/api/foo") with the configured base
 * URL, for the few call sites that use the raw `fetch` API instead of the
 * generated `customFetch` client (which applies the base URL automatically
 * once `setBaseUrl` has been called).
 */
export function apiUrl(path: string): string {
  const base = getConfiguredApiBaseUrl();
  if (!base) return path;
  // If base URL already includes /api, don't duplicate it
  if (base.endsWith('/api')) {
    return path.startsWith('/api') ? `${base}${path.slice(4)}` : `${base}${path}`;
  }
  return `${base}${path}`;
}
