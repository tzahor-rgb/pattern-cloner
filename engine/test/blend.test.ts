import { expect, test } from 'vitest';
import { blended, blendOf, generate, mash, namesOf, problems, reblend, recipe, recipesOf, STYLES, varyBlend, withRecipes, type Made, type StyleId } from '../src/index.ts';

const make = (id: StyleId, seed: number, bars = 2): Made => { const r = recipe(id, bars, seed), p = generate(r, STYLES[id].bpm); return { ...p, made: r, lanes: p.lanes.map(l => ({ ...l, kit: STYLES[id].kit })) }; };
const mix = (a: Made, b: Made, x = 0.5): Made => { const s = { x, pins: {}, seed: 0 }, m = mash(a, b, s); return { ...m.pattern, blend: blendOf(a, b, s, m.sides)! }; };
const text = (l: Made['lanes']) => JSON.stringify(l.map(x => [x.drum, x.kit, x.notes]));
const ids = Object.keys(STYLES) as StyleId[];

test('a remembered mix gives the very same notes', () => {
  for (let i = 0; i < 60; i++) { const m = mix(make(ids[i % 24], i), make(ids[(i * 5 + 1) % 24], i + 90), [0.2, 0.5, 0.8][i % 3]); expect(text(blended(m.blend!, m.bars))).toBe(text(m.lanes)); }
});
test('Generate after a mash uses both sides every time, and is new every time', () => {
  // The 707 only comes from the first pattern, the 808 only from the second.
  const m = mix(make('drillBass', 3), make('ambient', 4)), seen = new Set<string>();
  let { blend } = m;
  for (let i = 0; i < 60; i++) {
    const n = reblend(blend!, m.bars, i * 131 + 7), p = { ...m, lanes: n.lanes }; blend = n.blend;
    expect(new Set(n.lanes.map(l => l.kit))).toEqual(new Set(['707', '808']));
    expect(problems(p)).toEqual([]); seen.add(text(n.lanes));
    expect(text(blended(n.blend, m.bars))).toBe(text(n.lanes));
    // Who plays the kick was chosen with the fader.
    expect(n.lanes.find(l => l.drum === 'kick')?.kit).toBe(m.lanes.find(l => l.drum === 'kick')?.kit);
  }
  expect(seen.size).toBe(60);
});
test('every pair of styles, any length, and locked drums', () => {
  for (let i = 0; i < 72; i++) {
    const m = mix(make(ids[i % 24], i, [1, 2, 4][i % 3]), make(ids[(i * 7 + 5) % 24], i + 9), [0.3, 0.5, 0.7][i % 3]), bars = [1, 3, 5, 8][i % 4], kick = m.lanes.filter(l => l.drum === 'kick').map(l => ({ ...l, notes: l.notes.filter(n => n.start < bars * 3840) }));
    const n = reblend(m.blend!, bars, i, kick);
    expect(problems({ ...m, bars, lanes: n.lanes })).toEqual([]);
    expect(n.lanes.filter(l => l.drum === 'kick')).toEqual(kick);
    expect(Math.max(...n.lanes.flatMap(l => l.notes.map(x => x.start)))).toBeGreaterThan((bars - 1) * 3840);
  }
});
test('Variation changes a part of the mix and keeps most of it', () => {
  let same = 0, all = 0;
  for (let i = 0; i < 40; i++) {
    const m = mix(make(ids[i % 24], i), make(ids[(i * 11 + 3) % 24], i + 50)), v = varyBlend(m.lanes, m.blend!, m.bars, i + 5), key = (l: Made['lanes']) => l.flatMap(x => x.notes.map(n => `${x.drum}${Math.round(n.start / 60)}`)), has = new Set(key(v));
    expect(text(v)).not.toBe(text(m.lanes)); expect(problems({ ...m, lanes: v })).toEqual([]);
    for (const k of key(m.lanes)) { all++; if (has.has(k)) same++; }
    const byDrum = (l: Made['lanes']) => text([...l].sort((p, q) => `${p.drum}${p.kit}`.localeCompare(`${q.drum}${q.kit}`)));
    expect(byDrum(blended({ ...m.blend!, variations: [i + 5] }, m.bars))).toBe(byDrum(v));
  }
  expect(same / all).toBeGreaterThan(0.6); expect(same / all).toBeLessThan(0.97);
});
test('a mix inside a mix, sliders for all, and a side without a recipe', () => {
  const inner = mix(make('trap', 1), make('lofi', 2)), m = mix(inner, make('acid', 3));
  expect(namesOf(m)).toEqual(['Trap', 'Lo-fi', 'Acid']); expect(recipesOf(m).length).toBe(3);
  const n = reblend(m.blend!, 2, 5); expect(new Set(recipesOf({ ...m, blend: n.blend }).map(r => r.seed)).size).toBe(3); expect(problems({ ...m, lanes: n.lanes })).toEqual([]);
  const sum = (density: number) => blended(withRecipes(m.blend!, r => ({ ...r, density })), 2).reduce((k, l) => k + l.notes.length, 0);
  expect(sum(1)).toBeGreaterThan(sum(0));
  const { made: _, ...bare } = make('riddim', 4), h = mix(bare, make('trap', 5)), g = reblend(h.blend!, 2, 8);
  expect(problems({ ...h, lanes: g.lanes })).toEqual([]);
  expect(blendOf(bare, bare, { x: 0.5, pins: {}, seed: 0 }, {})).toBe(null);
});
