# Project notes

## Verification policy (user preference)

Do NOT run the full test suite for routine changes — it is slow and the user
only wants it at release time.

- **Routine changes** (UI copy, labels, styling, small features): verify with
  a targeted typecheck of touched files and/or a package build
  (`pnpm --filter @workspace/sudoku-game build`). Rebuild + prerender the
  frontend after any `artifacts/sudoku-game` change so `dist/public` and the
  preview server reflect it.
- **Release / explicit request**: run the full suite with `pnpm test:full`
  (same as `pnpm test` — `vitest run`, all projects) plus build + prerender.
- **Middle ground**: `pnpm test:changed` runs only tests related to files
  changed vs git HEAD (`vitest related`).
- **Load / security checks**: `pnpm --filter @workspace/scripts load-test --
  --url <api> [--concurrency N] [--duration SEC]` (GET-only, safe for prod)
  and `pnpm --filter @workspace/scripts security-check -- --url <api>`
  (malformed-input probes; sources in `scripts/src/`).

## Layout

- Frontend: `artifacts/sudoku-game` (React + Vite + Wouter). Build also
  prerenders public routes into `dist/public` (55 routes).
- API: `artifacts/api-server` (Express + Drizzle). Start with
  `node --env-file=.env.local --import ./env-setup.mjs ./dist/index.mjs`
  (env-setup only reads `.env`, which does not exist locally — `.env.local`
  must be passed via `--env-file`).
- Shared quiz/zod types: `lib/api-zod`.

## Conventions

- All non-Sudoku games use canonical level names Easy / Medium / Hard /
  Expert for display. Internal ids (`beginner`, `2x2`, memory grid sizes,
  jigsaw `level` 1–3) must NOT be renamed — they are stored in DB stats,
  challenges, and URLs. Display labels live in `src/lib/*` configs
  (`MINESWEEPER_LEVELS`, `WORD_SEARCH_LEVELS`, `SLIDE_PUZZLE_LEVELS`,
  `JIGSAW_SIZE_NAMES`, memory `GRID_OPTIONS`).
- Jigsaw has a single assist mode (internally `level` = 2, never shown in
  the UI). The old Guided / Assisted / Challenging picker was removed — do
  not reintroduce level selection. The clue button opens the reference image
  in a modal that auto-closes after 5s (max 3 uses/game). Points, XP, and
  gems are all based on grid size only (`lib/api-zod/src/jigsaw-scoring.ts`).
- Sudoku keeps its own grid/difficulty naming — do not apply the canonical
  level names there.
- Level options show the canonical name as the primary label with concrete
  specs (grid size, pairs, mines, words, tiles, questions) as sub-text,
  consistently across portal, game screens, results, challenges,
  leaderboards, duels, and profile.
- Ranked points use the shared two-axis model in
  `lib/api-zod/src/level-points.ts`: level anchor × per-game effort ×
  par-time scale, then the common performance curve. Do not reintroduce
  game-specific base tables or large bonus outliers in API routes. Internal
  level ids and per-game penalty rules (hints, resets, mistakes, undos) stay
  intact; only the base/bonus curve is unified. Card games also store a
  separate classic table `score`; do not confuse it with ranked `points`.
  Admin base-point overrides live in `admin_settings` under
  `scoring_base_overrides`; the canonical 208-row key/default catalog is
  `lib/api-zod/src/scoring-catalog.ts`, and the API caches/sanitizes overrides
  in `artifacts/api-server/src/utils/scoring-overrides.ts`. Custom size/puzzle
  tiers must pass their catalog `baseKey` into `scoreLevel`/`getLevelBase`.
- Daily challenges: all games share one date-seeded puzzle per day (UTC,
  `YYYY-MM-DD`) with a `/{game}-daily-challenge` config/status/history/
  leaderboard API set and a matching `*-challenge.tsx` page. Intentional
  exceptions — do not "fix" them: Sudoku stores real puzzles in
  `sudoku_daily_challenges`/`sudoku_puzzles` and ranks by time; Memory has
  daily **and weekly** challenges with a one-time XP/gem bonus via
  `memory_challenge_completions`; only Sudoku and Memory track daily
  streaks (`profiles.currentStreak`/`memoryStreak`) — other games have no
  streak feature by design.
