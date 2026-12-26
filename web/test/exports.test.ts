import { demoPattern, readPattern } from '@pattern-cloner/engine';
import { parseMidi } from 'midi-file';
import { expect, test } from 'vitest';
import { exportFiles, zipFile, type ExportChoice } from '../src/lib/exports.ts';
import { unzip } from '../src/lib/zip.ts';

const all: ExportChoice = { separate: true, whole: true, live: true, json: true, separateNote: 'c3', liveTracks: 'drums', fill: 4 };
const bytes = async (f: Blob) => new Uint8Array(await f.arrayBuffer());

test('all kinds of files, complete and readable, also from the ZIP', async () => {
  const { files, bars } = await exportFiles(demoPattern(), all);
  expect(bars).toBe(4);
  expect(files.map(f => f.name)).toEqual(['Kick_124bpm.mid', 'Clap_124bpm.mid', 'Closed_Hat_124bpm.mid', 'Open_Hat_124bpm.mid', 'Crash_124bpm.mid', 'Pattern_124bpm.mid', 'Pattern_124bpm.als', 'Pattern_124bpm.json']);
  for (const f of files.slice(0, 6)) expect(parseMidi(await bytes(f)).tracks[0].reduce((n, e) => n + e.deltaTime, 0)).toBe(4 * 4 * 960);
  const set = await new Response(files[6].stream().pipeThrough(new DecompressionStream('gzip'))).text();
  expect(set.match(/<MidiTrack /g)!.length).toBe(5);
  expect(set.match(/<CurrentEnd Value="16" \/>/g)!.length).toBe(5);
  expect(readPattern(await files[7].text())).toEqual(demoPattern());
  const z = await unzip(await zipFile(files, 'x.zip'));
  for (const f of files) expect(new Uint8Array(await z.get(f.name)!())).toEqual(await bytes(f));
});

test('a set with the whole pattern on one track', async () => {
  const { files } = await exportFiles(demoPattern(), { ...all, separate: false, whole: false, json: false, liveTracks: 'one', fill: null });
  expect(files.length).toBe(1);
  const set = await new Response(files[0].stream().pipeThrough(new DecompressionStream('gzip'))).text();
  expect(set.match(/<MidiTrack /g)!.length).toBe(1);
  expect([...set.matchAll(/<MidiKey Value="(\d+)"/g)].map(m => Number(m[1]))).toEqual([36, 39, 42, 46, 49]);
});

test('a drum named like the pattern does not overwrite the whole pattern', async () => {
  const p = demoPattern();
  p.lanes[0].name = 'pattern';
  const names = (await exportFiles(p, all)).files.map(f => f.name.toLowerCase());
  expect(new Set(names).size).toBe(names.length);
});

test('the drum machine is in the names, but never one that does not have the drum', async () => {
  const p = demoPattern(), [kick, clap, closed, open] = p.lanes;
  kick.kit = '707'; clap.kit = '707'; closed.kit = '909'; open.kit = '909'; p.lanes[4].kit = '808';
  p.lanes.push({ name: 'Cowbell', drum: 'cowbell', note: 56, kit: '909', notes: [{ start: 0, length: 60, velocity: 90 }] }, { name: 'My 909 rim', drum: 'rim', note: 37, kit: '909', notes: [{ start: 0, length: 60, velocity: 90 }] });
  const r = await exportFiles(p, all);
  expect(r.files.map(f => f.name)).toEqual(['Kick_707_124bpm.mid', 'Clap_707_124bpm.mid', 'Closed_Hat_909_124bpm.mid', 'Open_Hat_909_124bpm.mid', 'Crash_808_124bpm.mid', 'Cowbell_124bpm.mid', 'My_909_rim_124bpm.mid', 'Pattern_124bpm.mid', 'Pattern_124bpm.als', 'Pattern_124bpm.json']);
  expect(r.remarks.join()).toMatch(/no place for the drum machine/);
  const set = await new Response(r.files[8].stream().pipeThrough(new DecompressionStream('gzip'))).text();
  for (const n of ['Kick 707', 'Closed Hat 909', 'Cowbell']) expect(set).toContain(`Value="${n}"`);
  expect(set).not.toContain('Cowbell 909');
  expect(readPattern(await r.files[9].text())).toEqual(p);
  // The track name inside the MIDI file is the same.
  expect(parseMidi(await bytes(r.files[0])).tracks[0].find(e => e.type === 'trackName')).toMatchObject({ text: 'Kick 707' });
  for (const l of p.lanes) l.kit = '707';
  expect((await exportFiles(p, all)).files.map(f => f.name)).toContain('Pattern_707_124bpm.mid');
});
