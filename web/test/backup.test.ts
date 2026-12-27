import { blendOf, generate, mash, recipe, STYLES, writePattern, type StyleId } from '@pattern-cloner/engine';
import { expect, test } from 'vitest';
import { backupName, readBackup, writeBackup } from '../src/lib/backup.ts';
import { printOf, Saved } from '../src/lib/saved.ts';
import type { Work } from '../src/lib/store.ts';

const memory = (limit = Infinity) => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { if (v.length > limit) throw new Error('full'); m.set(k, v); } }; };
const make = (id: StyleId, seed: number): Work => { const r = recipe(id, 2, seed); return { ...generate(r, STYLES[id].bpm), made: r, locked: ['kick'] }; };
const mix = (): Work => { const a = make('trap', 1), b = make('ambient', 2), s = { x: 0.5, pins: {}, seed: 0 }, m = mash(a, b, s); return { ...m.pattern, blend: blendOf(a, b, s, m.sides)! }; };
const filled = () => { const s = new Saved(memory()); for (const id of Object.keys(STYLES) as StyleId[]) s.add(make(id, 7)); s.add(mix()); return s; };

test('everything comes back on an empty device, also how it was made', () => {
  const s = filled(), t = new Saved(memory()), r = readBackup(writeBackup(s.list));
  expect(r.broken).toBe(0); expect(t.merge(r.list)).toMatchObject({ already: 0 });
  const byId = (x: Saved) => [...x.list].sort((a, b) => a.id.localeCompare(b.id));
  expect(byId(t)).toEqual(byId(s)); expect(t.list.some(x => x.work.blend)).toBe(true);
});
test('restoring twice adds nothing, and never changes what is there', () => {
  const s = filled(), text = writeBackup(s.list), before = JSON.stringify(s.list);
  expect(s.merge(readBackup(text).list)).toEqual({ added: [], already: 25 }); expect(JSON.stringify(s.list)).toBe(before);
  s.rename(s.list[0].id, 'My name'); s.remove(s.list[3].id); s.add({ ...make('trap', 99), name: 'Acid' });
  const n = s.list.length, r = s.merge(readBackup(text).list)!;
  expect(r.added.length).toBe(1); expect(s.list.length).toBe(n + 1); expect(s.list.some(x => x.work.name === 'My name')).toBe(true);
  expect(new Set(s.list.map(x => x.id)).size).toBe(n + 1);
  s.removeAll(r.added); expect(s.list.length).toBe(n);
});
test('equal names with other notes get a number', () => {
  const a = new Saved(memory()), b = new Saved(memory()); a.add(make('trap', 1)); b.add(make('trap', 2));
  a.merge(readBackup(writeBackup(b.list)).list); expect(a.list.map(x => x.work.name).sort()).toEqual(['Trap', 'Trap 02']);
});
test('a full device refuses the whole backup and keeps what it had', () => {
  const store = memory(9000), t = new Saved(store); t.add(make('trap', 5)); const before = store.getItem('pattern-cloner:saved');
  expect(t.merge(filled().list)).toBe(null); expect(t.list.length).toBe(1); expect(store.getItem('pattern-cloner:saved')).toBe(before);
});
test('damaged and foreign files', () => {
  const s = filled(), d = JSON.parse(writeBackup(s.list));
  d.saved[0].work.bpm = 'x'; d.saved[1].work.lanes = null; d.saved[2] = null; d.saved[3].work.made.style = 'polka'; d.saved[4].work.made.density = 9; d.saved[5].id = '"><img>';
  const r = readBackup(JSON.stringify(d)); expect(r.broken).toBe(3); expect(r.list[0].work.made).toBeUndefined(); expect(r.list[1].work.made).toBeUndefined(); expect(r.list[2].id).toBe('');
  expect(printOf(r.list[0].work)).toBe(printOf(s.list[3].work));
  for (const t of ['', '{}', 'null', '[]', '{"format":"pattern-cloner-backup","version":1}', 'hello']) expect(() => readBackup(t)).toThrow();
  expect(() => readBackup(JSON.stringify({ ...d, version: 2 }))).toThrow(/newer/);
  expect(readBackup(writePattern(make('acid', 1))).list[0].work.name).toBe('Acid');
});
test('counts what is in no backup, and names the file', () => {
  const store = memory(), s = new Saved(store); s.add(make('trap', 1)); expect(s.exposed).toBe(1);
  s.backedUp(s.list); expect(s.exposed).toBe(0); s.add(make('trap', 2)); expect(new Saved(store).exposed).toBe(1);
  expect(backupName(14, new Date(2026, 0, 5))).toBe('Pattern_Cloner_backup_2026-01-05_14_patterns.json');
});
