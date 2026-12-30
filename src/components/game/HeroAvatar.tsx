"use client";
// Mascotes SVG procedurais do MegaBrawl.
// Cada herói tem silhueta própria; estrelas altas adicionam armaduras brilhantes.
import { AvatarSpec } from "@/game/data";

interface Props {
  spec: AvatarSpec;
  stars: number;
  rarityColor: string;
  factionColor: string;
  shiny?: boolean; // aura extra (evolução alta ou lenda)
  size?: number;
}

export default function HeroAvatar({ spec, stars, rarityColor, factionColor, shiny, size = 96 }: Props) {
  const armored = stars >= 3;
  const golden = stars >= 5;
  const armorColor = golden ? "#fbbf24" : "#94a3b8";
  const armorDark = golden ? "#b45309" : "#475569";
  const uid = `${spec.body}-${stars}-${size}`.replace(/[^a-zA-Z0-9]/g, "");

  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className="block">
      <defs>
        <radialGradient id={`bg-${uid}`} cx="50%" cy="38%" r="65%">
          <stop offset="0%" stopColor={factionColor} stopOpacity="0.55" />
          <stop offset="70%" stopColor={factionColor} stopOpacity="0.14" />
          <stop offset="100%" stopColor={factionColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`armor-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={armorColor} />
          <stop offset="100%" stopColor={armorDark} />
        </linearGradient>
      </defs>

      {/* fundo/aura */}
      <circle cx="60" cy="62" r="54" fill={`url(#bg-${uid})`} />
      {(shiny || golden) && (
        <circle cx="60" cy="62" r="52" fill="none" stroke={golden ? "#fde047" : rarityColor} strokeWidth="2.5"
          strokeDasharray="10 7" className="anim-spin-slow" style={{ transformOrigin: "60px 62px" }} opacity="0.9" />
      )}

      {/* sombra */}
      <ellipse cx="60" cy="104" rx="30" ry="7" fill="black" opacity="0.35" />

      {/* orelhas/chifres */}
      {spec.ears === "pointy" && (<>
        <path d="M33 38 L27 8 L52 26 Z" fill={spec.body} stroke={spec.accent} strokeWidth="2" />
        <path d="M87 38 L93 8 L68 26 Z" fill={spec.body} stroke={spec.accent} strokeWidth="2" />
        <path d="M36 32 L32 16 L47 26 Z" fill={spec.belly} />
        <path d="M84 32 L88 16 L73 26 Z" fill={spec.belly} />
      </>)}
      {spec.ears === "round" && (<>
        <circle cx="32" cy="30" r="13" fill={spec.body} stroke={spec.accent} strokeWidth="2" />
        <circle cx="88" cy="30" r="13" fill={spec.body} stroke={spec.accent} strokeWidth="2" />
        <circle cx="32" cy="30" r="6" fill={spec.belly} />
        <circle cx="88" cy="30" r="6" fill={spec.belly} />
      </>)}
      {spec.ears === "horn" && (<>
        <path d="M38 26 Q30 2 44 6 Q50 16 48 28 Z" fill={armorColor} stroke={armorDark} strokeWidth="2" />
        <path d="M82 26 Q90 2 76 6 Q70 16 72 28 Z" fill={armorColor} stroke={armorDark} strokeWidth="2" />
      </>)}
      {spec.ears === "antenna" && (<>
        <line x1="46" y1="22" x2="40" y2="6" stroke={spec.accent} strokeWidth="3.5" strokeLinecap="round" />
        <line x1="74" y1="22" x2="80" y2="6" stroke={spec.accent} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="40" cy="5" r="4.5" fill={factionColor} className="anim-twinkle" />
        <circle cx="80" cy="5" r="4.5" fill={factionColor} className="anim-twinkle" />
      </>)}
      {spec.ears === "floppy" && (<>
        <ellipse cx="30" cy="36" rx="8" ry="18" fill={spec.body} stroke={spec.accent} strokeWidth="2" transform="rotate(-24 30 36)" />
        <ellipse cx="90" cy="36" rx="8" ry="18" fill={spec.body} stroke={spec.accent} strokeWidth="2" transform="rotate(24 90 36)" />
      </>)}
      {spec.ears === "spikes" && (<>
        <path d="M40 24 L46 8 L52 22 Z" fill={spec.accent} />
        <path d="M56 20 L60 4 L64 20 Z" fill={spec.accent} />
        <path d="M68 22 L74 8 L80 24 Z" fill={spec.accent} />
      </>)}

      {/* corpo */}
      <rect x="24" y="26" width="72" height="76" rx="34" fill={spec.body} stroke={spec.accent} strokeWidth="2.5" />
      <ellipse cx="60" cy="80" rx="22" ry="16" fill={spec.belly} opacity="0.95" />

      {/* cachecol */}
      {spec.extra === "scarf" && (
        <path d="M28 66 Q60 80 92 66 L92 74 Q60 88 28 74 Z" fill="#f472b6" stroke="#be185d" strokeWidth="2" />
      )}

      {/* armadura nível 1: ombreiras + cinto */}
      {armored && (<>
        <path d="M20 62 q-6 -14 8 -20 l10 6 q-10 4 -8 14 Z" fill={`url(#armor-${uid})`} stroke={armorDark} strokeWidth="2" />
        <path d="M100 62 q6 -14 -8 -20 l-10 6 q10 4 8 14 Z" fill={`url(#armor-${uid})`} stroke={armorDark} strokeWidth="2" />
        <rect x="30" y="88" width="60" height="10" rx="5" fill={armorDark} />
        <rect x="52" y="88" width="16" height="10" rx="3" fill={armorColor} />
      </>)}

      {/* armadura nível 2 (5★+): peitoral + elmo dourado */}
      {golden && (<>
        <path d="M30 58 Q60 74 90 58 L90 96 Q60 108 30 96 Z" fill={`url(#armor-${uid})`} stroke={armorDark} strokeWidth="2.5" opacity="0.96" />
        <path d="M44 66 L60 82 L76 66" fill="none" stroke={armorDark} strokeWidth="3" strokeLinecap="round" />
        <path d="M28 34 Q60 14 92 34 L92 42 Q60 26 28 42 Z" fill={`url(#armor-${uid})`} stroke={armorDark} strokeWidth="2.5" />
        <circle cx="60" cy="24" r="5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.5" />
      </>)}

      {/* rosto */}
      {spec.eyes === "happy" && (<>
        <circle cx="46" cy="52" r="8.5" fill="white" />
        <circle cx="74" cy="52" r="8.5" fill="white" />
        <circle cx="48" cy="53" r="4" fill="#1e293b" />
        <circle cx="76" cy="53" r="4" fill="#1e293b" />
        <circle cx="49.5" cy="51" r="1.5" fill="white" />
        <circle cx="77.5" cy="51" r="1.5" fill="white" />
      </>)}
      {spec.eyes === "fierce" && (<>
        <circle cx="46" cy="52" r="8.5" fill="white" />
        <circle cx="74" cy="52" r="8.5" fill="white" />
        <circle cx="47" cy="54" r="4" fill="#1e293b" />
        <circle cx="73" cy="54" r="4" fill="#1e293b" />
        <path d="M36 42 L54 48" stroke={spec.accent} strokeWidth="4" strokeLinecap="round" />
        <path d="M84 42 L66 48" stroke={spec.accent} strokeWidth="4" strokeLinecap="round" />
      </>)}
      {spec.eyes === "robot" && (<>
        <rect x="36" y="44" width="20" height="14" rx="7" fill="#0f172a" />
        <rect x="64" y="44" width="20" height="14" rx="7" fill="#0f172a" />
        <circle cx="46" cy="51" r="4.5" fill={factionColor} className="anim-twinkle" />
        <circle cx="74" cy="51" r="4.5" fill={factionColor} className="anim-twinkle" />
      </>)}
      {spec.eyes === "sleepy" && (<>
        <circle cx="46" cy="52" r="8.5" fill="white" />
        <circle cx="74" cy="52" r="8.5" fill="white" />
        <circle cx="46" cy="55" r="4" fill="#1e293b" />
        <circle cx="74" cy="55" r="4" fill="#1e293b" />
        <path d="M36 46 Q46 42 56 46" stroke={spec.accent} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M64 46 Q74 42 84 46" stroke={spec.accent} strokeWidth="3.5" fill="none" strokeLinecap="round" />
      </>)}

      {/* boca */}
      {spec.mouth === "smile" && <path d="M50 70 Q60 78 70 70" stroke="#1e293b" strokeWidth="3.5" fill="none" strokeLinecap="round" />}
      {spec.mouth === "grin" && (<g>
        <path d="M48 68 Q60 80 72 68 Z" fill="#7f1d1d" stroke="#1e293b" strokeWidth="2.5" />
        <rect x="52" y="68.5" width="7" height="5" rx="1.5" fill="white" />
        <rect x="61" y="68.5" width="7" height="5" rx="1.5" fill="white" />
      </g>)}
      {spec.mouth === "open" && (<g>
        <ellipse cx="60" cy="72" rx="9" ry="7" fill="#7f1d1d" stroke="#1e293b" strokeWidth="2.5" />
        <ellipse cx="60" cy="75" rx="5" ry="3" fill="#ef4444" />
      </g>)}
      {/* blush */}
      <circle cx="34" cy="62" r="4" fill="#f472b6" opacity="0.45" />
      <circle cx="86" cy="62" r="4" fill="#f472b6" opacity="0.45" />

      {/* acessórios de cabeça */}
      {spec.extra === "leaf" && (<>
        <path d="M60 22 Q50 8 38 12 Q44 24 58 26 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2" />
        <path d="M60 22 Q66 4 80 6 Q76 20 62 26 Z" fill="#4ade80" stroke="#15803d" strokeWidth="2" />
      </>)}
      {spec.extra === "mohawk" && (
        <path d="M44 22 Q60 -2 76 22 Q60 12 44 22 Z" fill="#f472b6" stroke="#be185d" strokeWidth="2" />
      )}
      {spec.extra === "crystal" && (<>
        <path d="M60 4 L70 18 L60 30 L50 18 Z" fill={factionColor} stroke={spec.accent} strokeWidth="2" className="pulse-glow" style={{ ["--glow" as string]: factionColor }} />
        <path d="M60 8 L65 18 L60 24 Z" fill="white" opacity="0.5" />
      </>)}
      {spec.extra === "band" && (
        <path d="M24 40 Q60 26 96 40 L96 48 Q60 34 24 48 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
      )}
      {spec.extra === "flame" && (
        <path d="M60 2 Q68 14 64 20 Q72 16 70 8 Q80 18 66 28 L54 28 Q42 18 52 8 Q50 16 56 20 Q52 12 60 2 Z" fill="#f97316" stroke="#c2410c" strokeWidth="2" className="pulse-glow" style={{ ["--glow" as string]: "#fb923c" }} />
      )}
      {spec.extra === "bolt" && (
        <path d="M64 2 L50 18 L60 18 L54 32 L72 14 L62 14 Z" fill="#fde047" stroke="#a16207" strokeWidth="2" className="pulse-glow" style={{ ["--glow" as string]: "#fde047" }} />
      )}
      {spec.extra === "crown" && !golden && (<>
        <path d="M44 18 L48 6 L56 14 L60 2 L64 14 L72 6 L76 18 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
        <circle cx="60" cy="12" r="3" fill="#ef4444" />
      </>)}
      {spec.extra === "bubble" && (
        <circle cx="88" cy="20" r="7" fill="#bae6fd" opacity="0.7" stroke="#38bdf8" strokeWidth="1.5" className="anim-floaty" />
      )}

      {/* espada de fogo (skins de destaque) */}
      {spec.extra === "flame" && golden && (
        <g transform="rotate(28 96 80)">
          <rect x="92" y="60" width="7" height="26" rx="3" fill="#7c2d12" />
          <path d="M95 62 Q99 40 95 30 Q106 44 99 62 Z" fill="#f97316" className="pulse-glow" style={{ ["--glow" as string]: "#fb923c" }} />
        </g>
      )}
    </svg>
  );
}
