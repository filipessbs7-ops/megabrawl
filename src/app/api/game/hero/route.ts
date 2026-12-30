import { db } from "@/db";
import { heroes, players } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ok, fail, pid } from "@/game/http";
import { STAR_FRAG_COST, levelCap, levelUpCost, SKIN_MAP } from "@/game/data";
import { getOrCreatePlayer, getHero, bumpQuest, fullState } from "@/game/server";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action ?? "");
  const p = await getOrCreatePlayer(pid(req));

  if (action === "levelup" || action === "evolve") {
    const key = String(body.key ?? "");
    const row = await getHero(p.id, key);
    if (!row) return fail("Você não possui este herói.");

    if (action === "levelup") {
      const cap = levelCap(row.stars);
      if (row.level >= cap) return fail(`Nível máximo para ${row.stars}★ atingido. Evolua!`);
      const cost = levelUpCost(row.level);
      if (p.gold < cost) return fail("Ouro insuficiente!");
      const quests = bumpQuest(p.quests, "levelup1");
      await db.update(heroes).set({ level: row.level + 1 }).where(eq(heroes.id, row.id));
      await db.update(players).set({ gold: p.gold - cost, quests }).where(eq(players.id, p.id));
    } else {
      if (row.stars >= 6) return fail("Este herói já está no máximo: 6★!");
      const need = STAR_FRAG_COST[row.stars + 1];
      if (row.frags < need) return fail(`Fragmentos insuficientes (${row.frags}/${need}).`);
      await db.update(heroes).set({ stars: row.stars + 1, frags: row.frags - need }).where(eq(heroes.id, row.id));
    }
    const state = await fullState(p.id);
    return ok({ state });
  }

  if (action === "buySkin") {
    const skinKey = String(body.skinKey ?? "");
    const skin = SKIN_MAP[skinKey];
    if (!skin) return fail("Skin inexistente.");
    if (p.skins.includes(skinKey)) return fail("Você já possui esta skin.");
    if (p.gems < skin.price) return fail("Gemas insuficientes!");
    await db.update(players).set({ gems: p.gems - skin.price, skins: [...p.skins, skinKey], equipped: { ...p.equipped, [skin.heroKey]: skinKey } }).where(eq(players.id, p.id));
    const state = await fullState(p.id);
    return ok({ state, purchased: skinKey });
  }

  if (action === "equipSkin") {
    const heroKey = String(body.heroKey ?? "");
    const skinKey = body.skinKey ? String(body.skinKey) : null;
    const equipped = { ...p.equipped };
    if (skinKey) {
      if (!p.skins.includes(skinKey)) return fail("Você não possui esta skin.");
      equipped[heroKey] = skinKey;
    } else {
      delete equipped[heroKey];
    }
    await db.update(players).set({ equipped }).where(eq(players.id, p.id));
    const state = await fullState(p.id);
    return ok({ state });
  }

  return fail("Ação desconhecida.");
}
