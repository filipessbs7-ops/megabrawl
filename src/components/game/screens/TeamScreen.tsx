"use client";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Wand2, Coins, Sparkles, TrendingUp, Swords, Heart, Shield as ShieldIcon, Wind, Target, Shirt, ArrowUp } from "lucide-react";
import { useGame } from "../GameShell";
import { SectionTitle, BigButton, HeroCard, StarRow, Bar, Modal, FactionBadge, mergedSpec, FactionIcons } from "../ui";
import HeroAvatar from "../HeroAvatar";
import { HEROES, HERO_MAP, FACTIONS, RARITIES, ROLES, STAR_FRAG_COST, levelCap, levelUpCost, powerOf, SKINS, SKIN_MAP, FactionKey } from "@/game/data";
import { computeStats, synergySummary } from "@/game/engine";
import type { TeamSlot } from "@/db/schema";
import { OwnedHero } from "../client";
import { sfx } from "../sfx";

export default function TeamScreen() {
  const { state, call, notify } = useGame();
  const p = state.player;
  const [team, setTeam] = useState<TeamSlot[]>(p.team);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [evolveBurst, setEvolveBurst] = useState(0);

  const ownedMap = useMemo(() => new Map(state.heroes.map((h) => [h.key, h])), [state.heroes]);
  const inTeam = new Set(team.map((s) => s.key));

  const synergy = useMemo(() => synergySummary(team.map((s) => {
    const h = ownedMap.get(s.key);
    return { key: s.key, level: h?.level ?? 1, stars: h?.stars ?? 1, x: s.x, y: s.y };
  })), [team, ownedMap]);

  const teamPower = useMemo(() => team.reduce((acc, s) => {
    const def = HERO_MAP[s.key];
    const h = ownedMap.get(s.key);
    if (!def || !h) return acc;
    const st = computeStats(def, h.level, h.stars, p.equipped[s.key]);
    return acc + powerOf(st.hp, st.atk, st.def, st.spd);
  }, 0), [team, ownedMap, p.equipped]);

  const persist = async (slots: TeamSlot[]) => {
    const res = await call("team", { slots });
    if (!res.ok) notify(res.error ?? "Erro ao salvar time", "error");
    else sfx.click();
  };

  const slotAt = (x: number, y: number) => team.findIndex((s) => s.x === x && s.y === y);

  const tapSlot = (x: number, y: number) => {
    const idx = slotAt(x, y);
    if (selectedSlot !== null && selectedSlot !== idx) {
      // mover/trocar
      const next = [...team];
      if (idx >= 0 && selectedSlot >= 0) {
        const a = next[selectedSlot];
        next[selectedSlot] = { ...next[idx] };
        next[idx] = a;
      } else if (selectedSlot >= 0 && selectedSlot < next.length) {
        next[selectedSlot] = { ...next[selectedSlot], x, y };
      }
      setTeam(next); setSelectedSlot(null); persist(next);
      return;
    }
    if (idx >= 0) {
      setSelectedSlot(selectedSlot === idx ? null : idx);
      sfx.click();
    } else {
      setSelectedSlot(null);
    }
  };

  const tapRoster = (key: string) => {
    if (!ownedMap.has(key)) { setDetail(key); return; }
    if (inTeam.has(key)) {
      const next = team.filter((s) => s.key !== key);
      setTeam(next); setSelectedSlot(null); persist(next);
      return;
    }
    if (team.length >= 5 && selectedSlot === null) { notify("Time cheio! Toque num herói do campo para remover.", "error"); return; }
    let next: TeamSlot[];
    if (selectedSlot !== null) {
      const cur = team[selectedSlot];
      next = [...team];
      next[selectedSlot] = { key, x: cur.x, y: cur.y };
    } else {
      const def = HERO_MAP[key];
      const preferredY = def.range <= 1 ? 0 : 1; // corpo a corpo na frente (y=0 = mais perto do inimigo? ver engine: A em y 2..3)
      const free: { x: number; y: number }[] = [];
      for (const y of [preferredY, 1 - preferredY]) for (let x = 0; x < 4; x++) if (slotAt(x, y) < 0) free.push({ x, y });
      const spot = free[0];
      if (!spot) { notify("Sem espaço no campo!", "error"); return; }
      next = [...team, { key, x: spot.x, y: spot.y }];
    }
    setTeam(next); setSelectedSlot(null); persist(next);
  };

  const autoArrange = () => {
    const next = team.map((s) => ({ ...s }));
    const melee = next.filter((s) => (HERO_MAP[s.key]?.range ?? 1) <= 1);
    const back = next.filter((s) => (HERO_MAP[s.key]?.range ?? 1) > 1);
    const order = [...melee, ...back];
    const spots = [
      { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 0 }, { x: 3, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 },
    ];
    const assigned = order.map((s, i) => ({ ...s, ...spots[Math.min(i, spots.length - 1)] }));
    setTeam(assigned); persist(assigned); sfx.evolve();
    notify("Formação tática aplicada!", "success");
  };

  const sortedRoster = useMemo(() => {
    return [...HEROES].sort((a, b) => {
      const oa = ownedMap.get(a.key), ob = ownedMap.get(b.key);
      if (!!oa !== !!ob) return oa ? -1 : 1;
      if (oa && ob) {
        const pa = powerOf(computeStats(a, oa.level, oa.stars).hp, 0, 0, 0) + oa.stars * 1000 + oa.level * 10;
        const pb = powerOf(computeStats(b, ob.level, ob.stars).hp, 0, 0, 0) + ob.stars * 1000 + ob.level * 10;
        return pb - pa;
      }
      return 0;
    });
  }, [ownedMap]);

  const detailDef = detail ? HERO_MAP[detail] : null;
  const detailOwned = detail ? ownedMap.get(detail) : undefined;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <SectionTitle icon={Users} title="Esquadrão" sub={`Poder total: ${teamPower.toLocaleString("pt-BR")}`} color="#4ade80" />
        <BigButton color="#38bdf8" onClick={autoArrange} className="!px-3.5 !py-2 !text-xs">
          <Wand2 size={14} /> Auto
        </BigButton>
      </div>

      {/* campo de formação */}
      <div className="toy relative overflow-hidden p-3">
        <div className="absolute inset-0 opacity-25 bg-cover bg-center" style={{ backgroundImage: "url(/img/city-bg.jpg)" }} />
        <div className="relative z-10">
          <div className="mb-1 text-center text-[10px] font-black uppercase tracking-widest text-rose-300/80">▲ lado inimigo</div>
          <div className="grid grid-cols-4 gap-2">
            {[1, 0].map((y) =>
              [0, 1, 2, 3].map((x) => {
                const idx = slotAt(x, y);
                const slot = idx >= 0 ? team[idx] : null;
                const def = slot ? HERO_MAP[slot.key] : null;
                const oh = slot ? ownedMap.get(slot.key) : undefined;
                const isSel = selectedSlot === idx && idx >= 0;
                return (
                  <button key={`${x}-${y}`} onClick={() => tapSlot(x, y)}
                    className={`relative flex aspect-[0.92] flex-col items-center justify-center rounded-2xl border-2 transition-all ${isSel ? "border-yellow-300 scale-105" : slot ? "border-white/25" : "border-dashed border-white/20"}`}
                    style={{
                      background: slot ? `linear-gradient(170deg, ${RARITIES[def!.rarity].color}30, rgba(8,4,24,.7))` : "rgba(255,255,255,.04)",
                      boxShadow: isSel ? "0 0 18px rgba(253,224,71,.5)" : undefined,
                    }}>
                    {def && oh ? (
                      <>
                        <HeroAvatar spec={mergedSpec(def, p.equipped[def.key])} stars={oh.stars} rarityColor={RARITIES[def.rarity].color}
                          factionColor={FACTIONS[def.faction].color} shiny={oh.stars >= 5} size={54} />
                        <span className="mt-0.5 font-display text-[11px] font-bold leading-none">{def.name}</span>
                        <span className="text-[9px] font-black text-amber-300">{oh.stars}★ Nv.{oh.level}</span>
                      </>
                    ) : (
                      <span className="text-[10px] font-black text-white/25">VAZIO</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
          <div className="mt-1 text-center text-[10px] font-black uppercase tracking-widest text-sky-300/80">▼ seu lado — toque para mover/trocar</div>

          {/* sinergias */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {synergy.length === 0 && <span className="text-[11px] font-bold text-white/40">Sem sinergias — adicione heróis.</span>}
            {synergy.map((sn) => {
              const f = FACTIONS[sn.faction];
              const Icon = FactionIcons[sn.faction as FactionKey];
              return (
                <span key={sn.faction} title={sn.active >= 2 ? f.bonus4 : sn.active >= 1 ? f.bonus2 : `Junte ${2 - sn.count} para ativar`}
                  className="flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-black"
                  style={{
                    background: sn.active ? `${f.color}30` : "rgba(255,255,255,.06)",
                    color: sn.active ? f.color : "rgba(255,255,255,.4)",
                    border: `1px solid ${sn.active ? f.color : "rgba(255,255,255,.12)"}`,
                    boxShadow: sn.active ? `0 0 10px ${f.glow}` : undefined,
                  }}>
                  <Icon size={11} /> {f.name} {sn.count}{sn.active >= 2 ? " (MÁX)" : sn.active >= 1 ? " (ATIVO)" : ""}
                </span>
              );
            })}
            <span className="ml-auto text-[10px] font-black text-white/40">{team.length}/5</span>
          </div>
        </div>
      </div>

      {/* elenco */}
      <SectionTitle icon={Sparkles} title="Coleção" sub="Toque para adicionar/remover do time • segure os olhos nos detalhes" color="#c084fc" />
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
        {sortedRoster.map((def) => (
          <div key={def.key} className="relative">
            <HeroCard def={def} owned={ownedMap.get(def.key)} skinKey={p.equipped[def.key]}
              dimmed={!ownedMap.get(def.key)}
              selected={inTeam.has(def.key)}
              onClick={() => tapRoster(def.key)} />
            <button onClick={(e) => { e.stopPropagation(); setDetail(def.key); sfx.click(); }}
              className="absolute right-1 top-1 z-10 rounded-full bg-black/60 border border-white/20 px-1.5 py-0.5 text-[9px] font-black text-white/80">
              INFO
            </button>
          </div>
        ))}
      </div>

      {/* modal detalhe do herói */}
      <Modal open={!!detailDef} onClose={() => setDetail(null)}>
        {detailDef && (
          <HeroDetail def={detailDef} owned={detailOwned} equipped={p.equipped[detailDef.key]} evolveBurst={evolveBurst}
            onEvolve={async () => {
              const res = await call("hero", { action: "evolve", key: detailDef.key });
              if (res.ok) { sfx.evolve(); setEvolveBurst((b) => b + 1); notify(`${detailDef.name} evoluiu! Nova armadura desbloqueada!`, "success"); }
              else notify(res.error ?? "Erro", "error");
            }}
            onLevelUp={async () => {
              const res = await call("hero", { action: "levelup", key: detailDef.key });
              if (res.ok) { sfx.coin(); }
              else notify(res.error ?? "Erro", "error");
            }} />
        )}
      </Modal>
    </div>
  );
}

function HeroDetail({ def, owned, equipped, onEvolve, onLevelUp, evolveBurst }: {
  def: (typeof HEROES)[number]; owned?: OwnedHero; equipped?: string;
  onEvolve: () => void; onLevelUp: () => void; evolveBurst: number;
}) {
  const { state, call, notify } = useGame();
  const p = state.player;
  const r = RARITIES[def.rarity];
  const stars = owned?.stars ?? 1;
  const st = computeStats(def, owned?.level ?? 1, stars, equipped);
  const cap = levelCap(stars);
  const nextFrag = stars < 6 ? STAR_FRAG_COST[stars + 1] : null;
  const heroSkins = SKINS.filter((s2) => s2.heroKey === def.key);

  return (
    <div>
      <div className="relative flex flex-col items-center pt-2">
        <AnimatePresence>
          {evolveBurst > 0 && (
            <motion.span key={evolveBurst} className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
              initial={{ opacity: 0.9, scale: 0.4 }} animate={{ opacity: 0, scale: 2.4 }} transition={{ duration: 0.8 }}>
              <span className="h-28 w-28 rounded-full" style={{ background: `radial-gradient(circle, ${r.color}88, transparent 70%)` }} />
            </motion.span>
          )}
        </AnimatePresence>
        <motion.div key={`${stars}-${evolveBurst}`} initial={{ scale: 0.85 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 10 }}>
          <HeroAvatar spec={mergedSpec(def, equipped)} stars={stars} rarityColor={r.color}
            factionColor={FACTIONS[def.faction].color} shiny={stars >= 5} size={130} />
        </motion.div>
        <div className="mt-2 text-center">
          <div className="font-display text-xl font-extrabold text-pop" style={{ color: r.color }}>{def.name}</div>
          <div className="text-[11px] font-bold text-white/55">{def.title} • {ROLES[def.role].name}</div>
          <div className="mt-1.5 flex items-center justify-center gap-2">
            <StarRow stars={stars} size={15} />
            <FactionBadge faction={def.faction} showName />
          </div>
        </div>
      </div>

      {owned ? (
        <>
          {/* stats */}
          <div className="mt-4 grid grid-cols-3 gap-1.5 text-center">
            <StatCell icon={<Heart size={12} className="text-rose-400" />} label="HP" value={st.hp} />
            <StatCell icon={<Swords size={12} className="text-orange-300" />} label="ATK" value={st.atk} />
            <StatCell icon={<ShieldIcon size={12} className="text-sky-300" />} label="DEF" value={Math.round(st.def)} />
            <StatCell icon={<Wind size={12} className="text-emerald-300" />} label="VEL" value={st.spd.toFixed(2)} />
            <StatCell icon={<Target size={12} className="text-amber-300" />} label="CRIT" value={`${Math.round(st.critC * 100)}%`} />
            <StatCell icon={<TrendingUp size={12} className="text-fuchsia-300" />} label="D.CRIT" value={`${Math.round(st.critD * 100)}%`} />
          </div>

          {/* habilidade */}
          <div className="mt-3 rounded-2xl border-2 border-purple-400/30 bg-purple-500/10 p-3">
            <div className="flex items-center gap-1.5 font-display text-sm font-extrabold text-purple-300">
              <Sparkles size={14} /> {def.ability.name}
            </div>
            <p className="mt-0.5 text-[11px] font-bold leading-snug text-white/65">{def.ability.desc}</p>
          </div>

          {/* level up */}
          <div className="mt-3 toy p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white/75">Nível {owned.level}<span className="text-white/40">/{cap}</span></span>
              <span className="text-[10px] font-black text-white/40">cap = 10 por estrela</span>
            </div>
            <div className="mt-1.5"><Bar value={owned.level} max={cap} color="#38bdf8" height={7} /></div>
            <BigButton color="#38bdf8" className="mt-2.5 w-full !py-2 !text-xs" onClick={onLevelUp}
              disabled={owned.level >= cap || p.gold < levelUpCost(owned.level)}>
              <Coins size={14} /> Subir nível — {levelUpCost(owned.level)} ouro
            </BigButton>
          </div>

          {/* evolução */}
          <div className="mt-3 toy p-3" style={{ borderColor: `${r.color}44` }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold" style={{ color: r.color }}>Evolução {stars}★ → {stars < 6 ? stars + 1 : "MÁX"}★</span>
              <span className="text-[10px] font-black text-white/40">+armadura, +status</span>
            </div>
            {nextFrag ? (
              <>
                <div className="mt-1.5"><Bar value={Math.min(owned.frags, nextFrag)} max={nextFrag} color={r.color} height={8} glow={owned.frags >= nextFrag} /></div>
                <div className="mt-1 text-right text-[10px] font-black text-white/50">{owned.frags}/{nextFrag} fragmentos</div>
                <BigButton color={r.color} className="mt-2 w-full !py-2 !text-xs" onClick={onEvolve} disabled={owned.frags < nextFrag}>
                  <ArrowUp size={14} /> Evoluir agora
                </BigButton>
              </>
            ) : (
              <div className="mt-2 rounded-xl bg-amber-400/15 border border-amber-300/40 px-3 py-2 text-center font-display text-sm font-extrabold text-amber-300">
                LENDÁRIO ABSOLUTO — 6★ MÁXIMO
              </div>
            )}
          </div>

          {/* skins */}
          <div className="mt-3">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-white/75"><Shirt size={13} /> Skins</div>
            {heroSkins.length === 0 && <p className="mt-1 text-[10px] font-bold text-white/35">Nenhuma skin disponível para este herói ainda.</p>}
            <div className="mt-2 space-y-1.5">
              {heroSkins.map((sk) => {
                const has = p.skins.includes(sk.key);
                const isEq = equipped === sk.key;
                return (
                  <div key={sk.key} className="flex items-center gap-2.5 rounded-xl border border-white/12 bg-black/25 p-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: `${sk.palette.body ?? "#666"}44` }}>
                      <Shirt size={15} style={{ color: sk.palette.body }} />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="truncate text-xs font-extrabold">{sk.name}</div>
                      <div className="text-[9px] font-bold text-amber-300/80">{sk.bonusDesc}</div>
                    </div>
                    {has ? (
                      <button onClick={async () => {
                        const res = await call("hero", { action: "equipSkin", heroKey: def.key, skinKey: isEq ? null : sk.key });
                        if (res.ok) sfx.click(); else notify(res.error ?? "Erro", "error");
                      }} className={`toy-press rounded-lg px-2.5 py-1.5 text-[10px] font-black uppercase ${isEq ? "bg-emerald-400/25 text-emerald-300 border border-emerald-300/40" : "bg-white/10 text-white/70"}`}>
                        {isEq ? "Equipada" : "Equipar"}
                      </button>
                    ) : (
                      <button disabled={sk.price > 9000} onClick={async () => {
                        const res = await call("hero", { action: "buySkin", skinKey: sk.key });
                        if (res.ok) { sfx.reveal("epic"); notify("Skin adquirida e equipada!", "success"); }
                        else notify(res.error ?? "Erro", "error");
                      }} className="toy-press rounded-lg bg-purple-400/25 border border-purple-300/40 px-2.5 py-1.5 text-[10px] font-black text-purple-200 disabled:opacity-40">
                        {sk.price > 9000 ? "Passe" : `${sk.price} gemas`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="mt-4 rounded-2xl border border-white/12 bg-black/25 p-4 text-center">
          <p className="text-sm font-extrabold text-white/70">Herói ainda não recrutado</p>
          <p className="mt-1 text-[11px] font-bold text-white/45">
            Consiga no Portal de Invocação{r.color === RARITIES.legendary.color ? " ou no Passe do Chefe" : ""}.
          </p>
        </div>
      )}
    </div>
  );
}

function StatCell({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 px-1 py-2">
      <div className="flex items-center justify-center gap-1 text-[9px] font-black uppercase text-white/45">{icon}{label}</div>
      <div className="mt-0.5 font-display text-sm font-extrabold text-white">{value}</div>
    </div>
  );
}
