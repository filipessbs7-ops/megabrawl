"use client";
import { ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Coins, Gem, Zap, Ticket, Star, Shield, Leaf, Cpu, Moon, Flame, Swords,
  Heart, Target, Wind, Sparkles, X, Crown, LucideIcon,
} from "lucide-react";
import { FactionKey, FACTIONS, RarityKey, RARITIES, HeroDef, AvatarSpec, SKIN_MAP } from "@/game/data";
import { OwnedHero } from "./client";
import HeroAvatar from "./HeroAvatar";

export const FactionIcons: Record<FactionKey, LucideIcon> = {
  guardian: Shield, tech: Cpu, wild: Leaf, umbral: Moon, forge: Flame,
};

export function FactionBadge({ faction, size = 14, showName = false }: { faction: FactionKey; size?: number; showName?: boolean }) {
  const Icon = FactionIcons[faction];
  const f = FACTIONS[faction];
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide"
      style={{ background: `${f.color}26`, color: f.color, border: `1px solid ${f.color}55` }}>
      <Icon size={size - 3} strokeWidth={3} />
      {showName && f.name}
    </span>
  );
}

export const CurrencyIcons = { gold: Coins, gems: Gem, energy: Zap, tickets: Ticket };

export function CurrencyChip({ kind, value, onAdd }: { kind: "gold" | "gems" | "energy" | "tickets"; value: number; onAdd?: () => void }) {
  const styles: Record<string, { bg: string; fg: string; icon: LucideIcon }> = {
    gold: { bg: "rgba(251,191,36,.14)", fg: "#fbbf24", icon: Coins },
    gems: { bg: "rgba(192,132,252,.14)", fg: "#c084fc", icon: Gem },
    energy: { bg: "rgba(74,222,128,.14)", fg: "#4ade80", icon: Zap },
    tickets: { bg: "rgba(56,189,248,.14)", fg: "#38bdf8", icon: Ticket },
  };
  const s = styles[kind];
  const Icon = s.icon;
  return (
    <button onClick={onAdd} className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-black toy-press"
      style={{ background: s.bg, border: `1px solid ${s.fg}44`, color: s.fg }}>
      <Icon size={13} strokeWidth={2.8} />
      <span className="tabular-nums text-white">{value.toLocaleString("pt-BR")}</span>
      {onAdd && <span className="text-[10px] leading-none opacity-80">+</span>}
    </button>
  );
}

export function StarRow({ stars, size = 13, max = 6 }: { stars: number; size?: number; max?: number }) {
  return (
    <span className="inline-flex gap-0.5">
      {Array.from({ length: max }, (_, i) => (
        <Star key={i} size={size} strokeWidth={2.5}
          className={i < stars ? "fill-amber-400 text-amber-300 drop-shadow-[0_0_4px_rgba(251,191,36,.8)]" : "text-white/20 fill-white/10"} />
      ))}
    </span>
  );
}

export function mergedSpec(def: HeroDef, skinKey?: string): AvatarSpec {
  if (!skinKey) return def.avatar;
  const skin = SKIN_MAP[skinKey];
  if (!skin) return def.avatar;
  return { ...def.avatar, ...skin.palette };
}

export function HeroCard({
  def, owned, skinKey, onClick, selected, dimmed,
}: {
  def: HeroDef; owned?: OwnedHero; skinKey?: string; onClick?: () => void; selected?: boolean; dimmed?: boolean;
}) {
  const r = RARITIES[def.rarity];
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`relative flex flex-col items-center gap-1 rounded-2xl border-2 p-2 pt-2.5 transition-all ${selected ? "scale-[1.03]" : ""}`}
      style={{
        background: `linear-gradient(170deg, ${r.color}30, rgba(10,5,30,.6) 60%)`,
        borderColor: selected ? "#fde047" : `${r.color}66`,
        boxShadow: selected ? "0 0 24px rgba(253,224,71,.35), 0 4px 0 rgba(0,0,0,.4)" : `0 4px 0 rgba(0,0,0,.4), 0 0 14px ${r.glow}`,
        opacity: dimmed ? 0.4 : 1,
        filter: dimmed ? "saturate(.3)" : undefined,
      }}
    >
      {def.rarity === "legendary" && <span className="absolute inset-0 rounded-2xl shimmer pointer-events-none" />}
      <div className={`${def.rarity === "legendary" ? "pulse-glow" : ""}`} style={{ ["--glow" as string]: r.glow }}>
        <HeroAvatar spec={mergedSpec(def, skinKey)} stars={owned?.stars ?? 1} rarityColor={r.color}
          factionColor={FACTIONS[def.faction].color} shiny={(owned?.stars ?? 1) >= 5} size={64} />
      </div>
      <div className="text-center leading-tight">
        <div className="font-display text-[13px] font-bold text-pop">{def.name}</div>
        <StarRow stars={owned?.stars ?? 1} size={10} />
      </div>
      {owned ? (
        <span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] font-black text-white/90">Nv. {owned.level}</span>
      ) : (
        <span className="rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-black text-white/50">BLOQUEADO</span>
      )}
    </motion.button>
  );
}

export function Bar({ value, max, color, height = 8, glow }: { value: number; max: number; color: string; height?: number; glow?: boolean }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className="w-full overflow-hidden rounded-full bg-black/50" style={{ height }}>
      <div className="h-full rounded-full transition-all duration-300"
        style={{
          width: `${pct}%`,
          background: `linear-gradient(180deg, ${color}, ${color}aa)`,
          boxShadow: glow ? `0 0 8px ${color}` : undefined,
        }} />
    </div>
  );
}

export function Modal({ open, onClose, children, wide }: { open: boolean; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ background: "rgba(5,2,18,.78)", backdropFilter: "blur(6px)" }}
          onClick={onClose}>
          <motion.div
            initial={{ y: 60, scale: 0.94, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 40, scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", damping: 24, stiffness: 300 }}
            className={`relative max-h-[88vh] w-full overflow-y-auto toy p-4 sm:p-5 ${wide ? "max-w-3xl" : "max-w-md"}`}
            style={{ background: "linear-gradient(165deg, #2a1656, #150a33 70%)" }}
            onClick={(e) => e.stopPropagation()}>
            <button onClick={onClose} className="absolute right-3 top-3 z-10 rounded-full bg-black/45 p-1.5 text-white/70 hover:text-white transition-colors">
              <X size={18} strokeWidth={3} />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function BigButton({ children, onClick, color = "#f59e0b", disabled, className = "" }: {
  children: ReactNode; onClick?: () => void; color?: string; disabled?: boolean; className?: string;
}) {
  return (
    <button onClick={onClick} disabled={disabled}
      className={`toy-press flex items-center justify-center gap-2 rounded-2xl border-b-4 px-5 py-3 font-display text-base font-extrabold uppercase tracking-wider text-white text-pop disabled:cursor-not-allowed ${className}`}
      style={{ background: `linear-gradient(180deg, ${color}, ${color}bb)`, borderColor: "rgba(0,0,0,.35)", textShadow: "0 2px 0 rgba(0,0,0,.35)" }}>
      {children}
    </button>
  );
}

export function SectionTitle({ icon: Icon, title, sub, color = "#fbbf24" }: { icon: LucideIcon; title: string; sub?: string; color?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="rounded-xl p-2" style={{ background: `${color}22`, border: `1px solid ${color}55`, boxShadow: `0 0 14px ${color}33` }}>
        <Icon size={18} style={{ color }} strokeWidth={2.6} />
      </span>
      <div>
        <h2 className="font-display text-lg font-extrabold leading-none text-pop uppercase tracking-wide">{title}</h2>
        {sub && <p className="text-[11px] font-bold text-white/55">{sub}</p>}
      </div>
    </div>
  );
}

export const PowerIcon = Swords;
export const HpIcon = Heart;
export const CritIcon = Target;
export const SpdIcon = Wind;
export const SparkIcon = Sparkles;
export const CrownIcon = Crown;
