import { handover, mash, PARTS, partOf, TICKS_PER_BAR, type Mashed, type PartId, type Pattern, type Side } from '@pattern-cloner/engine';
import { hasNotes, type Desk, type Slot } from '../lib/store.ts';
import { $, escape, nameHtml } from './dom.ts';
import { about, heart } from './savedsheet.ts';
import { Sheet } from './sheet.ts';

export interface HomeHost {
  desk(): Desk;
  save(): void;
  /** Shows this slot in the grid. An empty deck starts with the choice of a style. */
  open(s: Slot): void;
  /** A new pattern in the same style. */
  another(s: Side): void;
  clear(s: Side): void;
  copy(from: Slot, to: Side): void;
  undo(s: Slot): void;
  isSaved(s: Slot): boolean;
  /** Saves or removes, and says what happened. */
  keep(s: Slot): string;
  savedCount(): number;
  /** The list, to fill this deck or any. */
  library(target: Side | null): void;
  finish(m: Mashed): void;
  playing(): boolean;
  play(): void;
}
const SIDES = ['a', 'b'] as const;

const EMPTY: Pattern = { name: '', bpm: 120, bars: 1, lanes: [] };

/** The first screen: what is on deck A and B and in the mix, what comes next, and the crossfader once both decks are full. */
export class Home {
  private cache: { key: unknown[]; mashed: Mashed } | null = null;
  /** The last deck that was changed from here, so that it can be undone from here. */
  private changed: { slot: Side; text: string } | null = null;
  private message = '';
  private readonly sheet: Sheet;

  constructor(private readonly host: HomeHost, version: string) {
    this.sheet = new Sheet(`
    <p class="tip" role="status"><span></span><button class="undo" hidden>Undo</button></p>
    <div class="decks">${SIDES.map(s => `<section class="deck ${s}" data-deck="${s}"><h3><i>${s.toUpperCase()}</i><span></span></h3><button class="heart" data-keep="${s}" hidden>${heart}</button><small></small><div></div></section>`).join('')}</div>
    <section class="deck mixed"><h3><i>Mix</i><span></span></h3><small></small><div><button class="heart" data-keep="mix">${heart}</button><button data-open="mix">Open</button><button data-copy="a" aria-label="Use the mix as A">To A</button><button data-copy="b" aria-label="Use the mix as B">To B</button></div></section>
    <div class="parts"></div>
    <p class="info hint">Tap a part to keep it on one side. Tap again for the other side, and again to give it back to the fader.</p>
    <div class="actions mix">
      <p class="now" role="status"></p>
      <label class="fader"><b>A</b><input type="range" min="0" max="100" step="1" aria-label="Crossfader"><b>B</b></label>
      <div><button class="play"></button><button class="shuffle">Shuffle</button><button class="share do">Mash</button></div></div>`);
    const r = this.sheet.body, fader = $<HTMLInputElement>('.fader input', r);
    this.sheet.title = 'Patterner 27';
    this.sheet.root.classList.add('home');
    const v = document.createElement('small'); v.textContent = 'v' + version.split(' ')[0]; $('.close', this.sheet.root).replaceWith(v);
    const list = document.createElement('button'); list.className = 'list'; list.onclick = () => host.library(null); v.after(list);
    // There is nothing behind the first screen, so it does not close by itself.
    this.sheet.root.addEventListener('cancel', e => e.preventDefault());
    // Some browsers close it anyway at the second Escape.
    this.sheet.root.addEventListener('close', () => { if (!this.left) this.sheet.open(); });
    fader.oninput = () => {
      const v = Number(fader.value);
      // Catches in the middle, so that an even mix is easy to find.
      host.desk().x = (Math.abs(v - 50) < 3 ? 50 : v) / 100;
      this.draw();
    };
    fader.onchange = () => { host.save(); this.draw(); };
    r.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button'), s = host.desk();
      if (!b) return;
      const { open, another, clear, copy, part, keep, from } = b.dataset;
      this.message = '';
      if (open) return host.open(open as Slot);
      if (from) return host.library(from as Side);
      if (keep) { this.changed = null; this.message = host.keep(keep as Slot); return this.draw(); }
      if (b.classList.contains('play')) return host.play();
      if (b.classList.contains('do')) return host.finish(this.mashed);
      const did = (slot: Side, text: string) => { this.changed = { slot, text }; this.fill(); };
      if (another) { host.another(another as Side); did(another as Side, `New pattern on ${another.toUpperCase()}.`); }
      else if (clear) { if (host.playing()) host.play(); host.clear(clear as Side); did(clear as Side, `${clear.toUpperCase()} is empty now.`); }
      else if (copy) { host.copy('mix', copy as Side); did(copy as Side, `The mix is on ${copy.toUpperCase()} now.`); }
      else if (b.classList.contains('undo')) { if (this.changed) host.undo(this.changed.slot); this.changed = null; this.fill(); }
      else if (part) {
        const p = part as PartId, now = this.mashed.sides[p], pin = s.pins[p];
        // First to the side it is not on, then to the other, then free again.
        if (!pin) { s.pins[p] = now === 'a' ? 'b' : 'a'; s.first = { ...s.first, [p]: s.pins[p] }; }
        else if (pin === (s.first?.[p] ?? pin)) s.pins[p] = pin === 'a' ? 'b' : 'a';
        else delete s.pins[p];
        if (!s.pins[p] && s.first) delete s.first[p];
      } else if (b.classList.contains('shuffle')) {
        const order = () => JSON.stringify(handover(s.a!, s.b!, s)), before = order();
        for (let i = 0; i < 30 && order() === before; i++) s.seed = 1 + Math.floor(Math.random() * 1e9);
      }
      host.save();
      this.draw();
    });
  }

  get isOpen() { return this.sheet.isOpen; }
  private left = true;
  show() { this.left = false; this.changed = null; this.message = ''; this.fill(); this.draw(); this.sheet.open(); (document.activeElement as HTMLElement | null)?.blur(); }
  close() { this.left = true; this.sheet.close(); }
  /** To the grid. */
  open(s: Slot) { this.host.open(s); }
  /** A saved pattern was put on a deck. */
  filled(slot: Side, name: string) { this.message = ''; this.changed = { slot, text: `${name} is on ${slot.toUpperCase()} now.` }; this.fill(); this.draw(); }
  refresh() { this.fill(); this.draw(); }
  say(text: string) { this.message = text; if (this.isOpen) this.draw(); }

  private full(s: Slot) { return hasNotes(this.host.desk()[s]); }
  private get both() { return this.full('a') && this.full('b'); }
  playable() { return this.full('a') || this.full('b'); }
  /** What is heard here: the mix, or the only deck that has something. */
  get pattern(): Pattern { const d = this.host.desk(); return this.both ? this.mashed.pattern : this.full('a') ? d.a! : this.full('b') ? d.b! : EMPTY; }

  /** What the fader gives right now. The player asks for it all the time. */
  get mashed(): Mashed {
    const s = this.host.desk(), key = [s.a, s.b, s.x, s.seed, JSON.stringify(s.pins)];
    if (!this.cache || key.some((k, i) => k !== this.cache!.key[i])) this.cache = { key, mashed: mash(s.a!, s.b!, s) };
    return this.cache.mashed;
  }

  /** The patterns themselves. They do not depend on the fader. */
  private fill() {
    const s = this.host.desk(), r = this.sheet.body, a = this.full('a') ? s.a! : EMPTY, b = this.full('b') ? s.b! : EMPTY, next = !this.full('a') ? 'a' : !this.full('b') ? 'b' : null;
    for (const side of SIDES) {
      const w = s[side], full = this.full(side), d = $(`.deck.${side}`, r);
      d.classList.toggle('empty', !full); d.classList.toggle('next', side === next);
      $('h3 span', d).innerHTML = full ? nameHtml(w!.name) : '<b>Empty</b>';
      $('small', d).textContent = full ? about(w!) : 'No pattern yet';
      $('div', d).innerHTML = full
        ? `<button data-open="${side}">Open</button>${w!.made || w!.blend ? `<button data-another="${side}">New</button>` : ''}<button class="clear" data-clear="${side}" aria-label="Empty deck ${side.toUpperCase()}">✕</button>`
        : this.host.savedCount() ? `<button data-open="${side}">Make ${side.toUpperCase()}</button><button class="from" data-from="${side}">Saved</button>` : `<button data-open="${side}">Make pattern ${side.toUpperCase()}</button>`;
    }
    const m = $('.mixed', r);
    m.hidden = !this.full('mix');
    if (!m.hidden) { $('h3 span', m).innerHTML = nameHtml(s.mix!.name); $('small', m).textContent = about(s.mix!); }
    const mini = (w: Pattern, side: Side, p: PartId) => {
      const end = w.bars * TICKS_PER_BAR, lanes = w.lanes.filter(l => l.notes.length && partOf(l) === p), h = 100 / Math.max(1, lanes.length);
      return `<span class="mini ${side}" style="--bars:${w.bars}">${lanes.map((l, i) => l.notes.map(n => `<i style="left:${(n.start / end * 100).toFixed(2)}%;width:${Math.min(100 - n.start / end * 100, n.length / end * 100).toFixed(2)}%;top:${i * h}%;height:${h}%;opacity:${(0.45 + n.velocity / 127 * 0.55).toFixed(2)}"></i>`).join('')).join('')}<u hidden></u></span>`;
    };
    $('.parts', r).innerHTML = handover(a, b, s).parts.map(p => `<button class="part c${Object.keys(PARTS).indexOf(p)}" data-part="${p}">${mini(a, 'a', p)}<span class="who"><b>${escape(PARTS[p].name)}</b><small></small></span>${mini(b, 'b', p)}</button>`).join('');
  }

  draw() {
    const s = this.host.desk(), r = this.sheet.body, both = this.both, one: Side | null = both ? null : this.full('a') ? 'a' : this.full('b') ? 'b' : null, m = both ? this.mashed : null, x = Math.round(s.x * 100);
    const next = one === 'a' ? 'A is ready. B is empty, so make that one next.' : one === 'b' ? 'B is ready. A is empty, so make that one next.' : both ? 'Both are ready. Move the fader, then tap Mash.' : 'Start with pattern A. Then make pattern B and mix them.';
    $('.tip span', r).textContent = this.message || (this.changed ? this.changed.text : next);
    $('.tip .undo', r).hidden = !this.changed;
    r.querySelectorAll<HTMLButtonElement>('.part').forEach(b => {
      const p = b.dataset.part as PartId, side = m ? m.sides[p]! : one!, pin = both && s.pins[p], silent = side !== 'both' && !s[side]!.lanes.some(l => l.notes.length && partOf(l) === p);
      b.disabled = !both;
      b.dataset.side = side;
      b.classList.toggle('pinned', !!pin);
      $('small', b).textContent = side === 'both' ? 'A + B' : `${side === 'a' ? '◂ A' : 'B ▸'}${silent ? ' silent' : ''}`;
      b.setAttribute('aria-label', `${PARTS[p].name}, from ${side === 'both' ? 'A and B in turns' : side.toUpperCase()}${pin ? ', kept there' : ''}`);
    });
    r.querySelectorAll<HTMLElement>('[data-keep]').forEach(b => { const k = b.dataset.keep as Slot, on = this.full(k) && this.host.isSaved(k); b.hidden = !this.full(k); b.classList.toggle('kept', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Saved. Tap to remove' : 'Save'); });
    $('.list', this.sheet.root).textContent = `Saved${this.host.savedCount() ? ` (${this.host.savedCount()})` : ''}`;
    const fader = $<HTMLInputElement>('.fader input', r);
    fader.value = String(both ? x : one === 'a' ? 0 : one === 'b' ? 100 : 50);
    fader.disabled = !both;
    $('.fader', r).classList.toggle('off', !both);
    $('.hint', r).hidden = !both;
    $('.now', r).innerHTML = m ? `<b>${100 - x} % A · ${x} % B</b><span>${m.pattern.bpm} BPM${m.dropped ? ` · ${m.dropped} ${m.dropped === 1 ? 'hit' : 'hits'} left out, they collide` : ''}</span>` : `<span>The fader works when both decks have a pattern.</span>`;
    $<HTMLButtonElement>('.do', r).disabled = !m?.pattern.lanes.length;
    $<HTMLButtonElement>('.shuffle', r).disabled = !both;
    $<HTMLButtonElement>('.play', r).disabled = !this.playable();
    this.drawPlay();
  }
  drawPlay() { const b = $('.play', this.sheet.body), on = this.host.playing(); b.textContent = on ? 'Stop' : 'Play'; b.classList.toggle('on', on); }

  /** Both decks run along, each in its own length. */
  playhead(tick: number | null) {
    const s = this.host.desk();
    for (const side of SIDES) {
      const end = (s[side]?.bars ?? 1) * TICKS_PER_BAR, on = tick !== null && this.full(side);
      this.sheet.body.querySelectorAll<HTMLElement>(`.mini.${side} u`).forEach(u => { u.hidden = !on; if (on) u.style.left = `${(tick! % end) / end * 100}%`; });
    }
  }
}
