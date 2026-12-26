import { C3 } from './drums.ts';
import { problems, TICKS_PER_BAR, type Note, type Pattern } from './pattern.ts';

export interface MidiNote { pitch: number; start: number; length: number; velocity: number }
/** What goes into one clip or one MIDI file. Every part of an export has the same length, in ticks. */
export interface Part { name: string; notes: MidiNote[]; length: number }

/** Lengths to fill, in bars. Null keeps the pattern as it is. */
export type Fill = 4 | 8 | 16 | 32 | null;
export const FILLS = [4, 8, 16, 32] as const;

export interface ArrangeOptions {
  /** One part per drum, or all drums in one. */
  split: boolean;
  /** For separate drums only: the note in a Drum Rack, or C3 for a sample in Simpler. The whole pattern always uses Drum Rack notes. */
  separateNote: 'c3' | 'rack';
  fill: Fill;
}

export interface Arranged {
  bars: number;
  parts: Part[];
  /** What the listener should know: a repeat that was cut, notes that were joined. */
  remarks: string[];
}

/** Two hits of one pitch cannot sound at once in a clip. The earlier one ends where the next begins; of two at the same time the louder one stays. */
function untangle(notes: MidiNote[]): { notes: MidiNote[]; dropped: number } {
  const out: MidiNote[] = [], last = new Map<number, MidiNote>();
  let dropped = 0;
  for (const n of [...notes].sort((a, b) => a.start - b.start || a.pitch - b.pitch)) {
    const before = last.get(n.pitch);
    if (before?.start === n.start) {
      dropped++;
      before.velocity = Math.max(before.velocity, n.velocity);
      before.length = Math.max(before.length, n.length);
      continue;
    }
    if (before) before.length = Math.min(before.length, n.start - before.start);
    const copy = { ...n };
    out.push(copy);
    last.set(n.pitch, copy);
  }
  return { notes: out, dropped };
}

/** Repeats the pattern and splits it into the parts of an export. Timing is never rounded. */
export function arrange(p: Pattern, o: ArrangeOptions): Arranged {
  const wrong = problems(p);
  if (wrong.length) throw new Error(wrong[0]);
  const bars = o.fill ?? p.bars, end = bars * TICKS_PER_BAR, loop = p.bars * TICKS_PER_BAR, remarks: string[] = [];
  if (bars < p.bars) remarks.push(`Only the first ${bars} of ${p.bars} bars fit.`);
  else if (bars % p.bars) remarks.push(`${p.bars} bars do not divide into ${bars}, so the last repeat is cut short.`);

  const place = (notes: Note[], pitch: number): MidiNote[] => {
    const out: MidiNote[] = [];
    for (let at = 0; at < end; at += loop) for (const n of notes) {
      const start = at + n.start;
      if (start < end) out.push({ pitch, start, length: Math.min(n.length, end - start), velocity: n.velocity });
    }
    return out;
  };
  const used = p.lanes.filter(l => l.notes.length);
  const raw = o.split
    ? used.map(l => ({ name: l.name, notes: place(l.notes, o.separateNote === 'c3' ? C3 : l.note) }))
    : [{ name: p.name, notes: used.flatMap(l => place(l.notes, l.note)) }];
  const parts = raw.map(r => {
    const { notes, dropped } = untangle(r.notes);
    if (dropped) remarks.push(`${r.name}: ${dropped} ${dropped === 1 ? 'note was' : 'notes were'} joined with another on the same MIDI note at the same time.`);
    return { name: r.name, notes, length: end };
  });
  const empty = p.lanes.filter(l => !l.notes.length).map(l => l.name);
  if (o.split && empty.length) remarks.push(`Left out, no notes: ${empty.join(', ')}.`);
  return { bars, parts, remarks };
}

const clean = (s: string) => s.normalize('NFC').replace(/[\u0000-\u001f\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|\.+$/g, '').slice(0, 80) || 'Pattern';

/** "Closed Hat" at 124 becomes "Closed_Hat_124bpm". */
export const fileStem = (name: string, bpm: number) => `${clean(name).replace(/ /g, '_')}_${Math.round(bpm * 100) / 100}bpm`;

/** One file name for each part. Names that repeat get a number. Case does not count, as on a Mac. */
export function fileNames(names: string[], bpm: number, extension: string): string[] {
  const taken = new Set<string>();
  return names.map(name => {
    let stem = fileStem(name, bpm);
    for (let i = 2; taken.has(stem.toLowerCase()); i++) stem = fileStem(`${clean(name)} ${i}`, bpm);
    taken.add(stem.toLowerCase());
    return `${stem}.${extension}`;
  });
}
