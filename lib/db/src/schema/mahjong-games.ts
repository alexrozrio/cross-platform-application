import { pgTable, serial, integer, text, timestamp, index } from "drizzle-orm/pg-core";
import { profilesTable } from "./profiles";

export const mahjongGamesTable = pgTable("mahjong_games", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").references(() => profilesTable.id),
  level: text("level").notNull(),
  /** Seed used to regenerate the tile layout; lets the server re-derive the board for validation. */
  seed: integer("seed"),
  dailyDate: text("daily_date"),
  challengeId: integer("challenge_id"),
  status: text("status").notNull().default("active"),
  elapsedSeconds: integer("elapsed_seconds").notNull().default(0),
  pairs: integer("pairs").notNull().default(0),
  hintsUsed: integer("hints_used").notNull().default(0),
  undos: integer("undos").notNull().default(0),
  /** 1 when the board was fully cleared; 0 for runs ended early. */
  won: integer("won").notNull().default(0),
  points: integer("points"),
  xpEarned: integer("xp_earned"),
  gemsEarned: integer("gems_earned"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("mahjong_games_profile_id_idx").on(table.profileId),
  index("mahjong_games_status_completed_at_idx").on(table.status, table.completedAt),
  index("mahjong_games_level_idx").on(table.level),
  index("mahjong_games_daily_date_idx").on(table.dailyDate),
  index("mahjong_games_challenge_id_idx").on(table.challengeId),
]);

export type MahjongGame = typeof mahjongGamesTable.$inferSelect;

export const mahjongChallengesTable = pgTable("mahjong_challenges", {
  id: serial("id").primaryKey(),
  challengerId: integer("challenger_id").notNull().references(() => profilesTable.id),
  challengedId: integer("challenged_id").references(() => profilesTable.id),
  shareToken: text("share_token").unique(),
  level: text("level").notNull(),
  seed: integer("seed").notNull(),
  status: text("status").notNull().default("pending"),
  challengerGameId: integer("challenger_game_id").references(() => mahjongGamesTable.id),
  challengedGameId: integer("challenged_game_id").references(() => mahjongGamesTable.id),
  winnerId: integer("winner_id").references(() => profilesTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (table) => [
  index("mahjong_challenges_challenger_id_idx").on(table.challengerId),
  index("mahjong_challenges_challenged_id_idx").on(table.challengedId),
]);

export type MahjongChallenge = typeof mahjongChallengesTable.$inferSelect;
