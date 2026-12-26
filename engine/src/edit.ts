import { TICKS_PER_BAR, type Note, type Pattern } from './pattern.ts';

/** Notes of one lane may not begin at the same tick. */
export const isFree = (notes: Note[], start: number, except?: Note) => !notes.some(n => n !== except && n.start === start);

/** The note that belongs to a tap: the nearest one that starts within half a step of the tapped cell. */
export function noteAt(notes: Note[], tick: number, step: number, end = Infinity): Note | null {
  const cell = Math.floor(tick / step) * step;
  let best: Note | null = null;
  for (const n of notes) {
    // A note that is a little early or late still belongs to its step.
    const own = Math.round(n.start / step) * step;
    if ((own >= end ? end - step : own) !== cell && !(tick >= n.start && tick < n.start + n.length)) continue;
    if (!best || Math.abs(n.start - tick) < Math.abs(best.start - tick)) best = n;
  }
  return best;
}

export interface QuantizeResult { moved: number; joined: number; wrapped: number }

/**
 * Moves notes towards the nearest step, by `strength` from 0 to 1. Changes the notes in place.
 * Two notes that land on the same tick become one with the higher velocity. A note that lands on the end of the pattern goes to its start.
 */
export function quantize(p: Pattern, step: number, strength = 1): QuantizeResult {
  const end = p.bars * TICKS_PER_BAR, r = { moved: 0, joined: 0, wrapped: 0 };
  for (const lane of p.lanes) {
    const kept = new Map<number, Note>();
    for (const n of lane.notes) {
      let start = Math.round(n.start + (Math.round(n.start / step) * step - n.start) * strength);
      if (start >= end) { start -= end; r.wrapped++; }
      if (start !== n.start) r.moved++;
      n.start = start;
      const same = kept.get(start);
      if (same) { r.joined++; if (n.velocity > same.velocity) kept.set(start, n); } else kept.set(start, n);
    }
    lane.notes = [...kept.values()].sort((a, b) => a.start - b.start);
  }
  return r;
}

/** Changes the length. Returns how many notes no longer fit and were removed. */
export function setBars(p: Pattern, bars: number): number {
  let removed = 0;
  p.bars = bars;
  for (const l of p.lanes) { const kept = l.notes.filter(n => n.start < bars * TICKS_PER_BAR); removed += l.notes.length - kept.length; l.notes = kept; }
  return removed;
}

/** Twice as long, with a copy of everything. */
export function double(p: Pattern) {
  const by = p.bars * TICKS_PER_BAR;
  p.bars *= 2;
  for (const l of p.lanes) l.notes.push(...l.notes.map(n => ({ ...n, start: n.start + by })));
}
