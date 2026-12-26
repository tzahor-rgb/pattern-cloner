import { readdirSync, readFileSync } from 'node:fs';
import { DRUMS, type Drum } from '@pattern-cloner/engine';
import { expect, test } from 'vitest';
import { KITS, soundFor, soundsOf, velocityGain } from '../src/kits/kits.ts';
import { DRUMS_909, synth909 } from '../src/kits/synth909.ts';

const drums = Object.keys(DRUMS) as Drum[];

test('every drum has a sound in every kit, and a substitute is named', () => {
  for (const kit of KITS) for (const drum of drums) {
    const s = soundFor(kit, { drum, note: DRUMS[drum].note });
    expect(soundsOf(kit)).toContain(s.drum);
    expect(s.instead === null).toBe(soundsOf(kit).includes(drum));
  }
  expect(soundFor('808', { drum: 'ride', note: 51 })).toEqual({ drum: 'crash', instead: 'Cymbal' });
  expect(soundFor('909', { drum: 'cowbell', note: 56 })).toEqual({ drum: 'rim', instead: 'Rim' });
  // Not known what it is: the MIDI note decides, and it shows.
  expect(soundFor('707', { drum: null, note: 35 })).toEqual({ drum: 'kick', instead: 'Kick' });
});

test('the sample files are there, and are plain 16-bit mono WAV', () => {
  for (const kit of ['707', '808'] as const) {
    const dir = new URL(`../public/kits/${kit}/`, import.meta.url);
    expect(readdirSync(dir).sort()).toEqual(soundsOf(kit).map(d => `${d}.wav`).sort());
    for (const d of soundsOf(kit)) { const b = readFileSync(new URL(`${d}.wav`, dir)); expect([b.toString('latin1', 0, 4), b.readUInt16LE(20), b.readUInt16LE(22), b.readUInt16LE(34)]).toEqual(['RIFF', 1, 1, 16]); }
  }
  expect([...DRUMS_909].sort()).toEqual([...soundsOf('909')].sort());
});

test('909: every sound is full level, starts at once and ends in silence', () => {
  for (const d of DRUMS_909) {
    const x = synth909(d, 48000), peak = (from: number, to: number) => x.slice(from * 48000, to * 48000).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    expect(x.every(Number.isFinite)).toBe(true);
    expect(peak(0, 9)).toBeCloseTo(1, 5);
    expect(peak(0, 0.02)).toBeGreaterThan(0.5);
    expect(Math.abs(x[x.length - 1])).toBe(0);
    expect(peak(x.length / 48000 - 0.02, 9)).toBeLessThan(0.05);
  }
});

test('909: low drums are low, hats are high, the open hat is longer', () => {
  /** Zero crossings per second, a rough measure of how high a sound is. */
  const height = (d: typeof DRUMS_909[number], from: number, to: number) => { const x = synth909(d, 48000).slice(from * 48000, to * 48000); let n = 0; for (let i = 1; i < x.length; i++) if (x[i] * x[i - 1] < 0) n++; return n / 2 / (to - from); };
  expect(height('kick', 0.1, 0.3)).toBeGreaterThan(45); expect(height('kick', 0.1, 0.3)).toBeLessThan(60);
  expect(height('lowTom', 0.15, 0.35)).toBeLessThan(height('midTom', 0.15, 0.35));
  expect(height('midTom', 0.15, 0.35)).toBeLessThan(height('highTom', 0.15, 0.35));
  expect(height('closedHat', 0, 0.05)).toBeGreaterThan(5000);
  const energy = (d: 'closedHat' | 'openHat') => synth909(d, 48000).reduce((s, v) => s + v * v, 0);
  expect(energy('openHat')).toBeGreaterThan(4 * energy('closedHat'));
});

test('velocity is clearly audible', () => {
  const db = (a: number, b: number) => 20 * Math.log10(velocityGain(a) / velocityGain(b));
  expect(velocityGain(127)).toBe(1);
  expect(db(127, 64)).toBeGreaterThan(8);
  expect(db(100, 45)).toBeGreaterThan(8);
});
