import { TICKS_PER_BAR, type Pattern } from '@pattern-cloner/engine';
import { escape } from './dom.ts';

/** A picture of the pattern. Notes stand exactly where they are, not on the nearest step. */
export function previewHtml(p: Pattern): string {
  const end = p.bars * TICKS_PER_BAR, pct = (n: number) => `${(n / end) * 100}%`;
  return p.lanes.map((l, i) => `<div class="lane c${i % 8}"><span>${escape(l.name)}</span><div class="notes" style="--beats:${p.bars * 4}">${
    l.notes.map(n => `<i style="left:${pct(n.start)};width:${pct(Math.min(n.length, end - n.start))};opacity:${(0.3 + 0.7 * n.velocity / 127).toFixed(2)}"></i>`).join('')}</div></div>`).join('');
}
