import { problems } from '@pattern-cloner/engine';
import type { Work } from './store.ts';

export interface SavedPattern { id: string; /** When it was saved, in milliseconds. */ at: number; work: Work }
const KEY = 'pattern-cloner:saved', BACKED = 'pattern-cloner:backed-up';
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** What makes two patterns the same to the ear and in an export. The name does not count. */
export const printOf = (w: Work) => JSON.stringify([w.bpm, w.bars, w.lanes.filter(l => l.notes.length).map(l => [l.drum, l.note, l.kit, l.notes.map(n => [n.start, n.length, n.velocity])])]);

/** The patterns the user keeps, newest first. Every change is written at once, and taken back when the device refuses. */
export class Saved {
  list: SavedPattern[] = [];
  private readonly prints = new Map<string, string>();
  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'>) {
    try {
      const all: SavedPattern[] = JSON.parse(storage.getItem(KEY) ?? '[]');
      this.list = all.filter(s => { try { return !!s.id && !problems(s.work).length; } catch { return false; } });
      // Never write over something that could not be read.
      if (this.list.length !== all.length) storage.setItem(`${KEY}:damaged`, JSON.stringify(all));
    } catch { try { const raw = storage.getItem(KEY); if (raw) storage.setItem(`${KEY}:damaged`, raw); } catch { /* no storage at all */ } }
  }

  /** The saved pattern with the same notes, if there is one. */
  find(w: Work) { const p = printOf(w); return this.list.find(s => this.print(s) === p); }
  get(id: string) { return this.list.find(s => s.id === id); }
  /** A copy, so that later changes in the grid do not touch it. Null when the device refused. */
  add(w: Work): SavedPattern | null {
    const { source: _, ...rest } = w, s: SavedPattern = { id: newId(), at: Date.now(), work: structuredClone({ ...rest, name: this.free(w.name) }) };
    return this.write([s, ...this.list]) ? s : null;
  }
  remove(id: string) { return this.write(this.list.filter(s => s.id !== id)); }
  /** Puts a removed one back where it was. */
  restore(s: SavedPattern) { return this.write([...this.list, s].sort((a, b) => b.at - a.at)); }
  rename(id: string, name: string) {
    const clean = name.trim().slice(0, 60);
    return !clean || this.write(this.list.map(s => (s.id === id ? { ...s, work: { ...s.work, name: clean } } : s)));
  }

  /** Adds what is not here yet, all or nothing. Never changes or removes what is here. Null when the device refused. */
  merge(from: SavedPattern[]): { added: SavedPattern[]; already: number } | null {
    const prints = new Set(this.list.map(s => this.print(s))), ids = new Set(this.list.map(s => s.id)), names = new Set(this.list.map(s => s.work.name)), added: SavedPattern[] = [];
    // From the oldest, so that numbers of equal names go up with time.
    for (const s of [...from].sort((a, b) => a.at - b.at)) {
      const p = printOf(s.work);
      if (prints.has(p)) continue;
      const next: SavedPattern = structuredClone({ id: s.id && !ids.has(s.id) ? s.id : newId(), at: s.at, work: { ...s.work, name: this.free(s.work.name, names) } });
      prints.add(p); ids.add(next.id); names.add(next.work.name); added.push(next);
    }
    return !added.length || this.write([...this.list, ...added].sort((a, b) => b.at - a.at)) ? { added, already: from.length - added.length } : null;
  }
  removeAll(gone: SavedPattern[]) { const ids = new Set(gone.map(s => s.id)); return this.write(this.list.filter(s => !ids.has(s.id))); }
  /** Remembers which patterns a backup file holds. */
  backedUp(list: SavedPattern[]) { try { this.storage.setItem(BACKED, JSON.stringify([...new Set([...this.inBackup(), ...list.map(s => s.id)])].filter(id => this.get(id)))); } catch { /* only a reminder */ } }
  /** How many are in no backup yet. */
  get exposed() { const b = this.inBackup(); return this.list.filter(s => !b.has(s.id)).length; }
  private inBackup(): Set<string> { try { return new Set(JSON.parse(this.storage.getItem(BACKED) ?? '[]')); } catch { return new Set(); } }

  private print(s: SavedPattern) { let p = this.prints.get(s.id); if (!p) this.prints.set(s.id, p = printOf(s.work)); return p; }
  /** "Trap", then "Trap 02". */
  private free(name: string, taken = new Set(this.list.map(s => s.work.name))) {
    const base = name.replace(/ \d\d$/, ''), two = (n: number) => String(n).padStart(2, '0');
    if (!taken.has(name)) return name;
    let i = 2;
    while (taken.has(`${base} ${two(i)}`)) i++;
    return `${base} ${two(i)}`;
  }
  private write(next: SavedPattern[]) { try { this.storage.setItem(KEY, JSON.stringify(next)); } catch { return false; } this.list = next; return true; }
}
