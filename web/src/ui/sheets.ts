import { DRUMS, MAX_BARS, noteName, type Drum, type Lane, type Pattern } from '@pattern-cloner/engine';
import { KITS, soundFor, type KitId } from '../kits/kits.ts';
import { $, escape } from './dom.ts';
import { Sheet } from './sheet.ts';

const drumButtons = `<div class="drums">${(Object.keys(DRUMS) as Drum[]).map(d => `<button data-drum="${d}">${DRUMS[d].name}</button>`).join('')}</div>`;
const drumOf = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('[data-drum]')?.dataset.drum as Drum | undefined;

export class AddSheet {
  private readonly sheet = new Sheet(`<p class="info">Choose the kind of drum. Name and MIDI note can be changed later.</p>${drumButtons}`);
  constructor(add: (d: Drum) => void) {
    this.sheet.title = 'Add drum';
    $('.drums', this.sheet.body).onclick = e => { const d = drumOf(e); if (d) { this.sheet.close(); add(d); } };
  }
  open() { this.sheet.open(); }
}

export interface LaneHost { pattern(): Pattern; changed(): void; listen(l: Lane): void; /** The kind of drum of a lane was corrected. */ remapped(from: Lane, to: Lane): void }

export class LaneSheet {
  private lane!: Lane;
  private readonly sheet = new Sheet(`
    <section><h2>Name</h2><div class="named"><input class="text name" maxlength="40" enterkeyhint="done" autocomplete="off" aria-label="Name"><button class="listen">Listen</button></div></section>
    <section><h2>Drum machine</h2><div class="seg">${KITS.map(k => `<button data-machine="${k}">${k}</button>`).join('')}</div><p class="info">What you hear here, and part of the name in every export. MIDI itself has no sound.</p></section>
    <section><h2>Kind of drum</h2>${drumButtons}<p class="info instead"></p></section>
    <section><h2>MIDI note in a Drum Rack</h2><div class="stepper"><button class="down" aria-label="Lower">−</button><output></output><button class="up" aria-label="Higher">+</button></div><p class="info">Choosing a kind of drum sets its standard note.</p></section>
    <section><h2>Order</h2><div class="two"><button class="earlier">Move up</button><button class="later">Move down</button></div></section>
    <section><h2>Remove</h2><div class="two"><button class="clear">Clear notes</button><button class="remove danger">Delete drum</button></div></section>`);

  constructor(private readonly host: LaneHost) {
    const r = this.sheet.body, name = $<HTMLInputElement>('.name', r), change = (f: () => void) => () => { f(); host.changed(); this.draw(); };
    name.onchange = change(() => { this.lane.name = name.value.trim() || (this.lane.drum ? DRUMS[this.lane.drum].name : 'Drum'); });
    name.onkeydown = e => { if (e.key === 'Enter') name.blur(); };
    $('.listen', r).onclick = () => host.listen(this.lane);
    $('.drums', r).onclick = e => {
      const d = drumOf(e), l = this.lane;
      if (!d) return;
      change(() => { const before = { ...l }; if (!l.drum || l.name === DRUMS[l.drum].name) l.name = DRUMS[d].name; l.drum = d; l.note = DRUMS[d].note; host.remapped(before, l); })();
      host.listen(l);
    };
    r.querySelectorAll<HTMLElement>('[data-machine]').forEach(b => { b.onclick = () => { change(() => { this.lane.kit = b.dataset.machine as KitId; })(); host.listen(this.lane); }; });
    const note = (by: number) => change(() => { this.lane.note = Math.min(127, Math.max(0, this.lane.note + by)); });
    $('.down', r).onclick = note(-1); $('.up', r).onclick = note(1);
    const move = (by: number) => change(() => {
      const all = host.pattern().lanes, i = all.indexOf(this.lane);
      if (all[i + by]) [all[i], all[i + by]] = [all[i + by], all[i]];
    });
    $('.earlier', r).onclick = move(-1); $('.later', r).onclick = move(1);
    $('.clear', r).onclick = change(() => { this.lane.notes = []; });
    $('.remove', r).onclick = () => { const p = host.pattern(); p.lanes = p.lanes.filter(l => l !== this.lane); this.sheet.close(); host.changed(); };
  }

  open(lane: Lane) { this.lane = lane; this.draw(); this.sheet.open(); }

  private draw() {
    const l = this.lane, r = this.sheet.body, all = this.host.pattern().lanes, instead = l.kit && soundFor(l.kit, l).instead;
    this.sheet.title = l.name;
    $<HTMLInputElement>('.name', r).value = l.name;
    r.querySelectorAll<HTMLElement>('[data-drum]').forEach(b => { const on = b.dataset.drum === l.drum; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    $('.instead', r).textContent = instead ? `The ${l.kit} does not have this drum. You hear: ${instead}. Exports leave out the machine.` : '';
    r.querySelectorAll<HTMLElement>('[data-machine]').forEach(b => { const on = b.dataset.machine === l.kit; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    const twin = all.find(x => x !== l && x.note === l.note);
    $('output', r).innerHTML = `<b>${noteName(l.note)}</b> ${l.note}${twin ? `<small>Same note as ${escape(twin.name)}</small>` : ''}`;
    $<HTMLButtonElement>('.earlier', r).disabled = all[0] === l;
    $<HTMLButtonElement>('.later', r).disabled = all[all.length - 1] === l;
    $<HTMLButtonElement>('.clear', r).disabled = !l.notes.length;
  }
}

export const STEPS: [number, string][] = [[480, '1/8'], [240, '1/16'], [120, '1/32'], [320, '1/8 triplet'], [160, '1/16 triplet']];

export class GridSheet {
  private readonly sheet = new Sheet(`
    <section><h2>Grid</h2><div class="drums steps">${STEPS.map(([t, n]) => `<button data-step="${t}">${n}</button>`).join('')}</div><p class="info">The grid decides where new notes go. It does not move notes that are already there.</p></section>
    <section><h2>Quantize all notes to this grid</h2><div class="seg"><button data-strength="0.25">25%</button><button data-strength="0.5">50%</button><button data-strength="0.75">75%</button><button data-strength="1">100%</button></div><p class="info">Removes swing and small shifts. 100% puts every note exactly on the grid. Undo brings the timing back.</p><p class="remarks" role="status"></p></section>`);
  constructor(private readonly step: () => number, set: (step: number) => void, quantize: (strength: number) => string) {
    const r = this.sheet.body;
    this.sheet.title = 'Grid and Quantize';
    r.onclick = e => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (b?.dataset.step) { set(Number(b.dataset.step)); $('.remarks', r).textContent = ''; this.draw(); }
      if (b?.dataset.strength) $('.remarks', r).textContent = quantize(Number(b.dataset.strength));
    };
  }
  open() { $('.remarks', this.sheet.body).textContent = ''; this.draw(); this.sheet.open(); }
  private draw() { this.sheet.body.querySelectorAll<HTMLElement>('[data-step]').forEach(b => b.classList.toggle('on', Number(b.dataset.step) === this.step())); }
}

export interface PatternHost {
  pattern(): Pattern;
  rename(name: string): void;
  bars(n: number): string;
  double(): void;
  fresh(demo: boolean): void;
  open(file: File): Promise<void>;
  /** How the notes read from pictures differ from the corrected pattern, or null. */
  report(): string | null;
}

export class PatternSheet {
  private readonly sheet: Sheet;
  constructor(private readonly host: PatternHost, version: string) {
    this.sheet = new Sheet(`
      <section><h2>Name</h2><input class="text name" maxlength="60" enterkeyhint="done" autocomplete="off" aria-label="Name"></section>
      <section><h2>Length</h2><div class="stepper"><button class="less" aria-label="Fewer bars">−</button><output></output><button class="more" aria-label="More bars">+</button></div><button class="wide double">Double, with a copy of all notes</button><p class="remarks" role="status"></p></section>
      <section><h2>Start over</h2><div class="two"><button class="new">New pattern</button><button class="demo">Test pattern</button></div><label class="pick wide">Open a pattern file<input type="file" accept=".json,application/json"></label><p class="info">Replaces the current pattern. Undo brings it back. To keep it, export it as a pattern file first.</p></section>
      <section class="reading"><h2>Reading report</h2><pre class="report"></pre><div class="two"><button class="share">Share</button><button class="copy">Copy</button></div><p class="info">Counts what you corrected after the import. Correct every note first; then the numbers show how well the picture was read.</p></section>
      <p class="info">Patterner 27 v${escape(version)}. Notes are saved on this device after every change. <a href="./help.html">Help</a> · <a href="./rescue.html">Rescue</a> · <a href="./licenses.txt" target="_blank">Licenses</a></p>`);
    const r = this.sheet.body, name = $<HTMLInputElement>('.name', r), file = $<HTMLInputElement>('input[type=file]', r), say = (t: string) => { $('.remarks', r).textContent = t; };
    this.sheet.title = 'Pattern';
    name.onchange = () => { host.rename(name.value.trim() || 'Pattern'); this.draw(); };
    name.onkeydown = e => { if (e.key === 'Enter') name.blur(); };
    const bars = (by: number) => () => { say(host.bars(host.pattern().bars + by)); this.draw(); };
    $('.less', r).onclick = bars(-1); $('.more', r).onclick = bars(1);
    $('.double', r).onclick = () => { host.double(); say(''); this.draw(); };
    $('.new', r).onclick = () => { host.fresh(false); this.sheet.close(); };
    $('.demo', r).onclick = () => { host.fresh(true); this.sheet.close(); };
    $('.share', r).onclick = () => void navigator.share?.({ text: $('.report', r).textContent! }).catch(() => {});
    $('.copy', r).onclick = () => void navigator.clipboard.writeText($('.report', r).textContent!).then(() => { $('.copy', r).textContent = 'Copied'; setTimeout(() => { $('.copy', r).textContent = 'Copy'; }, 1500); }, () => {});
    file.onchange = async () => {
      const f = file.files?.[0];
      file.value = '';
      if (!f) return;
      try { await host.open(f); this.sheet.close(); } catch (err) { say(`"${f.name}" could not be opened: ${err instanceof Error ? err.message : err}.`); }
    };
  }
  open() { $('.remarks', this.sheet.body).textContent = ''; this.draw(); this.sheet.open(); }
  private draw() {
    const r = this.sheet.body, p = this.host.pattern();
    $<HTMLInputElement>('.name', r).value = p.name;
    const report = this.host.report();
    $('.reading', r).hidden = !report;
    $('.report', r).textContent = report;
    $('output', r).innerHTML = `<b>${p.bars}</b> ${p.bars === 1 ? 'bar' : 'bars'}`;
    $<HTMLButtonElement>('.less', r).disabled = p.bars <= 1;
    $<HTMLButtonElement>('.more', r).disabled = p.bars >= MAX_BARS;
    $<HTMLButtonElement>('.double', r).disabled = p.bars * 2 > MAX_BARS;
  }
}
