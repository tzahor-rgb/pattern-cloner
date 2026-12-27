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

/** After how many bars the pattern begins again. Empty bars at the end do not count. Bars 1, 2, 1 have a round of 2, cut short. */
function round(p: Pattern): number {
  const bars: string[] = [], last = Math.max(-1, ...p.lanes.flatMap(l => l.notes.map(n => n.start)));
  for (let b = 0; b <= Math.floor(last / TICKS_PER_BAR); b++) bars.push(JSON.stringify(p.lanes.map(l => l.notes.filter(n => Math.floor(n.start / TICKS_PER_BAR) === b).map(n => [n.start % TICKS_PER_BAR, n.length, n.velocity]).sort((x, y) => x[0] - y[0]))));
  let r = 1;
  while (r < bars.length && bars.some((b, i) => i >= r && b !== bars[i - r])) r++;
  return bars.length ? r : 0;
}

/**
 * Changes the length. A longer pattern is filled by playing on in its own round, so that there is never a hole at the end.
 * Empty bars that were at the end already are filled as well. Returns how many notes no longer fit and were removed.
 */
export function setBars(p: Pattern, bars: number): number {
  let removed = 0;
  if (bars > p.bars) {
    const loop = round(p) * TICKS_PER_BAR, end = bars * TICKS_PER_BAR, filled = (Math.floor(Math.max(-1, ...p.lanes.flatMap(l => l.notes.map(n => n.start))) / TICKS_PER_BAR) + 1) * TICKS_PER_BAR;
    if (loop) for (const l of p.lanes) {
      const once = l.notes.filter(n => n.start < loop);
      for (let at = loop; at < end; at += loop) for (const n of once) if (n.start + at >= filled && n.start + at < end) l.notes.push({ ...n, start: n.start + at });
    }
  }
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
