import { DRUMS, type Drum, type Machine } from './drums.ts';

/** Ticks per beat (quarter note). Whole numbers, so that a note keeps its exact place in every file. At 120 BPM a tick is half a millisecond. */
export const PPQ = 960;
export const TICKS_PER_BAR = PPQ * 4;

export interface Note {
  /** Ticks from the start of the pattern. Not rounded to the grid. */
  start: number;
  /** Ticks. */
  length: number;
  /** 1 to 127. */
  velocity: number;
  /** The velocity was not visible, but estimated. */
  velocityEstimated?: boolean;
  /** Why this note may be wrong. Absent on notes that are certain or confirmed. */
  uncertain?: string;
}

export interface Lane {
  name: string;
  /** Null when the kind of drum is not known. */
  drum: Drum | null;
  /** MIDI note in a Drum Rack. */
  note: number;
  /** The machine it is heard with. */
  kit?: Machine;
  notes: Note[];
}

/** Always 4/4. */
export interface Pattern {
  name: string;
  bpm: number;
  bars: number;
  lanes: Lane[];
}

export const MIN_BPM = 20, MAX_BPM = 300, MAX_BARS = 64;

export const lane = (drum: Drum, notes: Note[], name: string = DRUMS[drum].name): Lane => ({ name, drum, note: DRUMS[drum].note, notes });

const whole = (n: unknown, from: number, to: number) => Number.isInteger(n) && (n as number) >= from && (n as number) <= to;

/** What is wrong with a pattern, or nothing. */
export function problems(p: Pattern): string[] {
  const out: string[] = [];
  if (!(Number.isFinite(p.bpm) && p.bpm >= MIN_BPM && p.bpm <= MAX_BPM)) out.push(`BPM must be from ${MIN_BPM} to ${MAX_BPM}`);
  if (!whole(p.bars, 1, MAX_BARS)) return [...out, `the number of bars must be a whole number from 1 to ${MAX_BARS}`];
  const end = p.bars * TICKS_PER_BAR;
  p.lanes.forEach((l, i) => {
    const where = `lane ${i + 1} (${l.name})`;
    if (!whole(l.note, 0, 127)) out.push(`${where}: the MIDI note must be from 0 to 127`);
    l.notes.forEach((n, k) => {
      if (!whole(n.start, 0, end - 1)) out.push(`${where}, note ${k + 1}: starts outside the pattern`);
      if (!whole(n.length, 1, Number.MAX_SAFE_INTEGER)) out.push(`${where}, note ${k + 1}: has no length`);
      if (!whole(n.velocity, 1, 127)) out.push(`${where}, note ${k + 1}: velocity must be from 1 to 127`);
    });
  });
  return out;
}
