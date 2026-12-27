import { generate, lane, recipe, STYLES, type Pattern } from '@pattern-cloner/engine';
import { describe, expect, it } from 'vitest';
import { limit, renderSong, songFrames, type Samples } from '../src/audio/render.ts';
import { KITS, soundsOf } from '../src/kits/kits.ts';
import { clock, loadSong, saveSong, seconds, songFile } from '../src/lib/song.ts';

const RATE = 48000, samples: Samples = {};
/** Every sound is one second of a constant, so that it is easy to see who plays when. */
for (const k of KITS) for (const d of soundsOf(k)) samples[`${k}/${d}`] = { x: new Float32Array(RATE).fill(1), scale: d === 'openHat' ? 0.5 : 0.25 };
const one = (drum: 'kick' | 'openHat' | 'closedHat', start: number, bars = 1): Pattern => ({ name: 'P', bpm: 120, bars, lanes: [{ ...lane(drum, [{ start, length: 240, velocity: 127 }]), kit: '909' }] });

describe('the sound of a song', () => {
  it('puts parts one after the other, at one tempo, in whole bars', () => {
    const x = renderSong([{ pattern: one('kick', 0), bars: 2 }, { pattern: { ...one('kick', 960), bpm: 90 }, bars: 1 }], 120, samples, '909', RATE);
    expect(x.length).toBe(3 * 2 * RATE);
    const starts = [...x.keys()].filter(i => Math.abs(x[i]) > 0.1 && !(Math.abs(x[i - 1] ?? 0) > 0.1));
    expect(starts).toEqual([0, 2 * RATE, 4.5 * RATE]);
  });
  it('cuts a pattern that does not fit a whole number of times', () => {
    const x = renderSong([{ pattern: one('kick', 3840, 2), bars: 3 }], 120, samples, '909', RATE);
    expect(x[2 * RATE + 10]).toBeGreaterThan(0.1);
    expect(Math.max(...x.slice(4 * RATE))).toBe(0);
  });
  it('lets hats cut each other off, across parts too, but not a kick', () => {
    const next = one('closedHat', 0), x = renderSong([{ pattern: one('openHat', 2880), bars: 1 }, { pattern: next, bars: 1 }], 120, samples, '909', RATE), k = renderSong([{ pattern: one('kick', 2880), bars: 1 }, { pattern: next, bars: 1 }], 120, samples, '909', RATE);
    expect(x[2 * RATE - 10]).toBeCloseTo(0.35, 2);
    expect(x[2 * RATE + 2000]).toBeCloseTo(0.175, 2);
    expect(k[2 * RATE + 2000]).toBeCloseTo(0.35, 2);
  });
  it('never distorts, and ends in silence at the bar line', () => {
    for (const style of ['trap', 'deep-house', 'neurofunk'].filter(s => s in STYLES) as (keyof typeof STYLES)[]) {
      const pattern = generate({ ...recipe(style), density: 1, bars: 4 }, STYLES[style].bpm), x = renderSong([{ pattern, bars: 8 }], pattern.bpm, samples, '808', RATE);
      expect(x.length).toBe(songFrames(8, pattern.bpm, RATE));
      expect(x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)).toBeLessThanOrEqual(0.8901);
      expect(Math.abs(x[x.length - 1])).toBeLessThan(0.01);
    }
  });
  it('limits before the peak and recovers after it', () => {
    const x = new Float32Array(RATE).fill(0.5); x[10000] = 2; limit(x, 0.8, RATE);
    expect(x[10000]).toBeCloseTo(0.8, 5); expect(x[9000]).toBeCloseTo(0.5, 5); expect(x[40000]).toBeCloseTo(0.5, 2);
  });
  it('says so when a sound is missing', () => { expect(() => renderSong([{ pattern: one('kick', 0), bars: 1 }], 120, {}, '909', RATE)).toThrow('909'); });
});

describe('a song', () => {
  const store = () => { const m: Record<string, string> = {}; return { getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => { m[k] = v; } }; };
  it('starts with what is in the grid', () => { expect(loadSong(store(), 'a', () => true)).toEqual({ steps: [{ id: 'a', bars: 64 }], bpm: null }); expect(loadSong(store(), 'a', () => false).steps).toEqual([]); });
  it('remembers several parts and drops what is gone', () => {
    const s = store(), song = { steps: [{ id: 'a', bars: 16 }, { id: 'x', bars: 8 }, { id: 'b', bars: 32 }], bpm: 133 };
    saveSong(s, song);
    expect(loadSong(s, 'mix', () => true)).toEqual(song);
    expect(loadSong(s, 'mix', id => id !== 'x').steps.map(x => x.id)).toEqual(['a', 'b']);
    expect(loadSong(s, 'mix', id => id === 'mix').steps).toEqual([{ id: 'mix', bars: 64 }]);
  });
  it('has the tempo in its name', () => {
    expect(songFile(['Trap x Ambient 01'], 140)).toBe('Trap_x_Ambient_01_Drums_140bpm.mp3');
    expect(songFile(['Trap', 'Drill', 'Trap'], 142.5)).toBe('Trap_3_parts_Drums_142.5bpm.mp3');
    expect(clock(seconds(88, 140))).toBe('2:31');
  });
});
