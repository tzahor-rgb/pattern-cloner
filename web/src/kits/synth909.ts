import type { Drum } from '@pattern-cloner/engine';

/** Sounds in the character of a 909, computed from sines and noise. No samples of the machine are used. */

const TAU = 2 * Math.PI;

function noise(seed: number) {
  let s = seed | 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return s / 2147483648; };
}

type Kind = 'low' | 'high' | 'band';
/** Second-order filter (RBJ cookbook). */
function filter(x: Float32Array, rate: number, kind: Kind, freq: number, q = 0.707): Float32Array {
  const w = (TAU * Math.min(freq, rate * 0.45)) / rate, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
  const [b0, b1, b2] = kind === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : kind === 'high' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [al, 0, -al];
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x.map(v => { const y = (b0 * v + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = y; return y; });
}

export const DRUMS_909 = ['kick', 'rim', 'snare', 'clap', 'lowTom', 'closedHat', 'openHat', 'midTom', 'crash', 'highTom', 'ride'] as const satisfies Drum[];

export function synth909(drum: typeof DRUMS_909[number], rate: number): Float32Array {
  const make = (seconds: number, f: (t: number) => number) => Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) => f(i / rate));
  const mix = (...parts: Float32Array[]) => parts[0].map((_, i) => parts.reduce((s, p) => s + (p[i] ?? 0), 0));
  const shape = (x: Float32Array, f: (t: number) => number) => x.map((v, i) => v * f(i / rate));
  const hiss = (seconds: number, seed: number) => { const n = noise(seed); return make(seconds, n); };
  /** A sine that falls from `high` to `low` Hz. The phase is the exact integral of the pitch. */
  const drop = (seconds: number, high: number, low: number, fall: number, decay: number) =>
    make(seconds, t => Math.sin(TAU * (low * t + (high - low) * fall * (1 - Math.exp(-t / fall)))) * Math.exp(-t / decay));
  /** Six square waves that do not fit together sound like metal. */
  const metal = (seconds: number, base: number) => make(seconds, t => [1, 1.342, 1.518, 1.927, 2.486, 2.913].reduce((s, r) => s + (((t * base * r) % 1) < 0.5 ? 1 : -1), 0) / 6);
  const tom = (freq: number, decay: number, seed: number) => mix(drop(decay * 4, freq * 1.7, freq, 0.035, decay), shape(filter(hiss(decay * 4, seed), rate, 'low', freq * 9), t => 0.22 * Math.exp(-t / 0.035)));
  const cymbal = (seconds: number, seed: number, base: number, cut: number, metallic: number, env: (t: number) => number) =>
    shape(filter(filter(mix(hiss(seconds, seed), shape(metal(seconds, base), () => metallic)), rate, 'high', cut), rate, 'high', cut), env);

  const sound = (() => {
    switch (drum) {
      case 'kick': return mix(drop(0.7, 260, 51, 0.022, 0.16), shape(filter(hiss(0.7, 1), rate, 'low', 5000), t => 0.55 * Math.exp(-t / 0.003))).map(v => Math.tanh(1.7 * v));
      case 'snare': return mix(
        drop(0.45, 330, 185, 0.012, 0.055), shape(drop(0.45, 480, 330, 0.01, 0.035), () => 0.55),
        shape(filter(filter(hiss(0.45, 2), rate, 'high', 900), rate, 'low', 9000), t => 0.85 * (0.45 * Math.exp(-t / 0.025) + 0.55 * Math.exp(-t / 0.085))));
      case 'clap': return shape(filter(filter(hiss(0.5, 3), rate, 'band', 1250, 1.1), rate, 'high', 600), t =>
        // Three quick claps, then the room.
        (t < 0.03 ? Math.exp(-(t % 0.01) / 0.0035) : 0.9 * Math.exp(-(t - 0.03) / 0.012)) + (t < 0.03 ? 0 : 0.35 * Math.exp(-(t - 0.03) / 0.085)));
      case 'rim': return filter(make(0.12, t => Math.tanh(2 * Math.exp(-t / 0.009) * (Math.sin(TAU * 220 * t) + Math.sin(TAU * 500 * t) + 0.9 * Math.sin(TAU * 1000 * t)))), rate, 'high', 300);
      case 'lowTom': return tom(82, 0.19, 4);
      case 'midTom': return tom(124, 0.16, 5);
      case 'highTom': return tom(176, 0.13, 6);
      case 'closedHat': return cymbal(0.25, 7, 540, 6500, 0.8, t => Math.exp(-t / 0.03));
      case 'openHat': return cymbal(0.9, 8, 540, 6000, 0.8, t => Math.exp(-t / (t < 0.12 ? 0.35 : 0.2)) * (t < 0.12 ? 1 : Math.exp(0.12 / 0.2 - 0.12 / 0.35)));
      case 'crash': return cymbal(2.4, 9, 410, 3200, 0.7, t => 0.45 * Math.exp(-t / 0.06) + 0.55 * Math.exp(-t / 0.55));
      case 'ride': return mix(cymbal(1.6, 10, 620, 5000, 2.2, t => 0.5 * Math.exp(-t / 0.03) + 0.35 * Math.exp(-t / 0.4)), make(1.6, t => 0.1 * Math.exp(-t / 0.25) * (Math.sin(TAU * 3170 * t) + Math.sin(TAU * 4630 * t))));
    }
  })();
  // End in silence, at full level.
  const fade = Math.round(0.01 * rate), peak = sound.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  return sound.map((v, i) => (v / peak) * Math.min(1, (sound.length - 1 - i) / fade));
}
