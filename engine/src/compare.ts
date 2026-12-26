import type { Drum } from './drums.ts';
import { PPQ, type Lane, type Pattern } from './pattern.ts';

export interface LaneDifference { name: string; right: number; missed: number[]; extra: number[]; moved: { from: number; to: number }[] }

/** What was read wrong, against a pattern that is known to be right. Two notes closer than `tolerance` ticks are the same, within `near` ticks one was misplaced. */
export function compare(right: Pick<Pattern, 'lanes'>, read: Pick<Pattern, 'lanes'>, tolerance = 12, near = PPQ / 4): LaneDifference[] {
  const key = (l: Lane) => l.drum ?? l.name, kinds = [...new Set([...right.lanes, ...read.lanes].map(key))];
  return kinds.map((k: Drum | string) => {
    const starts = (p: Pick<Pattern, 'lanes'>) => p.lanes.filter(l => key(l) === k).flatMap(l => l.notes.map(n => n.start)).sort((a, b) => a - b);
    const want = starts(right), got = starts(read), d: LaneDifference = { name: [...right.lanes, ...read.lanes].find(l => key(l) === k)!.name, right: 0, missed: [], extra: [], moved: [] };
    const take = (within: number, hit: (from: number, to: number) => void) => {
      for (let i = 0; i < want.length;) {
        let best = -1;
        got.forEach((g, j) => { if (Math.abs(g - want[i]) <= within && (best < 0 || Math.abs(g - want[i]) < Math.abs(got[best] - want[i]))) best = j; });
        if (best < 0) { i++; continue; }
        hit(got[best], want[i]); want.splice(i, 1); got.splice(best, 1);
      }
    };
    take(tolerance, () => { d.right++; });
    take(near, (from, to) => d.moved.push({ from, to }));
    d.missed = want; d.extra = got;
    return d;
  });
}
