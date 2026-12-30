// ============================================================
// Lógica de servidor MegaBrawl — estado, progressão e recompensas.
// ============================================================
import { db } from "@/db";
import { players, heroes, arenaBots, PlayerRow, HeroRow, BotRow, QuestState } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import {
  ENERGY_MAX, ENERGY_REGEN_MS, ARENA_TRIES_MAX, ARENA_REGEN_MS,
  DAILY_QUESTS, XP_PER_LEVEL, BOTS, AD_LIMIT, HEROES,
} from "./data";

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

const HERO_NAMES = ["Comandante", "Capitão", "Guardião", "Sentinela", "Ranger", "Titã", "Mestre"];

export async function getOrCreatePlayer(id: string): Promise<PlayerRow> {
  const rows = await db.select().from(players).where(eq(players.id, id)).limit(1);
  if (rows.length > 0) return refreshPlayer(rows[0]);
  const name = `${HERO_NAMES[Math.floor(Math.random() * HERO_NAMES.length)]}#${Math.floor(1000 + Math.random() * 9000)}`;
  const [row] = await db
    .insert(players)
    .values({
      id,
      name,
      team: [
        { key: "rocky", x: 1, y: 0 },
        { key: "boltz", x: 2, y: 1 },
        { key: "broto", x: 0, y: 1 },
      ],
      quests: { date: todayStr(), progress: {}, claimed: [] },
    })
    .returning();
  await db.insert(heroes).values([
    { playerId: id, key: "rocky", level: 3, stars: 1, frags: 0 },
    { playerId: id, key: "boltz", level: 3, stars: 1, frags: 0 },
    { playerId: id, key: "broto", level: 3, stars: 1, frags: 0 },
  ]);
  return refreshPlayer(row);
}

// regen de energia/tentativas + reset diário de missões
export async function refreshPlayer(p: PlayerRow): Promise<PlayerRow> {
  const now = Date.now();
  let changed = false;
  const upd: Partial<PlayerRow> = {};

  const energyElapsed = now - new Date(p.energyAt).getTime();
  if (p.energy < ENERGY_MAX && energyElapsed >= ENERGY_REGEN_MS) {
    const gain = Math.floor(energyElapsed / ENERGY_REGEN_MS);
    const newE = Math.min(ENERGY_MAX, p.energy + gain);
    upd.energy = newE;
    upd.energyAt = newE >= ENERGY_MAX ? new Date() : new Date(new Date(p.energyAt).getTime() + gain * ENERGY_REGEN_MS);
    changed = true;
  } else if (p.energy >= ENERGY_MAX && p.energyAt < new Date(now - ENERGY_REGEN_MS)) {
    upd.energyAt = new Date();
    changed = true;
  }

  const arenaElapsed = now - new Date(p.arenaAt).getTime();
  if (p.arenaTries < ARENA_TRIES_MAX && arenaElapsed >= ARENA_REGEN_MS) {
    const gain = Math.floor(arenaElapsed / ARENA_REGEN_MS);
    const newT = Math.min(ARENA_TRIES_MAX, p.arenaTries + gain);
    upd.arenaTries = newT;
    upd.arenaAt = newT >= ARENA_TRIES_MAX ? new Date() : new Date(new Date(p.arenaAt).getTime() + gain * ARENA_REGEN_MS);
    changed = true;
  }

  if (p.quests.date !== todayStr()) {
    upd.quests = { date: todayStr(), progress: {}, claimed: [] };
    changed = true;
  }
  if (p.adsDate !== todayStr()) {
    upd.adsDate = todayStr();
    upd.adsToday = 0;
    changed = true;
  }

  if (changed) {
    const [row] = await db.update(players).set(upd).where(eq(players.id, p.id)).returning();
    return row;
  }
  return p;
}

export function bumpQuest(q: QuestState, id: string, n = 1): QuestState {
  if (q.claimed.includes(id)) return q;
  const def = DAILY_QUESTS.find((d) => d.id === id);
  if (!def) return q;
  const cur = q.progress[id] ?? 0;
  if (cur >= def.target) return q;
  return { ...q, progress: { ...q.progress, [id]: cur + n } };
}

export async function addXp(p: PlayerRow, amount: number): Promise<{ row: Partial<PlayerRow>; levelsGained: number }> {
  let xp = p.xp + amount;
  let level = p.level;
  let levelsGained = 0;
  const patch: Partial<PlayerRow> = {};
  while (xp >= XP_PER_LEVEL(level)) {
    xp -= XP_PER_LEVEL(level);
    level++;
    levelsGained++;
  }
  if (levelsGained > 0) {
    patch.gems = p.gems + levelsGained * 50;
    patch.energy = Math.min(ENERGY_MAX + 60, p.energy + 30);
  }
  patch.xp = xp;
  patch.level = level;
  return { row: patch, levelsGained };
}

export async function fullState(playerId: string) {
  const p = await getOrCreatePlayer(playerId);
  const hs = await db.select().from(heroes).where(eq(heroes.playerId, playerId));
  const bots = await db.select().from(arenaBots);
  return { player: publicPlayer(p), heroes: hs, bots };
}

export function publicPlayer(p: PlayerRow) {
  return {
    id: p.id, name: p.name, level: p.level, xp: p.xp,
    gold: p.gold, gems: p.gems, energy: p.energy, energyAt: p.energyAt,
    arenaTries: p.arenaTries, arenaAt: p.arenaAt, arenaRating: p.arenaRating,
    tickets: p.tickets, pity: p.pity, legendaryPity: p.legendaryPity,
    passPremium: p.passPremium, passXp: p.passXp, passClaims: p.passClaims,
    quests: p.quests, adsToday: p.adsToday, skins: p.skins, equipped: p.equipped,
    stageProgress: p.stageProgress, team: p.team, wins: p.wins, losses: p.losses,
    totalSummons: p.totalSummons,
  };
}

export async function getHero(playerId: string, key: string): Promise<HeroRow | undefined> {
  const rows = await db.select().from(heroes).where(and(eq(heroes.playerId, playerId), eq(heroes.key, key))).limit(1);
  return rows[0];
}

export async function seedBots() {
  const count = await db.select().from(arenaBots).limit(1) as BotRow[];
  if (count.length > 0) return;
  await db.insert(arenaBots).values(
    BOTS.map((b) => ({ id: b.id, name: b.name, rating: b.rating, team: b.team }))
  );
}

export function randomFrags(n: number, rand: () => number): { key: string; amount: number } {
  // ponderado: heróis de raridade baixa aparecem mais
  const pool: { key: string; w: number }[] = [];
  const rarityW = { common: 40, rare: 30, epic: 20, legendary: 10 } as const;
  for (const h of HEROES) pool.push({ key: h.key, w: rarityW[h.rarity] });
  let total = pool.reduce((a, b) => a + b.w, 0);
  let r = rand() * total;
  let key = pool[0].key;
  for (const p of pool) { r -= p.w; if (r <= 0) { key = p.key; break; } }
  return { key, amount: n };
}

export const AD_REMAINING = (p: PlayerRow) => Math.max(0, AD_LIMIT - p.adsToday);
