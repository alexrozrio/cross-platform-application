#!/bin/bash
set -e
pnpm install --frozen-lockfile
# Rename legacy Sudoku tables before drizzle-kit push sees the new
# sudoku_* names — otherwise push would create empty tables and drop the
# old ones. Guarded and idempotent; safe on every merge.
node artifacts/api-server/scripts/rename-sudoku-tables.mjs || true
pnpm --filter db push
