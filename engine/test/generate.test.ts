import { describe, expect, it, test } from 'vitest';
import { generate, GENRES, problems, recipe, STYLES, TICKS_PER_BAR, type Pattern, type StyleId, variation } from '../src/index.ts';

const ids = Object.keys(STYLES) as StyleId[], seeds = Array.from({ length: 150 }, (_, i) => i * 7717 + 1);
const make = (id: StyleId, seed: number, more = {}, keep: Pattern['lanes'] = []) => generate({ ...recipe(id, 2, seed), ...more }, 120, keep);
const starts = (p: Pattern, drum: string) => p.lanes.find(l => l.drum === drum)?.notes.map(n => n.start) ?? [];
const count = (p: Pattern) => p.lanes.reduce((n, l) => n + l.notes.length, 0);
const straight = { swing: 50, human: 0 };

describe.each(ids)('%s', id => {
  it('is valid at every setting, the same for the same recipe and different for others', () => {
    const seen = new Set<string>();
    for (const [i, seed] of seeds.entries()) {
      const more = { bars: [1, 2, 4, 8][i % 4], density: (i % 5) / 4, complexity: (i % 7) / 6, swing: 50 + (i % 6) * 5, human: (i % 3) / 2, variations: i % 2 ? [seed + 5] : [] }, p = make(id, seed, more);
      expect(problems(p)).toEqual([]);
      expect(count(p)).toBeGreaterThan(3);
      for (const l of p.lanes) for (let k = 1; k < l.notes.length; k++) { expect(l.notes[k].start).toBeGreaterThan(l.notes[k - 1].start); }
      expect(make(id, seed, more)).toEqual(p);
      seen.add(JSON.stringify(make(id, seed, straight).lanes));
    }
    expect(seen.size).toBeGreaterThan(seeds.length * 0.97);
  });
  it('gets fuller with density', () => {
    const total = (density: number) => seeds.reduce((n, s) => n + count(make(id, s, { density })), 0);
    expect(total(0.5)).toBeGreaterThan(total(0) * 1.1); expect(total(1)).toBeGreaterThan(total(0.5) * 1.1);
  });
  it('varies a part and keeps most of it', () => {
    let same = 0, all = 0;
    for (const s of seeds) {
      const a = make(id, s), b = make(id, s, { variations: [s + 1] }), key = (p: Pattern) => p.lanes.flatMap(l => l.notes.map(n => `${l.drum}${Math.round(n.start / 60)}`)), has = new Set(key(b));
      expect(b.lanes).not.toEqual(a.lanes);
      for (const k of key(a)) { all++; if (has.has(k)) same++; }
    }
    expect(same / all).toBeGreaterThan(0.65); expect(same / all).toBeLessThan(0.97);
  });
  it('leaves kept drums alone', () => {
    for (const s of seeds.slice(0, 40)) {
      const a = make(id, s), kick = a.lanes.find(l => l.drum === 'kick')!, b = make(id, s + 1, {}, [kick]);
      expect(b.lanes.filter(l => l.drum === 'kick')).toEqual([kick]);
    }
  });
});

test('trap: backbeat on beat 3 and nowhere else before the fill, first kick on the one', () => {
  for (const s of seeds) {
    const p = make('trap', s, { ...straight, bars: 4 }), back = [...new Set([...starts(p, 'snare'), ...starts(p, 'clap')])].sort((a, b) => a - b);
    expect(back.filter(t => t < 3 * TICKS_PER_BAR)).toEqual([0, 1, 2].map(b => b * TICKS_PER_BAR + 1920));
    expect(back).toContain(3 * TICKS_PER_BAR + 1920);
    expect(starts(p, 'kick')[0]).toBe(0);
  }
});
test('deep house: kick on every beat, claps on 2 and 4, open hats between the kicks', () => {
  for (const s of seeds) {
    const p = make('deepHouse', s, { ...straight, bars: 4 }), kick = starts(p, 'kick');
    for (let beat = 0; beat < 15; beat++) expect(kick).toContain(beat * 960);
    for (let bar = 0; bar < 4; bar++) for (const b of [1, 3]) expect(starts(p, 'clap')).toContain(bar * TICKS_PER_BAR + b * 960);
    for (let beat = 0; beat < 12; beat++) expect(starts(p, 'openHat')).toContain(beat * 960 + 480);
  }
});
test('glitch: not a steady backbeat, and bursts faster than sixteenths', () => {
  let moved = 0, fast = 0;
  for (const s of seeds) {
    const p = make('glitch', s, straight), snare = starts(p, 'snare');
    if (![960, 2880, 4800, 6720].every(t => snare.includes(t))) moved++;
    if (p.lanes.some(l => l.notes.some((n, i) => i && n.start - l.notes[i - 1].start < 150))) fast++;
  }
  expect(moved / seeds.length).toBeGreaterThan(0.7); expect(fast / seeds.length).toBeGreaterThan(0.8);
});
test('swing moves every second sixteenth, and nothing on the eighths', () => {
  const a = make('deepHouse', 5, { swing: 50, human: 0 }), b = make('deepHouse', 5, { swing: 66, human: 0 });
  a.lanes.forEach((l, i) => l.notes.forEach((n, k) => expect(b.lanes[i].notes[k].start - n.start).toBe(n.start % 480 === 240 ? 77 : 0)));
});

test('dubstep: kick on the one, backbeat on beat 3 of every bar', () => {
  for (const [id, drum] of [['deep140', 'snare'], ['brostep', 'snare'], ['brostep', 'clap'], ['riddim', 'clap']] as const) for (const s of seeds) {
    const p = make(id, s, { ...straight, bars: 4 }), back = p.lanes.find(l => l.drum === drum)!.notes;
    expect(starts(p, 'kick')[0]).toBe(0);
    for (let b = 0; b < 4; b++) expect(back.find(n => n.start === b * TICKS_PER_BAR + 1920)!.velocity).toBeGreaterThan(105);
    // Beats 2 and 4 stay free of loud hits before the turn: that would no longer be half time.
    expect(back.filter(n => n.start < 3 * TICKS_PER_BAR && n.velocity > 60).every(n => n.start % TICKS_PER_BAR === 1920)).toBe(true);
  }
});
test('dubstep: the three styles differ in the way they should', () => {
  const kicks = (id: StyleId) => seeds.reduce((n, s) => n + starts(make(id, s, straight), 'kick').length, 0), triplet = (id: StyleId) => seeds.filter(s => starts(make(id, s, straight), 'kick').some(t => t % 240 && t % 320 === 0)).length / seeds.length;
  expect(kicks('deep140')).toBeLessThan(kicks('brostep'));
  expect(triplet('riddim')).toBeGreaterThan(0.4); expect(triplet('deep140')).toBeGreaterThan(0.2);
  for (const s of seeds) { const k = starts(make('riddim', s, { ...straight, bars: 4 }), 'kick'), bar = (b: number) => k.filter(t => Math.floor(t / TICKS_PER_BAR) === b).map(t => t % TICKS_PER_BAR); expect(bar(1)).toEqual(bar(0)); expect(bar(2)).toEqual(bar(0)); }
});

test('a variation changes something even when most drums are locked, and never makes a locked one', () => {
  for (const id of ids) for (const s of seeds) {
    const r = recipe(id, 2, s), p = generate(r, 120), free = p.lanes.slice(-1), held = p.lanes.slice(0, -1), next = variation(free, r, s + 3, held);
    expect(next.some(l => held.some(h => h.drum === l.drum))).toBe(false);
    if (id !== 'riddim') expect(JSON.stringify(next)).not.toBe(JSON.stringify(free));
  }
});

test('boom bap and lo-fi: backbeat on 2 and 4, swung', () => {
  for (const id of ['boomBap', 'lofi'] as const) for (const s of seeds) {
    const p = make(id, s, { ...straight, bars: 4 }), loud = p.lanes.filter(l => l.drum === 'snare' || l.drum === 'rim').flatMap(l => l.notes.filter(n => n.velocity > 90).map(n => n.start)), kick = starts(p, 'kick');
    for (let b = 0; b < 4; b++) for (const beat of [1, 3]) expect(loud).toContain(b * TICKS_PER_BAR + beat * 960);
    expect(kick[0]).toBe(0);
    expect(STYLES[id].swing).toBeGreaterThan(55);
  }
});
test('drill: hats in threes, snare on beat 3, then on beat 4', () => {
  for (const s of seeds) {
    const p = make('drill', s, { ...straight, bars: 4, complexity: 0 }), snare = starts(p, 'snare'), hats = [...starts(p, 'closedHat'), ...starts(p, 'openHat')];
    for (let b = 0; b < 4; b++) expect(snare).toContain(b * TICKS_PER_BAR + (b % 2 ? 2880 : 1920));
    for (const k of [0, 3, 8, 11]) expect(hats).toContain(k * 240);
  }
});

test('techno: kick on every beat outside the fills', () => {
  for (const id of ['peakTime', 'minimal', 'dubTechno', 'acid', 'industrial'] as const) for (const s of seeds) {
    const p = make(id, s, { ...straight, bars: 4 }), kick = starts(p, 'kick');
    for (let beat = 0; beat < 12; beat++) expect(kick).toContain(beat * 960);
    if (id === 'peakTime' || id === 'acid') for (let beat = 0; beat < 12; beat++) expect(starts(p, 'openHat')).toContain(beat * 960 + 480);
  }
});
test('dub techno: echoes get quieter', () => {
  for (const s of seeds) {
    const p = make('dubTechno', s, { ...straight, density: 0 }), l = p.lanes.find(x => ['rim', 'claves', 'highConga'].includes(x.drum!))!;
    expect(l.notes.length).toBeGreaterThan(1);
    expect(Math.min(...l.notes.map(n => n.velocity))).toBeLessThan(l.notes[0].velocity);
  }
});

test('house: kick on every beat outside the fills, and garage skips beat 3', () => {
  for (const s of seeds) {
    for (const id of ['techHouse', 'chicago', 'afroHouse'] as const) { const kick = starts(make(id, s, { ...straight, bars: 4 }), 'kick'); for (let beat = 0; beat < 12; beat++) expect(kick).toContain(beat * 960); }
    const p = make('ukGarage', s, { ...straight, bars: 4 }), kick = starts(p, 'kick');
    for (let b = 0; b < 4; b++) { expect(kick).not.toContain(b * TICKS_PER_BAR + 1920); for (const beat of [1, 3]) expect(starts(p, 'snare')).toContain(b * TICKS_PER_BAR + beat * 960); }
  }
});

test('drum and bass: snare on 2 and 4, and a break that starts on the one', () => {
  for (const s of seeds) {
    for (const id of ['liquid', 'neurofunk'] as const) { const p = make(id, s, { ...straight, bars: 4 }), kick = starts(p, 'kick'), snare = starts(p, 'snare'); for (let b = 0; b < 4; b++) for (const beat of [1, 3]) { expect(kick).not.toContain(b * TICKS_PER_BAR + beat * 960); if (b < 3 || beat === 1) expect(snare).toContain(b * TICKS_PER_BAR + beat * 960); } }
    const j = make('jungle', s, { ...straight, bars: 4 }), loud = j.lanes.find(l => l.drum === 'snare')!.notes.filter(n => n.velocity > 105).map(n => n.start);
    expect(starts(j, 'kick')[0]).toBe(0);
    for (let b = 0; b < 4; b++) expect(loud).toContain(b * TICKS_PER_BAR + 960);
  }
});

test('electro has its backbeat, ambient stays quiet, drill and bass is faster than sixteenths', () => {
  let fast = 0;
  for (const s of seeds) {
    const e = make('electro', s, { ...straight, bars: 4 });
    for (let b = 0; b < 4; b++) expect(starts(e, 'snare')).toContain(b * TICKS_PER_BAR + 960);
    for (let b = 0; b < 3; b++) expect(starts(e, 'snare')).toContain(b * TICKS_PER_BAR + 2880);
    for (const l of make('ambient', s, { bars: 4 }).lanes) for (const n of l.notes) expect(n.velocity).toBeLessThan(105);
    if (make('drillBass', s, straight).lanes.some(l => l.notes.some((n, i) => i && n.start - l.notes[i - 1].start < 150))) fast++;
  }
  expect(fast / seeds.length).toBeGreaterThan(0.9);
});
test('every style belongs to one genre', () => { expect(GENRES.flatMap(g => g.styles).sort()).toEqual([...ids].sort()); });
