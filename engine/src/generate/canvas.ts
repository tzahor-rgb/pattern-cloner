import type { Drum } from '../drums.ts';

/** Everything a style decides with. All from 0 to 1, except `bars`. */
export interface Taste { bars: number; density: number; complexity: number }
/** Place and length in sixteenths from the start, not yet swung. */
export interface Hit { step: number; velocity: number; length: number }

/** Random number from 0 to 1 that depends only on the seed and the key. So a slider changes what it is about, and nothing else jumps around. */
export function chance(seed: number, key: string): number {
  let h = seed | 0;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x5bd1e995) ^ (h >>> 13);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Where a style puts its hits. */
export class Canvas {
  readonly lanes = new Map<Drum, Hit[]>();
  readonly taste: Taste;
  private readonly seed: number;
  constructor(taste: Taste, seed: number) { this.taste = taste; this.seed = seed; }

  r(key: string) { return chance(this.seed, key); }
  yes(key: string, p: number) { return this.r(key) < p; }
  one<T>(key: string, list: readonly T[]): T { return list[Math.floor(this.r(key) * list.length)]; }
  /** One of several rhythms, preferring those with about as many hits as wanted. */
  rhythm(key: string, list: readonly (readonly number[])[], hits: number): readonly number[] {
    const weights = list.map(l => Math.exp(-1.6 * Math.abs(l.length - hits)));
    let at = this.r(key) * weights.reduce((a, b) => a + b, 0);
    return list[Math.max(0, weights.findIndex(w => (at -= w) < 0))];
  }

  hit(drum: Drum, step: number, velocity: number, length = 0.5) {
    if (step < 0 || step >= this.taste.bars * 16) return;
    const l = this.lanes.get(drum) ?? [];
    this.lanes.set(drum, [...l.filter(h => Math.abs(h.step - step) > 0.08), { step, velocity, length }]);
  }
  /** Fast repeats that fill `length` sixteenths. `curve` above 1 speeds up, below 1 slows down. */
  roll(drum: Drum, from: number, length: number, count: number, first: number, last: number, curve = 1) {
    this.clear([drum], from, from + length);
    for (let i = 0; i < count; i++) {
      const at = (k: number) => 1 - (1 - k / count) ** curve;
      this.hit(drum, from + length * (curve === 1 ? i / count : at(i)), first + ((last - first) * i) / Math.max(1, count - 1), Math.max(0.1, length * (curve === 1 ? 1 / count : at(i + 1) - at(i)) * 0.8));
    }
  }
  clear(drums: Iterable<Drum>, from: number, to: number) {
    for (const d of drums) { const l = this.lanes.get(d); if (l) this.lanes.set(d, l.filter(h => h.step < from - 0.01 || h.step >= to - 0.01)); }
  }
  has(drum: Drum, step: number) { return !!this.lanes.get(drum)?.some(h => Math.abs(h.step - step) < 0.08); }

  /** Bars repeat in pairs, so that a groove can settle. The last bar of every four, or of the pattern, may turn around. */
  bars(draw: (b: { at: number; pair: number; turn: boolean; bar: number }) => void) {
    const { bars } = this.taste;
    for (let bar = 0; bar < bars; bar++) draw({ bar, at: bar * 16, pair: bar % 2, turn: bars > 1 && (bar % 4 === 3 || bar === bars - 1) });
  }
}
