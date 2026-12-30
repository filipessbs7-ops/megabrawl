import { db } from "@/db";
import { players } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ok, fail, pid } from "@/game/http";
import { DAILY_QUESTS, ENERGY_MAX } from "@/game/data";
import { getOrCreatePlayer, fullState } from "@/game/server";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const questId = String(body.questId ?? "");
  const p = await getOrCreatePlayer(pid(req));
  const def = DAILY_QUESTS.find((d) => d.id === questId);
  if (!def) return fail("Missão inexistente.");
  const q = p.quests;
  if (q.claimed.includes(questId)) return fail("Recompensa já coletada.");
  if ((q.progress[questId] ?? 0) < def.target) return fail("Missão ainda não concluída.");

  const r = def.reward;
  await db.update(players).set({
    gems: p.gems + (r.gems ?? 0),
    gold: p.gold + (r.gold ?? 0),
    tickets: p.tickets + (r.tickets ?? 0),
    passXp: p.passXp + r.passXp,
    energy: Math.min(ENERGY_MAX + 60, p.energy + (r.gold ? 0 : 0)),
    quests: { ...q, claimed: [...q.claimed, questId] },
  }).where(eq(players.id, p.id));
  const state = await fullState(p.id);
  return ok({ state, claimed: questId });
}
