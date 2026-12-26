import { demoPattern, readPattern, writePattern, type Pattern } from '@pattern-cloner/engine';
import type { KitId } from '../kits/kits.ts';

const PATTERN = 'pattern-cloner:pattern', SETTINGS = 'pattern-cloner:settings';
export interface Settings { kit: KitId; loop: boolean; step: number; view: number }

export function loadPattern(): Pattern {
  try { const s = localStorage.getItem(PATTERN); if (s) return readPattern(s); } catch { /* start fresh */ }
  return demoPattern();
}
/** False when the device refused. */
export function savePattern(p: Pattern): boolean {
  try { localStorage.setItem(PATTERN, writePattern(p)); return true; } catch { return false; }
}
export function loadSettings(standard: Settings): Settings {
  try { return { ...standard, ...JSON.parse(localStorage.getItem(SETTINGS) ?? '{}') }; } catch { return standard; }
}
export function saveSettings(s: Settings) { try { localStorage.setItem(SETTINGS, JSON.stringify(s)); } catch { /* not important */ } }
