"use client";
// Replay animado do combate — consome a linha do tempo de eventos do motor.
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Frown, FastForward, Play, Coins, Gem, Sparkles, Star, Ticket, Gauge, ChevronLeft } from "lucide-react";
import { HERO_MAP, FACTIONS, RARITIES } from "@/game/data";
import { MANA_PER_ATTACK, MANA_PER_HIT } from "@/game/engine";
import type { BattlePayload } from "./client";
import HeroAvatar from "./HeroAvatar";
import { mergedSpec, BigButton } from "./ui";
import { sfx } from "./sfx";

interface UView {
  id: string; key: string; lvl: number; st: number;
  x: number; y: number; hp: number; maxHp: number; sh: number;
  mana: number; manaMax: number; range: number; skin: string | null;
  dead: boolean; lungeKey: number; lx: number; ly: number; hitKey: number; castKey: number; stunUntil: number; buffed: boolean;
}

interface Floater { id: number; x: number; y: number; text: string; kind: "dmg" | "crit" | "heal" | "shield" | "miss" }
interface CastBanner { id: number; name: string; side: string }

const n = (e: Record<string, unknown>, k: string) => Number(e[k] ?? 0);
const s = (e: Record<string, unknown>, k: string) => String(e[k] ?? "");

export default function BattleScreen({ payload, onExit }: { payload: BattlePayload; onExit: () => void }) {
  const { result, rewards } = payload;
  const events = useMemo(() => result.events, [result]);
  const [units, setUnits] = useState<Record<string, UView>>({});
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [banners, setBanners] = useState<CastBanner[]>([]);
  const [speed, setSpeed] = useState(1);
  const [ended, setEnded] = useState<null | { w: string }>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const tRef = useRef(0);
  const idxRef = useRef(0);
  const speedRef = useRef(1);
  const floaterId = useRef(0);
  const bannerId = useRef(0);
  const lastSfx = useRef(0);
  const unitsRef = useRef<Record<string, UView>>({});
  const endAtRef = useRef(0);
  const [timeMs, setTimeMs] = useState(0);

  useEffect(() => { speedRef.current = speed; }, [speed]);

  const setU = (id: string, patch: Partial<UView>) => {
    const prev = unitsRef.current[id];
    if (!prev) return;
    unitsRef.current = { ...unitsRef.current, [id]: { ...prev, ...patch } };
  };

  const addFloater = (x: number, y: number, text: string, kind: Floater["kind"]) => {
    const id = ++floaterId.current;
    setFloaters((f) => [...f.slice(-24), { id, x, y, text, kind }]);
    setTimeout(() => setFloaters((f) => f.filter((fl) => fl.id !== id)), 1000);
  };

  const addBanner = (name: string, side: string) => {
    const id = ++bannerId.current;
    setBanners((b) => [...b.slice(-2), { id, name, side }]);
    setTimeout(() => setBanners((b) => b.filter((bb) => bb.id !== id)), 900);
  };

  const playHit = (crit: boolean) => {
    const now = performance.now();
    if (now - lastSfx.current < 90) return;
    lastSfx.current = now;
    if (crit) sfx.crit(); else sfx.hit();
  };

  useEffect(() => {
    unitsRef.current = {};
    setUnits({});
    tRef.current = 0;
    idxRef.current = 0;
    setEnded(null);
    let raf = 0;
    let last = performance.now();

    const process = (e: Record<string, unknown>) => {
      const t = n(e, "t");
      const type = s(e, "ev");
      if (type === "sp") {
        const u: UView = {
          id: s(e, "a"), key: s(e, "key"), lvl: n(e, "lvl"), st: n(e, "st"),
          x: n(e, "x"), y: n(e, "y"), hp: n(e, "hp"), maxHp: n(e, "mx"), sh: n(e, "sh"),
          mana: n(e, "mn"), manaMax: n(e, "mnMax"), range: n(e, "rg"), skin: e.sk ? String(e.sk) : null,
          dead: false, lungeKey: 0, lx: 0, ly: 0, hitKey: 0, castKey: 0, stunUntil: 0, buffed: false,
        };
        unitsRef.current = { ...unitsRef.current, [u.id]: u };
      } else if (type === "mv") {
        setU(s(e, "a"), { x: n(e, "x"), y: n(e, "y") });
      } else if (type === "atk") {
        const a = unitsRef.current[s(e, "a")];
        const tgt = unitsRef.current[s(e, "tgt")];
        if (!a || !tgt) return;
        const dx = tgt.x - a.x, dy = tgt.y - a.y;
        const dd = Math.max(0.001, Math.hypot(dx, dy));
        setU(a.id, {
          lungeKey: a.lungeKey + 1, lx: (dx / dd) * 14, ly: (dy / dd) * 14,
          mana: Math.min(a.manaMax, a.mana + MANA_PER_ATTACK),
        });
        setU(tgt.id, { hp: n(e, "hp"), sh: n(e, "sh"), mana: Math.min(tgt.manaMax, tgt.mana + MANA_PER_HIT), hitKey: tgt.hitKey + 1 });
        const crit = e.c === true;
        addFloater(tgt.x + (Math.random() - 0.5) * 0.4, tgt.y, `${n(e, "v")}`, crit ? "crit" : "dmg");
        if (crit) setShakeKey((k) => k + 1);
        playHit(crit);
      } else if (type === "cast") {
        const a = unitsRef.current[s(e, "a")];
        if (!a) return;
        setU(a.id, { castKey: a.castKey + 1, mana: 0 });
        addBanner(s(e, "ab"), a.id.startsWith("A") ? "A" : "B");
        sfx.cast();
        const fx = Array.isArray(e.fx) ? (e.fx as Record<string, unknown>[]) : [];
        for (const f of fx) {
          const tgt = unitsRef.current[s(f, "tgt")];
          if (!tgt) continue;
          const typ = s(f, "typ");
          if (typ === "dmg") {
            setU(tgt.id, { hp: n(f, "hp"), sh: n(f, "sh"), hitKey: tgt.hitKey + 1 });
            const crit = f.c === true;
            addFloater(tgt.x + (Math.random() - 0.5) * 0.5, tgt.y, `${n(f, "v")}`, crit ? "crit" : "dmg");
            if (crit) setShakeKey((k) => k + 1);
            if (f.stun) setU(tgt.id, { stunUntil: t + n(f, "stun") });
          } else if (typ === "heal") {
            setU(tgt.id, { hp: n(f, "hp") });
            addFloater(tgt.x, tgt.y, `+${n(f, "v")}`, "heal");
            sfx.heal();
          } else if (typ === "shield") {
            setU(tgt.id, { sh: n(f, "sh") });
            addFloater(tgt.x, tgt.y, `+${n(f, "v")}`, "shield");
          } else if (typ === "buff") {
            setU(tgt.id, { buffed: true });
            addFloater(tgt.x, tgt.y, "ATK+", "shield");
          }
        }
      } else if (type === "heal") {
        const tgt = unitsRef.current[s(e, "tgt")];
        if (!tgt) return;
        setU(tgt.id, { hp: n(e, "hp") });
        addFloater(tgt.x, tgt.y, `+${n(e, "v")}`, "heal");
      } else if (type === "shd") {
        const tgt = unitsRef.current[s(e, "tgt")];
        if (tgt) setU(tgt.id, { sh: n(e, "sh") });
      } else if (type === "die") {
        const tgt = unitsRef.current[s(e, "tgt")];
        if (tgt) { setU(tgt.id, { dead: true, hp: 0 }); sfx.death(); }
      } else if (type === "end") {
        endAtRef.current = t;
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      tRef.current += dt * speedRef.current;
      while (idxRef.current < events.length && n(events[idxRef.current] as Record<string, unknown>, "t") <= tRef.current) {
        process(events[idxRef.current] as Record<string, unknown>);
        idxRef.current++;
      }
      setUnits({ ...unitsRef.current });
      setTimeMs(tRef.current);
      if (endAtRef.current > 0 && tRef.current >= endAtRef.current + 700) {
        const w = (events[events.length - 1] as Record<string, unknown>).w;
        setEnded({ w: String(w) });
        if (String(w) === "A") sfx.victory(); else sfx.defeat();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  const skip = () => {
    tRef.current = endAtRef.current || 99999;
  };

  const aliveA = Object.values(units).filter((u) => u.id.startsWith("A") && !u.dead).length;
  const aliveB = Object.values(units).filter((u) => u.id.startsWith("B") && !u.dead).length;
  const totalA = Object.values(units).filter((u) => u.id.startsWith("A")).length;
  const totalB = Object.values(units).filter((u) => u.id.startsWith("B")).length;
  const won = ended?.w === "A";
  const opponentName = payload.bot?.name ?? "Invasores";

  return (
    <div className="fixed inset-0 z-40 flex flex-col" style={{ background: "#0a0518" }}>
      {/* topo */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-3 py-2.5 bg-black/45 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="rounded-lg bg-sky-400/20 border border-sky-400/50 px-2 py-1 text-[11px] font-black text-sky-300">VOCÊ {aliveA}/{totalA}</span>
          <span className="font-display text-sm font-extrabold text-white/40">VS</span>
          <span className="rounded-lg bg-rose-400/20 border border-rose-400/50 px-2 py-1 text-[11px] font-black text-rose-300 truncate max-w-[130px]">{opponentName} {aliveB}/{totalB}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setSpeed((v) => (v >= 3 ? 1 : v + 1))} className="toy-press rounded-lg bg-white/10 border border-white/20 px-2.5 py-1.5 text-xs font-black text-white/85 flex items-center gap-1">
            <Gauge size={13} /> {speed}x
          </button>
          <button onClick={skip} className="toy-press rounded-lg bg-white/10 border border-white/20 px-2.5 py-1.5 text-xs font-black text-white/85 flex items-center gap-1">
            <FastForward size={13} /> Pular
          </button>
        </div>
      </div>

      {/* tabuleiro */}
      <div className="relative flex-1 flex items-center justify-center p-2" key={shakeKey} style={{ animation: shakeKey ? "shake .25s ease-in-out" : undefined }}>
        <div className="relative w-full max-w-[560px] aspect-[1/1.06] rounded-3xl border-2 border-white/12 overflow-hidden"
          style={{
            backgroundImage: "url(/img/arena-bg.jpg)",
            backgroundSize: "cover", backgroundPosition: "center",
            boxShadow: "0 20px 60px rgba(0,0,0,.6), inset 0 0 80px rgba(10,4,30,.75)",
          }}>
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(244,63,94,.10) 0%, transparent 42%, transparent 58%, rgba(56,189,248,.12) 100%)" }} />
          {/* grade */}
          <div className="absolute inset-[4%] grid grid-cols-4 grid-rows-4 opacity-40">
            {Array.from({ length: 16 }, (_, i) => {
              const row = Math.floor(i / 4);
              return (
                <div key={i} className="border border-white/10"
                  style={{ background: row >= 2 ? "rgba(56,189,248,.06)" : "rgba(244,63,94,.06)" }} />
              );
            })}
          </div>
          <div className="absolute left-[4%] right-[4%] top-1/2 h-0.5 -translate-y-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent" />

          {/* banners de habilidade */}
          <div className="absolute left-1/2 top-[14%] -translate-x-1/2 z-30 flex flex-col items-center gap-1 pointer-events-none">
            <AnimatePresence>
              {banners.map((b) => (
                <motion.div key={b.id} initial={{ scale: 0.4, opacity: 0, y: 8 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                  className={`rounded-full px-4 py-1.5 font-display text-sm font-extrabold uppercase tracking-widest border-2 ${b.side === "A" ? "bg-sky-500/85 border-sky-200" : "bg-rose-500/85 border-rose-200"}`}
                  style={{ textShadow: "0 2px 0 rgba(0,0,0,.4)", boxShadow: "0 4px 20px rgba(0,0,0,.5)" }}>
                  {b.name}!
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* unidades */}
          {Object.values(units).map((u) => {
            const def = HERO_MAP[u.key];
            if (!def) return null;
            const isA = u.id.startsWith("A");
            const stunned = u.stunUntil > timeMs;
            return (
              <div key={u.id}
                className="absolute z-20"
                style={{
                  left: `${((u.x + 0.5) / 4) * 100}%`,
                  top: `${((u.y + 0.5) / 4) * 100}%`,
                  transform: "translate(-50%,-50%)",
                  transition: "left .19s linear, top .19s linear",
                  width: "19%",
                }}>
                <div className="relative flex flex-col items-center" key={`${u.lungeKey}-${u.castKey}`}
                  style={u.lungeKey > 0 ? { animation: "lunge .28s ease-out", ["--lx" as string]: `${u.lx}px`, ["--ly" as string]: `${u.ly}px` } : undefined}>
                  <div className="relative" style={{
                    filter: u.dead ? "grayscale(1) brightness(.5)" : u.hitKey ? undefined : undefined,
                    opacity: u.dead ? 0.35 : 1, transition: "filter .3s, opacity .4s, transform .3s",
                    transform: u.dead ? "scale(.7)" : u.castKey ? "scale(1)" : undefined,
                  }}>
                    <div key={`hit${u.hitKey}`} style={u.hitKey > 0 ? { animation: "shake .25s ease-in-out" } : undefined}>
                      <div key={`cast${u.castKey}`} style={u.castKey > 0 ? { animation: "pop-in .4s cubic-bezier(.2,1.4,.4,1)" } : undefined}>
                        <HeroAvatar spec={mergedSpec(def, u.skin ?? undefined)} stars={u.st}
                          rarityColor={RARITIES[def.rarity].color} factionColor={FACTIONS[def.faction].color}
                          shiny={u.buffed && !u.dead} size={62} />
                      </div>
                    </div>
                    {/* anel de time */}
                    <div className="absolute inset-[-6px] rounded-full pointer-events-none" style={{ border: `2px solid ${isA ? "rgba(56,189,248,.7)" : "rgba(244,63,94,.7)"}`, boxShadow: `0 0 10px ${isA ? "rgba(56,189,248,.4)" : "rgba(244,63,94,.4)"}` }} />
                    {stunned && !u.dead && (
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 anim-spin-slow text-sm" style={{ filter: "drop-shadow(0 0 4px #fde047)" }}>
                        <Star size={16} className="fill-yellow-300 text-yellow-400" />
                      </div>
                    )}
                  </div>
                  {/* barras */}
                  {!u.dead && (
                    <div className="mt-1 w-full max-w-[64px]">
                      <div className="relative h-[7px] w-full overflow-hidden rounded-full bg-black/70 border border-black/60">
                        <div className="h-full rounded-full transition-all duration-200"
                          style={{ width: `${(u.hp / u.maxHp) * 100}%`, background: isA ? "linear-gradient(180deg,#4ade80,#16a34a)" : "linear-gradient(180deg,#fb7185,#e11d48)" }} />
                        {u.sh > 0 && (
                          <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(100, (u.sh / u.maxHp) * 100)}%`, background: "rgba(125,211,252,.75)" }} />
                        )}
                      </div>
                      <div className="mt-[2px] h-[4px] w-full overflow-hidden rounded-full bg-black/70">
                        <div className="h-full rounded-full transition-all duration-200"
                          style={{ width: `${(u.mana / u.manaMax) * 100}%`, background: u.mana >= u.manaMax ? "linear-gradient(180deg,#fde047,#f59e0b)" : "linear-gradient(180deg,#67e8f9,#0891b2)", boxShadow: u.mana >= u.manaMax ? "0 0 8px #fde047" : undefined }} />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* números flutuantes */}
          {floaters.map((f) => (
            <div key={f.id} className="absolute z-30 pointer-events-none anim-rise-fade font-display font-extrabold"
              style={{
                left: `${((f.x + 0.5) / 4) * 100}%`, top: `${((f.y + 0.2) / 4) * 100}%`,
                color: f.kind === "crit" ? "#fde047" : f.kind === "heal" ? "#4ade80" : f.kind === "shield" ? "#7dd3fc" : "#fff",
                fontSize: f.kind === "crit" ? 22 : 15,
                textShadow: `0 2px 0 rgba(0,0,0,.6), 0 0 12px ${f.kind === "crit" ? "rgba(253,224,71,.7)" : "rgba(0,0,0,.3)"}`,
                WebkitTextStroke: f.kind === "crit" ? "1px rgba(120,53,15,.8)" : undefined,
              }}>
              {f.kind === "heal" ? "" : f.kind === "crit" ? "CRIT " : ""}{f.text}
            </div>
          ))}

          {/* placar de tempo */}
          {!ended && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/60 border border-white/15 px-3 py-1 text-[11px] font-black text-white/70 tabular-nums">
              {Math.floor(timeMs / 1000)}s
            </div>
          )}
        </div>
      </div>

      {/* resultado */}
      <AnimatePresence>
        {ended && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ background: "rgba(4,2,14,.82)", backdropFilter: "blur(8px)" }}>
            <motion.div initial={{ scale: 0.6, y: 40 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", damping: 16, stiffness: 220 }}
              className="toy w-full max-w-sm p-6 text-center" style={{ background: "linear-gradient(170deg,#2a1656,#120829)" }}>
              <motion.div initial={{ rotate: -8, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ delay: 0.15, type: "spring", damping: 10 }}
                className={`mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full border-4 ${won ? "border-amber-300 bg-amber-400/20" : "border-rose-400 bg-rose-500/15"}`}
                style={{ boxShadow: won ? "0 0 40px rgba(251,191,36,.55)" : "0 0 30px rgba(244,63,94,.4)" }}>
                {won ? <Trophy size={38} className="text-amber-300" /> : <Frown size={38} className="text-rose-400" />}
              </motion.div>
              <h2 className={`font-display text-4xl font-extrabold text-pop ${won ? "text-amber-300" : "text-rose-400"}`}>
                {won ? "VITÓRIA!" : ended.w === "draw" ? "EMPATE" : "DERROTA"}
              </h2>
              <p className="mt-1 text-xs font-bold text-white/55">
                {won ? "A cidade está segura... por enquanto." : "Evolua seus heróis e ajuste a formação!"}
              </p>

              {rewards.stars !== undefined && won && (
                <div className="mt-3 flex items-center justify-center gap-1.5">
                  {[1, 2, 3].map((i) => (
                    <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + i * 0.18, type: "spring", damping: 8 }}>
                      <Star size={30} className={i <= (rewards.stars ?? 0) ? "fill-amber-400 text-amber-300" : "text-white/20 fill-white/10"} />
                    </motion.span>
                  ))}
                </div>
              )}

              <div className="mt-4 space-y-1.5">
                {rewards.gold ? <RewardRow icon={<Coins size={15} className="text-amber-400" />} label="Ouro" value={`+${rewards.gold}`} /> : null}
                {rewards.gems ? <RewardRow icon={<Gem size={15} className="text-purple-300" />} label="Gemas" value={`+${rewards.gems}`} /> : null}
                {rewards.xp ? <RewardRow icon={<Sparkles size={15} className="text-sky-300" />} label="XP de Guardião" value={`+${rewards.xp}`} /> : null}
                {rewards.tickets ? <RewardRow icon={<Ticket size={15} className="text-cyan-300" />} label="Tickets" value={`+${rewards.tickets}`} /> : null}
                {rewards.ratingDelta !== undefined && (
                  <RewardRow icon={<Gauge size={15} className={rewards.ratingDelta >= 0 ? "text-emerald-300" : "text-rose-300"} />} label="Rating da Arena"
                    value={`${rewards.ratingDelta >= 0 ? "+" : ""}${rewards.ratingDelta}`} />
                )}
                {(rewards.frags ?? []).map((f, i) => (
                  <RewardRow key={i} icon={<Sparkles size={15} className="text-fuchsia-300" />} label={`Fragmentos de ${HERO_MAP[f.key]?.name ?? f.key}`} value={`+${f.amount}`} />
                ))}
              </div>

              <BigButton onClick={onExit} color={won ? "#f59e0b" : "#64748b"} className="mt-5 w-full">
                <ChevronLeft size={18} /> Continuar
              </BigButton>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* dica rodapé */}
      {!ended && (
        <div className="relative z-10 flex items-center justify-center gap-2 pb-3 text-[11px] font-bold text-white/40">
          <Play size={11} /> O combate é automático — sua formação decidiu tudo.
        </div>
      )}
    </div>
  );
}

function RewardRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <motion.div initial={{ x: -14, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
      className="flex items-center justify-between rounded-xl bg-black/30 border border-white/10 px-3 py-1.5">
      <span className="flex items-center gap-2 text-xs font-bold text-white/75">{icon}{label}</span>
      <span className="font-display text-sm font-extrabold text-white">{value}</span>
    </motion.div>
  );
}
