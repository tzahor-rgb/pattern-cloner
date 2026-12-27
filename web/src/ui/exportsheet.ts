import { fileStem, FILLS, type Pattern } from '@pattern-cloner/engine';
import { exportFiles, zipFile, type ExportChoice, type ExportResult } from '../lib/exports.ts';
import { canShare, onDesk, save } from '../lib/hand.ts';
import { $, escape } from './dom.ts';
import { Sheet } from './sheet.ts';
import { tempo, tempoHtml } from './tempo.ts';

const seg = (key: string, items: [string, string][]) => `<div class="seg" data-key="${key}">${items.map(([v, t]) => `<button data-value="${v}">${t}</button>`).join('')}</div>`;

export class ExportSheet {
  private readonly choice: ExportChoice = { separate: true, whole: true, live: true, json: false, separateNote: 'c3', liveTracks: 'drums', fill: null };
  private ready: ExportResult & { zip: File } | null = null;
  private turn = 0;
  private readonly showTempo: () => void;
  private readonly sheet = new Sheet(`
    <section><h2>Tempo</h2>${tempoHtml}</section>
    <section><h2>Length in bars</h2>${seg('fill', [['', 'As is'], ...FILLS.map(n => [String(n), String(n)] as [string, string])])}</section>
    <section><h2>Files</h2><div class="kinds">
      <button data-kind="separate"><b>Separate MIDI</b><span>One file per drum</span></button>
      <button data-kind="whole"><b>One MIDI file</b><span>Kick on C1, for a Drum Rack</span></button>
      <button data-kind="live"><b>Ableton Live Set</b><span>.als with MIDI clips only</span></button>
      <button data-kind="json"><b>Pattern file</b><span>JSON, for Patterner 27</span></button></div></section>
    <section><h2>Sound</h2><button class="mp3"><b>MP3 of all drums together</b><span>One or more parts in one file, to listen to</span></button></section>
    <section data-for="note"><h2>Note of separate drums</h2>${seg('separateNote', [['c3', 'C3 (Simpler)'], ['rack', 'Drum Rack note']])}</section>
    <section data-for="live"><h2>Tracks in the Live Set</h2>${seg('liveTracks', [['drums', 'One per drum'], ['one', 'Whole pattern on one']])}</section>
    <section><h2 class="count"></h2><p class="remarks"></p><div class="files"></div></section>
    <div class="actions"><p class="status" role="status"></p><div><button class="share">Share</button><button class="zip">Share as ZIP</button></div></div>`);

  constructor(private readonly pattern: () => Pattern, setBpm: (bpm: number) => void, mp3: () => void) {
    const r = this.sheet.body;
    $('.mp3', r).onclick = mp3;
    this.sheet.title = 'Export';
    this.showTempo = tempo(r, () => pattern().bpm, bpm => { setBpm(bpm); void this.refresh(); });
    r.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b || b.classList.contains('mp3')) return;
      const c = this.choice, key = b.parentElement?.dataset.key, kind = b.dataset.kind as 'live' | undefined;
      if (b.dataset.file) void this.share([this.ready!.files[Number(b.dataset.file)]]);
      else if (kind) { c[kind] = !c[kind]; void this.refresh(); }
      else if (key) { Object.assign(c, { [key]: key === 'fill' ? (b.dataset.value ? Number(b.dataset.value) : null) : b.dataset.value }); void this.refresh(); }
    });
    $('.share', r).onclick = () => void this.share(this.ready!.files);
    $('.zip', r).onclick = () => void this.share([this.ready!.zip]);
  }

  open() { this.showTempo(); $('[data-key=fill] button', this.sheet.body).textContent = `As is (${this.pattern().bars})`; this.sheet.open(); void this.refresh(); }

  private status(text: string) { $('.status', this.sheet.body).textContent = text; }

  /** iOS opens its share menu only right after a tap, so the files are made ahead of it. */
  private async refresh() {
    const mine = ++this.turn, p = this.pattern();
    this.ready = null;
    this.status('');
    this.draw();
    try {
      const result = p.lanes.some(l => l.notes.length) ? await exportFiles(p, this.choice) : { files: [], bars: p.bars, remarks: ['The pattern has no notes yet.'] };
      const zip = await zipFile(result.files, `${fileStem(p.name, p.bpm)}.zip`);
      if (mine !== this.turn) return;
      this.ready = { ...result, zip };
    } catch (err) {
      if (mine === this.turn) this.status(`The files could not be made: ${err instanceof Error ? err.message : err}`);
    }
    this.draw();
  }

  private draw() {
    const r = this.sheet.body, c = this.choice, ready = this.ready, press = (b: Element, on: boolean) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); };
    r.querySelectorAll<HTMLElement>('.seg').forEach(s => s.querySelectorAll<HTMLElement>('button').forEach(b => press(b, String(c[s.dataset.key as keyof ExportChoice] ?? '') === b.dataset.value)));
    r.querySelectorAll<HTMLElement>('[data-kind]').forEach(b => press(b, c[b.dataset.kind as 'live']));
    $('[data-for=note]', r).hidden = !c.separate && !(c.live && c.liveTracks === 'drums');
    $('[data-for=live]', r).hidden = !c.live;
    const n = ready?.files.length ?? 0;
    $<HTMLButtonElement>('.share', r).disabled = $<HTMLButtonElement>('.zip', r).disabled = !n;
    if (!ready) return;
    $('.share', r).textContent = onDesk() ? (n > 1 ? `Save ${n} files as ZIP` : 'Save') : n > 1 ? `Share ${n} files` : 'Share';
    $('.zip', r).hidden = onDesk();
    $('.count', r).textContent = n ? `Ready: ${n} ${n === 1 ? 'file' : 'files'}, ${ready.bars} bars. ${onDesk() ? 'Click one to save only that' : 'Tap one to share only that'}` : 'Nothing to share';
    $('.remarks', r).textContent = ready.remarks.join(' ');
    $('.files', r).innerHTML = ready.files.map((f, i) => `<button data-file="${i}">${escape(f.name)}</button>`).join('');
  }

  private async share(files: File[]) {
    this.status('');
    if (!canShare(files)) {
      const file = files.length > 1 ? this.ready!.zip : files[0];
      save(file);
      this.status(`Saved to your downloads: ${file.name}`);
      return;
    }
    try {
      await navigator.share({ files });
    } catch (err) {
      // Closing the share menu also ends up here.
      if ((err as DOMException).name !== 'AbortError') this.status(`Sharing did not work (${(err as Error).message || (err as DOMException).name}). Try "Share as ZIP".`);
    }
  }
}
