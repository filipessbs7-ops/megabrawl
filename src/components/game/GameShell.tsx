"use client";
import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home, Users, Sparkles, Swords, Trophy, ShoppingBag, Zap, X, Play, Volume2, VolumeX, Star,
} from "lucide-react";
import { api, GameState, BattlePayload } from "./client";
import { CurrencyChip, Bar } from "./ui";
import BattleScreen from "./BattleScreen";
import HubScreen from "./screens/HubScreen";
import TeamScreen from "./screens/TeamScreen";
import SummonScreen from "./screens/SummonScreen";
import MapScreen from "./screens/MapScreen";
import ArenaScreen from "./screens/ArenaScreen";
import ShopScreen from "./screens/ShopScreen";
import PassScreen from "./screens/PassScreen";
import { XP_PER_LEVEL, AD_LIMIT } from "@/game/data";
import { sfx, setMuted, isMuted } from "./sfx";

export type TabKey = "hub" | "team" | "summon" | "map" | "arena" | "shop" | "pass";

interface GameCtx {
  state: GameState;
  tab: TabKey;
  setTab: (t: TabKey) => void;
  refresh: (s?: GameState) => void;
  notify: (msg: string, kind?: "info" | "error" | "success") => void;
  openBattle: (p: BattlePayload) => void;
  call: <T = Record<string, unknown>>(path: string, body?: Record<string, unknown>) => Promise<T & { ok: boolean; error?: string }>;
  openEnergy: () => void;
}
const Ctx = createContext<GameCtx | null>(null);
export function useGame(): GameCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useGame fora do provider");
  return c;
}

interface Toast { id: number; msg: string; kind: "info" | "error" | "success" }

export default function GameShell() {
  const [state, setState] = useState<GameState | null>(null);
  const [tab, setTab] = useState<TabKey>("hub");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [battle, setBattle] = useState<BattlePayload | null>(null);
  const [energyOpen, setEnergyOpen] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await api<{ state: GameState }>("state");
    if (res.ok && res.state) setState(res.state);
    else setBootError(res.error ?? "Falha ao conectar.");
  }, []);

  useEffect(() => { load(); }, [load]);

  const notify = useCallback((msg: string, kind: "info" | "error" | "success" = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
    if (kind === "error") sfx.error();
  }, []);

  const refresh = useCallback((s?: GameState) => { if (s) setState(s); else load(); }, [load]);

  const call = useCallback(async <T,>(path: string, body?: Record<string, unknown>) => {
    const res = await api<T>(path, body);
    if (res.ok && res.state) setState(res.state);
    return res as T & { ok: boolean; error?: string };
  }, []);

  const changeTab = (t: TabKey) => { sfx.tab(); setTab(t); window.scrollTo({ top: 0 }); };

  if (bootError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <div className="toy p-8">
          <p className="font-display text-xl font-bold text-rose-400">Ops! {bootError}</p>
          <p className="mt-2 text-sm text-white/60">Verifique a conexão e recarregue.</p>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
          className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500"
          style={{ boxShadow: "0 0 40px rgba(251,146,60,.6)" }}>
          <Swords size={30} className="text-white" />
        </motion.div>
        <p className="font-display text-lg font-extrabold text-pop animate-pulse">Invocando os Guardiões...</p>
      </div>
    );
  }

  const p = state.player;
  const xpNext = XP_PER_LEVEL(p.level);

  const ctx: GameCtx = {
    state, tab, setTab: changeTab, refresh, notify,
    openBattle: (b) => setBattle(b),
    call,
    openEnergy: () => setEnergyOpen(true),
  };

  const NAV: { key: TabKey; icon: typeof Home; label: string; color: string }[] = [
    { key: "hub", icon: Home, label: "Base", color: "#38bdf8" },
    { key: "team", icon: Users, label: "Time", color: "#4ade80" },
    { key: "summon", icon: Sparkles, label: "Invocar", color: "#c084fc" },
    { key: "map", icon: Swords, label: "Missões", color: "#f59e0b" },
    { key: "arena", icon: Trophy, label: "Arena", color: "#fb7185" },
    { key: "shop", icon: ShoppingBag, label: "Loja", color: "#f472b6" },
  ];

  return (
    <Ctx.Provider value={ctx}>
      <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col">
        {/* topo */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#140833]/92 backdrop-blur-md">
          <div className="flex items-center gap-2 px-3 py-2">
            <div className="relative">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 font-display text-sm font-extrabold text-[#3b1f05]"
                style={{ boxShadow: "0 3px 0 rgba(0,0,0,.4), 0 0 16px rgba(251,146,60,.5)" }}>
                {p.level}
              </div>
              <div className="absolute -bottom-1 left-1/2 h-1 w-12 -translate-x-1/2">
                <Bar value={p.xp} max={xpNext} color="#fbbf24" height={4} />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-display text-sm font-extrabold leading-tight text-pop">{p.name}</div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-white/45">Guardião Nv.{p.level}</div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <CurrencyChip kind="energy" value={p.energy} onAdd={() => setEnergyOpen(true)} />
              <CurrencyChip kind="gold" value={p.gold} />
              <CurrencyChip kind="gems" value={p.gems} />
              <CurrencyChip kind="tickets" value={p.tickets} />
              <button onClick={() => { setMuted(!isMuted()); setMutedState(!muted); }}
                className="toy-press rounded-full border border-white/15 bg-white/8 p-1.5 text-white/60">
                {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
            </div>
          </div>
        </header>

        {/* conteúdo */}
        <main className="flex-1 px-3 pb-28 pt-4 sm:px-5">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.18 }}>
              {tab === "hub" && <HubScreen />}
              {tab === "team" && <TeamScreen />}
              {tab === "summon" && <SummonScreen />}
              {tab === "map" && <MapScreen />}
              {tab === "arena" && <ArenaScreen />}
              {tab === "shop" && <ShopScreen />}
              {tab === "pass" && <PassScreen />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* nav inferior */}
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/12 bg-[#160a36]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-2xl items-end justify-around px-2 pb-2 pt-1.5">
            {NAV.map((item) => {
              const active = tab === item.key;
              const Icon = item.icon;
              if (item.key === "map") {
                return (
                  <button key={item.key} onClick={() => changeTab(item.key)} className="relative -top-4 flex flex-col items-center">
                    <span className={`toy-press flex h-16 w-16 items-center justify-center rounded-2xl border-b-4 font-display`}
                      style={{
                        background: active ? "linear-gradient(180deg,#fbbf24,#f59e0b)" : "linear-gradient(180deg,#f59e0b,#b45309)",
                        borderColor: "rgba(0,0,0,.4)",
                        boxShadow: "0 0 26px rgba(245,158,11,.55), 0 6px 0 rgba(0,0,0,.35)",
                      }}>
                      <Swords size={30} className="text-white drop-shadow-[0_2px_0_rgba(0,0,0,.4)]" />
                    </span>
                    <span className="mt-1 text-[10px] font-black uppercase tracking-wider text-amber-300">Batalhar</span>
                  </button>
                );
              }
              return (
                <button key={item.key} onClick={() => changeTab(item.key)} className="flex flex-col items-center gap-0.5 px-2 py-1 transition-transform active:scale-90">
                  <Icon size={22} strokeWidth={2.6} style={{ color: active ? item.color : "rgba(255,255,255,.38)", filter: active ? `drop-shadow(0 0 8px ${item.color})` : undefined }} />
                  <span className="text-[9.5px] font-black uppercase tracking-wider" style={{ color: active ? item.color : "rgba(255,255,255,.35)" }}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* toasts */}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 18, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}
              className={`toy px-4 py-2.5 text-sm font-extrabold ${t.kind === "error" ? "text-rose-300" : t.kind === "success" ? "text-emerald-300" : "text-white"}`}
              style={{ background: "linear-gradient(160deg, rgba(40,20,80,.96), rgba(18,8,40,.96))" }}>
              {t.msg}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* modal de energia / anúncio simulado */}
      <EnergyModal open={energyOpen} onClose={() => setEnergyOpen(false)} />

      {/* batalha */}
      {battle && <BattleScreen payload={battle} onExit={() => { setBattle(null); refresh(); }} />}
    </Ctx.Provider>
  );
}

const FAKE_ADS = [
  { brand: "Cereal ZapZap", slogan: "Agora com 200% mais raio em cada colherada!", color: "#facc15" },
  { brand: "Refrigerante Magma", slogan: "Explosão de sabor. Literalmente.", color: "#fb923c" },
  { brand: "Tênis Turbo do Nyx", slogan: "Corra tão rápido que seu clone chega antes.", color: "#c084fc" },
  { brand: "Academia do Rocky", slogan: "Fique duro como concreto em 30 dias!", color: "#94a3b8" },
];

function EnergyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, notify, call } = useGame();
  const [adPlaying, setAdPlaying] = useState(false);
  const [adLeft, setAdLeft] = useState(3);
  const [ad] = useState(() => FAKE_ADS[Math.floor(Math.random() * FAKE_ADS.length)]);
  const adsLeft = Math.max(0, AD_LIMIT - (state?.player.adsToday ?? 0));

  useEffect(() => {
    if (!adPlaying) return;
    setAdLeft(3);
    const iv = setInterval(() => {
      setAdLeft((v) => {
        if (v <= 1) {
          clearInterval(iv);
          setAdPlaying(false);
          call("energy", { action: "ad" }).then((res) => {
            if (res.ok) { notify(`+10 energia! Obrigado por assistir.`, "success"); sfx.coin(); }
            else notify(res.error ?? "Erro", "error");
          });
          onClose();
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adPlaying]);

  if (!open) return null;
  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      style={{ background: "rgba(4,2,14,.8)", backdropFilter: "blur(6px)" }} onClick={onClose}>
      <motion.div initial={{ scale: 0.9, y: 30 }} animate={{ scale: 1, y: 0 }} className="toy w-full max-w-sm p-5"
        style={{ background: "linear-gradient(165deg,#231248,#120829)" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-extrabold text-pop flex items-center gap-2"><Zap size={18} className="text-emerald-300" /> Recarregar Energia</h3>
          <button onClick={onClose} className="rounded-full bg-black/45 p-1.5 text-white/60"><X size={16} /></button>
        </div>
        <p className="mt-1 text-xs font-bold text-white/55">Sua energia recarrega sozinha a cada 4 minutos. Ou...</p>

        {adPlaying ? (
          <div className="mt-4 overflow-hidden rounded-2xl border-2 border-white/15">
            <div className="flex h-44 flex-col items-center justify-center gap-2 text-center"
              style={{ background: `linear-gradient(150deg, ${ad.color}33, #120829 75%)` }}>
              <span className="rounded-full bg-black/50 px-2 py-0.5 text-[9px] font-black tracking-widest text-white/60">ANÚNCIO SIMULADO</span>
              <div className="font-display text-2xl font-extrabold" style={{ color: ad.color }}>{ad.brand}</div>
              <p className="max-w-[220px] text-xs font-bold text-white/70">{ad.slogan}</p>
              <div className="mt-1 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 font-display text-lg font-extrabold">{adLeft}</div>
            </div>
            <div className="h-1.5 bg-black/60"><div className="h-full bg-emerald-400 transition-all duration-1000" style={{ width: `${((3 - adLeft) / 3) * 100}%` }} /></div>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            <button disabled={adsLeft <= 0} onClick={() => { sfx.click(); setAdPlaying(true); }}
              className="toy-press flex w-full items-center gap-3 rounded-2xl border-2 border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-left disabled:opacity-40">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/25"><Play size={18} className="text-emerald-300" /></span>
              <span className="flex-1">
                <span className="block font-display text-sm font-extrabold text-emerald-300">Assistir anúncio (+10 energia)</span>
                <span className="block text-[10px] font-bold text-white/50">Restam {adsLeft} hoje • 100% fictício, 0% paciência</span>
              </span>
            </button>
            <div className="text-center text-[10px] font-bold text-white/35">
              Impaciente demais? A Loja vende recargas instantâneas por gemas. <Star size={9} className="inline fill-amber-400 text-amber-400" />
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
