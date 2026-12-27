import type { Answer, Job } from '../audio/mp3.worker.ts';
import Mp3Worker from '../audio/mp3.worker.ts?worker';
import type { Samples } from '../audio/render.ts';
import type { KitId } from '../kits/kits.ts';
import { clock, LENGTHS, letter, loadSong, MOST_BARS, MOST_SECONDS, saveSong, seconds, songFile, type Choice, type Song } from '../lib/song.ts';
import { canShare, onDesk, save } from '../lib/hand.ts';
import { $, escape, fmt } from './dom.ts';
import { about } from './savedsheet.ts';
import { Sheet } from './sheet.ts';
import { tempo, tempoHtml } from './tempo.ts';

export interface SongHost {
  /** The deck in the grid. */
  open(): string;
  choices(): Choice[];
  samples(kits: KitId[]): Promise<Samples>;
  /** For drums without a machine of their own. */
  kit(): KitId;
  quiet(): void;
}

/** One MP3 of everything together: patterns one after the other, each as long as it should be. */
export class SongSheet {
  private song: Song = { steps: [], bpm: null };
  private file: { file: File; url: string } | null = null;
  private worker: Worker | null = null;
  private turn = 0;
  private readonly showTempo: () => void;
  private readonly sheet = new Sheet(`
    <section><h2>Tempo of the whole file</h2>${tempoHtml}<p class="remarks"></p></section>
    <section><h2>Parts, in this order</h2><ol class="song"></ol></section>
    <section><h2>Add a part at the end</h2><div class="add"></div></section>
    <div class="actions one"><p class="total"></p><p class="status" role="status"></p><audio class="heard" controls hidden></audio><progress max="1" hidden></progress><div><button class="share">Make MP3</button></div></div>`);

  constructor(private readonly host: SongHost) {
    const r = this.sheet.body;
    this.sheet.title = 'MP3';
    this.showTempo = tempo(r, () => this.bpm, bpm => { this.song.bpm = bpm; this.changed(); });
    this.sheet.root.addEventListener('close', () => this.reset());
    r.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest('button'), i = Number(b?.closest<HTMLElement>('li')?.dataset.i), steps = this.song.steps;
      if (!b) return;
      if (b.dataset.add) {
        // The first one was long because it was alone.
        if (steps.length === 1 && steps[0].bars === 64) steps[0].bars = 16;
        steps.push({ id: b.dataset.add, bars: 16 });
      } else if (b.classList.contains('remove')) steps.splice(i, 1);
      else if (b.classList.contains('up')) steps.splice(i - 1, 0, ...steps.splice(i, 1));
      else if (b.dataset.by) steps[i].bars = LENGTHS[LENGTHS.indexOf(steps[i].bars) + Number(b.dataset.by)] ?? steps[i].bars;
      else if (b.classList.contains('share')) return void (this.file ? this.share() : this.make());
      else return;
      this.changed();
    });
  }

  open() {
    const all = this.host.choices();
    this.host.quiet();
    this.song = loadSong(localStorage, this.host.open(), id => all.some(c => c.id === id));
    this.reset(); this.draw(); this.sheet.open();
  }

  private get parts() { const all = this.host.choices(); return this.song.steps.flatMap(s => { const c = all.find(x => x.id === s.id); return c ? [{ ...s, ...c }] : []; }); }
  private get bpm() { return this.song.bpm ?? this.parts[0]?.work.bpm ?? 120; }
  private status(text: string) { $('.status', this.sheet.body).textContent = text; }

  private changed() { saveSong(localStorage, this.song); this.reset(); this.draw(); }
  /** What was made no longer fits. */
  private reset() {
    this.turn++;
    this.worker?.terminate(); this.worker = null;
    const a = $<HTMLAudioElement>('.heard', this.sheet.body);
    a.pause(); a.removeAttribute('src'); a.hidden = true;
    if (this.file) URL.revokeObjectURL(this.file.url);
    this.file = null;
    this.status('');
    this.drawAction();
  }

  private draw() {
    const r = this.sheet.body, parts = this.parts, bpm = this.bpm, bars = parts.reduce((n, p) => n + p.bars, 0), off = parts.flatMap((p, i) => (p.work.bpm === bpm ? [] : [`${letter(i)} (${fmt(p.work.bpm)})`]));
    this.showTempo();
    $('.remarks', r).textContent = off.length ? `Made at another tempo: ${off.join(', ')}. In this file everything plays at ${fmt(bpm)}.` : '';
    $('.song', r).innerHTML = parts.map((p, i) => `<li data-i="${i}"><b>${letter(i)}</b><div class="what"><span>${escape(p.work.name)}</span><small>${p.tag} · ${about(p.work)}</small></div><button class="up" aria-label="Move up"${i ? '' : ' disabled'}>↑</button><button class="remove" aria-label="Remove">✕</button>
      <div class="long"><button data-by="-1" aria-label="Shorter"${p.bars === LENGTHS[0] ? ' disabled' : ''}>−</button><span>${p.bars} ${p.bars === 1 ? 'bar' : 'bars'} · ${clock(seconds(p.bars, bpm))}</span><button data-by="1" aria-label="Longer"${p.bars === LENGTHS[LENGTHS.length - 1] ? ' disabled' : ''}>+</button></div></li>`).join('');
    $('.add', r).innerHTML = this.host.choices().map(c => `<button data-add="${escape(c.id)}"><span>${escape(c.work.name)}</span><small>${c.tag} · ${fmt(c.work.bpm)} BPM</small></button>`).join('') || '<p>No pattern has notes yet.</p>';
    $('.total', r).textContent = parts.length ? `${bars} ${bars === 1 ? 'bar' : 'bars'}, ${clock(seconds(bars, bpm))}` : 'No parts yet';
    if (this.tooLong(bars)) this.status(`The limit is ${MOST_BARS} bars and ${MOST_SECONDS / 60} minutes. Shorten or remove a part.`);
    this.drawAction();
  }
  private tooLong(bars: number) { return bars > MOST_BARS || seconds(bars, this.bpm) > MOST_SECONDS; }
  private drawAction() {
    const b = $<HTMLButtonElement>('.share', this.sheet.body), bars = this.parts.reduce((n, p) => n + p.bars, 0);
    b.textContent = this.worker ? 'Making the MP3…' : this.file ? `${onDesk() ? 'Save' : 'Share'} MP3 (${(this.file.file.size / 1e6).toFixed(1)} MB)` : 'Make MP3';
    b.disabled = !!this.worker || !bars || this.tooLong(bars);
    $('progress', this.sheet.body).hidden = !this.worker;
  }

  private async make() {
    this.reset();
    const mine = this.turn, parts = this.parts, bpm = this.bpm, kit = this.host.kit(), bar = $<HTMLProgressElement>('progress', this.sheet.body), worker = this.worker = new Mp3Worker();
    const fail = (text: string) => { if (mine !== this.turn) return; this.reset(); this.status(`The MP3 could not be made: ${text}.`); };
    bar.value = 0;
    this.drawAction();
    worker.onerror = () => fail('the encoder did not start');
    worker.onmessage = (e: MessageEvent<Answer>) => {
      const a = e.data;
      if (mine !== this.turn) return;
      if ('done' in a) { bar.value = a.done; return; }
      if ('error' in a) return fail(a.error);
      worker.terminate(); this.worker = null;
      const file = new File([a.bytes], songFile(parts.map(p => p.work.name), bpm), { type: 'audio/mpeg' }), url = URL.createObjectURL(file), sound = $<HTMLAudioElement>('.heard', this.sheet.body);
      this.file = { file, url };
      sound.src = url; sound.hidden = false;
      this.status(`Ready: ${file.name}`);
      this.drawAction();
    };
    try {
      const samples = await this.host.samples([...new Set(parts.flatMap(p => p.work.lanes.map(l => l.kit ?? kit)))]);
      const job: Job = { parts: parts.map(p => ({ pattern: { name: p.work.name, bpm, bars: p.work.bars, lanes: p.work.lanes }, bars: p.bars })), bpm, samples, kit };
      if (mine === this.turn) worker.postMessage(job);
    } catch (err) { fail(err instanceof Error ? err.message : String(err)); }
  }

  /** Only after a tap of its own: iOS opens the share menu at no other time. */
  private async share() {
    const files = [this.file!.file];
    if (!canShare(files)) { save(files[0]); this.status(`Saved to your downloads: ${files[0].name}`); return; }
    try { await navigator.share({ files }); } catch (err) {
      if ((err as DOMException).name !== 'AbortError') this.status(`Sharing did not work (${(err as Error).message || (err as DOMException).name}). Tap Share again.`);
    }
  }
}
