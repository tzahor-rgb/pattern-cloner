import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { encodeMp3, MP3_RATE } from '../src/index.ts';

/** An independent decoder. Where there is none, only the structure is checked. */
const ffmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
function decode(mp3: Uint8Array) {
  const r = spawnSync('ffmpeg', ['-v', 'warning', '-i', '-', '-f', 'f32le', '-'], { input: mp3, maxBuffer: 1e9 });
  return { y: new Float32Array(new Uint8Array(r.stdout).buffer), warnings: String(r.stderr) };
}
let seed = 1;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** Hits of noise and falling tones out of silence, the hardest thing for an MP3. */
function hits(n: number) {
  const x = new Float32Array(n);
  for (let at = 1000; at < n; at += 3000 + Math.floor(random() * 9000)) {
    const tone = random() < 0.5, size = 0.2 + random() * 0.5;
    for (let i = 0; i < 9000 && at + i < n; i++) x[at + i] += size * Math.exp(-i / 1500) * (tone ? Math.sin(400 * Math.exp(-i / 3000) * i / 5000) : random() * 2 - 1);
  }
  return x.map(v => Math.max(-0.95, Math.min(0.95, v)));
}
const quality = (x: Float32Array, y: Float32Array) => { let e = 0, p = 0; x.forEach((v, i) => { e += (v - y[i]) ** 2; p += v * v; }); return 10 * Math.log10(p / e); };

describe('structure', () => {
  const x = hits(MP3_RATE + 777), m = encodeMp3(x), v = new DataView(m.buffer);
  it('is whole frames of the same kind', () => {
    expect(m.length % 576).toBe(0);
    for (let at = 0; at < m.length; at += 576) expect(v.getUint32(at)).toBe(0xfffbb4c4);
  });
  it('says how much silence to cut', () => {
    const frames = v.getUint32(29), gap = (m[21 + 37] << 16) | (m[21 + 38] << 8) | m[21 + 39];
    expect(String.fromCharCode(...m.subarray(21, 25))).toBe('Info');
    expect(frames).toBe(m.length / 576 - 1);
    expect(frames * 1152 - (gap >> 12) - (gap & 4095)).toBe(x.length);
  });
  it('encodes nothing and next to nothing', () => {
    for (const n of [0, 1, 1151, 1152, 1153]) expect(encodeMp3(new Float32Array(n)).length % 576).toBe(0);
  });
});

describe.skipIf(!ffmpeg)('decoded by ffmpeg', () => {
  it('has the same length and the same place in time, whatever the length', () => {
    for (const n of [5000, 48000, 50001, 96777]) {
      const x = hits(n), { y, warnings } = decode(encodeMp3(x));
      expect(warnings).toBe('');
      expect(y.length).toBe(n);
      expect(quality(x, y)).toBeGreaterThan(12);
    }
  });
  it('keeps a single tone clean', () => {
    const x = Float32Array.from({ length: 48000 }, (_, i) => 0.8 * Math.sin(i * 0.03)), { y } = decode(encodeMp3(x));
    expect(quality(x.slice(2000, 46000), y.slice(2000, 46000))).toBeGreaterThan(22);
  });
  it('survives full noise and hard clicks', () => {
    const noise = Float32Array.from({ length: 48000 }, () => random() * 2 - 1), clicks = Float32Array.from({ length: 48000 }, (_, i) => (i % 701 ? 0 : i % 1402 ? 1 : -1));
    for (const x of [noise, clicks]) { const { y, warnings } = decode(encodeMp3(x)); expect(warnings).toBe(''); expect(y.length).toBe(48000); expect(quality(x, y)).toBeGreaterThan(8); }
  });
});
