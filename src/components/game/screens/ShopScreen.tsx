"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingBag, Gem, Ticket, Zap, Coins, Sparkles, Package, Timer } from "lucide-react";
import { useGame } from "../GameShell";
import { SectionTitle, Modal, BigButton } from "../ui";
import { SHOP_OFFERS, HERO_MAP, RARITIES, ShopOffer } from "@/game/data";
import { sfx } from "../sfx";

interface LootItem { key?: string; amount: number; kind: string }

const OFFER_ART: Record<string, { color: string; icon: typeof Package }> = {
  chest_small: { color: "#c084fc", icon: Package },
  chest_big: { color: "#fbbf24", icon: Package },
  energy_refill: { color: "#4ade80", icon: Zap },
  tickets5: { color: "#38bdf8", icon: Ticket },
  gold_pack: { color: "#f59e0b", icon: Coins },
};

export default function ShopScreen() {
  const { state, call, notify } = useGame();
  const p = state.player;
  const [loot, setLoot] = useState<{ name: string; items: LootItem[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const buy = async (offer: ShopOffer) => {
    if (p.gems < offer.priceGems) { notify("Gemas insuficientes! Vença batalhas, complete missões ou suba de nível.", "error"); return; }
    setBusy(offer.id);
    const res = await call<{ loot: LootItem[]; offer: string }>("shop", { offerId: offer.id });
    setBusy(null);
    if (!res.ok) { notify(res.error ?? "Erro", "error"); return; }
    const data = res as unknown as { loot: LootItem[]; offer: string };
    sfx.reveal(offer.id.startsWith("chest") ? "epic" : "rare");
    setLoot({ name: data.offer, items: data.loot ?? [] });
  };

  return (
    <div className="space-y-5">
      <SectionTitle icon={ShoppingBag} title="Loja do Chefão" sub="tudo por gemas do jogo — aqui ninguém pede o cartão da sua mãe" color="#f472b6" />

      {/* destaque */}
      <button onClick={() => buy(SHOP_OFFERS[1])} disabled={busy !== null}
        className="toy toy-press relative w-full overflow-hidden p-4 text-left pulse-glow" style={{ ["--glow" as string]: "rgba(251,191,36,.4)" }}>
        <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url(/img/portal.jpg)" }} />
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/25 border-2 border-amber-300/60 anim-floaty">
            <Package size={28} className="text-amber-300" />
          </span>
          <div className="flex-1">
            <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[8px] font-black uppercase tracking-widest text-white">Oferta do Chefe</span>
            <div className="font-display text-lg font-extrabold text-pop">Baú de Cristal Real</div>
            <div className="text-[10px] font-bold text-white/60">70–100 fragmentos + 5 tickets de automação. O atalho dos impacientes.</div>
          </div>
          <span className="flex items-center gap-1 rounded-xl bg-purple-400/25 border border-purple-300/50 px-2.5 py-1.5 font-display text-sm font-extrabold text-purple-200">
            <Gem size={14} /> {SHOP_OFFERS[1].priceGems}
          </span>
        </div>
      </button>

      {/* grade de ofertas */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {SHOP_OFFERS.map((offer) => {
          const art = OFFER_ART[offer.id];
          const Icon = art.icon;
          return (
            <motion.div key={offer.id} whileTap={{ scale: 0.98 }} className="toy relative overflow-hidden p-3.5">
              {offer.tag && (
                <span className="absolute right-0 top-0 rounded-bl-xl bg-rose-500 px-2 py-0.5 text-[8px] font-black uppercase tracking-widest">{offer.tag}</span>
              )}
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl border-2"
                  style={{ background: `${art.color}1e`, borderColor: `${art.color}66`, boxShadow: `0 0 14px ${art.color}33` }}>
                  <Icon size={22} style={{ color: art.color }} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-display text-sm font-extrabold leading-tight">{offer.name}</div>
                  <p className="mt-0.5 text-[10px] font-bold leading-snug text-white/55">{offer.desc}</p>
                </div>
              </div>
              <BigButton color="#8b5cf6" onClick={() => buy(offer)} disabled={busy !== null || p.gems < offer.priceGems}
                className="mt-3 w-full !py-2 !text-xs">
                <Gem size={13} /> Comprar — {offer.priceGems}
              </BigButton>
            </motion.div>
          );
        })}
      </div>

      {/* nota de rodapé satírica */}
      <div className="toy flex items-start gap-2.5 p-3.5">
        <Timer size={18} className="mt-0.5 shrink-0 text-white/40" />
        <p className="text-[10.5px] font-bold leading-relaxed text-white/50">
          No MegaBrawl original, esta loja aceitaria dinheiro de verdade e famílias entrariam em terapia.
          Nesta versão, tudo se compra com gemas ganhas jogando — o grind é real, a fatura é zero.
        </p>
      </div>

      {/* modal de loot */}
      <Modal open={!!loot} onClose={() => setLoot(null)}>
        {loot && (
          <div className="text-center">
            <motion.div initial={{ scale: 0.5, rotate: -6 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", damping: 10 }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/20 border-2 border-amber-300/60"
              style={{ boxShadow: "0 0 30px rgba(251,191,36,.45)" }}>
              <Package size={30} className="text-amber-300" />
            </motion.div>
            <h3 className="mt-2 font-display text-xl font-extrabold text-pop">{loot.name} aberto!</h3>
            <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto">
              <AnimatePresence>
                {loot.items.map((item, i) => {
                  const def = item.key ? HERO_MAP[item.key] : null;
                  const r = def ? RARITIES[def.rarity] : null;
                  return (
                    <motion.div key={i} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 }}
                      className="flex items-center justify-between rounded-xl border px-3 py-2"
                      style={{ borderColor: r ? `${r.color}44` : "rgba(255,255,255,.12)", background: r ? `${r.color}12` : "rgba(0,0,0,.3)" }}>
                      <span className="flex items-center gap-2 text-xs font-extrabold">
                        {item.kind === "frags" && <Sparkles size={13} style={{ color: r?.color }} />}
                        {item.kind === "tickets" && <Ticket size={13} className="text-cyan-300" />}
                        {item.kind === "energy" && <Zap size={13} className="text-emerald-300" />}
                        {item.kind === "gold" && <Coins size={13} className="text-amber-400" />}
                        {item.kind === "frags" ? `Fragmentos de ${def?.name}` : item.kind === "tickets" ? "Tickets de Automação" : item.kind === "energy" ? "Energia" : "Ouro"}
                      </span>
                      <span className="font-display text-sm font-extrabold" style={{ color: r?.color ?? "#fff" }}>+{item.amount}</span>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
            <BigButton color="#f59e0b" onClick={() => setLoot(null)} className="mt-4 w-full">Incrível!</BigButton>
          </div>
        )}
      </Modal>
    </div>
  );
}
