import { TREES, WINDOW } from './tables.ts';

/**
 * A small MPEG-1 Layer III encoder: 48 kHz, mono, 192 kbit/s, no dependencies.
 * Written for this project from the public description of the format. No code of LAME or of any other encoder is used.
 * Mono at this rate has as many bits per channel as stereo at 384 kbit/s, so a simple hearing model is enough.
 */
export const MP3_RATE = 48000;
const KBPS = 192, FRAME = (144 * KBPS * 1000) / MP3_RATE, SIDE = 17, MAIN = FRAME - 4 - SIDE, HEADER = 0xfffbb4c4;
/** Samples from the input to the output of a decoder, and the part of it that decoders know about themselves. */
const DELAY = 1057, DECODER = 529;

const LONG = [0, 4, 8, 12, 16, 20, 24, 30, 36, 42, 50, 60, 72, 88, 106, 128, 156, 190, 230, 276, 330, 384, 576];
const SHORT = [0, 4, 8, 12, 16, 22, 28, 38, 50, 64, 80, 100, 126, 192];
/** Bits per scalefactor, in the low and in the high bands. */
const SLEN = [[0, 0], [0, 1], [0, 2], [0, 3], [3, 0], [1, 1], [1, 2], [1, 3], [2, 1], [2, 2], [2, 3], [3, 1], [3, 2], [3, 3], [4, 2], [4, 3]];
const LINBITS = [1, 2, 3, 4, 6, 8, 10, 13, 4, 5, 6, 7, 8, 9, 11, 13];

interface Code { bits: Uint8Array; code: Uint32Array }
const CODES: Record<number, Code> = {};
for (const [n, tree] of Object.entries(TREES)) {
  const digits = Number(n) > 31 ? 1 : 2, bits = new Uint8Array(256), code = new Uint32Array(256);
  let at = 0;
  const walk = (depth: number, path: number) => {
    if (tree[at] === '.') { at++; walk(depth + 1, path * 2); walk(depth + 1, path * 2 + 1); return; }
    const v = parseInt(tree.slice(at, at += digits), 16);
    bits[v] = depth; code[v] = path;
  };
  walk(0, 0);
  CODES[Number(n)] = { bits, code };
}
const codesOf = (table: number) => CODES[table < 16 ? table : table < 24 ? 16 : 24];
/** Tables that can hold a largest value. */
const FIT = Array.from({ length: 16 }, (_, max) => (max === 0 ? [] : max === 1 ? [1] : max === 2 ? [2, 3] : max === 3 ? [5, 6] : max <= 5 ? [7, 8, 9] : max <= 7 ? [10, 11, 12] : [13, 15]));
function tablesFor(max: number): number[] {
  if (max < 16) return FIT[max];
  const need = (from: number) => { for (let i = from; i < from + 8; i++) if (max - 15 < 1 << LINBITS[i]) return i + 16; return 0; };
  const a = need(0), b = need(8);
  return a ? [a, b] : [];
}

const PRE = Float64Array.from({ length: 512 }, (_, i) => (i <= 256 ? WINDOW[i] : WINDOW[512 - i] * (i % 64 ? -1 : 1)) / 65536 / 32);
const BANDS = Float64Array.from({ length: 32 * 64 }, (_, n) => Math.cos(((2 * (n >> 6) + 1) * ((n & 63) - 16) * Math.PI) / 64));
/** Block types: 0 long, 1 before short ones, 2 three short ones, 3 after short ones. */
const LONG_WINDOWS = [0, 1, 2, 3].map(type => Float64Array.from({ length: 36 }, (_, i) => {
  const long = Math.sin((Math.PI / 36) * (i + 0.5)), short = (j: number) => Math.sin((Math.PI / 12) * (j + 0.5));
  if (type === 1 && i >= 18) return i < 24 ? 1 : i < 30 ? short(i - 18) : 0;
  if (type === 3 && i < 18) return i < 6 ? 0 : i < 12 ? short(i - 6) : 1;
  return long;
}));
const MDCT_LONG = LONG_WINDOWS.map(w => Float64Array.from({ length: 18 * 36 }, (_, n) => { const k = Math.floor(n / 36), i = n % 36; return (w[i] * Math.cos((Math.PI / 72) * (2 * i + 19) * (2 * k + 1))) / 9; }));
const MDCT_SHORT = Float64Array.from({ length: 6 * 12 }, (_, n) => { const k = Math.floor(n / 12), i = n % 12; return (Math.sin((Math.PI / 12) * (i + 0.5)) * Math.cos((Math.PI / 24) * (2 * i + 7) * (2 * k + 1))) / 3; });
const ALIAS = [-0.6, -0.535, -0.33, -0.185, -0.095, -0.041, -0.0142, -0.0037].map(c => ({ cs: 1 / Math.sqrt(1 + c * c), ca: c / Math.sqrt(1 + c * c) }));

interface Band { from: number; to: number; /** Index of its scalefactor, or -1 when the format has none for it. */ factor: number; /** Allowed noise, as a part of its energy. */ part: number }
/** How far noise has to stay below the sound. High bands may have more of it. */
const share = (hz: number, more = 0) => 10 ** (-((hz < 5000 ? 30 : hz < 11000 ? 25 : hz < 16000 ? 22 : 19) + more) / 10);
const LONG_BANDS: Band[] = LONG.slice(1).map((to, b) => ({ from: LONG[b], to, factor: b < 21 ? b : -1, part: share((LONG[b] / 576) * 24000) }));
/** Short blocks hold sudden starts, where noise ahead of the sound is heard first, so they get less of it. Their lines are written band by band, and in a band one window after the other. */
const SHORT_BANDS: Band[] = SHORT.slice(1).flatMap((to, b) => [0, 1, 2].map(w => { const n = to - SHORT[b], from = SHORT[b] * 3 + w * n; return { from, to: from + n, factor: b < 12 ? b * 3 + w : -1, part: share((SHORT[b] / 192) * 24000, 5) }; }));
/** About -100 dB of full scale per line: below this nobody hears a difference. */
const FLOOR = 1e-10;

/** One half frame, ready to be written. */
interface Granule {
  type: number; bits: number; gain: number; coarse: number; compress: number; factors: Uint8Array;
  values: Int32Array; signs: Uint8Array; big: number; ones: number; tables: number[]; regions: [number, number]; ends: [number, number]; quads: number;
}

class Bits {
  at = 0;
  readonly bytes: Uint8Array;
  constructor(bytes: Uint8Array) { this.bytes = bytes; }
  put(value: number, count: number) {
    for (let i = count - 1; i >= 0; i--, this.at++) if ((value >>> i) & 1) this.bytes[this.at >> 3] |= 128 >> (this.at & 7);
  }
}

/** Cost of the values with the best tables. Infinity when they do not fit the format. */
function measure(g: Granule): number {
  const v = g.values;
  let last = 576;
  while (last > 1 && !v[last - 1] && !v[last - 2]) last -= 2;
  let ones = last;
  while (ones > 3 && v[ones - 1] < 2 && v[ones - 2] < 2 && v[ones - 3] < 2 && v[ones - 4] < 2) ones -= 4;
  if (last && ones <= 1) ones = 0;
  g.big = ones; g.ones = last;
  let a = 0, b = 0;
  for (let i = ones; i < last; i += 4) {
    const q = v[i] * 8 + (v[i + 1] ?? 0) * 4 + (v[i + 2] ?? 0) * 2 + (v[i + 3] ?? 0), signs = (q & 1) + ((q >> 1) & 1) + ((q >> 2) & 1) + (q >> 3);
    a += CODES[32].bits[q] + signs; b += 4 + signs;
  }
  g.quads = a <= b ? 32 : 33;
  let bits = Math.min(a, b);
  if (g.type) { g.regions = [0, 0]; g.ends = [Math.min(36, ones), ones]; } else {
    // Region borders lie on band borders: about a sixth and a half of what is used.
    let r0 = 0, r1 = 0;
    while (r0 < 15 && LONG[r0 + 1] < ones / 6) r0++;
    while (r1 < 7 && LONG[r0 + r1 + 2] < ones / 2) r1++;
    g.regions = [r0, r1]; g.ends = [Math.min(LONG[r0 + 1], ones), Math.min(LONG[r0 + r1 + 2], ones)];
  }
  let from = 0;
  g.tables = [];
  for (const to of [...g.ends, ones]) {
    let max = 0, best = 0, cost = 0;
    for (let i = from; i < to; i++) if (v[i] > max) max = v[i];
    if (max) {
      cost = Infinity;
      for (const t of tablesFor(max)) {
        const len = codesOf(t).bits, extra = t > 15 ? LINBITS[t - 16] : 0;
        let n = 0;
        for (let i = from; i < to; i += 2) {
          const x = v[i], y = v[i + 1];
          n += len[(x > 15 ? 15 : x) * 16 + (y > 15 ? 15 : y)];
          if (x) n++; if (y) n++;
          if (extra) { if (x > 14) n += extra; if (y > 14) n += extra; }
        }
        if (n < cost) { cost = n; best = t; }
      }
    }
    bits += cost; g.tables.push(best); from = to;
  }
  return bits;
}

/** Quantizes 576 lines so that the noise stays below the allowed one, or as near to it as `limit` bits let it. */
function quantize(xr: Float64Array, type: number, limit: number): Granule {
  const bands = type === 2 ? SHORT_BANDS : LONG_BANDS, factors = new Uint8Array(type === 2 ? 36 : 21), split = type === 2 ? 18 : 11;
  const g: Granule = { type, bits: 0, gain: 0, coarse: 0, compress: 0, factors, values: new Int32Array(576), signs: new Uint8Array(576), big: 0, ones: 0, tables: [0, 0, 0], regions: [0, 0], ends: [0, 0], quads: 33 };
  const root = new Float64Array(576), energy = bands.map(b => { let e = 0; for (let i = b.from; i < b.to; i++) e += xr[i] * xr[i]; return e; });
  for (let i = 0; i < 576; i++) { root[i] = Math.abs(xr[i]) ** 0.75; g.signs[i] = xr[i] < 0 ? 1 : 0; }
  // Largest step of each band, in quarters of a power of two. Loud neighbours hide a little more.
  const near = type === 2 ? 3 : 1;
  const steps = bands.map((b, i) => {
    const allowed = Math.max(energy[i], 0.02 * (energy[i - near] ?? 0), 0.003 * (energy[i + near] ?? 0)) * b.part + FLOOR * (b.to - b.from);
    if (energy[i] <= allowed) return null;
    let s = 0;
    for (let j = b.from; j < b.to; j++) s += Math.sqrt(Math.abs(xr[j]));
    return Math.floor(4 * Math.log2((allowed / (0.148 * s)) ** (2 / 3)));
  });
  if (steps.every(s => s === null)) return g;
  let top = -Infinity;
  bands.forEach((b, i) => { if (b.factor >= 0 && steps[i] !== null) top = Math.max(top, steps[i]!); });
  bands.forEach((b, i) => { if (b.factor < 0 && steps[i] !== null) top = Math.min(top === -Infinity ? steps[i]! : top, steps[i]!); });
  // A band can only be made finer than the common step, and only so far.
  const reach = (b: Band, unit: number) => (b.factor < split ? 15 : 7) * unit;
  const fits = (unit: number) => bands.every((b, i) => b.factor < 0 || steps[i] === null || top - steps[i]! <= reach(b, unit));
  g.coarse = fits(2) ? 0 : 1;
  const unit = g.coarse ? 4 : 2;
  bands.forEach((b, i) => { if (b.factor >= 0 && steps[i] !== null) top = Math.min(top, steps[i]! + reach(b, unit)); });
  let low = 0, high = 0;
  bands.forEach((b, i) => {
    if (b.factor < 0 || steps[i] === null) return;
    const f = factors[b.factor] = Math.max(0, Math.ceil((top - steps[i]!) / unit));
    if (b.factor < split) low = Math.max(low, f); else high = Math.max(high, f);
  });
  let side = Infinity;
  SLEN.forEach(([a, b], i) => { const n = split * a + (factors.length - split) * b; if (low < 1 << a && high < 1 << b && n < side) { side = n; g.compress = i; } });
  const count = (gain: number) => {
    let max = 0;
    bands.forEach((b, i) => {
      const step = gain - (b.factor >= 0 ? factors[b.factor] * unit : 0), scale = steps[i] === null && energy[i] <= FLOOR * (b.to - b.from) ? 0 : 2 ** (-0.1875 * step);
      for (let j = b.from; j < b.to; j++) { const q = (root[j] * scale + 0.4054) | 0; g.values[j] = q; if (q > max) max = q; }
    });
    return max > 8191 ? Infinity : measure(g) + side;
  };
  let gain = Math.max(-210, top), bits = count(gain);
  if (bits > limit) {
    let bad = gain, good = 45;
    while (good - bad > 1) { const mid = (good + bad) >> 1; if (count(mid) > limit) bad = mid; else good = mid; }
    gain = good; bits = count(gain);
  }
  g.gain = gain + 210; g.bits = bits;
  return g;
}

function writeMain(out: Bits, g: Granule) {
  if (!g.bits) return;
  const v = g.values, s = g.signs, split = g.type === 2 ? 18 : 11, [a, b] = SLEN[g.compress];
  g.factors.forEach((f, i) => out.put(f, i < split ? a : b));
  let from = 0;
  [...g.ends, g.big].forEach((to, r) => {
    const t = g.tables[r], c = t ? codesOf(t) : null, extra = t > 15 ? LINBITS[t - 16] : 0;
    if (c) for (let i = from; i < to; i += 2) {
      const x = v[i], y = v[i + 1], k = Math.min(x, 15) * 16 + Math.min(y, 15);
      out.put(c.code[k], c.bits[k]);
      if (extra && x > 14) out.put(x - 15, extra);
      if (x) out.put(s[i], 1);
      if (extra && y > 14) out.put(y - 15, extra);
      if (y) out.put(s[i + 1], 1);
    }
    from = to;
  });
  const q = CODES[g.quads];
  for (let i = g.big; i < g.ones; i += 4) {
    const k = v[i] * 8 + (v[i + 1] ?? 0) * 4 + (v[i + 2] ?? 0) * 2 + (v[i + 3] ?? 0);
    out.put(q.code[k], q.bits[k]);
    for (let j = i; j < i + 4; j++) if (v[j]) out.put(s[j], 1);
  }
}
function writeSide(out: Bits, begin: number, pair: Granule[]) {
  out.put(begin, 9); out.put(0, 5 + 4);
  for (const g of pair) {
    out.put(g.bits, 12); out.put(g.big / 2, 9); out.put(g.gain, 8); out.put(g.compress, 4); out.put(g.type ? 1 : 0, 1);
    if (g.type) { out.put(g.type, 2); out.put(0, 1); out.put(g.tables[0], 5); out.put(g.tables[1], 5); out.put(0, 9); }
    else { for (const t of g.tables) out.put(t, 5); out.put(g.regions[0], 4); out.put(g.regions[1], 3); }
    out.put(0, 1); out.put(g.coarse, 1); out.put(g.quads - 32, 1);
  }
}

/** Splits the sound into 32 bands and finds sudden starts, one half frame at a time. */
class Splitter {
  /** Newest half frame of band samples, by time and then band. */
  bands = new Float64Array(18 * 32);
  private at = 0;
  private readonly recent = [1, 1, 1];
  private readonly x: Float32Array;
  constructor(x: Float32Array) { this.x = x; }
  /** True when something starts suddenly in it. Noise would be heard ahead of it in a long block. */
  next(): boolean {
    const x = this.x, y = new Float64Array(64), out = this.bands = new Float64Array(18 * 32);
    let sudden = false;
    for (let t = 0; t < 18; t++) {
      this.at += 32;
      const newest = this.at - 1;
      for (let i = 0; i < 64; i++) { let s = 0; for (let j = i; j < 512; j += 64) { const p = newest - j; if (p >= 0 && p < x.length) s += PRE[j] * x[p]; } y[i] = s; }
      for (let b = 0; b < 32; b++) {
        let s = 0;
        for (let i = 0, n = b << 6; i < 64; i++, n++) s += BANDS[n] * y[i];
        // Odd bands run backwards, which the decoder undoes.
        out[t * 32 + b] = b & t & 1 ? -s : s;
      }
      if (t % 3 === 2) {
        let e = 0;
        // The lowest band weighs less, so that the waves of a deep kick are no starts.
        for (let k = (t - 2) * 32; k < (t + 1) * 32; k++) e += out[k] * out[k] * (k & 31 ? 1 : 0.05);
        if (e > 1e-7 && e > 8 * Math.max(...this.recent)) sudden = true;
        this.recent.shift(); this.recent.push(e);
      }
    }
    return sudden;
  }
}

function transform(before: Float64Array, now: Float64Array, type: number): Float64Array {
  const xr = new Float64Array(576), z = new Float64Array(36);
  for (let b = 0; b < 32; b++) {
    for (let t = 0; t < 18; t++) { z[t] = before[t * 32 + b]; z[t + 18] = now[t * 32 + b]; }
    if (type === 2) {
      for (let w = 0; w < 3; w++) for (let k = 0; k < 6; k++) {
        let s = 0;
        for (let i = 0; i < 12; i++) s += MDCT_SHORT[k * 12 + i] * z[6 + w * 6 + i];
        // Straight into the order of the bit stream: band, window, frequency.
        const f = b * 6 + k; let band = 0;
        while (SHORT[band + 1] <= f) band++;
        xr[SHORT[band] * 3 + w * (SHORT[band + 1] - SHORT[band]) + f - SHORT[band]] = s;
      }
    } else {
      const m = MDCT_LONG[type];
      for (let k = 0, n = 0; k < 18; k++) { let s = 0; for (let i = 0; i < 36; i++, n++) s += m[n] * z[i]; xr[b * 18 + k] = s; }
    }
  }
  if (type !== 2) for (let e = 18; e < 576; e += 18) ALIAS.forEach(({ cs, ca }, i) => {
    const l = xr[e - 1 - i], u = xr[e + i];
    xr[e - 1 - i] = l * cs + u * ca; xr[e + i] = u * cs - l * ca;
  });
  return xr;
}

const crc16 = (bytes: Uint8Array) => { let c = 0; for (const b of bytes) { c ^= b; for (let i = 0; i < 8; i++) c = c & 1 ? (c >>> 1) ^ 0xa001 : c >>> 1; } return c; };

/** First frame, silent. It tells players how much silence to cut at both ends, so that the sound starts exactly where it should. */
function infoFrame(frames: number, size: number, delay: number, padding: number): Uint8Array {
  const f = new Uint8Array(FRAME), v = new DataView(f.buffer), text = (at: number, s: string) => { for (let i = 0; i < s.length; i++) f[at + i] = s.charCodeAt(i); };
  v.setUint32(0, HEADER);
  const at = 4 + SIDE;
  text(at, 'Info'); v.setUint32(at + 4, 3); v.setUint32(at + 8, frames); v.setUint32(at + 12, size);
  // Players look for the numbers only behind the name of this kind of tag. It is a name of the tag, not of the encoder.
  text(at + 16, 'LAME'); f[at + 25] = 1; f[at + 26] = 200; f[at + 36] = KBPS;
  f[at + 37] = delay >> 4; f[at + 38] = ((delay & 15) << 4) | (padding >> 8); f[at + 39] = padding & 255;
  v.setUint32(at + 44, size); v.setUint16(at + 50, crc16(f.subarray(0, 190)));
  return f;
}

/** Encodes mono sound at 48 kHz. A decoder that reads the first frame gives back exactly as many samples. */
export function encodeMp3(x: Float32Array, onProgress: (done: number) => void = () => {}): Uint8Array {
  // Decoders lose a little at the end, so there is always more silence than that.
  const frames = Math.ceil((x.length + DELAY + DECODER) / 1152), file = new Uint8Array((frames + 1) * FRAME), main = new Bits(new Uint8Array(frames * MAIN + 8)), side = new Uint8Array(SIDE);
  file.set(infoFrame(frames, file.length, DELAY - DECODER, frames * 1152 - x.length - (DELAY - DECODER)));
  const splitter = new Splitter(x);
  let before = new Float64Array(576), starts = [false, false, splitter.next()], next = splitter.bands;
  const granule = (limit: number) => {
    const now = next, again = splitter.next();
    next = splitter.bands;
    // A half frame needs short blocks for a start in it, or in the one before it, which it overlaps.
    const [b, a, here] = starts, was = b || a, is = a || here, will = here || again, type = is || (was && will) ? 2 : will ? 1 : was ? 3 : 0;
    starts = [a, here, again];
    const g = quantize(transform(before, now, type), type, limit);
    before = now;
    return g;
  };
  for (let f = 0; f < frames; f++) {
    // Quiet moments leave room that loud ones may use, up to 511 bytes back.
    const start = Math.max(main.at, (f * MAIN - 511) * 8), room = (f + 1) * MAIN * 8 - start;
    main.at = start;
    const one = granule(Math.min(4095, Math.floor(room * 0.6))), two = granule(Math.min(4095, room - one.bits)), at = (f + 1) * FRAME;
    side.fill(0);
    writeSide(new Bits(side), f * MAIN - start / 8, [one, two]);
    writeMain(main, one); writeMain(main, two);
    if (main.at - start !== one.bits + two.bits) throw new Error('the MP3 encoder lost count');
    main.at = (main.at + 7) & ~7;
    new DataView(file.buffer).setUint32(at, HEADER);
    file.set(side, at + 4);
    if (f % 200 === 0) onProgress(f / frames);
  }
  for (let f = 0; f < frames; f++) file.set(main.bytes.subarray(f * MAIN, (f + 1) * MAIN), (f + 1) * FRAME + 4 + SIDE);
  onProgress(1);
  return file;
}
