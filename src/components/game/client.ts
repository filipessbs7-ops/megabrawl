// Cliente de API + tipos compartilhados do MegaBrawl (browser).
import type { TeamSlot, PassClaims, QuestState, BotUnit } from "@/db/schema";
import type { BattleResult } from "@/game/engine";

export interface PublicPlayer {
  id: string; name: string; level: number; xp: number;
  gold: number; gems: number; energy: number; energyAt: string;
  arenaTries: number; arenaAt: string; arenaRating: number;
  tickets: number; pity: number; legendaryPity: number;
  passPremium: boolean; passXp: number; passClaims: PassClaims;
  quests: QuestState; adsToday: number; skins: string[];
  equipped: Record<string, string>;
  stageProgress: Record<string, { stars: number }>;
  team: TeamSlot[]; wins: number; losses: number; totalSummons: number;
}

export interface OwnedHero {
  id: number; playerId: string; key: string; level: number; stars: number; frags: number;
}

export interface BotInfo { id: string; name: string; rating: number; team: BotUnit[] }

export interface GameState {
  player: PublicPlayer;
  heroes: OwnedHero[];
  bots: BotInfo[];
}

export interface BattleRewards {
  gold?: number; gems?: number; xp?: number; tickets?: number;
  frags?: { key: string; amount: number }[];
  ratingDelta?: number; stars?: number;
}

export interface BattlePayload {
  result: BattleResult;
  rewards: BattleRewards;
  bot?: { id: string; name: string; rating: number };
  stageId?: string;
}

export function getPlayerId(): string {
  if (typeof window === "undefined") return "anon";
  let id = localStorage.getItem("megabrawl_pid");
  if (!id) {
    id = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `p${Date.now()}${Math.floor(Math.random() * 1e6)}`;
    localStorage.setItem("megabrawl_pid", id);
  }
  return id;
}

export async function api<T = Record<string, unknown>>(
  path: string,
  body?: Record<string, unknown>
): Promise<T & { ok: boolean; error?: string; state?: GameState }> {
  const res = await fetch(`/api/game/${path}`, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", "x-player-id": getPlayerId() },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({ ok: false, error: `Erro ${res.status}` }));
  return data as T & { ok: boolean; error?: string; state?: GameState };
}
