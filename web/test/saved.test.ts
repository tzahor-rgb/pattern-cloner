import { demoPattern, generate, recipe } from '@pattern-cloner/engine';
import { expect, test } from 'vitest';
import { Saved } from '../src/lib/saved.ts';
import type { Work } from '../src/lib/store.ts';

const memory = (limit = Infinity) => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { if (v.length > limit) throw new Error('full'); m.set(k, v); } }; };
const trap = (seed: number): Work => ({ ...generate(recipe('trap', 2, seed), 140), made: recipe('trap', 2, seed), locked: ['kick'] });

test('saved patterns come back complete, newest first, with names of their own', () => {
  const store = memory(), s = new Saved(store);
  for (const n of [1, 2, 3]) s.add(trap(n));
  const again = new Saved(store);
  expect(again.list.map(x => x.work.name)).toEqual(['Trap 03', 'Trap 02', 'Trap']);
  expect(again.list[2].work).toEqual(trap(1));
});
test('a saved pattern is a copy, and is found by its notes, not by its name', () => {
  const s = new Saved(memory()), w = trap(1), id = s.add(w)!.id;
  expect(s.find({ ...w, name: 'Other' })?.id).toBe(id);
  w.lanes[0].notes[0].velocity = 1;
  expect(s.find(w)).toBeUndefined();
  expect(s.get(id)!.work.lanes[0].notes[0].velocity).not.toBe(1);
  s.rename(id, '  Dark one '); expect(s.get(id)!.work.name).toBe('Dark one');
  s.rename(id, ' '); expect(s.get(id)!.work.name).toBe('Dark one');
});
test('remove and restore keep the order', () => {
  const s = new Saved(memory()); for (const n of [1, 2, 3]) { s.add(trap(n)); s.list[0].at = n; }
  const middle = s.list[1], before = s.list.map(x => x.id);
  s.remove(middle.id); expect(s.list.length).toBe(2);
  s.restore(middle); expect(s.list.map(x => x.id)).toEqual(before);
});
test('a full device changes nothing and says so', () => {
  const s = new Saved(memory(30000)); let n = 0;
  while (s.add(trap(n)) && n < 200) n++;
  expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(200); expect(s.list.length).toBe(n);
});
test('damaged entries are left out, the rest stays, and nothing is lost for good', () => {
  const store = memory(), s = new Saved(store); s.add(demoPattern());
  const all = JSON.parse(store.m.get('pattern-cloner:saved')!); store.m.set('pattern-cloner:saved', JSON.stringify([{ id: 'x', at: 1, work: { bpm: 'no' } }, ...all]));
  expect(new Saved(store).list.length).toBe(1); expect(store.m.get('pattern-cloner:saved:damaged')).toContain('"x"');
  store.m.set('pattern-cloner:saved', 'broken'); expect(new Saved(store).list).toEqual([]);
});

test('a number that belongs to the style is not taken for a copy', () => {
  const s = new Saved(memory()), d = (n: number): Work => ({ ...generate(recipe('deep140', 2, n), 140) });
  s.add(d(1)); s.add(d(2)); expect(s.list.map(x => x.work.name)).toEqual(['Deep 140 02', 'Deep 140']);
});
