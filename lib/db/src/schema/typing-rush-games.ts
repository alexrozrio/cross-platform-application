import { pgTable, serial, integer, text, timestamp, index } from "drizzle-orm/pg-core";
import { profilesTable } from "./profiles";

export const typingRushGamesTable = pgTable("typing_rush_games", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").references(() => profilesTable.id),
  difficulty: text("difficulty").notNull(),
  dailyDate: text("daily_date"),
  challengeId: integer("challenge_id"),
  status: text("status").notNull().default("active"),
  elapsedSeconds: integer("elapsed_seconds").notNull().default(0),
  promptsCompleted: integer("prompts_completed").notNull().default(0),
  correctChars: integer("correct_chars").notNull().default(0),
  mistakes: integer("mistakes").notNull().default(0),
  skipped: integer("skipped").notNull().default(0),
  tipsUsed: integer("tips_used").notNull().default(0),
  points: integer("points"),
  xpEarned: integer("xp_earned"),
  gemsEarned: integer("gems_earned"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("typing_rush_games_profile_id_idx").on(table.profileId),
  index("typing_rush_games_status_completed_at_idx").on(table.status, table.completedAt),
  index("typing_rush_games_daily_date_idx").on(table.dailyDate),
  index("typing_rush_games_challenge_id_idx").on(table.challengeId),
]);

export type TypingRushGame = typeof typingRushGamesTable.$inferSelect;

export const typingRushChallengesTable = pgTable("typing_rush_challenges", {
  id: serial("id").primaryKey(),
  challengerId: integer("challenger_id").notNull().references(() => profilesTable.id),
  challengedId: integer("challenged_id").references(() => profilesTable.id),
  shareToken: text("share_token").unique(),
  difficulty: text("difficulty").notNull(),
  seed: integer("seed").notNull(),
  status: text("status").notNull().default("pending"),
  challengerGameId: integer("challenger_game_id").references(() => typingRushGamesTable.id),
  challengedGameId: integer("challenged_game_id").references(() => typingRushGamesTable.id),
  winnerId: integer("winner_id").references(() => profilesTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (table) => [
  index("typing_rush_challenges_challenger_id_idx").on(table.challengerId),
  index("typing_rush_challenges_challenged_id_idx").on(table.challengedId),
]);

export type TypingRushChallenge = typeof typingRushChallengesTable.$inferSelect;
