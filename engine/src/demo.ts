import { lane, PPQ, type Note, type Pattern } from './pattern.ts';

const S = PPQ / 4;
/** Sixteenth step (from 0), velocity, ticks late. */
const at = (step: number, velocity: number, late = 0, length = S / 2): Note => ({ start: step * S + late, length, velocity });

/** Two bars to try an export with: swing, a late clap, soft and loud hits, and drums that are silent at the end. */
export const demoPattern = (): Pattern => ({
  name: 'Pattern', bpm: 124, bars: 2,
  lanes: [
    lane('kick', [at(0, 120), at(4, 112), at(8, 120), at(12, 112), at(16, 120), at(20, 112), at(24, 120), at(27, 70), at(28, 112)]),
    // The clap in bar 2, beat 2 is 30 ticks late.
    lane('clap', [at(4, 100), at(12, 100), at(20, 100, 30), at(28, 100)]),
    // Every second sixteenth is 60 ticks late: 62.5 % swing.
    lane('closedHat', Array.from({ length: 32 }, (_, i) => at(i, [100, 45, 80, 60][i % 4], i % 2 ? 60 : 0))),
    lane('openHat', [at(2, 90, 0, S), at(6, 90, 0, S), at(10, 90, 0, S), at(14, 90, 0, S)]),
    lane('crash', [at(0, 127, 0, PPQ)]),
  ],
});
