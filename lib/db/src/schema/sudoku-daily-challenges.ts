import { pgTable, serial, integer, date, timestamp } from "drizzle-orm/pg-core";
import { sudokuPuzzlesTable } from "./sudoku-puzzles";

export const sudokuDailyChallengesTable = pgTable("sudoku_daily_challenges", {
  id: serial("id").primaryKey(),
  date: date("date").notNull().unique(),
  puzzleId: integer("puzzle_id").notNull().references(() => sudokuPuzzlesTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SudokuDailyChallenge = typeof sudokuDailyChallengesTable.$inferSelect;
