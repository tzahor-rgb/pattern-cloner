import { DRUMS } from '../drums.ts';
import { lane, PPQ, TICKS_PER_BAR, type Lane, type Note, type Pattern } from '../pattern.ts';
import { Canvas, chance, type Taste } from './canvas.ts';
import { STYLES, type StyleId } from './styles.ts';

export interface Recipe extends Taste {
  style: StyleId;
  /** 50 (straight) to 75. */
  swing: number;
  /** 0 is a machine, 1 is a loose player. */
  human: number;
  seed: number;
  /** One number for every variation made after the first pattern. */
  variations: number[];
}

const S = PPQ / 4;
/** Swing moves the middle of every eighth and stretches what lies around it, so rolls stay even. */
const swung = (step: number, swing: number) => {
  const pair = Math.floor(step / 2) * 2, at = step - pair, middle = (swing / 100) * 2;
  return pair + (at < 1 ? at * middle : middle + (at - 1) * (2 - middle));
};

function draw(r: Recipe, seed: number): Lane[] {
  const style = STYLES[r.style], c = new Canvas(r, seed), end = r.bars * TICKS_PER_BAR;
  style.draw(c);
  return [...c.lanes].map(([drum, hits]) => {
    const notes: Note[] = [];
    for (const h of hits.sort((a, b) => a.step - b.step)) {
      const key = `${drum}${h.step.toFixed(2)}`, wide = (k: string) => chance(seed, key + k) + chance(seed, `${key}${k}2`) - 1;
      // About 8 ms at most. The kick holds the time.
      const drift = r.human * ((style.lean[drum] ?? 0) * 16 + wide('t') * (drum === 'kick' ? 5 : 16));
      const start = Math.min(end - 1, Math.max(0, Math.round(swung(h.step, r.swing) * S + drift))), last = notes[notes.length - 1];
      const velocity = Math.min(127, Math.max(1, Math.round(h.velocity + wide('v') * r.human * 26)));
      if (last && start - last.start < 12) { last.velocity = Math.max(last.velocity, velocity); continue; }
      if (last) last.length = Math.min(last.length, start - last.start);
      notes.push({ start, length: Math.max(10, Math.min(end - start, Math.round(h.length * S))), velocity });
    }
    return lane(drum, notes);
  }).filter(l => l.notes.length);
}

/** Takes single half bars of some drums from another pattern in the same style. */
function vary(lanes: Lane[], other: Lane[], bars: number, seed: number): Lane[] {
  // A mix may have the same drum twice, from two machines. The second one is a kind of its own.
  const named = (list: Lane[]) => new Map(list.map((l, i) => [`${keyOf(l)}${'+'.repeat(list.slice(0, i).filter(o => keyOf(o) === keyOf(l)).length)}`, l]));
  const all = named(lanes), others = named(other), kinds = [...new Set([...all.keys(), ...others.keys()])], half = TICKS_PER_BAR / 2;
  // A few ticks early still belongs to the half that follows.
  const part = (n: Note) => Math.min(bars * 2 - 1, Math.floor((n.start + 24) / half));
  return kinds.map(d => {
    const take = (n: Note) => chance(seed, `${d}${part(n)}`) < 0.28, now = all.get(d), next = others.get(d);
    if (d.endsWith('+') && !next) return now!;
    const notes = [...(now?.notes ?? []).filter(n => !take(n)), ...(next?.notes ?? []).filter(take)].sort((a, b) => a.start - b.start);
    return { ...(now ?? next)!, notes: notes.filter((n, i) => !i || n.start - notes[i - 1].start >= 12).map(n => ({ ...n })) };
  }).filter(l => l.notes.length);
}

export const keyOf = (l: Lane) => l.drum ?? l.name;
const text = (l: Lane[]) => JSON.stringify(l.map(x => [x.drum, x.notes.map(n => n.start)]));

/** Changes about a quarter of a pattern and stays in its style. Always changes something, unless there is no lane. */
export function variation(lanes: Lane[], r: Recipe | ((seed: number) => Lane[]), seed: number, /** Drums that are locked: nothing is made for them, so that the change lands on another. */ held: Lane[] = [], bars = typeof r === 'function' ? 1 : r.bars): Lane[] {
  const skip = new Set(held.map(keyOf)), before = text(lanes), other = typeof r === 'function' ? r : (s: number) => draw(r, s);
  let out = lanes;
  for (let i = 0; i < 20 && text(out) === before; i++) out = vary(lanes, other(seed + i * 7919).filter(l => !skip.has(keyOf(l))), bars, seed + i);
  return out;
}

/**
 * Makes a pattern. The same recipe always gives the same pattern.
 * Lanes in `keep` stay exactly as they are, and nothing else is made for their drums.
 */
export function generate(r: Recipe, bpm: number, keep: Lane[] = []): Pattern {
  let lanes = draw(r, r.seed);
  for (const v of r.variations) lanes = variation(lanes, r, v);
  const held = new Set(keep.map(keyOf)), order = Object.keys(DRUMS), end = r.bars * TICKS_PER_BAR;
  const all = [...lanes.filter(l => !held.has(l.drum!)), ...keep.map(l => ({ ...l, notes: l.notes.filter(n => n.start < end) }))];
  all.sort((a, b) => (a.drum ? order.indexOf(a.drum) : 99) - (b.drum ? order.indexOf(b.drum) : 99));
  return { name: STYLES[r.style].name, bpm, bars: r.bars, lanes: all };
}

export const newSeed = () => Math.floor(Math.random() * 2 ** 31);
/** The usual settings of a style. */
export const recipe = (style: StyleId, bars = 2, seed = newSeed()): Recipe => ({ style, bars, density: 0.5, complexity: 0.5, swing: STYLES[style].swing, human: STYLES[style].human, seed, variations: [] });
