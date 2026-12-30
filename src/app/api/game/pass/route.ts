import { db } from "@/db";
import { players, heroes } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { ok, fail, pid } from "@/game/http";
import { PASS_PRICE, PASS_TIERS, PASS_XP_PER_TIER, passRewardFor } from "@/game/data";
import { getOrCreatePlayer, fullState } from "@/game/server";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action ?? "");
  const p = await getOrCreatePlayer(pid(req));

  if (action === "unlock") {
    if (p.passPremium) return fail("Passe do Chefe já está ativo!");
    if (p.gems < PASS_PRICE) return fail("Gemas insuficientes!");
    await db.update(players).set({ gems: p.gems - PASS_PRICE, passPremium: true }).where(eq(players.id, p.id));
    const state = await fullState(p.id);
    return ok({ state, unlocked: true });
  }

  if (action === "claim") {
    const tier = Number(body.tier ?? 0);
    const track = body.track === "premium" ? "premium" : "free";
    if (tier < 1 || tier > PASS_TIERS) return fail("Nível inválido.");
    if (track === "premium" && !p.passPremium) return fail("Requer o Passe do Chefe.");
    if (p.passXp < tier * PASS_XP_PER_TIER) return fail("XP do passe insuficiente para este nível.");
    const claimed = p.passClaims[track];
    if (claimed.includes(tier)) return fail("Já coletado.");
    const reward = passRewardFor(track, tier);
    if (!reward) return fail("Nada a coletar aqui.");

    const patch: Record<string, unknown> = {
      passClaims: { ...p.passClaims, [track]: [...claimed, tier] },
    };
    if (reward.gold) patch.gold = p.gold + reward.gold;
    if (reward.gems) patch.gems = p.gems + reward.gems;
    if (reward.tickets) patch.tickets = p.tickets + reward.tickets;
    if (reward.skinKey) {
      if (!p.skins.includes(reward.skinKey)) patch.skins = [...p.skins, reward.skinKey];
    }
    await db.update(players).set(patch).where(eq(players.id, p.id));

    if (reward.heroKey || reward.fragsKey) {
      const key = (reward.heroKey ?? reward.fragsKey)!;
      const [row] = await db.select().from(heroes).where(and(eq(heroes.playerId, p.id), eq(heroes.key, key))).limit(1);
      if (row) {
        if (reward.frags) await db.update(heroes).set({ frags: row.frags + reward.frags }).where(eq(heroes.id, row.id));
      } else {
        await db.insert(heroes).values({ playerId: p.id, key, level: 1, stars: 1, frags: reward.frags ?? 0 });
      }
    }
    const state = await fullState(p.id);
    return ok({ state, tier, track });
  }

  return fail("Ação desconhecida.");
}
