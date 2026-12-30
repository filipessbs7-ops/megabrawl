"use client";
import { motion } from "framer-motion";
import { Swords, Crown, Sparkles, CheckCircle2, ChevronRight, Flame, Users, Trophy, Clock, Gem, Coins, Ticket, Star } from "lucide-react";
import { useGame } from "../GameShell";
import { SectionTitle, BigButton, Bar, FactionIcons } from "../ui";
import { DAILY_QUESTS, PASS_XP_PER_TIER, PASS_TIERS, rankOf, SEASON_END, SEASON_NAME, HERO_MAP, FACTIONS } from "@/game/data";
import { sfx } from "../sfx";
import { useEffect, useState } from "react";

function useCountdown(target: number) {
  const [left, setLeft] = useState(target - Date.now());
  useEffect(() => {
    const iv = setInterval(() => setLeft(Math.max(0, target - Date.now())), 30000);
    return () => clearInterval(iv);
  }, [target]);
  const d = Math.floor(left / 86400000);
  const h = Math.floor((left % 86400000) / 3600000);
  return `${d}d ${h}h`;
}

export default function HubScreen() {
  const { state, setTab, notify, call } = useGame();
  const p = state.player;
  const seasonLeft = useCountdown(SEASON_END);
  const rank = rankOf(p.arenaRating);
  const hasAurelion = state.heroes.some((h) => h.key === "aurelion");
  const passTier = Math.min(PASS_TIERS, Math.floor(p.passXp / PASS_XP_PER_TIER));
  const questsDone = DAILY_QUESTS.filter((q) => p.quests.claimed.includes(q.id)).length;
  const [claiming, setClaiming] = useState<string | null>(null);

  const claimQuest = async (id: string) => {
    setClaiming(id);
    const res = await call("quests", { questId: id });
    setClaiming(null);
    if (res.ok) { sfx.coin(); notify("Recompensa coletada!", "success"); }
    else notify(res.error ?? "Erro", "error");
  };

  return (
    <div className="space-y-5">
      {/* banner temporada */}
      <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="relative overflow-hidden rounded-3xl border-2 border-amber-400/50"
        style={{ boxShadow: "0 8px 0 rgba(0,0,0,.35), 0 0 40px rgba(251,191,36,.18)" }}>
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url(/img/aurelion.jpg)" }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(100deg, rgba(13,6,32,.95) 25%, rgba(13,6,32,.55) 60%, rgba(13,6,32,.15))" }} />
        <div className="relative z-10 p-4 sm:p-6 max-w-[70%]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/50 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300 pulse-glow" style={{ ["--glow" as string]: "rgba(251,191,36,.6)" }}>
            <Flame size={11} /> {SEASON_NAME} • termina em {seasonLeft}
          </span>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold leading-[1.05] text-pop">
            AURELION chegou<br />para <span className="text-amber-300">DOMINAR</span> a Arena!
          </h1>
          <p className="mt-1.5 text-[11px] sm:text-xs font-bold text-white/65 leading-snug">
            O Dragão do Amanhecer esculacha o meta atual. Desbloqueie no nível 1 do <span className="text-amber-300">Passe do Chefe</span>.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {!hasAurelion ? (
              <BigButton color="#f59e0b" onClick={() => setTab("pass")} className="!px-4 !py-2 !text-sm">
                <Crown size={16} /> Garantir agora
              </BigButton>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400/20 border border-emerald-300/50 px-3 py-2 text-xs font-black text-emerald-300">
                <CheckCircle2 size={14} /> Aurelion é seu!
              </span>
            )}
          </div>
        </div>
      </motion.div>

      {/* CTA batalhar */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => setTab("map")} className="toy toy-press relative overflow-hidden p-4 text-left">
          <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url(/img/city-bg.jpg)" }} />
          <div className="relative z-10">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400/20 border border-sky-300/40"><Swords size={20} className="text-sky-300" /></span>
            <div className="mt-2 font-display text-lg font-extrabold text-pop">Campanha</div>
            <div className="text-[10px] font-bold text-white/55">Defenda Neon City fase a fase</div>
          </div>
        </button>
        <button onClick={() => setTab("arena")} className="toy toy-press relative overflow-hidden p-4 text-left">
          <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url(/img/arena-bg.jpg)" }} />
          <div className="relative z-10">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-400/20 border border-rose-300/40"><Trophy size={20} className="text-rose-300" /></span>
            <div className="mt-2 font-display text-lg font-extrabold text-pop">Arena Ranqueada</div>
            <div className="text-[10px] font-bold text-white/55">
              <span style={{ color: rank.color }}>{rank.name}</span> • {p.arenaRating} pts
            </div>
          </div>
        </button>
      </div>

      {/* passe resumo */}
      <button onClick={() => setTab("pass")} className="toy toy-press flex w-full items-center gap-3 p-3.5 text-left">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/20 border border-amber-300/40">
          <Crown size={20} className="text-amber-300" />
        </span>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <span className="font-display text-sm font-extrabold">Passe do Chefe</span>
            <span className="text-[10px] font-black text-amber-300">NÍVEL {passTier}/{PASS_TIERS}</span>
          </div>
          <div className="mt-1.5"><Bar value={p.passXp % PASS_XP_PER_TIER} max={PASS_XP_PER_TIER} color="#fbbf24" height={7} glow /></div>
        </div>
        {!p.passPremium && (
          <span className="rounded-lg bg-amber-400 px-2 py-1 font-display text-[10px] font-extrabold uppercase text-[#3b1f05]">Premium</span>
        )}
        <ChevronRight size={16} className="text-white/40" />
      </button>

      {/* missões diárias */}
      <div>
        <SectionTitle icon={CheckCircle2} title="Missões Diárias" sub={`${questsDone}/${DAILY_QUESTS.length} coletadas • renovam à meia-noite`} color="#4ade80" />
        <div className="mt-3 space-y-2">
          {DAILY_QUESTS.map((q) => {
            const prog = p.quests.progress[q.id] ?? 0;
            const done = prog >= q.target;
            const claimed = p.quests.claimed.includes(q.id);
            return (
              <div key={q.id} className="toy flex items-center gap-3 p-3">
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-sm font-extrabold ${claimed ? "text-white/35 line-through" : ""}`}>{q.name}</span>
                    <span className="text-[10px] font-black text-white/50 tabular-nums">{Math.min(prog, q.target)}/{q.target}</span>
                  </div>
                  <div className="mt-1.5"><Bar value={prog} max={q.target} color={claimed ? "#64748b" : "#4ade80"} height={6} glow={done && !claimed} /></div>
                  <div className="mt-1 flex gap-2 text-[10px] font-bold text-white/50">
                    {q.reward.gems && <span className="flex items-center gap-0.5"><Gem size={10} className="text-purple-300" />{q.reward.gems}</span>}
                    {q.reward.gold && <span className="flex items-center gap-0.5"><Coins size={10} className="text-amber-400" />{q.reward.gold}</span>}
                    {q.reward.tickets && <span className="flex items-center gap-0.5"><Ticket size={10} className="text-cyan-300" />{q.reward.tickets}</span>}
                    <span className="flex items-center gap-0.5"><Crown size={10} className="text-amber-300" />{q.reward.passXp} XP passe</span>
                  </div>
                </div>
                <button disabled={!done || claimed || claiming === q.id} onClick={() => claimQuest(q.id)}
                  className={`toy-press rounded-xl px-3.5 py-2 font-display text-xs font-extrabold uppercase ${claimed ? "bg-white/8 text-white/30" : done ? "bg-emerald-400 text-[#052e16] pulse-glow" : "bg-white/10 text-white/35"}`}
                  style={done && !claimed ? { ["--glow" as string]: "rgba(74,222,128,.6)" } : undefined}>
                  {claimed ? "Feito" : "Coletar"}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* teaser invocar */}
      <button onClick={() => setTab("summon")} className="toy toy-press relative w-full overflow-hidden p-4 text-left">
        <div className="absolute inset-0 bg-cover bg-center opacity-45" style={{ backgroundImage: "url(/img/portal.jpg)" }} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#150a33f2] via-[#150a3399] to-transparent" />
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-400/25 border border-purple-300/40 anim-floaty">
            <Sparkles size={24} className="text-purple-300" />
          </span>
          <div className="flex-1">
            <div className="font-display text-lg font-extrabold text-pop">Portal de Invocação</div>
            <div className="text-[11px] font-bold text-white/60">Lendário a cada 100 invocações garantido!</div>
          </div>
          <ChevronRight size={18} className="text-purple-300" />
        </div>
      </button>

      {/* esquadrão atual */}
      <div>
        <SectionTitle icon={Users} title="Seu Esquadrão" sub={`${state.heroes.length} heróis coletados`} color="#38bdf8" />
        <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
          {p.team.map((slot) => {
            const def = HERO_MAP[slot.key];
            const owned = state.heroes.find((h) => h.key === slot.key);
            if (!def || !owned) return null;
            const FacIcon = FactionIcons[def.faction];
            return (
              <button key={slot.key} onClick={() => setTab("team")} className="toy toy-press flex min-w-[86px] flex-col items-center gap-1 p-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: `${FACTIONS[def.faction].color}22` }}>
                  <FacIcon size={18} style={{ color: FACTIONS[def.faction].color }} />
                </span>
                <span className="font-display text-xs font-bold">{def.name}</span>
                <span className="flex items-center gap-0.5 text-[9px] font-black text-amber-300">
                  <Star size={9} className="fill-amber-400 text-amber-400" />{owned.stars}★ Nv.{owned.level}
                </span>
              </button>
            );
          })}
          <button onClick={() => setTab("team")} className="toy toy-press flex min-w-[86px] items-center justify-center border-dashed text-white/40 text-xs font-bold">
            Editar time
          </button>
        </div>
        <div className="mt-1 text-[10px] font-bold text-white/30">
          Dica: sinergias de facção decidem partidas — 2+ da mesma facção ativa bônus.
        </div>
      </div>
    </div>
  );
}
