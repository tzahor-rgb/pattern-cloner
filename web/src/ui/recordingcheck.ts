import { $ } from './dom.ts';
import { Sheet } from './sheet.ts';

const LAST = 'pattern-cloner:check';

/** Measures what this phone can do with a screen recording. Nothing leaves the device. The result is text to send back. */
export class RecordingCheck {
  private lines: string[] = [];
  private readonly sheet = new Sheet(`
    <p class="info">Finds out how long a screen recording this iPhone can handle. Choose one from Photos, then share or copy the result. Try a short one first, then a long one. The recording stays on this phone.</p>
    <label class="pick big">Choose a recording<input type="file" accept="video/*"></label>
    <pre class="report"></pre>
    <div class="two"><button class="share">Share result</button><button class="copy">Copy</button></div>`);

  constructor() {
    const r = this.sheet.body, input = $<HTMLInputElement>('input', r);
    this.sheet.title = 'Recording check';
    input.onchange = () => { const f = input.files?.[0]; input.value = ''; if (f) void this.run(f); };
    $('.share', r).onclick = () => void navigator.share?.({ text: this.lines.join('\n') }).catch(() => {});
    $('.copy', r).onclick = () => void navigator.clipboard.writeText(this.lines.join('\n')).then(() => { $('.copy', r).textContent = 'Copied'; setTimeout(() => { $('.copy', r).textContent = 'Copy'; }, 1500); }, () => {});
  }

  open() {
    // Safari closes a page that takes too much memory. The last lines then show how far it came.
    const last = localStorage.getItem(LAST);
    if (last && !this.lines.length) { this.lines = [...last.split('\n'), 'The page closed during this step.']; localStorage.removeItem(LAST); }
    this.show();
    this.sheet.open();
  }
  private show() {
    $('.report', this.sheet.body).textContent = this.lines.join('\n');
    $('.two', this.sheet.body).hidden = !this.lines.length;
  }
  private say(line: string) { this.lines.push(line); try { localStorage.setItem(LAST, this.lines.join('\n')); } catch { /* only a safety net */ } this.show(); }

  private async run(file: File) {
    const input = $<HTMLInputElement>('input', this.sheet.body);
    input.disabled = true;
    this.lines = [];
    this.say(`Pattern Cloner recording check\n${navigator.userAgent}`);
    this.say(`File: ${(file.size / 1e6).toFixed(1)} MB, ${file.type || 'unknown type'}`);
    this.say(`WebCodecs: video ${'VideoDecoder' in window ? 'yes' : 'no'}, audio ${'AudioDecoder' in window ? 'yes' : 'no'}`);
    const step = async (name: string, f: () => Promise<string>) => {
      const t = performance.now();
      this.say(`${name}...`);
      let result: string;
      try { result = await f(); } catch (err) { result = `failed (${err instanceof Error ? `${err.name}: ${err.message}` : err})`; }
      this.lines.pop();
      this.say(`${name}: ${result} [${((performance.now() - t) / 1000).toFixed(1)} s]`);
    };
    const url = URL.createObjectURL(file), v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    const event = (name: string, seconds: number) => new Promise<void>((ok, fail) => {
      const timer = setTimeout(() => end(new Error(`no answer after ${seconds} s`)), seconds * 1000);
      const good = () => end(), bad = () => end(new Error(v.error?.message || 'the video cannot be read'));
      const end = (err?: Error) => { clearTimeout(timer); v.removeEventListener(name, good); v.removeEventListener('error', bad); if (err) fail(err); else ok(); };
      v.addEventListener(name, good); v.addEventListener('error', bad);
    });
    await step('Open', async () => {
      const ready = event('loadeddata', 30);
      v.src = url; v.load();
      await ready;
      return `${v.videoWidth} x ${v.videoHeight}, ${v.duration.toFixed(1)} s`;
    });
    if (v.videoWidth) {
      const canvas = document.createElement('canvas'), g = canvas.getContext('2d', { willReadFrequently: true })!;
      canvas.width = v.videoWidth; canvas.height = v.videoHeight;
      const grab = async (t: number) => {
        const ready = event('seeked', 10);
        v.currentTime = t;
        await ready;
        g.drawImage(v, 0, 0);
        const d = g.getImageData(0, 0, canvas.width, canvas.height).data;
        let sum = 0;
        for (let i = 0; i < d.length; i += 4004) sum = (sum * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0;
        return sum;
      };
      const frames = (times: number[]) => async () => {
        const t = performance.now(), seen = new Set<number>();
        for (const x of times) seen.add(await grab(x));
        return `${times.length} frames, ${((performance.now() - t) / times.length).toFixed(0)} ms each, ${seen.size} different`;
      };
      const length = v.duration;
      await step('Frames across the recording', frames(Array.from({ length: 20 }, (_, i) => (length * (i + 0.5)) / 20)));
      await step('Frames in a row', frames(Array.from({ length: 20 }, (_, i) => Math.min(length - 0.05, length / 2 + i / 30))));
    }
    v.removeAttribute('src'); v.load();
    URL.revokeObjectURL(url);
    await step('Sound', async () => {
      const data = await file.arrayBuffer();
      const b = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(data);
      const x = b.getChannelData(0);
      let peak = 0;
      for (let i = 0; i < x.length; i += 7) peak = Math.max(peak, Math.abs(x[i]));
      return `${b.duration.toFixed(1)} s, ${b.numberOfChannels} channels, ${peak < 0.001 ? 'silent' : `peak ${peak.toFixed(2)}`}`;
    });
    this.say('Finished.');
    localStorage.removeItem(LAST);
    input.disabled = false;
  }
}
