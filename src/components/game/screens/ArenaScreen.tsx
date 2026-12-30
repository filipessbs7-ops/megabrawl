"use client";
import { useMemo, useState } from "react";
import { Trophy, Swords, Zap, Crown, Medal } from "lucide-react";
import { useGame } from "../GameShell";
import { SectionTitle, Modal, BigButton, Bar } from "../ui";
import HeroAvatar from "../HeroAvatar";
import { HERO_MAP, FACTIONS, RARITIES, rankOf, RANKS, ARENA_TRIES_MAX, ARENA_REGEN_MS } from "@/game/data";
import { BattlePayload, BotInfo } from "../client";
import { sfx } from "../sfx";

export default function ArenaScreen() {
  const { state, call, notify, openBattle } = useGame();
  const p = state.player;
  const [target, setTarget] = useState<BotInfo | null>(null);
  const [busy, setBusy] = useState(false);

  const rank = rankOf(p.arenaRating);
  const nextRank = RANKS[RANKS.indexOf(rank) + 1];

  const leaderboard = useMemo(() => {
    const rows = [
      ...state.bots.map((b) => ({ id: b.id, name: b.name, rating: b.rating, me: false })),
      { id: "me", name: p.name, rating: p.arenaRating, me: true },
    ];
    return rows.sort((a, b) => b.rating - a.rating);
  }, [state.bots, p.arenaRating, p.name]);

  const myPos = leaderboard.findIndex((r) => r.me) + 1;

  // oponentes sugeridos: perto do rating
  const suggestions = useMemo(() => {
    return [...state.bots]
      .map((b) => ({ b, d: Math.abs(b.rating - p.arenaRating) }))
      .sort((a, b2) => a.d - b2.d)
      .slice(0, 3)
      .map((x) => x.b);
  }, [state.bots, p.arenaRating]);

  const fight = async (bot: BotInfo) => {
    if (p.arenaTries < 1) { notify("Sem tentativas! Recarga de 1 a cada 30 min.", "error"); return; }
    setBusy(true);
    sfx.click();
    const res = await call<BattlePayload>("battle", { mode: "arena", botId: bot.id });
    setBusy(false);
    if (!res.ok) { notify(res.error ?? "Erro", "error"); return; }
    setTarget(null);
    const { state: _s, ok: _o, ...payload } = res as unknown as Record<string, unknown>;
    openBattle(payload as unknown as BattlePayload);
  };

  return (
    <div className="space-y-5">
      {/* header arena */}
      <div className="toy relative overflow-hidden p-4">
        <div className="absolute inset-0 bg-cover bg-center opacity-35" style={{ backgroundImage: "url(/img/arena-bg.jpg)" }} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#150a33] via-[#150a33cc] to-transparent" />
        <div className="relative z-10 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2"
            style={{ borderColor: rank.color, background: `${rank.color}22`, boxShadow: `0 0 24px ${rank.color}55` }}>
            <Trophy size={30} style={{ color: rank.color }} />
          </div>
          <div className="flex-1">
            <div className="font-display text-2xl font-extrabold text-pop" style={{ color: rank.color }}>{rank.name}</div>
            <div className="text-xs font-black text-white/70">{p.arenaRating} pts • #{myPos} no ranking</div>
            {nextRank && (
              <div className="mt-1.5 max-w-[220px]">
                <Bar value={p.arenaRating - rank.min} max={nextRank.min - rank.min} color={nextRank.color} height={6} />
                <div className="mt-0.5 text-[9px] font-black text-white/45">{nextRank.min - p.arenaRating} pts para {nextRank.name}</div>
              </div>
            )}
          </div>
          <div className="text-right">
            <div className="flex items-center justify-end gap-1 text-xs font-black text-rose-300"><Zap size={13} />{p.arenaTries}/{ARENA_TRIES_MAX}</div>
            <div className="text-[9px] font-bold text-white/45">tentativas<br />+1 / {ARENA_REGEN_MS / 60000} min</div>
          </div>
        </div>
      </div>

      {/* oponentes sugeridos */}
      <div>
        <SectionTitle icon={Swords} title="Desafiantes" sub="escolha sua próxima vítima" color="#fb7185" />
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {suggestions.map((bot) => {
            const diff = bot.rating - p.arenaRating;
            const tag = diff > 120 ? "PERIGOSO" : diff < -120 ? "FÁCIL" : "EQUILIBRADO";
            const tagColor = diff > 120 ? "#fb7185" : diff < -120 ? "#4ade80" : "#fbbf24";
            return (
              <button key={bot.id} onClick={() => { setTarget(bot); sfx.click(); }}
                className="toy toy-press p-3 text-left">
                <div className="flex items-center justify-between">
                  <span className="truncate font-display text-sm font-extrabold">{bot.name}</span>
                  <span className="rounded-full px-1.5 py-0.5 text-[8px] font-black" style={{ background: `${tagColor}22`, color: tagColor }}>{tag}</span>
                </div>
                <div className="mt-0.5 text-[10px] font-black text-white/50">{bot.rating} pts</div>
                <div className="mt-2 flex -space-x-1.5">
                  {bot.team.slice(0, 5).map((u, i) => {
                    const def = HERO_MAP[u.key];
                    return (
                      <span key={i} className="rounded-full border-2 border-[#1a0f3c] bg-[#1a0f3c]" style={{ zIndex: 5 - i }}>
                        <HeroAvatar spec={def.avatar} stars={u.stars} rarityColor={RARITIES[def.rarity].color}
                          factionColor={FACTIONS[def.faction].color} shiny={u.stars >= 5} size={36} />
                      </span>
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* leaderboard */}
      <div>
        <SectionTitle icon={Medal} title="Ranking da Temporada" sub="os deuses do meta moram aqui" color="#fbbf24" />
        <div className="mt-3 space-y-1.5">
          {leaderboard.map((row, i) => {
            const rk = rankOf(row.rating);
            const bot = row.me ? null : state.bots.find((b) => b.id === row.id);
            return (
              <div key={row.id}
                className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2 ${row.me ? "border-amber-300/60 bg-amber-400/10" : "border-white/10 bg-black/25"}`}
                style={row.me ? { boxShadow: "0 0 18px rgba(251,191,36,.18)" } : undefined}>
                <span className={`w-7 text-center font-display text-base font-extrabold ${i === 0 ? "text-amber-300" : i === 1 ? "text-slate-300" : i === 2 ? "text-orange-400" : "text-white/40"}`}>
                  {i + 1}
                </span>
                {i === 0 && <Crown size={15} className="text-amber-300" />}
                <div className="flex-1 min-w-0">
                  <div className={`truncate text-sm font-extrabold ${row.me ? "text-amber-200" : ""}`}>{row.me ? `${row.name} (você)` : row.name}</div>
                  <div className="text-[9px] font-black uppercase" style={{ color: rk.color }}>{rk.name}</div>
                </div>
                <span className="font-display text-sm font-extrabold text-white/80 tabular-nums">{row.rating}</span>
                {bot && (
                  <button onClick={() => setTarget(bot)} className="toy-press rounded-lg bg-rose-400/20 border border-rose-300/40 px-2.5 py-1.5 text-[10px] font-black text-rose-200">
                    LUTAR
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* modal oponente */}
      <Modal open={!!target} onClose={() => setTarget(null)}>
        {target && (
          <div>
            <h3 className="font-display text-xl font-extrabold text-pop">{target.name}</h3>
            <p className="text-[11px] font-bold text-white/50">{target.rating} pts • vitória rende ~{Math.max(12, Math.round(22 + (target.rating - p.arenaRating) / 40))} pts</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {target.team.map((u, i) => {
                const def = HERO_MAP[u.key];
                return (
                  <div key={i} className="flex flex-col items-center rounded-xl border border-white/12 bg-black/30 p-2">
                    <HeroAvatar spec={def.avatar} stars={u.stars} rarityColor={RARITIES[def.rarity].color}
                      factionColor={FACTIONS[def.faction].color} shiny={u.stars >= 5} size={46} />
                    <span className="mt-1 font-display text-[10px] font-bold">{def.name}</span>
                    <span className="text-[9px] font-black text-white/45">{u.stars}★ Nv.{u.level}</span>
                  </div>
                );
              })}
            </div>
            <BigButton color="#fb7185" onClick={() => fight(target)} disabled={busy || p.arenaTries < 1} className="mt-4 w-full">
              <Swords size={16} /> Lutar ({p.arenaTries} tentativas restantes)
            </BigButton>
          </div>
        )}
      </Modal>
    </div>
  );
}
