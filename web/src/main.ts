import { demoPattern, fileStem, FILLS, MAX_BPM, MIN_BPM } from '@pattern-cloner/engine';
import { exportFiles, zipFile, type ExportChoice, type ExportResult } from './lib/exports.ts';
import { $, escape, fmt } from './ui/dom.ts';
import { previewHtml } from './ui/preview.ts';
import './style.css';

declare const __APP_VERSION__: string;

const pattern = demoPattern();
const choice: ExportChoice = { separate: true, whole: true, live: true, json: false, separateNote: 'c3', liveTracks: 'drums', fill: null };

const seg = (key: string, items: [string, string][]) => `<div class="seg" data-key="${key}">${items.map(([v, t]) => `<button data-value="${v}">${t}</button>`).join('')}</div>`;
$('#app').innerHTML = `
  <header><h1>Pattern Cloner</h1><small>${escape(__APP_VERSION__)}</small></header>
  <main>
    <section><h2>Test pattern, ${pattern.bars} bars</h2><div class="preview">${previewHtml(pattern)}</div></section>
    <section><h2>Tempo</h2><div class="tempo"><button id="slower" aria-label="Slower">−</button><label><input id="bpm" inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="BPM"><span>BPM</span></label><button id="faster" aria-label="Faster">+</button></div></section>
    <section><h2>Length in bars</h2>${seg('fill', [['', `As is (${pattern.bars})`], ...FILLS.map(n => [String(n), String(n)] as [string, string])])}</section>
    <section><h2>Files</h2><div class="kinds">
      <button data-kind="separate"><b>Separate MIDI</b><span>One file per drum</span></button>
      <button data-kind="whole"><b>One MIDI file</b><span>Kick on C1, for a Drum Rack</span></button>
      <button data-kind="live"><b>Ableton Live Set</b><span>.als with MIDI clips only</span></button>
      <button data-kind="json"><b>Pattern file</b><span>JSON, for Pattern Cloner</span></button></div></section>
    <section data-for="note"><h2>Note of separate drums</h2>${seg('separateNote', [['c3', 'C3 (Simpler)'], ['rack', 'Drum Rack note']])}</section>
    <section data-for="live"><h2>Tracks in the Live Set</h2>${seg('liveTracks', [['drums', 'One per drum'], ['one', 'Whole pattern on one']])}</section>
    <section><h2 id="count"></h2><p id="remarks" class="remarks"></p><div id="files"></div></section>
  </main>
  <footer><p id="status" role="status"></p><div><button id="share">Share</button><button id="zip">Share as ZIP</button></div></footer>`;

let ready: ExportResult & { zip: File } | null = null, turn = 0;
const status = (text: string) => { $('#status').textContent = text; };

/** iOS opens its share menu only right after a tap, so the files are made ahead of it. */
async function refresh() {
  const mine = ++turn;
  ready = null;
  draw();
  try {
    const result = await exportFiles(pattern, choice);
    const zip = await zipFile(result.files, `${fileStem(pattern.name, pattern.bpm)}.zip`);
    if (mine !== turn) return;
    ready = { ...result, zip };
    status('');
  } catch (err) {
    if (mine === turn) status(`The files could not be made: ${err instanceof Error ? err.message : err}`);
  }
  draw();
}

function draw() {
  document.querySelectorAll<HTMLElement>('.seg').forEach(s => s.querySelectorAll<HTMLElement>('button').forEach(b => {
    const on = String(choice[s.dataset.key as keyof ExportChoice] ?? '') === b.dataset.value;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
  }));
  document.querySelectorAll<HTMLElement>('[data-kind]').forEach(b => {
    const on = choice[b.dataset.kind as 'live'];
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
  });
  $('[data-for=note]').hidden = !choice.separate && !(choice.live && choice.liveTracks === 'drums');
  $('[data-for=live]').hidden = !choice.live;
  const n = ready?.files.length ?? 0;
  $<HTMLButtonElement>('#share').disabled = $<HTMLButtonElement>('#zip').disabled = !n;
  if (!ready) return;
  $('#share').textContent = n > 1 ? `Share ${n} files` : 'Share';
  $('#count').textContent = n ? `Ready: ${n} ${n === 1 ? 'file' : 'files'}, ${ready.bars} bars. Tap one to share only that` : 'Choose at least one kind of file';
  $('#remarks').textContent = ready.remarks.join(' ');
  $('#files').innerHTML = ready.files.map((f, i) => `<button data-file="${i}">${escape(f.name)}</button>`).join('');
}

async function share(files: File[]) {
  status('');
  if (!navigator.canShare?.({ files })) { status(files[0].type === 'application/zip' ? 'This browser cannot share files.' : 'This browser cannot share these files. Try "Share as ZIP".'); return; }
  try {
    await navigator.share({ files });
  } catch (err) {
    // Closing the share menu also ends up here.
    if ((err as DOMException).name !== 'AbortError') status(`Sharing did not work (${(err as Error).message || (err as DOMException).name}). Try "Share as ZIP".`);
  }
}

const bpmInput = $<HTMLInputElement>('#bpm');
function setBpm(value: number) {
  if (Number.isFinite(value)) pattern.bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(value * 100) / 100));
  bpmInput.value = fmt(pattern.bpm);
  void refresh();
}
bpmInput.onfocus = () => bpmInput.select();
bpmInput.onchange = () => setBpm(bpmInput.value.trim() ? Number(bpmInput.value.replace(',', '.')) : NaN);
bpmInput.onkeydown = e => { if (e.key === 'Enter') bpmInput.blur(); };
$('#slower').onclick = () => setBpm(pattern.bpm - 1);
$('#faster').onclick = () => setBpm(pattern.bpm + 1);
$('main').onclick = e => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  const key = b.parentElement?.dataset.key, kind = b.dataset.kind as 'live' | undefined;
  if (b.dataset.file) void share([ready!.files[Number(b.dataset.file)]]);
  else if (kind) { choice[kind] = !choice[kind]; void refresh(); }
  else if (key) { Object.assign(choice, { [key]: key === 'fill' ? (b.dataset.value ? Number(b.dataset.value) : null) : b.dataset.value }); void refresh(); }
};
$('#share').onclick = () => void share(ready!.files);
$('#zip').onclick = () => void share([ready!.zip]);

// Safari still zooms with two fingers when the page asks it not to.
document.addEventListener('gesturestart', e => e.preventDefault());
if (import.meta.env.PROD) void navigator.serviceWorker?.register('./sw.js').catch(() => {});
setBpm(pattern.bpm);
