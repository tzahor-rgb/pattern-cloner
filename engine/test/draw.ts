import { PPQ } from '../src/index.ts';
import { random } from './random.ts';

/** Draws pictures like the MIDI editor of Live, with known notes. Edges may lie between pixels. */
export interface Scene {
  theme: 'dark' | 'mid' | 'light';
  note: [number, number, number];
  rowHeight: number; beatWidth: number; beats: number; step: number;
  /** Rows from the bottom that have notes, and how many rows there are. */
  rows: number; notes: { row: number; start: number; length: number; velocity: number }[];
  shade: boolean; border: boolean; names: boolean; lane: boolean; playhead: number | null; margin: number;
  /** After drawing: scale down, blur and noise, like a video. */
  scale: number; blur: number; noise: number;
}
const THEMES = {
  dark: { app: 42, white: 54, black: 46, ink: 255, line: [0.05, 0.1, 0.18], sep: 38, text: 180 },
  mid: { app: 120, white: 146, black: 134, ink: 0, line: [0.06, 0.13, 0.25], sep: 128, text: 20 },
  light: { app: 200, white: 228, black: 214, ink: 0, line: [0.06, 0.13, 0.25], sep: 206, text: 20 },
} as const;

export function draw(s: Scene, seed = 1) {
  const keys = 90, head = 40, under = s.lane ? 110 : 0, t = THEMES[s.theme], r = random(seed);
  const W = Math.ceil(keys + s.margin * 2 + s.beats * s.beatWidth) + 6, H = Math.ceil(head + s.rows * s.rowHeight + (s.lane ? 14 + under : 0) + 30), px = new Float32Array(W * H * 3).fill(t.app);
  const rect = (x0: number, y0: number, x1: number, y1: number, c: readonly number[], a = 1) => {
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) {
      const cover = a * (Math.min(x + 1, x1) - Math.max(x, x0)) * (Math.min(y + 1, y1) - Math.max(y, y0)), i = (y * W + x) * 3;
      for (let k = 0; k < 3; k++) px[i + k] += (c[k] - px[i + k]) * cover;
    }
  };
  const gray = (v: number) => [v, v, v], left = keys + s.margin, bottom = head + s.rows * s.rowHeight, end = W - 6;
  const black = (row: number) => [1, 3, 6, 8, 10].includes(row % 12);
  for (let row = 0; row < s.rows; row++) {
    const y = bottom - (row + 1) * s.rowHeight;
    rect(keys, y, end, y + s.rowHeight, gray(black(row) ? t.black : t.white));
    rect(keys, y, end, y + 1, gray(t.sep));
    rect(0, y + 1, keys - 4, y + s.rowHeight, gray(black(row) ? 20 : 235));
  }
  if (s.lane) rect(keys, bottom + 14, end, bottom + 14 + under, gray(t.white));
  for (let k = 0; k <= Math.round((s.beats * PPQ) / s.step); k++) {
    const tick = k * s.step, x = Math.round(left + (tick / PPQ) * s.beatWidth), level = tick % (4 * PPQ) === 0 ? 2 : tick % PPQ === 0 ? 1 : 0;
    rect(x, head, x + 1, bottom, gray(t.ink), t.line[level]);
    if (s.lane) rect(x, bottom + 14, x + 1, bottom + 14 + under, gray(t.ink), t.line[level]);
    if (level) for (let i = 0; i < 3; i++) rect(x + 4 + i * 6, 12, x + 8 + i * 6, 24, gray(t.text));
  }
  const text = (x: number, y: number, n: number, v: number) => { for (let i = 0; i < n; i++) if (r() < 0.8) { rect(x + i * 6, y, x + i * 6 + 1.5, y + 8, gray(v)); rect(x + i * 6, y + (r() < 0.5 ? 0 : 6), x + i * 6 + 4, y + 7.5, gray(v)); } };
  for (const n of s.notes) {
    const x0 = left + (n.start / PPQ) * s.beatWidth, x1 = left + ((n.start + n.length) / PPQ) * s.beatWidth, y0 = bottom - (n.row + 1) * s.rowHeight + 1, y1 = y0 + s.rowHeight - 1;
    const a = s.shade ? 0.3 + 0.7 * (n.velocity / 127) : 1, bg = black(n.row) ? t.black : t.white, fill = s.note.map(c => bg + (c - bg) * a);
    rect(x0, y0, x1, y1, s.border ? fill.map(c => c * 0.45) : fill);
    if (s.border) rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, fill);
    if (s.names && s.rowHeight >= 16 && x1 - x0 > 20) text(x0 + 4, y0 + 4, 2, 25);
    if (s.lane) { const y = bottom + 14 + under * (1 - n.velocity / 127); rect(x0 - 0.5, y, x0 + 1, bottom + 14 + under, s.note); rect(x0 - 3, y - 3, x0 + 4, y + 3, s.note); }
  }
  if (s.playhead !== null) rect(left + s.playhead * s.beatWidth, head, left + s.playhead * s.beatWidth + 2, bottom, gray(s.theme === 'light' ? 0 : 240));

  const w = Math.floor(W * s.scale), h = Math.floor(H * s.scale), out = new Uint8ClampedArray(w * h * 4), small = new Float32Array(w * h * 3), f = 1 / s.scale;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let area = 0; const sum = [0, 0, 0];
    for (let yy = Math.floor(y * f); yy < Math.min(H, (y + 1) * f); yy++) for (let xx = Math.floor(x * f); xx < Math.min(W, (x + 1) * f); xx++) {
      const c = (Math.min(xx + 1, (x + 1) * f) - Math.max(xx, x * f)) * (Math.min(yy + 1, (y + 1) * f) - Math.max(yy, y * f));
      area += c; for (let k = 0; k < 3; k++) sum[k] += c * px[(yy * W + xx) * 3 + k];
    }
    for (let k = 0; k < 3; k++) small[(y * w + x) * 3 + k] = sum[k] / area;
  }
  const at = (x: number, y: number, k: number) => small[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 3 + k], b = s.blur;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = (r() + r() - 1) * s.noise;
    for (let k = 0; k < 3; k++) out[(y * w + x) * 4 + k] = (at(x, y, k) + b * (at(x - 1, y, k) + at(x + 1, y, k) + at(x, y - 1, k) + at(x, y + 1, k))) / (1 + 4 * b) + n;
    out[(y * w + x) * 4 + 3] = 255;
  }
  return {
    picture: { width: w, height: h, data: out },
    area: { left: left * s.scale, right: (left + s.beats * s.beatWidth) * s.scale, top: head * s.scale, bottom: bottom * s.scale, beats: s.beats, step: s.step },
    lane: s.lane ? { left: left * s.scale, right: (left + s.beats * s.beatWidth) * s.scale, top: (bottom + 14) * s.scale, bottom: (bottom + 14 + under) * s.scale } : null,
  };
}

const COLORS: [number, number, number][] = [[255, 148, 166], [255, 165, 41], [204, 153, 39], [191, 251, 0], [26, 255, 47], [84, 195, 255], [92, 128, 226], [167, 167, 255], [216, 100, 228], [255, 54, 54]];

/** A random drum pattern as Live would show it. */
export function randomScene(seed: number, rough: boolean): Scene {
  const r = random(seed * 7 + 3), pick = <T>(a: readonly T[]) => a[Math.floor(r() * a.length)], bars = pick([1, 1, 2, 2, 4]), beats = bars * 4, step = 240;
  const swing = r() < 0.35 ? pick([40, 60, 80]) : 0, full = r() < 0.5, notes: Scene['notes'] = [], lanes = [0, 2, 3, 6, 10].filter(() => r() < 0.8);
  if (!lanes.length) lanes.push(0);
  for (const row of lanes) for (let i = 0; i < beats * 4; i++) {
    const p = row === 0 ? (i % 4 ? 0.12 : 0.95) : row === 6 ? 0.85 : row === 10 ? (i % 4 === 2 ? 0.8 : 0.03) : i % 8 === 4 ? 0.95 : 0.05;
    if (r() < p) notes.push({ row, start: i * step + (i % 2 ? swing : 0), length: full ? step - (i % 2 ? swing : 0) : pick([60, 120, 120, 180]), velocity: pick([127, 110, 100, 100, 80, 50]) });
  }
  return {
    theme: pick(['dark', 'mid', 'light'] as const), note: pick(COLORS), rowHeight: rough ? 16 + r() * 14 : 12 + r() * 18, beatWidth: (bars === 4 ? 70 : bars === 2 ? 110 : 190) + r() * 60, beats, step, rows: 13 + Math.floor(r() * 8), notes,
    shade: r() < 0.7, border: true, names: r() < 0.5, lane: r() < 0.5, playhead: r() < 0.3 ? r() * beats : null, margin: r() * 30,
    scale: rough ? 0.7 + r() * 0.3 : 1, blur: rough ? 0.12 + r() * 0.1 : 0, noise: rough ? 4 + r() * 5 : 0,
  };
}
