/**
 * API security smoke test — probes the game API with malformed, hostile, and
 * boundary inputs and asserts it responds safely (4xx/404, never 5xx, never
 * reflects input, never leaks data).
 *
 * Read-only against data: all POST probes use invalid payloads that the API
 * rejects before touching the database, except the oversized-body check.
 *
 * Usage:
 *   pnpm --filter @workspace/scripts security-check -- [--url URL]
 *
 * Examples:
 *   pnpm --filter @workspace/scripts security-check -- --url http://localhost:8080
 *   pnpm --filter @workspace/scripts security-check -- --url https://cross-platform-application.onrender.com
 */

export {};

const DEFAULT_URL = "http://localhost:8080";
const REQUEST_TIMEOUT_MS = 15_000;

type CheckResult = { name: string; status: "PASS" | "FAIL" | "INFO"; detail: string };

function argValue(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function request(
  baseUrl: string,
  path: string,
  init: RequestInit = {},
): Promise<{ status: number; headers: Headers; body: string }> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    redirect: "manual",
  });
  const body = await response.text();
  return { status: response.status, headers: response.headers, body };
}

function jsonPost(body: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

async function main() {
  const baseUrl = (argValue("--url") ?? DEFAULT_URL).replace(/\/+$/, "");
  const results: CheckResult[] = [];
  const record = (name: string, ok: boolean | null, detail: string) => {
    results.push({ name, status: ok === null ? "INFO" : ok ? "PASS" : "FAIL", detail });
  };

  console.log(`Security check: ${baseUrl}\n`);

  // ── 1. Unauthenticated session endpoint must reject ──────────────────────
  try {
    const res = await request(baseUrl, "/api/auth/user");
    record("GET /api/auth/user rejects anonymous", res.status === 401, `HTTP ${res.status}`);
  } catch (error) {
    record("GET /api/auth/user rejects anonymous", false, `request failed: ${error}`);
  }

  // ── 2. Invalid level must be a 4xx, never a 5xx ──────────────────────────
  try {
    const res = await request(baseUrl, "/api/mahjong-games", jsonPost({ profileId: null, level: "impossible", seed: 1 }));
    record("POST game rejects invalid level", res.status >= 400 && res.status < 500, `HTTP ${res.status}`);
  } catch (error) {
    record("POST game rejects invalid level", false, `request failed: ${error}`);
  }

  // ── 3. Invalid seed values must be a 4xx ─────────────────────────────────
  for (const [label, seed] of [["negative", -5], ["zero", 0], ["string", "abc"], ["float", 1.5]] as const) {
    try {
      const res = await request(baseUrl, "/api/mahjong-games", jsonPost({ profileId: null, level: "easy", seed }));
      record(`POST game rejects ${label} seed`, res.status >= 400 && res.status < 500, `HTTP ${res.status}`);
    } catch (error) {
      record(`POST game rejects ${label} seed`, false, `request failed: ${error}`);
    }
  }

  // ── 4. SQL-injection probe in level must not reach the DB ────────────────
  try {
    const res = await request(baseUrl, "/api/mahjong-games", jsonPost({ profileId: null, level: "easy' OR '1'='1", seed: 1 }));
    record("SQLi probe in level rejected", res.status >= 400 && res.status < 500, `HTTP ${res.status}`);
  } catch (error) {
    record("SQLi probe in level rejected", false, `request failed: ${error}`);
  }

  // ── 5. profileId type confusion must be a 4xx ────────────────────────────
  for (const [label, profileId] of [["string", "1 OR 1=1"], ["negative", -1], ["object", { $gt: 0 }]] as const) {
    try {
      const res = await request(baseUrl, "/api/mahjong-games", jsonPost({ profileId, level: "easy", seed: 1 }));
      record(`profileId ${label} rejected`, res.status >= 400 && res.status < 500, `HTTP ${res.status}`);
    } catch (error) {
      record(`profileId ${label} rejected`, false, `request failed: ${error}`);
    }
  }

  // ── 6. Complete endpoint id validation ───────────────────────────────────
  for (const [label, id] of [["non-numeric", "abc"], ["negative", "-1"], ["sql-ish", "1;DROP TABLE mahjong_games;--"]] as const) {
    try {
      const res = await request(baseUrl, `/api/mahjong-games/${encodeURIComponent(id)}/complete`, jsonPost({ elapsedSeconds: 10 }));
      record(`complete id '${label}' safe`, res.status >= 400 && res.status < 500, `HTTP ${res.status}`);
    } catch (error) {
      record(`complete id '${label}' safe`, false, `request failed: ${error}`);
    }
  }

  // ── 7. Complete body validation on a nonexistent game ────────────────────
  try {
    const res = await request(baseUrl, "/api/mahjong-games/999999999/complete", jsonPost({ elapsedSeconds: -5, hintsUsed: "lots", undos: null }));
    record("complete rejects bad body / missing game", res.status === 400 || res.status === 404, `HTTP ${res.status}`);
  } catch (error) {
    record("complete rejects bad body / missing game", false, `request failed: ${error}`);
  }

  // ── 8. Leaderboard query params must not break or leak ───────────────────
  try {
    const res = await request(baseUrl, "/api/mahjong-games/leaderboard?level=%3Cscript%3Ealert(1)%3C/script%3E");
    const isJsonArray = res.body.trimStart().startsWith("[");
    record("leaderboard ignores hostile level param", res.status === 200 && isJsonArray && !res.body.includes("<script>"), `HTTP ${res.status}, JSON array: ${isJsonArray}`);
  } catch (error) {
    record("leaderboard ignores hostile level param", false, `request failed: ${error}`);
  }

  // ── 9. Oversized JSON body must be rejected ──────────────────────────────
  try {
    const big = "x".repeat(2 * 1024 * 1024);
    const res = await request(baseUrl, "/api/mahjong-games", jsonPost({ profileId: null, level: "easy", seed: 1, pad: big }));
    record("oversized body rejected", res.status === 413 || res.status === 400, `HTTP ${res.status}`);
  } catch (error) {
    record("oversized body rejected", false, `request failed: ${error}`);
  }

  // ── 10. CORS must not reflect arbitrary origins ──────────────────────────
  try {
    const res = await request(baseUrl, "/api/mahjong-games/daily-challenge", {
      headers: { Origin: "https://evil.example.com" },
    });
    const acao = res.headers.get("access-control-allow-origin");
    const reflected = acao === "https://evil.example.com" || acao === "*";
    record("CORS rejects unknown origin", !reflected, `ACAO: ${acao ?? "(none)"}`);
  } catch (error) {
    record("CORS rejects unknown origin", false, `request failed: ${error}`);
  }

  // ── 11. Informational: baseline security headers ─────────────────────────
  try {
    const res = await request(baseUrl, "/api/mahjong-games/daily-challenge");
    const headers = ["x-content-type-options", "x-frame-options", "strict-transport-security", "content-security-policy"];
    const present = headers.filter((h) => res.headers.get(h));
    record("security headers present", null, `${present.length}/${headers.length}: ${present.join(", ") || "none"}`);
  } catch (error) {
    record("security headers present", null, `request failed: ${error}`);
  }

  // ── Report ───────────────────────────────────────────────────────────────
  console.log("Results:");
  let failures = 0;
  for (const result of results) {
    const icon = result.status === "PASS" ? "PASS" : result.status === "FAIL" ? "FAIL" : "INFO";
    if (result.status === "FAIL") failures += 1;
    console.log(`  [${icon}] ${result.name} — ${result.detail}`);
  }
  console.log("─".repeat(52));
  if (failures > 0) {
    console.error(`FAIL: ${failures} check(s) failed`);
    process.exit(1);
  }
  console.log("PASS: all security checks passed");
}

main().catch((error) => {
  console.error("Security check failed:", error);
  process.exit(1);
});
