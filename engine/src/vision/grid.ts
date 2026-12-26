import { PPQ } from '../pattern.ts';
import { clampBox, median, percentile, type Box, type Picture } from './image.ts';

/** Where the notes are in a picture, and what it shows. */
export interface GridArea extends Box {
  /** Beats between the left and the right edge. */
  beats: number;
  /** Distance of the grid lines in ticks. */
  step: number;
}
export interface GridGuess extends GridArea { sure: boolean }

interface Line { x: number; strength: number }

const brightness = (p: Picture) => {
  const out = new Float32Array(p.width * p.height), d = p.data;
  for (let i = 0, k = 0; i < out.length; i++, k += 4) out[i] = 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2];
  return out;
};

/** How much each column stands out from the columns beside it, in the middle of the given rows. Notes and text do not reach through most rows, so they drop out. */
function columns(light: Float32Array, width: number, rows: number[], reach: number): Float32Array {
  const out = new Float32Array(width), v = new Float32Array(rows.length);
  for (let x = reach; x < width - reach; x++) {
    for (let i = 0; i < rows.length; i++) { const at = rows[i] * width + x; v[i] = light[at] - (light[at - reach] + light[at + reach]) / 2; }
    out[x] = median(v);
  }
  return out;
}

/** Thin vertical lines, with their place between pixels. */
function linesOf(profile: Float32Array, reach: number, floor = 1.2): Line[] {
  const out: Line[] = [], least = Math.max(floor, 3 * median(profile.map(Math.abs)));
  for (let x = 2; x < profile.length - 2; x++) {
    const v = Math.abs(profile[x]);
    if (v < least || v < Math.abs(profile[x - 1]) || v <= Math.abs(profile[x + 1]) || v < Math.abs(profile[x - 2]) || v < Math.abs(profile[x + 2])) continue;
    let sum = 0, at = 0;
    for (let k = -1; k <= 1; k++) if (profile[x + k] * profile[x] > 0) { sum += Math.abs(profile[x + k]); at += Math.abs(profile[x + k]) * (x + k); }
    out.push({ x: at / sum + 0.5, strength: v });
  }
  // This filter leaves a shadow on both sides of a line.
  const real = out.filter(l => !out.some(o => o.strength > l.strength * 1.4 && Math.abs(o.x - l.x) <= reach + 1.5)), sign = (l: Line) => Math.sign(profile[Math.floor(l.x)]);
  // Grid lines are all darker or all brighter than what is beside them.
  const dark = real.reduce((n, l) => n + sign(l), 0);
  return dark ? real.filter(l => sign(l) * dark > 0) : real;
}

export interface Comb { first: number; period: number; count: number; strengths: number[] }

/** Evenly spaced lines. Lines that are missing or that do not belong are allowed. */
function comb(lines: Line[]): Comb | null {
  if (lines.length < 5) return null;
  const gaps = lines.slice(1).map((l, i) => l.x - lines[i].x).filter(g => g >= 4);
  let best: Comb | null = null, score = 0;
  for (const guess of new Set(gaps.map(g => Math.round(g * 2) / 2))) for (const start of lines.slice(0, 6)) {
    let period = guess, first = start.x, k = 0;
    const hit: { k: number; l: Line }[] = [{ k: 0, l: start }];
    for (const l of lines) {
      if (l.x <= first + period / 2) continue;
      const n = Math.round((l.x - first) / period), off = l.x - first - n * period;
      if (n <= k || Math.abs(off) > Math.max(1.3, period * 0.06)) continue;
      // A long gap is the end of the grid.
      if (n - k > 5) break;
      hit.push({ k: n, l }); k = n;
      // Least squares over the lines so far.
      const m = hit.length, sk = hit.reduce((s, h) => s + h.k, 0), sx = hit.reduce((s, h) => s + h.l.x, 0), kk = hit.reduce((s, h) => s + h.k * h.k, 0), kx = hit.reduce((s, h) => s + h.k * h.l.x, 0);
      period = (m * kx - sk * sx) / (m * kk - sk * sk); first = (sx - period * sk) / m;
    }
    // Most lines explained, few places without a line.
    const s = hit.length * (hit.length / (k + 1));
    if (hit.length >= 5 && s > score + 0.01) {
      score = s;
      const strengths = Array<number>(k + 1).fill(0);
      for (const h of hit) strengths[h.k] = h.l.strength;
      best = { first, period, count: k + 1, strengths };
    }
  }
  return best;
}

/** Do every `every`-th lines, beginning with one of them, stand out from the others? */
function rhythm(strengths: number[], every: number, high = 0.9): { first: number; contrast: number } | null {
  let best: { first: number; contrast: number } | null = null;
  if (strengths.length < every + 1) return null;
  for (let first = 0; first < every; first++) {
    const on = strengths.filter((_, i) => i % every === first), off = strengths.filter((v, i) => i % every !== first && v > 0);
    // Compared with the stronger ones of the others, so that a rhythm twice as fast is not overlooked.
    const contrast = percentile(on, 0.25) / (percentile(off, high) + 0.3);
    if (contrast > (best?.contrast ?? 1.15)) best = { first, contrast };
  }
  return best;
}

/** What the lines stand for: how many ticks apart they are, how many make a bar, and which is the first bar line. */
function meaning(strengths: number[]): { step: number; bar: number; first: number; sure: boolean } {
  let best: { step: number; bar: number; first: number; sure: boolean } | null = null, most = 0;
  // Lines per beat, the usual ones first.
  for (const every of [4, 8, 2, 3, 6]) {
    const beat = rhythm(strengths, every);
    if (!beat) continue;
    const bar = rhythm(strengths.filter((_, i) => i % every === beat.first), 4, 0.7), score = beat.contrast * (bar ? 1.2 : 1) * (every === 4 ? 1.5 : 1);
    if (score > most) { most = score; best = { step: PPQ / every, bar: every * 4, first: beat.first + (bar?.first ?? 0) * every, sure: !!bar }; }
  }
  return best ?? { step: PPQ / 4, bar: 16, first: 0, sure: false };
}

/** Looks for the note area of a piano roll: the tallest part of the picture that the same evenly spaced vertical lines run through. */
export function findGrid(p: Picture): GridGuess | null {
  const light = brightness(p), { width, height } = p, reach = Math.max(2, Math.round(width / 700)), strips = 30;
  const parts: (Comb & { from: number; to: number })[] = [];
  for (let s = 0; s < strips; s++) {
    const a = Math.floor((s * height) / strips), b = Math.floor(((s + 1) * height) / strips), rows: number[] = [];
    for (let y = a; y < b; y += Math.max(1, Math.floor((b - a) / 48))) rows.push(y);
    const c = comb(linesOf(columns(light, width, rows, reach), reach));
    if (c) parts.push({ ...c, from: a, to: b });
  }
  // The rhythm that most strips agree on, weighted by its width.
  const agree = (a: Comb, b: Comb) => Math.abs(a.period - b.period) < 0.35 && Math.abs(((a.first - b.first) / b.period + 1000.5) % 1 - 0.5) * b.period < 1.6;
  let seed: Comb | null = null, most = 0;
  for (const a of parts) { const n = parts.filter(b => agree(a, b)).reduce((s, b) => s + b.count * b.period, 0); if (n > most) { most = n; seed = a; } }
  if (!seed) return null;
  // Notes can look like lines in one strip. What most strips say about a line counts. A line at the very edge may show in a few strips only.
  const base = seed, same = parts.filter(b => agree(base, b)), of = (k: number) => same.flatMap(q => { const v = q.strengths[Math.round((base.first + k * base.period - q.first) / q.period)]; return v ? [v] : []; });
  let from = 0, to = base.count;
  while (of(from - 1).length >= Math.max(2, same.length * 0.08)) from--;
  while (of(to).length >= Math.max(2, same.length * 0.08)) to++;
  while (to - from > 5 && of(from).length < 2 && same.length > 3) from++;
  // A playhead on a line would drown out all the others.
  const cap = (list: number[]) => { const most = 4.5 * median(list.filter(v => v > 0)); return list.map(v => Math.min(v, most)); };
  const period = median(same.map(q => q.period)), origin = median(same.map(q => q.first - Math.round((q.first - base.first) / period) * period));
  seed = { first: origin + from * period, period, count: to - from, strengths: cap(Array.from({ length: to - from }, (_, i) => median(of(from + i)))) };

  // Which rows show those lines? A few rows together, because one row of a compressed picture is too noisy.
  const xs = seed.strengths.flatMap((v, k) => (v ? [{ x: Math.round(seed.first + k * seed.period - 0.5), v }] : [])).filter(l => l.x > reach && l.x < width - reach), blur = 3;
  const at = (x: number, y: number) => { let v = 0; for (let k = -1; k <= 1; k++) v += light[y * width + x + k] * (k ? 0.5 : 1); return v / 2 - (light[y * width + x - reach - 1] + light[y * width + x + reach + 1]) / 2; };
  // Dark lines or bright lines? The strips that show them decide.
  const some = same.flatMap(q => Array.from({ length: Math.ceil((q.to - q.from) / 4) }, (_, i) => q.from + i * 4)), signs = xs.map(l => Math.sign(median(some.map(y => at(l.x, y))))), sign = Math.sign(signs.reduce((a, c) => a + c, 0)) || 1;
  const rough = new Float32Array(height), flat = new Uint8Array(height), hidden = new Uint8Array(height);
  for (let y = 0; y < height; y++) {
    const c: number[][] = [[], [], []];
    for (let x = xs[0].x; x < xs[xs.length - 1].x; x += 3) for (let k = 0; k < 3; k++) c[k].push(p.data[(y * width + x) * 4 + k]);
    const mid = c.map(median);
    flat[y] = c.every(v => percentile(v, 0.95) - percentile(v, 0.05) < 40) ? 1 : 0;
    // A line under a note cannot be seen there, so it does not count.
    const covered = (x: number) => [0, 1, 2].some(k => Math.abs((p.data[(y * width + x - reach - 1) * 4 + k] + p.data[(y * width + x + reach + 1) * 4 + k]) / 2 - mid[k]) > 18);
    let sum = 0, weight = 0, total = 0;
    for (const [i, l] of xs.entries()) {
      if (signs[i] !== sign) continue;
      total += l.v;
      if (covered(l.x)) continue;
      sum += l.v * Math.max(-1, Math.min(1.2, (sign * at(l.x, y)) / (l.v * 0.6))); weight += l.v;
    }
    hidden[y] = weight < total * 0.12 ? 1 : 0;
    rough[y] = hidden[y] || !weight ? 0 : sum / weight;
  }
  const seen = Array.from(rough, (_, y) => median(rough.subarray(Math.max(0, y - blur), y + blur + 1)) > 0.45), tall: { a: number; b: number }[] = [];
  for (let y = 0; y < height; y++) {
    if (!seen[y]) continue;
    const last = tall[tall.length - 1];
    let bare = 0;
    if (last) for (let i = last.b; i < y; i++) bare += flat[i];
    // Rows full of notes hide the lines but are not flat. A flat band is a divider.
    if (last && bare <= 4 && y - last.b < height * 0.15) last.b = y + 1; else tall.push({ a: y, b: y + 1 });
  }
  const area = tall.sort((a, b) => (b.b - b.a) - (a.b - a.a))[0];
  if (!area || area.b - area.a < 20) return null;
  while (area.b < height && hidden[area.b]) area.b++;
  while (area.a > 0 && hidden[area.a - 1]) area.a--;

  const rows = Array.from({ length: Math.min(160, area.b - area.a) }, (_, i) => area.a + Math.floor(((i + 0.5) * (area.b - area.a)) / Math.min(160, area.b - area.a)));
  const fine = comb(linesOf(columns(light, width, rows, reach), reach, 0.8)), m = meaning(seed.strengths), c = { ...seed };
  // All rows together give the exact place.
  if (fine && agree(seed, fine)) { c.period = fine.period; c.first = fine.first + Math.round((seed.first - fine.first) / fine.period) * fine.period; }
  let first = m.first, lines = c.count - 1 - first;
  // Whole bars where there is at least one.
  const bars = Math.floor((lines + 0.5) / m.bar);
  if (bars >= 1) lines = bars * m.bar; else if (first > 0 && c.count - 1 >= m.bar) { first = 0; lines = m.bar; }
  const beats = Math.max(1, Math.round((lines * m.step) / PPQ));
  return { left: c.first + first * c.period, right: c.first + (first + (beats * PPQ) / m.step) * c.period, top: area.a, bottom: area.b, beats, step: m.step, sure: m.sure && bars >= 1 };
}

/** Moves the left and right edges onto grid lines that are close by, so that a finger does not have to be exact. */
export function snapArea(p: Picture, area: GridArea): GridArea {
  const b = clampBox(p, area), light = brightness(p), n = Math.min(120, b.bottom - b.top);
  const rows = Array.from({ length: n }, (_, i) => b.top + Math.floor(((i + 0.5) * (b.bottom - b.top)) / n));
  const reach = Math.max(2, Math.round(p.width / 700)), lines = linesOf(columns(light, p.width, rows, reach), reach, 0.8), step = ((area.right - area.left) / area.beats) * (area.step / PPQ);
  const far = Math.min(step * 0.3, p.width * 0.008), near = (x: number) => [x, ...lines.filter(l => Math.abs(l.x - x) < far).map(l => l.x)], count = Math.round((area.beats * PPQ) / area.step);
  // Edges of notes look like lines too. The right pair of lines is the one whose grid meets the other lines as well.
  let best = { left: area.left, right: area.right }, most = -Infinity;
  for (const left of near(area.left)) for (const right of near(area.right)) {
    const pitch = (right - left) / count;
    let score = -(Math.abs(left - area.left) + Math.abs(right - area.right)) / far / 4;
    for (let k = 0; k <= count; k++) {
      const x = left + k * pitch, off = lines.reduce((m, l) => Math.min(m, Math.abs(l.x - x)), 9);
      score += Math.max(0, 1 - off / 1.5);
    }
    if (score > most) { most = score; best = { left, right }; }
  }
  return { ...area, ...best };
}
