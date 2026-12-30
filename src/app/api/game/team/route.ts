import { db } from "@/db";
import { players, heroes, TeamSlot } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ok, fail, pid } from "@/game/http";
import { getOrCreatePlayer, fullState } from "@/game/server";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const slots = Array.isArray(body.slots) ? (body.slots as TeamSlot[]) : [];
  const p = await getOrCreatePlayer(pid(req));

  if (slots.length > 5) return fail("O time tem no máximo 5 heróis.");
  const seen = new Set<string>();
  for (const s of slots) {
    if (seen.has(s.key)) return fail("Herói repetido no time.");
    seen.add(s.key);
    if (s.x < 0 || s.x > 3 || s.y < 0 || s.y > 1) return fail("Posição inválida.");
  }
  const owned = await db.select().from(heroes).where(eq(heroes.playerId, p.id));
  const ownedKeys = new Set(owned.map((h) => h.key));
  for (const s of slots) if (!ownedKeys.has(s.key)) return fail("Você não possui um dos heróis.");
  const clean = slots.map((s) => ({ key: String(s.key), x: s.x | 0, y: s.y | 0 }));
  await db.update(players).set({ team: clean }).where(eq(players.id, p.id));
  const state = await fullState(p.id);
  return ok({ state });
}
