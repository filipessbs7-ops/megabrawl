import { pid, ok } from "@/game/http";
import { fullState, seedBots } from "@/game/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  await seedBots();
  const state = await fullState(pid(req));
  return ok({ state });
}
