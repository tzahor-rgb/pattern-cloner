import { DRUMS, findGrid, lane as newLane, MAX_BARS, noteName, PPQ, readNotes, snapArea, TICKS_PER_BAR, type Drum, type GridArea, type Lane, type Pattern, type Picture, type Reading } from '@pattern-cloner/engine';
import { keepPicture, type PictureRef } from '../lib/pictures.ts';
import { $ } from './dom.ts';
import { Sheet } from './sheet.ts';
import { STEPS } from './sheets.ts';
import { tempo, tempoHtml } from './tempo.ts';
import { Viewer } from './viewer.ts';

export interface Imported { pattern: Pattern; pictures: PictureRef[]; /** The notes as they were read, to compare with later. */ read: Lane[]; step: number; lost: boolean }

const COLORS = ['#ffb454', '#e88fb4', '#6fc3df', '#9fd070', '#b79cf2', '#f0885f', '#5fd0b0', '#d8c26a'];
const LARGEST = 4096;
const paint = () => new Promise<void>(ok => requestAnimationFrame(() => setTimeout(ok)));
const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** From screenshots to notes: choose, mark the area, read, check, use. */
export class ImportSheet {
  private queue: File[] = [];
  private total = 0;
  private picture: Picture | null = null;
  private last: { width: number; height: number; area: GridArea; lane: { top: number; bottom: number } | null } | null = null;
  private start = 0;
  private bpm = 120;
  private adding = false;
  private draft: Imported | null = null;
  private reading: Reading | null = null;
  /** 'row': a drum of unknown kind, under the name of its note. Null: left out. */
  private drums: (Drum | 'row' | null)[] = [];
  private turn = 0;
  private readonly view: Viewer;
  private readonly showTempo: () => void;
  private readonly sheet = new Sheet(`
    <div data-page="choose">
      <p class="info">Choose a screenshot of a piano roll with drum notes, or several in the order they play. A sharp screenshot straight from the screen is read best. Pictures stay on this phone.</p>
      <section><h2>Notes go to</h2><div class="seg"><button data-adding="">A new pattern</button><button data-adding="1">The current pattern</button></div></section>
      <label class="pick big">Choose screenshots<input type="file" accept="image/*" multiple></label>
      <p class="remarks" role="status"></p>
    </div>
    <div data-page="area">
      <div class="viewer"><canvas></canvas></div>
      <div class="two"><button class="close-up"></button><button class="find">Find grid again</button></div>
      <p class="remarks" role="status"></p>
      <section><h2>Length of the marked area</h2><div class="seg bars">${[1, 2, 4, 8].map(n => `<button data-bars="${n}">${count(n, 'bar')}</button>`).join('')}</div><div class="stepper beats"><button class="less" aria-label="One beat less">−</button><output></output><button class="more" aria-label="One beat more">+</button></div></section>
      <section><h2>Grid lines in the picture</h2><div class="drums steps">${STEPS.map(([t, n]) => `<button data-step="${t}">${n}</button>`).join('')}</div><p class="info">Move the corners until the orange lines lie on the lines of the picture. Leave out the ruler and the keys. Notes are not moved to these lines.</p></section>
      <section><h2>The left edge is at</h2><div class="stepper start"><button class="less" aria-label="One beat earlier">−</button><output></output><button class="more" aria-label="One beat later">+</button></div></section>
      <section><h2>Tempo</h2>${tempoHtml}<p class="info">BPM is not read from the picture. Set it here.</p></section>
      <section><h2>Velocity markers below the notes</h2><div class="seg"><button data-lane="">Not visible</button><button data-lane="1">Mark them</button></div></section>
      <div class="actions"><p class="status" role="status"></p><div><button class="share read">Read notes</button><button class="again">Other picture</button></div></div>
    </div>
    <div data-page="check">
      <div class="viewer"><canvas></canvas></div>
      <p class="found"></p>
      <ul class="remarks"></ul>
      <section><h2>Drums, from top to bottom</h2><p class="info">Which drum a row is, is a guess from the distance between the rows. Compare with the picture.</p><div class="found-lanes"></div></section>
      <div class="actions"><p class="status" role="status"></p><div><button class="share use"></button><button class="back">Back</button></div></div>
    </div>`);

  constructor(private readonly current: () => Pattern, private readonly done: (r: Imported) => void) {
    const r = this.sheet.body, [mark, check] = r.querySelectorAll('canvas'), files = $<HTMLInputElement>('input[type=file]', r);
    this.sheet.title = 'Import';
    $('.close', this.sheet.root).textContent = 'Cancel';
    this.view = new Viewer(mark, edges => { if (edges && this.picture) this.view.area = snapArea(this.picture, this.view.area!); this.drawArea(); });
    this.checkView = new Viewer(check, () => {});
    this.checkView.close = true;
    this.showTempo = tempo($('[data-page=area]', r), () => this.bpm, bpm => { this.bpm = bpm; this.showTempo(); });
    files.onchange = () => { this.queue = [...files.files ?? []]; files.value = ''; this.total = this.queue.length; if (this.total) { this.begin(); void this.next(); } };
    r.addEventListener('click', e => this.click((e.target as HTMLElement).closest<HTMLElement>('button')));
    r.addEventListener('change', e => { const s = (e.target as HTMLElement).closest<HTMLSelectElement>('select'); if (s) { this.drums[Number(s.dataset.lane)] = (s.value || null) as Drum | 'row' | null; this.drawCheck(false); } });
  }
  private readonly checkView: Viewer;

  open() {
    this.turn++;
    this.adding = false; this.draft = null; this.last = null; this.queue = [];
    this.bpm = this.current().bpm;
    this.page('choose');
    this.sheet.open();
  }

  private page(name: 'choose' | 'area' | 'check') {
    this.sheet.body.querySelectorAll<HTMLElement>('[data-page]').forEach(p => { p.hidden = p.dataset.page !== name; });
    this.sheet.body.scrollTop = 0;
    const n = this.total - this.queue.length;
    this.sheet.title = name === 'choose' ? 'Import' : `${name === 'area' ? 'Mark the grid' : 'Check'}${this.total > 1 ? ` · ${n} of ${this.total}` : ''}`;
    if (name === 'choose') { this.say(''); this.press(); }
  }
  private get shown() { return [...this.sheet.body.querySelectorAll<HTMLElement>('[data-page]')].find(p => !p.hidden)!; }
  private say(text: string) { $('.remarks', this.shown).textContent = text; }
  private press() {
    const a = this.view.area, on = (sel: string, is: (b: HTMLElement) => boolean) => this.sheet.body.querySelectorAll<HTMLElement>(sel).forEach(b => { b.classList.toggle('on', is(b)); b.setAttribute('aria-pressed', String(is(b))); });
    on('[data-adding]', b => !!b.dataset.adding === this.adding);
    on('[data-bars]', b => Number(b.dataset.bars) * 4 === a?.beats);
    on('[data-step]', b => Number(b.dataset.step) === a?.step);
    on('button[data-lane]', b => !!b.dataset.lane === !!this.view.lane);
  }

  private begin() {
    const p = this.current();
    this.start = this.adding ? p.bars * TICKS_PER_BAR : 0;
    this.draft = { pattern: this.adding ? structuredClone(p) : { name: 'Imported pattern', bpm: p.bpm, bars: 1, lanes: [] }, pictures: [], read: [], step: 240, lost: false };
  }

  private async next(): Promise<void> {
    const file = this.queue.shift(), mine = ++this.turn;
    if (!file) return;
    if (this.shown.dataset.page === 'choose') this.say('Opening the picture…');
    let canvas: HTMLCanvasElement, picture: Picture;
    try {
      const image = await createImageBitmap(file), k = Math.min(1, LARGEST / Math.max(image.width, image.height));
      canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * k); canvas.height = Math.round(image.height * k);
      const g = canvas.getContext('2d', { willReadFrequently: true })!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
      picture = g.getImageData(0, 0, canvas.width, canvas.height);
    } catch {
      if (mine !== this.turn) return;
      this.total--;
      if (this.queue.length) return this.next();
      this.page('choose');
      return this.say(`"${file.name}" could not be opened as a picture.`);
    }
    if (mine !== this.turn) return;
    this.picture = picture;
    this.view.image = this.checkView.image = canvas;
    this.view.area = null;
    const same = this.last?.width === picture.width && this.last.height === picture.height ? this.last : null;
    this.page('area');
    if (same) { this.view.area = { ...same.area }; this.view.lane = same.lane && { ...same.lane }; this.view.close = true; this.say('The same area as in the picture before. Check that it still fits.'); this.drawArea(); } else await this.find();
  }

  private async find() {
    const p = this.picture!, mine = this.turn;
    this.view.area = null; this.view.lane = null; this.view.close = false;
    this.say('Looking for the grid…');
    this.drawArea();
    await paint();
    let g: ReturnType<typeof findGrid> = null;
    try { g = findGrid(p); } catch { /* the area is marked by hand */ }
    if (mine !== this.turn) return;
    this.view.area = g ? { left: g.left, right: g.right, top: g.top, bottom: g.bottom, beats: g.beats, step: g.step } : { left: p.width * 0.15, right: p.width * 0.9, top: p.height * 0.3, bottom: p.height * 0.7, beats: 8, step: 240 };
    this.view.close = !!g;
    this.say(!g ? 'No grid was found. Move the corners to the notes and set the length.' : g.sure ? 'Found a grid. Check the edges and the length.' : 'Found lines, but it is not clear which ones are bars. Check the edges and the length.');
    this.drawArea();
  }

  private drawArea() {
    const r = $('[data-page=area]', this.sheet.body), a = this.view.area;
    this.view.draw(); this.press(); this.showTempo();
    $('.close-up', r).textContent = this.view.close ? 'Whole picture' : 'Zoom to area';
    r.querySelectorAll<HTMLButtonElement>('button').forEach(b => { b.disabled = !a && !b.classList.contains('again'); });
    if (!a) return;
    $('.beats output', r).innerHTML = `<b>${a.beats}</b> ${a.beats === 1 ? 'beat' : 'beats'}${a.beats % 4 ? '' : `<small>${count(a.beats / 4, 'bar')}</small>`}`;
    $('.start output', r).innerHTML = `Bar <b>${Math.floor(this.start / TICKS_PER_BAR) + 1}</b> beat <b>${(this.start / PPQ) % 4 + 1}</b>`;
    const over = this.start + a.beats * PPQ > MAX_BARS * TICKS_PER_BAR;
    $<HTMLButtonElement>('.read', r).disabled = over;
    $('.status', r).textContent = over ? `A pattern can have ${MAX_BARS} bars at most.` : '';
  }

  private click(b: HTMLElement | null) {
    if (!b) return;
    const a = this.view.area, is = (c: string) => b.classList.contains(c), group = b.parentElement!.classList;
    if (b.dataset.adding !== undefined) { this.adding = !!b.dataset.adding; return this.press(); }
    if (is('again')) { this.turn++; return this.page('choose'); }
    if (is('back')) { this.page('area'); this.say(''); return this.drawArea(); }
    if (is('use')) return void this.use();
    if (!a) return;
    if (is('read')) return void this.read();
    if (is('find')) return void this.find();
    if (is('close-up')) this.view.close = !this.view.close;
    else if (b.dataset.bars) a.beats = Number(b.dataset.bars) * 4;
    else if (b.dataset.step) a.step = Number(b.dataset.step);
    else if (b.dataset.lane !== undefined) this.markLane(!!b.dataset.lane);
    else if (group.contains('beats')) a.beats = Math.min(MAX_BARS * 4, Math.max(1, a.beats + (is('less') ? -1 : 1)));
    else if (group.contains('start')) this.start = Math.min((MAX_BARS * 4 - 1) * PPQ, Math.max(0, this.start + (is('less') ? -PPQ : PPQ)));
    else return;
    this.drawArea();
  }

  private markLane(on: boolean) {
    const a = this.view.area!, h = this.picture!.height;
    if (!on) { this.view.lane = null; this.say(''); return; }
    const top = Math.min(h - 40, a.bottom + (a.bottom - a.top) * 0.04 + 6);
    this.view.lane ??= { top, bottom: Math.min(h, top + Math.max(40, (a.bottom - a.top) * 0.25)) };
    this.say('Move the blue edges: top at velocity 127, bottom at 0.');
  }

  private async read() {
    const p = this.picture!, a = this.view.area!, l = this.view.lane, status = $('[data-page=area] .status', this.sheet.body), mine = this.turn;
    status.textContent = 'Reading…';
    await paint();
    if (mine !== this.turn) return;
    try { this.reading = readNotes(p, a, l && { left: a.left, right: a.right, ...l }); } catch (err) {
      status.textContent = `The notes could not be read: ${err instanceof Error ? err.message : err}. Please send this text with the screenshot.`;
      return;
    }
    status.textContent = '';
    if (!this.reading.lanes.length) { status.textContent = this.reading.remarks[0]; return; }
    this.drums = this.reading.lanes.map(x => x.drum ?? 'row');
    this.page('check');
    this.checkView.area = a; this.checkView.lane = null;
    this.drawCheck(true);
  }

  private drawCheck(rows: boolean) {
    const r = $('[data-page=check]', this.sheet.body), { lanes, remarks, precision } = this.reading!, all = lanes.flatMap(l => l.notes), unsure = all.filter(n => n.uncertain).length;
    this.checkView.marks = lanes.flatMap((l, i) => (this.drums[i] ? l.notes.map(n => ({ ...n.box, color: COLORS[i % 8], unsure: !!n.uncertain })) : []));
    this.checkView.draw();
    $('.found', r).innerHTML = `<b>${count(all.length, 'note')}</b> in ${count(lanes.length, 'row')}. ${unsure ? `<b>${unsure} to check</b>, marked with ?.` : 'None looked doubtful.'} Places are exact to about ±${Math.max(1, Math.round((precision * 60000) / this.bpm / PPQ))} ms.`;
    $('.remarks', r).innerHTML = remarks.map(t => `<li>${t}</li>`).join('');
    $('.use', r).textContent = this.queue.length ? 'Next picture' : 'Use these notes';
    $<HTMLButtonElement>('.use', r).disabled = this.drums.every(d => !d);
    if (!rows) return;
    const box = $('.found-lanes', r), names = Object.keys(DRUMS) as Drum[];
    box.innerHTML = lanes.map((l, i) => `<div data-row="${i}"  style="--c:${COLORS[i % 8]}"><canvas></canvas><label><select data-lane="${i}" aria-label="Drum of row ${i + 1}">${names.map(d => `<option value="${d}"${d === this.drums[i] ? ' selected' : ''}>${DRUMS[d].name}</option>`).join('')}<option value="row"${this.drums[i] === 'row' ? ' selected' : ''}>Other (${noteName(l.note)})</option><option value="">Leave out</option></select><small>${count(l.notes.length, 'note')}</small></label></div>`).reverse().join('');
    // The keys at the left of the row often show the name of the drum.
    const image = this.checkView.image!, a = this.view.area!;
    box.querySelectorAll('canvas').forEach(c => {
      const i = Number(c.parentElement!.dataset.row), b = lanes[i].box, h = b.bottom - b.top, wide = h * 9, left = Math.max(0, Math.min(a.left - wide * 0.62, image.width - wide));
      c.width = 540; c.height = 84;
      c.getContext('2d')!.drawImage(image, left, b.top - h * 0.2, wide, h * 1.4, 0, 0, 540, 84);
    });
  }

  private async use() {
    const d = this.draft!, a = this.view.area!, p = d.pattern, { lanes } = this.reading!, end = this.start + a.beats * PPQ, mine = this.turn;
    lanes.forEach((l, i) => {
      const drum = this.drums[i];
      if (!drum) return;
      const own = (list: Lane[]) => { const name = noteName(l.note); let x = list.find(q => (drum === 'row' ? !q.drum && q.name === name : q.drum === drum)); if (!x) list.push(x = drum === 'row' ? { name, drum: null, note: l.note, notes: [] } : newLane(drum, [])); return x; };
      const into = own(p.lanes), raw = own(d.read);
      for (const n of l.notes) {
        const { box: _, ...note } = n, start = this.start + note.start;
        // Pictures may overlap.
        if (start >= end || into.notes.some(o => Math.abs(o.start - start) < 30)) continue;
        into.notes.push({ ...note, start }); raw.notes.push({ ...note, start });
      }
    });
    // The same order as in the picture, so that both are easy to compare.
    if (!this.adding) p.lanes.sort((x, y) => y.note - x.note);
    p.bpm = this.bpm;
    p.bars = Math.min(MAX_BARS, Math.max(this.adding ? p.bars : 1, ...p.lanes.flatMap(l => l.notes.map(n => Math.floor(n.start / TICKS_PER_BAR) + 1)), Math.ceil(end / TICKS_PER_BAR)));
    d.step = a.step;
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, blob = await this.crop();
    if (blob) { if (!await keepPicture(id, blob)) d.lost = true; d.pictures.push({ id, start: this.start, length: a.beats * PPQ }); }
    if (mine !== this.turn) return;
    this.last = { width: this.picture!.width, height: this.picture!.height, area: { ...a }, lane: this.view.lane };
    this.start = end;
    if (this.queue.length) return this.next();
    this.sheet.close();
    this.done(d);
  }

  /** The rows with notes, for the strip above the grid. */
  private crop(): Promise<Blob | null> {
    const a = this.view.area!, boxes = this.reading!.lanes.map(l => l.box), h = boxes[0].bottom - boxes[0].top, top = Math.max(a.top, Math.min(...boxes.map(b => b.top)) - h * 0.5), bottom = Math.min(a.bottom, Math.max(...boxes.map(b => b.bottom)) + h * 0.5), c = document.createElement('canvas');
    c.width = Math.min(3000, Math.round(a.right - a.left)); c.height = Math.min(600, Math.round(bottom - top));
    c.getContext('2d')!.drawImage(this.view.image!, a.left, top, a.right - a.left, bottom - top, 0, 0, c.width, c.height);
    return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85));
  }
}
