/** A picture as plain RGBA bytes, like ImageData in a browser. */
export interface Picture { width: number; height: number; data: Uint8ClampedArray | Uint8Array }
/** In pixels. `right` and `bottom` are just outside. */
export interface Box { left: number; top: number; right: number; bottom: number }
export type Color = [number, number, number];

export const median = (a: ArrayLike<number>) => {
  if (!a.length) return 0;
  const s = Float64Array.from(a).sort(), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
export const percentile = (a: ArrayLike<number>, q: number) => (a.length ? Float64Array.from(a).sort()[Math.min(a.length - 1, Math.floor(q * a.length))] : 0);
/** Largest difference of one channel. */
export const difference = (a: Color, b: Color) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
export const pixel = (p: Picture, x: number, y: number): Color => { const i = (y * p.width + x) * 4; return [p.data[i], p.data[i + 1], p.data[i + 2]]; };

export function clampBox(p: Picture, b: Box): Box {
  const left = Math.max(0, Math.min(p.width - 2, Math.round(b.left))), top = Math.max(0, Math.min(p.height - 2, Math.round(b.top)));
  return { left, top, right: Math.max(left + 2, Math.min(p.width, Math.round(b.right))), bottom: Math.max(top + 2, Math.min(p.height, Math.round(b.bottom))) };
}
