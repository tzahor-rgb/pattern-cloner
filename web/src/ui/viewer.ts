import { PPQ, type GridArea } from '@pattern-cloner/engine';

export interface Mark { left: number; right: number; top: number; bottom: number; color: string; unsure: boolean }
type Grip = { x: 'left' | 'right' | null; y: 'top' | 'bottom' | null; of: 'area' | 'lane' } | 'all';

/** A picture with the area to read on it. Corners are dragged with a finger; a loupe shows what is under it. */
export class Viewer {
  image: HTMLCanvasElement | null = null;
  area: GridArea | null = null;
  /** Top and bottom of the velocity markers, if they are to be read. */
  lane: { top: number; bottom: number } | null = null;
  marks: Mark[] | null = null;
  close = false;
  private view = { x: 0, y: 0, scale: 1 };
  private grip: { grip: Grip; at: { x: number; y: number } } | null = null;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly moved: (edges: boolean) => void) {
    canvas.addEventListener('pointerdown', e => this.down(e));
    new ResizeObserver(() => this.draw()).observe(canvas);
  }

  private fit() {
    const i = this.image!, a = this.area, w = this.canvas.clientWidth, h = this.canvas.clientHeight, pad = 18;
    let box = { left: 0, top: 0, right: i.width, bottom: i.height };
    if (this.close && a) {
      const m = (a.right - a.left) * 0.04, bottom = this.lane ? Math.max(a.bottom, this.lane.bottom) : a.bottom;
      box = { left: Math.max(0, a.left - m), right: Math.min(i.width, a.right + m), top: Math.max(0, a.top - m), bottom: Math.min(i.height, bottom + m) };
    }
    const scale = Math.min((w - pad * 2) / (box.right - box.left), (h - pad * 2) / (box.bottom - box.top));
    this.view = { scale, x: w / 2 - ((box.left + box.right) / 2) * scale, y: h / 2 - ((box.top + box.bottom) / 2) * scale };
  }

  draw() {
    const c = this.canvas, w = c.clientWidth, h = c.clientHeight, dpr = devicePixelRatio || 1, i = this.image, g = c.getContext('2d')!;
    if (!w || !h) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    if (!i) return;
    // The view stays where it is while a finger is down.
    if (!this.grip) this.fit();
    const { x, y, scale } = this.view, X = (v: number) => x + v * scale, Y = (v: number) => y + v * scale, a = this.area;
    g.imageSmoothingQuality = 'high';
    g.drawImage(i, x, y, i.width * scale, i.height * scale);
    if (!a) return;
    if (this.marks) {
      for (const m of this.marks) {
        g.strokeStyle = m.color; g.lineWidth = 2; g.setLineDash(m.unsure ? [4, 3] : []);
        g.strokeRect(X(m.left), Y(m.top), Math.max(3, X(m.right) - X(m.left)), Y(m.bottom) - Y(m.top));
        if (m.unsure) { g.fillStyle = '#fff'; g.font = '700 13px system-ui'; g.textAlign = 'center'; g.fillText('?', (X(m.left) + X(m.right)) / 2, Y(m.top) - 2); }
      }
      g.setLineDash([]);
      return;
    }
    // Everything outside the area is darker.
    g.fillStyle = '#000a'; g.beginPath(); g.rect(0, 0, w, h); g.rect(X(a.left), Y(a.top), X(a.right) - X(a.left), Y(a.bottom) - Y(a.top));
    if (this.lane) g.rect(X(a.left), Y(this.lane.top), X(a.right) - X(a.left), Y(this.lane.bottom) - Y(this.lane.top));
    g.fill('evenodd');
    const lines = Math.round((a.beats * PPQ) / a.step), wide = (X(a.right) - X(a.left)) / lines;
    for (let k = 0; k <= lines; k++) {
      const tick = k * a.step, beat = tick % PPQ === 0, bar = tick % (PPQ * 4) === 0;
      if (!beat && wide < 5) continue;
      g.fillStyle = bar ? '#ffb454' : beat ? '#ffb454aa' : '#ffb45455';
      const at = X(a.left + ((a.right - a.left) * k) / lines);
      g.fillRect(at - (bar ? 1 : 0.5), Y(a.top), bar ? 2 : 1, Y(a.bottom) - Y(a.top));
      if (bar && k < lines) { g.font = '600 12px system-ui'; g.textAlign = 'left'; g.fillText(String(tick / PPQ / 4 + 1), at + 3, Y(a.top) - 4); }
    }
    g.strokeStyle = '#ffb454'; g.lineWidth = 2;
    g.strokeRect(X(a.left), Y(a.top), X(a.right) - X(a.left), Y(a.bottom) - Y(a.top));
    const dot = (px: number, py: number, color: string) => { g.beginPath(); g.arc(px, py, 10, 0, 7); g.fillStyle = color; g.fill(); g.strokeStyle = '#17130b'; g.lineWidth = 2; g.stroke(); };
    // Handles stand outside, so that the corner itself stays visible.
    for (const cx of ['left', 'right'] as const) for (const cy of ['top', 'bottom'] as const) dot(X(a[cx]) + (cx === 'left' ? -8 : 8), Y(a[cy]) + (cy === 'top' ? -8 : 8), '#ffb454');
    if (this.lane) {
      g.strokeStyle = '#6fc3df'; g.lineWidth = 2; g.strokeRect(X(a.left), Y(this.lane.top), X(a.right) - X(a.left), Y(this.lane.bottom) - Y(this.lane.top));
      const mid = (X(a.left) + X(a.right)) / 2;
      dot(mid - 34, Y(this.lane.top), '#6fc3df'); dot(mid + 34, Y(this.lane.bottom), '#6fc3df');
    }
    if (this.grip && this.grip.grip !== 'all') this.loupe(g, w, this.grip.grip);
  }

  private loupe(g: CanvasRenderingContext2D, w: number, grip: Exclude<Grip, 'all'>) {
    const a = this.area!, size = 132, px = grip.x ? a[grip.x] : (a.left + a.right) / 2, py = grip.of === 'lane' ? this.lane![grip.y!] : a[grip.y!], zoom = Math.max(3, this.view.scale * 3);
    const left = this.view.x + px * this.view.scale < w / 2 ? w - size - 8 : 8, top = 8;
    g.save();
    g.beginPath(); g.roundRect(left, top, size, size, 14); g.clip();
    g.fillStyle = '#000'; g.fillRect(left, top, size, size);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.image!, left + size / 2 - px * zoom, top + size / 2 - py * zoom, this.image!.width * zoom, this.image!.height * zoom);
    g.fillStyle = '#ffb454';
    if (grip.x) g.fillRect(left + size / 2 - 0.5, top, 1, size);
    g.fillRect(left, top + size / 2 - 0.5, size, 1);
    g.restore();
    g.strokeStyle = '#ffb454'; g.lineWidth = 2; g.beginPath(); g.roundRect(left, top, size, size, 14); g.stroke();
  }

  private down(e: PointerEvent) {
    const a = this.area, i = this.image;
    if (!a || !i || this.marks || this.grip) return;
    const r = this.canvas.getBoundingClientRect(), { x, y, scale } = this.view, sx = e.clientX - r.left, sy = e.clientY - r.top;
    const X = (v: number) => x + v * scale, Y = (v: number) => y + v * scale, spots: { grip: Grip; d: number }[] = [];
    for (const cx of ['left', 'right'] as const) for (const cy of ['top', 'bottom'] as const) spots.push({ grip: { x: cx, y: cy, of: 'area' }, d: Math.hypot(sx - X(a[cx]) - (cx === 'left' ? -8 : 8), sy - Y(a[cy]) - (cy === 'top' ? -8 : 8)) });
    if (this.lane) { const mid = (X(a.left) + X(a.right)) / 2; spots.push({ grip: { x: null, y: 'top', of: 'lane' }, d: Math.hypot(sx - mid + 34, sy - Y(this.lane.top)) }, { grip: { x: null, y: 'bottom', of: 'lane' }, d: Math.hypot(sx - mid - 34, sy - Y(this.lane.bottom)) }); }
    const near = spots.sort((p, q) => p.d - q.d)[0], inside = sx > X(a.left) && sx < X(a.right) && sy > Y(a.top) && sy < Y(a.bottom);
    if (near.d > 34 && !inside) return;
    const grip: Grip = near.d <= 34 ? near.grip : 'all', from = { ...a }, lane = this.lane && { ...this.lane };
    this.grip = { grip, at: { x: sx, y: sy } };
    this.canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
    const limit = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
    const move = (m: PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      const dx = (m.clientX - e.clientX) / scale, dy = (m.clientY - e.clientY) / scale;
      if (grip === 'all') {
        const mx = limit(dx, -from.left, i.width - from.right), my = limit(dy, -from.top, i.height - from.bottom);
        a.left = from.left + mx; a.right = from.right + mx; a.top = from.top + my; a.bottom = from.bottom + my;
      } else if (grip.of === 'lane') {
        const l = this.lane!;
        if (grip.y === 'top') l.top = limit(lane!.top + dy, 0, l.bottom - 8); else l.bottom = limit(lane!.bottom + dy, l.top + 8, i.height);
      } else {
        if (grip.x === 'left') a.left = limit(from.left + dx, 0, a.right - 40); else a.right = limit(from.right + dx, a.left + 40, i.width);
        if (grip.y === 'top') a.top = limit(from.top + dy, 0, a.bottom - 12); else a.bottom = limit(from.bottom + dy, a.top + 12, i.height);
      }
      this.draw();
    };
    const up = (u: PointerEvent) => {
      if (u.pointerId !== e.pointerId) return;
      this.canvas.removeEventListener('pointermove', move); this.canvas.removeEventListener('pointerup', up); this.canvas.removeEventListener('pointercancel', up);
      this.grip = null;
      this.moved(Math.abs(a.left - from.left) > 0.1 || Math.abs(a.right - from.right) > 0.1);
      this.draw();
    };
    this.canvas.addEventListener('pointermove', move); this.canvas.addEventListener('pointerup', up); this.canvas.addEventListener('pointercancel', up);
  }
}
