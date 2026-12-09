import { pgTable, serial, integer, text, timestamp, index } from "drizzle-orm/pg-core";
import { profilesTable } from "./profiles";

export const mathsOperatorGamesTable = pgTable("maths_operator_games", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").references(() => profilesTable.id),
  difficulty: text("difficulty").notNull(),
  questions: integer("questions").notNull().default(0),
  correct: integer("correct").notNull().default(0),
  wrongAttempts: integer("wrong_attempts").notNull().default(0),
  seed: integer("seed").notNull(),
  dailyDate: text("daily_date"),
  challengeId: integer("challenge_id"),
  status: text("status").notNull().default("active"),
  elapsedSeconds: integer("elapsed_seconds").notNull().default(0),
  score: integer("score").notNull().default(0),
  points: integer("points"),
  xpEarned: integer("xp_earned"),
  gemsEarned: integer("gems_earned"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("maths_operator_games_profile_id_idx").on(table.profileId),
  index("maths_operator_games_status_completed_at_idx").on(table.status, table.completedAt),
  index("maths_operator_games_daily_date_idx").on(table.dailyDate),
  index("maths_operator_games_challenge_id_idx").on(table.challengeId),
]);

export type MathsOperatorGame = typeof mathsOperatorGamesTable.$inferSelect;

export const mathsOperatorChallengesTable = pgTable("maths_operator_challenges", {
  id: serial("id").primaryKey(),
  challengerId: integer("challenger_id").notNull().references(() => profilesTable.id),
  challengedId: integer("challenged_id").references(() => profilesTable.id),
  shareToken: text("share_token").unique(),
  difficulty: text("difficulty").notNull(),
  questions: integer("questions").notNull().default(0),
  seed: integer("seed").notNull(),
  status: text("status").notNull().default("pending"),
  challengerGameId: integer("challenger_game_id").references(() => mathsOperatorGamesTable.id),
  challengedGameId: integer("challenged_game_id").references(() => mathsOperatorGamesTable.id),
  winnerId: integer("winner_id").references(() => profilesTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (table) => [
  index("maths_operator_challenges_challenger_id_idx").on(table.challengerId),
  index("maths_operator_challenges_challenged_id_idx").on(table.challengedId),
]);

export type MathsOperatorChallenge = typeof mathsOperatorChallengesTable.$inferSelect;
