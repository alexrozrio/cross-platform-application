#!/usr/bin/env node
/**
 * One-time guarded renames aligning the legacy Sudoku tables
 * (games / puzzles / daily_challenges) with the per-game `<game>_games`
 * convention (sudoku_games / sudoku_puzzles / sudoku_daily_challenges).
 *
 * This MUST run before `drizzle-kit push`: once the Drizzle schema declares
 * the new names, push would otherwise treat them as new tables and the old
 * ones as orphans to drop — destroying all Sudoku data. Running the renames
 * first makes push see a consistent schema.
 *
 * Each rename only executes while the legacy name exists and the new name
 * does not, so it is safe to run on every deploy. Connection failures are
 * non-fatal here: the API's own startup check (ensureDatabaseSchema) repeats
 * the same renames before listening.
 */

import pg from 'pg';
import { configDotenv } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const onReplit = Boolean(process.env.REPL_ID);
if (!onReplit) {
  configDotenv({ path: resolve(__dirname, '../.env') });
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.warn('[db-rename] DATABASE_URL not set; skipping Sudoku table renames.');
  process.exit(0);
}

const statements = [
  `DO $$ BEGIN
    IF to_regclass('games') IS NOT NULL AND to_regclass('sudoku_games') IS NULL THEN
      ALTER TABLE games RENAME TO sudoku_games;
    END IF;
  END $$`,
  `DO $$ BEGIN
    IF to_regclass('puzzles') IS NOT NULL AND to_regclass('sudoku_puzzles') IS NULL THEN
      ALTER TABLE puzzles RENAME TO sudoku_puzzles;
    END IF;
  END $$`,
  `DO $$ BEGIN
    IF to_regclass('daily_challenges') IS NOT NULL AND to_regclass('sudoku_daily_challenges') IS NULL THEN
      ALTER TABLE daily_challenges RENAME TO sudoku_daily_challenges;
    END IF;
  END $$`,
];

const client = new pg.Client({ connectionString: databaseUrl });
try {
  await client.connect();
  for (const statement of statements) {
    await client.query(statement);
  }
  console.log('[db-rename] Sudoku table renames applied (or already in place).');
} catch (err) {
  console.warn(
    `[db-rename] ⚠️  Could not run Sudoku table renames: ${err?.message ?? err}\n` +
    '           The API startup compatibility check will retry before listening.'
  );
} finally {
  await client.end().catch(() => {});
}
