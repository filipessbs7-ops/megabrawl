import { db } from "@/db";
import { players, heroes, arenaBots, HeroRow, PlayerRow } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { ok, fail, pid } from "@/game/http";
import { STAGE_MAP, ENERGY_MAX, ARENA_TRIES_MAX, XP_PER_LEVEL } from "@/game/data";
import { simulate, LoadUnit } from "@/game/engine";
import { getOrCreatePlayer, bumpQuest, fullState } from "@/game/server";
import type { QuestState } from "@/db/schema";

interface Rewards {
  gold?: number;
  gems?: number;
  xp?: number;
  tickets?: number;
  frags?: { key: string; amount: number }[];
  ratingDelta?: number;
  stars?: number;
}

function buildOwnTeam(p: PlayerRow, owned: HeroRow[]): LoadUnit[] {
  const map = new Map(owned.map((h) => [h.key, h]));
  return p.team
    .filter((s) => map.has(s.key))
    .slice(0, 5)
    .map((s) => {
      const h = map.get(s.key)!;
      return { key: s.key, level: h.level, stars: h.stars, x: s.x, y: s.y, skin: p.equipped[s.key] };
    });
}

function grantFrags(rand: () => number, r: { fragKey?: string; fragMin?: number; fragMax?: number }) {
  if (!r.fragKey) return [];
  const min = r.fragMin ?? 0, max = r.fragMax ?? min;
  const amount = Math.max(min, Math.round(min + rand() * (max - min)));
  return [{ key: r.fragKey, amount }];
}

function xpCurve(p: PlayerRow, gained: number) {
  let xp = p.xp + gained;
  let level = p.level;
  let levelsGained = 0;
  while (xp >= XP_PER_LEVEL(level)) { xp -= XP_PER_LEVEL(level); level++; levelsGained++; }
  return { xp, level, levelsGained };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const mode = body.mode === "arena" ? "arena" : "campaign";
  const skip = body.skip === true;
  const p = await getOrCreatePlayer(pid(req));
  const owned = await db.select().from(heroes).where(eq(heroes.playerId, p.id));
  const myTeam = buildOwnTeam(p, owned);
  if (myTeam.length === 0) return fail("Monte seu time antes de batalhar!");

  let quests: QuestState = p.quests;
  const rewards: Rewards = {};
  const patch: Partial<PlayerRow> = {};

  if (mode === "campaign") {
    const stage = STAGE_MAP[String(body.stageId ?? "")];
    if (!stage) return fail("Fase inexistente.");
    if (p.energy < stage.energy) return fail("Energia insuficiente!");

    const already = p.stageProgress[stage.id]?.stars ?? 0;

    if (skip) {
      if (already < 1) return fail("Vença a fase uma vez para automar.");
      if (p.tickets < 1) return fail("Sem Tickets de Automação!");
      const rand = Math.random;
      rewards.gold = stage.rewards.gold;
      rewards.xp = stage.rewards.xp;
      rewards.frags = grantFrags(rand, stage.rewards);
      const { xp, level, levelsGained } = xpCurve(p, rewards.xp);
      patch.xp = xp; patch.level = level;
      if (levelsGained > 0) { patch.gems = p.gems + levelsGained * 50; }
      patch.gold = p.gold + rewards.gold;
      patch.energy = p.energy - stage.energy;
      patch.tickets = p.tickets - 1;
      patch.wins = p.wins + 1;
      patch.passXp = p.passXp + 10;
      quests = bumpQuest(quests, "win2");
      if (rewards.frags.length > 0) {
        const fr = rewards.frags[0];
        const row = owned.find((h) => h.key === fr.key);
        if (row) await db.update(heroes).set({ frags: row.frags + fr.amount }).where(eq(heroes.id, row.id));
        else await db.insert(heroes).values({ playerId: p.id, key: fr.key, level: 1, stars: 1, frags: Math.max(0, fr.amount - 0) });
      }
      patch.quests = quests;
      if (p.energy >= ENERGY_MAX) patch.energyAt = new Date();
      await db.update(players).set(patch).where(eq(players.id, p.id));
      const state = await fullState(p.id);
      return ok({ state, skipped: true, rewards, levelsGained });
    }

    // batalha real
    patch.energy = p.energy - stage.energy;
    if (p.energy >= ENERGY_MAX) patch.energyAt = new Date();
    const seed = Math.floor(Math.random() * 2 ** 31);
    const result = simulate(myTeam, stage.enemies, seed);
    const won = result.winner === "A";

    if (won) {
      const first = already === 0;
      let stars = 1;
      if (result.hpFracA >= 0.55) stars++;
      if (result.duration <= 30000) stars++;
      const prev = p.stageProgress[stage.id]?.stars ?? 0;
      rewards.stars = Math.max(stars, prev);
      rewards.gold = stage.rewards.gold;
      rewards.xp = stage.rewards.xp;
      rewards.gems = first ? stage.rewards.gemsFirst : 0;
      rewards.frags = grantFrags(Math.random, stage.rewards);
      const { xp, level, levelsGained } = xpCurve(p, rewards.xp);
      patch.xp = xp; patch.level = level;
      patch.gold = p.gold + rewards.gold;
      patch.gems = p.gems + (rewards.gems ?? 0) + levelsGained * 50;
      patch.wins = p.wins + 1;
      patch.passXp = p.passXp + 20;
      patch.stageProgress = { ...p.stageProgress, [stage.id]: { stars: rewards.stars } };
      quests = bumpQuest(quests, "win2");
      if (rewards.frags.length > 0) {
        const fr = rewards.frags[0];
        const row = owned.find((h) => h.key === fr.key);
        if (row) await db.update(heroes).set({ frags: row.frags + fr.amount }).where(eq(heroes.id, row.id));
        else await db.insert(heroes).values({ playerId: p.id, key: fr.key, level: 1, stars: 1, frags: fr.amount });
      }
      patch.quests = quests;
      await db.update(players).set(patch).where(eq(players.id, p.id));
    } else {
      patch.losses = p.losses + 1;
      patch.passXp = p.passXp + 6;
      patch.quests = quests;
      await db.update(players).set(patch).where(eq(players.id, p.id));
    }
    const state = await fullState(p.id);
    return ok({ state, result, rewards, stageId: stage.id });
  }

  // ---------- ARENA ----------
  const botId = String(body.botId ?? "");
  const [bot] = await db.select().from(arenaBots).where(eq(arenaBots.id, botId)).limit(1);
  if (!bot) return fail("Oponente não encontrado.");
  if (p.arenaTries < 1) return fail("Sem tentativas de arena! Aguarde a recarga.");
  patch.arenaTries = p.arenaTries - 1;
  if (p.arenaTries >= ARENA_TRIES_MAX) patch.arenaAt = new Date();

  const seed = Math.floor(Math.random() * 2 ** 31);
  const result = simulate(myTeam, bot.team as LoadUnit[], seed);
  const won = result.winner === "A";

  const diff = bot.rating - p.arenaRating;
  const delta = won ? Math.max(12, Math.round(22 + diff / 40)) : -Math.max(10, Math.round(16 - diff / 55));
  rewards.ratingDelta = delta;
  patch.arenaRating = Math.max(100, p.arenaRating + delta);
  quests = bumpQuest(quests, "arena1");

  if (won) {
    rewards.gold = 80;
    rewards.xp = 15;
    rewards.gems = 10;
    const { xp, level, levelsGained } = xpCurve(p, 15);
    patch.xp = xp; patch.level = level;
    patch.gold = p.gold + 80;
    patch.gems = p.gems + 10 + levelsGained * 50;
    patch.wins = p.wins + 1;
    patch.passXp = p.passXp + 20;
    quests = bumpQuest(quests, "win2");
  } else {
    patch.losses = p.losses + 1;
    patch.passXp = p.passXp + 8;
    patch.xp = p.xp;
  }
  patch.quests = quests;
  await db.update(players).set(patch).where(eq(players.id, p.id));
  const state = await fullState(p.id);
  return ok({ state, result, rewards, bot: { id: bot.id, name: bot.name, rating: bot.rating } });
}
