import { db } from "@/db";
import { players } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ok, fail, pid } from "@/game/http";
import { AD_ENERGY, AD_LIMIT, ENERGY_MAX } from "@/game/data";
import { getOrCreatePlayer, bumpQuest, fullState, todayStr } from "@/game/server";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action ?? "ad");
  const p = await getOrCreatePlayer(pid(req));

  if (action === "ad") {
    const adsToday = p.adsDate === todayStr() ? p.adsToday : 0;
    if (adsToday >= AD_LIMIT) return fail("Limite diário de anúncios atingido.");
    const quests = bumpQuest(p.quests, "ad3");
    await db.update(players).set({
      energy: Math.min(ENERGY_MAX, p.energy + AD_ENERGY),
      adsToday: adsToday + 1,
      adsDate: todayStr(),
      quests,
    }).where(eq(players.id, p.id));
    const state = await fullState(p.id);
    return ok({ state, gained: AD_ENERGY, remaining: AD_LIMIT - adsToday - 1 });
  }

  return fail("Ação desconhecida.");
}
