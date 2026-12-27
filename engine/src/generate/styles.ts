import type { Drum, Machine } from '../drums.ts';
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
  kit: Machine;
  about: string;
  draw(c: Canvas): void;
}
export type StyleId = 'trap' | 'deepHouse' | 'glitch' | 'deep140' | 'brostep' | 'riddim' | 'boomBap' | 'drill' | 'lofi' | 'peakTime' | 'minimal' | 'dubTechno' | 'acid' | 'industrial' | 'techHouse' | 'chicago' | 'afroHouse' | 'ukGarage' | 'jungle' | 'liquid' | 'neurofunk' | 'drillBass' | 'ambient' | 'electro';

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

/** A third of a beat, in sixteenths. */
const T = 4 / 3;

/** Half time with a lot of air: few kicks, a heavy snare on beat 3, soft percussion that shuffles around it. */
function deep140(c: Canvas) {
  const { density, complexity } = c.taste, layer = c.one('layer', ['none', 'clap', 'rim'] as const);
  // Triplets between the kick and the snare are what gives early dubstep its lurch.
  const lurch = c.yes('lurch', 0.2 + complexity * 0.55);
  const first = c.rhythm('kick0', lurch ? [[0, 2 * T], [0, 4 * T], [0, 2 * T, 4 * T], [0, 5 * T], [0, 4 * T, 10]] : [[0], [0, 6], [0, 3], [0, 10], [0, 3, 6], [0, 6, 10], [0, 3, 11]], 1.2 + density * 1.7);
  const second = c.rhythm('kick1', [[0], [2], [0, 10], [0, 6], [3, 10], [0, 11], [0, 6, 10], [0, 3, 10, 13]], 1 + density * 1.9);
  const hats = c.one('hats', [[2, 6, 10, 14], [0, 3, 6, 10, 12, 14], [2, 4, 6, 10, 14], [0, 6, 10, 13], [2, 3, 6, 10, 11, 14], [4, 6, 10, 12, 14]] as const);
  const perc = (['rim', 'claves', 'lowConga', 'highConga', 'lowTom'] as const).filter((_, i) => c.yes(`perc${i}`, 0.3 + complexity * 0.25)).slice(0, 3), shaker = c.yes('shaker', density * 0.7);
  c.bars(({ at, pair, turn, bar }) => {
    c.hit('snare', at + 8, 120, 1);
    if (layer !== 'none') c.hit(layer, at + 8, 92);
    for (const s of pair ? second : first) c.hit('kick', at + s, s === 0 ? 120 : 98, 1.5);
    for (const s of hats) if (!c.yes(`gap${pair}${s}`, 0.34 - density * 0.4)) c.hit('closedHat', at + s, s % 4 === 2 ? 86 : 64, 0.4);
    for (let s = 1; s < 16; s += 2) if (c.yes(`soft${pair}${s}`, density * 0.7 - 0.2)) c.hit('closedHat', at + s, 44, 0.3);
    // One beat of hats in triplets.
    if (c.yes(`three${pair}`, complexity * 0.75)) { const from = c.one(`three${pair}f`, [4, 12, 12, 0]); c.roll('closedHat', at + from, 4, c.yes(`three${pair}n`, 0.7) ? 3 : 6, 78, 54); }
    if (c.yes(`open${pair}`, 0.3 + density * 0.35)) { const s = c.one(`open${pair}s`, [10, 14, 6]); c.clear(['closedHat'], at + s, at + s + 1); c.hit('openHat', at + s, 84, 1.6); }
    if (shaker) for (let s = 0; s < 16; s++) if (s % 4 !== 0 || density > 0.7) c.hit('maracas', at + s, [40, 34, 62, 44][s % 4], 0.4);
    perc.forEach((d, i) => { for (const s of [1, 3, 5, 6, 7, 10, 11, 13, 14, 15]) if (c.yes(`${d}${pair}${s}`, 0.08 + density * 0.14)) c.hit(d, at + s, 48 + 34 * c.r(`${d}${pair}${s}v`), 0.5 + i * 0.2); });
    for (const s of [7, 11, 15]) if (c.yes(`ghost${pair}${s}`, complexity * 0.32)) c.hit('snare', at + s, 34 + 14 * c.r(`gv${pair}${s}`), 0.3);
    if (turn && c.yes(`fill${bar}`, 0.15 + complexity * 0.55)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2]);
      if (kind === 0) c.roll('lowTom', at + 12, 4, 3, 70, 96);
      if (kind === 1) { c.hit('snare', at + 14, 70); c.hit('snare', at + 15, 88); }
      if (kind === 2) c.clear(['kick', 'closedHat', 'maracas'], at + 12, at + 16);
    }
    if (bar === 0 && c.taste.bars >= 4) c.hit('crash', at, 78, 4);
  });
}

/** Half time at full force: big kick, layered snare, busy hats, a fill at every turn. */
function brostep(c: Canvas) {
  const { density, complexity } = c.taste, ride = c.yes('ride', 0.25);
  const kick = [c.rhythm('kick0', [[0], [0, 6], [0, 3], [0, 2, 6], [0, 3, 6], [0, 4, 6], [0, 6, 10], [0, 3, 6, 11]], 1.4 + density * 2.2),
    c.rhythm('kick1', [[0], [0, 10], [0, 6], [0, 3, 10], [0, 6, 14], [0, 2, 6, 10], [0, 3, 10, 14], [0, 6, 10, 11, 14]], 1.5 + density * 2.4)];
  c.bars(({ at, pair, turn, bar }) => {
    for (const s of kick[pair]) c.hit('kick', at + s, s === 0 ? 127 : s % 2 ? 102 : 112, 1);
    c.hit('snare', at + 8, 127, 1); c.hit('clap', at + 8, 112, 1);
    for (let s = 0; s < 16; s++) {
      if (s % 2 && !c.yes(`fast${pair}${s}`, density * 1.2 - 0.35)) continue;
      if (s % 4 === 0 && c.yes(`gap${pair}${s}`, 0.5 - density * 0.5)) continue;
      c.hit('closedHat', at + s, s % 4 === 2 ? 98 : s % 2 ? 58 : 80, 0.4);
    }
    if (c.yes(`opens${pair}`, 0.35 + density * 0.4)) for (const s of c.one(`opens${pair}s`, [[2, 6, 10, 14], [6, 14], [10], [2, 10]] as const)) { c.clear(['closedHat'], at + s, at + s + 1); c.hit('openHat', at + s, 94, 1); }
    if (ride) for (const s of [0, 4, 8, 12]) c.hit('ride', at + s, s % 8 ? 74 : 88, 1);
    for (const s of [6, 14, 4]) if (c.yes(`roll${pair}${s}`, complexity * 0.45)) c.roll('closedHat', at + s, 2, c.one(`roll${pair}${s}n`, [3, 4, 6]), 62, 104);
    for (const s of [5, 11, 13]) if (c.yes(`ghost${pair}${s}`, complexity * 0.28)) c.hit('snare', at + s, 52, 0.4);
    if (turn && c.yes(`fill${bar}`, 0.4 + complexity * 0.55)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2, 3, 4]);
      if (kind < 4) c.clear(['closedHat', 'openHat'], at + 12, at + 16);
      if (kind === 0) for (const [i, d] of (['highTom', 'highTom', 'midTom', 'lowTom'] as const).entries()) c.hit(d, at + 12 + i, 98 + i * 6, 0.8);
      if (kind === 1) c.roll('snare', at + 12, 4, complexity > 0.6 ? 12 : 6, 68, 122);
      if (kind === 2) { c.clear(['kick'], at + 11, at + 16); c.roll('kick', at + 12, 4, 3, 108, 122); }
      if (kind === 3) { c.hit('snare', at + 12, 106); c.hit('snare', at + 14, 112); c.hit('snare', at + 15, 118); }
      if (kind === 4) c.clear([...c.lanes.keys()], at + 12, at + 16);
    }
    if (bar % 4 === 0) c.hit('crash', at, 108, 4);
  });
}

/** Little, and the same again and again: the bass line does the talking. Triplets in the kick, clap on beat 3, open hats between the beats. */
function riddim(c: Canvas) {
  const { density, complexity } = c.taste, triplets = c.yes('triplets', 0.35 + complexity * 0.45);
  // One figure for all bars. Only the end of a round may differ.
  const figure = c.rhythm('kick', triplets ? [[0, 4 * T], [0, 2 * T], [0, 2 * T, 4 * T], [0, 5 * T], [0, T, 2 * T], [0, 4 * T, 10 * T], [0, 2 * T, 4 * T, 8 * T], [0, 4 * T, 8 * T, 10 * T]] : [[0], [0, 6], [0, 4], [0, 3, 6], [0, 6, 12], [0, 4, 12], [0, 6, 10, 12]], 1.4 + density * 2.2);
  const open = c.one('open', [[2, 6, 10, 14], [2, 6, 14], [6, 14], [2, 10], [6, 10, 14]] as const), tick = c.one('tick', [0, 1, 2]), snare = c.yes('snare', 0.35), color = c.one('color', ['rim', 'cowbell', 'claves', 'tambourine'] as const);
  const dots = [3, 5, 7, 11, 13, 15].filter(s => c.yes(`dot${s}`, density * 0.3 + complexity * 0.12));
  c.bars(({ at, turn, bar }) => {
    for (const s of figure) c.hit('kick', at + s, s === 0 ? 124 : 108, 1);
    c.hit('clap', at + 8, 122, 1); if (snare) c.hit('snare', at + 8, 104, 1);
    if (tick === 1 || density > 0.65) for (let s = 0; s < 16; s += density > 0.8 ? 1 : 2) c.hit('closedHat', at + s, s % 4 === 0 ? 78 : 58, 0.4);
    if (tick === 2) for (let k = 0; k < 12; k++) if (k % 3 !== 1 || density > 0.4) c.hit('closedHat', at + k * T, k % 3 ? 56 : 80, 0.4);
    for (const s of open) { c.clear(['closedHat'], at + s - 0.4, at + s + 0.9); c.hit('openHat', at + s, 90, 1); }
    for (const s of dots) c.hit(color, at + s, 66);
    if (turn && c.yes(`fill${bar}`, 0.25 + complexity * 0.6)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2]);
      if (kind === 0) { c.clear(['kick'], at + 12, at + 16); c.roll('kick', at + 12, 4, 3, 100, 120); }
      if (kind === 1) c.roll('clap', at + 12, 4, 6, 60, 112);
      if (kind === 2) c.clear([...c.lanes.keys()], at + 12, at + 16);
    }
    if (bar === 0 && c.taste.bars >= 4) c.hit('crash', at, 100, 4);
  });
}

/** Kick and snare in dialogue: snare on 2 and 4, swung kicks around it, plain eighth hats. */
function boomBap(c: Canvas) {
  const { density, complexity } = c.taste, sixteen = c.yes('sixteen', density * 0.45), layer = c.yes('layer', 0.3), color = c.one('color', ['tambourine', 'rim', 'cowbell', null, null] as const);
  const first = c.rhythm('kick0', [[0, 10], [0, 6, 10], [0, 7, 10], [0, 2, 10], [0, 3, 10], [0, 9, 10], [0, 7, 9, 10], [0, 2, 7, 10], [0, 3, 6, 10, 11]], 1.6 + density * 2.2);
  const second = c.rhythm('kick1', [[0, 10], [2, 10], [0, 7], [0, 10, 11], [0, 7, 10], [2, 7, 10], [0, 6, 9, 10], [0, 3, 10, 15], [0, 2, 7, 10, 15]], 1.6 + density * 2.3);
  const open = c.one('open', [[14], [6], [15], [7], []] as const);
  c.bars(({ at, pair, turn, bar }) => {
    for (const s of pair ? second : first) c.hit('kick', at + s, s === 0 ? 118 : s % 2 ? 94 : 108, 1);
    for (const s of [4, 12]) { c.hit('snare', at + s, s === 4 ? 114 : 118, 0.8); if (layer) c.hit('clap', at + s, 78); }
    for (let s = 0; s < 16; s++) {
      if (s % 2 && !sixteen && !c.yes(`soft${pair}${s}`, density * 0.4 - 0.08)) continue;
      if (s % 4 === 2 && c.yes(`gap${pair}${s}`, 0.2 - density * 0.2)) continue;
      c.hit('closedHat', at + s, s % 4 === 0 ? 94 : s % 2 === 0 ? 72 : 46, 0.4);
    }
    for (const s of open) if (c.yes(`open${pair}`, 0.35 + density * 0.4)) { c.clear(['closedHat'], at + s, at + s + 1); c.hit('openHat', at + s, 82, 1); }
    // Ghosts stay beside the backbeat, soft enough to be felt more than heard.
    for (const s of [3, 7, 9, 11, 15]) if (c.yes(`ghost${pair}${s}`, complexity * 0.42)) c.hit('snare', at + s, 28 + 16 * c.r(`gv${pair}${s}`), 0.3);
    if (color) for (const s of c.one('spots', [[4, 12], [2, 6, 10, 14], [7], [3, 11], [14]] as const)) if (c.yes(`color${pair}${s}`, 0.35 + complexity * 0.5)) c.hit(color, at + s, 58);
    if (turn && c.yes(`fill${bar}`, 0.2 + complexity * 0.6)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2, 3]);
      if (kind === 0) { c.hit('snare', at + 14, 74); c.hit('snare', at + 15, 90); }
      if (kind === 1) { c.clear(['kick'], at + 12, at + 16); c.hit('kick', at + 14, 104, 1); c.hit('kick', at + 15, 96, 1); }
      if (kind === 2) c.clear(['kick', 'closedHat', 'openHat'], at + 13, at + 16);
      if (kind === 3) c.hit('snare', at + 10, 88);
    }
    if (bar === 0 && c.taste.bars >= 4) c.hit('crash', at, 82, 4);
  });
}

/** Hats in threes, a snare that comes on beat 3 and then late on beat 4, kicks that push and slide. */
function drill(c: Canvas) {
  const { density, complexity } = c.taste, layer = c.yes('layer', 0.5), perc = c.one('perc', ['rim', 'claves', 'highTom', 'cowbell'] as const);
  const kick = [c.rhythm('kick0', [[0], [0, 11], [0, 3], [0, 6, 14], [0, 3, 11], [0, 10, 13], [0, 3, 6, 14], [0, 5, 11, 14]], 1.4 + density * 2),
    c.rhythm('kick1', [[2], [0, 7], [2, 8], [0, 3, 8], [2, 5, 10], [0, 6, 9], [2, 6, 8, 15], [0, 3, 6, 10, 14]], 1.5 + density * 2)];
  c.bars(({ at, pair, turn, bar }) => {
    const back = pair ? 12 : 8;
    c.hit('snare', at + back, 118, 0.8); if (layer) c.hit('clap', at + back, 104);
    for (const s of kick[pair]) c.hit('kick', at + s, s === 0 ? 120 : 104, 1.5);
    // 3 + 3 + 2, twice.
    for (const s of [0, 3, 6, 8, 11, 14]) c.hit('closedHat', at + s, s % 8 === 0 ? 100 : 82, 0.4);
    for (const s of [2, 5, 10, 13, 15]) if (c.yes(`more${pair}${s}`, density * 0.85 - 0.12)) c.hit('closedHat', at + s, 56, 0.4);
    for (const [i, s] of [14, 6, 11, 3].entries()) if (c.yes(`roll${pair}${s}`, (0.1 + complexity * 0.62) * [1.2, 0.9, 0.7, 0.5][i])) c.roll('closedHat', at + s, s === 11 || s === 3 ? 3 : 2, c.one(`roll${pair}${s}n`, s === 11 || s === 3 ? [4, 6, 9] : [3, 4, 6]), c.yes(`roll${pair}${s}u`, 0.6) ? 58 : 100, 86);
    if (c.yes(`open${pair}`, 0.2 + density * 0.3)) { const s = c.one(`open${pair}s`, [6, 10, 14]); c.clear(['closedHat'], at + s, at + s + 1); c.hit('openHat', at + s, 86, 1.4); }
    for (const s of [2, 5, 7, 10, 13]) if (c.yes(`perc${pair}${s}`, 0.04 + complexity * 0.26)) c.hit(perc, at + s, 72);
    if (c.yes(`ghost${pair}`, complexity * 0.7)) c.hit('snare', at + (pair ? c.one('ghost1', [6, 15, 9]) : c.one('ghost0', [14, 14, 3])), 52, 0.4);
    if (turn && c.yes(`fill${bar}`, 0.15 + complexity * 0.5)) {
      if (c.yes(`fill${bar}k`, 0.5)) c.roll('snare', at + 14, 2, c.one(`fill${bar}n`, [3, 4]), 60, 104);
      else c.clear(['kick', 'closedHat', 'openHat'], at + 13, at + 16);
    }
    if (bar === 0 && c.taste.bars >= 4) c.hit('crash', at, 90, 4);
  });
}

/** The same few hits, soft and lazy: snare a little late, hats uneven, now and then something missing. */
function lofi(c: Canvas) {
  const { density, complexity } = c.taste, back = c.one('back', ['snare', 'snare', 'rim'] as const), shaker = c.yes('shaker', density * 0.6), ride = c.yes('ride', 0.2);
  const first = c.rhythm('kick0', [[0], [0, 10], [0, 7], [0, 6], [0, 7, 10], [0, 3, 10], [0, 9, 10]], 1.3 + density * 1.6), second = c.rhythm('kick1', [[0], [0, 10], [2, 10], [0, 7], [0, 11], [0, 7, 10], [0, 2, 10], [0, 7, 10, 15]], 1.3 + density * 1.8);
  const hat = ride ? 'ride' : 'closedHat';
  c.bars(({ at, pair, turn, bar }) => {
    for (const s of pair ? second : first) c.hit('kick', at + s, s === 0 ? 102 : 86, 1);
    for (const s of [4, 12]) c.hit(back, at + s, 96 + 6 * c.r(`bv${pair}${s}`), 0.8);
    for (let s = 0; s < 16; s++) {
      if (s % 2 ? !c.yes(`soft${pair}${s}`, density * 0.55 - 0.12) : c.yes(`gap${pair}${s}`, 0.24 - density * 0.24)) continue;
      c.hit(hat, at + s, (s % 4 === 2 ? 74 : s % 2 ? 40 : 60) + 10 * c.r(`hv${pair}${s}`), 0.4);
    }
    if (shaker) for (let s = 0; s < 16; s += 2) c.hit('maracas', at + s, s % 4 ? 48 : 32, 0.4);
    if (c.yes(`open${pair}`, 0.15 + density * 0.3)) { const s = c.one(`open${pair}s`, [14, 6, 10]); c.clear(['closedHat'], at + s, at + s + 1); c.hit('openHat', at + s, 62, 1); }
    for (const s of [7, 9, 11, 15, 3]) if (c.yes(`ghost${pair}${s}`, complexity * 0.36)) c.hit(back, at + s, 26 + 14 * c.r(`gv${pair}${s}`), 0.3);
    for (const s of [3, 6, 11, 14]) if (back !== 'rim' && c.yes(`rim${pair}${s}`, complexity * 0.24)) c.hit('rim', at + s, 48);
    if (turn && c.yes(`fill${bar}`, 0.15 + complexity * 0.5)) {
      if (c.yes(`fill${bar}k`, 0.5)) c.clear(['kick', hat, 'maracas', 'openHat'], at + 13, at + 16);
      else { c.hit(back, at + 14, 58); c.hit(back, at + 15, 70); }
    }
  });
}

/** Four to the floor for every techno style. */
const four = (c: Canvas, at: number, first = 122, others = 118) => { for (const s of [0, 4, 8, 12]) c.hit('kick', at + s, s ? others : first, 1); };

/** Big and straight: open hat on every offbeat, driving sixteenths, a ride that lifts it, claps only sometimes. */
function peakTime(c: Canvas) {
  const { density, complexity } = c.taste, clap = c.yes('clap', 0.65), ride = c.yes('ride', 0.2 + density * 0.5), toms = c.yes('toms', 0.25 + complexity * 0.45);
  const accents = c.one('accents', [[64, 48, 0, 56], [50, 66, 0, 60], [70, 44, 0, 44], [44, 58, 0, 74]] as const), rides = c.one('rides', [[2, 6, 10, 14], [0, 2, 4, 6, 8, 10, 12, 14], [0, 4, 8, 12]] as const);
  const tom = [0, 1].map(k => c.rhythm(`tom${k}`, [[3], [7, 14], [3, 11], [3, 6, 11], [6, 9, 14], [2, 7, 10, 15], [3, 6, 9, 11, 14]], 1 + density * 2.6));
  c.bars(({ at, pair, turn, bar }) => {
    four(c, at);
    if (clap) for (const s of [4, 12]) c.hit('clap', at + s, 104);
    for (const s of [2, 6, 10, 14]) c.hit('openHat', at + s, s % 8 === 2 ? 96 : 104, 1);
    for (let s = 0; s < 16; s++) if (accents[s % 4] && c.yes(`hat${pair}${s}`, 0.35 + density * 0.65)) c.hit('closedHat', at + s, accents[s % 4], 0.4);
    if (ride) for (const s of rides) c.hit('ride', at + s, s % 4 ? 88 : 74, 1);
    if (toms) tom[pair].forEach((s, i) => c.hit(c.yes(`skin${i}`, 0.7) ? 'lowTom' : 'midTom', at + s, 66 + 20 * c.r(`touch${pair}${i}`), 0.8));
    for (const s of [3, 7, 10, 15]) if (c.yes(`snare${pair}${s}`, complexity * 0.26)) c.hit('snare', at + s, 52 + 14 * c.r(`sv${pair}${s}`), 0.4);
    if (turn && c.yes(`fill${bar}`, 0.25 + complexity * 0.6)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2, 3]);
      if (kind === 0) c.roll('snare', at + 12, 4, 8, 48, 108);
      if (kind === 1) c.clear(['kick'], at + 12, at + 16);
      if (kind === 2) { c.clear(['kick', 'closedHat', 'openHat', 'ride'], at + 14, at + 16); c.hit('clap', at + 14, 100); }
      if (kind === 3) for (const [i, s] of [12, 13, 14, 15].entries()) c.hit(i < 2 ? 'midTom' : 'lowTom', at + s, 76 + i * 9, 0.8);
    }
    if (bar % 8 === 0 && c.taste.bars >= 4) c.hit('crash', at, 98, 4);
  });
}

/** Little of everything. One small figure that is counted in threes or fives against the kick, and short dry sounds. */
function minimal(c: Canvas) {
  const { density, complexity, bars } = c.taste, main = c.one('main', ['rim', 'claves', 'cowbell', 'highConga'] as const), second = c.one('second', (['maracas', 'highTom', 'lowConga', 'rim'] as const).filter(d => d !== main));
  const cycle = c.one('cycle', complexity > 0.3 ? [3, 5, 6, 7] : [4, 6, 8]), shift = c.one('shift', [1, 2, 3]), back = c.one('back', ['clap', 'snare', null] as const), hats = c.one('hats', [[2, 6, 10, 14], [2, 10], [2, 6, 10, 13], [2, 5, 10, 14]] as const);
  c.bars(({ at, pair, turn, bar }) => {
    four(c, at, 112, 108);
    if (c.yes(`pick${pair}`, complexity * 0.6)) c.hit('kick', at + c.one(`pick${pair}s`, [15, 7, 11]), 62);
    if (back) for (const s of [4, 12]) c.hit(back, at + s, 76);
    for (const s of hats) c.hit('closedHat', at + s, 82, 0.4);
    for (let s = 0; s < 16; s++) if (c.yes(`tick${pair}${s}`, density * 0.62 - 0.08)) { if (!c.has('closedHat', at + s)) c.hit('closedHat', at + s, 30 + 16 * c.r(`tv${pair}${s}`), 0.3); }
    if (c.yes(`open${pair}`, density * 0.5)) { const s = c.one('openAt', [6, 14, 10]); c.clear(['closedHat'], at + s, at + s + 1); c.hit('openHat', at + s, 70, 1); }
    for (const s of [3, 6, 9, 11, 14]) if (c.yes(`second${pair}${s}`, 0.04 + density * 0.28)) c.hit(second, at + s, 44 + 18 * c.r(`qv${pair}${s}`), 0.4);
    if (turn && c.yes(`fill${bar}`, 0.15 + complexity * 0.45)) c.clear(c.yes(`fill${bar}k`, 0.5) ? ['kick'] : ['closedHat', 'openHat'], at + 12, at + 16);
  });
  // The figure begins again every two bars, so that it still can be remembered.
  for (let bar = 0; bar < bars; bar += 2) for (let s = shift, i = 0; s < 32; s += cycle, i++) c.hit(main, bar * 16 + s, i % 3 === 0 ? 88 : 64, 0.4);
}

/** Soft and deep. Few hits, and each of them comes back quieter, as from a delay. */
function dubTechno(c: Canvas) {
  const { density, complexity, bars } = c.taste, sound = c.one('sound', ['rim', 'rim', 'claves', 'highConga'] as const), gap = c.one('gap', [3, 3, 2]), back = c.one('back', ['clap', 'snare', null] as const), shaker = c.yes('shaker', 0.25 + density * 0.6);
  const open = c.yes('open', 0.6);
  c.bars(({ at, pair, turn, bar }) => {
    four(c, at, 110, 106);
    for (const s of [2, 6, 10, 14]) c.hit(open ? 'openHat' : 'closedHat', at + s, s % 8 === 2 ? 68 : 78, open ? 1 : 0.4);
    if (back) for (const s of [4, 12]) c.hit(back, at + s, 70);
    if (shaker) for (let s = 0; s < 16; s++) if (s % 2 === 0 || density > 0.6) c.hit('maracas', at + s, [34, 24, 50, 28][s % 4], 0.4);
    for (let s = 0; s < 16; s++) if (!(open && s % 4 === 2) && c.yes(`hat${pair}${s}`, density * 0.5 - 0.08) && !c.has('closedHat', at + s)) c.hit('closedHat', at + s, 32 + 18 * c.r(`hv${pair}${s}`), 0.3);
    if (c.yes(`perc${pair}`, complexity * 0.7)) c.hit('lowConga', at + c.one(`perc${pair}s`, [7, 11, 13]), 54);
    if (turn && c.yes(`fill${bar}`, 0.1 + complexity * 0.4)) c.clear(['kick'], at + (c.yes(`fill${bar}k`, 0.5) ? 12 : 8), at + 16);
  });
  const calls = c.rhythm('calls', [[3], [7], [3, 23], [6, 17], [1, 11, 23], [3, 13, 22], [3, 9, 19, 26]], 1 + density * 2.4), echoes = 2 + Math.round(complexity * 3);
  for (let bar = 0; bar < bars; bar += 2) for (const s of calls) for (let i = 0; i <= echoes; i++) {
    const step = s + i * gap;
    if (step < 32 && !c.has(sound, bar * 16 + step)) c.hit(sound, bar * 16 + step, 84 * 0.74 ** i, 0.4);
  }
}

/** A busy 909: accents that wander through the hats, claps on 2 and 4, snares that answer them, rolls at the end. */
function acid(c: Canvas) {
  const { density, complexity } = c.taste, both = c.yes('both', 0.4), cow = c.one('cow', ['cowbell', 'rim', null, null] as const), wander = c.one('wander', [3, 5, 6]);
  const snare = [0, 1].map(k => c.rhythm(`snare${k}`, [[], [7], [10], [7, 10], [3, 11], [7, 9, 14], [3, 6, 10], [1, 7, 10, 15]], complexity * 3.6));
  c.bars(({ at, pair, turn, bar }) => {
    four(c, at);
    for (const s of [4, 12]) { c.hit('clap', at + s, 108); if (both) c.hit('snare', at + s, 92); }
    for (const s of snare[pair]) c.hit('snare', at + s, s === 10 || s === 7 ? 76 : 56, 0.4);
    for (let s = 0; s < 16; s++) if (s % 4 !== 2 && c.yes(`hat${pair}${s}`, 0.22 + density * 0.8)) c.hit('closedHat', at + s, (pair * 16 + s) % wander === 0 ? 96 : 58, 0.4);
    for (const s of [2, 6, 10, 14]) c.hit('openHat', at + s, 102, 1);
    if (c.yes(`push${pair}`, complexity * 0.5)) c.hit('kick', at + c.one(`push${pair}s`, [14, 15, 7]), 88);
    if (cow) for (const s of [3, 6, 9, 11, 14]) if (c.yes(`cow${pair}${s}`, 0.1 + density * 0.4)) c.hit(cow, at + s, 72);
    if (turn && c.yes(`fill${bar}`, 0.35 + complexity * 0.6)) {
      const kind = c.one(`fill${bar}k`, [0, 0, 1, 2]);
      if (kind === 0) { const long = c.one(`fill${bar}n`, [4, 4, 8]); c.roll('snare', at + 16 - long, long, long, 46, 112); }
      if (kind === 1) { c.clear(['kick'], at + 12, at + 16); c.roll('closedHat', at + 14, 2, 4, 64, 104); }
      if (kind === 2) for (const [i, s] of [10, 12, 13, 14, 15].entries()) c.hit((['highTom', 'highTom', 'midTom', 'midTom', 'lowTom'] as const)[i], at + s, 84 + i * 5, 0.8);
    }
    if (bar % 8 === 0 && c.taste.bars >= 4) c.hit('crash', at, 96, 4);
  });
}

/** Fast and hard: extra kicks that stumble, toms in odd groups, claps off the beat. */
function industrial(c: Canvas) {
  const { density, complexity, bars } = c.taste, metal = c.one('metal', ['rim', 'cowbell', 'claves'] as const), group = c.one('group', [3, 5, 6, 7]), skin = c.one('skin', ['lowTom', 'midTom'] as const), open = c.yes('open', 0.6), ride = c.yes('ride', 0.2 + density * 0.4);
  const extra = [0, 1].map(k => c.rhythm(`kick${k}`, [[], [14], [15], [7], [3, 14], [6, 15], [7, 10], [3, 6, 14], [2, 7, 11, 15]], density * 1.4 + complexity * 1.8));
  const claps = [0, 1].map(k => c.rhythm(`clap${k}`, [[4, 12], [12], [4], [4, 11], [7, 12], [4, 10, 15], [3, 6, 12]], 1.2 + complexity * 1.6));
  c.bars(({ at, pair, turn, bar }) => {
    four(c, at, 127, 124);
    for (const s of extra[pair]) c.hit('kick', at + s, 100);
    for (const s of claps[pair]) c.hit('clap', at + s, s % 4 ? 98 : 114);
    for (let s = 0; s < 16; s++) if (!(open && s % 4 === 2) && c.yes(`hat${pair}${s}`, 0.1 + density * 0.8)) c.hit('closedHat', at + s, s % 4 === 2 ? 98 : 68, 0.4);
    if (open) for (const s of [2, 6, 10, 14]) c.hit('openHat', at + s, 106, 1);
    if (ride) for (const s of [0, 4, 8, 12]) c.hit('ride', at + s, 90, 1);
    for (const s of [1, 5, 9, 11, 13]) if (c.yes(`metal${pair}${s}`, 0.05 + complexity * 0.38)) c.hit(metal, at + s, 84);
    if (c.yes(`burst${pair}`, complexity * 0.55)) c.roll('snare', at + c.one(`burst${pair}s`, [6, 9, 13]), 1, c.one(`burst${pair}n`, [2, 3]), 86, 70);
    if (turn && c.yes(`fill${bar}`, 0.3 + complexity * 0.6)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2]);
      if (kind === 0) for (let s = 12; s < 16; s++) c.hit('kick', at + s, 104 + (s - 12) * 6);
      if (kind === 1) c.clear(['kick', 'closedHat', 'openHat', 'ride'], at + 12, at + 16);
      if (kind === 2) c.roll('snare', at + 12, 4, 8, 60, 118);
    }
    if (bar % 4 === 0 && bars >= 4) c.hit('crash', at, 104, 4);
  });
  for (let bar = 0; bar < bars; bar += 2) for (let s = group, i = 0; s < 32; s += group, i++) if (s % 4 && c.yes(`tom${i}`, 0.35 + density * 0.5)) c.hit(skin, bar * 16 + s, 84 + 18 * c.r(`tv${i}`), 0.8);
}

/** Tight and rolling: hats that skip, dry rims and toms that answer each other, a kick that pushes into the next bar. */
function techHouse(c: Canvas) {
  const { density, complexity } = c.taste, snap = c.yes('snap', 0.35), ride = c.yes('ride', density * 0.35), tom = c.one('tom', ['lowTom', 'midTom'] as const);
  const rim = [0, 1].map(k => c.rhythm(`rim${k}`, [[3], [7, 10], [3, 11], [1, 7, 11], [3, 6, 11], [3, 7, 10, 14], [1, 3, 9, 11, 14]], 1.2 + density * 2.2));
  const toms = [0, 1].map(k => c.rhythm(`tom${k}`, [[], [14], [6], [10, 13], [6, 9], [5, 10, 15], [2, 9, 14], [6, 7, 13, 15]], complexity * 3.4));
  const push = c.one('push', [15, 11, 7, 14]);
  c.bars(({ at, pair, turn, bar }) => {
    four(c, at, 120, 116);
    if (pair && c.yes('pushed', 0.25 + complexity * 0.6)) c.hit('kick', at + push, 84);
    for (const s of [4, 12]) { c.hit('clap', at + s, 108); if (snap) c.hit('snare', at + s, 78); }
    for (const s of [2, 6, 10, 14]) c.hit('openHat', at + s, s % 8 === 2 ? 92 : 100, 0.8);
    for (let s = 0; s < 16; s++) if (s % 4 !== 2 && c.yes(`hat${pair}${s}`, (s % 4 === 3 ? 0.4 : 0.15) + density * 0.65)) c.hit('closedHat', at + s, s % 4 === 3 ? 78 : 52, 0.4);
    if (c.yes(`skip${pair}`, 0.1 + complexity * 0.6)) c.roll('closedHat', at + c.one(`skip${pair}s`, [7, 15, 3]), 1, 2, 74, 54);
    if (ride) for (const s of [2, 6, 10, 14]) c.hit('ride', at + s, 70, 1);
    rim[pair].forEach((s, i) => c.hit('rim', at + s, 66 + 20 * c.r(`rv${pair}${i}`), 0.4));
    toms[pair].forEach((s, i) => c.hit(tom, at + s, 68 + 18 * c.r(`tv${pair}${i}`), 0.8));
    if (turn && c.yes(`fill${bar}`, 0.25 + complexity * 0.6)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2, 3]);
      if (kind === 0) c.roll('snare', at + 12, 4, 4, 54, 96);
      if (kind === 1) c.clear(['kick'], at + 12, at + 16);
      if (kind === 2) c.clear(['kick', 'closedHat', 'openHat', 'ride'], at + 14, at + 16);
      if (kind === 3) for (const [i, s] of [11, 13, 14, 15].entries()) c.hit(i % 2 ? 'midTom' : 'lowTom', at + s, 74 + i * 8, 0.8);
    }
    if (bar % 8 === 0 && c.taste.bars >= 4) c.hit('crash', at, 90, 4);
  });
}

/** An old drum box left running: rim in the gaps, toms that talk, tambourine or cowbell, snares that tumble. */
function chicago(c: Canvas) {
  const { density, complexity } = c.taste, back = c.one('back', ['clap', 'clap', 'snare'] as const), extra = c.one('extra', ['tambourine', 'cowbell', 'tambourine', null] as const), straight = c.yes('straight', 0.65);
  const rim = [0, 1].map(k => c.rhythm(`rim${k}`, [[3], [7], [3, 9], [7, 14], [3, 6, 11], [3, 7, 10], [1, 3, 9, 14], [3, 6, 9, 11, 14]], 1 + density * 2.6));
  const toms = [0, 1].map(k => c.rhythm(`tom${k}`, [[], [15], [10, 11], [13, 15], [7, 10, 11], [6, 7, 14], [3, 10, 13, 15]], complexity * 3));
  const line = c.one('line', [['highTom', 'midTom', 'lowTom'], ['lowTom', 'lowTom', 'midTom'], ['midTom', 'lowTom', 'lowTom']] as const), bell = c.one('bell', [[2, 6, 10, 14], [0, 3, 6, 10, 12], [2, 5, 10, 13]] as const);
  c.bars(({ at, pair, turn, bar }) => {
    four(c, at, 118, 114);
    for (const s of [4, 12]) c.hit(back, at + s, 106);
    for (const s of straight ? [2, 6, 10, 14] : pair ? [2, 6, 11, 14] : [2, 6, 10, 15]) c.hit('openHat', at + s, 96, 1);
    for (let s = 0; s < 16; s++) if (!c.has('openHat', at + s) && c.yes(`hat${pair}${s}`, 0.2 + density * 0.75)) c.hit('closedHat', at + s, s % 4 === 0 ? 78 : 58, 0.4);
    for (const s of rim[pair]) c.hit('rim', at + s, s % 2 ? 78 : 70);
    toms[pair].forEach((s, i) => c.hit(line[i % 3], at + s, 80, 0.8));
    if (extra) for (const s of extra === 'cowbell' ? bell : [0, 2, 4, 6, 8, 10, 12, 14]) if (c.yes(`extra${pair}${s}`, 0.25 + density * 0.65)) c.hit(extra, at + s, s % 4 ? 66 : 52);
    if (turn && c.yes(`fill${bar}`, 0.3 + complexity * 0.6)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2]);
      if (kind === 0) for (const [i, s] of c.one(`fill${bar}s`, [[10, 13, 14, 15], [9, 11, 14, 15], [12, 13, 14, 15], [7, 10, 13, 15]]).entries()) c.hit('snare', at + s, 72 + i * 10);
      if (kind === 1) for (const [i, s] of [12, 13, 14, 15].entries()) c.hit((['highTom', 'highTom', 'midTom', 'lowTom'] as const)[i], at + s, 84 + i * 6, 0.8);
      if (kind === 2) c.clear(['kick'], at + 12, at + 16);
    }
    if (bar % 8 === 0 && c.taste.bars >= 4) c.hit('crash', at, 94, 4);
  });
}

/** Hands on skins: congas and toms in threes against the four, a shaker that never stops, a clave on top. */
function afroHouse(c: Canvas) {
  const { density, complexity } = c.taste, clave = c.one('clave', ['claves', 'rim', 'cowbell'] as const), back = c.one('back', ['clap', 'rim', null] as const);
  // Son clave, rumba clave and the 3 + 3 + 2 they share, over two bars.
  const key = c.one('key', [[[0, 6, 12], [4, 8]], [[0, 6, 14], [4, 8]], [[4, 8], [0, 6, 12]], [[0, 3, 6, 8, 11, 14], [0, 3, 6, 8, 11, 14]]]);
  const conga = [0, 1].map(k => c.rhythm(`conga${k}`, [[3, 6], [6, 7, 14], [3, 6, 11, 14], [2, 3, 6, 10, 11], [3, 6, 7, 11, 14, 15], [2, 3, 6, 7, 10, 11, 14, 15]], 2 + density * 4.6));
  const tom = [0, 1].map(k => c.rhythm(`tom${k}`, [[], [6], [3, 6], [11, 14], [3, 6, 14], [6, 9, 11, 14], [3, 6, 11, 14]], 0.5 + complexity * 3));
  c.bars(({ at, pair, turn, bar }) => {
    four(c, at, 114, 110);
    if (back && back !== clave) for (const s of [4, 12]) c.hit(back, at + s, back === 'clap' ? 88 : 74);
    for (let s = 0; s < 16; s++) if (s % 2 === 0 || c.yes(`shake${pair}${s}`, density * 1.3)) c.hit('maracas', at + s, [52, 36, 80, 44][s % 4], 0.4);
    if (c.yes('open', 0.6)) for (const s of [2, 6, 10, 14]) c.hit('openHat', at + s, 72, 0.8);
    else for (const s of [2, 6, 10, 14]) c.hit('closedHat', at + s, 76, 0.4);
    for (const s of key[pair]) c.hit(clave, at + s, 72, 0.4);
    conga[pair].forEach((s, i) => c.hit(s % 4 === 3 || c.yes(`skin${pair}${i}`, 0.3) ? 'highConga' : 'lowConga', at + s, 64 + 28 * c.r(`touch${pair}${i}`), 0.8));
    tom[pair].forEach((s, i) => c.hit(c.yes(`drum${i}`, 0.65) ? 'lowTom' : 'midTom', at + s, 82 + 14 * c.r(`tv${pair}${i}`), 1));
    if (turn && c.yes(`fill${bar}`, 0.25 + complexity * 0.6)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2]);
      if (kind === 0) for (const [i, s] of [12, 13, 14, 15].entries()) c.hit((['highTom', 'midTom', 'midTom', 'lowTom'] as const)[i], at + s, 82 + i * 7, 0.8);
      if (kind === 1) c.clear(['kick'], at + 12, at + 16);
      if (kind === 2) c.roll('highConga', at + 14, 2, 3, 70, 100);
    }
  });
}

/** Two-step: the kick skips beat 3 and comes late, snare on 2 and 4, everything between shuffles. */
function ukGarage(c: Canvas) {
  const { density, complexity } = c.taste, clap = c.yes('clap', 0.5);
  const first = c.rhythm('kick0', [[0], [0, 10], [0, 7], [0, 10, 15], [0, 7, 10], [0, 3, 10], [0, 7, 10, 15]], 1.7 + density * 1.6), second = c.rhythm('kick1', [[0, 10], [2, 10], [0, 11], [0, 7, 11], [0, 6, 10], [2, 7, 10], [0, 3, 10, 14]], 1.7 + density * 1.7);
  const rim = [0, 1].map(k => c.rhythm(`rim${k}`, [[7], [3, 9], [7, 14], [3, 7, 14], [1, 6, 9], [3, 6, 9, 15], [1, 3, 7, 10, 14]], 0.9 + density * 2.4)), opens = c.one('open', [[2, 6, 14], [6, 14], [2, 10], [6], [2, 6, 10, 14]] as const);
  c.bars(({ at, pair, turn, bar }) => {
    for (const s of pair ? second : first) c.hit('kick', at + s, s === 0 ? 118 : 104, 1);
    for (const s of [4, 12]) { c.hit('snare', at + s, 114, 0.6); if (clap) c.hit('clap', at + s, 92); }
    for (const s of opens) c.hit('openHat', at + s, 88, 0.8);
    for (let s = 0; s < 16; s++) if (!opens.some(o => o === s) && c.yes(`hat${pair}${s}`, (s % 2 ? 0.05 : 0.5) + density * 0.6)) c.hit('closedHat', at + s, s % 4 === 2 ? 88 : s % 2 ? 54 : 70, 0.4);
    for (const s of rim[pair]) c.hit('rim', at + s, s % 2 ? 70 : 62, 0.4);
    for (const s of [3, 7, 9, 11, 15]) if (c.yes(`ghost${pair}${s}`, complexity * 0.4)) c.hit('snare', at + s, 32 + 20 * c.r(`gv${pair}${s}`), 0.3);
    // Three in the time of two sixteenths.
    if (c.yes(`trip${pair}`, complexity * 0.55)) c.roll('rim', at + c.one(`trip${pair}s`, [6, 14, 10]), 2, 3, 58, 82);
    if (turn && c.yes(`fill${bar}`, 0.2 + complexity * 0.6)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2]);
      if (kind === 0) { c.hit('snare', at + 14, 76); c.hit('snare', at + 15, 94); }
      if (kind === 1) c.clear(['kick', 'closedHat', 'openHat', 'rim'], at + 13, at + 16);
      if (kind === 2) c.roll('snare', at + 14, 2, 3, 60, 92);
    }
    if (bar % 8 === 0 && c.taste.bars >= 4) c.hit('crash', at, 86, 4);
  });
}

/** Half a bar of a break: kicks, loud snares and soft ones. */
type Slice = readonly [kick: readonly number[], snare: readonly number[], ghost: readonly number[]];
/** A funk break that was cut into halves and put together again. The second bar is the one that stumbles. */
function jungle(c: Canvas) {
  const { density, complexity, bars } = c.taste, ride = c.yes('ride', 0.45), tamb = c.yes('tamb', density * 0.45);
  const open: Slice[] = [[[0, 2], [4], [7]], [[0], [4], [7]], [[0, 3], [4], [7]], [[0, 2], [4], [1, 7]]], close: Slice[] = [[[2, 3], [4], [1, 7]], [[2], [4], [1]], [[2, 3], [4], [7]], [[0, 3], [4], [1, 7]]];
  const late: Slice[] = [[[2, 3], [6], [1]], [[2], [6], [1, 4]], [[3], [6], [1, 7]], [[0, 2], [5], [7]]], first = c.one('first', open), second = c.one('second', close), third = c.one('third', open), fourth = c.yes('late', 0.35 + complexity * 0.55) ? c.one('late4', late) : c.one('fourth', close);
  c.bars(({ at, pair, turn, bar }) => {
    for (const [half, slice] of (pair ? [third, fourth] : [first, second]).entries()) {
      const from = at + half * 8;
      slice[0].forEach((s, i) => c.hit('kick', from + s, s === 0 && !half ? 118 : i ? 110 : 98, 1));
      for (const s of slice[1]) c.hit('snare', from + s, 116, 0.6);
      for (const s of slice[2]) if (c.yes(`g${pair}${half}${s}`, 0.35 + density * 0.6)) c.hit('snare', from + s, 48 + 20 * c.r(`gv${pair}${half}${s}`), 0.3);
    }
    for (let s = 0; s < 16; s++) if (s % 2 ? c.yes(`odd${pair}${s}`, density * 0.75 - 0.15) : c.yes(`even${pair}${s}`, 0.7 + density * 0.3)) c.hit(ride && s % 2 === 0 ? 'ride' : 'closedHat', at + s, s % 4 === 0 ? 84 : s % 2 ? 48 : 70, 0.5);
    if (c.yes(`open${pair}`, 0.2 + density * 0.4)) { const s = c.one(`open${pair}s`, [14, 10, 6]); c.clear(['closedHat', 'ride'], at + s, at + s + 1); c.hit('openHat', at + s, 86, 1); }
    if (tamb) for (const s of [2, 6, 10, 14]) c.hit('tambourine', at + s, 58);
    // One slice that is triggered again and again.
    if (c.yes(`cut${pair}`, complexity * 0.55)) { const s = c.one(`cut${pair}s`, [6, 14, 13]), n = c.one(`cut${pair}n`, [3, 4]); c.clear(['kick'], at + s, at + s + 2); c.roll('snare', at + s, 2, n, 64, 104); }
    if (turn && c.yes(`fill${bar}`, 0.3 + complexity * 0.6)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2]);
      if (kind === 0) { c.clear(['kick'], at + 12, at + 16); c.roll('snare', at + 12, 4, c.one(`fill${bar}n`, [6, 8]), 50, 114); }
      if (kind === 1) { c.clear(['kick', 'closedHat', 'ride', 'openHat'], at + 14, at + 16); c.hit('snare', at + 14, 108); }
      if (kind === 2) for (const [i, s] of [10, 11, 13, 14].entries()) c.hit(i % 2 ? 'kick' : 'snare', at + s, 92 + i * 5);
    }
  });
  if (bars >= 4) for (let bar = 0; bar < bars; bar += 8) c.hit('crash', bar * 16, 92, 4);
}

/** Two-step that flows: soft hats and ride in eighths, a shaker, ghosts that lead into the snare. */
function liquid(c: Canvas) {
  const { density, complexity } = c.taste, ride = c.yes('ride', 0.2 + density * 0.45), shaker = c.yes('shaker', 0.2 + density * 0.5), rims = c.yes('rims', 0.15 + complexity * 0.6);
  const first = c.rhythm('kick0', [[0, 10], [0, 10], [0, 2, 10], [0, 7, 10], [0, 10, 11]], 1.7 + density * 1.3), second = c.rhythm('kick1', [[0, 10], [0, 10], [2, 10], [0, 9], [0, 7, 10], [0, 3, 10], [0, 2, 10, 15]], 1.7 + density * 1.5);
  const rim = [0, 1].map(k => c.rhythm(`rim${k}`, [[7], [3, 9], [6, 14], [3, 6, 11], [1, 7, 10, 14]], 1 + complexity * 2.4)), opens = c.one('open', [[14], [6], [2, 10], [6, 14], []] as const);
  c.bars(({ at, pair, turn, bar }) => {
    for (const s of pair ? second : first) c.hit('kick', at + s, s === 0 ? 114 : s === 10 ? 108 : 88, 1);
    for (const s of [4, 12]) c.hit('snare', at + s, 110, 0.6);
    for (let s = 0; s < 16; s++) {
      if (s % 2 === 0 ? c.yes(`gap${pair}${s}`, 0.18 - density * 0.18) : !c.yes(`soft${pair}${s}`, density * 0.7 - 0.12)) continue;
      c.hit('closedHat', at + s, (s % 4 === 2 ? 82 : s % 2 ? 40 : 62) + 8 * c.r(`hv${pair}${s}`), 0.4);
    }
    for (const s of opens) { c.clear(['closedHat'], at + s, at + s + 1); c.hit('openHat', at + s, 76, 1); }
    if (ride) for (const s of [2, 6, 10, 14]) c.hit('ride', at + s, 66, 1);
    if (shaker) for (let s = 0; s < 16; s++) if (s % 2 === 0 || density > 0.55) c.hit('maracas', at + s, [38, 26, 56, 32][s % 4], 0.4);
    for (const s of [3, 7, 9, 11, 15]) if (c.yes(`ghost${pair}${s}`, (s === 7 || s === 9 ? 0.2 : 0) + complexity * 0.45)) c.hit('snare', at + s, 30 + 20 * c.r(`gv${pair}${s}`), 0.3);
    if (rims) for (const s of rim[pair]) c.hit('rim', at + s, 54, 0.4);
    if (turn && c.yes(`fill${bar}`, 0.2 + complexity * 0.55)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2]);
      if (kind === 0) { c.hit('snare', at + 14, 68); c.hit('snare', at + 15, 86); }
      if (kind === 1) c.clear(['kick'], at + 8, at + 16);
      if (kind === 2) for (const [i, s] of [13, 14, 15].entries()) c.hit((['highTom', 'midTom', 'lowTom'] as const)[i], at + s, 70 + i * 8, 0.8);
    }
    if (bar % 8 === 0 && c.taste.bars >= 4) c.hit('crash', at, 86, 4);
  });
}

/** Hard and exact: two-step with extra kicks that dodge the snare, clipped hats in shifting groups, tight bursts. */
function neurofunk(c: Canvas) {
  const { density, complexity } = c.taste, layer = c.yes('layer', 0.6), group = c.one('group', [3, 3, 5, 6]), metal = c.one('metal', ['rim', 'highTom', 'ride'] as const);
  const first = c.rhythm('kick0', [[0, 10], [0, 7, 10], [0, 3, 10], [0, 10, 11], [0, 6, 7, 10], [0, 3, 7, 10], [0, 2, 7, 10, 14]], 1.8 + density * 1.2 + complexity), second = c.rhythm('kick1', [[0, 10], [2, 10], [0, 3, 9], [0, 7, 11], [2, 6, 10], [0, 3, 6, 10], [0, 3, 7, 10, 15]], 1.8 + density * 1.2 + complexity * 1.2);
  c.bars(({ at, pair, turn, bar }) => {
    for (const s of pair ? second : first) c.hit('kick', at + s, s === 0 || s === 10 ? 122 : 106, 0.8);
    for (const s of [4, 12]) { c.hit('snare', at + s, 122, 0.6); if (layer) c.hit('clap', at + s, 96); }
    for (let s = 0; s < 16; s++) {
      const loud = (pair * 16 + s) % group === 0;
      if (loud || s % 4 === 2 || c.yes(`hat${pair}${s}`, density * 0.95 - 0.1)) c.hit('closedHat', at + s, loud ? 98 : s % 4 === 2 ? 84 : 54, 0.3);
    }
    if (c.yes(`open${pair}`, 0.3 + density * 0.45)) { const s = c.one(`open${pair}s`, [2, 6, 14]); c.clear(['closedHat'], at + s, at + s + 1); c.hit('openHat', at + s, 98, 0.8); }
    for (const s of [7, 9, 14, 15, 1]) if (c.yes(`ghost${pair}${s}`, complexity * 0.42)) c.hit('snare', at + s, 46 + 18 * c.r(`gv${pair}${s}`), 0.3);
    for (const s of [3, 6, 9, 11, 14]) if (c.yes(`metal${pair}${s}`, 0.04 + complexity * 0.3)) c.hit(metal, at + s, 80, 0.4);
    if (c.yes(`burst${pair}`, complexity * 0.6)) c.roll('closedHat', at + c.one(`burst${pair}s`, [7, 14, 15, 9]), 1, c.one(`burst${pair}n`, [2, 3]), 96, 66);
    if (turn && c.yes(`fill${bar}`, 0.3 + complexity * 0.6)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2]);
      if (kind === 0) c.roll('snare', at + 14, 2, c.one(`fill${bar}n`, [3, 4]), 74, 116);
      if (kind === 1) c.clear(['kick', 'closedHat', 'openHat', 'rim', 'highTom', 'ride'], at + 13, at + 16);
      if (kind === 2) { c.hit('kick', at + 13, 108); c.hit('kick', at + 14, 114); c.hit('snare', at + 15, 104); }
    }
    if (bar % 8 === 0 && c.taste.bars >= 4) c.hit('crash', at, 100, 4);
  });
}

/** A break played by hands that are too fast: every bar cuts it anew, with bursts that speed up, slow down or stop dead. */
function drillBass(c: Canvas) {
  const { density, complexity, bars } = c.taste, end = bars * 16;
  const kick = [c.rhythm('kick0', [[0, 10], [0, 2, 10], [0, 3, 10], [0, 7, 10], [0, 2, 10, 11], [0, 3, 6, 10], [0, 2, 7, 10, 14]], 1.8 + density * 2.2), c.rhythm('kick1', [[0, 10], [2, 10], [0, 3, 9], [2, 7, 10], [0, 2, 10, 11], [0, 5, 7, 10], [0, 3, 6, 9, 14]], 1.8 + density * 2.2)];
  const back = [c.one('back0', [[4, 12], [4, 12], [4, 11]] as const), c.one('back1', complexity > 0.35 ? [[4, 12], [4, 14], [6, 12], [4, 9, 14], [3, 12]] : [[4, 12], [4, 14]])];
  c.bars(({ at, pair, bar, turn }) => {
    for (const s of kick[pair]) if (!back[pair].some(b => b === s)) c.hit('kick', at + s, s === 0 ? 120 : 100 + 12 * c.r(`kv${pair}${s}`), 0.8);
    for (const s of back[pair]) c.hit('snare', at + s, 116, 0.6);
    for (let s = 0; s < 16; s++) {
      if (!c.has('snare', at + s) && c.yes(`ghost${pair}${s}`, (s % 2 ? 0.16 : 0.04) + density * 0.24)) c.hit('snare', at + s, 34 + 24 * c.r(`gv${pair}${s}`), 0.3);
      if (s % 2 === 0 || c.yes(`hat${pair}${s}`, density * 0.9 - 0.1)) c.hit('closedHat', at + s, (s % 4 === 0 ? 84 : s % 2 ? 46 : 68) + 10 * c.r(`hv${pair}${s}`), 0.4);
    }
    if (c.yes(`open${pair}`, 0.2 + density * 0.35)) { const s = c.one(`open${pair}s`, [6, 10, 14]); c.clear(['closedHat'], at + s, at + s + 1); c.hit('openHat', at + s, 88, 0.8); }
    // Bursts: placed anew in every bar, the beat below repeats.
    for (let i = 0, n = 1 + Math.floor(complexity * 3 + c.r(`many${bar}`) * 0.9); i < n; i++) {
      const key = `burst${bar}.${i}`, d = c.one(`${key}d`, ['snare', 'snare', 'snare', 'closedHat', 'kick', 'rim'] as const), length = c.one(`${key}l`, [1, 1, 2, 2, 3]), from = c.one(`${key}f`, [2, 5, 6, 7, 9, 10, 13, 14]);
      const count = Math.round(length * c.one(`${key}n`, [2, 3, 3, 4, 6])), up = c.yes(`${key}u`, 0.55), top = d === 'kick' ? 100 : 110;
      if (at + from + length <= end) c.roll(d, at + from, length, count, up ? 42 : top, up ? top : 38, c.one(`${key}c`, [1, 1, 1.7, 0.6]));
    }
    if (turn && c.yes(`stop${bar}`, 0.15 + complexity * 0.6)) {
      const from = c.one(`stop${bar}f`, [8, 10, 12]);
      if (c.yes(`stop${bar}k`, 0.5)) { c.clear([...c.lanes.keys()], at + from, at + 16); c.roll('snare', at + from, 16 - from, (16 - from) * 2, 116, 44, 0.6); }
      else { c.clear([...c.lanes.keys()], at + from + 1, at + 16); c.hit('snare', at + 15, 112); }
    }
  });
  if (bars >= 4) c.hit('crash', 0, 94, 4);
}

/** Slow and quiet with much air. A small beat, and single sounds that come round at different lengths and never quite meet. */
function ambient(c: Canvas) {
  const { density, complexity, bars } = c.taste, end = bars * 16, back = c.one('back', ['snare', 'rim', 'clap'] as const), half = c.yes('half', 0.55), hat = c.one('hat', ['closedHat', 'closedHat', 'maracas'] as const);
  const kick = [c.rhythm('kick0', [[0], [0], [0, 10], [0, 7], [0, 6], [0, 7, 10]], 1 + density * 1.5), c.rhythm('kick1', [[0], [2], [0, 11], [0, 10], [3, 10], [0, 6, 11]], 1 + density * 1.5)];
  c.bars(({ at, pair, bar, turn }) => {
    for (const s of kick[pair]) c.hit('kick', at + s, s === 0 ? 92 : 74, 1);
    for (const s of half ? [8] : [4, 12]) c.hit(back, at + s, 78 + 8 * c.r(`bv${pair}${s}`), 0.8);
    for (let s = 0; s < 16; s++) if (c.yes(`hat${pair}${s}`, s % 4 === 2 ? 0.45 + density * 0.45 : s % 2 === 0 ? 0.08 + density * 0.62 : density * 0.4 - 0.08)) c.hit(hat, at + s, (s % 4 === 2 ? 60 : 38) + 14 * c.r(`hv${pair}${s}`), 0.4);
    if (c.yes(`ghost${pair}`, complexity * 0.6)) c.hit(back, at + c.one(`ghost${pair}s`, [7, 11, 14, 15]), 34, 0.3);
    if (turn && c.yes(`rest${bar}`, 0.15 + complexity * 0.4)) c.clear(['kick', back, hat], at + 12, at + 16);
  });
  // Loops of unequal length, as from several tapes.
  const loops = (['highConga', 'claves', 'lowTom', 'openHat', 'ride'] as const).map((d, i) => ({ d, on: c.r(`loop${i}`) })).sort((a, b) => a.on - b.on).slice(0, 1 + Math.round(complexity * 1.6 + density * 0.8));
  loops.forEach(({ d }, i) => { const length = c.one(`len${i}`, complexity > 0.3 ? [7, 9, 10, 11, 13] : [8, 12, 16]); for (let s = c.one(`from${i}`, [1, 3, 5, 6]), k = 0; s < end; s += length, k++) c.hit(d, s, 46 + 26 * c.r(`lv${i}${k % 4}`), d === 'ride' || d === 'openHat' ? 2 : 0.8); });
}

/** Robots: snare on 2 and 4, a hard kick that syncopates around it, straight sixteenth hats, cowbell and clave figures. */
function electro(c: Canvas) {
  const { density, complexity } = c.taste, clap = c.yes('clap', 0.55), bell = c.yes('bell', 0.35 + complexity * 0.4), perc = c.one('perc', ['claves', 'highConga', 'rim', 'highTom'] as const);
  const first = c.rhythm('kick0', [[0, 6], [0, 10], [0, 6, 10], [0, 3, 6], [0, 7, 10], [0, 6, 9, 14], [0, 3, 6, 10], [0, 2, 6, 10, 11]], 1.8 + density * 2), second = c.rhythm('kick1', [[0, 6], [2, 6], [0, 6, 10], [0, 7, 10], [2, 6, 10], [0, 6, 10, 14], [0, 3, 6, 9], [2, 3, 6, 10, 14]], 1.8 + density * 2.2);
  const bells = c.one('bells', [[0, 2, 5, 7, 10, 12, 14], [2, 3, 6, 10, 11, 14], [0, 3, 6, 8, 11, 14], [4, 6, 7, 10]] as const), figure = c.rhythm('figure', [[3, 7], [2, 5, 11], [3, 9, 14], [1, 3, 7, 11], [2, 5, 7, 13, 15]], 1.6 + complexity * 3);
  c.bars(({ at, pair, bar, turn }) => {
    for (const s of pair ? second : first) c.hit('kick', at + s, s === 0 ? 122 : 110, 1.2);
    for (const s of [4, 12]) { c.hit('snare', at + s, 116, 0.6); if (clap) c.hit('clap', at + s, 98); }
    for (let s = 0; s < 16; s++) if (c.yes(`hat${pair}${s}`, (s % 2 ? 0.12 : 0.55) + density * 0.75)) c.hit('closedHat', at + s, s % 4 === 0 ? 88 : s % 2 ? 54 : 76, 0.3);
    if (c.yes(`open${pair}`, 0.25 + density * 0.4)) { const s = c.one(`open${pair}s`, [14, 6, 10]); c.clear(['closedHat'], at + s, at + s + 1); c.hit('openHat', at + s, 90, 1); }
    if (bell) for (const s of bells) if (c.yes(`bell${pair}${s}`, 0.5 + density * 0.45)) c.hit('cowbell', at + s, s % 4 ? 68 : 80, 0.5);
    if (complexity > 0.15) for (const s of figure) if (c.yes(`figure${pair}${s}`, 0.35 + complexity * 0.5)) c.hit(perc, at + s, 74, 0.4);
    for (const s of [7, 10, 15]) if (c.yes(`echo${pair}${s}`, complexity * 0.32)) c.hit('snare', at + s, 62, 0.4);
    if (c.yes(`fast${pair}`, complexity * 0.5)) c.roll('closedHat', at + c.one(`fast${pair}s`, [3, 7, 11, 15]), 1, 2, 84, 62);
    if (turn && c.yes(`fill${bar}`, 0.3 + complexity * 0.6)) {
      const kind = c.one(`fill${bar}k`, [0, 1, 2]);
      if (kind === 0) for (const [i, s] of [10, 12, 13, 14, 15].entries()) c.hit((['highTom', 'highTom', 'midTom', 'midTom', 'lowTom'] as const)[i], at + s, 88 + i * 5, 0.8);
      if (kind === 1) c.roll('snare', at + 14, 2, c.one(`fill${bar}n`, [4, 6]), 66, 114);
      if (kind === 2) { c.clear(['kick', 'closedHat', 'openHat', 'cowbell'], at + 13, at + 16); c.hit('clap', at + 14, 100); }
    }
  });
}

export const STYLES: Record<StyleId, Style> = {
  trap: { name: 'Trap', bpm: 140, swing: 50, human: 0.15, lean: { snare: 0.2, clap: 0.3 }, kit: '808', draw: trap, about: 'Half time with the snare on beat 3, eighth hats with rolls and triplets.' },
  boomBap: { name: 'Boom Bap', bpm: 92, swing: 58, human: 0.4, lean: { snare: 0.25, clap: 0.35, closedHat: -0.1 }, kit: '707', draw: boomBap, about: 'Snare on 2 and 4, swung kicks around it, plain hats, soft ghost notes.' },
  drill: { name: 'Drill', bpm: 142, swing: 50, human: 0.15, lean: { snare: 0.2, clap: 0.3 }, kit: '808', draw: drill, about: 'Hats in threes, a snare that comes on beat 3, then late on beat 4.' },
  lofi: { name: 'Lo-fi', bpm: 80, swing: 60, human: 0.6, lean: { snare: 0.7, rim: 0.7, closedHat: -0.1, maracas: 0.4 }, kit: '707', draw: lofi, about: 'Slow, soft and lazy. Few kicks, late snare, uneven hats.' },
  deepHouse: { name: 'Deep House', bpm: 122, swing: 57, human: 0.35, lean: { clap: 0.6, closedHat: -0.2, highConga: 0.4, lowConga: 0.4, maracas: 0.3 }, kit: '909', draw: deepHouse, about: 'Kick on every beat, open hats between, soft swung percussion.' },
  techHouse: { name: 'Tech House', bpm: 126, swing: 56, human: 0.2, lean: { clap: 0.2, closedHat: -0.1 }, kit: '909', draw: techHouse, about: 'Tight and rolling. Skipping hats, dry rims and toms that answer each other.' },
  chicago: { name: 'Chicago', bpm: 122, swing: 54, human: 0.2, lean: { rim: 0.1 }, kit: '707', draw: chicago, about: 'An old drum box. Rim in the gaps, talking toms, snares that tumble.' },
  afroHouse: { name: 'Afro House', bpm: 120, swing: 53, human: 0.4, lean: { highConga: 0.3, lowConga: 0.3, maracas: -0.1, clap: 0.3 }, kit: '808', draw: afroHouse, about: 'Congas and toms in threes against the kick, endless shaker, a clave on top.' },
  ukGarage: { name: 'UK Garage', bpm: 132, swing: 62, human: 0.2, lean: { snare: 0.1, clap: 0.2 }, kit: '909', draw: ukGarage, about: 'Two-step. The kick skips beat 3 and comes late, everything else shuffles.' },
  peakTime: { name: 'Peak Time', bpm: 132, swing: 50, human: 0.1, lean: {}, kit: '909', draw: peakTime, about: 'Big and straight. Open hat on every offbeat, driving sixteenths, a ride on top.' },
  minimal: { name: 'Minimal', bpm: 126, swing: 54, human: 0.2, lean: { closedHat: -0.1 }, kit: '808', draw: minimal, about: 'Few dry sounds. One small figure runs in its own count against the kick.' },
  dubTechno: { name: 'Dub Techno', bpm: 122, swing: 52, human: 0.25, lean: { clap: 0.3, snare: 0.3, maracas: 0.2 }, kit: '808', draw: dubTechno, about: 'Soft and deep. Few hits that fade out like echoes.' },
  acid: { name: 'Acid', bpm: 135, swing: 52, human: 0.1, lean: {}, kit: '909', draw: acid, about: 'A busy 909. Wandering hat accents, snares that answer the clap, rolls.' },
  industrial: { name: 'Industrial', bpm: 145, swing: 50, human: 0.05, lean: {}, kit: '909', draw: industrial, about: 'Fast and hard. Extra kicks, toms in odd groups, claps off the beat.' },
  jungle: { name: 'Jungle', bpm: 165, swing: 54, human: 0.35, lean: { snare: 0.1, ride: -0.1 }, kit: '707', draw: jungle, about: 'A funk break cut up and put together again. Late snares, ghosts, stutters.' },
  liquid: { name: 'Liquid', bpm: 174, swing: 53, human: 0.3, lean: { snare: 0.1, maracas: 0.2 }, kit: '909', draw: liquid, about: 'Two-step that flows. Soft hats and ride, ghosts that lead into the snare.' },
  neurofunk: { name: 'Neurofunk', bpm: 174, swing: 50, human: 0.05, lean: {}, kit: '909', draw: neurofunk, about: 'Hard and exact. Kicks that dodge the snare, shifting hats, tight bursts.' },
  drillBass: { name: "Drill'n'Bass", bpm: 170, swing: 50, human: 0.2, lean: {}, kit: '707', draw: drillBass, about: 'A break that is too fast for hands. New bursts in every bar, sudden stops.' },
  ambient: { name: 'Ambient', bpm: 84, swing: 57, human: 0.5, lean: { snare: 0.5, rim: 0.5, clap: 0.5, maracas: 0.2 }, kit: '808', draw: ambient, about: 'Slow and quiet with much air. Single sounds come round at unequal lengths.' },
  electro: { name: 'Electro', bpm: 128, swing: 50, human: 0.05, lean: {}, kit: '808', draw: electro, about: 'Robots. Snare on 2 and 4, a kick that dances around it, cowbell figures.' },
  glitch: { name: 'Glitch', bpm: 136, swing: 50, human: 0.2, lean: {}, kit: '707', draw: glitch, about: 'A broken beat, hats in odd lengths, bursts of repeats and sudden holes.' },
  deep140: { name: 'Deep 140', bpm: 140, swing: 54, human: 0.3, lean: { snare: 0.25, rim: 0.3, maracas: 0.3 }, kit: '808', draw: deep140, about: 'Half time with much air. Few kicks, soft percussion, a lurching triplet.' },
  brostep: { name: 'Brostep', bpm: 145, swing: 50, human: 0.1, lean: {}, kit: '909', draw: brostep, about: 'Half time at full force. Layered snare, busy hats, big fills.' },
  riddim: { name: 'Riddim', bpm: 145, swing: 50, human: 0.05, lean: {}, kit: '707', draw: riddim, about: 'Bare and repeating. Triplet kicks, clap on beat 3, open hats between.' },
};
export const GENRES: { name: string; styles: StyleId[] }[] = [
  { name: 'Hip-Hop', styles: ['trap', 'boomBap', 'drill', 'lofi'] },
  { name: 'House', styles: ['deepHouse', 'techHouse', 'chicago', 'afroHouse', 'ukGarage'] },
  { name: 'Techno', styles: ['peakTime', 'minimal', 'dubTechno', 'acid', 'industrial'] },
  { name: 'Dubstep', styles: ['deep140', 'brostep', 'riddim'] },
  { name: 'Drum & Bass', styles: ['jungle', 'liquid', 'neurofunk'] },
  { name: 'IDM', styles: ['glitch', 'drillBass', 'ambient', 'electro'] },
];
