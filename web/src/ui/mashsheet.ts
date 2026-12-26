import { handover, mash, PARTS, partOf, TICKS_PER_BAR, type Mashed, type PartId, type Side } from '@pattern-cloner/engine';
import type { MashState, Work } from '../lib/store.ts';
import { $, escape } from './dom.ts';
import { Sheet } from './sheet.ts';

export interface MashHost {
  state(): MashState;
  save(): void;
  /** Back to the grid with this deck's pattern, to find another. */
  change(side: Side): void;
  /** A new pattern in the same style, or null when it was not made by the generator. */
  another(w: Work): Work | null;
  finish(m: Mashed): void;
  closed(): void;
  playing(): boolean;
  play(): void;
}
const SIDES = ['a', 'b'] as const;

/** Two patterns side by side with a crossfader between them. */
export class MashSheet {
  private cache: { key: unknown[]; mashed: Mashed } | null = null;
  private readonly sheet = new Sheet(`
    <div class="decks">${SIDES.map(s => `<section class="deck ${s}" data-deck="${s}"><h3><i>${s.toUpperCase()}</i><b></b></h3><small></small><div><button data-change="${s}">Change</button><button data-another="${s}">New</button></div></section>`).join('')}</div>
    <div class="parts"></div>
    <p class="info">Tap a part to keep it on one side. Tap again for the other side, and again to give it back to the fader.</p>
    <div class="actions mix">
      <p class="now" role="status"></p>
      <label class="fader"><b>A</b><input type="range" min="0" max="100" step="1" aria-label="Crossfader"><b>B</b></label>
      <div><button class="play"></button><button class="shuffle">Shuffle</button><button class="share do">Mash</button></div></div>`);

  constructor(private readonly host: MashHost) {
    const r = this.sheet.body, fader = $<HTMLInputElement>('.fader input', r);
    this.sheet.title = 'Mash';
    $('.close', this.sheet.root).textContent = 'Close';
    this.sheet.root.addEventListener('close', () => host.closed());
    fader.oninput = () => {
      const v = Number(fader.value);
      // Catches in the middle, so that an even mix is easy to find.
      host.state().x = (Math.abs(v - 50) < 3 ? 50 : v) / 100;
      this.draw();
    };
    fader.onchange = () => { host.save(); this.draw(); };
    r.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button'), s = host.state();
      if (!b) return;
      if (b.dataset.change) return host.change(b.dataset.change as Side);
      if (b.dataset.another) { const side = b.dataset.another as Side, w = host.another(s[side]!); if (w) s[side] = w; this.fill(); }
      else if (b.dataset.part) {
        const p = b.dataset.part as PartId, now = this.mashed.sides[p], pin = s.pins[p];
        // First to the side it is not on, then to the other, then free again.
        if (!pin) { s.pins[p] = now === 'a' ? 'b' : 'a'; s.first = { ...s.first, [p]: s.pins[p] }; }
        else if (pin === (s.first?.[p] ?? pin)) s.pins[p] = pin === 'a' ? 'b' : 'a';
        else delete s.pins[p];
        if (!s.pins[p] && s.first) delete s.first[p];
      } else if (b.classList.contains('shuffle')) {
        const order = () => JSON.stringify(handover(s.a!, s.b!, s)), before = order();
        for (let i = 0; i < 30 && order() === before; i++) s.seed = 1 + Math.floor(Math.random() * 1e9);
      } else if (b.classList.contains('play')) return host.play();
      else if (b.classList.contains('do')) return host.finish(this.mashed);
      host.save();
      this.draw();
    });
  }

  get isOpen() { return this.sheet.isOpen; }
  open() { this.fill(); this.draw(); this.sheet.open(); }
  close() { this.sheet.close(); }

  /** What the fader gives right now. The player asks for it all the time. */
  get mashed(): Mashed {
    const s = this.host.state(), key = [s.a, s.b, s.x, s.seed, JSON.stringify(s.pins)];
    if (!this.cache || key.some((k, i) => k !== this.cache!.key[i])) this.cache = { key, mashed: mash(s.a!, s.b!, s) };
    return this.cache.mashed;
  }

  /** The two patterns. They change only with a deck, not with the fader. */
  private fill() {
    const s = this.host.state(), r = this.sheet.body, { parts } = handover(s.a!, s.b!, s);
    for (const side of SIDES) {
      const w = s[side]!, d = $(`.deck.${side}`, r), kits = [...new Set(w.lanes.filter(l => l.notes.length).flatMap(l => l.kit ?? []))];
      $('b', d).textContent = w.name;
      $('small', d).textContent = `${w.bpm} BPM · ${w.bars} ${w.bars === 1 ? 'bar' : 'bars'}${kits.length ? ` · ${kits.join('+')}` : ''}`;
      $('[data-another]', d).hidden = !w.made;
    }
    const mini = (side: Side, p: PartId) => {
      const w = s[side]!, end = w.bars * TICKS_PER_BAR, lanes = w.lanes.filter(l => l.notes.length && partOf(l) === p), h = 100 / Math.max(1, lanes.length);
      return `<span class="mini ${side}" style="--bars:${w.bars}">${lanes.map((l, i) => l.notes.map(n => `<i style="left:${(n.start / end * 100).toFixed(2)}%;width:${Math.min(100 - n.start / end * 100, n.length / end * 100).toFixed(2)}%;top:${i * h}%;height:${h}%;opacity:${(0.45 + n.velocity / 127 * 0.55).toFixed(2)}"></i>`).join('')).join('')}<u hidden></u></span>`;
    };
    $('.parts', r).innerHTML = parts.map(p => `<button class="part c${Object.keys(PARTS).indexOf(p)}" data-part="${p}">${mini('a', p)}<span class="who"><b>${escape(PARTS[p].name)}</b><small></small></span>${mini('b', p)}</button>`).join('');
  }

  draw() {
    const s = this.host.state();
    if (!s.a || !s.b) return;
    const r = this.sheet.body, m = this.mashed, x = Math.round(s.x * 100), silent = (side: Side, p: PartId) => !s[side]!.lanes.some(l => l.notes.length && partOf(l) === p);
    r.querySelectorAll<HTMLElement>('.part').forEach(b => {
      const p = b.dataset.part as PartId, side = m.sides[p]!, pin = s.pins[p];
      b.dataset.side = side;
      b.classList.toggle('pinned', !!pin);
      $('small', b).textContent = side === 'both' ? 'A + B' : `${side === 'a' ? '◂ A' : 'B ▸'}${silent(side, p) ? ' silent' : ''}`;
      b.setAttribute('aria-label', `${PARTS[p].name}, from ${side === 'both' ? 'A and B in turns' : side.toUpperCase()}${pin ? ', kept there' : ''}`);
    });
    $<HTMLInputElement>('.fader input', r).value = String(x);
    $('.now', r).innerHTML = `<b>${100 - x} % A · ${x} % B</b><span>${m.pattern.bpm} BPM${m.dropped ? ` · ${m.dropped} ${m.dropped === 1 ? 'hit' : 'hits'} left out, they collide` : ''}</span>`;
    $<HTMLButtonElement>('.do', r).disabled = !m.pattern.lanes.length;
    this.drawPlay();
  }
  drawPlay() { const b = $('.play', this.sheet.body), on = this.host.playing(); b.textContent = on ? 'Stop' : 'Play'; b.classList.toggle('on', on); }

  /** Both decks run along, each in its own length. */
  playhead(tick: number | null) {
    const s = this.host.state();
    for (const side of SIDES) {
      const end = (s[side]?.bars ?? 1) * TICKS_PER_BAR;
      this.sheet.body.querySelectorAll<HTMLElement>(`.mini.${side} u`).forEach(u => { u.hidden = tick === null; if (tick !== null) u.style.left = `${(tick % end) / end * 100}%`; });
    }
  }
}
