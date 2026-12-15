import { pgTable, serial, integer, text, timestamp, index } from "drizzle-orm/pg-core";
import { profilesTable } from "./profiles";

export const mazeGamesTable = pgTable("maze_games", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").references(() => profilesTable.id),
  difficulty: text("difficulty").notNull(),
  size: integer("size").notNull(),
  seed: integer("seed").notNull(),
  dailyDate: text("daily_date"),
  status: text("status").notNull().default("active"),
  won: integer("won").notNull().default(0),
  moves: integer("moves").notNull().default(0),
  elapsedSeconds: integer("elapsed_seconds").notNull().default(0),
  score: integer("score").notNull().default(0),
  points: integer("points"),
  xpEarned: integer("xp_earned"),
  gemsEarned: integer("gems_earned"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("maze_games_profile_id_idx").on(table.profileId),
  index("maze_games_status_completed_at_idx").on(table.status, table.completedAt),
  index("maze_games_daily_date_idx").on(table.dailyDate),
]);

export type MazeGame = typeof mazeGamesTable.$inferSelect;
