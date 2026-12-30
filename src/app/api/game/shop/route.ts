import { db } from "@/db";
import { players, heroes } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { ok, fail, pid } from "@/game/http";
import { SHOP_OFFERS, ENERGY_MAX } from "@/game/data";
import { getOrCreatePlayer, fullState, randomFrags } from "@/game/server";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const offerId = String(body.offerId ?? "");
  const offer = SHOP_OFFERS.find((o) => o.id === offerId);
  const p = await getOrCreatePlayer(pid(req));
  if (!offer) return fail("Oferta inexistente.");
  if (p.gems < offer.priceGems) return fail("Gemas insuficientes!");

  const patch: Record<string, unknown> = { gems: p.gems - offer.priceGems };
  const loot: { key?: string; amount: number; kind: string }[] = [];

  if (offerId === "chest_small" || offerId === "chest_big") {
    const rolls = offerId === "chest_small" ? 3 : 10;
    for (let i = 0; i < rolls; i++) {
      const n = offerId === "chest_small" ? 5 + Math.floor(Math.random() * 4) : 7 + Math.floor(Math.random() * 4);
      const f = randomFrags(n, Math.random);
      loot.push({ key: f.key, amount: f.amount, kind: "frags" });
      const [row] = await db.select().from(heroes).where(and(eq(heroes.playerId, p.id), eq(heroes.key, f.key))).limit(1);
      if (row) await db.update(heroes).set({ frags: row.frags + f.amount }).where(eq(heroes.id, row.id));
      else await db.insert(heroes).values({ playerId: p.id, key: f.key, level: 1, stars: 1, frags: f.amount });
    }
    if (offerId === "chest_big") {
      patch.tickets = p.tickets + 5;
      loot.push({ amount: 5, kind: "tickets" });
    }
  } else if (offerId === "energy_refill") {
    patch.energy = Math.min(ENERGY_MAX + 60, p.energy + 60);
    patch.energyAt = new Date();
    loot.push({ amount: 60, kind: "energy" });
  } else if (offerId === "tickets5") {
    patch.tickets = p.tickets + 5;
    loot.push({ amount: 5, kind: "tickets" });
  } else if (offerId === "gold_pack") {
    patch.gold = p.gold + 1500;
    loot.push({ amount: 1500, kind: "gold" });
  }

  await db.update(players).set(patch).where(eq(players.id, p.id));
  const state = await fullState(p.id);
  return ok({ state, loot, offer: offer.name });
}
