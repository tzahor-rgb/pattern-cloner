import { isFree, noteAt, PPQ, TICKS_PER_BAR, type Lane, type Note, type Pattern } from '@pattern-cloner/engine';
import { soundFor } from '../kits/kits.ts';
import { $, escape } from './dom.ts';

export interface Selection { lane: Lane; note: Note }
export interface GridHost {
  pattern(): Pattern;
  step(): number;
  /** Bars that fit on the screen. */
  view(): number;
  select(s: Selection | null): void;
  add(lane: Lane, tick: number): void;
  openLane(lane: Lane): void;
  isLocked(lane: Lane): boolean;
  lock(lane: Lane): void;
  addLane(): void;
  playFrom(tick: number): void;
  /** Drag of the selected note. The change is final after the last call. */
  dragged(s: Selection, done: boolean): void;
}

/** The pattern as a scrolling grid. A finger on empty space or on a note scrolls; only the selected note can be dragged, so nothing moves by accident. */
export class Grid {
  selected: Selection | null = null;
  private readonly head = $('#playhead');
  private readonly strip = $('#strip');
  /** Pictures above the grid, on the same time axis. */
  pictures: { url: string; start: number; length: number }[] = [];
  private perTick = 0.1;
  private touched = 0;
  private drawn = '';

  constructor(private readonly root: HTMLElement, private readonly rows: HTMLElement, private readonly host: GridHost) {
    rows.addEventListener('click', e => this.tap(e));
    rows.addEventListener('pointerdown', e => this.drag(e));
    for (const t of ['touchstart', 'touchmove', 'wheel'] as const) root.addEventListener(t, () => { this.touched = performance.now(); }, { passive: true });
    new ResizeObserver(() => this.draw()).observe(root);
  }

  private get headWidth() { return parseFloat(getComputedStyle(this.root).getPropertyValue('--head')); }

  draw() {
    const p = this.host.pattern(), step = this.host.step(), room = this.root.clientWidth - this.headWidth;
    if (room <= 0) return;
    const before = this.perTick, left = this.root.scrollLeft / before;
    this.perTick = room / (Math.min(this.host.view(), p.bars) * TICKS_PER_BAR);
    const x = (ticks: number) => `${(ticks * this.perTick).toFixed(2)}px`, end = p.bars * TICKS_PER_BAR, s = this.root.style;
    s.setProperty('--width', x(end)); s.setProperty('--beat', x(PPQ)); s.setProperty('--bar', x(TICKS_PER_BAR)); s.setProperty('--step', x(step * this.perTick < 6 ? PPQ : step));
    const every = PPQ * this.perTick > 34 ? 1 : 4;
    let ruler = '';
    for (let beat = 0; beat < p.bars * 4; beat += every) ruler += `<button data-tick="${beat * PPQ}" class="${beat % 4 ? '' : 'bar'}" style="left:${x(beat * PPQ)};width:${x(every * PPQ)}">${beat % 4 ? `${Math.floor(beat / 4) + 1}.${beat % 4 + 1}` : Math.floor(beat / 4) + 1}</button>`;
    this.rows.innerHTML = `<div class="ruler"><span class="corner"></span><div>${ruler}</div></div>`
      + p.lanes.map((l, i) => {
        const instead = l.kit && soundFor(l.kit, l).instead;
        return `<div class="row c${i % 8}" data-lane="${i}"><button class="lane-head"><b${/\S{9}/.test(l.name) ? ' class="long"' : ''}>${escape(l.name)}</b><small${instead ? ' class="near"' : ''}>${l.kit ?? ''}${instead ? ` ≈ ${escape(instead)}` : ''}</small></button><button class="lock" aria-label="Lock ${escape(l.name)}" aria-pressed="${this.host.isLocked(l)}"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="${this.host.isLocked(l) ? 'M8 11V8a4 4 0 0 1 8 0v3' : 'M8 11V7a4 4 0 0 1 7.5-2'}"/></svg></button><div class="cells">${l.notes.map((n, k) =>
          `<i data-note="${k}" class="${n === this.selected?.note ? 'sel' : ''}${n.uncertain ? ' maybe' : ''}" style="left:${x(n.start)};width:${x(Math.min(n.length, end - n.start))};--v:${(n.velocity / 127).toFixed(3)}"><u></u></i>`).join('')}</div></div>`;
      }).join('') + '<div class="row"><button class="add-lane">+ Add drum</button></div>';
    // Only touched when something changed, so that the pictures do not flicker.
    const strip = this.pictures.map(q => `<img src="${q.url}" alt="" style="left:${x(q.start)};width:${x(q.length)}">`).join('');
    if (strip !== this.drawn) { this.drawn = strip; $('div', this.strip).innerHTML = strip; }
    if (before !== this.perTick) this.root.scrollLeft = left * this.perTick;
  }

  private spot(e: { clientX: number; clientY: number }) {
    const cells = $('.cells', this.rows)?.getBoundingClientRect();
    return cells ? { tick: (e.clientX - cells.left) / this.perTick, row: Math.floor((e.clientY - cells.top) / cells.height) } : null;
  }

  private tap(e: MouseEvent) {
    const t = e.target as HTMLElement, p = this.host.pattern();
    if (t.closest('.add-lane')) return this.host.addLane();
    const beat = t.closest<HTMLElement>('[data-tick]');
    if (beat) return this.host.playFrom(Number(beat.dataset.tick));
    const row = t.closest<HTMLElement>('[data-lane]');
    if (!row) return;
    const lane = p.lanes[Number(row.dataset.lane)];
    if (t.closest('.lock')) return this.host.lock(lane);
    if (t.closest('.lane-head')) return this.host.openLane(lane);
    const tick = this.spot(e)!.tick, step = this.host.step(), end = p.bars * TICKS_PER_BAR;
    if (tick < 0 || tick >= end) return;
    const own = t.closest<HTMLElement>('.sel'), note = own ? lane.notes[Number(own.dataset.note)] : noteAt(lane.notes, tick, step, end);
    if (note) this.host.select(note === this.selected?.note ? null : { lane, note });
    else this.host.add(lane, Math.floor(tick / step) * step);
  }

  private drag(e: PointerEvent) {
    const el = (e.target as HTMLElement).closest<HTMLElement>('.sel'), sel = this.selected;
    if (!el || !sel) return;
    const p = this.host.pattern(), from = this.spot(e)!, start = sel.note.start, row = p.lanes.indexOf(sel.lane), end = p.bars * TICKS_PER_BAR;
    let moved = false;
    const x0 = e.clientX, y0 = e.clientY;
    const move = (m: PointerEvent) => {
      if (m.pointerId !== e.pointerId || (!moved && Math.hypot(m.clientX - x0, m.clientY - y0) < 8)) return;
      moved = true;
      const at = this.spot(m)!, step = this.host.step();
      // Whole steps, so that the note keeps its own small shift.
      const to = start + Math.round((at.tick - from.tick) / step) * step, lane = p.lanes[Math.min(p.lanes.length - 1, Math.max(0, row + at.row - from.row))];
      if (to < 0 || to >= end || !isFree(lane.notes, to, sel.note) || (to === sel.note.start && lane === sel.lane)) return;
      sel.note.start = to;
      if (lane !== sel.lane) { sel.lane.notes = sel.lane.notes.filter(n => n !== sel.note); lane.notes.push(sel.note); sel.lane = lane; }
      this.host.dragged(sel, false);
    };
    const up = (u: PointerEvent) => {
      if (u.pointerId !== e.pointerId) return;
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!moved) return;
      // The click that follows a drag is not a tap.
      const swallow = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
      addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', swallow, true), 50);
      this.host.dragged(sel, true);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }

  /** Moves the playhead, and the view with it, unless a finger was just scrolling. */
  playhead(tick: number | null) {
    this.head.hidden = tick === null;
    if (tick === null) return;
    const x = tick * this.perTick, room = this.root.clientWidth - this.headWidth, left = this.root.scrollLeft;
    this.head.style.transform = `translateX(${x}px)`;
    if (performance.now() - this.touched > 2500 && !this.selected && (x < left - 1 || x > left + room)) this.root.scrollLeft = Math.floor(x / room) * room;
  }
}
