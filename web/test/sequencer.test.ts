import { demoPattern, lane, type Pattern } from '@pattern-cloner/engine';
import { expect, test } from 'vitest';
import { randomPattern } from '../../engine/test/random.ts';
import { Sequencer, type Hit } from '../src/audio/sequencer.ts';

/** Runs like the player: a small piece at a time, unevenly. */
function run(s: Sequencer, p: Pattern, from: number, to: number, loop = true, change?: (time: number) => void): Hit[] {
  const out: Hit[] = [];
  for (let t = from, i = 0; t < to; i++) { t = Math.min(to, t + [0.025, 0.031, 0.011, 0.2][i % 4]); change?.(t); out.push(...s.advance(t, p, loop)); }
  return out;
}

test('each note sounds once per round, at its exact time', () => {
  for (let seed = 0; seed < 30; seed++) {
    const p = randomPattern(seed), round = (p.bars * 240) / p.bpm, s = new Sequencer();
    s.start(5);
    const hits = run(s, p, 5, 5 + 3 * round - 1e-6);
    const want = [0, 1, 2].flatMap(r => p.lanes.flatMap(l => l.notes.map(n => 5 + r * round + (n.start / 960) * (60 / p.bpm)))).sort((a, b) => a - b);
    const got = hits.map(h => h.time).sort((a, b) => a - b);
    expect(got.length).toBe(want.length);
    got.forEach((t, i) => expect(t).toBeCloseTo(want[i], 6));
  }
});

test('without loop it ends after one round', () => {
  const p = demoPattern(), s = new Sequencer();
  s.start(0);
  expect(run(s, p, 0, 20, false).length).toBe(p.lanes.flatMap(l => l.notes).length);
  expect(s.ended).toBe(true);
  expect(s.endTime).toBeCloseTo(480 / 124, 6);
});

test('a tempo change keeps the place in the pattern: nothing is skipped or played twice', () => {
  const p: Pattern = { name: 'x', bpm: 120, bars: 1, lanes: [lane('kick', Array.from({ length: 16 }, (_, i) => ({ start: i * 240, length: 100, velocity: i + 1 })))] };
  const s = new Sequencer();
  s.start(0);
  const hits = run(s, p, 0, 6, true, t => { p.bpm = t < 1 ? 120 : t < 2.5 ? 173.5 : 88; });
  hits.forEach((h, i) => expect(h.note.velocity).toBe((i % 16) + 1));
  hits.slice(1).forEach((h, i) => { const gap = h.time - hits[i].time; expect(gap).toBeGreaterThan(15 / 173.5 - 1e-6); expect(gap).toBeLessThan(15 / 88 + 1e-6); });
});

test('edits are heard in the same round, and a shorter pattern goes on inside its new length', () => {
  const p = demoPattern(), s = new Sequencer();
  p.lanes = [lane('kick', [])];
  s.start(0);
  expect(s.advance(0.5, p, true)).toEqual([]);
  p.lanes[0].notes.push({ start: 1920, length: 10, velocity: 99 });
  expect(s.advance(1.2, p, true).map(h => h.note.velocity)).toEqual([99]);
  s.advance(3, p, true);
  p.bars = 1;
  s.advance(3.1, p, true);
  expect(s.tickAt(3.05)).toBeLessThan(3840);
});

test('the playhead follows the audio clock', () => {
  const p = demoPattern(), s = new Sequencer();
  p.bpm = 120;
  s.start(10);
  s.advance(15, p, true);
  expect(s.tickAt(10.5)).toBeCloseTo(960, 6);
  expect(s.tickAt(14.25)).toBeCloseTo(480, 6);
});
