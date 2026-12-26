import { DRUMS, type Drum } from '../drums.ts';
import { PPQ, type Note } from '../pattern.ts';
import type { GridArea } from './grid.ts';
import { clampBox, difference, median, percentile, pixel, type Box, type Color, type Picture } from './image.ts';

export interface ReadNote extends Note { box: Box }
export interface ReadLane {
  /** Rows above the lowest lane with notes. In an unfolded piano roll these are semitones. */
  row: number;
  /** A guess from the row, never from the sound. */
  drum: Drum | null;
  /** The note this row would be if the guess is right. */
  note: number;
  box: Box;
  notes: ReadNote[];
}
export interface Reading {
  lanes: ReadLane[];
  /** Shifts smaller than this many ticks cannot be told from the grid in this picture. They were put on the grid. */
  precision: number;
  /** The velocity was visible: as the shade of the notes, or in the velocity lane. */
  velocity: 'none' | 'shade' | 'lane';
  remarks: string[];
}

/** The colors behind the notes. `own[y]` is the color of a row, or null where notes hide it. */
function background(p: Picture, b: Box) {
  const h = b.bottom - b.top, row: Color[] = [], plain: boolean[] = [], stride = Math.max(1, Math.floor((b.right - b.left) / 400));
  for (let y = b.top; y < b.bottom; y++) {
    const r: number[] = [], g: number[] = [], l: number[] = [];
    for (let x = b.left; x < b.right; x += stride) { const c = pixel(p, x, y); r.push(c[0]); g.push(c[1]); l.push(c[2]); }
    const m: Color = [median(r), median(g), median(l)];
    row.push(m);
    // In a row that is half full of notes the median can be a color that is neither.
    plain.push(r.filter((_, i) => Math.max(Math.abs(r[i] - m[0]), Math.abs(g[i] - m[1]), Math.abs(l[i] - m[2])) <= 8).length >= r.length * 0.45);
  }
  // The color that most rows share, then the other shades of it (black and white keys).
  const around = (c: Color, d: number) => row.reduce((n, x) => n + (difference(x, c) <= d ? 1 : 0), 0);
  let main = row[0], most = 0;
  for (let i = 0; i < h; i += Math.max(1, Math.floor(h / 150))) { const n = around(row[i], 8); if (n > most) { most = n; main = row[i]; } }
  const tint = (c: Color) => Math.max(...c) - Math.min(...c), shades = [main];
  for (const [i, c] of row.entries()) if (plain[i] && difference(c, main) <= 40 && Math.abs(tint(c) - tint(main)) <= 12 && shades.every(s => difference(s, c) > 5) && around(c, 5) >= Math.max(3, h * 0.02)) shades.push(c);
  const borders: number[] = [];
  for (let y = 1; y < h - 1; y++) if (difference(row[y - 1], row[y]) > 3 && difference(row[y - 1], row[y]) >= difference(row[y], row[y + 1])) borders.push(y);
  return { shades, borders, own: row.map((c, i) => (plain[i] && shades.some(s => difference(s, c) <= 5) ? c : null)) };
}

interface Part { x0: number; x1: number; y0: number; y1: number; size: number }

/** Connected areas of the mask. */
function parts(mask: Uint8Array, w: number, h: number): Part[] {
  const out: Part[] = [], seen = new Uint8Array(mask.length), stack: number[] = [];
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || seen[s]) continue;
    const c: Part = { x0: w, x1: 0, y0: h, y1: 0, size: 0 };
    seen[s] = 1; stack.push(s);
    while (stack.length) {
      const i = stack.pop()!, x = i % w, y = (i - x) / w;
      c.size++; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x + 1); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y + 1);
      for (const [n, ok] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, y > 0], [i + w, y < h - 1]] as const) if (ok && mask[n] && !seen[n]) { seen[n] = 1; stack.push(n); }
    }
    out.push(c);
  }
  return out;
}

/** Rows of equal height that the notes stand in. */
function rowsOf(every: Part[], lines: number[]): { height: number; top: number } | null {
  const list = some(every, 250), borders = some(lines, 250);
  if (!list.length) return null;
  const tall = list.map(c => c.y1 - c.y0), low = lowest(tall);
  // The height of one row: most areas are one, two or three rows tall.
  let h = low, best = -1;
  for (const c of new Set(tall)) {
    const fit = tall.reduce((s, t) => { const n = Math.round(t / c); return s + (n >= 1 && Math.abs(t - n * c) <= Math.max(1.5, c * 0.12) ? 1 / n ** 0.5 : 0); }, 0);
    if (fit > best) { best = fit; h = c; }
  }
  // Notes in neighboring rows that always sound together touch and look like one tall note. The borders of the rows show it.
  if (borders.length > 5) {
    const fit = (size: number) => { let low = Infinity; for (let q = size * 0.95; q <= size * 1.05 + 1; q += 0.05) for (const from of borders.slice(0, 6)) low = Math.min(low, borders.reduce((s, y) => { const o = y - from; return s + Math.min(4, (o - Math.round(o / q) * q) ** 2); }, 0) / borders.length); return low; };
    const whole = fit(h), part = [2, 3].filter(n => h / n >= 7).find(n => { const f = fit(h / n); return f < 0.6 && f < whole * 0.4; });
    if (part) h /= part;
  }
  // Notes are drawn a little smaller than their row. The exact row height follows from how far apart they are.
  // In a blurred picture notes grow on all sides, so their middle is safer than their top. Borders between rows help where they are visible.
  const tops = list.map(c => { const n = Math.max(1, Math.round((c.y1 - c.y0) / h)); return (c.y0 + c.y1) / 2 - (n * (h + 1)) / 2; });
  let height = h + 1, top = tops[0], least = Infinity;
  const starts = some([...new Set(tops)], 25);
  for (let q = h * 0.78; q <= h + Math.max(3, h * 0.2); q += 0.05) for (const from of starts) {
    const off = tops.map(t => (t - from) - Math.round((t - from) / q) * q), mid = median(off);
    const cost = off.reduce((s, o) => s + Math.min(4, (o - mid) ** 2), 0) / off.length + Math.abs(q - h - 1) * 0.02;
    const apart = borders.length > 3 ? borders.reduce((s, y) => { const o = y - from - mid; return s + Math.min(4, (o - Math.round(o / q) * q) ** 2); }, 0) / borders.length : 0;
    if (cost + apart < least) { least = cost + apart; height = q; top = from + mid; }
  }
  return { height, top };
}

/** At most `most` items, spread over the whole list. Enough for a measurement, and a busy picture stays fast. */
const some = <T>(list: T[], most: number) => (list.length <= most ? list : Array.from({ length: most }, (_, i) => list[Math.floor((i * list.length) / most)]));
const lowest = (list: number[]) => list.reduce((a, b) => Math.min(a, b), Infinity), highest = (list: number[]) => list.reduce((a, b) => Math.max(a, b), -Infinity);

/** Which drums sit in rows this far apart. Null when there are more rows than kinds of drums. The usual notes of a Drum Rack decide. */
export function guessDrums(rows: number[]): { drum: Drum | null; note: number }[] {
  const COMMON: Record<number, number> = { 36: 4, 37: 1.5, 38: 3, 39: 3, 42: 3.5, 46: 3, 41: 1, 43: 1, 45: 1, 47: 1, 49: 1.5, 50: 1, 51: 1.5, 40: 1, 44: 1, 48: 0.5 };
  let base = 36, best = -1;
  for (let b = 36; b <= 51; b++) { const s = rows.reduce((n, r) => n + (COMMON[b + r] ?? 0), 0) - (b === 36 ? 0 : 1); if (s > best) { best = s; base = b; } }
  const kinds = Object.keys(DRUMS) as Drum[], other: Record<number, Drum> = { 40: 'snare', 43: 'lowTom', 45: 'midTom', 48: 'highTom' }, taken = new Set<Drum>();
  return rows.map(r => {
    const note = Math.min(127, base + r), near = other[note] ?? kinds.reduce((a, b) => (Math.abs(DRUMS[b].note - note) < Math.abs(DRUMS[a].note - note) ? b : a));
    const left = kinds.filter(k => !taken.has(k));
    if (!left.length) return { drum: null, note };
    const d = taken.has(near) ? left.reduce((a, b) => (Math.abs(DRUMS[b].note - note) < Math.abs(DRUMS[a].note - note) ? b : a)) : near;
    taken.add(d);
    return { drum: d, note };
  });
}

/**
 * Reads the notes in an area of a picture. Notes are found because they differ from the background of their row, in any color.
 * `velocityLane` is the area below with one marker per note, if it is visible.
 */
export function readNotes(p: Picture, area: GridArea, velocityLane: Box | null = null): Reading {
  const b = clampBox(p, area), w = b.right - b.left, h = b.bottom - b.top, perTick = (area.right - area.left) / (area.beats * PPQ), step = area.step, remarks: string[] = [];
  const nothing: Reading = { lanes: [], precision: 0, velocity: 'none', remarks: ['No notes were found in this area.'] };
  const { shades, own, borders } = background(p, b);

  // Distance of every pixel from the background.
  const far = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = pixel(p, b.left + x, b.top + y), o = own[y];
    far[y * w + x] = o ? difference(c, o) : Math.min(...shades.map(s => difference(c, s)));
  }
  // What runs through all rows is a grid line, a playhead or a selection, not a note.
  const free = own.flatMap((o, y) => (o ? [y] : [])), through = new Float32Array(w), v = new Float32Array(free.length);
  if (free.length > h * 0.15) for (let x = 0; x < w; x++) { free.forEach((y, i) => { v[i] = far[y * w + x]; }); through[x] = median(v); }
  const calm: number[] = [];
  for (let i = 0; i < far.length; i += 7) { const x = i % w; if (own[(i - x) / w]) calm.push(Math.abs(far[i] - through[x])); }
  const noise = median(calm), least = Math.max(14, 7 * noise), mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) mask[y * w + x] = far[y * w + x] > least + through[x] * 1.25 ? 1 : 0;

  const all = parts(mask, w, h), solid = all.filter(c => c.x1 - c.x0 >= 3 && c.y1 - c.y0 >= 4 && c.size >= 0.55 * (c.x1 - c.x0) * (c.y1 - c.y0));
  const tallest = percentile(solid.map(c => c.y1 - c.y0), 0.5), shapes = solid.filter(c => c.y1 - c.y0 >= tallest * 0.45);
  const rows = rowsOf(shapes, borders);
  if (!rows) return nothing;

  const line = step * perTick, FULL = 0.45, veil = Array.from(through, (_, x) => {
    const most = Math.max(...through.slice(Math.max(0, x - 2), x + 3)), at = (x + 0.5 + b.left - area.left) / line;
    return most > 70 || (most > 25 && Math.abs(at - Math.round(at)) * line > 3);
  });
  // Read each row on its own.
  const edge = Math.max(10, 5 * noise), found: { k: number; x0: number; x1: number; y0: number; y1: number; color: Color; contrast: number; covered?: boolean; joined?: boolean }[] = [];
  const firstRow = Math.floor((lowest(shapes.map(c => c.y0)) - rows.top) / rows.height + 0.4), lastRow = Math.ceil((highest(shapes.map(c => c.y1)) - rows.top) / rows.height - 0.4);
  for (let k = firstRow; k < lastRow; k++) {
    const y0 = rows.top + k * rows.height, y1 = y0 + rows.height, a = Math.max(0, Math.round(y0 + rows.height * 0.22)), z = Math.min(h, Math.round(y1 - rows.height * 0.25)), n = z - a;
    if (n < 2) continue;
    const filled = new Float32Array(w), change = new Float32Array(w), level = new Float32Array(w);
    for (let x = 0; x < w; x++) for (let y = a; y < z; y++) {
      level[x] += Math.max(0, far[y * w + x] - through[x]) / n;
    }
    // A border between two notes reaches over their full height. Letters inside a note do not.
    const ca = Math.max(0, Math.round(y0 + Math.max(1.5, rows.height * 0.09))), cz = Math.min(h, Math.round(y1 - Math.max(1.5, rows.height * 0.09)));
    for (let x = 0; x < w; x++) for (let y = ca; y < cz; y++) filled[x] += mask[y * w + x] / (cz - ca);
    // What is under a playhead cannot be seen, so the note goes on there if it is on both sides.
    for (let x = 1; x < w; x++) { if (!veil[x]) continue; const from = x; while (x < w && veil[x]) x++; if (x < w && x - from < 14 && filled[from - 1] >= FULL && filled[x] >= FULL) filled.fill(1, from, x); }
    // Letters can have the color of the background. A real gap is empty over the full height.
    for (let x = 1; x < w; x++) { if (filled[x] >= FULL || filled[x - 1] < FULL) continue; const from = x; let some = 1; while (x < w && filled[x] < FULL) some = Math.min(some, filled[x++]); if (x < w && x - from <= 4 && some > 0.2) filled.fill(FULL, from, x); }
    for (let x = 2; x < w - 2; x++) if (!veil[x]) for (let y = ca; y < cz; y++) {
      if (difference(pixel(p, b.left + x - 1, b.top + y), pixel(p, b.left + x + 1, b.top + y)) > edge) change[x] += 1 / (cz - ca);
    }
    for (let x = 0; x < w; x++) {
      if (filled[x] < FULL) continue;
      const start = x;
      while (x < w && filled[x] >= FULL) x++;
      const end = x;
      if (end - start < 3) continue;
      // Notes that touch: a line or a change of shade over the full height.
      const cuts: number[] = [];
      for (let i = start + 3; i < end - 3; i++) {
        if (change[i] < 0.85) continue;
        let j = i;
        while (j + 1 < end - 2 && (change[j + 1] >= 0.85 || (j + 3 < end - 2 && (change[j + 2] >= 0.85 || change[j + 3] >= 0.85)))) j++;
        // Close to an end it is the note's own border.
        const at = (i + j) / 2 + 0.5, room = Math.max(4, line * 0.18);
        // Off the grid it could be a letter, so the line has to be clearer there.
        const here = (at + b.left - area.left) / line, loose = Math.abs(here - Math.round(here)) * line > 3;
        if (loose && Math.max(...change.slice(i, j + 1)) < 0.95) { i = j + 1; continue; }
        if (at - (cuts[cuts.length - 1] ?? start) >= room && end - at >= room) cuts.push(at);
        i = j + 1;
      }
      const inside = (from: number, to: number) => {
        const c: Color[] = [], d: number[] = [];
        for (let yy = a; yy < z; yy++) for (let xx = Math.floor(from + (to - from) * 0.25); xx <= Math.floor(from + (to - from) * 0.75); xx++) if (xx < w) { c.push(pixel(p, b.left + xx, b.top + yy)); d.push(far[yy * w + xx]); }
        return { color: [0, 1, 2].map(i => median(c.map(q => q[i]))) as Color, contrast: median(d) };
      };
      // The exact edge lies where half the contrast is reached.
      const exact = (at: number, dir: 1 | -1, full: number) => {
        const half = full / 2;
        for (let i = at + 2 * dir; dir > 0 ? i > at - 4 : i < at + 4; i -= dir) {
          const here = level[i] ?? 0, next = level[i - dir] ?? 0;
          if (here >= half && next < half) return dir > 0 ? i + 0.5 - (here - half) / (here - next || 1) : i + 0.5 + (here - half) / (here - next || 1);
        }
        return dir > 0 ? at : at + 1;
      };
      const points = [start, ...cuts, end];
      for (let i = 0; i + 1 < points.length; i++) {
        const s = inside(points[i], points[i + 1]);
        const x0 = i ? points[i] : exact(start, 1, s.contrast), x1 = i + 2 < points.length ? points[i + 1] : exact(end - 1, -1, s.contrast);
        if (x1 - x0 >= 2.5) found.push({ k, x0, x1, y0, y1, ...s, ...(i && { joined: true }) });
      }
    }
  }
  if (!found.length) return nothing;

  // Shades: strong notes differ more from the background than soft ones.
  const strongest = percentile(found.map(f => f.contrast), 0.95), weakest = lowest(found.map(f => f.contrast));
  const shaded = weakest < strongest * 0.86;
  const used = [...new Set(found.map(f => f.k))].sort((x, y) => y - x), drums = guessDrums(used.map(k => used[0] - k));
  const shift = b.left - area.left, precision = Math.max(1.5, w / 1600) / perTick;
  let long = 0, off = 0;
  const lanes = used.map((k, i): ReadLane => {
    const mine = found.filter(f => f.k === k), usual = median(mine.map(f => f.x1 - f.x0)) / perTick, notes: ReadNote[] = [];
    // Two notes that meet under the playhead look like one. A grid line there and twice the usual length give them away.
    for (const f of [...mine]) {
      if ((f.x1 - f.x0) / perTick < Math.max(usual, step * 0.5) * 1.6) continue;
      const g = Array.from({ length: Math.ceil((f.x1 - f.x0) / line) }, (_, n) => (Math.floor((f.x0 + shift) / line) + 1 + n) * line - shift).find(x => x > f.x0 + 3 && x < f.x1 - 3 && veil[Math.round(x)]);
      if (g !== undefined) mine.splice(mine.indexOf(f), 1, { ...f, x1: g, covered: true }, { ...f, x0: g, covered: true });
    }
    for (const f of mine) {
      const at = (f.x0 + shift) / perTick, stop = (f.x1 + shift) / perTick, grid = Math.round(at / step) * step, doubts: string[] = [];
      let start = Math.abs(at - grid) <= precision ? grid : Math.round(at);
      if (f.x0 <= 1 && at < step * 0.2) start = 0;
      // The playhead can cover where a note begins.
      const px = Math.round(f.x0);
      if (f.covered) doubts.push('A vertical line covers one of its ends.');
      else if (start !== grid && [0, 1, 2, 3].some(i => veil[px - i])) {
        if (Math.abs(at - grid) * perTick <= 6) start = grid;
        doubts.push('A vertical line covers its start.');
      }
      if (start >= area.beats * PPQ - precision) continue;
      const endGrid = Math.round(stop / step) * step, last = Math.abs(stop - endGrid) <= precision * 1.6 && endGrid > start ? endGrid : Math.round(stop), length = Math.max(10, last - start);
      const away = Math.abs(start - Math.round(start / step) * step);
      if (away > step * 0.3) { doubts.push('Lies between two grid lines.'); off++; }
      if (f.joined && start !== grid) doubts.push('Touches the note before it, away from the grid. It may be a part of that note.');
      if (f.contrast < strongest * 0.3) doubts.push('Very faint in the picture.');
      if (length > step * 1.6 && length > usual * 1.7 && usual > step * 0.6 && usual < step * 1.4 && mine.length > 3) { doubts.push('May be several notes without a visible border.'); long++; }
      if (f.x0 <= 1 && shift <= 0.5 && bleeds(p, b, f)) doubts.push('Cut off by the left edge of the area.');
      const velocity = shaded ? Math.max(1, Math.min(127, Math.round((110 * f.contrast) / strongest))) : 100;
      notes.push({ start: Math.max(0, start), length, velocity, velocityEstimated: true, ...(doubts.length && { uncertain: doubts.join(' ') }),
        box: { left: b.left + f.x0, right: b.left + f.x1, top: b.top + f.y0, bottom: b.top + f.y1 } });
    }
    const single = notes.filter((n, j) => !j || n.start !== notes[j - 1].start);
    return { row: used[0] - k, ...drums[i], box: { left: b.left, right: b.right, top: b.top + rows.top + k * rows.height, bottom: b.top + rows.top + (k + 1) * rows.height }, notes: single };
  }).filter(l => l.notes.length);
  let velocity: Reading['velocity'] = shaded ? 'shade' : 'none';
  if (velocityLane && readVelocities(p, clampBox(p, velocityLane), lanes, shaded)) velocity = 'lane';
  if (lanes.length > 16) remarks.push(`${lanes.length} rows are many for drums. Check that the area holds only the notes, without the ruler, the keys or other text.`);
  if (long) remarks.push(`${long} long ${long === 1 ? 'note' : 'notes'} may be several.`);
  if (off) remarks.push(`${off} ${off === 1 ? 'note lies' : 'notes lie'} between two grid lines. If there are many, check the number of bars and the edges of the area.`);
  if (velocity === 'none') remarks.push('Velocity is not visible, so every note has 100.');
  return { lanes, precision: Math.round(precision), velocity, remarks };
}

/** Does a note go on beyond the left edge of the area? */
function bleeds(p: Picture, b: Box, f: { y0: number; y1: number; color: Color }) {
  const x = b.left - 3, y = Math.round(b.top + (f.y0 + f.y1) / 2);
  return x >= 0 && y < p.height && difference(pixel(p, x, y), f.color) < 12;
}

/** Heights of the markers under the notes. Drums that start together share a place, so theirs stay estimates. */
function readVelocities(p: Picture, b: Box, lanes: ReadLane[], shaded: boolean): boolean {
  const { shades, own } = background(p, b), h = b.bottom - b.top, w = b.right - b.left, top = new Map<number, number | null>();
  const far = (x: number, y: number) => { const c = pixel(p, b.left + x, b.top + y), o = own[y]; return o ? difference(c, o) : Math.min(...shades.map(s => difference(c, s))); };
  const through = Float32Array.from({ length: w }, (_, x) => percentile(Array.from({ length: h }, (_, y) => far(x, y)), 0.1));
  const notes = lanes.flatMap(l => l.notes);
  for (const n of notes) {
    if (top.has(n.start)) continue;
    const at = Math.round(n.box.left - b.left), wide = 5;
    let y = 0;
    // The marker is the first thing from above that continues for a few rows.
    const hit = (yy: number) => { let c = 0; for (let x = Math.max(0, at - wide); x <= Math.min(w - 1, at + wide); x++) if (far(x, yy) > 40 + through[x] * 1.25) c++; return c > 0; };
    while (y < h - 3 && !(hit(y) && hit(y + 1) && hit(y + 2))) y++;
    if (y >= h - 3) { top.set(n.start, null); continue; }
    // A round head: its middle is the value.
    const wideAt = (yy: number) => { let c = 0; for (let x = Math.max(0, at - 8); x <= Math.min(w - 1, at + 8); x++) if (far(x, yy) > 40 + through[x] * 1.25) c++; return c; };
    let end = y;
    while (end < h - 1 && end - y < h * 0.3 && wideAt(end) > 3) end++;
    top.set(n.start, end - y > 3 ? (y + end - 1) / 2 : y);
  }
  const seen = [...top.values()].filter(v => v !== null).length;
  if (seen < top.size * 0.7) return false;
  // Where several notes start together the markers cover each other, so a shade tells more.
  for (const n of notes) { const y = top.get(n.start); if (y != null && !(shaded && notes.some(o => o !== n && o.start === n.start))) n.velocity = Math.max(1, Math.min(127, Math.round(((h - y) / h) * 127))); }
  return true;
}
