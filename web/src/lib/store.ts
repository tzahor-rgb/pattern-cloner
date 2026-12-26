import { demoPattern, problems, readPattern, writePattern, type Lane, type MashSettings, type PartId, type Pattern, type Recipe, type Side } from '@pattern-cloner/engine';
import type { KitId } from '../kits/kits.ts';
import type { PictureRef } from './pictures.ts';

const PATTERN = 'pattern-cloner:pattern', SETTINGS = 'pattern-cloner:settings', SOURCE = 'pattern-cloner:source', MADE = 'pattern-cloner:made';
/** A pattern with what it was read from. The extra parts stay in this browser and are never exported. */
export interface Work extends Pattern { source?: { pictures: PictureRef[]; read: Lane[] }; /** What the generator made it from. */ made?: Recipe; /** Drums that the generator leaves alone. */ locked?: string[] }
/** The two decks. Kept on the device, because looking for the second pattern can take a while. */
export interface MashState extends MashSettings {
  a?: Work;
  b?: Work;
  /** The deck that the pattern in the grid will go to. */
  seek: Side;
  /** Where a tap put a part first, so that the next tap knows what is left. */
  first?: Partial<Record<PartId, Side>>;
  /** The mix as it was fixed. While the grid still shows it, the decks can be opened again. */
  result?: string;
}
export interface Settings { kit: KitId; loop: boolean; step: number; view: number; picture: boolean; recipe: Recipe }

export function loadPattern(): Work {
  try {
    const s = localStorage.getItem(PATTERN);
    if (s) { const p: Work = readPattern(s), from = localStorage.getItem(SOURCE); if (from) p.source = JSON.parse(from); const made = localStorage.getItem(MADE); if (made) Object.assign(p, JSON.parse(made)); return p; }
  } catch { /* start fresh */ }
  return demoPattern();
}
/** False when the device refused. */
export function savePattern(p: Work): boolean {
  try { if (p.source) localStorage.setItem(SOURCE, JSON.stringify(p.source)); else localStorage.removeItem(SOURCE); localStorage.setItem(MADE, JSON.stringify({ made: p.made, locked: p.locked })); localStorage.setItem(PATTERN, writePattern(p)); return true; } catch { return false; }
}
const MASH = 'pattern-cloner:mash';
export const emptyMash = (): MashState => ({ x: 0.5, pins: {}, seed: 0, seek: 'a' });
export function loadMash(): MashState {
  try {
    const m: MashState = { ...emptyMash(), ...JSON.parse(localStorage.getItem(MASH) ?? '{}') };
    if ([m.a, m.b].every(w => !w || !problems(w).length) && m.x >= 0 && m.x <= 1) return m;
  } catch { /* start fresh */ }
  return emptyMash();
}
export function saveMash(m: MashState): boolean { try { localStorage.setItem(MASH, JSON.stringify(m)); return true; } catch { return false; } }
export function loadSettings(standard: Settings): Settings {
  try { return { ...standard, ...JSON.parse(localStorage.getItem(SETTINGS) ?? '{}') }; } catch { return standard; }
}
export function saveSettings(s: Settings) { try { localStorage.setItem(SETTINGS, JSON.stringify(s)); } catch { /* not important */ } }
