import { PARTS, partOf, TICKS_PER_BAR, type PartId, type Pattern, type Side } from '@pattern-cloner/engine';
import type { Saved, SavedPattern } from '../lib/saved.ts';
import { $, escape } from './dom.ts';
import { Sheet } from './sheet.ts';

export const heart = '<svg viewBox="0 0 24 24"><path d="M12 20.5S3.5 15.6 3.5 9.4A4.7 4.7 0 0 1 12 6.7a4.7 4.7 0 0 1 8.5 2.7c0 6.2-8.5 11.1-8.5 11.1Z"/></svg>';
export const about = (w: Pattern) => {
  const kits = [...new Set(w.lanes.filter(l => l.notes.length).flatMap(l => l.kit ?? []))];
  return `${w.bpm} BPM · ${w.bars} ${w.bars === 1 ? 'bar' : 'bars'}${kits.length ? ` · ${kits.join('+')}` : ''}`;
};

export interface SavedHost {
  playing(): boolean;
  /** Starts from the top. */
  start(): void;
  stop(): void;
  use(s: SavedPattern, side: Side): void;
  closed(): void;
}

/** The patterns the user keeps. Listen to one, then put it on a deck. */
export class SavedSheet {
  /** The one that is heard. */
  heard: SavedPattern | null = null;
  private target: Side | null = null;
  private gone: SavedPattern | null = null;
  private readonly sheet = new Sheet('<p class="tip" role="status"><span></span><button class="undo" hidden>Undo</button></p><div class="saved"></div>');

  constructor(private readonly saved: Saved, private readonly host: SavedHost) {
    const r = this.sheet.body;
    this.sheet.title = 'Saved patterns';
    this.sheet.root.classList.add('library');
    this.sheet.root.addEventListener('close', () => { if (this.heard) host.stop(); this.heard = null; host.closed(); });
    r.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button'), s = saved.get(b?.closest<HTMLElement>('[data-id]')?.dataset.id ?? '');
      if (!b) return;
      if (b.classList.contains('undo')) { if (this.gone && saved.restore(this.gone)) this.gone = null; return this.fill(); }
      if (!s) return;
      if (b.classList.contains('hear')) {
        if (this.heard === s && host.playing()) host.stop(); else { this.heard = s; host.start(); }
        this.draw();
      } else if (b.dataset.use) { this.sheet.close(); host.use(s, b.dataset.use as Side); }
      else if (b.classList.contains('remove') && saved.remove(s.id)) { if (this.heard === s) { host.stop(); this.heard = null; } this.gone = s; this.fill(); }
    });
    r.addEventListener('change', e => {
      const i = e.target as HTMLInputElement, id = i.closest<HTMLElement>('[data-id]')?.dataset.id;
      if (!id) return;
      const was = this.heard?.id;
      saved.rename(id, i.value);
      i.value = saved.get(id)!.work.name;
      if (was) this.heard = saved.get(was) ?? null;
    });
    r.addEventListener('keydown', e => { if (e.key === 'Enter') (e.target as HTMLElement).blur(); });
  }
  get isOpen() { return this.sheet.isOpen; }
  /** With a target, the button for that deck stands out. */
  open(target: Side | null) { this.target = target; this.gone = null; this.heard = null; this.fill(); this.sheet.open(); (document.activeElement as HTMLElement | null)?.blur(); }

  private fill() {
    const r = this.sheet.body, all = this.saved.list;
    $('.saved', r).innerHTML = all.map(({ id, work: w }) => {
      const parts = (Object.keys(PARTS) as PartId[]).filter(p => w.lanes.some(l => l.notes.length && partOf(l) === p)), end = w.bars * TICKS_PER_BAR, h = 100 / Math.max(1, parts.length);
      const notes = parts.map((p, i) => w.lanes.filter(l => partOf(l) === p).flatMap(l => l.notes).map(n => `<i class="c${Object.keys(PARTS).indexOf(p)}" style="left:${(n.start / end * 100).toFixed(2)}%;top:${(i * h).toFixed(1)}%;height:${h.toFixed(1)}%"></i>`).join('')).join('');
      return `<section class="deck kept" data-id="${id}"><button class="hear" aria-label="Listen"></button><div class="what"><input maxlength="60" value="${escape(w.name)}" aria-label="Name" enterkeyhint="done" autocomplete="off"><small>${about(w)}</small></div><button class="remove" aria-label="Remove">✕</button><span class="mini" style="--bars:${w.bars}">${notes}<u hidden></u></span><div class="do"><button data-use="a"${this.target === 'a' ? ' class="on"' : ''}>To A</button><button data-use="b"${this.target === 'b' ? ' class="on"' : ''}>To B</button></div></section>`;
    }).join('');
    this.draw();
  }
  draw() {
    const r = this.sheet.body, n = this.saved.list.length;
    $('.tip span', r).textContent = this.gone ? `${this.gone.work.name} was removed.` : n ? `${n} saved. Tap a name to change it.` : 'Nothing saved yet. Tap the heart on a pattern you like.';
    $('.tip .undo', r).hidden = !this.gone;
    r.querySelectorAll<HTMLElement>('.kept').forEach(k => {
      const on = this.heard?.id === k.dataset.id && this.host.playing(), b = $('.hear', k);
      b.textContent = on ? '■' : '▶'; b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'Stop' : 'Listen');
      if (!on) $('u', k).hidden = true;
    });
  }
  playhead(tick: number | null) {
    const w = this.heard?.work, u = w && this.sheet.body.querySelector<HTMLElement>(`[data-id="${this.heard!.id}"] u`);
    if (!w || !u) return;
    u.hidden = tick === null;
    if (tick !== null) u.style.left = `${tick / (w.bars * TICKS_PER_BAR) * 100}%`;
  }
}
