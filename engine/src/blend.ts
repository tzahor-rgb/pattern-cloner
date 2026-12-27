import { DRUMS } from './drums.ts';
import { setBars } from './edit.ts';
import { chance } from './generate/canvas.ts';
import { generate, keyOf, variation, type Recipe } from './generate/generate.ts';
import { STYLES } from './generate/styles.ts';
import { mash, type Mashed, type MashSettings, type PartId, type Side } from './mash.ts';
import type { Lane, Pattern } from './pattern.ts';

/** A pattern that may know how it was made: from one recipe, or from two patterns. */
export interface Made extends Pattern { made?: Recipe; blend?: Blend; /** Drums that stay as they are. */ locked?: string[] }
/** Both sides of a mix and how they were mixed, so that the mix can be made anew. */
export interface Blend extends MashSettings {
  a: Made;
  b: Made;
  /** One number for every variation made after the mix. */
  variations: number[];
  /** Set when one machine was chosen for the whole mix. */
  kit?: Lane['kit'];
}

/** Without the notes that are made anew anyway. The lanes stay, because they know their machines. */
function slim({ name, bpm, bars, lanes, made, blend, locked }: Made): Made {
  const again = made || blend, copy = lanes.map(l => ({ ...l, notes: again && !locked?.includes(keyOf(l)) ? [] : l.notes }));
  return structuredClone({ name, bpm, bars, lanes: copy, ...(blend ? { blend } : made && { made }), ...(locked?.length && { locked }) });
}
/** What a mix has to remember. Null when neither side can be made anew. */
export function blendOf(a: Made, b: Made, s: MashSettings, sides: Mashed['sides']): Blend | null {
  if (!a.made && !a.blend && !b.made && !b.blend) return null;
  // Who plays what was chosen with the fader, so it stays.
  const pins: Partial<Record<PartId, Side>> = {};
  for (const [p, side] of Object.entries(sides)) if (side !== 'both') pins[p as PartId] = side;
  return { a: slim(a), b: slim(b), x: s.x, seed: s.seed, pins, variations: [] };
}

/** The recipes in a mix, also those of a mix inside it. */
export const recipesOf = (m: Made): Recipe[] => (m.blend ? [...recipesOf(m.blend.a), ...recipesOf(m.blend.b)] : m.made ? [m.made] : []);
/** The names of what was mixed, from left to right. */
export const namesOf = (m: Made): string[] => (m.blend ? [...namesOf(m.blend.a), ...namesOf(m.blend.b)] : [m.made ? STYLES[m.made.style].name : m.name]);
/** The same mix with other recipes. `path` tells them apart. */
export function withRecipes(b: Blend, f: (r: Recipe, path: string) => Recipe, path = ''): Blend {
  const side = (m: Made, p: string): Made => (m.blend ? { ...m, blend: withRecipes(m.blend, f, p) } : m.made ? { ...m, made: f(m.made, p) } : m);
  return { ...b, a: side(b.a, `${path}a`), b: side(b.b, `${path}b`) };
}
const reseeded = (b: Blend, seed: number): Blend => {
  const next = withRecipes(b, (r, path) => ({ ...r, seed: Math.floor(chance(seed, path) * 2 ** 31), variations: [] })), clear = (x: Blend): Blend => ({ ...x, variations: [], a: x.a.blend ? { ...x.a, blend: clear(x.a.blend) } : x.a, b: x.b.blend ? { ...x.b, blend: clear(x.b.blend) } : x.b });
  return clear(next);
};

function side(m: Made, bars: number): Pattern {
  if (!m.made && !m.blend) return m;
  const kept: Pattern = structuredClone({ name: m.name, bpm: m.bpm, bars: m.bars, lanes: m.lanes.filter(l => m.locked?.includes(keyOf(l))) });
  setBars(kept, bars);
  const p = m.blend ? { ...m, bars, lanes: draft(m.blend, bars, kept.lanes).lanes } : generate({ ...m.made!, bars }, m.bpm, kept.lanes);
  return { name: m.name, bpm: m.bpm, bars, lanes: p.lanes.map(l => ({ ...l, kit: l.kit ?? m.lanes.find(o => keyOf(o) === keyOf(l))?.kit ?? m.lanes[0]?.kit ?? (m.made && STYLES[m.made.style].kit) })) };
}
const order = Object.keys(DRUMS), place = (l: Lane) => (l.drum ? order.indexOf(l.drum) : 99);
/** Makes both sides and mixes them. Lanes in `keep` stay, and nothing else is made for their drums. */
function draft(b: Blend, bars: number, keep: Lane[] = []): { lanes: Lane[]; both: boolean } {
  const a = side(b.a, bars), c = side(b.b, bars), has = (p: Pattern, part: PartId) => mash(p, p, { x: 0, pins: {}, seed: 0 }).sides[part] !== undefined;
  // A part goes to the other side when its own side does not play it this time.
  const pins = Object.fromEntries(Object.entries(b.pins).filter(([part, s]) => has(s === 'a' ? a : c, part as PartId)));
  const m = mash(a, c, { x: b.x, pins, seed: b.seed }), sides = Object.values(m.sides);
  setBars(m.pattern, bars);
  const held = new Set(keep.map(keyOf)), free = (l: Lane[]) => l.filter(x => !held.has(keyOf(x)));
  let lanes = free(m.pattern.lanes);
  for (const v of b.variations) lanes = variation(lanes, seed => draft(reseeded(b, seed), bars).lanes, v, keep, bars);
  if (b.kit) lanes = lanes.map(l => ({ ...l, kit: b.kit }));
  return { lanes: [...lanes, ...keep].sort((p, q) => place(p) - place(q)), both: sides.includes('both') || (sides.includes('a') && sides.includes('b')) };
}

/** The mix as it was remembered. The same blend always gives the same lanes. */
export const blended = (b: Blend, bars: number, keep: Lane[] = []): Lane[] => draft(b, bars, keep).lanes;
/** A new pattern on both sides, mixed in the same way. */
export function reblend(b: Blend, bars: number, seed: number, keep: Lane[] = []): { blend: Blend; lanes: Lane[] } {
  for (let i = 0; ; i++) {
    const blend = reseeded(b, seed + i * 7919), d = draft(blend, bars, keep);
    if (d.both || i === 11) return { blend, lanes: d.lanes };
  }
}
/** Changes about a quarter of the mix, with material from both sides. */
export const varyBlend = (lanes: Lane[], b: Blend, bars: number, seed: number, held: Lane[] = []): Lane[] => variation(lanes, s => draft(reseeded(b, s), bars).lanes.map(l => (b.kit ? { ...l, kit: b.kit } : l)), seed, held, bars);
