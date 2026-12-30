"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Crown, Lock, Check, Gem, Coins, Ticket, Sparkles, Shirt, Flame } from "lucide-react";
import { useGame } from "../GameShell";
import { SectionTitle, BigButton, Bar } from "../ui";
import HeroAvatar from "../HeroAvatar";
import { PASS_TIERS, PASS_XP_PER_TIER, PASS_PRICE, passRewardFor, SEASON_END, SEASON_NAME, HERO_MAP, FACTIONS, RARITIES } from "@/game/data";
import { sfx } from "../sfx";
import { useEffect } from "react";

function seasonLeft() {
  const left = Math.max(0, SEASON_END - Date.now());
  const d = Math.floor(left / 86400000);
  const h = Math.floor((left % 86400000) / 3600000);
  return `${d}d ${h}h`;
}

export default function PassScreen() {
  const { state, call, notify } = useGame();
  const p = state.player;
  const [, forceTick] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => forceTick((v) => v + 1), 60000);
    return () => clearInterval(iv);
  }, []);

  const tier = Math.min(PASS_TIERS, Math.floor(p.passXp / PASS_XP_PER_TIER));
  const [busyTier, setBusyTier] = useState<string | null>(null);

  const unlock = async () => {
    const res = await call("pass", { action: "unlock" });
    if (res.ok) { sfx.reveal("legendary"); notify("PASSE DO CHEFE ATIVADO! Aurelion é seu AGORA.", "success"); }
    else notify(res.error ?? "Erro", "error");
  };

  const claim = async (t: number, track: "free" | "premium") => {
    const id = `${track}-${t}`;
    setBusyTier(id);
    const res = await call("pass", { action: "claim", tier: t, track });
    setBusyTier(null);
    if (res.ok) { sfx.coin(); notify("Recompensa do passe coletada!", "success"); }
    else notify(res.error ?? "Erro", "error");
  };

  return (
    <div className="space-y-5">
      {/* banner */}
      <div className="toy relative overflow-hidden">
        <div className="absolute inset-0 bg-cover bg-center opacity-50" style={{ backgroundImage: "url(/img/aurelion.jpg)" }} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#150a33f2] via-[#150a33b8] to-[#150a3333]" />
        <div className="relative z-10 p-4 sm:p-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/50 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
            <Flame size={11} /> {SEASON_NAME} • {seasonLeft()} restantes
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-pop">PASSE DO CHEFE</h1>
          <p className="mt-1 max-w-md text-[11px] font-bold text-white/65 leading-snug">
            Herói novo e propositalmente quebrado no nível 1 do passe premium. Jogue grátis e espere até o nível 30 da trilha gratuita — se conseguir sobreviver na Arena até lá.
          </p>
          {!p.passPremium ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <BigButton color="#f59e0b" onClick={unlock} disabled={p.gems < PASS_PRICE} className="pulse-glow" >
                <Crown size={17} /> Ativar Premium — {PASS_PRICE} gemas
              </BigButton>
              <span className="text-[10px] font-bold text-white/45">custa gemas do jogo aqui — na vida real custaria R$49,90</span>
            </div>
          ) : (
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 font-display text-xs font-extrabold uppercase text-[#3b1f05]">
              <Crown size={14} /> Premium ativo
            </span>
          )}
        </div>
      </div>

      {/* progresso */}
      <div className="toy p-3.5">
        <div className="flex items-center justify-between text-xs font-extrabold">
          <span>Nível do Passe <span className="text-amber-300">{tier}/{PASS_TIERS}</span></span>
          <span className="text-white/50">{p.passXp} XP total</span>
        </div>
        <div className="mt-2"><Bar value={p.passXp % PASS_XP_PER_TIER} max={PASS_XP_PER_TIER} color="#fbbf24" height={10} glow /></div>
        <div className="mt-1 text-[10px] font-bold text-white/45">+{PASS_XP_PER_TIER - (p.passXp % PASS_XP_PER_TIER)} XP para o nível {Math.min(PASS_TIERS, tier + 1)} • batalhas e missões dão XP</div>
      </div>

      {/* trilhas */}
      <div className="space-y-2">
        {Array.from({ length: PASS_TIERS }, (_, i) => i + 1).map((t) => {
          const reached = p.passXp >= t * PASS_XP_PER_TIER;
          const free = passRewardFor("free", t);
          const prem = passRewardFor("premium", t);
          const freeClaimed = p.passClaims.free.includes(t);
          const premClaimed = p.passClaims.premium.includes(t);
          const isMilestone = t === 1 || t % 5 === 0 || t === 30;
          return (
            <motion.div key={t} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
              className={`grid grid-cols-[44px_1fr_1fr] items-stretch gap-2`}>
              <div className={`flex items-center justify-center rounded-xl font-display text-sm font-extrabold border-2 ${reached ? "border-amber-300/60 bg-amber-400/15 text-amber-300" : "border-white/10 bg-black/30 text-white/35"}`}>
                {t}
              </div>
              {/* trilha grátis */}
              <TrackCell reward={free} reached={reached} claimed={freeClaimed} locked={false} milestone={isMilestone}
                busy={busyTier === `free-${t}`} onClaim={() => claim(t, "free")} label="Grátis" />
              {/* trilha premium */}
              <TrackCell reward={prem} reached={reached && p.passPremium} claimed={premClaimed} locked={!p.passPremium} milestone={isMilestone}
                busy={busyTier === `premium-${t}`} onClaim={() => claim(t, "premium")} label="Premium" gold />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function TrackCell({ reward, reached, claimed, locked, onClaim, busy, label, gold, milestone }: {
  reward: ReturnType<typeof passRewardFor>; reached: boolean; claimed: boolean; locked: boolean;
  onClaim: () => void; busy: boolean; label: string; gold?: boolean; milestone?: boolean;
}) {
  if (!reward) return <div className="rounded-xl border border-white/8 bg-black/20" />;
  let icon = <Coins size={16} className="text-amber-400" />;
  let text = `${reward.gold}`;
  if (reward.gems) { icon = <Gem size={16} className="text-purple-300" />; text = `${reward.gems}`; }
  if (reward.tickets) { icon = <Ticket size={16} className="text-cyan-300" />; text = `${reward.tickets}`; }
  if (reward.fragsKey) { icon = <Sparkles size={16} className="text-fuchsia-300" />; text = `${reward.frags} frag ${HERO_MAP[reward.fragsKey].name}`; }
  const isHero = !!reward.heroKey;
  const isSkin = !!reward.skinKey;

  return (
    <button disabled={!reached || claimed || locked || busy} onClick={onClaim}
      className={`relative overflow-hidden rounded-xl border-2 p-2 text-left transition-all ${
        claimed ? "border-emerald-400/30 bg-emerald-400/8 opacity-60"
        : locked ? "border-white/8 bg-black/30 opacity-55"
        : reached ? `pulse-glow ${gold ? "border-amber-300/70 bg-amber-400/15" : "border-emerald-300/60 bg-emerald-400/12"}`
        : "border-white/10 bg-black/25"}`}
      style={gold ? { ["--glow" as string]: "rgba(251,191,36,.5)" } : { ["--glow" as string]: "rgba(74,222,128,.4)" }}>
      <span className={`absolute left-1 top-1 text-[7px] font-black uppercase tracking-wider ${gold ? "text-amber-300" : "text-white/40"}`}>{label}</span>
      <div className="flex items-center gap-2 pt-2.5">
        {isHero ? (
          <span className="relative">
            <HeroAvatar spec={HERO_MAP[reward.heroKey!].avatar} stars={1} rarityColor={RARITIES.legendary.color}
              factionColor={FACTIONS.guardian.color} size={36} />
          </span>
        ) : isSkin ? (
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400/20 border border-amber-300/40">
            <Shirt size={17} className="text-amber-300" />
          </span>
        ) : icon}
        <div className="min-w-0 flex-1">
          <div className={`truncate font-display font-extrabold leading-tight ${isHero || isSkin ? "text-xs text-amber-200" : "text-[11px] text-white"}`}>
            {isHero ? `HERÓI: ${HERO_MAP[reward.heroKey!].name}` : isSkin ? "SKIN: Aurelion Imortal" : text}
          </div>
          {milestone && <div className="text-[7.5px] font-black uppercase text-white/35">marco da temporada</div>}
        </div>
        {claimed ? <Check size={14} className="text-emerald-300" /> : locked ? <Lock size={13} className="text-white/30" /> : reached ? (
          <span className={`rounded-md px-1.5 py-0.5 text-[8px] font-black uppercase ${gold ? "bg-amber-400 text-[#3b1f05]" : "bg-emerald-400 text-[#052e16]"}`}>Pegar</span>
        ) : null}
      </div>
    </button>
  );
}
