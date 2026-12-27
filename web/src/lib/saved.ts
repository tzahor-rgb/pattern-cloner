import { problems } from '@pattern-cloner/engine';
import type { Work } from './store.ts';

export interface SavedPattern { id: string; /** When it was saved, in milliseconds. */ at: number; work: Work }
const KEY = 'pattern-cloner:saved';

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
    const { source: _, ...rest } = w, s: SavedPattern = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, at: Date.now(), work: structuredClone({ ...rest, name: this.free(w.name) }) };
    return this.write([s, ...this.list]) ? s : null;
  }
  remove(id: string) { return this.write(this.list.filter(s => s.id !== id)); }
  /** Puts a removed one back where it was. */
  restore(s: SavedPattern) { return this.write([...this.list, s].sort((a, b) => b.at - a.at)); }
  rename(id: string, name: string) {
    const clean = name.trim().slice(0, 60);
    return !clean || this.write(this.list.map(s => (s.id === id ? { ...s, work: { ...s.work, name: clean } } : s)));
  }

  private print(s: SavedPattern) { let p = this.prints.get(s.id); if (!p) this.prints.set(s.id, p = printOf(s.work)); return p; }
  /** "Trap", then "Trap 02". */
  private free(name: string) {
    const taken = new Set(this.list.map(s => s.work.name)), base = name.replace(/ \d\d$/, ''), two = (n: number) => String(n).padStart(2, '0');
    if (!taken.has(name)) return name;
    let i = 2;
    while (taken.has(`${base} ${two(i)}`)) i++;
    return `${base} ${two(i)}`;
  }
  private write(next: SavedPattern[]) { try { this.storage.setItem(KEY, JSON.stringify(next)); } catch { return false; } this.list = next; return true; }
}
