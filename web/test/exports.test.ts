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
