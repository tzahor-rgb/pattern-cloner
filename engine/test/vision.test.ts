import { describe, expect, it } from 'vitest';
import { compare, findGrid, PPQ, readNotes, snapArea, type Lane } from '../src/index.ts';
import { draw, randomScene, type Scene } from './draw.ts';

const plain: Scene = {
  theme: 'dark', note: [255, 165, 41], rowHeight: 20, beatWidth: 160, beats: 4, step: 240, rows: 12, notes: [],
  shade: false, border: true, names: false, lane: false, playhead: null, margin: 10, scale: 1, blur: 0, noise: 0,
};
/** Rows are counted from the lowest one that has notes. */
const lanesOf = (s: Scene): Lane[] => {
  const rows = [...new Set(s.notes.map(n => n.row))].sort((a, b) => a - b);
  return rows.map(r => ({ name: String(r - rows[0]), drum: null, note: 0, notes: s.notes.filter(n => n.row === r) }));
};
const read = (s: Scene, seed = 1) => {
  const d = draw(s, seed), r = readNotes(d.picture, snapArea(d.picture, d.area), d.lane);
  return { ...r, asLanes: r.lanes.map((l): Lane => ({ name: String(l.row), drum: null, note: 0, notes: l.notes })) };
};
const series = (rough: boolean, from: number, count: number) => {
  let total = 0, missed = 0, extra = 0, moved = 0, grids = 0;
  for (let seed = from; seed < from + count; seed++) {
    const s = randomScene(seed, rough), g = findGrid(draw(s, seed).picture);
    if (g?.beats === s.beats && g.step === s.step) grids++;
    total += s.notes.length;
    for (const l of compare({ lanes: lanesOf(s) }, { lanes: read(s, seed).asLanes }, 16)) { missed += l.missed.length; extra += l.extra.length; moved += l.moved.length; }
  }
  return { grids: grids / count, wrong: (missed + extra + moved) / total };
};

describe('generated pictures of a piano roll', () => {
  it('reads sharp pictures', { timeout: 60_000 }, () => { const r = series(false, 5000, 20); expect(r.wrong).toBeLessThan(0.01); expect(r.grids).toBeGreaterThanOrEqual(0.95); });
  it('reads scaled, blurred and noisy pictures', { timeout: 60_000 }, () => { const r = series(true, 6000, 20); expect(r.wrong).toBeLessThan(0.02); expect(r.grids).toBeGreaterThanOrEqual(0.9); });

  it('finds a small piano roll in a tall screenshot', () => {
    const s = randomScene(1000, false), d = draw(s, 1000), width = d.picture.width + 60, height = 2200, data = new Uint8ClampedArray(width * height * 4).fill(20);
    for (let y = 0; y < d.picture.height; y++) data.set(d.picture.data.subarray(y * d.picture.width * 4, (y + 1) * d.picture.width * 4), ((y + 500) * width + 30) * 4);
    const g = findGrid({ width, height, data })!;
    expect([g.beats, g.step]).toEqual([s.beats, 240]);
    expect(Math.abs(g.left - d.area.left - 30)).toBeLessThan(1.5); expect(Math.abs(g.right - d.area.right - 30)).toBeLessThan(1.5);
    expect(Math.abs(g.top - d.area.top - 500)).toBeLessThan(6); expect(Math.abs(g.bottom - d.area.bottom - 500)).toBeLessThan(6);
  });

  it('keeps swing and small shifts instead of moving them to the grid', () => {
    const starts = [0, 285, 480, 765, 960, 1000, 1440, 1725], r = read({ ...plain, notes: starts.map(start => ({ row: 3, start, length: start === 960 ? 30 : 120, velocity: 100 })) });
    expect(r.asLanes).toHaveLength(1);
    r.asLanes[0].notes.forEach((n, i) => expect(Math.abs(n.start - starts[i])).toBeLessThanOrEqual(r.precision));
    expect(r.asLanes[0].notes).toHaveLength(starts.length);
  });
  it('marks a note between two grid lines and a very long one', () => {
    const r = read({ ...plain, notes: [...[0, 480, 960, 1560, 1920].map(start => ({ row: 0, start, length: 200, velocity: 100 })), { row: 0, start: 2400, length: 960, velocity: 100 }] }), n = r.asLanes[0].notes;
    expect(n[3].uncertain).toMatch(/between two grid lines/);
    expect(n[5].uncertain).toMatch(/several notes/);
    expect(n[0].uncertain).toBeUndefined();
  });
  it('separates notes that touch', () => {
    const r = read({ ...plain, notes: Array.from({ length: 16 }, (_, i) => ({ row: 2, start: i * 240, length: 240, velocity: 100 })) });
    expect(r.asLanes[0].notes.map(n => n.start)).toEqual(Array.from({ length: 16 }, (_, i) => i * 240));
  });
  it('separates lanes in neighboring rows that always sound together', () => {
    const r = read({ ...plain, notes: [1, 2].flatMap(row => [0, 480, 960, 1440, 1920].map(start => ({ row, start, length: 200, velocity: 100 }))) });
    expect(r.asLanes.map(l => l.name)).toEqual(['0', '1']);
  });
  it('reads velocity from the markers', () => {
    const want = [127, 90, 60, 30, 110, 75], r = read({ ...plain, lane: true, notes: want.map((velocity, i) => ({ row: 0, start: i * 480, length: 200, velocity })) });
    expect(r.velocity).toBe('lane');
    r.asLanes[0].notes.forEach((n, i) => expect(Math.abs(n.velocity - want[i])).toBeLessThanOrEqual(3));
  });
  it('tells soft notes from strong ones by their shade', () => {
    const r = read({ ...plain, shade: true, notes: [127, 40, 127, 40, 90].map((velocity, i) => ({ row: 0, start: i * 480, length: 200, velocity })) }), v = r.asLanes[0].notes.map(n => n.velocity);
    expect(r.velocity).toBe('shade');
    expect(v[1]).toBeLessThan(v[4]); expect(v[4]).toBeLessThan(v[0]);
    expect(r.asLanes[0].notes.every(n => n.velocityEstimated)).toBe(true);
  });
  it('reads more rows than there are kinds of drums', () => {
    const r = read({ ...plain, rows: 24, notes: Array.from({ length: 24 }, (_, row) => ({ row, start: (row % 16) * 240, length: 200, velocity: 100 })) });
    expect(r.lanes).toHaveLength(24);
    expect(r.lanes.filter(l => !l.drum).length).toBeGreaterThan(0);
    expect(r.remarks.join()).toMatch(/24 rows are many/);
  });
  it('stays fast in a picture full of small things', { timeout: 30_000 }, () => {
    const width = 2556, height = 1179, data = new Uint8ClampedArray(width * height * 4).fill(60);
    let seed = 7;
    const r = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let i = 0; i < 40000; i++) {
      const x = Math.floor(r() * width), y = Math.floor(r() * height), w = 3 + Math.floor(r() * 5), h = 4 + Math.floor(r() * 10), c = r() * 255;
      for (let yy = y; yy < Math.min(height, y + h); yy++) for (let xx = x; xx < Math.min(width, x + w); xx++) data[(yy * width + xx) * 4] = c;
    }
    const from = performance.now();
    readNotes({ width, height, data }, { left: 100, right: 2500, top: 20, bottom: 1100, beats: 16, step: 240 });
    expect(performance.now() - from).toBeLessThan(8000);
  });
  it('finds nothing in an empty picture', () => {
    const picture = { width: 300, height: 200, data: new Uint8ClampedArray(300 * 200 * 4).fill(60) };
    expect(findGrid(picture)).toBeNull();
    expect(readNotes(picture, { left: 10, right: 290, top: 10, bottom: 190, beats: 4, step: PPQ / 4 }).lanes).toEqual([]);
  });
});

it('counts missed, extra and misplaced notes', () => {
  const lane = (starts: number[]): Lane => ({ name: 'Kick', drum: 'kick', note: 36, notes: starts.map(start => ({ start, length: 60, velocity: 100 })) });
  expect(compare({ lanes: [lane([0, 960, 1920, 2880])] }, { lanes: [lane([4, 1060, 1920, 3500])] })).toEqual([{ name: 'Kick', right: 2, missed: [2880], extra: [3500], moved: [{ from: 1060, to: 960 }] }]);
});
