// ============================================================
// MegaBrawl: Guardiões da Cidade — Dados estáticos do jogo
// Compartilhado entre servidor e cliente.
// ============================================================

export type FactionKey = "guardian" | "tech" | "wild" | "umbral" | "forge";
export type RoleKey = "tank" | "fighter" | "ranged" | "support" | "assassin";
export type RarityKey = "common" | "rare" | "epic" | "legendary";

export interface AvatarSpec {
  body: string; // cor principal
  belly: string; // cor secundária
  accent: string; // detalhes
  ears: "round" | "pointy" | "horn" | "antenna" | "floppy" | "spikes" | "none";
  eyes: "happy" | "fierce" | "robot" | "sleepy";
  extra: "none" | "leaf" | "mohawk" | "crystal" | "band" | "flame" | "bolt" | "crown" | "scarf" | "bubble";
  mouth: "smile" | "grin" | "open";
}

export type AbilityKind =
  | "nova"
  | "snipe"
  | "execute"
  | "stunStrike"
  | "blink"
  | "healLowest"
  | "healAll"
  | "shieldAll"
  | "shieldSelf"
  | "buffAll";

export interface AbilityDef {
  name: string;
  desc: string;
  kind: AbilityKind;
  power: number; // multiplicador de ATK (dano) ou de HP máx (cura/escudo)
}

export interface HeroDef {
  key: string;
  name: string;
  title: string;
  faction: FactionKey;
  role: RoleKey;
  rarity: RarityKey;
  range: number; // alcance em células (1 = corpo a corpo)
  base: {
    hp: number;
    atk: number;
    def: number;
    spd: number; // ataques por segundo
    critC: number; // 0..1
    critD: number; // multiplicador
    manaMax: number;
    manaStart: number;
  };
  ability: AbilityDef;
  avatar: AvatarSpec;
}

export const FACTIONS: Record<
  FactionKey,
  { name: string; color: string; glow: string; desc: string; bonus2: string; bonus4: string }
> = {
  guardian: {
    name: "Guardiões",
    color: "#60a5fa",
    glow: "rgba(96,165,250,.45)",
    desc: "A linha de frente da cidade.",
    bonus2: "+25% DEF e escudo inicial de 12% HP",
    bonus4: "+55% DEF e escudo inicial de 25% HP",
  },
  tech: {
    name: "Núcleo Tec",
    color: "#facc15",
    glow: "rgba(250,204,21,.45)",
    desc: "Engenhocas e raios de Neon City.",
    bonus2: "+15% velocidade de ataque e +15 mana inicial",
    bonus4: "+32% velocidade de ataque e +35 mana inicial",
  },
  wild: {
    name: "Filhos da Selva",
    color: "#4ade80",
    glow: "rgba(74,222,128,.45)",
    desc: "A natureza tomou os telhados.",
    bonus2: "+15% HP máximo e regenera 1.5% HP/2s",
    bonus4: "+32% HP máximo e regenera 3% HP/2s",
  },
  umbral: {
    name: "Pacto Umbral",
    color: "#c084fc",
    glow: "rgba(192,132,252,.45)",
    desc: "Sombras que sorriem no escuro.",
    bonus2: "+15% chance de crítico",
    bonus4: "+30% chance de crítico",
  },
  forge: {
    name: "Forja Ancestral",
    color: "#fb923c",
    glow: "rgba(251,146,60,.45)",
    desc: "Fogo antigo sob a cidade.",
    bonus2: "+22% ATK",
    bonus4: "+45% ATK",
  },
};

export const ROLES: Record<RoleKey, { name: string; color: string }> = {
  tank: { name: "Tanque", color: "#60a5fa" },
  fighter: { name: "Lutador", color: "#fb923c" },
  ranged: { name: "Atirador", color: "#4ade80" },
  support: { name: "Suporte", color: "#f472b6" },
  assassin: { name: "Assassino", color: "#c084fc" },
};

export const RARITIES: Record<
  RarityKey,
  { name: string; color: string; glow: string; weight: number; dupeFrags: number }
> = {
  common: { name: "Comum", color: "#9ca3af", glow: "rgba(156,163,175,.4)", weight: 72, dupeFrags: 10 },
  rare: { name: "Raro", color: "#38bdf8", glow: "rgba(56,189,248,.5)", weight: 22, dupeFrags: 20 },
  epic: { name: "Épico", color: "#c084fc", glow: "rgba(192,132,252,.55)", weight: 5, dupeFrags: 40 },
  legendary: { name: "Lendário", color: "#fbbf24", glow: "rgba(251,191,36,.6)", weight: 1, dupeFrags: 80 },
};

export const HEROES: HeroDef[] = [
  {
    key: "rocky",
    name: "Rocky",
    title: "o Lajes Vivo",
    faction: "guardian",
    role: "tank",
    rarity: "common",
    range: 1,
    base: { hp: 1050, atk: 52, def: 26, spd: 0.72, critC: 0.08, critD: 1.5, manaMax: 100, manaStart: 30 },
    ability: { name: "Parede de Concreto", desc: "Ganha um escudo gigante de 35% do HP máximo.", kind: "shieldSelf", power: 0.35 },
    avatar: { body: "#94a3b8", belly: "#cbd5e1", accent: "#64748b", ears: "none", eyes: "happy", extra: "mohawk", mouth: "smile" },
  },
  {
    key: "boltz",
    name: "Boltz",
    title: "o Esquilo-Volts",
    faction: "tech",
    role: "ranged",
    rarity: "common",
    range: 3,
    base: { hp: 560, atk: 74, def: 10, spd: 1.0, critC: 0.15, critD: 1.6, manaMax: 100, manaStart: 20 },
    ability: { name: "Descarga Total", desc: "Dispara um raio no inimigo mais distante causando 260% de ATK.", kind: "snipe", power: 2.6 },
    avatar: { body: "#facc15", belly: "#fef08a", accent: "#a16207", ears: "pointy", eyes: "happy", extra: "bolt", mouth: "grin" },
  },
  {
    key: "broto",
    name: "Broto",
    title: "Semente Bélica",
    faction: "wild",
    role: "support",
    rarity: "common",
    range: 3,
    base: { hp: 640, atk: 50, def: 12, spd: 0.85, critC: 0.1, critD: 1.5, manaMax: 90, manaStart: 30 },
    ability: { name: "Chuva de Pólen", desc: "Cura o aliado mais ferido em 30% do HP máximo.", kind: "healLowest", power: 0.3 },
    avatar: { body: "#4ade80", belly: "#bbf7d0", accent: "#15803d", ears: "floppy", eyes: "happy", extra: "leaf", mouth: "smile" },
  },
  {
    key: "chispa",
    name: "Chispa",
    title: "Raposa do Estacionamento",
    faction: "forge",
    role: "fighter",
    rarity: "rare",
    range: 1,
    base: { hp: 820, atk: 82, def: 16, spd: 0.95, critC: 0.18, critD: 1.7, manaMax: 100, manaStart: 25 },
    ability: { name: "Roda de Fogo", desc: "Explode em chamas, ferindo todos os inimigos próximos em 190% de ATK.", kind: "nova", power: 1.9 },
    avatar: { body: "#fb923c", belly: "#fed7aa", accent: "#c2410c", ears: "pointy", eyes: "fierce", extra: "flame", mouth: "grin" },
  },
  {
    key: "nyx",
    name: "Nyx",
    title: "a Gata da Meia-Noite",
    faction: "umbral",
    role: "assassin",
    rarity: "rare",
    range: 1,
    base: { hp: 640, atk: 96, def: 10, spd: 1.1, critC: 0.25, critD: 1.9, manaMax: 100, manaStart: 15 },
    ability: { name: "Salto Umbral", desc: "Teleporta-se até o inimigo mais distante e golpeia com 240% de ATK.", kind: "blink", power: 2.4 },
    avatar: { body: "#a78bfa", belly: "#ddd6fe", accent: "#5b21b6", ears: "pointy", eyes: "fierce", extra: "scarf", mouth: "grin" },
  },
  {
    key: "tita",
    name: "T.I.T.A.",
    title: "Unidade de Choque",
    faction: "tech",
    role: "tank",
    rarity: "rare",
    range: 1,
    base: { hp: 1180, atk: 58, def: 30, spd: 0.68, critC: 0.06, critD: 1.5, manaMax: 110, manaStart: 40 },
    ability: { name: "Campo de Força", desc: "Concede a todos os aliados um escudo de 18% do HP máximo.", kind: "shieldAll", power: 0.18 },
    avatar: { body: "#38bdf8", belly: "#bae6fd", accent: "#0369a1", ears: "antenna", eyes: "robot", extra: "bolt", mouth: "smile" },
  },
  {
    key: "voltz",
    name: "Dr. Voltz",
    title: "Gênio dos Raios",
    faction: "tech",
    role: "ranged",
    rarity: "epic",
    range: 3,
    base: { hp: 720, atk: 98, def: 12, spd: 0.95, critC: 0.2, critD: 1.7, manaMax: 100, manaStart: 35 },
    ability: { name: "Tempestade em Garrafa", desc: "Uma explosão elétrica atinge todos os inimigos próximos por 230% de ATK.", kind: "nova", power: 2.3 },
    avatar: { body: "#fde047", belly: "#fef9c3", accent: "#854d0e", ears: "antenna", eyes: "robot", extra: "crystal", mouth: "grin" },
  },
  {
    key: "serena",
    name: "Serena",
    title: "Mãe-Árvore",
    faction: "wild",
    role: "support",
    rarity: "epic",
    range: 3,
    base: { hp: 860, atk: 62, def: 14, spd: 0.85, critC: 0.1, critD: 1.5, manaMax: 100, manaStart: 45 },
    ability: { name: "Abraço da Floresta", desc: "Cura todos os aliados em 22% do HP máximo.", kind: "healAll", power: 0.22 },
    avatar: { body: "#34d399", belly: "#a7f3d0", accent: "#065f46", ears: "floppy", eyes: "sleepy", extra: "leaf", mouth: "smile" },
  },
  {
    key: "fenrir",
    name: "Fenrir",
    title: "Lobo do Viaduto",
    faction: "umbral",
    role: "fighter",
    rarity: "epic",
    range: 1,
    base: { hp: 940, atk: 104, def: 18, spd: 1.0, critC: 0.24, critD: 1.85, manaMax: 100, manaStart: 30 },
    ability: { name: "Uivo Caçador", desc: "Golpe brutal de 300% de ATK — dobrado se o alvo tiver menos de 40% de HP.", kind: "execute", power: 3.0 },
    avatar: { body: "#818cf8", belly: "#c7d2fe", accent: "#3730a3", ears: "pointy", eyes: "fierce", extra: "band", mouth: "open" },
  },
  {
    key: "cryomax",
    name: "Cryomax",
    title: "o Yeti da Lanchonete",
    faction: "forge",
    role: "tank",
    rarity: "legendary",
    range: 1,
    base: { hp: 1420, atk: 78, def: 34, spd: 0.7, critC: 0.1, critD: 1.5, manaMax: 110, manaStart: 45 },
    ability: { name: "Terremoto Sundae", desc: "Golpeia o chão: 180% de ATK em todos próximos e os atordoa por 1.6s.", kind: "stunStrike", power: 1.8 },
    avatar: { body: "#e0f2fe", belly: "#ffffff", accent: "#0284c7", ears: "round", eyes: "happy", extra: "crown", mouth: "grin" },
  },
  {
    key: "nebula",
    name: "Nébula",
    title: "Atiradora do Eclipse",
    faction: "umbral",
    role: "ranged",
    rarity: "legendary",
    range: 4,
    base: { hp: 780, atk: 122, def: 12, spd: 0.9, critC: 0.3, critD: 2.0, manaMax: 100, manaStart: 40 },
    ability: { name: "Flecha do Vazio", desc: "Perfura o campo acertando o inimigo mais distante com 340% de ATK.", kind: "snipe", power: 3.4 },
    avatar: { body: "#7c3aed", belly: "#c4b5fd", accent: "#f472b6", ears: "horn", eyes: "fierce", extra: "crystal", mouth: "smile" },
  },
  {
    key: "aurelion",
    name: "Aurelion",
    title: "Dragão do Amanhecer",
    faction: "guardian",
    role: "fighter",
    rarity: "legendary",
    range: 1,
    base: { hp: 1250, atk: 128, def: 26, spd: 1.05, critC: 0.22, critD: 1.9, manaMax: 90, manaStart: 50 },
    ability: { name: "Amanhecer Dourado", desc: "Rugido solar: 260% de ATK em todos os inimigos próximos e +25% de ATK aos aliados por 6s.", kind: "buffAll", power: 2.6 },
    avatar: { body: "#fbbf24", belly: "#fef3c7", accent: "#b45309", ears: "horn", eyes: "fierce", extra: "crown", mouth: "open" },
  },
];

export const HERO_MAP: Record<string, HeroDef> = Object.fromEntries(HEROES.map((h) => [h.key, h]));

// ---------- Evolução / níveis ----------
export const STAR_FRAG_COST: Record<number, number> = { 2: 20, 3: 40, 4: 80, 5: 140, 6: 220 };

export function levelCap(stars: number): number {
  return stars * 10;
}
export function levelUpCost(level: number): number {
  return Math.round(40 + level * 28 + Math.pow(level, 1.6) * 3);
}
export function powerOf(hp: number, atk: number, def: number, spd: number): number {
  return Math.round(hp / 10 + atk * 7 + def * 4 + spd * 60);
}

// ---------- Skins ----------
export interface SkinDef {
  key: string;
  heroKey: string;
  name: string;
  price: number; // gems
  palette: Partial<AvatarSpec>;
  bonusDesc: string;
}
export const SKINS: SkinDef[] = [
  { key: "chispa_inferno", heroKey: "chispa", name: "Chispa Motoqueira Flamejante", price: 400, palette: { body: "#dc2626", belly: "#fecaca", accent: "#7f1d1d", extra: "flame" }, bonusDesc: "+5% dano crítico • +2% velocidade de ataque" },
  { key: "rocky_ouro", heroKey: "rocky", name: "Rocky Banhado a Ouro", price: 300, palette: { body: "#fbbf24", belly: "#fef3c7", accent: "#b45309", extra: "crown" }, bonusDesc: "+5% dano crítico • +2% velocidade de ataque" },
  { key: "nyx_neon", heroKey: "nyx", name: "Nyx Neon Noturna", price: 400, palette: { body: "#0ea5e9", belly: "#e0f2fe", accent: "#f472b6", extra: "scarf" }, bonusDesc: "+5% dano crítico • +2% velocidade de ataque" },
  { key: "boltz_cyber", heroKey: "boltz", name: "Boltz Cyber-Café", price: 300, palette: { body: "#22d3ee", belly: "#cffafe", accent: "#0e7490", extra: "bolt" }, bonusDesc: "+5% dano crítico • +2% velocidade de ataque" },
  { key: "aurelion_imortal", heroKey: "aurelion", name: "Aurelion Imortal", price: 9999, palette: { body: "#f59e0b", belly: "#fff7ed", accent: "#dc2626", extra: "crown" }, bonusDesc: "+5% dano crítico • +2% velocidade de ataque" },
  { key: "nebula_cosmica", heroKey: "nebula", name: "Nébula Rainha Cósmica", price: 700, palette: { body: "#f472b6", belly: "#fce7f3", accent: "#7c3aed", extra: "crown" }, bonusDesc: "+5% dano crítico • +2% velocidade de ataque" },
];
export const SKIN_MAP: Record<string, SkinDef> = Object.fromEntries(SKINS.map((s) => [s.key, s]));
export const SKIN_CRITD_BONUS = 0.05;
export const SKIN_SPD_BONUS = 0.02;

// ---------- Campanha ----------
export interface StageDef {
  id: string;
  zone: string;
  zoneColor: string;
  index: number;
  name: string;
  energy: number;
  rewards: { gold: number; xp: number; gemsFirst: number; fragKey?: string; fragMin?: number; fragMax?: number };
  enemies: { key: string; level: number; stars: number; x: number; y: number }[];
}

export const STAGES: StageDef[] = [
  { id: "s01", zone: "Centro da Cidade", zoneColor: "#38bdf8", index: 1, name: "Praça do Relógio", energy: 6, rewards: { gold: 120, xp: 20, gemsFirst: 30, fragKey: "rocky", fragMin: 2, fragMax: 3 }, enemies: [ { key: "rocky", level: 2, stars: 1, x: 1, y: 0 }, { key: "boltz", level: 2, stars: 1, x: 2, y: 1 } ] },
  { id: "s02", zone: "Centro da Cidade", zoneColor: "#38bdf8", index: 2, name: "Lanchonete 24h", energy: 6, rewards: { gold: 140, xp: 22, gemsFirst: 30, fragKey: "broto", fragMin: 2, fragMax: 3 }, enemies: [ { key: "broto", level: 4, stars: 1, x: 0, y: 1 }, { key: "rocky", level: 4, stars: 1, x: 1, y: 0 }, { key: "boltz", level: 3, stars: 1, x: 3, y: 1 } ] },
  { id: "s03", zone: "Centro da Cidade", zoneColor: "#38bdf8", index: 3, name: "Metrô Abandonado", energy: 8, rewards: { gold: 170, xp: 26, gemsFirst: 40, fragKey: "boltz", fragMin: 2, fragMax: 4 }, enemies: [ { key: "chispa", level: 6, stars: 1, x: 1, y: 0 }, { key: "broto", level: 5, stars: 1, x: 0, y: 1 }, { key: "boltz", level: 6, stars: 1, x: 3, y: 1 } ] },
  { id: "s04", zone: "Centro da Cidade", zoneColor: "#38bdf8", index: 4, name: "Telhados de Neon", energy: 8, rewards: { gold: 200, xp: 30, gemsFirst: 40, fragKey: "nyx", fragMin: 2, fragMax: 3 }, enemies: [ { key: "nyx", level: 8, stars: 1, x: 2, y: 0 }, { key: "chispa", level: 7, stars: 1, x: 1, y: 0 }, { key: "tita", level: 6, stars: 1, x: 3, y: 1 } ] },
  { id: "s05", zone: "Docas Ferrugem", zoneColor: "#fb923c", index: 5, name: "Guindaste 7", energy: 10, rewards: { gold: 240, xp: 36, gemsFirst: 50, fragKey: "tita", fragMin: 2, fragMax: 4 }, enemies: [ { key: "tita", level: 10, stars: 2, x: 1, y: 0 }, { key: "chispa", level: 9, stars: 1, x: 2, y: 0 }, { key: "nyx", level: 9, stars: 1, x: 0, y: 1 }, { key: "boltz", level: 9, stars: 1, x: 3, y: 1 } ] },
  { id: "s06", zone: "Docas Ferrugem", zoneColor: "#fb923c", index: 6, name: "Armazém do Peixe", energy: 10, rewards: { gold: 280, xp: 42, gemsFirst: 50, fragKey: "chispa", fragMin: 2, fragMax: 4 }, enemies: [ { key: "nyx", level: 11, stars: 2, x: 0, y: 0 }, { key: "rocky", level: 11, stars: 2, x: 1, y: 0 }, { key: "serena", level: 10, stars: 1, x: 2, y: 1 }, { key: "broto", level: 10, stars: 1, x: 3, y: 1 } ] },
  { id: "s07", zone: "Docas Ferrugem", zoneColor: "#fb923c", index: 7, name: "Ponte dos Containeres", energy: 12, rewards: { gold: 320, xp: 50, gemsFirst: 60, fragKey: "voltz", fragMin: 1, fragMax: 2 }, enemies: [ { key: "tita", level: 13, stars: 2, x: 1, y: 0 }, { key: "voltz", level: 12, stars: 1, x: 0, y: 1 }, { key: "chispa", level: 12, stars: 2, x: 2, y: 0 }, { key: "serena", level: 11, stars: 1, x: 3, y: 1 } ] },
  { id: "s08", zone: "Docas Ferrugem", zoneColor: "#fb923c", index: 8, name: "Farol Cego", energy: 12, rewards: { gold: 380, xp: 58, gemsFirst: 70, fragKey: "fenrir", fragMin: 1, fragMax: 2 }, enemies: [ { key: "fenrir", level: 14, stars: 2, x: 2, y: 0 }, { key: "nyx", level: 14, stars: 2, x: 0, y: 0 }, { key: "voltz", level: 13, stars: 1, x: 1, y: 1 }, { key: "tita", level: 13, stars: 2, x: 3, y: 0 } ] },
  { id: "s09", zone: "Núcleo do Vulcão", zoneColor: "#f472b6", index: 9, name: "Elevador Magmático", energy: 14, rewards: { gold: 440, xp: 68, gemsFirst: 80, fragKey: "serena", fragMin: 1, fragMax: 2 }, enemies: [ { key: "cryomax", level: 16, stars: 2, x: 1, y: 0 }, { key: "chispa", level: 15, stars: 2, x: 0, y: 0 }, { key: "serena", level: 15, stars: 2, x: 2, y: 1 }, { key: "boltz", level: 15, stars: 2, x: 3, y: 1 } ] },
  { id: "s10", zone: "Núcleo do Vulcão", zoneColor: "#f472b6", index: 10, name: "Forja Subterrânea", energy: 14, rewards: { gold: 500, xp: 80, gemsFirst: 90, fragKey: "cryomax", fragMin: 1, fragMax: 1 }, enemies: [ { key: "fenrir", level: 18, stars: 2, x: 0, y: 0 }, { key: "cryomax", level: 18, stars: 2, x: 1, y: 0 }, { key: "voltz", level: 17, stars: 2, x: 2, y: 1 }, { key: "serena", level: 17, stars: 2, x: 3, y: 1 } ] },
  { id: "s11", zone: "Núcleo do Vulcão", zoneColor: "#f472b6", index: 11, name: "Câmara do Núcleo", energy: 16, rewards: { gold: 580, xp: 95, gemsFirst: 100, fragKey: "nebula", fragMin: 1, fragMax: 1 }, enemies: [ { key: "nebula", level: 20, stars: 2, x: 3, y: 1 }, { key: "cryomax", level: 20, stars: 2, x: 1, y: 0 }, { key: "fenrir", level: 20, stars: 2, x: 0, y: 0 }, { key: "voltz", level: 19, stars: 2, x: 2, y: 1 } ] },
  { id: "s12", zone: "Núcleo do Vulcão", zoneColor: "#f472b6", index: 12, name: "O Chefe: Kraken de Lava", energy: 16, rewards: { gold: 700, xp: 120, gemsFirst: 150, fragKey: "aurelion", fragMin: 1, fragMax: 1 }, enemies: [ { key: "aurelion", level: 24, stars: 3, x: 1, y: 0 }, { key: "cryomax", level: 22, stars: 2, x: 2, y: 0 }, { key: "nebula", level: 22, stars: 2, x: 3, y: 1 }, { key: "serena", level: 21, stars: 2, x: 0, y: 1 }, { key: "fenrir", level: 22, stars: 2, x: 2, y: 1 } ] },
];
export const STAGE_MAP: Record<string, StageDef> = Object.fromEntries(STAGES.map((s) => [s.id, s]));

// ---------- Arena bots ----------
export interface BotSeed {
  id: string;
  name: string;
  rating: number;
  team: { key: string; level: number; stars: number; x: number; y: number; skin?: string }[];
}
export const BOTS: BotSeed[] = [
  { id: "b01", name: "Xande_Casual", rating: 820, team: [ { key: "rocky", level: 8, stars: 1, x: 1, y: 0 }, { key: "broto", level: 8, stars: 1, x: 0, y: 1 }, { key: "boltz", level: 8, stars: 1, x: 3, y: 1 } ] },
  { id: "b02", name: "Mitz", rating: 900, team: [ { key: "tita", level: 10, stars: 1, x: 1, y: 0 }, { key: "boltz", level: 10, stars: 1, x: 2, y: 1 }, { key: "broto", level: 9, stars: 1, x: 0, y: 1 }, { key: "chispa", level: 9, stars: 1, x: 2, y: 0 } ] },
  { id: "b03", name: "PaiDeDois_RJ", rating: 1000, team: [ { key: "rocky", level: 12, stars: 2, x: 1, y: 0 }, { key: "chispa", level: 11, stars: 1, x: 2, y: 0 }, { key: "nyx", level: 11, stars: 1, x: 0, y: 0 }, { key: "boltz", level: 11, stars: 1, x: 3, y: 1 } ] },
  { id: "b04", name: "LuaPrata99", rating: 1100, team: [ { key: "tita", level: 12, stars: 2, x: 1, y: 0 }, { key: "serena", level: 12, stars: 1, x: 0, y: 1 }, { key: "voltz", level: 12, stars: 1, x: 3, y: 1 }, { key: "chispa", level: 12, stars: 1, x: 2, y: 0 } ] },
  { id: "b05", name: "GrindNevera", rating: 1220, team: [ { key: "fenrir", level: 13, stars: 2, x: 0, y: 0 }, { key: "rocky", level: 13, stars: 2, x: 1, y: 0 }, { key: "nyx", level: 13, stars: 2, x: 2, y: 0 }, { key: "serena", level: 12, stars: 1, x: 3, y: 1 } ] },
  { id: "b06", name: "TioZe_Metafórico", rating: 1350, team: [ { key: "cryomax", level: 14, stars: 1, x: 1, y: 0 }, { key: "fenrir", level: 14, stars: 2, x: 0, y: 0 }, { key: "voltz", level: 14, stars: 2, x: 2, y: 1 }, { key: "tita", level: 14, stars: 2, x: 2, y: 0 } ] },
  { id: "b07", name: "SrtaNeblina", rating: 1500, team: [ { key: "nebula", level: 15, stars: 1, x: 3, y: 1, skin: "nebula_cosmica" }, { key: "nyx", level: 15, stars: 2, x: 0, y: 0 }, { key: "fenrir", level: 15, stars: 2, x: 1, y: 0 }, { key: "serena", level: 14, stars: 2, x: 2, y: 1 } ] },
  { id: "b08", name: "CapitaoCartao", rating: 1650, team: [ { key: "aurelion", level: 16, stars: 1, x: 1, y: 0 }, { key: "cryomax", level: 15, stars: 1, x: 2, y: 0 }, { key: "voltz", level: 15, stars: 2, x: 3, y: 1 }, { key: "tita", level: 15, stars: 2, x: 0, y: 0 }, { key: "broto", level: 14, stars: 2, x: 2, y: 1 } ] },
  { id: "b09", name: "Viperina_PRO", rating: 1820, team: [ { key: "aurelion", level: 18, stars: 2, x: 1, y: 0 }, { key: "nebula", level: 17, stars: 1, x: 3, y: 1 }, { key: "cryomax", level: 17, stars: 1, x: 2, y: 0 }, { key: "fenrir", level: 17, stars: 2, x: 0, y: 0 } ] },
  { id: "b10", name: "O_CEO_da_Arena", rating: 2050, team: [ { key: "aurelion", level: 20, stars: 2, x: 1, y: 0 }, { key: "nebula", level: 19, stars: 2, x: 3, y: 1, skin: "nebula_cosmica" }, { key: "cryomax", level: 19, stars: 2, x: 2, y: 0 }, { key: "serena", level: 18, stars: 2, x: 0, y: 1 }, { key: "voltz", level: 18, stars: 2, x: 2, y: 1 } ] },
  { id: "b11", name: "LendaUrbana", rating: 2300, team: [ { key: "aurelion", level: 24, stars: 3, x: 1, y: 0, skin: "aurelion_imortal" }, { key: "nebula", level: 22, stars: 2, x: 3, y: 1 }, { key: "cryomax", level: 22, stars: 3, x: 2, y: 0 }, { key: "fenrir", level: 22, stars: 2, x: 0, y: 0 }, { key: "serena", level: 21, stars: 2, x: 2, y: 1 } ] },
];

// ---------- Loja (somente moeda virtual do jogo) ----------
export interface ShopOffer {
  id: string;
  name: string;
  desc: string;
  priceGems: number;
  tag?: string;
}
export const SHOP_OFFERS: ShopOffer[] = [
  { id: "chest_small", name: "Baú de Cristal", desc: "14 a 22 fragmentos aleatórios de heróis.", priceGems: 180, tag: "POPULAR" },
  { id: "chest_big", name: "Baú de Cristal Real", desc: "70 a 100 fragmentos + 5 Tickets de Automação.", priceGems: 850, tag: "OFERTA DO CHEFE" },
  { id: "energy_refill", name: "Recarga Total de Energia", desc: "+60 energia imediata.", priceGems: 100 },
  { id: "tickets5", name: "Pacote de Automação x5", desc: "Pule batalhas já vencidas. Seu tempo vale ouro.", priceGems: 120 },
  { id: "gold_pack", name: "Saco de Moedas", desc: "+1.500 ouro para evoluções.", priceGems: 120 },
];

// ---------- Passe do Chefe ----------
export const PASS_TIERS = 30;
export const PASS_XP_PER_TIER = 100;
export const PASS_PRICE = 980;
export const SEASON_NAME = "Temporada Aurora";
export const SEASON_END = Date.now() + 21 * 24 * 3600 * 1000;

export interface PassReward { gold?: number; gems?: number; tickets?: number; fragsKey?: string; frags?: number; skinKey?: string; heroKey?: string; }
export function passRewardFor(track: "free" | "premium", tier: number): PassReward | null {
  if (track === "free") {
    if (tier % 5 === 0) return tier === 30 ? { heroKey: "aurelion" } : { gems: 60 };
    if (tier % 2 === 0) return { gold: 250 };
    return { tickets: 1 };
  }
  if (tier === 1) return { heroKey: "aurelion" };
  if (tier === 30) return { skinKey: "aurelion_imortal" };
  if (tier === 10) return { fragsKey: "aurelion", frags: 40 };
  if (tier === 20) return { fragsKey: "aurelion", frags: 60 };
  if (tier % 5 === 0) return { gems: 140 };
  if (tier % 2 === 0) return { gold: 500 };
  return { tickets: 2 };
}

// ---------- Missões diárias ----------
export interface QuestDef { id: string; name: string; target: number; reward: { gems?: number; gold?: number; tickets?: number; passXp: number }; }
export const DAILY_QUESTS: QuestDef[] = [
  { id: "win2", name: "Vença 2 batalhas", target: 2, reward: { gems: 30, gold: 100, passXp: 30 } },
  { id: "summon1", name: "Faça 1 invocação", target: 1, reward: { gems: 40, passXp: 30 } },
  { id: "arena1", name: "Lute 1 vez na Arena", target: 1, reward: { gems: 30, tickets: 1, passXp: 30 } },
  { id: "levelup1", name: "Suba 1 nível de herói", target: 1, reward: { gold: 150, gems: 20, passXp: 30 } },
  { id: "ad3", name: "Assista 3 anúncios simulados", target: 3, reward: { gems: 30, passXp: 30 } },
];

// ---------- Economia geral ----------
export const ENERGY_MAX = 60;
export const ENERGY_REGEN_MS = 4 * 60 * 1000;
export const ARENA_TRIES_MAX = 5;
export const ARENA_REGEN_MS = 30 * 60 * 1000;
export const SUMMON_COST = 270;
export const SUMMON_COST_10 = 2700;
export const EPIC_PITY = 30;
export const LEGENDARY_PITY = 100;
export const AD_ENERGY = 10;
export const AD_LIMIT = 5;
export const XP_PER_LEVEL = (lvl: number) => 80 + lvl * 60;

export const RANKS = [
  { name: "Bronze", min: 0, color: "#b45309" },
  { name: "Prata", min: 1000, color: "#9ca3af" },
  { name: "Ouro", min: 1300, color: "#fbbf24" },
  { name: "Platina", min: 1600, color: "#38bdf8" },
  { name: "Diamante", min: 1900, color: "#c084fc" },
];
export function rankOf(rating: number) {
  let r = RANKS[0];
  for (const k of RANKS) if (rating >= k.min) r = k;
  return r;
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
