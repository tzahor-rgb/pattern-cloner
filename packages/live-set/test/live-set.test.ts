import { validateGeneratedSet } from 'ableton-als/web';
import { expect, test } from 'vitest';
import { arrange, demoPattern, PPQ, type Part } from '../../../engine/src/index.ts';
import { randomPattern } from '../../../engine/test/random.ts';
import { buildLiveSet, type LiveMidiTrack } from '../src/index.ts';

const midiTracks = (parts: Part[]): LiveMidiTrack[] => parts.map(p => ({ name: p.name, clips: [{ start: 0, end: p.length / PPQ, notes: p.notes.map(n => ({ ...n, start: n.start / PPQ, length: n.length / PPQ })) }] }));

interface El { tag: string; attr: Record<string, string>; kids: El[] }
/** A small XML reader. Fails on tags that do not match. */
function parse(x: string): El {
  const root: El = { tag: '', attr: {}, kids: [] }, open = [root];
  for (const m of x.matchAll(/<(\/?)([\w.]+)((?:\s+\w+="[^"<]*")*)\s*(\/?)>|<\?[^>]*\?>|([^<\s][^<]*)/g)) {
    if (m[5]) throw new Error(`text between tags: ${m[5]}`);
    if (!m[2]) continue;
    if (m[1]) { expect(open.pop()!.tag).toBe(m[2]); continue; }
    const el: El = { tag: m[2], attr: Object.fromEntries([...m[3].matchAll(/(\w+)="([^"]*)"/g)].map(a => [a[1], a[2]])), kids: [] };
    open[open.length - 1].kids.push(el);
    if (!m[4]) open.push(el);
  }
  expect(open).toEqual([root]);
  return root;
}
const all = (e: El, tag: string): El[] => e.kids.flatMap(k => [...(k.tag === tag ? [k] : []), ...all(k, tag)]);
const value = (e: El, ...path: string[]) => path.reduce((at, tag) => at.kids.find(k => k.tag === tag)!, e).attr.Value;
const readTracks = (x: string) => all(parse(x), 'MidiTrack').map(t => {
  const clips = all(t, 'MidiClip'), [c] = clips;
  expect(clips.length).toBe(1);
  return {
    name: value(t, 'Name', 'UserName'), start: Number(value(c, 'CurrentStart')), length: Number(value(c, 'CurrentEnd')) * PPQ,
    loop: Number(value(c, 'Loop', 'LoopEnd')) * PPQ,
    notes: all(c, 'KeyTrack').flatMap(k => all(k, 'MidiNoteEvent').map(n => ({ pitch: Number(value(k, 'MidiKey')), start: Number(n.attr.Time) * PPQ, length: Number(n.attr.Duration) * PPQ, velocity: Number(n.attr.Velocity) }))),
  };
});
const sorted = <T extends { pitch: number; start: number }>(n: T[]) => [...n].sort((a, b) => a.start - b.start || a.pitch - b.pitch);

test('every note of random patterns is in the set, to the tick, and all clips have the same length', () => {
  for (let seed = 0; seed < 40; seed++) for (const split of [true, false]) {
    const p = randomPattern(seed), { parts, bars } = arrange(p, { split, separateNote: 'rack', fill: seed % 2 ? 8 : null });
    const x = buildLiveSet({ bpm: p.bpm, midi: midiTracks(parts) }), tracks = readTracks(x);
    expect(tracks.map(t => t.name)).toEqual(parts.map(t => t.name));
    tracks.forEach((t, i) => {
      expect([t.start, t.length, t.loop]).toEqual([0, bars * 4 * PPQ, bars * 4 * PPQ]);
      const got = sorted(t.notes), want = sorted(parts[i].notes);
      expect(got.map(n => [n.pitch, n.velocity])).toEqual(want.map(n => [n.pitch, n.velocity]));
      got.forEach((n, k) => { expect(n.start).toBeCloseTo(want[k].start, 6); expect(n.length).toBeCloseTo(want[k].length, 6); });
    });
    expect(/<Tempo>[^]*?<Manual Value="([^"]+)"/.exec(x)![1]).toBe(String(p.bpm));
  }
});

test('the set is sound: checked by ableton-als, unique ids, no leftovers', () => {
  const midi = midiTracks(arrange(demoPattern(), { split: true, separateNote: 'c3', fill: null }).parts);
  midi[0].name = 'בס & "x" {{BPM}} <1>';
  const audio = { sampleRate: 48000, date: 0, tracks: [{ name: 'Loop', file: 'a.wav', frames: 96000, clips: [{ start: 0, end: 4 }] }] };
  for (const x of [buildLiveSet({ bpm: 124, midi }), buildLiveSet({ bpm: 124, midi, audio }), buildLiveSet({ bpm: 124, audio })]) {
    expect(validateGeneratedSet(x)).toEqual([]);
    expect(x).not.toMatch(/\{\{|undefined|NaN|Users\/|Crushed/);
    const root = parse(x), ids = [...x.matchAll(/<(?:\w*ModulationTarget|AutomationTarget|Pointee|ControllerTargets\.\d+) Id="(\d+)"/g)].map(m => Number(m[1]));
    expect(new Set(ids).size).toBe(ids.length);
    expect(Math.max(...ids)).toBeLessThan(Number(all(root, 'NextPointeeId')[0].attr.Value));
    const trackIds = root.kids[0].kids[0].kids.find(k => k.tag === 'Tracks')!.kids.map(t => t.attr.Id);
    expect(new Set(trackIds).size).toBe(trackIds.length);
    for (const c of all(root, 'MidiClip')) {
      const noteIds = all(c, 'MidiNoteEvent').map(n => Number(n.attr.NoteId));
      expect(new Set(noteIds).size).toBe(noteIds.length);
      expect(Math.max(...noteIds)).toBeLessThan(Number(all(c, 'NextId')[0].attr.Value));
    }
  }
  expect(buildLiveSet({ bpm: 124, midi })).not.toContain('<AudioTrack ');
});
