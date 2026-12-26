import { demoPattern, readPattern, writePattern, type Lane, type Pattern } from '@pattern-cloner/engine';
import type { KitId } from '../kits/kits.ts';
import type { PictureRef } from './pictures.ts';

const PATTERN = 'pattern-cloner:pattern', SETTINGS = 'pattern-cloner:settings', SOURCE = 'pattern-cloner:source';
/** A pattern with what it was read from. The extra parts stay in this browser and are never exported. */
export interface Work extends Pattern { source?: { pictures: PictureRef[]; read: Lane[] } }
export interface Settings { kit: KitId; loop: boolean; step: number; view: number; picture: boolean }

export function loadPattern(): Work {
  try {
    const s = localStorage.getItem(PATTERN);
    if (s) { const p: Work = readPattern(s), from = localStorage.getItem(SOURCE); if (from) p.source = JSON.parse(from); return p; }
  } catch { /* start fresh */ }
  return demoPattern();
}
/** False when the device refused. */
export function savePattern(p: Work): boolean {
  try { if (p.source) localStorage.setItem(SOURCE, JSON.stringify(p.source)); else localStorage.removeItem(SOURCE); localStorage.setItem(PATTERN, writePattern(p)); return true; } catch { return false; }
}
export function loadSettings(standard: Settings): Settings {
  try { return { ...standard, ...JSON.parse(localStorage.getItem(SETTINGS) ?? '{}') }; } catch { return standard; }
}
export function saveSettings(s: Settings) { try { localStorage.setItem(SETTINGS, JSON.stringify(s)); } catch { /* not important */ } }
