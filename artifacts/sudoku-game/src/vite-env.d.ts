/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly BASE_URL: string;
  /**
   * Optional: point the frontend at a different API server instead of the
   * default (same origin, proxied through Vite in dev).
   *
   * Example:
   *   VITE_API_BASE_URL=https://cross-platform-application.onrender.com
   *
   * On native builds only a live HTTPS origin is honored; localhost/HTTP
   * overrides are ignored so debug APKs always call the live API.
   * When this is set the Vite dev proxy is bypassed — the browser sends
   * requests directly to the configured host. Restart the dev server after
   * changing this value.
   */
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_API_BASE_URL_LOCAL?: string;
  readonly VITE_API_PROXY_TARGET?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
