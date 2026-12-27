import { expect, test } from 'vitest';
import { generate, handover, mixNumber, lane, mash, mashBars, PARTS, partOf, problems, recipe, STYLES, swingOf, TICKS_PER_BAR, type MashSettings, type PartId, type Pattern, type StyleId } from '../src/index.ts';

const make = (style: StyleId, seed: number, bars = 2): Pattern => { const p = generate({ ...recipe(style, bars, seed) }, STYLES[style].bpm); for (const l of p.lanes) l.kit = STYLES[style].kit; return p; };
const set = (x: number, more: Partial<MashSettings> = {}): MashSettings => ({ x, pins: {}, seed: 0, ...more });
const styles: StyleId[] = ['trap', 'deepHouse', 'glitch', 'deep140', 'brostep', 'riddim', 'boomBap', 'drill', 'lofi', 'peakTime', 'minimal', 'dubTechno', 'acid', 'industrial', 'techHouse', 'chicago', 'afroHouse', 'ukGarage', 'jungle', 'liquid', 'neurofunk', 'drillBass', 'ambient', 'electro'];
function* pairs() { for (let i = 0; i < 144; i++) yield [make(styles[i % 24], i), make(styles[(i + 1 + (i >> 2) % 23) % 24], i + 500, [1, 2, 4][i % 3])] as const; }
const has = (p: Pattern, part: PartId) => p.lanes.some(l => l.notes.length && partOf(l) === part);
const repeat = (p: Pattern, bars: number) => p.lanes.map(l => ({ ...l, notes: Array.from({ length: bars / p.bars }, (_, i) => l.notes.map(n => ({ ...n, start: n.start + i * p.bars * TICKS_PER_BAR }))).flat() }));

test('either end is exactly that pattern', () => {
  for (const [a, b] of pairs()) for (const [x, p] of [[0, a], [1, b]] as const) {
    const m = mash(a, b, set(x));
    expect(m.pattern.lanes).toEqual(repeat(p, m.pattern.bars));
    expect([m.pattern.bpm, m.pattern.name, m.dropped]).toEqual([p.bpm, p.name, 0]);
  }
});

test('in the middle both have the same number of parts that sound', () => {
  for (const [a, b] of pairs()) for (const seed of [0, 1, 2, 3]) {
    const { sides } = mash(a, b, set(0.5, { seed })), of = (s: 'a' | 'b', p: Pattern) => (Object.keys(sides) as PartId[]).filter(k => (sides[k] === s || sides[k] === 'both') && has(p, k)).length;
    expect(of('a', a)).toBe(of('b', b));
    expect(Object.values(sides).filter(s => s === 'both').length).toBeLessThan(2);
  }
});

test('from left to right every part changes hands once, one at a time', () => {
  for (const [a, b] of pairs()) for (const seed of [0, 7]) {
    let before: Record<string, string> = {}, changes = 0;
    for (let i = 0; i <= 1000; i++) {
      const now = mash(a, b, set(i / 1000, { seed }));
      expect(problems(now.pattern)).toEqual([]);
      const sides = now.sides as Record<string, string>, moved = Object.keys(before).filter(k => before[k] !== sides[k]);
      expect(moved.length).toBeLessThan(2);
      for (const k of moved) expect(['a>b', 'a>both', 'both>b']).toContain(`${before[k]}>${sides[k]}`);
      changes += moved.filter(k => sides[k] === 'b').length;
      before = sides;
    }
    expect(changes).toBe(Object.keys(before).length);
    if (!seed) break;
  }
}, 60000);

test('small sounds go first, the kick and the snare near the middle', () => {
  const full = (n: string): Pattern => ({ name: n, bpm: 120, bars: 1, lanes: (['kick', 'snare', 'closedHat', 'openHat', 'lowTom', 'cowbell', 'crash'] as const).map(d => lane(d, [{ start: 0, length: 60, velocity: 90 }])) });
  const { at, shared } = handover(full('A'), full('B'), set(0));
  expect(Math.min(...Object.values(at))).toBe(at.short);
  expect(shared).not.toBe('snare');
  expect(Math.abs(at.snare! - 0.5)).toBeLessThan(0.2);
  expect(new Set(Object.values(at)).size).toBe(7);
});

test('a pinned part stays, and the owner\'s example works: only the toms of the other', () => {
  const a = make('trap', 3), b = make('deepHouse', 4);
  a.lanes.push({ ...lane('lowTom', [{ start: 480, length: 100, velocity: 90 }]), kit: '808' }); b.lanes.push({ ...lane('highTom', [{ start: 960, length: 100, velocity: 90 }]), kit: '909' });
  const m = mash(a, b, set(0, { pins: { toms: 'b' } })).pattern;
  expect(m.lanes.filter(l => partOf(l) === 'toms').map(l => `${l.drum} ${l.kit}`)).toEqual(['highTom 909']);
  expect(m.lanes.filter(l => partOf(l) !== 'toms').map(l => l.drum)).toEqual(a.lanes.filter(l => partOf(l) !== 'toms').map(l => l.drum));
  for (let x = 0; x <= 1; x += 0.1) expect(mash(a, b, set(x, { pins: { kick: 'a', toms: 'b' } })).sides).toMatchObject({ kick: 'a', toms: 'b' });
});

test('tempo, machines and name', () => {
  const m = mash(make('trap', 1), make('deepHouse', 2), set(0.5));
  expect(m.pattern.bpm).toBe(131);
  expect(m.pattern.name).toBe('Trap x Deep House');
  expect(new Set(m.pattern.lanes.map(l => l.kit))).toEqual(new Set(['808', '909']));
});

test('swing is measured and glides, straight eighths stay', () => {
  for (let i = 0; i < 30; i++) {
    expect(Math.abs((swingOf(make('trap', i)) ?? 50) - 50)).toBeLessThan(2.5);
    expect(Math.abs((swingOf(make('boomBap', i)) ?? 58) - 58)).toBeLessThan(3); expect(Math.abs((swingOf(make('lofi', i)) ?? 60) - 60)).toBeLessThan(4);
    for (const s of ['glitch', 'brostep', 'riddim', 'drill', 'peakTime', 'industrial'] as const) expect(Math.abs((swingOf(make(s, i)) ?? 50) - 50)).toBeLessThan(2.5);
    expect(Math.abs((swingOf(make('deep140', i)) ?? 54) - 54)).toBeLessThan(4.1);
    expect(Math.abs((swingOf(make('deepHouse', i)) ?? 57) - 57)).toBeLessThan(2.5);
  }
  const hats = (off: number): Pattern => ({ name: 'x', bpm: 120, bars: 1, lanes: [lane('closedHat', Array.from({ length: 16 }, (_, i) => ({ start: (i >> 1) * 480 + (i % 2 ? off : 0), length: 60, velocity: 90 })))] });
  const m = mash(hats(240), hats(320), set(0.4, { pins: { hat: 'a' } })).pattern.lanes[0].notes.map(n => n.start);
  expect(m.slice(0, 4)).toEqual([0, 272, 480, 752]);
});

test('lengths: the shorter one repeats', () => {
  expect([mashBars(2, 2), mashBars(1, 4), mashBars(8, 4), mashBars(2, 3), mashBars(7, 5)]).toEqual([2, 4, 8, 6, 7]);
  for (const [x, y] of [[7, 5], [5, 7], [3, 2]]) for (const at of [0.2, 0.5, 0.8]) expect(problems(mash(make('trap', 1, x), make('glitch', 1, y), set(at)).pattern)).toEqual([]);
});

test('hits that collide with the other pattern give way, those of one pattern do not', () => {
  const p = (d: 'closedHat' | 'openHat' | 'kick', ...s: number[]) => lane(d, s.map(start => ({ start, length: 60, velocity: 90 })));
  const a: Pattern = { name: 'A', bpm: 120, bars: 1, lanes: [p('closedHat', 0, 480, 960), p('openHat', 480)] }, b: Pattern = { name: 'B', bpm: 120, bars: 1, lanes: [p('openHat', 970)] };
  const m = mash(a, b, set(0.5, { pins: { hat: 'a', openHat: 'b' } }));
  expect(m.dropped).toBe(1);
  expect(m.pattern.lanes[0].notes.map(n => n.start)).toEqual([0, 480]);
  expect(mash(a, b, set(0)).dropped).toBe(0);
});

test('taking turns: both machines stay, one lane when it is the same machine', () => {
  const k = (kit: '707' | '909', s: number): Pattern => ({ name: kit, bpm: 120, bars: 2, lanes: [{ ...lane('kick', [s, s + 960, s + 3840, s + 4800].map(start => ({ start, length: 60, velocity: 90 }))), kit }] });
  const m = mash(k('707', 0), k('909', 240), set(0.5));
  expect(m.sides).toEqual({ kick: 'both' });
  expect(m.pattern.lanes.map(l => [l.kit, l.notes.map(n => n.start)])).toEqual([['707', [0, 960]], ['909', [4080, 5040]]]);
  expect(mash(k('707', 0), k('707', 240), set(0.5)).pattern.lanes.length).toBe(1);
});

test('nothing in the inputs changes, and every drum has a part', () => {
  const a = make('trap', 1), b = make('glitch', 2), before = JSON.stringify([a, b]);
  for (let x = 0; x <= 1; x += 0.05) mash(a, b, set(x, { seed: 5 }));
  expect(JSON.stringify([a, b])).toBe(before);
  expect(Object.values(PARTS).flatMap(p => p.drums).length).toBe(18);
});

test('mixes are numbered, and the number does not pile up in the next mix', () => {
  expect(mixNumber('Trap x Drill', [])).toBe(1);
  expect(mixNumber('Trap x Drill', ['Trap x Drill 01', 'Trap x Drill 04', 'Trap x Drill x Lo-fi 09', 'Trap'], 2)).toBe(5);
  expect(mixNumber('Trap x Drill', ['Trap x Drill 01'], 7)).toBe(8);
  const a = { ...make('trap', 1), name: 'Trap x Drill 03' }, b = make('deep140', 2);
  expect(mash(a, b, set(0.5)).pattern.name).toBe('Trap x Drill x Deep 140');
  expect(mash({ ...a, name: 'Trap 02' }, b, set(0.5)).pattern.name).toBe('Trap 02 x Deep 140');
});
