import { Capacitor } from "@capacitor/core";

const DEPLOYED_API_BASE_URL = "https://cross-platform-application.onrender.com";

// Central place that decides which API server the frontend talks to.
//
// Browser development requests stay relative and use Vite's /api proxy. In
// production, VITE_API_BASE_URL can point at a separate API host.
//
// Set VITE_API_BASE_URL to point the frontend at a different API server
// instead, e.g.:
//   VITE_API_BASE_URL=https://cross-platform-application.onrender.com
//   VITE_API_BASE_URL=http://localhost:8080
//
// This must be set at build/dev-start time (Vite inlines VITE_* env vars),
// so restart the dev server / rebuild after changing it.
export function getConfiguredApiBaseUrl(): string | null {
  const isNative = Capacitor.isNativePlatform();

  // In a browser dev session, keep requests same-origin so Vite can proxy
  // them. This avoids browser CORS and cookie issues when the UI talks to a
  // remotely hosted API. The proxy target is configured in vite.config.ts.
  if (import.meta.env.DEV && !isNative) return null;

  // An explicit local override is useful for pointing a local UI at a chosen
  // API. Native builds call the configured API directly because they have no
  // browser dev-server proxy.
  const raw = import.meta.env.VITE_API_BASE_URL_LOCAL || import.meta.env.VITE_API_BASE_URL;
  if (!raw) {
    // Production web builds call the API same-origin: the Cloudflare Worker
    // (src/worker.ts) proxies /api/* to the deployed API, which keeps the
    // session cookie first-party — browsers block third-party cookies, which
    // broke Google sign-in when the frontend called the API cross-origin.
    // Native builds have no proxy, so they call the deployed API directly.
    // Browser development keeps using Vite's local /api proxy instead.
    return isNative ? DEPLOYED_API_BASE_URL : null;
  }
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
