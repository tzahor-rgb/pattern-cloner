import { problems, readPattern, writePattern, type Lane, type MashSettings, type PartId, type Pattern, type Recipe, type Side } from '@pattern-cloner/engine';
import type { KitId } from '../kits/kits.ts';
import type { PictureRef } from './pictures.ts';

const PATTERN = 'pattern-cloner:pattern', SETTINGS = 'pattern-cloner:settings', SOURCE = 'pattern-cloner:source', MADE = 'pattern-cloner:made';
/** A pattern with what it was read from. The extra parts stay in this browser and are never exported. */
export interface Work extends Pattern { source?: { pictures: PictureRef[]; read: Lane[] }; /** What the generator made it from. */ made?: Recipe; /** Drums that the generator leaves alone. */ locked?: string[] }
/** The places for patterns: two decks, and what was mixed from them. */
export type Slot = Side | 'mix';
/** Everything the app holds. A slot without notes counts as empty. */
export interface Desk extends MashSettings {
  a?: Work;
  b?: Work;
  mix?: Work;
  /** The one that is open in the grid. */
  slot: Slot;
  /** Where a tap put a part first, so that the next tap knows what is left. */
  first?: Partial<Record<PartId, Side>>;
  /** The highest number given to a mix of these names. */
  mixes?: Record<string, number>;
}
export const hasNotes = (p?: Pattern) => !!p?.lanes.some(l => l.notes.length);
export interface Settings { kit: KitId; loop: boolean; step: number; view: number; picture: boolean; recipe: Recipe }

const DESK = 'pattern-cloner:desk', OLD_DECKS = 'pattern-cloner:mash';
const read = (key: string) => { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } };
const good = (w: Work | undefined) => { try { return w && !problems(w).length ? w : undefined; } catch { return undefined; } };

export function loadDesk(): Desk {
  const d = read(DESK) ?? before06();
  const x = Number(d.x);
  return { x: x >= 0 && x <= 1 ? x : 0.5, pins: d.pins ?? {}, seed: d.seed ?? 0, slot: ['a', 'b', 'mix'].includes(d.slot) ? d.slot : 'a', first: d.first, mixes: d.mixes ?? {}, a: good(d.a), b: good(d.b), mix: good(d.mix) };
}
/** Up to 0.6 there was one pattern, and decks that were filled on the way. */
function before06(): Partial<Desk> {
  let now: Work | undefined;
  try { const s = localStorage.getItem(PATTERN); if (s) now = { ...readPattern(s), ...(read(SOURCE) && { source: read(SOURCE) }), ...read(MADE) }; } catch { /* nothing to take over */ }
  const old = read(OLD_DECKS);
  if (!old?.a && !old?.b) return { a: now, slot: 'a' };
  const { a, b, seek, result, ...rest } = old;
  if (result) return { ...rest, a, b, mix: now, slot: 'mix' };
  const held = seek === 'a' ? b : a, same = held && now && writePattern(held) === writePattern(now);
  return same ? { ...rest, a, b, slot: seek === 'a' ? 'b' : 'a' } : { ...rest, a, b, [seek]: now, slot: seek };
}
/** False when the device refused. */
export function saveDesk(d: Desk): boolean { try { localStorage.setItem(DESK, JSON.stringify(d)); return true; } catch { return false; } }
export function loadSettings(standard: Settings): Settings {
  try { return { ...standard, ...JSON.parse(localStorage.getItem(SETTINGS) ?? '{}') }; } catch { return standard; }
}
export function saveSettings(s: Settings) { try { localStorage.setItem(SETTINGS, JSON.stringify(s)); } catch { /* not important */ } }
