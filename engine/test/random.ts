import { DRUMS, PPQ, type Drum, type Pattern } from '../src/index.ts';

/** Repeatable random numbers. */
export function random(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Notes anywhere, not only on a grid. No two of a lane start together. */
export function randomPattern(seed: number, bars = 1 + (seed % 5)): Pattern {
  const r = random(seed), int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1)), end = bars * 4 * PPQ;
  return {
    name: `Pattern ${seed}`, bpm: int(6000, 18000) / 100, bars,
    lanes: (Object.keys(DRUMS) as Drum[]).slice(0, int(1, 8)).map(drum => ({
      name: DRUMS[drum].name, drum, note: DRUMS[drum].note, ...(int(0, 1) && { kit: (['707', '808', '909'] as const)[int(0, 2)] }),
      notes: [...new Set(Array.from({ length: int(1, 30) }, () => int(0, end - 1)))].map(start => ({ start, length: int(1, 2000), velocity: int(1, 127) })),
    })),
  };
}
