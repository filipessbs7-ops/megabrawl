"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Swords, Star, Zap, Ticket, Lock, ChevronRight, Coins, Gem, Sparkles, Map as MapIcon, FastForward } from "lucide-react";
import { useGame } from "../GameShell";
import { SectionTitle, Modal, BigButton } from "../ui";
import HeroAvatar from "../HeroAvatar";
import { STAGES, HERO_MAP, FACTIONS, RARITIES, StageDef } from "@/game/data";
import { BattlePayload } from "../client";
import { sfx } from "../sfx";

export default function MapScreen() {
  const { state, call, notify, openBattle } = useGame();
  const p = state.player;
  const [selected, setSelected] = useState<StageDef | null>(null);
  const [busy, setBusy] = useState(false);

  const completedStars = (id: string) => p.stageProgress[id]?.stars ?? 0;
  const isUnlocked = (stage: StageDef) => stage.index === 1 || completedStars(STAGES[stage.index - 2].id) > 0;

  const startBattle = async (stage: StageDef) => {
    if (p.energy < stage.energy) { notify("Energia insuficiente! Toque no + da barra de energia.", "error"); return; }
    if (p.team.length === 0) { notify("Monte seu time primeiro!", "error"); return; }
    setBusy(true);
    sfx.click();
    const res = await call<BattlePayload>("battle", { mode: "campaign", stageId: stage.id });
    setBusy(false);
    if (!res.ok) { notify(res.error ?? "Erro", "error"); return; }
    setSelected(null);
    const { state: _s, ok: _o, ...payload } = res as unknown as Record<string, unknown>;
    openBattle(payload as unknown as BattlePayload);
  };

  const skipBattle = async (stage: StageDef) => {
    setBusy(true);
    const res = await call<{ rewards: { gold?: number; xp?: number; frags?: { key: string; amount: number }[] } }>("battle", { mode: "campaign", stageId: stage.id, skip: true });
    setBusy(false);
    if (!res.ok) { notify(res.error ?? "Erro", "error"); return; }
    sfx.coin();
    const rw = (res as unknown as { rewards: { gold?: number; frags?: { key: string; amount: number }[] } }).rewards;
    notify(`Automado! +${rw.gold} ouro${rw.frags?.length ? ` • +${rw.frags[0].amount} frag de ${HERO_MAP[rw.frags[0].key].name}` : ""}`, "success");
    setSelected(null);
  };

  const zones = [...new Set(STAGES.map((s) => s.zone))];

  return (
    <div className="space-y-5">
      <SectionTitle icon={MapIcon} title="Campanha: Neon City" sub={`Energia custa por batalha • vitórias 3★ rendem mais`} color="#f59e0b" />

      {zones.map((zone) => {
        const zoneStages = STAGES.filter((s) => s.zone === zone);
        const color = zoneStages[0].zoneColor;
        return (
          <div key={zone}>
            <div className="mb-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: color, boxShadow: `0 0 10px ${color}` }} />
              <h3 className="font-display text-base font-extrabold text-pop uppercase tracking-wide" style={{ color }}>{zone}</h3>
              <span className="flex-1 border-t border-dashed border-white/15" />
            </div>
            <div className="space-y-2">
              {zoneStages.map((stage) => {
                const stars = completedStars(stage.id);
                const unlocked = isUnlocked(stage);
                const done = stars > 0;
                return (
                  <motion.button key={stage.id} whileTap={unlocked ? { scale: 0.98 } : {}}
                    onClick={() => { if (!unlocked) { notify("Complete a fase anterior primeiro!", "error"); return; } setSelected(stage); sfx.click(); }}
                    className={`toy flex w-full items-center gap-3 p-3 text-left ${!unlocked ? "opacity-45 saturate-50" : ""}`}
                    style={done ? {} : { borderColor: `${color}55` }}>
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl font-display text-lg font-extrabold"
                      style={{ background: unlocked ? `${color}25` : "rgba(255,255,255,.06)", color: unlocked ? color : "rgba(255,255,255,.3)", border: `1px solid ${unlocked ? color + "55" : "transparent"}` }}>
                      {unlocked ? stage.index : <Lock size={16} />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="truncate font-display text-sm font-extrabold">{stage.name}</div>
                      <div className="flex items-center gap-2">
                        <span className="flex">
                          {[1, 2, 3].map((i) => <Star key={i} size={12} className={i <= stars ? "fill-amber-400 text-amber-400" : "text-white/20 fill-white/10"} />)}
                        </span>
                        <span className="flex items-center gap-0.5 text-[10px] font-black text-emerald-300"><Zap size={10} />{stage.energy}</span>
                        {stage.rewards.fragKey && (
                          <span className="text-[9px] font-bold text-purple-300/80">dropa frag: {HERO_MAP[stage.rewards.fragKey].name}</span>
                        )}
                      </div>
                    </div>
                    {/* preview inimigos */}
                    <div className="flex -space-x-2">
                      {stage.enemies.slice(0, 3).map((e, i) => {
                        const def = HERO_MAP[e.key];
                        return (
                          <span key={i} className="rounded-full border-2 border-[#1a0f3c] bg-[#1a0f3c]" style={{ zIndex: 3 - i }}>
                            <HeroAvatar spec={def.avatar} stars={e.stars} rarityColor={RARITIES[def.rarity].color} factionColor={FACTIONS[def.faction].color} size={34} />
                          </span>
                        );
                      })}
                    </div>
                    <ChevronRight size={16} className="text-white/30" />
                  </motion.button>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* modal da fase */}
      <Modal open={!!selected} onClose={() => setSelected(null)}>
        {selected && (
          <div>
            <h3 className="font-display text-xl font-extrabold text-pop">{selected.index}. {selected.name}</h3>
            <p className="text-[11px] font-bold text-white/50">{selected.zone}</p>

            <div className="mt-3 flex justify-center gap-2">
              {selected.enemies.map((e, i) => {
                const def = HERO_MAP[e.key];
                return (
                  <div key={i} className="flex flex-col items-center rounded-xl border border-white/12 bg-black/30 p-2">
                    <HeroAvatar spec={def.avatar} stars={e.stars} rarityColor={RARITIES[def.rarity].color} factionColor={FACTIONS[def.faction].color} size={48} />
                    <span className="mt-1 font-display text-[10px] font-bold">{def.name}</span>
                    <span className="text-[9px] font-black text-white/45">{e.stars}★ Nv.{e.level}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
              <div className="rounded-lg bg-black/30 border border-white/10 p-2"><Coins size={12} className="mx-auto text-amber-400" />{selected.rewards.gold} ouro</div>
              <div className="rounded-lg bg-black/30 border border-white/10 p-2"><Sparkles size={12} className="mx-auto text-sky-300" />{selected.rewards.xp} XP</div>
              <div className="rounded-lg bg-black/30 border border-white/10 p-2"><Gem size={12} className="mx-auto text-purple-300" />{completedStars(selected.id) === 0 ? `+${selected.rewards.gemsFirst} 1ª vez` : "—"}</div>
            </div>
            {selected.rewards.fragKey && (
              <div className="mt-1.5 rounded-lg bg-purple-400/10 border border-purple-300/30 p-2 text-center text-[10px] font-bold text-purple-200">
                Drop: {selected.rewards.fragMin}–{selected.rewards.fragMax} fragmentos de {HERO_MAP[selected.rewards.fragKey].name} por vitória
              </div>
            )}
            <div className="mt-2 text-center text-[10px] font-bold text-white/40">
              ★ vitória • ★ terminar com +55% HP • ★ vencer em menos de 30s
            </div>

            <div className="mt-4 space-y-2">
              <BigButton color="#f59e0b" onClick={() => startBattle(selected)} disabled={busy || p.energy < selected.energy} className="w-full">
                <Swords size={16} /> Batalhar — {selected.energy} energia
              </BigButton>
              {completedStars(selected.id) > 0 && (
                <BigButton color="#38bdf8" onClick={() => skipBattle(selected)} disabled={busy || p.tickets < 1 || p.energy < selected.energy} className="w-full !py-2.5 !text-xs">
                  <FastForward size={14} /> Automar (1 <Ticket size={11} className="inline" /> + {selected.energy} energia) — você tem {p.tickets}
                </BigButton>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
