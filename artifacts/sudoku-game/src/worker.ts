// Cloudflare Worker entry point.
//
// Serves the static SPA from Workers Assets, and proxies /api/* to the
// Render-hosted API. Proxying keeps the session cookie first-party
// (playbraingames.online) — browsers block third-party cookies, which broke
// Google sign-in when the frontend called the API cross-origin.

const API_ORIGIN = "https://cross-platform-application.onrender.com";

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

// Headers that must not be forwarded upstream verbatim.
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname !== "/api" && !url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    const target = API_ORIGIN + url.pathname + url.search;
    const headers = new Headers(request.headers);
    headers.delete("host");
    for (const name of HOP_BY_HOP) headers.delete(name);

    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body:
        request.method === "GET" || request.method === "HEAD"
          ? undefined
          : request.body,
      // OAuth flows (/api/login, /api/callback/google, /api/logout) rely on
      // 3xx responses reaching the browser untouched.
      redirect: "manual",
    });

    const outHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
      if (key.toLowerCase() !== "set-cookie") outHeaders.append(key, value);
    });
    // Workers exposes multiple Set-Cookie headers via getSetCookie(); a plain
    // Headers copy would merge them into one invalid value.
    const getSetCookie = (
      upstream.headers as unknown as { getSetCookie?: () => string[] }
    ).getSetCookie;
    for (const cookie of getSetCookie?.call(upstream.headers) ?? []) {
      outHeaders.append("set-cookie", cookie);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: outHeaders,
    });
  },
};
