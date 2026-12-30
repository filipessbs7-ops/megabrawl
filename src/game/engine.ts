// ============================================================
// Motor de combate MegaBrawl — simulação determinística por ticks.
// Emite uma linha do tempo de eventos que o cliente usa p/ replay.
// ============================================================
import {
  HeroDef,
  HERO_MAP,
  SKIN_CRITD_BONUS,
  SKIN_SPD_BONUS,
  FactionKey,
  mulberry32,
} from "./data";

export interface LoadUnit {
  key: string;
  level: number;
  stars: number;
  x: number; // 0..3 coluna
  y: number; // 0..1 linha local
  skin?: string;
}

export interface UnitStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critC: number;
  critD: number;
  manaMax: number;
  manaStart: number;
  range: number;
}

export function computeStats(def: HeroDef, level: number, stars: number, skin?: string): UnitStats {
  const lvlMult = 1 + 0.09 * (level - 1);
  const hpMult = 1 + 0.1 * (level - 1);
  const starMult = Math.pow(1.28, stars - 1);
  const spdSkin = skin ? 1 + SKIN_SPD_BONUS : 1;
  const critDSkin = skin ? SKIN_CRITD_BONUS : 0;
  return {
    hp: Math.round(def.base.hp * hpMult * starMult),
    atk: Math.round(def.base.atk * lvlMult * starMult),
    def: def.base.def + (level - 1) * 0.7 + (stars - 1) * 4,
    spd: def.base.spd * spdSkin,
    critC: def.base.critC,
    critD: def.base.critD + critDSkin,
    manaMax: def.base.manaMax,
    manaStart: def.base.manaStart,
    range: def.range,
  };
}

export type BattleEvent = Record<string, unknown> & { t: number; ev: string };

interface RunUnit {
  id: string;
  side: "A" | "B";
  key: string;
  def: HeroDef;
  level: number;
  stars: number;
  skin?: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  sh: number; // escudo
  mana: number;
  stats: UnitStats;
  atkCd: number;
  stunT: number;
  buffAtkUntil: number;
  buffAtkMult: number;
  dead: boolean;
  regenAcc: number;
  regenPct: number; // fração do HP max a cada 2s
}

export interface BattleResult {
  events: BattleEvent[];
  winner: "A" | "B" | "draw";
  duration: number;
  hpFracA: number;
  survivorsA: number;
  statsA: { dmg: Record<string, number>; heal: Record<string, number> };
  statsB: { dmg: Record<string, number>; heal: Record<string, number> };
}

const DT = 0.1; // 100ms por tick
const MAX_T = 45; // segundos
const MOVE_SPD = 1.5; // células por segundo
export const MANA_PER_ATTACK = 12;
export const MANA_PER_HIT = 8;

function synergyMods(units: LoadUnit[]) {
  const byKey: Record<string, boolean> = {};
  const counts: Partial<Record<FactionKey, number>> = {};
  for (const u of units) {
    if (byKey[u.key]) continue;
    byKey[u.key] = true;
    const f = HERO_MAP[u.key].faction;
    counts[f] = (counts[f] ?? 0) + 1;
  }
  let defMult = 1, hpMult = 1, spdMult = 1, atkMult = 1, critAdd = 0, manaAdd = 0, startShieldPct = 0, regenPct = 0;
  const g = counts.guardian ?? 0;
  if (g >= 4) { defMult += 0.55; startShieldPct += 0.25; } else if (g >= 2) { defMult += 0.25; startShieldPct += 0.12; }
  const t = counts.tech ?? 0;
  if (t >= 4) { spdMult += 0.32; manaAdd += 35; } else if (t >= 2) { spdMult += 0.15; manaAdd += 15; }
  const w = counts.wild ?? 0;
  if (w >= 4) { hpMult += 0.32; regenPct += 0.03; } else if (w >= 2) { hpMult += 0.15; regenPct += 0.015; }
  const u = counts.umbral ?? 0;
  if (u >= 4) critAdd += 0.3; else if (u >= 2) critAdd += 0.15;
  const f = counts.forge ?? 0;
  if (f >= 4) atkMult += 0.45; else if (f >= 2) atkMult += 0.22;
  return { defMult, hpMult, spdMult, atkMult, critAdd, manaAdd, startShieldPct, regenPct, counts };
}

export function synergySummary(team: LoadUnit[]) {
  const s = synergyMods(team);
  const out: { faction: FactionKey; count: number; active: number }[] = [];
  for (const k of Object.keys(s.counts) as FactionKey[]) {
    const c = s.counts[k] ?? 0;
    out.push({ faction: k, count: c, active: c >= 4 ? 2 : c >= 2 ? 1 : 0 });
  }
  return out.sort((a, b) => b.count - a.count);
}

function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function simulate(teamA: LoadUnit[], teamB: LoadUnit[], seed: number): BattleResult {
  const rand = mulberry32(seed);
  const events: BattleEvent[] = [];
  const modsA = synergyMods(teamA);
  const modsB = synergyMods(teamB);
  const units: RunUnit[] = [];
  const statsA = { dmg: {} as Record<string, number>, heal: {} as Record<string, number> };
  const statsB = { dmg: {} as Record<string, number>, heal: {} as Record<string, number> };

  const build = (team: LoadUnit[], side: "A" | "B", mods: ReturnType<typeof synergyMods>) => {
    team.forEach((u, i) => {
      const def = HERO_MAP[u.key];
      if (!def) return;
      const st = computeStats(def, u.level, u.stars, u.skin);
      const maxHp = Math.round(st.hp * mods.hpMult);
      const worldY = side === "A" ? u.y : 3 - u.y; // A embaixo (y 0..1 → fica em 0..1 perto do fundo), B espelhado no topo
      const yy = side === "A" ? 2 + u.y : 1 - u.y; // A ocupa linhas 2..3 (base), B ocupa 0..1 (topo)
      void worldY;
      const run: RunUnit = {
        id: `${side}${i}`,
        side,
        key: u.key,
        def,
        level: u.level,
        stars: u.stars,
        skin: u.skin,
        x: u.x + (rand() - 0.5) * 0.06,
        y: yy,
        hp: maxHp,
        maxHp,
        sh: Math.round(maxHp * mods.startShieldPct),
        mana: Math.min(st.manaMax, st.manaStart + mods.manaAdd),
        stats: {
          ...st,
          atk: Math.round(st.atk * mods.atkMult),
          def: st.def * mods.defMult,
          spd: st.spd * mods.spdMult,
          critC: Math.min(0.9, st.critC + mods.critAdd),
        },
        atkCd: 0.3 + rand() * 0.5,
        stunT: 0,
        buffAtkUntil: 0,
        buffAtkMult: 1,
        dead: false,
        regenAcc: 0,
        regenPct: mods.regenPct,
      };
      units.push(run);
      events.push({
        t: 0, ev: "sp", a: run.id, key: def.key, lvl: u.level, st: u.stars,
        x: round2(run.x), y: run.y, hp: run.maxHp, mx: run.maxHp, mn: run.mana,
        mnMax: st.manaMax, rg: st.range, sk: u.skin ?? null, sh: run.sh,
      });
      if (run.sh > 0) events.push({ t: 0, ev: "shd", tgt: run.id, v: run.sh, sh: run.sh });
    });
  };
  build(teamA, "A", modsA);
  build(teamB, "B", modsB);

  const aliveOf = (s: "A" | "B") => units.filter((u) => u.side === s && !u.dead);

  const applyDamage = (
    src: RunUnit | null,
    tgt: RunUnit,
    raw: number,
    canCrit: boolean,
    nowMs: number
  ): { dmg: number; crit: boolean; killed: boolean } => {
    const reduced = raw * (100 / (100 + tgt.stats.def * 3.2));
    let crit = false;
    let amount = reduced * (0.92 + rand() * 0.16);
    if (canCrit && src && rand() < src.stats.critC) {
      crit = true;
      amount *= src.stats.critD;
    }
    const dmg = Math.max(1, Math.round(amount));
    let remaining = dmg;
    if (tgt.sh > 0) {
      const absorbed = Math.min(tgt.sh, remaining);
      tgt.sh -= absorbed;
      remaining -= absorbed;
    }
    tgt.hp = Math.max(0, tgt.hp - remaining);
    if (src) {
      const bucket = src.side === "A" ? statsA : statsB;
      bucket.dmg[src.id] = (bucket.dmg[src.id] ?? 0) + dmg;
    }
    tgt.mana = Math.min(tgt.stats.manaMax, tgt.mana + MANA_PER_HIT);
    let killed = false;
    if (tgt.hp <= 0 && !tgt.dead) {
      tgt.dead = true;
      killed = true;
      events.push({ t: nowMs, ev: "die", tgt: tgt.id });
    }
    return { dmg, crit, killed };
  };

  const applyHeal = (src: RunUnit, tgt: RunUnit, amount: number, nowMs: number) => {
    const v = Math.min(Math.round(amount), tgt.maxHp - tgt.hp);
    if (v <= 0) return 0;
    tgt.hp += v;
    const bucket = src.side === "A" ? statsA : statsB;
    bucket.heal[src.id] = (bucket.heal[src.id] ?? 0) + v;
    return v;
  };

  const castAbility = (u: RunUnit, nowMs: number, enemies: RunUnit[], allies: RunUnit[]) => {
    const ab = u.def.ability;
    const fx: Record<string, unknown>[] = [];
    const p = ab.power;
    const atkNow = u.stats.atk * (nowMs < u.buffAtkUntil ? u.buffAtkMult : 1);
    switch (ab.kind) {
      case "nova": {
        for (const e of enemies) {
          if (dist(u, e) <= 2.4) {
            const r = applyDamage(u, e, atkNow * p, true, nowMs);
            fx.push({ tgt: e.id, typ: "dmg", v: r.dmg, hp: e.hp, sh: e.sh, c: r.crit, k: r.killed });
          }
        }
        break;
      }
      case "snipe": {
        const e = enemies.reduce((a, b) => (dist(u, a) > dist(u, b) ? a : b));
        const r = applyDamage(u, e, atkNow * p, true, nowMs);
        fx.push({ tgt: e.id, typ: "dmg", v: r.dmg, hp: e.hp, sh: e.sh, c: r.crit, k: r.killed });
        break;
      }
      case "execute": {
        const e = enemies.reduce((a, b) => (dist(u, a) < dist(u, b) ? a : b));
        const bonus = e.hp / e.maxHp < 0.4 ? 1.8 : 1;
        const r = applyDamage(u, e, atkNow * p * bonus, true, nowMs);
        fx.push({ tgt: e.id, typ: "dmg", v: r.dmg, hp: e.hp, sh: e.sh, c: r.crit, k: r.killed });
        break;
      }
      case "stunStrike": {
        for (const e of enemies) {
          if (dist(u, e) <= 1.9) {
            const r = applyDamage(u, e, atkNow * p, false, nowMs);
            e.stunT = Math.max(e.stunT, 1.6);
            fx.push({ tgt: e.id, typ: "dmg", v: r.dmg, hp: e.hp, sh: e.sh, c: false, k: r.killed, stun: 1600 });
          }
        }
        break;
      }
      case "blink": {
        const e = enemies.reduce((a, b) => (dist(u, a) > dist(u, b) ? a : b));
        const ang = Math.atan2(e.y - u.y, e.x - u.x);
        u.x = e.x - Math.cos(ang) * 0.8;
        u.y = e.y - Math.sin(ang) * 0.8;
        events.push({ t: nowMs, ev: "mv", a: u.id, x: round2(u.x), y: round2(u.y) });
        const r = applyDamage(u, e, atkNow * p, true, nowMs);
        fx.push({ tgt: e.id, typ: "dmg", v: r.dmg, hp: e.hp, sh: e.sh, c: r.crit, k: r.killed });
        break;
      }
      case "healLowest": {
        const a = allies.reduce((m, b) => (b.hp / b.maxHp < m.hp / m.maxHp ? b : m));
        const v = applyHeal(u, a, a.maxHp * p, nowMs);
        fx.push({ tgt: a.id, typ: "heal", v, hp: a.hp });
        break;
      }
      case "healAll": {
        for (const a of allies) {
          const v = applyHeal(u, a, a.maxHp * p, nowMs);
          if (v > 0) fx.push({ tgt: a.id, typ: "heal", v, hp: a.hp });
        }
        break;
      }
      case "shieldAll": {
        for (const a of allies) {
          const add = Math.round(a.maxHp * p);
          a.sh = Math.min(a.maxHp, a.sh + add);
          fx.push({ tgt: a.id, typ: "shield", v: add, sh: a.sh });
        }
        break;
      }
      case "shieldSelf": {
        const add = Math.round(u.maxHp * p);
        u.sh = Math.min(u.maxHp, u.sh + add);
        fx.push({ tgt: u.id, typ: "shield", v: add, sh: u.sh });
        break;
      }
      case "buffAll": {
        // Aurelion: dano em área + buff
        for (const e of enemies) {
          if (dist(u, e) <= 2.2) {
            const r = applyDamage(u, e, atkNow * p, true, nowMs);
            fx.push({ tgt: e.id, typ: "dmg", v: r.dmg, hp: e.hp, sh: e.sh, c: r.crit, k: r.killed });
          }
        }
        for (const a of allies) {
          a.buffAtkUntil = nowMs + 6000;
          a.buffAtkMult = 1.25;
          fx.push({ tgt: a.id, typ: "buff", v: 0.25 });
        }
        break;
      }
    }
    u.mana = 0;
    events.push({ t: nowMs, ev: "cast", a: u.id, ab: ab.name, kind: ab.kind, fx });
  };

  let winner: "A" | "B" | "draw" = "draw";
  let t = 0;
  while (t < MAX_T) {
    const nowMs = Math.round(t * 1000);
    const aliveA = aliveOf("A");
    const aliveB = aliveOf("B");
    if (aliveA.length === 0 || aliveB.length === 0) {
      winner = aliveA.length > 0 ? "A" : "B";
      break;
    }
    for (const u of units) {
      if (u.dead) continue;
      if (u.stunT > 0) { u.stunT -= DT; continue; }
      const foes = (u.side === "A" ? aliveB : aliveA).filter((e) => !e.dead);
      if (foes.length === 0) continue;
      // regen da facção Selva
      if (u.regenPct > 0) {
        u.regenAcc += DT;
        if (u.regenAcc >= 2) {
          u.regenAcc = 0;
          const v = Math.min(Math.round(u.maxHp * u.regenPct), u.maxHp - u.hp);
          if (v > 0) {
            u.hp += v;
            events.push({ t: nowMs, ev: "heal", tgt: u.id, v, hp: u.hp });
          }
        }
      }
      // conjura habilidade com mana cheia
      if (u.mana >= u.stats.manaMax) {
        const allies = (u.side === "A" ? aliveOf("A") : aliveOf("B")).filter((a) => !a.dead);
        castAbility(u, nowMs, foes, allies);
        continue;
      }
      // alvo mais próximo
      const target = foes.reduce((a, b) => (dist(u, a) < dist(u, b) ? a : b));
      const d = dist(u, target);
      if (d > u.stats.range * 0.95) {
        const step = Math.min(MOVE_SPD * DT, d - u.stats.range * 0.9);
        if (step > 0) {
          u.x += ((target.x - u.x) / d) * step;
          u.y += ((target.y - u.y) / d) * step;
          if (Math.round(t * 10) % 2 === 0)
            events.push({ t: nowMs, ev: "mv", a: u.id, x: round2(u.x), y: round2(u.y) });
        }
        u.atkCd = Math.min(u.atkCd, 0.25);
      } else {
        u.atkCd -= DT;
        if (u.atkCd <= 0) {
          u.atkCd = 1 / u.stats.spd;
          const atkNow = u.stats.atk * (nowMs < u.buffAtkUntil ? u.buffAtkMult : 1);
          const r = applyDamage(u, target, atkNow, true, nowMs);
          u.mana = Math.min(u.stats.manaMax, u.mana + MANA_PER_ATTACK);
          events.push({
            t: nowMs, ev: "atk", a: u.id, tgt: target.id, v: r.dmg, c: r.crit,
            hp: target.hp, sh: target.sh, k: r.killed, rg: u.stats.range,
          });
        }
      }
    }
    t += DT;
  }

  if (winner === "draw") {
    const hpFrac = (s: "A" | "B") =>
      units.filter((u) => u.side === s).reduce((acc, u) => acc + u.hp / u.maxHp, 0) /
      Math.max(1, units.filter((u) => u.side === s).length);
    const fa = hpFrac("A"), fb = hpFrac("B");
    winner = Math.abs(fa - fb) < 0.02 ? "draw" : fa > fb ? "A" : "B";
  }
  const duration = Math.round(Math.min(t, MAX_T) * 1000);
  events.push({ t: duration, ev: "end", w: winner });
  const sideA = units.filter((u) => u.side === "A");
  const hpFracA = sideA.reduce((acc, u) => acc + u.hp / u.maxHp, 0) / Math.max(1, sideA.length);
  const survivorsA = sideA.filter((u) => !u.dead).length;
  return { events, winner, duration, hpFracA, survivorsA, statsA, statsB };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
