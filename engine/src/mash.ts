import { DRUMS, type Drum } from './drums.ts';
import { chance } from './generate/canvas.ts';
import { MAX_BARS, PPQ, TICKS_PER_BAR, type Lane, type Note, type Pattern } from './pattern.ts';

/** What the fader hands over as one piece, in the order it is shown. */
export const PARTS = {
  kick: { name: 'Kick', drums: ['kick'], weight: 4 },
  snare: { name: 'Snare', drums: ['snare', 'clap'], weight: 5 },
  hat: { name: 'Hats', drums: ['closedHat', 'pedalHat'], weight: 3 },
  openHat: { name: 'Open hat', drums: ['openHat'], weight: 2 },
  toms: { name: 'Toms', drums: ['lowTom', 'midTom', 'highTom'], weight: 1 },
  short: { name: 'Short', drums: ['rim', 'cowbell', 'claves', 'tambourine', 'maracas', 'highConga', 'lowConga'], weight: 0 },
  cymbals: { name: 'Cymbals', drums: ['crash', 'ride'], weight: 0.5 },
} as const satisfies Record<string, { name: string; drums: readonly Drum[]; /** Heavy parts carry the groove and change hands near the middle. */ weight: number }>;
export type PartId = keyof typeof PARTS;
export type Side = 'a' | 'b';
const ALL = Object.keys(PARTS) as PartId[];
/** A drum that is not known counts as a short sound. */
export const partOf = (l: Pick<Lane, 'drum'>): PartId => ALL.find(p => (PARTS[p].drums as readonly (Drum | null)[]).includes(l.drum)) ?? 'short';

export interface MashSettings {
  /** 0 is all of the first pattern, 1 all of the second. */
  x: number;
  /** Parts that stay on one side wherever the fader is. */
  pins: Partial<Record<PartId, Side>>;
  /** Another number is another order of handing over. 0 starts with the small sounds. */
  seed: number;
}
export interface Mashed {
  pattern: Pattern;
  /** Where each part comes from. Only parts that at least one pattern has. */
  sides: Partial<Record<PartId, Side | 'both'>>;
  /** Hits left out because one from the other pattern sounds at the same moment. */
  dropped: number;
}

/** This close to the middle counts as the middle. */
const MIDDLE = 0.015;
const partsOf = (p: Pattern) => new Set(p.lanes.filter(l => l.notes.length).map(partOf));

/**
 * The fader position at which each part goes from the first to the second pattern.
 * In the middle both patterns have the same number of parts that sound. If that number is odd, one part is `shared`: they take turns.
 */
export function handover(a: Pattern, b: Pattern, { pins, seed }: Pick<MashSettings, 'pins' | 'seed'>) {
  const inA = partsOf(a), inB = partsOf(b), weight = (p: PartId) => PARTS[p].weight + (seed ? chance(seed, `w${p}`) * 3 : 0);
  const light = (x: PartId, y: PartId) => weight(x) - weight(y), pick = (x: PartId, y: PartId) => (seed ? chance(seed, x) - chance(seed, y) : light(x, y));
  const free = ALL.filter(p => !pins[p]), onlyA = free.filter(p => inA.has(p) && !inB.has(p)), onlyB = free.filter(p => inB.has(p) && !inA.has(p)), both = free.filter(p => inA.has(p) && inB.has(p)).sort(pick);
  const pinned = (s: Side, has: Set<PartId>) => ALL.filter(p => pins[p] === s && has.has(p)).length;
  // How many of the parts that both have must stay with the first pattern in the middle.
  const lead = pinned('b', inB) + onlyB.length - pinned('a', inA) - onlyA.length, want = (lead + both.length) / 2, stay = Math.min(both.length, Math.max(0, Math.floor(want)));
  const shared = want > 0 && want < both.length && want % 1 ? both.filter(p => p !== 'snare' || both.length === 1)[Math.min(both.length - stay - 1, both.filter(p => p !== 'snare').length - 1)] ?? both[0] : null;
  const rest = both.filter(p => p !== shared), toB = rest.slice(0, rest.length - stay), staying = rest.slice(rest.length - stay);
  // One pattern alone has too many parts: some of them leave earlier, or arrive later.
  const surplusA = Math.min(onlyA.length, Math.max(0, -2 * want)), surplusB = Math.min(onlyB.length, Math.max(0, 2 * (want - both.length)));
  onlyA.sort(pick); onlyB.sort(pick);
  const before = [...toB, ...onlyB.slice(surplusB), ...onlyA.slice(0, surplusA)].sort(light), after = [...staying, ...onlyA.slice(surplusA), ...onlyB.slice(0, surplusB)].sort((x, y) => light(y, x));
  const at: Partial<Record<PartId, number>> = {};
  before.forEach((p, i) => { at[p] = 0.5 * (i + 1) / (before.length + 1); });
  after.forEach((p, i) => { at[p] = 0.5 + 0.5 * (i + 1) / (after.length + 1); });
  if (shared) at[shared] = 0.5;
  return { at, shared, parts: ALL.filter(p => inA.has(p) || inB.has(p)) };
}

const EIGHTH = PPQ / 2;
/** Where the second sixteenth of an eighth usually lies, in percent. Fast rolls do not count. Null when there is too little to measure. */
export function swingOf(p: Pattern): number | null {
  const at: number[] = [], places = new Set<number>();
  for (const l of p.lanes) {
    const s = l.notes.map(n => n.start).sort((x, y) => x - y);
    s.forEach((t, i) => {
      const in8 = t % EIGHTH, place = Math.floor((t % TICKS_PER_BAR) / EIGHTH), before = t - (s[i - 1] ?? -1e6);
      // Only the second half of a beat: in the first half a triplet lies where heavy swing does.
      if (place % 2 === 0 || in8 < 216 || in8 > 354) return;
      // A swung sixteenth comes late. Something just before it means a roll.
      if (before < 200) return;
      at.push(in8); places.add(place);
    });
  }
  // A single place in the bar can be a figure of its own. Swing is everywhere.
  if (places.size < 2 || at.length < 3) return null;
  at.sort((x, y) => x - y);
  return at[at.length >> 1] / EIGHTH * 100;
}
/** Gives a note the swing of the mix. Straight eighths do not move. */
function reswing(start: number, from: number, to: number): number {
  if (Math.abs(from - to) < 0.01) return start;
  const base = Math.floor(start / EIGHTH) * EIGHTH, at = start - base, m = from / 100 * EIGHTH, n = to / 100 * EIGHTH;
  return Math.round(base + (at < m ? at * n / m : n + (at - m) * (EIGHTH - n) / (EIGHTH - m)));
}

/** How many bars both patterns need until they start together again. When that is long, the longer one decides. */
export function mashBars(a: number, b: number): number {
  let n = Math.max(a, b);
  while (n % a || n % b) n += Math.max(a, b);
  return n <= 16 ? n : Math.min(MAX_BARS, Math.max(a, b));
}

/** The number of a mix belongs to that mix, not to what is made from it. */
const plain = (name: string) => (/ x | Mash /.test(name) ? name.replace(/ \d\d$/, '') : name);
/** The first free number of a mix, as " 01". `used` are the names that exist, `last` is the highest number given so far. */
export function mixNumber(name: string, used: string[], last = 0): number {
  return 1 + Math.max(last, ...used.filter(u => u.startsWith(`${name} `) && /^\d\d+$/.test(u.slice(name.length + 1))).map(u => Number(u.slice(name.length + 1))));
}

/** The first drum gives way when the other pattern plays the second one at the same moment. */
const YIELD: Partial<Record<PartId, PartId>> = { hat: 'openHat', short: 'snare', toms: 'kick' };
const SAME = 30;

/** One pattern out of two. At either end, without pins, it is exactly that pattern. */
export function mash(a: Pattern, b: Pattern, s: MashSettings): Mashed {
  const { at, shared, parts } = handover(a, b, s), bars = mashBars(a.bars, b.bars), end = bars * TICKS_PER_BAR, x = Math.min(1, Math.max(0, s.x));
  const sides: Mashed['sides'] = {};
  for (const p of parts) sides[p] = s.pins[p] ?? (p === shared && Math.abs(x - 0.5) < MIDDLE ? 'both' : x < at[p]! ? 'a' : 'b');
  const own = { a: swingOf(a), b: swingOf(b) }, swing = own.a === null || own.b === null ? null : own.a + (own.b - own.a) * x;
  // Taking turns: bar by bar, or half a bar each when there is only one.
  const turn = bars > 1 ? TICKS_PER_BAR : TICKS_PER_BAR / 2;
  const lanes: { lane: Lane; part: PartId; side: Side }[] = [];
  for (const [side, p] of [['a', a], ['b', b]] as const) for (const l of p.lanes) {
    const part = partOf(l), from = sides[part];
    if (!l.notes.length || (from !== side && from !== 'both')) continue;
    const notes: Note[] = [];
    for (let loop = 0; loop < end; loop += p.bars * TICKS_PER_BAR) for (const n of l.notes) {
      const old = loop + n.start;
      // A few ticks early still belongs to the turn that follows.
      if (old >= end || (from === 'both' && Math.floor((old + 24) / turn) % 2 !== (side === 'a' ? 0 : 1))) continue;
      notes.push({ ...n, start: Math.min(end - 1, swing === null ? old : reswing(old, own[side]!, swing)) });
    }
    if (!notes.length) continue;
    // Taking turns on the same drum of the same machine is one lane.
    const twin = from === 'both' && l.drum && lanes.find(o => o.side !== side && o.lane.drum === l.drum && o.lane.kit === l.kit);
    if (twin) twin.lane.notes = [...twin.lane.notes, ...notes].sort((m, n) => m.start - n.start);
    else lanes.push({ lane: { ...l, notes }, part, side });
  }
  let dropped = 0;
  for (const l of lanes) {
    const strong = lanes.filter(o => o.side !== l.side && o.part === YIELD[l.part]).flatMap(o => o.lane.notes);
    const left = l.lane.notes.filter(n => !strong.some(m => Math.abs(m.start - n.start) < SAME));
    dropped += l.lane.notes.length - left.length;
    l.lane.notes = left;
  }
  const order = Object.keys(DRUMS), place = (l: Lane) => (l.drum ? order.indexOf(l.drum) : 99), used = new Set(Object.values(sides)), one = used.size === 1 ? [...used][0] : null;
  if (new Set(lanes.map(l => l.side)).size > 1) lanes.sort((p, q) => place(p.lane) - place(q.lane));
  const pure = one === 'a' ? a.name : one === 'b' ? b.name : plain(a.name) === plain(b.name) ? `${plain(a.name)} Mash` : `${plain(a.name)} x ${plain(b.name)}`;
  return { pattern: { name: pure.slice(0, 56).trim(), bpm: x === 0 ? a.bpm : x === 1 ? b.bpm : Math.round(a.bpm + (b.bpm - a.bpm) * x), bars, lanes: lanes.map(l => l.lane).filter(l => l.notes.length) }, sides, dropped };
}
