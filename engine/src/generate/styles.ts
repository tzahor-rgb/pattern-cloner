import type { Drum } from '../drums.ts';
import type { Canvas } from './canvas.ts';

export interface Style {
  name: string;
  bpm: number;
  /** Place of every second sixteenth in its eighth, in percent. 50 is straight. */
  swing: number;
  human: number;
  /** Drums that play a little late (+) or early (-) when a person plays them. */
  lean: Partial<Record<Drum, number>>;
  /** The kit that is closest to the style. */
  kit: '707' | '808' | '909';
  about: string;
  draw(c: Canvas): void;
}
export type StyleId = 'trap' | 'deepHouse' | 'glitch';

/** Half time: the backbeat is on beat 3, the hats carry the detail. */
function trap(c: Canvas) {
  const { density, complexity } = c.taste, layer = c.one('back', ['snare', 'clap', 'both'] as const);
  const open = c.one('open', [[6], [14], [10], [2], [11]] as const), perc = c.one('perc', ['rim', 'highTom', 'cowbell'] as const);
  const first = c.rhythm('kick0', [[0], [0, 3], [0, 6], [0, 7], [0, 10], [0, 3, 10], [0, 6, 10], [0, 7, 10], [0, 3, 6], [0, 10, 13], [0, 3, 6, 10], [0, 6, 7, 10, 13]], 1.4 + density * 2.4);
  const second = c.rhythm('kick1', [[0], [10], [2, 10], [3, 10], [6, 10], [0, 10], [0, 7, 14], [0, 11, 14], [2, 10, 13], [0, 3, 10, 14], [0, 6, 10, 11, 14]], 1.2 + density * 2.6);
  c.bars(({ at, pair, turn, bar }) => {
    if (layer !== 'clap') c.hit('snare', at + 8, 118);
    if (layer !== 'snare') c.hit('clap', at + 8, layer === 'both' ? 100 : 116);
    for (const s of pair ? second : first) c.hit('kick', at + s, s === 0 ? 122 : s === 10 ? 114 : 102, 1);
    // Eighths, or sixteenths for some beats when it is dense.
    for (let s = 0; s < 16; s++) {
      if (s % 2 && !c.yes(`fast${pair}${s >> 2}`, density * 1.3 - 0.5)) continue;
      if (s % 4 === 2 && c.yes(`gap${pair}${s}`, 0.36 - density * 0.5)) continue;
      c.hit('closedHat', at + s, s % 4 === 0 ? 100 : s % 2 === 0 ? 82 : 62, 0.4);
    }
    // Rolls: 1/32, sixteenth triplets or 1/32 triplets, getting louder or softer.
    const places = [14, 6, 10, 12, 4, 2], want = 0.35 + complexity * 2.4;
    places.forEach((p, i) => {
      const key = `roll${turn ? 't' : pair}${p}`;
      if (!c.yes(key, (want / places.length) * [1.7, 1.3, 1.1, 0.8, 0.7, 0.4][i])) return;
      const count = c.one(`${key}n`, complexity > 0.6 ? [3, 4, 4, 6, 6, 8] : [3, 3, 4, 4, 6]), up = c.yes(`${key}u`, 0.6);
      c.roll('closedHat', at + p, 2, count, up ? 58 : 100, up ? 104 : 55);
    });
    for (const s of open) if (c.yes(`open${pair}`, 0.35 + density * 0.5)) { c.clear(['closedHat'], at + s, at + s + 1); c.hit('openHat', at + s, 92, 1.5); }
    for (const s of [3, 5, 11, 13]) if (c.yes(`perc${pair}${s}`, complexity * 0.42 - 0.05)) c.hit(perc, at + s, 74);
    if (turn && c.yes(`fill${bar}`, 0.25 + complexity * 0.6)) {
      const back: Drum = layer === 'clap' ? 'clap' : 'snare', kind = c.one(`fill${bar}k`, [0, 1, 2]);
      if (kind === 0) { c.hit(back, at + 14, 84); c.hit(back, at + 15, 98); }
      if (kind === 1) c.roll(back, at + 14, 2, 4, 52, 108);
      if (kind === 2) c.hit(back, at + 13, 92);
    }
    if (bar === 0 && c.taste.bars >= 4) c.hit('crash', at, 96, 4);
  });
}

/** Four to the floor, open hats between the kicks, everything else around them soft and swung. */
function deepHouse(c: Canvas) {
  const { density, complexity } = c.taste, shaker = c.yes('shaker', 0.35 + density * 0.4), congas = c.yes('congas', 0.25 + complexity * 0.55);
  const rim = [0, 1].map(k => c.rhythm(`rim${k}`, [[], [7], [3, 10], [7, 14], [3, 6, 10], [6, 9, 15], [3, 7, 10, 14]], density * 1.4 + complexity * 1.6));
  const conga = [0, 1].map(k => c.rhythm(`conga${k}`, [[3], [6, 11], [2, 7, 11], [3, 6, 10, 13], [2, 5, 7, 11, 14], [3, 6, 7, 10, 13, 15]], 1.5 + density * 3));
  const accents = c.one('accents', [[60, 40, 0, 58], [48, 62, 0, 50], [66, 0, 0, 56], [52, 44, 0, 68]]);
  c.bars(({ at, pair, turn, bar }) => {
    for (const s of [0, 4, 8, 12]) c.hit('kick', at + s, s % 8 ? 114 : 120, 1);
    const ghost = c.one(`ghost${pair}`, [15, 7, 10, 11]);
    if (c.yes(`ghosted${pair}`, complexity * 0.75)) c.hit('kick', at + ghost, 58);
    c.hit('clap', at + 4, 106); c.hit('clap', at + 12, 110);
    for (const s of [2, 6, 10, 14]) c.hit('openHat', at + s, s % 8 === 2 ? 88 : 96, 1);
    for (let s = 0; s < 16; s++) {
      const v = accents[s % 4];
      if (v && c.yes(`hat${pair}${s}`, (s % 4 === 3 ? 0.75 : 0.35) + density * 0.6 - 0.1)) c.hit('closedHat', at + s, v, 0.4);
      if (shaker && (s % 2 === 0 || density > 0.35)) c.hit('maracas', at + s, [58, 34, 74, 42][s % 4], 0.4);
    }
    for (const s of rim[pair]) c.hit('rim', at + s, s % 4 === 3 ? 72 : 62);
    if (congas) conga[pair].forEach((s, i) => c.hit(c.yes(`skin${pair}${i}`, 0.45) ? 'highConga' : 'lowConga', at + s, 62 + 22 * c.r(`touch${pair}${i}`), 0.8));
    if (turn && c.yes(`fill${bar}`, 0.2 + complexity * 0.65)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2, 3]);
      if (kind === 0) c.hit('clap', at + 15, 76);
      if (kind === 1) { c.clear(['kick'], at + 12, at + 16); c.hit('openHat', at + 12, 84, 1); }
      if (kind === 2) for (const [i, s] of [12, 13, 14, 15].entries()) c.hit(i % 2 ? 'highConga' : 'lowConga', at + s, 60 + i * 11, 0.8);
      if (kind === 3) { c.hit('snare', at + 13, 48); c.hit('snare', at + 15, 66); }
    }
    if (bar % 8 === 0 && c.taste.bars >= 4) c.hit('crash', at, 88, 4);
  });
}

/** A broken beat with a backbeat that will not stay put, hats that count differently from the bar, and bursts of repeats. */
function glitch(c: Canvas) {
  const { density, complexity, bars } = c.taste, end = bars * 16;
  const kick = [c.rhythm('kick0', [[0], [0, 6], [0, 7], [0, 3, 10], [0, 5, 10], [0, 7, 9], [0, 2, 7, 11], [0, 3, 9, 14], [0, 5, 6, 11, 14]], 1.6 + density * 2.8),
    c.rhythm('kick1', [[2], [3, 9], [0, 7], [1, 6, 10], [0, 5, 14], [2, 7, 9], [0, 3, 8, 13], [1, 7, 10, 11, 15]], 1.4 + density * 2.8)];
  // The more complex, the further from beats 2 and 4.
  const calm = [[4, 12], [4, 13], [4, 11]], odd = [[4, 11], [5, 12], [4, 9, 14], [6, 13], [3, 12], [7, 12], [4, 10, 15]];
  const snare = [0, 1].map(k => c.one(`snare${k}`, c.yes(`odd${k}`, 0.15 + complexity * 0.85) ? odd : calm));
  c.bars(({ at, pair }) => {
    for (const s of kick[pair]) c.hit('kick', at + s, s === 0 ? 120 : 88 + 26 * c.r(`kv${pair}${s}`), 0.8);
    for (const s of snare[pair]) c.hit('snare', at + s, s % 4 === 0 ? 114 : 100, 0.6);
    for (let s = 0; s < 16; s++) if (!c.has('snare', at + s) && c.yes(`ghost${pair}${s}`, density * 0.13)) c.hit('snare', at + s, 26 + 22 * c.r(`gv${pair}${s}`), 0.3);
  });
  // Hats run in their own length across the bar lines.
  const cycle = c.one('cycle', complexity > 0.3 ? [5, 7, 9, 11, 13] : [8, 6, 12]), rest = 0.62 - density * 0.5;
  for (let s = 0; s < end; s++) { const k = s % cycle; if (k === 0 || !c.yes(`rest${k}`, rest)) c.hit('closedHat', s, k === 0 ? 100 : 42 + 44 * c.r(`hv${k}`), 0.3); }
  const every = cycle + c.one('late', [2, 4, 6]);
  if (c.yes('open', 0.6)) for (let s = c.one('from', [2, 6, 7, 10]); s < end; s += every) { c.clear(['closedHat'], s, s + 1); c.hit('openHat', s, 80, 0.8); }
  // Small clicks, some of them between the sixteenths.
  const clicks = (['rim', 'claves', 'cowbell', 'highTom', 'lowTom'] as const).filter((_, i) => c.yes(`click${i}`, 0.25 + complexity * 0.4));
  clicks.forEach((d, i) => { for (let s = 0; s < end; s++) { const p = s % 32; if (c.yes(`${d}${p}`, 0.025 + density * 0.07)) c.hit(d, s + (c.yes(`${d}${p}o`, complexity * 0.5) ? 0.5 : 0), 40 + 62 * c.r(`${d}${p}v`), 0.3 + (i % 2) * 0.3); } });
  c.bars(({ at, bar, turn }) => {
    // Bursts are placed anew in every bar: they are the surprise, the beat below repeats.
    const bursts = Math.floor(complexity * 2.6 + c.r(`many${bar}`));
    for (let i = 0; i < bursts; i++) {
      const key = `burst${bar}.${i}`, d = c.one(`${key}d`, ['closedHat', 'closedHat', 'snare', 'rim', 'snare', 'kick'] as const), length = c.one(`${key}l`, [1, 1, 2, 2, 3]), from = c.one(`${key}f`, [3, 5, 6, 7, 9, 10, 11, 13, 14]);
      const count = Math.round(length * c.one(`${key}n`, [2, 3, 4, 4, 5])), up = c.yes(`${key}u`, 0.5), top = d === 'kick' ? 96 : 104;
      if (at + from + length <= end) c.roll(d, at + from, length, count, up ? 38 : top, up ? top : 34, c.one(`${key}c`, [1, 1, 1.6, 0.65]));
    }
    // A hole, sometimes closed by a burst.
    if (turn && c.yes(`hole${bar}`, complexity * 0.8)) {
      const from = c.one(`hole${bar}f`, [8, 10, 12, 13]), length = Math.min(16 - from, c.one(`hole${bar}l`, [2, 3, 4]));
      c.clear([...c.lanes.keys()], at + from, at + from + length);
      if (c.yes(`hole${bar}b`, 0.65)) c.roll(c.one(`hole${bar}d`, ['snare', 'rim', 'closedHat'] as const), at + from + length - 1, 1, c.one(`hole${bar}n`, [3, 4, 5, 6]), 50, 110);
    }
  });
}

export const STYLES: Record<StyleId, Style> = {
  trap: { name: 'Trap', bpm: 140, swing: 50, human: 0.15, lean: { snare: 0.2, clap: 0.3 }, kit: '808', draw: trap, about: 'Half time with the snare on beat 3, eighth hats with rolls and triplets.' },
  deepHouse: { name: 'Deep House', bpm: 122, swing: 57, human: 0.35, lean: { clap: 0.6, closedHat: -0.2, highConga: 0.4, lowConga: 0.4, maracas: 0.3 }, kit: '909', draw: deepHouse, about: 'Kick on every beat, open hats between, soft swung percussion.' },
  glitch: { name: 'Glitch', bpm: 136, swing: 50, human: 0.2, lean: {}, kit: '707', draw: glitch, about: 'A broken beat, hats in odd lengths, bursts of repeats and sudden holes.' },
};
export const GENRES: { name: string; styles: StyleId[] }[] = [
  { name: 'Hip-Hop', styles: ['trap'] },
  { name: 'House', styles: ['deepHouse'] },
  { name: 'IDM', styles: ['glitch'] },
];
