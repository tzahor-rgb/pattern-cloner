import { compare, DRUMS, demoPattern, double, generate, isFree, lane, newSeed, quantize, readPattern, recipe, setBars, STYLES, TICKS_PER_BAR, type Lane, type Recipe, variation, GENRES, mixNumber, blended, blendOf, namesOf, reblend, recipesOf, varyBlend, withRecipes, type Blend } from '@pattern-cloner/engine';
import { Player } from './audio/player.ts';
import { KITS, type KitId } from './kits/kits.ts';
import { History } from './lib/history.ts';
import { pictureUrl, tidyPictures } from './lib/pictures.ts';
import { hasNotes, loadDesk, loadSettings, saveDesk, saveSettings, type Slot, type Work } from './lib/store.ts';
import { $, escape, nameHtml } from './ui/dom.ts';
import { ExportSheet } from './ui/exportsheet.ts';
import { Grid, type Selection } from './ui/grid.ts';
import { Home } from './ui/home.ts';
import { AddSheet, GridSheet, LaneSheet, PatternSheet, STEPS } from './ui/sheets.ts';
import { SongSheet } from './ui/songsheet.ts';
import { StyleSheet } from './ui/stylesheet.ts';
import { heart, SavedSheet } from './ui/savedsheet.ts';
import { printOf, Saved } from './lib/saved.ts';
import { tempo, tempoHtml } from './ui/tempo.ts';
import './style.css';

declare const __APP_VERSION__: string;
const splash = document.querySelector('#splash small');
if (splash) splash.textContent = `v${__APP_VERSION__.split(' ')[0]}`;

$('#app').innerHTML = `
  <header>
    <button id="menu"><i></i><span></span></button>
    <button id="undo" aria-label="Undo"><svg viewBox="0 0 24 24"><path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3"/></svg></button>
    <button id="redo" aria-label="Redo"><svg viewBox="0 0 24 24"><path d="m15 5 5 5-5 5M20 10H10a6 6 0 0 0 0 12h3"/></svg></button>
    <button id="export">Export</button>
  </header>
  <div id="tools">${tempoHtml}<button id="step"></button><button id="out" aria-label="Show more bars"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6M7 10h6"/></svg></button><button id="in" aria-label="Show fewer bars"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6M7 10h6M10 7v6"/></svg></button></div>
  <main id="grid"><div id="stage"><div id="strip" hidden><button><b>Picture</b><small></small></button><div></div></div><div id="rows"></div><div id="playhead" hidden></div></div></main>
  <div id="doubts" hidden><span></span><button>Next</button></div>
  <div id="note" hidden>
    <p class="doubt"><span></span><button class="keep">It is right</button><button class="next">Next</button></p>
    <div class="velocity"><span>Velocity</span><input type="range" min="1" max="127" aria-label="Velocity"><output></output></div>
    <div class="edit">
      <button data-nudge="-10" aria-label="Earlier">◂</button><span class="at"></span><button data-nudge="10" aria-label="Later">▸</button>
      <button data-length="-1">Shorter</button><button data-length="1">Longer</button><button class="delete danger">Delete</button></div>
  </div>
  <footer><p id="status" role="status"></p>
    <div id="make"><button id="style"><small></small><b></b></button><button id="vary">Variation</button><button id="generate">Generate</button><button id="home">Decks</button></div><div id="transport">
    <button id="play">Play</button><button id="loop" aria-label="Loop"><svg viewBox="0 0 24 24"><path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/></svg></button>
    <button id="save">${heart}</button>${KITS.map(k => `<button data-kit="${k}">${k}</button>`).join('')}</div></footer>`;

const settings = loadSettings({ kit: '909', loop: true, step: 240, view: innerWidth > innerHeight ? 2 : 1, picture: true, recipe: recipe('trap') });
const desk = loadDesk();
const blank = (): Work => ({ name: 'New pattern', bpm: 120, bars: 2, lanes: [] });
/** What the grid shows. It is always the pattern in `desk.slot`. */
let pattern: Work = desk[desk.slot] ?? blank();
/** Every slot has its own undo. */
const histories = { a: new History<Work>(200), b: new History<Work>(200), mix: new History<Work>(200) };
const history = () => histories[desk.slot];
const player: Player = new Player(() => (library.isOpen && library.heard ? library.heard.work : home.isOpen ? home.pattern : pattern), () => home.isOpen);
player.kit = KITS.includes(settings.kit) ? settings.kit : '909';
player.loop = settings.loop;
/** Every drum knows its machine. New ones get the machine that was chosen last. */
const equip = () => { for (const l of pattern.lanes) l.kit ??= player.kit; };
equip();
for (const s of ['a', 'b', 'mix'] as const) histories[s].reset(s === desk.slot ? pattern : desk[s] ?? blank());

let hint = 0;
function status(text: string) {
  $('#status').textContent = text;
  clearTimeout(hint);
  if (text) hint = window.setTimeout(() => status(''), 6000);
}

/** After every finished change. */
function commit() {
  equip();
  history().mark(pattern);
  keepDesk();
  draw();
}
function keepDesk() {
  desk[desk.slot] = pattern;
  if (!saveDesk(desk)) status('This change could not be saved on the device. Export a pattern file to keep it.');
}
function replace(p: Work) { grid.selected = null; pattern = p; }
const keep = () => { saveSettings({ ...settings, kit: player.kit, loop: player.loop }); };

const grid = new Grid($('#grid'), $('#rows'), {
  pattern: () => pattern, step: () => settings.step, view: () => settings.view,
  select(s) { select(s); if (s && !player.playing) void player.preview(s.lane, s.note.velocity); },
  add(l, start) {
    if (!isFree(l.notes, start)) return;
    const note = { start, length: settings.step, velocity: 100 };
    l.notes.push(note);
    grid.selected = { lane: l, note };
    commit();
    if (!player.playing) void player.preview(l, note.velocity);
  },
  openLane: l => laneSheet.open(l),
  addLane: () => addSheet.open(),
  isLocked: l => !!pattern.locked?.includes(keyOf(l)),
  lock(l) {
    const k = keyOf(l), was = pattern.locked ?? [], on = !was.includes(k);
    pattern.locked = on ? [...was, k] : was.filter(x => x !== k);
    commit();
    status(on ? `${l.name} is locked. Generate and Variation leave it as it is.` : '');
  },
  playFrom: tick => void player.play(tick),
  dragged(s, done) { delete s.note.uncertain; if (done) commit(); else draw(); },
});
/** The original picture above the grid, as far as there is one. */
let showing = '';
async function drawStrip() {
  const refs = pattern.source?.pictures ?? [], strip = $('#strip'), open = settings.picture;
  strip.hidden = !refs.length;
  strip.classList.toggle('closed', !open);
  $('#grid').classList.toggle('pictured', !!refs.length && open); $('#grid').classList.toggle('picture-closed', !!refs.length && !open);
  $('#strip small').textContent = open ? 'Hide' : 'Show';
  const key = JSON.stringify(refs);
  if (key === showing) return;
  showing = key;
  const found = await Promise.all(refs.map(async r => ({ ...r, url: await pictureUrl(r.id) })));
  if (key !== showing) return;
  grid.pictures = found.flatMap(f => (f.url ? [{ url: f.url, start: f.start, length: f.length }] : []));
  grid.draw();
}
const doubts = () => pattern.lanes.flatMap(l => l.notes.filter(n => n.uncertain).map(note => ({ lane: l, note }))).sort((a, b) => a.note.start - b.note.start);

function select(s: Selection | null) {
  grid.selected = s;
  draw();
  if (s) $('.sel', $('#rows'))?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

const addSheet = new AddSheet(d => {
  const l = lane(d, []), same = pattern.lanes.filter(x => x.drum === d).length;
  if (same) l.name += ` ${same + 1}`;
  pattern.lanes.push(l);
  commit();
  $('#grid').scrollTop = 1e6;
  if (!player.playing) void player.preview(l);
});
const laneSheet = new LaneSheet({ pattern: () => pattern, changed() { grid.selected = null; commit(); }, listen: l => void player.preview(l), remapped(from, to) {
  // The reading was right about the notes, so the report follows a corrected drum.
  const key = (l: Lane) => l.drum ?? l.name;
  for (const l of pattern.source?.read ?? []) if (key(l) === key(from)) { l.drum = to.drum; l.name = to.name; l.note = to.note; }
} });
const gridSheet = new GridSheet(() => settings.step, s => { settings.step = s; keep(); draw(); }, strength => {
  grid.selected = null;
  const r = quantize(pattern, settings.step, strength);
  commit();
  return [r.moved ? `${r.moved} notes moved.` : 'All notes were on the grid already.', r.joined && `${r.joined} landed on another note and were joined with it.`, r.wrapped && `${r.wrapped} moved from the end to the start of the loop.`].filter(Boolean).join(' ');
});
/** Another length for what is in the grid. New bars are filled from the start of the pattern. */
function resize(n: number): string {
  grid.selected = null;
  const longer = n > pattern.bars && hasNotes(pattern), gone = setBars(pattern, n);
  commit();
  return gone ? `${gone} ${gone === 1 ? 'note' : 'notes'} after the end removed. Undo brings them back.` : longer ? 'The new bars repeat the pattern. Variation changes parts of it.' : '';
}
const patternSheet = new PatternSheet({
  pattern: () => pattern,
  rename(name) { pattern.name = name; commit(); },
  bars: resize,
  double() { double(pattern); commit(); },
  fresh(demo) { player.stop(); replace(demo ? demoPattern() : { name: 'Pattern', bpm: pattern.bpm, bars: 2, lanes: (['kick', 'snare', 'clap', 'closedHat', 'openHat'] as const).map(d => lane(d, [])) }); commit(); },
  async open(f) { const p = readPattern(await f.text()); player.stop(); replace(p); commit(); },
  report() {
    if (!pattern.source) return null;
    const all = compare(pattern, { lanes: pattern.source.read }), sum = (f: (d: typeof all[0]) => number) => all.reduce((n, d) => n + f(d), 0), at = (t: number) => `${Math.floor(t / TICKS_PER_BAR) + 1}.${Math.floor(t / 960) % 4 + 1}.${Math.floor((t % 960) / 240) + 1}`;
    const line = (name: string, right: number, missed: number, extra: number, moved: number) => `${name}: ${right} right, ${missed} missed, ${extra} extra, ${moved} misplaced`;
    return [`Patterner 27 v${__APP_VERSION__}`, line('All', sum(d => d.right), sum(d => d.missed.length), sum(d => d.extra.length), sum(d => d.moved.length)),
      ...all.flatMap(d => [line(d.name, d.right, d.missed.length, d.extra.length, d.moved.length), ...(d.missed.length ? [`  missed at ${d.missed.map(at).join(', ')}`] : []), ...(d.extra.length ? [`  extra at ${d.extra.map(at).join(', ')}`] : []), ...(d.moved.length ? [`  misplaced at ${d.moved.map(m => at(m.to)).join(', ')}`] : [])])].join('\n');
  },
}, __APP_VERSION__);
const setBpm = (bpm: number) => { pattern.bpm = bpm; commit(); };
const showTempo = tempo($('#tools'), () => pattern.bpm, setBpm);
const songSheet: SongSheet = new SongSheet({
  open: () => desk.slot,
  /** Everything that can be a part: the decks first, then the saved ones. */
  choices: () => [...(['a', 'b', 'mix'] as const).flatMap(k => (hasNotes(desk[k]) ? [{ id: k as string, tag: k === 'mix' ? 'Mix' : `Deck ${k.toUpperCase()}`, work: desk[k]! }] : [])), ...saved.list.map(s => ({ id: s.id, tag: 'Saved', work: s.work }))],
  samples: kits => player.samples(kits), kit: () => player.kit, quiet: () => player.stop(),
});
const exportSheet = new ExportSheet(() => pattern, setBpm, () => songSheet.open());

const styleSheet = new StyleSheet({
  recipe: () => shown(), mixed: () => (pattern.blend ? namesOf(pattern) : null), playing: () => player.playing,
  choose(style) {
    const s = STYLES[style];
    if (made().style === style && pattern.made && !pattern.blend) return;
    player.kit = s.kit;
    build({ ...made(), style, swing: s.swing, human: s.human, seed: newSeed(), variations: [] }, s.bpm);
  },
  change(part) {
    if (!pattern.blend) return build({ ...made(), ...part });
    const blend = withRecipes(pattern.blend, r => ({ ...r, ...part }));
    remixed(blend, blended(blend, pattern.bars, lockedLanes()));
  },
  bars(n) { if (hasNotes(pattern)) resize(n); else build({ ...made(), bars: n }); },
  generate: () => fresh(), play: () => $('#play').click(),
});
/** The recipe of this pattern, or the last one used. */
const made = (): Recipe => ({ ...(pattern.made ?? settings.recipe), bars: pattern.bars });
/** What the sliders show. For a mix that is the middle of all it was made from. */
const shown = (): Recipe => {
  const all = pattern.blend ? recipesOf(pattern) : [], mid = (k: 'density' | 'complexity' | 'swing' | 'human') => all.reduce((n, r) => n + r[k], 0) / all.length;
  return all.length ? { ...made(), density: mid('density'), complexity: mid('complexity'), swing: mid('swing'), human: mid('human') } : made();
};
/** Puts new lanes of a mix into the grid. Name, tempo and locks stay. */
function remixed(blend: Blend, lanes: Lane[]) { replace({ ...pattern, blend, lanes }); commit(); }
const keyOf = (l: Lane) => l.drum ?? l.name;
const lockedLanes = () => pattern.lanes.filter(l => pattern.locked?.includes(keyOf(l)));
/** Replaces every drum that is not locked. While it plays, the new pattern takes over without a stop. */
function build(r: Recipe, bpm = pattern.made ? pattern.bpm : STYLES[r.style].bpm) {
  const kept = lockedLanes();
  replace({ ...generate(r, bpm, kept), made: r, ...(kept.length && { locked: kept.map(keyOf) }) });
  settings.recipe = r;
  keep(); commit();
}
const fresh = () => {
  if (pattern.blend) { const n = reblend(pattern.blend, pattern.bars, newSeed(), lockedLanes()); return remixed(n.blend, n.lanes); }
  // The first pattern of a style brings its kit. After that the choice of kit stays.
  if (!pattern.made) player.kit = STYLES[made().style].kit;
  build({ ...made(), seed: newSeed(), variations: [] });
};
const ORDER = (l: Lane) => (l.drum ? Object.keys(DRUMS).indexOf(l.drum) : 99);
const allLocked = () => pattern.lanes.length > 0 && lockedLanes().length === pattern.lanes.length;

/** Puts a pattern into a slot that may not be the open one. Undo in that slot brings back what was there. */
function put(slot: Slot, w: Work) {
  histories[slot].mark(w);
  desk[slot] = w;
  if (slot === desk.slot) replace(w);
  keepDesk();
}
const saved = new Saved(localStorage);
/** The heart: saves a copy, or removes it when these very notes are saved already. */
function keepOrDrop(w: Work): string {
  const was = saved.find(w);
  if (was) return saved.remove(was.id) ? `${was.work.name} was removed from Saved. Tap the heart to save it again.` : 'This could not be removed.';
  const s = saved.add(w);
  return s ? `Saved as ${s.work.name}.` : 'The device has no room to save this. Remove a saved pattern first.';
}
const library: SavedSheet = new SavedSheet(saved, {
  playing: () => player.playing, start: () => void player.play(), stop: () => player.stop(),
  use(s, side) { put(side, structuredClone(s.work)); home.filled(side, s.work.name); },
  closed: () => home.refresh(),
});
const home: Home = new Home({
  isSaved: slot => !!saved.find(desk[slot]!), keep: slot => keepOrDrop(desk[slot]!), savedCount: () => saved.list.length,
  library(target) { player.stop(); library.open(target); },
  desk: () => desk, save: keepDesk, playing: () => player.playing, play: () => $('#play').click(),
  open(slot) {
    desk.slot = slot;
    replace(desk[slot] ?? blank());
    if (!hasNotes(pattern)) player.stop();
    status(''); keepDesk(); home.close(); draw();
    $('#grid').scrollTo(0, 0);
    if (!hasNotes(pattern) && slot !== 'mix') styleSheet.open();
  },
  another(slot) {
    const w = desk[slot]!, kept = w.lanes.filter(l => w.locked?.includes(keyOf(l)));
    if (w.blend) return put(slot, { ...w, ...reblend(w.blend, w.bars, newSeed(), kept) });
    const r = { ...w.made!, bars: w.bars, seed: newSeed(), variations: [] }, next: Work = { ...generate(r, w.bpm, kept), made: r, ...(kept.length && { locked: w.locked }) };
    for (const l of next.lanes) l.kit ??= w.lanes.find(o => keyOf(o) === keyOf(l))?.kit ?? w.lanes[0]?.kit ?? STYLES[r.style].kit;
    put(slot, next);
  },
  clear: slot => put(slot, blank()),
  copy: (from, to) => put(to, structuredClone(desk[from]!)),
  undo(slot) { const w = histories[slot].undo(); if (w) { desk[slot] = w; if (slot === desk.slot) replace(w); keepDesk(); } },
  finish(m) {
    const all = new Set(Object.values(m.sides)), only = all.size === 1 && !all.has('both') ? [...all][0] as 'a' | 'b' : null, from = only && desk[only]!, p: Work = structuredClone(m.pattern);
    // Generate and Variation go on with both sides. At an end of the fader there is only one.
    const blend = from ? from.blend : blendOf(desk.a!, desk.b!, desk, m.sides), louder = from ? from.made : recipesOf(desk.x <= 0.5 ? desk.a! : desk.b!)[0] ?? recipesOf(desk.a!)[0] ?? recipesOf(desk.b!)[0];
    if (blend) p.blend = structuredClone(blend);
    if (louder) p.made = { ...louder, bars: p.bars, variations: from ? louder.variations : [] };
    // Every new mix of a pair gets the next number. The same mix again keeps its own.
    if (desk.mix && printOf(desk.mix) === printOf(p)) p.name = desk.mix.name;
    else if (p.name !== desk.a!.name && p.name !== desk.b!.name) {
      const n = mixNumber(p.name, [...saved.list.map(s => s.work.name), ...[desk.a, desk.b, desk.mix].flatMap(w => w?.name ?? [])], desk.mixes?.[p.name]);
      desk.mixes = { ...desk.mixes, [p.name]: n };
      p.name += ` ${String(n).padStart(2, '0')}`;
    }
    put('mix', p);
    home.open('mix');
  },
}, __APP_VERSION__);

const VIEWS = [0.5, 1, 2, 4, 8, 16, 32, 64];
const zoom = (by: number) => () => {
  const now = Math.min(settings.view, pattern.bars), next = by > 0 ? VIEWS.find(v => v > now) : [...VIEWS].reverse().find(v => v < now);
  if (next) { settings.view = Math.min(next, VIEWS.find(v => v >= pattern.bars)!); keep(); draw(); }
};

function draw() {
  $('#menu i').textContent = desk.slot === 'mix' ? 'Mix' : desk.slot.toUpperCase();
  $('#menu span').innerHTML = nameHtml(pattern.name);
  $<HTMLButtonElement>('#undo').disabled = !history().canUndo;
  $<HTMLButtonElement>('#redo').disabled = !history().canRedo;
  $('#step').innerHTML = escape(STEPS.find(s => s[0] === settings.step)?.[1] ?? '1/16').replace(' triplet', '<small>T</small>');
  $<HTMLButtonElement>('#in').disabled = settings.view <= VIEWS[0];
  $<HTMLButtonElement>('#out').disabled = settings.view >= pattern.bars;
  if (document.activeElement !== $('#tools input')) showTempo();
  void drawStrip();
  const mixed = pattern.blend ? namesOf(pattern) : null;
  $('#style small').textContent = !mixed ? GENRES.find(g => g.styles.includes(made().style))?.name ?? '' : mixed.length === 2 ? `${mixed[0]} x` : 'Mix of';
  $('#style b').textContent = !mixed ? STYLES[made().style].name : mixed.length === 2 ? mixed[1] : `${mixed.length} patterns`;
  $<HTMLButtonElement>('#vary').disabled = !pattern.lanes.some(l => l.notes.length);
  const filled = hasNotes(pattern), kept = filled && !!saved.find(pattern), h = $<HTMLButtonElement>('#save');
  h.disabled = !filled; h.classList.toggle('kept', kept); h.setAttribute('aria-pressed', String(kept)); h.setAttribute('aria-label', kept ? 'Saved. Tap to remove' : 'Save');
  grid.draw();
  drawNote();
  drawPlayer();
  const open = doubts().length;
  $('#doubts').hidden = !open || !!grid.selected?.note.uncertain;
  $('#doubts span').textContent = `${open} ${open === 1 ? 'note' : 'notes'} to check`;
}

function drawNote() {
  const n = grid.selected?.note, box = $('#note');
  box.hidden = !n;
  if (!n) return;
  $('.doubt', box).hidden = !n.uncertain;
  $('.doubt span', box).textContent = n.uncertain ?? '';
  $<HTMLInputElement>('.velocity input', box).value = String(n.velocity);
  $('.velocity output', box).textContent = `${n.velocityEstimated ? '≈ ' : ''}${n.velocity}`;
  const step = settings.step, off = n.start - Math.round(n.start / step) * step, beat = Math.floor(n.start / 960);
  $('.at', box).innerHTML = `${Math.floor(n.start / TICKS_PER_BAR) + 1}.${beat % 4 + 1}.${Math.floor((n.start % 960) / 240) + 1}<small>${off ? `${off > 0 ? '+' : '−'}${Math.abs(off * 60000 / pattern.bpm / 960).toFixed(0)} ms` : 'on grid'}</small>`;
}

function drawPlayer() {
  $('#play').textContent = player.playing ? 'Stop' : 'Play';
  $('#play').classList.toggle('on', player.playing);
  const press = (b: Element, on: boolean) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); };
  press($('#loop'), player.loop);
  document.querySelectorAll<HTMLElement>('[data-kit]').forEach(b => press(b, pattern.lanes.length ? pattern.lanes.every(l => l.kit === b.dataset.kit) : b.dataset.kit === player.kit));
}

let frame = 0;
function follow() { if (library.isOpen) library.playhead(player.position); else if (home.isOpen) home.playhead(player.position); else grid.playhead(player.position); frame = player.playing ? requestAnimationFrame(follow) : 0; }
player.onChange = () => { drawPlayer(); if (styleSheet.isOpen) styleSheet.draw(); if (home.isOpen) home.drawPlay(); if (library.isOpen) library.draw(); if (!frame) follow(); };
player.onError = text => { const say = /909/.test(text) ? `${text[0].toUpperCase()}${text.slice(1)}.` : `No sound: ${text}. Tap Play again.`; status(say); home.say(say); };

$('#menu').onclick = () => patternSheet.open();
$('#style').onclick = () => styleSheet.open();
$('#generate').onclick = () => { if (allLocked()) status('Every drum is locked. Unlock one to change it.'); else fresh(); };
$('#vary').onclick = () => {
  if (allLocked()) return status('Every drum is locked. Unlock one to change it.');
  // From the notes as they are now, so that edits by hand stay unless their half bar is replaced.
  const r = made(), seed = newSeed(), kept = lockedLanes(), free = pattern.lanes.filter(l => !kept.includes(l)), { blend } = pattern;
  if (blend) return remixed({ ...blend, variations: [...blend.variations, seed] }, [...varyBlend(free, blend, pattern.bars, seed, kept), ...kept].sort((a, b) => ORDER(a) - ORDER(b)));
  const next = variation(free, r, seed, kept);
  // A second lane of the same drum stays as it is.
  replace({ ...pattern, lanes: pattern.lanes.flatMap((l, i) => (kept.includes(l) || pattern.lanes.findIndex(o => keyOf(o) === keyOf(l)) < i ? [l] : next.filter(n => keyOf(n) === keyOf(l)).slice(0, 1))).concat(next.filter(n => !pattern.lanes.some(l => keyOf(l) === keyOf(n)))), made: { ...r, variations: [...r.variations, seed] } });
  commit();
};
$('#save').onclick = () => { const text = keepOrDrop(pattern); draw(); status(text); };
$('#home').onclick = () => { if (!player.playing || !home.playable()) player.stop(); home.show(); };
$('#strip button').onclick = () => { settings.picture = !settings.picture; keep(); draw(); };
/** Goes to the next note that may be wrong, in the middle of the view so that the picture above it can be compared. */
const nextDoubt = () => {
  const all = doubts(), now = all.findIndex(d => d.note === grid.selected?.note), next = all[(now + 1) % all.length], from = grid.selected?.note.start ?? 0;
  select(now < 0 ? all.find(d => d.note.start >= from) ?? next : next);
  status('');
  $('.sel', $('#rows'))?.scrollIntoView({ block: 'center', inline: 'center' });
};
$('#doubts button').onclick = nextDoubt;
$('#export').onclick = () => { exportSheet.open(); };
const travel = (p: Work | null) => { if (!p) return; replace(p); keepDesk(); draw(); };
$('#undo').onclick = () => travel(history().undo());
$('#redo').onclick = () => travel(history().redo());
$('#step').onclick = () => gridSheet.open();
$('#out').onclick = zoom(1);
$('#in').onclick = zoom(-1);
$('#play').onclick = () => { if (player.playing) player.stop(); else void player.play(); };
$('#loop').onclick = () => { player.loop = !player.loop; keep(); drawPlayer(); };
$('footer').addEventListener('click', e => {
  const k = (e.target as HTMLElement).closest<HTMLElement>('[data-kit]')?.dataset.kit as KitId | undefined;
  if (!k) return;
  // Locked drums keep their machine as well. So a mix is: lock the kick, tap another machine.
  const held = lockedLanes(), stay = held.filter(l => l.kit !== k);
  player.kit = k;
  for (const l of pattern.lanes) if (!held.includes(l)) l.kit = k;
  if (pattern.blend) pattern.blend.kit = k;
  keep(); commit();
  status(stay.length ? `Locked, so not changed: ${stay.map(l => `${l.name} ${l.kit}`).join(', ')}.` : '');
});

const slider = $<HTMLInputElement>('.velocity input');
slider.oninput = () => { const n = grid.selected?.note; if (!n) return; n.velocity = Number(slider.value); delete n.velocityEstimated; grid.draw(); drawNote(); };
slider.onchange = () => { const s = grid.selected; if (!s) return; commit(); if (!player.playing) void player.preview(s.lane, s.note.velocity); };
$('#note').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('button'), s = grid.selected;
  if (!b || !s) return;
  const n = s.note, end = pattern.bars * TICKS_PER_BAR;
  if (b.dataset.nudge) {
    const to = n.start + Number(b.dataset.nudge);
    if (to < 0 || to >= end) return status('The note is at the edge of the pattern.');
    if (!isFree(s.lane.notes, to, n)) return status('Another note starts there.');
    n.start = to;
    delete n.uncertain;
  } else if (b.dataset.length) {
    const half = settings.step / 2;
    n.length = Math.min(end - n.start, Math.max(half, (Math.round(n.length / half) + Number(b.dataset.length)) * half));
  } else if (b.classList.contains('delete')) { s.lane.notes = s.lane.notes.filter(x => x !== n); grid.selected = null; } else if (b.classList.contains('keep')) delete n.uncertain; else if (b.classList.contains('next')) return nextDoubt();
  commit();
});

// Safari still zooms with two fingers when the page asks it not to.
document.addEventListener('gesturestart', e => e.preventDefault());
if (import.meta.env.PROD) void navigator.serviceWorker?.register('./sw.js').catch(() => {});
void navigator.storage?.persist?.().catch(() => {});
player.preload();
void tidyPictures((['a', 'b', 'mix'] as const).flatMap(k => desk[k]?.source?.pictures.map(q => q.id) ?? []));
draw();
home.show();
// For index.html: everything above worked. Must stay the last line.
document.documentElement.dataset.started = '';
