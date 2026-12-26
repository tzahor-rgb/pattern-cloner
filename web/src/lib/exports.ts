import { arrange, fileNames, midiFile, PPQ, writePattern, type Fill, type Part, type Pattern } from '@pattern-cloner/engine';
import { buildLiveSet } from '@pattern-cloner/live-set';
import { exportName, machineOf } from '../kits/kits.ts';
import { crcOf, zip } from './zip.ts';

export interface ExportChoice {
  separate: boolean;
  whole: boolean;
  live: boolean;
  json: boolean;
  separateNote: 'c3' | 'rack';
  liveTracks: 'drums' | 'one';
  fill: Fill;
}
export interface ExportResult { files: File[]; bars: number; remarks: string[] }

const gzip = (text: string) => new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob();

const liveSet = (parts: Part[], bpm: number) => gzip(buildLiveSet({
  bpm, midi: parts.map(p => ({ name: p.name, clips: [{ start: 0, end: p.length / PPQ, notes: p.notes.map(n => ({ ...n, start: n.start / PPQ, length: n.length / PPQ })) }] })),
}));

export async function exportFiles(original: Pattern, c: ExportChoice): Promise<ExportResult> {
  const p = { ...original, lanes: original.lanes.map(l => ({ ...l, name: exportName(l) })) };
  const machines = new Set(p.lanes.filter(l => l.notes.length).flatMap(l => machineOf(l) ?? [])), only = machines.size === 1 ? [...machines][0] : null;
  const drums = arrange(p, { split: true, separateNote: c.separateNote, fill: c.fill }), whole = arrange(p, { split: false, separateNote: c.separateNote, fill: c.fill });
  const names = fileNames([...drums.parts.map(x => x.name), only && !p.name.includes(only) ? `${p.name} ${only}` : p.name], p.bpm, 'mid'), files: File[] = [], remarks = new Set<string>();
  const wholeName = names[names.length - 1];
  const midi = (part: Part, name: string) => files.push(new File([midiFile(part, p.bpm)], name, { type: 'audio/midi' }));
  if (c.separate) { drums.parts.forEach((part, i) => midi(part, names[i])); drums.remarks.forEach(r => remarks.add(r)); }
  if (c.whole) { midi(whole.parts[0], wholeName); whole.remarks.forEach(r => remarks.add(r)); }
  if (c.live) {
    const a = c.liveTracks === 'drums' ? drums : whole;
    files.push(new File([await liveSet(a.parts, p.bpm)], wholeName.replace(/mid$/, 'als'), { type: 'application/octet-stream' }));
    a.remarks.forEach(r => remarks.add(r));
  }
  if (machines.size > 1 && (c.whole || (c.live && c.liveTracks === 'one'))) remarks.add('With all drums in one clip there is no place for the drum machine of each. Separate files and tracks show it.');
  // The pattern file holds the pattern as it is, without repeats.
  if (c.json) files.push(new File([writePattern(original)], wholeName.replace(/mid$/, 'json'), { type: 'application/json' }));
  return { files, bars: drums.bars, remarks: [...remarks] };
}

export async function zipFile(files: File[], name: string): Promise<File> {
  const list = [];
  for (const f of files) list.push({ name: f.name, data: f, crc: await crcOf(f) });
  return new File([zip(list)], name, { type: 'application/zip' });
}
