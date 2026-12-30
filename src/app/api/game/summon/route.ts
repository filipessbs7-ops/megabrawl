import { db } from "@/db";
import { heroes, players } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ok, fail, pid } from "@/game/http";
import { HEROES, RARITIES, SUMMON_COST, SUMMON_COST_10, EPIC_PITY, LEGENDARY_PITY, RarityKey } from "@/game/data";
import { getOrCreatePlayer, bumpQuest, fullState } from "@/game/server";

const BANNER_LEGENDARIES = ["cryomax", "nebula"];

function rollRarity(rand: number, forceEpicPlus: boolean, forceLegendary: boolean): RarityKey {
  if (forceLegendary) return "legendary";
  if (forceEpicPlus) {
    return rand < 0.85 ? "epic" : "legendary";
  }
  const w = RARITIES;
  const total = w.common.weight + w.rare.weight + w.epic.weight + w.legendary.weight;
  let r = rand * total;
  if ((r -= w.common.weight) <= 0) return "common";
  if ((r -= w.rare.weight) <= 0) return "rare";
  if ((r -= w.epic.weight) <= 0) return "epic";
  return "legendary";
}

function heroOf(rarity: RarityKey, rand: number): string {
  let pool = HEROES.filter((h) => h.rarity === rarity).map((h) => h.key);
  if (rarity === "legendary") pool = pool.filter((k) => BANNER_LEGENDARIES.includes(k));
  return pool[Math.floor(rand * pool.length) % pool.length];
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const count = body.count === 10 ? 10 : 1;
  const cost = count === 10 ? SUMMON_COST_10 : SUMMON_COST;
  const p = await getOrCreatePlayer(pid(req));
  if (p.gems < cost) return fail("Gemas insuficientes!");

  const ownedRows = await db.select().from(heroes).where(eq(heroes.playerId, p.id));
  const owned = new Map(ownedRows.map((h) => [h.key, h]));

  const pulls: { key: string; rarity: RarityKey; isNew: boolean; frags: number }[] = [];
  let pity = p.pity;
  let legendaryPity = p.legendaryPity;
  const firstTenBonus = p.totalSummons === 0 && count === 10; // lendário garantido no primeiro 10x

  for (let i = 0; i < count; i++) {
    const lastOfTen = count === 10 && i === 9;
    const forceEpicPlus = pity + 1 >= EPIC_PITY || (lastOfTen && !pulls.some((x) => x.rarity !== "common"));
    const forceLegendary = legendaryPity + 1 >= LEGENDARY_PITY;
    let rarity = rollRarity(Math.random(), forceEpicPlus, forceLegendary);
    if (firstTenBonus && lastOfTen && !pulls.some((x) => x.rarity === "legendary")) rarity = "legendary";
    const key = heroOf(rarity, Math.random());
    const isNew = !owned.has(key);
    const frags = isNew ? 0 : RARITIES[rarity].dupeFrags;
    pulls.push({ key, rarity, isNew, frags });

    if (rarity === "legendary") { legendaryPity = 0; pity = 0; }
    else if (rarity === "epic") { pity = 0; legendaryPity++; }
    else { pity++; legendaryPity++; }

    if (owned.has(key)) {
      const row = owned.get(key)!;
      await db.update(heroes).set({ frags: row.frags + frags }).where(eq(heroes.id, row.id));
      row.frags += frags;
    } else {
      const [row] = await db.insert(heroes).values({ playerId: p.id, key, level: 1, stars: 1, frags: 0 }).returning();
      owned.set(key, row);
    }
  }

  const quests = bumpQuest(p.quests, "summon1", count);
  await db
    .update(players)
    .set({ gems: p.gems - cost, pity, legendaryPity, totalSummons: p.totalSummons + count, quests })
    .where(eq(players.id, p.id));

  const state = await fullState(p.id);
  return ok({ state, pulls });
}
