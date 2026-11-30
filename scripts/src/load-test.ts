/**
 * Lightweight API load test — GET-only by default so it is safe to run
 * against production without polluting game data.
 *
 * Usage:
 *   pnpm --filter @workspace/scripts load-test -- [--url URL] [--concurrency N] [--duration SEC]
 *
 * Examples:
 *   pnpm --filter @workspace/scripts load-test -- --url https://cross-platform-application.onrender.com --concurrency 20 --duration 60
 *   pnpm --filter @workspace/scripts load-test -- --url http://localhost:8080 --concurrency 5 --duration 30
 */

export {};

const DEFAULT_URL = "http://localhost:8080";
const REQUEST_TIMEOUT_MS = 15_000;

// Read-only endpoints across the game's API surface. Weighted so leaderboard
// and daily-challenge reads (the hottest paths) get exercised most.
const ENDPOINTS: { path: string; weight: number }[] = [
  { path: "/api/mahjong-games/daily-challenge", weight: 3 },
  { path: "/api/mahjong-games/daily-challenge/leaderboard", weight: 3 },
  { path: "/api/mahjong-games/leaderboard", weight: 2 },
  { path: "/api/memory-order-games/daily-challenge", weight: 2 },
  { path: "/api/memory-order-games/daily-challenge/leaderboard", weight: 2 },
  { path: "/api/memory-order-games/leaderboard", weight: 2 },
  { path: "/api/snake-daily-challenge", weight: 2 },
  { path: "/api/snake-daily-challenge/leaderboard", weight: 2 },
  { path: "/api/snake-games/leaderboard", weight: 2 },
  { path: "/api/word-search-games/leaderboard", weight: 1 },
  { path: "/api/tournaments/leaderboard", weight: 1 },
];

function argValue(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function pickEndpoint(): string {
  const total = ENDPOINTS.reduce((sum, e) => sum + e.weight, 0);
  let roll = Math.random() * total;
  for (const endpoint of ENDPOINTS) {
    roll -= endpoint.weight;
    if (roll <= 0) return endpoint.path;
  }
  return ENDPOINTS[0]!.path;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[index]!;
}

async function main() {
  const baseUrl = (argValue("--url") ?? DEFAULT_URL).replace(/\/+$/, "");
  const concurrency = Math.max(1, Number(argValue("--concurrency") ?? 10) || 10);
  const durationSec = Math.max(1, Number(argValue("--duration") ?? 30) || 30);

  console.log(`Load test: ${baseUrl}`);
  console.log(`Concurrency: ${concurrency} workers · Duration: ${durationSec}s · GET-only endpoints\n`);

  const latencies: number[] = [];
  const statusCounts = new Map<number, number>();
  let errors = 0;
  let completed = 0;
  const deadline = Date.now() + durationSec * 1000;

  const worker = async () => {
    while (Date.now() < deadline) {
      const path = pickEndpoint();
      const started = performance.now();
      try {
        const response = await fetch(`${baseUrl}${path}`, {
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        // Drain the body so the connection is released.
        await response.arrayBuffer();
        const elapsed = performance.now() - started;
        latencies.push(elapsed);
        statusCounts.set(response.status, (statusCounts.get(response.status) ?? 0) + 1);
        if (!response.ok) errors += 1;
      } catch {
        errors += 1;
      } finally {
        completed += 1;
      }
    }
  };

  const workers = Array.from({ length: concurrency }, () => worker());
  const progressTimer = setInterval(() => {
    process.stdout.write(`\r  … ${completed} requests so far`);
  }, 1000);
  await Promise.all(workers);
  clearInterval(progressTimer);
  process.stdout.write("\n");

  latencies.sort((a, b) => a - b);
  const total = completed;
  const okCount = total - errors;
  const rps = total / durationSec;
  const errorRate = total === 0 ? 0 : (errors / total) * 100;

  console.log("─".repeat(52));
  console.log(`Requests:        ${total} (${rps.toFixed(1)}/s)`);
  console.log(`Successful:      ${okCount}`);
  console.log(`Errors:          ${errors} (${errorRate.toFixed(2)}%)`);
  console.log("Status codes:");
  for (const [status, count] of [...statusCounts.entries()].sort((a, b) => a[0] - b[0])) {
    console.log(`  ${status}: ${count}`);
  }
  if (latencies.length > 0) {
    console.log("Latency (ms):");
    console.log(`  avg:  ${((latencies.reduce((a, b) => a + b, 0)) / latencies.length).toFixed(1)}`);
    console.log(`  p50:  ${percentile(latencies, 50).toFixed(1)}`);
    console.log(`  p95:  ${percentile(latencies, 95).toFixed(1)}`);
    console.log(`  p99:  ${percentile(latencies, 99).toFixed(1)}`);
    console.log(`  max:  ${latencies[latencies.length - 1]!.toFixed(1)}`);
  }
  console.log("─".repeat(52));

  if (total === 0) {
    console.error("FAIL: no requests completed — is the API reachable?");
    process.exit(1);
  }
  if (errorRate > 5) {
    console.error(`FAIL: error rate ${errorRate.toFixed(2)}% exceeds 5%`);
    process.exit(1);
  }
  if (percentile(latencies, 95) > 10_000) {
    console.error("FAIL: p95 latency exceeds 10s");
    process.exit(1);
  }
  console.log("PASS");
}

main().catch((error) => {
  console.error("Load test failed:", error);
  process.exit(1);
});
