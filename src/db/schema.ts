import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  serial,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export interface StageProgressEntry {
  stars: number;
}

export interface TeamSlot {
  key: string;
  x: number; // 0..3
  y: number; // 0..1 (linha local do jogador)
}

export interface PassClaims {
  free: number[];
  premium: number[];
}

export interface QuestState {
  date: string;
  progress: Record<string, number>;
  claimed: string[];
}

export interface BotUnit {
  key: string;
  level: number;
  stars: number;
  x: number;
  y: number;
  skin?: string;
}

export const players = pgTable("players", {
  id: text("id").primaryKey(),
  name: text("name").notNull().default("Guardião"),
  level: integer("level").notNull().default(1),
  xp: integer("xp").notNull().default(0),
  gold: integer("gold").notNull().default(500),
  gems: integer("gems").notNull().default(2800),
  energy: integer("energy").notNull().default(60),
  energyAt: timestamp("energy_at").notNull().defaultNow(),
  arenaTries: integer("arena_tries").notNull().default(5),
  arenaAt: timestamp("arena_at").notNull().defaultNow(),
  arenaRating: integer("arena_rating").notNull().default(1000),
  tickets: integer("tickets").notNull().default(2),
  pity: integer("pity").notNull().default(0),
  legendaryPity: integer("legendary_pity").notNull().default(0),
  totalSummons: integer("total_summons").notNull().default(0),
  freeLegendaryUsed: boolean("free_legendary_used").notNull().default(false),
  passPremium: boolean("pass_premium").notNull().default(false),
  passXp: integer("pass_xp").notNull().default(0),
  passClaims: jsonb("pass_claims").$type<PassClaims>().notNull().default({ free: [], premium: [] }),
  quests: jsonb("quests").$type<QuestState>().notNull().default({ date: "", progress: {}, claimed: [] }),
  adsToday: integer("ads_today").notNull().default(0),
  adsDate: text("ads_date").notNull().default(""),
  skins: jsonb("skins").$type<string[]>().notNull().default([]),
  equipped: jsonb("equipped").$type<Record<string, string>>().notNull().default({}),
  stageProgress: jsonb("stage_progress").$type<Record<string, StageProgressEntry>>().notNull().default({}),
  team: jsonb("team").$type<TeamSlot[]>().notNull().default([]),
  wins: integer("wins").notNull().default(0),
  losses: integer("losses").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const heroes = pgTable(
  "heroes",
  {
    id: serial("id").primaryKey(),
    playerId: text("player_id").notNull(),
    key: text("key").notNull(),
    level: integer("level").notNull().default(1),
    stars: integer("stars").notNull().default(1),
    frags: integer("frags").notNull().default(0),
  },
  (t) => [uniqueIndex("heroes_player_key").on(t.playerId, t.key)]
);

export const arenaBots = pgTable("arena_bots", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  rating: integer("rating").notNull(),
  team: jsonb("team").$type<BotUnit[]>().notNull(),
});

export type PlayerRow = typeof players.$inferSelect;
export type HeroRow = typeof heroes.$inferSelect;
export type BotRow = typeof arenaBots.$inferSelect;
