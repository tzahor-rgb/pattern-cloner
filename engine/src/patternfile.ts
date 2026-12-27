import { DRUMS, MACHINES, type Drum } from './drums.ts';
import { PPQ, problems, type Note, type Pattern } from './pattern.ts';

/** The pattern file is described in docs/pattern-file.md. Raise the version when older readers would misread a file. */
export const FORMAT = 'pattern-cloner', VERSION = 1;
/** The format of a file with all saved patterns. The app reads it, not this file. */
export const BACKUP = 'pattern-cloner-backup';

export const writePattern = (p: Pattern) => JSON.stringify({
  format: FORMAT, version: VERSION, name: p.name, bpm: p.bpm, timeSignature: [4, 4], bars: p.bars, ticksPerBeat: PPQ,
  lanes: p.lanes.map(l => ({
    name: l.name, drum: l.drum, note: l.note, ...(l.kit && { kit: l.kit }),
    notes: l.notes.map(({ start, length, velocity, velocityEstimated, uncertain }) => ({ start, length, velocity, ...(velocityEstimated && { velocityEstimated }), ...(uncertain && { uncertain }) })),
  })),
}, null, 1);

/** Reads a pattern file and checks it. The error says what is wrong. */
export function readPattern(json: string): Pattern {
  let d: any;
  try { d = JSON.parse(json); } catch { throw new Error('this is not a pattern file'); }
  if (d?.format === BACKUP) throw new Error('this is a backup of many patterns. Open it with Restore in the Saved list');
  if (d?.format !== FORMAT) throw new Error('this is not a pattern file');
  if (d.version !== VERSION) throw new Error(`this pattern file has version ${d.version}, but only version ${VERSION} can be read`);
  if (d.timeSignature?.[0] !== 4 || d.timeSignature?.[1] !== 4) throw new Error('only 4/4 is supported');
  if (d.ticksPerBeat !== PPQ) throw new Error(`ticksPerBeat must be ${PPQ}`);
  if (!Array.isArray(d.lanes) || d.lanes.some((l: any) => !Array.isArray(l?.notes))) throw new Error('the pattern file is damaged');
  const p: Pattern = {
    name: String(d.name ?? 'Pattern'), bpm: d.bpm, bars: d.bars,
    lanes: d.lanes.map((l: any) => ({
      name: String(l.name ?? ''), drum: Object.hasOwn(DRUMS, l.drum ?? '') ? l.drum as Drum : null, note: l.note, ...(MACHINES.includes(l.kit) && { kit: l.kit }),
      notes: l.notes.map((n: any): Note => ({ start: n?.start, length: n?.length, velocity: n?.velocity, ...(n?.velocityEstimated && { velocityEstimated: true }), ...(n?.uncertain && { uncertain: String(n.uncertain) }) })),
    })),
  };
  const wrong = problems(p);
  if (wrong.length) throw new Error(wrong[0]);
  return p;
}
