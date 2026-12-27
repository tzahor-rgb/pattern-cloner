import { GENRES, STYLES, type Recipe, type StyleId } from '@pattern-cloner/engine';
import { $ } from './dom.ts';
import { Sheet } from './sheet.ts';

const SLIDERS = [
  { key: 'density', name: 'Density', low: 'Sparse', high: 'Full', min: 0, max: 100, scale: 100 },
  { key: 'complexity', name: 'Complexity', low: 'Plain', high: 'Wild', min: 0, max: 100, scale: 100 },
  { key: 'swing', name: 'Swing', low: 'Straight', high: 'Shuffled', min: 50, max: 72, scale: 1 },
  { key: 'human', name: 'Human feel', low: 'Machine', high: 'Loose', min: 0, max: 100, scale: 100 },
] as const;

export interface StyleHost {
  recipe(): Recipe;
  /** What was mixed, when the pattern is a mix. */
  mixed(): string[] | null;
  playing(): boolean;
  choose(s: StyleId): void;
  /** Rebuilds the pattern from the same idea with other settings. */
  change(part: Partial<Recipe>): void;
  /** Makes what is there longer or shorter. */
  bars(n: number): void;
  generate(): void;
  play(): void;
}

/** Genre, style and settings of the generator. */
export class StyleSheet {
  private genre = 0;
  private readonly sheet = new Sheet(`
    <p class="info mix" hidden></p>
    <section><h2>Genre</h2><div class="seg genres">${GENRES.map((g, i) => `<button data-genre="${i}">${g.name}</button>`).join('')}</div></section>
    <section><h2>Style</h2><div class="kinds styles"></div></section>
    <section><h2>Length in bars</h2><div class="seg">${[1, 2, 4, 8].map(n => `<button data-bars="${n}">${n}</button>`).join('')}</div></section>
    <section class="sliders">${SLIDERS.map(s => `<label><span>${s.name}<output data-of="${s.key}"></output></span><input type="range" data-key="${s.key}" min="${s.min}" max="${s.max}"><small><i>${s.low}</i><i>${s.high}</i></small></label>`).join('')}</section>
    <p class="info">Style and sliders rebuild every drum that is not locked, also the ones you edited. A longer length keeps the pattern and repeats it. Undo takes back either.</p>
    <div class="actions"><div><button class="share generate">Generate</button><button class="play"></button></div></div>`);

  constructor(private readonly host: StyleHost) {
    const r = this.sheet.body;
    this.sheet.title = 'Style';
    r.addEventListener('click', e => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (!b) return;
      if (b.dataset.genre) { this.genre = Number(b.dataset.genre); const all = GENRES[this.genre].styles; if (all.length === 1 && !host.mixed()) host.choose(all[0]); }
      else if (b.dataset.style) host.choose(b.dataset.style as StyleId);
      else if (b.dataset.bars) host.bars(Number(b.dataset.bars));
      else if (b.classList.contains('generate')) host.generate();
      else if (b.classList.contains('play')) host.play();
      this.draw();
    });
    r.querySelectorAll<HTMLInputElement>('input[type=range]').forEach(i => {
      const s = SLIDERS.find(x => x.key === i.dataset.key)!;
      i.oninput = () => this.label(s.key, Number(i.value));
      i.onchange = () => { host.change({ [s.key]: Number(i.value) / s.scale }); this.draw(); };
    });
  }
  open() { this.genre = Math.max(0, GENRES.findIndex(g => g.styles.includes(this.host.recipe().style))); this.draw(); this.sheet.open(); }
  get isOpen() { return this.sheet.isOpen; }
  private label(key: string, v: number) { $(`[data-of=${key}]`, this.sheet.body).textContent = `${v}%`; }
  draw() {
    const r = this.sheet.body, now = this.host.recipe(), mixed = this.host.mixed(), on = (sel: string, is: (b: HTMLElement) => boolean) => r.querySelectorAll<HTMLElement>(sel).forEach(b => { b.classList.toggle('on', is(b)); b.setAttribute('aria-pressed', String(is(b))); });
    $('.styles', r).innerHTML = GENRES[this.genre].styles.map(s => `<button data-style="${s}"><b>${STYLES[s].name}</b><span>${STYLES[s].about}</span></button>`).join('');
    const info = $('.mix', r);
    info.hidden = !mixed;
    info.textContent = mixed ? `A mix of ${mixed.join(' and ')}. Generate makes both anew and mixes them the same way. The sliders change both. A style below replaces the mix.` : '';
    on('[data-genre]', b => Number(b.dataset.genre) === this.genre);
    on('[data-style]', b => !mixed && b.dataset.style === now.style);
    on('[data-bars]', b => Number(b.dataset.bars) === now.bars);
    for (const s of SLIDERS) { const v = Math.round(now[s.key] * s.scale); $<HTMLInputElement>(`[data-key=${s.key}]`, r).value = String(v); this.label(s.key, v); }
    $('.play', r).textContent = this.host.playing() ? 'Stop' : 'Play';
  }
}
