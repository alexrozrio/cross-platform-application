import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { profilesTable } from "./profiles";
import { sudokuPuzzlesTable } from "./sudoku-puzzles";
import { sudokuGamesTable } from "./sudoku-games";

export const challengesTable = pgTable("challenges", {
  id: serial("id").primaryKey(),
  challengerId: integer("challenger_id").notNull().references(() => profilesTable.id),
  challengedId: integer("challenged_id").references(() => profilesTable.id),
  shareToken: text("share_token").unique(),
  puzzleId: integer("puzzle_id").notNull().references(() => sudokuPuzzlesTable.id),
  status: text("status").notNull().default("pending"),
  challengerGameId: integer("challenger_game_id").references(() => sudokuGamesTable.id),
  challengedGameId: integer("challenged_game_id").references(() => sudokuGamesTable.id),
  winnerId: integer("winner_id").references(() => profilesTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  notifiedAt: timestamp("notified_at", { withTimezone: true }),
});

export const insertChallengeSchema = createInsertSchema(challengesTable).omit({ id: true, createdAt: true });
export type InsertChallenge = z.infer<typeof insertChallengeSchema>;
export type Challenge = typeof challengesTable.$inferSelect;
