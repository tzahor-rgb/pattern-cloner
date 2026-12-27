import { fileStem } from '@pattern-cloner/engine';
import type { Work } from './store.ts';

/** A pattern that can be a part of a song: a deck or a saved one. */
export interface Choice { id: string; tag: string; work: Work }
export interface Step { id: string; bars: number }
/** Without a tempo of its own a song goes at the tempo of its first part. */
export interface Song { steps: Step[]; bpm: number | null }

export const LENGTHS = [1, 2, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128];
export const MOST_BARS = 128, MOST_SECONDS = 300;
const KEY = 'pattern-cloner:song';

export const letter = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : String(i + 1));
export const seconds = (bars: number, bpm: number) => (bars * 240) / bpm;
export const clock = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;

/** What was put together last. A single pattern is not worth remembering: then the one in the grid is what is meant. */
export function loadSong(storage: Pick<Storage, 'getItem'>, open: string, has: (id: string) => boolean): Song {
  try {
    const s: Song = JSON.parse(storage.getItem(KEY) ?? 'null'), steps = s.steps.filter(x => has(x.id) && LENGTHS.includes(x.bars));
    if (steps.length > 1) return { steps, bpm: typeof s.bpm === 'number' && s.bpm > 0 ? s.bpm : null };
  } catch { /* nothing there */ }
  return { steps: has(open) ? [{ id: open, bars: 64 }] : [], bpm: null };
}
export function saveSong(storage: Pick<Storage, 'setItem'>, s: Song) { try { storage.setItem(KEY, JSON.stringify(s)); } catch { /* only a convenience */ } }

/** "Drums" and the tempo are in the name, so that other apps know what it is. */
export const songFile = (names: string[], bpm: number) => `${fileStem(`${names[0]}${names.length > 1 ? ` ${names.length} parts` : ''} Drums`, bpm)}.mp3`;
