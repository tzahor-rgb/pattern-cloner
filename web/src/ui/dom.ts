export const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
export const fmt = (n: number) => String(Math.round(n * 100) / 100);
export const escape = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
/** A name that may be cut in the middle, but never loses the number at its end. */
export function nameHtml(name: string) { const m = /^(.*\S) (\d\d)$/.exec(name); return m ? `<b class="cut">${escape(m[1])}</b><b class="num">${m[2]}</b>` : `<b class="cut">${escape(name)}</b>`; }
