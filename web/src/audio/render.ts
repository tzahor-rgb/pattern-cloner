import { PPQ, TICKS_PER_BAR, type Pattern } from '@pattern-cloner/engine';
import { chokeGroup, soundFor, velocityGain, type KitId } from '../kits/kits.ts';

/** Sounds by "machine/drum", at the rate of the output. */
export type Samples = Record<string, { x: Float32Array; scale: number }>;
export interface SongPart { pattern: Pattern; bars: number }

/** Exact length of a song in samples. */
export const songFrames = (bars: number, bpm: number, rate: number) => Math.round((bars * 240 * rate) / bpm);

/**
 * All parts one after the other, all drums together, as the player sounds: the same levels, and hats cut each other off.
 * The end is cut at the last bar line, so that the file is a whole number of bars.
 */
export function renderSong(parts: SongPart[], bpm: number, samples: Samples, kit: KitId, rate: number): Float32Array {
  const perTick = (60 * rate) / bpm / PPQ, hits: { at: number; group: string; x: Float32Array; gain: number }[] = [];
  let bar = 0;
  for (const { pattern: p, bars } of parts) {
    const end = bars * TICKS_PER_BAR, loop = p.bars * TICKS_PER_BAR;
    for (const l of p.lanes) {
      const own = l.kit ?? kit, { drum } = soundFor(own, l), s = samples[`${own}/${drum}`], choke = chokeGroup(drum);
      if (!s) throw new Error(`the ${own} sounds are missing`);
      for (let from = 0; from < end; from += loop) for (const n of l.notes) if (from + n.start < end)
        hits.push({ at: Math.round((bar * TICKS_PER_BAR + from + n.start) * perTick), group: choke === 'hat' ? choke : own + choke, x: s.x, gain: 0.7 * s.scale * velocityGain(n.velocity) });
    }
    bar += bars;
  }
  hits.sort((a, b) => a.at - b.at);
  const out = new Float32Array(songFrames(bar, bpm, rate)), next = new Map<string, number>(), stops = new Array<number>(hits.length);
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i], after = next.get(h.group);
    // Two at the same moment sound together.
    stops[i] = after === undefined ? Infinity : hits[after].at > h.at + rate / 1000 ? hits[after].at : stops[after];
    next.set(h.group, i);
  }
  const fade = Math.exp(-1 / (0.004 * rate));
  hits.forEach(({ at, x, gain }, i) => {
    const end = Math.min(at + x.length, out.length), stop = Math.min(stops[i], end);
    for (let t = at; t < stop; t++) out[t] += x[t - at] * gain;
    for (let t = stop, g = gain * fade; t < end && g > 1e-6; t++, g *= fade) out[t] += x[t - at] * g;
  });
  for (let i = 0, n = Math.min(out.length, Math.round(rate * 0.004)); i < n; i++) out[out.length - 1 - i] *= i / n;
  limit(out, 0.89, rate);
  return out;
}

/** Turns loud moments down in the 3 ms before they come, so that nothing distorts and nothing moves in time. */
export function limit(x: Float32Array, ceiling: number, rate: number) {
  const attack = 1 / (rate * 0.003), release = 1 - Math.exp(-1 / (0.08 * rate)), level = new Float32Array(x.length);
  let gain = 1;
  for (let i = x.length - 1; i >= 0; i--) level[i] = gain = Math.min(gain + attack, 1, ceiling / Math.max(1e-9, Math.abs(x[i])));
  for (let i = 0; i < x.length; i++) x[i] *= gain = Math.min(level[i], gain + (1 - gain) * release);
}
