import { parseMidi } from 'midi-file';
import { expect, test } from 'vitest';
import { arrange, C3, demoPattern, fileNames, lane, midiFile, noteName, PPQ, readPattern, TICKS_PER_BAR, writePattern, type ArrangeOptions, type MidiNote, type Pattern } from '../src/index.ts';
import { randomPattern } from './random.ts';

/** Reads a file with a library that has nothing to do with our writer. */
function read(bytes: Uint8Array) {
  const f = parseMidi(bytes), open = new Map<number, MidiNote>(), notes: MidiNote[] = [];
  expect(f.header).toMatchObject({ format: 0, numTracks: 1, ticksPerBeat: PPQ });
  let at = 0, bpm = 0, length = 0, name = '', meter = '';
  for (const e of f.tracks[0]) {
    at += e.deltaTime;
    if (e.type === 'noteOn') { expect(open.has(e.noteNumber)).toBe(false); const n = { pitch: e.noteNumber, start: at, length: 0, velocity: e.velocity }; open.set(e.noteNumber, n); notes.push(n); }
    if (e.type === 'noteOff') { open.get(e.noteNumber)!.length = at - open.get(e.noteNumber)!.start; open.delete(e.noteNumber); }
    if (e.type === 'setTempo') bpm = 60e6 / e.microsecondsPerBeat;
    if (e.type === 'timeSignature') meter = `${e.numerator}/${e.denominator}`;
    if (e.type === 'trackName') name = e.text;
    if (e.type === 'endOfTrack') length = at;
  }
  expect(open.size).toBe(0);
  expect(meter).toBe('4/4');
  return { notes, bpm, length, name };
}
const sorted = (n: MidiNote[]) => [...n].sort((a, b) => a.start - b.start || a.pitch - b.pitch);
const opts = (o: Partial<ArrangeOptions> = {}): ArrangeOptions => ({ split: true, separateNote: 'c3', fill: null, ...o });

test('every start and velocity of 200 random patterns survives the MIDI file, off the grid too', () => {
  for (let seed = 0; seed < 200; seed++) {
    const p = randomPattern(seed), parts = arrange(p, opts()).parts;
    expect(parts.length).toBe(p.lanes.length);
    parts.forEach((part, i) => {
      const f = read(midiFile(part, p.bpm)), want = [...p.lanes[i].notes].sort((a, b) => a.start - b.start);
      expect(f.notes.map(n => [n.start, n.velocity])).toEqual(want.map(n => [n.start, n.velocity]));
      // Only a following hit or the end of the pattern may shorten a note.
      f.notes.forEach((n, k) => expect(n.length).toBe(Math.min(want[k].length, (want[k + 1]?.start ?? p.bars * TICKS_PER_BAR) - n.start)));
      expect(f.bpm).toBeCloseTo(p.bpm, 2);
    });
  }
});

test('every file has exactly the same length, silence at the end included', () => {
  for (const fill of [null, 4, 8, 16, 32] as const) for (let seed = 0; seed < 20; seed++) {
    const p = randomPattern(seed), ticks = (fill ?? p.bars) * 4 * PPQ;
    for (const split of [true, false]) for (const part of arrange(p, opts({ fill, split })).parts) expect(read(midiFile(part, p.bpm)).length).toBe(ticks);
  }
  const demo = arrange(demoPattern(), opts()).parts.map(x => read(midiFile(x, 124)));
  expect(demo.map(f => f.length)).toEqual(Array(5).fill(7680));
  expect(demo.map(f => f.name)).toEqual(['Kick', 'Clap', 'Closed Hat', 'Open Hat', 'Crash']);
  expect(demo[4].notes).toEqual([{ pitch: 60, start: 0, length: 960, velocity: 127 }]);
});

test('notes: C3 or Drum Rack for separate drums, always Drum Rack for the whole pattern', () => {
  const p = demoPattern(), pitches = (o: Partial<ArrangeOptions>) => arrange(p, opts(o)).parts.map(x => [...new Set(x.notes.map(n => n.pitch))].sort((a, b) => a - b));
  expect(pitches({})).toEqual(Array(5).fill([C3]));
  expect(pitches({ separateNote: 'rack' })).toEqual([[36], [39], [42], [46], [49]]);
  expect(pitches({ split: false })).toEqual([[36, 39, 42, 46, 49]]);
  expect([noteName(36), noteName(60)]).toEqual(['C1', 'C3']);
});

test('the whole pattern holds the same hits as its lanes', () => {
  const p = demoPattern(), [part] = arrange(p, opts({ split: false })).parts;
  const f = read(midiFile(part, p.bpm));
  expect(sorted(f.notes)).toEqual(sorted(p.lanes.flatMap(l => l.notes.map(n => ({ pitch: l.note, start: n.start, length: n.length, velocity: n.velocity })))));
});

test('repeats: each one is an exact copy, a last one that does not fit is cut and reported', () => {
  const p = demoPattern(), one = arrange(p, opts()).parts[2].notes, eight = arrange(p, opts({ fill: 8 }));
  expect(eight.remarks).toEqual([]);
  expect(eight.parts[2].notes).toEqual([0, 1, 2, 3].flatMap(i => one.map(n => ({ ...n, start: n.start + i * 2 * TICKS_PER_BAR }))));
  const three: Pattern = { ...p, bars: 3, lanes: [lane('kick', [{ start: 0, length: 5 * PPQ, velocity: 100 }])] };
  const cut = arrange(three, opts({ fill: 4 }));
  expect(cut.parts[0].notes.map(n => [n.start, n.length])).toEqual([[0, 5 * PPQ], [3 * TICKS_PER_BAR, TICKS_PER_BAR]]);
  expect(cut.remarks[0]).toContain('cut short');
  expect(arrange({ ...p, bars: 8 }, opts({ fill: 4 })).remarks[0]).toBe('Only the first 4 of 8 bars fit.');
});

test('two lanes on one MIDI note: nothing disappears silently', () => {
  const hit = (start: number, velocity: number) => ({ start, length: 500, velocity });
  const p: Pattern = { name: 'x', bpm: 100, bars: 1, lanes: [lane('snare', [hit(0, 50), hit(960, 90)]), lane('snare', [hit(0, 80), hit(1200, 70)], 'Snare 2')] };
  const a = arrange(p, opts({ split: false }));
  expect(a.parts[0].notes).toEqual([{ pitch: 38, start: 0, length: 500, velocity: 80 }, { pitch: 38, start: 960, length: 240, velocity: 90 }, { pitch: 38, start: 1200, length: 500, velocity: 70 }]);
  expect(a.remarks[0]).toContain('1 note was joined');
});

test('empty lanes are left out and named; a bad pattern is refused', () => {
  const p = demoPattern();
  p.lanes[1].notes = [];
  expect(arrange(p, opts()).remarks).toEqual(['Left out, no notes: Clap.']);
  p.lanes[0].notes[0].start = 0.5;
  expect(() => arrange(p, opts())).toThrow('starts outside');
  expect(() => arrange({ ...demoPattern(), bpm: NaN }, opts())).toThrow('BPM');
});

test('file names', () => {
  expect(fileNames(['Kick', 'Closed Hat', 'kick', 'Kick 2', 'a/b:c', 'תוף'], 124, 'mid')).toEqual(['Kick_124bpm.mid', 'Closed_Hat_124bpm.mid', 'kick_2_124bpm.mid', 'Kick_2_2_124bpm.mid', 'a_b_c_124bpm.mid', 'תוף_124bpm.mid']);
  expect(fileNames(['Kick'], 97.35, 'mid')).toEqual(['Kick_97.35bpm.mid']);
});

test('pattern file: comes back the same, damaged ones are refused', () => {
  for (let seed = 0; seed < 50; seed++) { const p = randomPattern(seed); expect(readPattern(writePattern(p))).toEqual(p); }
  const p = demoPattern();
  p.lanes[0].notes[0] = { ...p.lanes[0].notes[0], uncertain: 'faint', velocityEstimated: true };
  expect(readPattern(writePattern(p))).toEqual(p);
  const change = (f: (d: any) => void) => { const d = JSON.parse(writePattern(p)); f(d); return JSON.stringify(d); };
  expect(() => readPattern('hello')).toThrow('not a pattern file');
  expect(() => readPattern('{}')).toThrow('not a pattern file');
  expect(() => readPattern(change(d => { d.version = 2; }))).toThrow('version 2');
  expect(() => readPattern(change(d => { d.lanes[0].notes[0].velocity = 200; }))).toThrow('velocity');
  expect(() => readPattern(change(d => { d.lanes[0].notes[0] = null; }))).toThrow();
});
