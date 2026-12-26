import { MAX_BPM, MIN_BPM } from '@pattern-cloner/engine';
import { $, fmt } from './dom.ts';

export const tempoHtml = `<div class="tempo"><button class="slower" aria-label="Slower">−</button><label><input inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="BPM"><span>BPM</span></label><button class="faster" aria-label="Faster">+</button></div>`;

/** A tempo field with buttons. Returns a function that shows the current value. */
export function tempo(root: ParentNode, get: () => number, set: (bpm: number) => void) {
  const input = $<HTMLInputElement>('.tempo input', root), show = () => { input.value = fmt(get()); };
  const change = (v: number) => { if (Number.isFinite(v)) set(Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(v * 100) / 100))); show(); };
  input.onfocus = () => input.select();
  input.onchange = () => change(input.value.trim() ? Number(input.value.replace(',', '.')) : NaN);
  input.onkeydown = e => { if (e.key === 'Enter') input.blur(); };
  $('.slower', root).onclick = () => change(get() - 1);
  $('.faster', root).onclick = () => change(get() + 1);
  return show;
}
