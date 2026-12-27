import { BACKUP, problems, readPattern, STYLES, writePattern, type Blend, type Made, type Recipe } from '@pattern-cloner/engine';
import type { SavedPattern } from './saved.ts';
import type { Work } from './store.ts';

const VERSION = 1;
export const writeBackup = (list: SavedPattern[]) => JSON.stringify({ format: BACKUP, version: VERSION, saved: list });
/** "Pattern_Cloner_backup_2026-12-27_14_patterns.json", with the date on this device. */
export function backupName(count: number, d = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `Pattern_Cloner_backup_${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${count}_${count === 1 ? 'pattern' : 'patterns'}.json`;
}

const number = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x), share = (x: unknown) => number(x) && x >= 0 && x <= 1;
const recipe = (r: any): r is Recipe => !!r && Object.hasOwn(STYLES, r.style) && share(r.density) && share(r.complexity) && share(r.human) && number(r.swing) && r.swing >= 50 && r.swing <= 75 && number(r.seed) && number(r.bars) && Array.isArray(r.variations) && r.variations.every(number);
const blend = (b: any, depth = 0): b is Blend => !!b && depth < 20 && share(b.x) && number(b.seed) && !!b.pins && typeof b.pins === 'object' && Array.isArray(b.variations) && b.variations.every(number) && [b.a, b.b].every(m => part(m, depth + 1));
const part = (m: any, depth: number): m is Made => {
  try { return !problems(m).length && m.lanes.every((l: any) => typeof l.name === 'string') && (m.made === undefined || recipe(m.made)) && (m.blend === undefined || blend(m.blend, depth)) && (m.locked === undefined || Array.isArray(m.locked)); } catch { return false; }
};
/** Takes over only what is understood. How a pattern was made is left out when it cannot be used, the notes stay. */
function work(w: any): Work {
  const p: Work = readPattern(writePattern(w));
  if (recipe(w.made)) p.made = w.made;
  if (blend(w.blend)) p.blend = w.blend;
  if (Array.isArray(w.locked)) p.locked = w.locked.filter((x: unknown) => typeof x === 'string');
  return p;
}

/** Reads a backup, or the file of a single pattern. `broken` counts patterns that cannot be read. */
export function readBackup(text: string): { list: SavedPattern[]; broken: number } {
  let d: any;
  try { d = JSON.parse(text); } catch { throw new Error('this is not a backup file'); }
  if (d?.format !== BACKUP) {
    try { return { list: [{ id: '', at: Date.now(), work: readPattern(text) }], broken: 0 }; } catch { throw new Error('this is not a backup file'); }
  }
  if (!(d.version <= VERSION)) throw new Error('this backup is from a newer version of the app');
  if (!Array.isArray(d.saved)) throw new Error('the backup is damaged');
  const list: SavedPattern[] = [];
  for (const s of d.saved) try { list.push({ id: typeof s.id === 'string' && /^[a-z0-9]+$/.test(s.id) ? s.id : '', at: number(s.at) ? s.at : Date.now(), work: work(s.work) }); } catch { /* counted below */ }
  return { list, broken: d.saved.length - list.length };
}
