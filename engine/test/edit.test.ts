import { expect, test } from 'vitest';
import { demoPattern, double, isFree, lane, noteAt, problems, quantize, setBars, type Note, type Pattern } from '../src/index.ts';
import { randomPattern } from './random.ts';

const n = (start: number, velocity = 100, length = 100): Note => ({ start, length, velocity });
const one = (notes: Note[], bars = 1): Pattern => ({ name: 'x', bpm: 120, bars, lanes: [lane('kick', notes)] });

test('a tap finds the note of its step, also when it is early or late, and nothing in an empty step', () => {
  const late = n(300), early = n(690, 100, 20), notes = [n(0), late, early];
  expect(noteAt(notes, 250, 240)).toBe(late);
  expect(noteAt(notes, 470, 240)).toBe(late);
  expect(noteAt(notes, 730, 240)).toBe(early);
  expect(noteAt(notes, 500, 240)).toBe(null);
  expect(noteAt(notes, 1000, 240)).toBe(null);
  // Two in one step: the nearer one. A long note can be tapped anywhere.
  expect(noteAt([n(0), n(60)], 58, 240)!.start).toBe(60);
  expect(noteAt([n(0, 100, 960)], 700, 240)!.start).toBe(0);
  // Just before the end of the pattern there is no next step.
  expect(noteAt([n(3830, 100, 5)], 3650, 240, 3840)!.start).toBe(3830);
});

test('quantize: full strength puts every note on the grid, half goes half the way, nothing else changes', () => {
  const p = demoPattern(), hits = p.lanes.map(l => l.notes.length), velocities = p.lanes.map(l => l.notes.map(x => x.velocity));
  expect(quantize(p, 240)).toEqual({ moved: 17, joined: 0, wrapped: 0 });
  expect(p.lanes.every(l => l.notes.every(x => x.start % 240 === 0))).toBe(true);
  expect(p.lanes.map(l => l.notes.length)).toEqual(hits);
  expect(p.lanes.map(l => l.notes.map(x => x.velocity))).toEqual(velocities);
  const h = one([n(60), n(230)]);
  quantize(h, 240, 0.5);
  expect(h.lanes[0].notes.map(x => x.start)).toEqual([30, 235]);
});

test('quantize: notes that meet are joined and counted, the end goes round to the start', () => {
  const p = one([n(10, 50), n(3800, 120), n(20, 90)]);
  expect(quantize(p, 240)).toEqual({ moved: 3, joined: 2, wrapped: 1 });
  expect(p.lanes[0].notes).toEqual([n(0, 120)]);
});

test('random patterns stay valid after every edit', () => {
  for (let seed = 0; seed < 100; seed++) {
    const p = randomPattern(seed), hits = p.lanes.flatMap(l => l.notes).length;
    double(p);
    expect(p.lanes.flatMap(l => l.notes).length).toBe(2 * hits);
    expect(problems(p)).toEqual([]);
    quantize(p, [480, 240, 120, 320, 160][seed % 5], [0.25, 0.5, 1][seed % 3]);
    expect(problems(p)).toEqual([]);
    for (const l of p.lanes) for (const x of l.notes) expect(isFree(l.notes, x.start, x)).toBe(true);
    const before = p.lanes.flatMap(l => l.notes).length, gone = setBars(p, 1);
    expect(p.lanes.flatMap(l => l.notes).length).toBe(before - gone);
    expect(problems(p)).toEqual([]);
  }
});

test('a longer pattern has no hole: it plays on from its start', () => {
  const n = (start: number): Note => ({ start, length: 60, velocity: 90 }), at = (p: Pattern) => p.lanes[0].notes.map(x => x.start / 3840);
  const p: Pattern = { name: 'x', bpm: 120, bars: 2, lanes: [lane('kick', [n(0), n(3840 * 1.5)]), lane('snare', [])] };
  expect(setBars(p, 5)).toBe(0);
  expect(at(p)).toEqual([0, 1.5, 2, 3.5, 4]);
  p.lanes[0].notes[0].velocity = 1; expect(p.lanes[0].notes[2].velocity).toBe(90);
  // A hole that was there before is filled too.
  const q: Pattern = { name: 'x', bpm: 120, bars: 4, lanes: [lane('kick', [n(0), n(960)])] };
  setBars(q, 6); expect(at(q)).toEqual([0, 0.25, 1, 1.25, 2, 2.25, 3, 3.25, 4, 4.25, 5, 5.25]); expect(problems(q)).toEqual([]);
  const empty: Pattern = { name: 'x', bpm: 120, bars: 1, lanes: [lane('kick', [])] }; setBars(empty, 8); expect(empty.lanes[0].notes).toEqual([]);
});

test('bar by bar gives the same as in one go', () => {
  const make = (): Pattern => ({ name: 'x', bpm: 120, bars: 2, lanes: [lane('kick', [0, 960, 3840, 6000].map(start => ({ start, length: 60, velocity: 90 }))), lane('clap', [{ start: 5000, length: 60, velocity: 80 }])] }), a = make(), b = make();
  for (let n = 3; n <= 7; n++) setBars(a, n);
  setBars(b, 7);
  expect(a).toEqual(b);
  expect(a.lanes[1].notes.map(n => Math.floor(n.start / 3840))).toEqual([1, 3, 5]);
});
