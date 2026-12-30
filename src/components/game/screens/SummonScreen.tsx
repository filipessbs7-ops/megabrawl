"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Gem, Star, Percent, RotateCcw } from "lucide-react";
import { useGame } from "../GameShell";
import { BigButton, StarRow, FactionBadge } from "../ui";
import HeroAvatar from "../HeroAvatar";
import { HERO_MAP, FACTIONS, RARITIES, SUMMON_COST, SUMMON_COST_10, EPIC_PITY, LEGENDARY_PITY, RarityKey } from "@/game/data";
import { sfx } from "../sfx";

interface Pull { key: string; rarity: RarityKey; isNew: boolean; frags: number }

export default function SummonScreen() {
  const { state, call, notify } = useGame();
  const p = state.player;
  const [phase, setPhase] = useState<"idle" | "charging" | "revealing">("idle");
  const [pulls, setPulls] = useState<Pull[]>([]);
  const [revealed, setRevealed] = useState(0);

  const summon = async (count: 1 | 10) => {
    const cost = count === 10 ? SUMMON_COST_10 : SUMMON_COST;
    if (p.gems < cost) { notify("Gemas insuficientes! Complete missões e vença batalhas.", "error"); return; }
    setPhase("charging");
    sfx.summon();
    const res = await call<{ pulls: Pull[] }>("summon", { count });
    if (!res.ok) { notify(res.error ?? "Erro", "error"); setPhase("idle"); return; }
    const list = (res as unknown as { pulls: Pull[] }).pulls ?? [];
    // ordena para o clímax: raridades maiores por último
    const rank: Record<RarityKey, number> = { common: 0, rare: 1, epic: 2, legendary: 3 };
    list.sort((a, b) => rank[a.rarity] - rank[b.rarity]);
    setPulls(list);
    setRevealed(0);
    setTimeout(() => {
      setPhase("revealing");
      revealNext(list, 0);
    }, 1200);
  };

  const revealNext = (list: Pull[], i: number) => {
    if (i >= list.length) return;
    setRevealed(i + 1);
    sfx.reveal(list[i].rarity);
    setTimeout(() => revealNext(list, i + 1), list[i].rarity === "legendary" ? 900 : list[i].rarity === "epic" ? 550 : 260);
  };

  const reset = () => { setPhase("idle"); setPulls([]); setRevealed(0); };

  const best = pulls.length > 0 ? Math.max(...pulls.map((x) => ({ common: 0, rare: 1, epic: 2, legendary: 3 } as Record<RarityKey, number>)[x.rarity])) : 0;

  return (
    <div className="space-y-5">
      {/* palco do portal */}
      <div className="toy relative overflow-hidden">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url(/img/portal.jpg)" }} />
        <div className="absolute inset-0 bg-[#0d0620]/55" />
        <motion.div className="absolute inset-0 summon-beam opacity-40"
          style={{ position: "absolute", left: "50%", top: "50%", width: "160%", paddingBottom: "160%", transform: "translate(-50%,-50%)" }} />
        <div className="relative z-10 flex flex-col items-center px-4 py-8 text-center">
          <motion.h1 animate={phase === "charging" ? { scale: [1, 1.06, 1] } : {}} transition={{ repeat: phase === "charging" ? Infinity : 0, duration: 0.5 }}
            className="font-display text-3xl font-extrabold text-pop">
            PORTAL DE INVOCAÇÃO
          </motion.h1>
          <p className="mt-1 max-w-sm text-xs font-bold text-white/65">
            Heróis novinhos, duplicatas viram <span className="text-purple-300">Fragmentos de Evolução</span>. É aqui que o vício começa.
          </p>

          {/* indicadores de pity */}
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-[10px] font-black">
            <span className="rounded-full bg-black/50 border border-purple-300/40 px-2.5 py-1 text-purple-200">
              Épico+ garantido em {Math.max(1, EPIC_PITY - p.pity)}
            </span>
            <span className="rounded-full bg-black/50 border border-amber-300/40 px-2.5 py-1 text-amber-200">
              Lendário garantido em {Math.max(1, LEGENDARY_PITY - p.legendaryPity)}
            </span>
          </div>

          {/* botões */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3 w-full max-w-sm">
            <BigButton color="#8b5cf6" onClick={() => summon(1)} disabled={phase !== "idle" || p.gems < SUMMON_COST} className="flex-1">
              <Gem size={16} /> Invocar x1 — {SUMMON_COST}
            </BigButton>
            <BigButton color="#d946ef" onClick={() => summon(10)} disabled={phase !== "idle" || p.gems < SUMMON_COST_10} className="flex-1 pulse-glow" >
              <Sparkles size={16} /> Invocar x10 — {SUMMON_COST_10}
            </BigButton>
          </div>
          <p className="mt-2 text-[10px] font-bold text-white/45">10x garante Raro ou melhor • 1ª dezena tem LENDÁRIO garantido</p>
        </div>
      </div>

      {/* taxas */}
      <div className="toy flex items-center justify-around gap-1 p-3 text-center">
        {(Object.keys(RARITIES) as RarityKey[]).map((rk) => (
          <div key={rk}>
            <div className="font-display text-sm font-extrabold" style={{ color: RARITIES[rk].color }}>{RARITIES[rk].weight}%</div>
            <div className="text-[9px] font-black uppercase text-white/45">{RARITIES[rk].name}</div>
            <div className="text-[8.5px] font-bold text-white/30">dupe = {RARITIES[rk].dupeFrags} frag</div>
          </div>
        ))}
        <div className="flex items-center gap-1 text-white/30"><Percent size={12} /></div>
      </div>

      {/* overlay de revelação */}
      <AnimatePresence>
        {phase !== "idle" && (
          <motion.div className="fixed inset-0 z-50 flex flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ background: "radial-gradient(100% 80% at 50% 30%, #2a1656ea, #07030fe8)" }}>
            <div className="flex-1 overflow-y-auto p-4 pt-10">
              {phase === "charging" && (
                <div className="flex h-full flex-col items-center justify-center gap-5">
                  <motion.div animate={{ rotate: 360, scale: [1, 1.2, 1] }} transition={{ rotate: { repeat: Infinity, duration: 1.2, ease: "linear" }, scale: { repeat: Infinity, duration: 0.6 } }}
                    className="flex h-24 w-24 items-center justify-center rounded-full"
                    style={{ background: "conic-gradient(#8b5cf6,#d946ef,#fbbf24,#22d3ee,#8b5cf6)", boxShadow: "0 0 60px rgba(217,70,239,.7)" }}>
                    <span className="h-16 w-16 rounded-full bg-[#0d0620]" />
                  </motion.div>
                  <p className="font-display text-lg font-extrabold text-pop animate-pulse">Abrindo fenda dimensional...</p>
                </div>
              )}

              {phase === "revealing" && (
                <div className="mx-auto w-full max-w-2xl">
                  <h2 className="mb-4 text-center font-display text-2xl font-extrabold text-pop">
                    {best >= 3 ? "LENDÁRIO!!!" : best === 2 ? "ÉPICO!" : "RESULTADO"}
                  </h2>
                  <div className={`grid gap-3 ${pulls.length > 1 ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-1 max-w-[200px] mx-auto"}`}>
                    {pulls.map((pl, i) => {
                      const def = HERO_MAP[pl.key];
                      const r = RARITIES[pl.rarity];
                      const shown = i < revealed;
                      return (
                        <motion.div key={i}
                          initial={{ rotateY: 90, scale: 0.5, opacity: 0 }}
                          animate={shown ? { rotateY: 0, scale: 1, opacity: 1 } : {}}
                          transition={{ type: "spring", damping: 12, stiffness: 200 }}
                          className="relative flex flex-col items-center gap-1 rounded-2xl border-2 p-2.5"
                          style={{
                            background: shown ? `linear-gradient(170deg, ${r.color}38, rgba(8,4,22,.85))` : "rgba(255,255,255,.06)",
                            borderColor: shown ? r.color : "rgba(255,255,255,.12)",
                            boxShadow: shown && pl.rarity !== "common" ? `0 0 ${pl.rarity === "legendary" ? 30 : 16}px ${r.glow}` : undefined,
                          }}>
                          {shown && pl.rarity === "legendary" && <span className="absolute inset-0 rounded-2xl shimmer pointer-events-none" />}
                          {shown ? (
                            <>
                              {pl.isNew && <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-emerald-400 px-1.5 py-0.5 text-[8px] font-black text-[#052e16]">NOVO!</span>}
                              <HeroAvatar spec={def.avatar} stars={1} rarityColor={r.color} factionColor={FACTIONS[def.faction].color}
                                shiny={pl.rarity === "legendary"} size={pulls.length > 1 ? 52 : 88} />
                              <div className="font-display text-[11px] font-bold leading-none text-center">{def.name}</div>
                              <StarRow stars={1} size={9} />
                              <FactionBadge faction={def.faction} />
                              {!pl.isNew && <span className="text-[8.5px] font-black text-purple-300">+{pl.frags} fragmentos</span>}
                            </>
                          ) : (
                            <div className="flex aspect-square w-full items-center justify-center">
                              <Star size={20} className="text-white/15 anim-twinkle" />
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {phase === "revealing" && revealed >= pulls.length && (
              <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex justify-center gap-3 p-4 bg-black/40">
                <BigButton color="#64748b" onClick={reset}><RotateCcw size={15} /> Fechar</BigButton>
                <BigButton color="#d946ef" onClick={reset}>
                  <Sparkles size={15} /> Invocar de novo
                </BigButton>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
