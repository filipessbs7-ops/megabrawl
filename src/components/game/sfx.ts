// SFX sintetizados via WebAudio — sem assets, puro suco de 8 bits moderno.
let ctx: AudioContext | null = null;
let muted = false;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    } catch { return null; }
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => undefined);
  return ctx;
}

export function setMuted(m: boolean) { muted = m; }
export function isMuted() { return muted; }

function tone(freq: number, dur: number, type: OscillatorType = "sine", vol = 0.12, slide = 0, delay = 0) {
  const a = ac();
  if (!a || muted) return;
  const o = a.createOscillator();
  const g = a.createGain();
  const t0 = a.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide !== 0) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noise(dur: number, vol = 0.06, delay = 0) {
  const a = ac();
  if (!a || muted) return;
  const t0 = a.currentTime + delay;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource();
  const g = a.createGain();
  g.gain.value = vol;
  src.buffer = buf;
  src.connect(g).connect(a.destination);
  src.start(t0);
}

export const sfx = {
  click: () => tone(620, 0.06, "triangle", 0.08),
  tab: () => { tone(440, 0.05, "triangle", 0.07); tone(660, 0.07, "triangle", 0.06, 0, 0.05); },
  coin: () => { tone(880, 0.07, "square", 0.05); tone(1320, 0.12, "square", 0.05, 200, 0.06); },
  summon: () => { tone(220, 0.5, "sawtooth", 0.05, 660); noise(0.4, 0.03); },
  reveal: (rarity: string) => {
    if (rarity === "legendary") { tone(523, 0.15, "triangle", 0.1); tone(659, 0.15, "triangle", 0.1, 0, 0.12); tone(784, 0.2, "triangle", 0.11, 0, 0.24); tone(1047, 0.4, "triangle", 0.12, 0, 0.36); }
    else if (rarity === "epic") { tone(523, 0.12, "triangle", 0.09); tone(784, 0.18, "triangle", 0.09, 0, 0.1); tone(988, 0.25, "triangle", 0.09, 0, 0.2); }
    else { tone(440, 0.1, "triangle", 0.07); tone(587, 0.14, "triangle", 0.07, 0, 0.08); }
  },
  hit: () => { noise(0.08, 0.05); tone(180, 0.08, "square", 0.05, -60); },
  crit: () => { noise(0.12, 0.07); tone(320, 0.14, "square", 0.07, -140); },
  cast: () => { tone(392, 0.2, "sawtooth", 0.05, 400); tone(784, 0.25, "triangle", 0.06, 300, 0.05); },
  heal: () => tone(660, 0.2, "sine", 0.06, 220),
  death: () => tone(220, 0.35, "sawtooth", 0.06, -160),
  victory: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, "triangle", 0.1, 0, i * 0.13)); },
  defeat: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, "triangle", 0.08, 0, i * 0.16)); },
  evolve: () => { tone(330, 0.15, "square", 0.07, 110); tone(495, 0.15, "square", 0.07, 165, 0.1); tone(742, 0.3, "triangle", 0.09, 250, 0.2); },
  error: () => tone(160, 0.18, "square", 0.07, -40),
};
