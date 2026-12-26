import { demoPattern, readPattern, writePattern, type Lane, type Pattern, type Recipe } from '@pattern-cloner/engine';
import type { KitId } from '../kits/kits.ts';
import type { PictureRef } from './pictures.ts';

const PATTERN = 'pattern-cloner:pattern', SETTINGS = 'pattern-cloner:settings', SOURCE = 'pattern-cloner:source', MADE = 'pattern-cloner:made';
/** A pattern with what it was read from. The extra parts stay in this browser and are never exported. */
export interface Work extends Pattern { source?: { pictures: PictureRef[]; read: Lane[] }; /** What the generator made it from. */ made?: Recipe; /** Drums that the generator leaves alone. */ locked?: string[] }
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
export function loadSettings(standard: Settings): Settings {
  try { return { ...standard, ...JSON.parse(localStorage.getItem(SETTINGS) ?? '{}') }; } catch { return standard; }
}
export function saveSettings(s: Settings) { try { localStorage.setItem(SETTINGS, JSON.stringify(s)); } catch { /* not important */ } }
