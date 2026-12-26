import { PPQ, TICKS_PER_BAR, type Lane, type Note, type Pattern } from '@pattern-cloner/engine';

export interface Hit { lane: Lane; note: Note; time: number }
interface Stretch { time: number; tick: number; perTick: number }

/**
 * Decides which notes sound when. It looks at the pattern anew each time, so notes, tempo and length can change while it runs:
 * everything up to the last `advance` is settled, everything after follows the change.
 */
export class Sequencer {
  private time = 0;
  private tick = 0;
  private past: Stretch[] = [];
  ended = false;

  start(time: number, tick = 0) { this.time = time; this.tick = tick; this.past = []; this.ended = false; }

  /** Notes that begin before `until`, in seconds of audio time. */
  advance(until: number, p: Pattern, loop: boolean): Hit[] {
    const out: Hit[] = [], length = p.bars * TICKS_PER_BAR, perTick = 60 / p.bpm / PPQ;
    if (this.tick >= length) this.tick %= length;
    while (!this.ended && this.time < until) {
      const from = this.tick, reach = from + (until - this.time) / perTick, to = Math.min(length, reach);
      this.past.push({ time: this.time, tick: from, perTick });
      for (const lane of p.lanes) for (const note of lane.notes) if (note.start >= from && note.start < to) out.push({ lane, note, time: this.time + (note.start - from) * perTick });
      if (reach < length) { this.time = until; this.tick = to; break; }
      this.time += (length - from) * perTick;
      this.tick = 0;
      if (!loop) this.ended = true;
    }
    if (this.past.length > 400) this.past.splice(0, 200);
    return out;
  }

  /** When the last bar has passed. Only means something once `ended`. */
  get endTime() { return this.time; }

  /** Where the pattern is at a moment, in ticks. */
  tickAt(time: number): number {
    for (let i = this.past.length - 1; i >= 0; i--) if (this.past[i].time <= time) return this.past[i].tick + (time - this.past[i].time) / this.past[i].perTick;
    return this.past[0]?.tick ?? 0;
  }
}
