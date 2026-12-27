import type { Drum, Lane, Pattern } from '@pattern-cloner/engine';
import { chokeGroup, KITS, LEVEL, soundFor, soundsOf, velocityGain, type KitId } from '../kits/kits.ts';
import { DRUMS_909, synth909 } from '../kits/synth909.ts';
import type { Samples } from './render.ts';
import { Sequencer } from './sequencer.ts';

/** Notes are handed to the audio clock this long ahead. A change is heard after at most this time. */
const AHEAD = 0.12, EVERY = 25;
/** Sound is decoded apart from the output, so it survives when the output has to be made anew. */
const RATE = 48000;
/** A clock that stands still this long is dead, whatever its state says. In milliseconds. */
const STALL = 700;
const within = <T>(p: Promise<T>, ms: number, text: string) => Promise.race([p, wait(ms).then(() => { throw new Error(text); })]);
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

interface Voice { source: AudioBufferSourceNode; gain: GainNode; time: number }
type Sounds = Partial<Record<Drum, { buffer: AudioBuffer; scale: number }>>;

/** Plays the pattern, every lane with the sound of its machine. Reads the pattern while it plays, so edits need no restart. */
export class Player {
  /** For lanes without a machine of their own. */
  kit: KitId = '909';
  loop = true;
  playing = false;
  onChange: () => void = () => {};
  onError: (text: string) => void = () => {};
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private readonly files = new Map<string, Promise<ArrayBuffer>>();
  private readonly kits = new Map<KitId, Promise<Sounds>>();
  private readonly sequencer = new Sequencer();
  private readonly voices = new Set<Voice>();
  private readonly last = new Map<string, Voice>();
  private timer = 0;
  private request = 0;

  /** The output was in the background. On iOS it may then claim to run and stay silent for good. */
  private stale = false;
  private clock = { time: -1, since: 0 };
  private rescued = false;

  constructor(private readonly pattern: () => Pattern, /** Repeats even when the loop button is off. */ private readonly always: () => boolean = () => false) {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) return; this.stale = true; if (this.playing) this.stop(); });
  }

  /** Gets all sounds ready before the first tap. */
  preload() { for (const k of KITS) void this.load(k).catch(() => {}); }

  private file(kit: KitId, drum: Drum) {
    const url = `./kits/${kit}/${drum}.wav`;
    let f = this.files.get(url);
    if (!f) {
      const text = `the ${kit} sounds could not be loaded`;
      f = within(fetch(url).then(r => { if (!r.ok) throw new Error(text); return r.arrayBuffer(); }), 8000, text);
      f.catch(() => this.files.delete(url));
      this.files.set(url, f);
    }
    return f;
  }

  /**
   * Call directly from a tap: iOS starts sound only then, so a new output must be made before anything is waited for.
   * An output that is not surely alive is replaced, not repaired. That is cheap, because the sounds stay loaded.
   */
  private async ready(fresh = false): Promise<AudioContext> {
    // Asks iOS to treat this as media playback, which should ignore the silent switch.
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) { try { session.type = 'playback'; } catch { /* unsupported */ } }
    if (this.ctx && (fresh || this.stale || this.ctx.state !== 'running')) this.discard();
    if (!this.ctx) {
      const ctx = new AudioContext({ latencyHint: 'interactive' });
      const resumed = ctx.resume().catch(() => {});
      this.ctx = ctx;
      this.stale = false;
      // Several loud drums at once must not distort.
      const limiter = new DynamicsCompressorNode(ctx, { threshold: -4, knee: 2, ratio: 20, attack: 0.002, release: 0.08 });
      this.out = new GainNode(ctx, { gain: 0.7 });
      this.out.connect(limiter).connect(ctx.destination);
      let ran = false;
      ctx.onstatechange = () => { if (ctx.state === 'running') ran = true; else if (this.ctx === ctx && this.playing && ran) this.stop(); };
      await Promise.race([resumed, wait(1000)]);
    }
    return this.ctx;
  }
  private discard() {
    const old = this.ctx;
    this.ctx = null;
    this.voices.clear(); this.last.clear();
    if (old) { old.onstatechange = null; void old.close().catch(() => {}); }
  }

  private load(kit: KitId): Promise<Sounds> {
    let k = this.kits.get(kit);
    if (k) return k;
    const sounds: Sounds = {}, text = `the ${kit} sounds could not be prepared`;
    const add = (drum: Drum, buffer: AudioBuffer) => {
      const x = buffer.getChannelData(0), fade = Math.min(x.length, Math.round(buffer.sampleRate * 0.004));
      let peak = 0;
      for (const v of x) peak = Math.max(peak, Math.abs(v));
      // Some samples end abruptly.
      for (let i = 0; i < fade; i++) x[x.length - 1 - i] *= i / fade;
      sounds[drum] = { buffer, scale: LEVEL[drum] / (peak || 1) };
    };
    k = kit === '909'
      ? Promise.resolve().then(() => { for (const d of DRUMS_909) { const x = synth909(d, RATE), b = new AudioBuffer({ length: x.length, sampleRate: RATE }); b.getChannelData(0).set(x); add(d, b); } return sounds; })
      : Promise.all(soundsOf(kit).map(async d => { const bytes = (await this.file(kit, d)).slice(0); add(d, await within(new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes), 4000, text)); })).then(() => sounds);
    k.then(s => { this.loaded.set(kit, s); }, () => this.kits.delete(kit));
    this.kits.set(kit, k);
    return k;
  }
  private readonly loaded = new Map<KitId, Sounds>();
  /** The sounds of some machines as plain numbers at `RATE`, for an MP3. Fails when one cannot be loaded. */
  async samples(kits: KitId[]): Promise<Samples> {
    const out: Samples = {};
    for (const k of kits) for (const [drum, s] of Object.entries(await this.load(k))) out[`${k}/${drum}`] = { x: s.buffer.getChannelData(0).slice(), scale: s.scale };
    return out;
  }

  private hit(lane: Lane, velocity: number, time: number) {
    // Until a machine is loaded, or when it cannot be, the 909 stands in: it needs no files.
    const ctx = this.ctx!, own = lane.kit ?? this.kit, kit = this.loaded.has(own) ? own : '909', { drum } = soundFor(kit, lane), s = this.loaded.get(kit)?.[drum];
    if (!s) return;
    // Hats cut each other off across machines. Other drums only cut off the same sound.
    const choke = chokeGroup(drum), group = choke === 'hat' ? choke : kit + choke, before = this.last.get(group);
    if (before && before.time < time - 0.001) before.gain.gain.setTargetAtTime(0, time, 0.004);
    const source = new AudioBufferSourceNode(ctx, { buffer: s.buffer }), gain = new GainNode(ctx, { gain: s.scale * velocityGain(velocity) });
    source.connect(gain).connect(this.out);
    source.start(Math.max(time, ctx.currentTime));
    const voice = { source, gain, time };
    this.voices.add(voice);
    this.last.set(group, voice);
    source.onended = () => { this.voices.delete(voice); gain.disconnect(); };
  }

  /** Loads what is needed, but never lets the start wait long for it. */
  private async sounds(kits: KitId[]) {
    await this.load('909');
    const all = Promise.all(kits.map(k => this.load(k)));
    all.catch(err => this.onError(`${err instanceof Error ? err.message : String(err)}, so you hear the 909`));
    await Promise.race([all.catch(() => {}), wait(1200)]);
  }

  async play(fromTick = 0, fresh = false) {
    const mine = ++this.request;
    this.rescued = fresh;
    try {
      const ctx = await this.ready(fresh);
      await this.sounds([...new Set(this.pattern().lanes.map(l => l.kit ?? this.kit))]);
      if (mine !== this.request) return;
      if (this.ctx !== ctx) throw new Error('the sound was interrupted');
      this.silence();
      this.sequencer.start(ctx.currentTime + 0.06, fromTick);
      this.playing = true;
      this.clock = { time: ctx.currentTime, since: performance.now() };
      clearInterval(this.timer);
      this.timer = window.setInterval(() => this.pump(), EVERY);
      this.pump();
    } catch (err) { if (mine === this.request) this.onError(err instanceof Error ? err.message : String(err)); }
    this.onChange();
    for (const k of KITS) void this.load(k).catch(() => {});
  }

  private pump() {
    const ctx = this.ctx;
    if (!ctx) return this.stop();
    const now = ctx.currentTime, real = performance.now();
    if (now !== this.clock.time) this.clock = { time: now, since: real };
    else if (real - this.clock.since > STALL) return this.rescue();
    for (const h of this.sequencer.advance(now + AHEAD, this.pattern(), this.loop || this.always())) this.hit(h.lane, h.note.velocity, h.time);
    if (this.sequencer.ended && now > this.sequencer.endTime) this.finish();
  }
  /** The clock stands still, so nothing is heard. Tries once with a new output, then says so instead of pretending to play. */
  private rescue() {
    const again = !this.rescued;
    this.stop();
    this.discard();
    if (again) void this.play(0, true); else this.onError('the iPhone did not start it');
  }

  stop() { this.request++; this.silence(); this.finish(); }
  private finish() { clearInterval(this.timer); this.playing = false; this.onChange(); }
  private silence() {
    const now = this.ctx?.currentTime ?? 0;
    if (this.ctx) for (const v of this.voices) { v.gain.gain.cancelScheduledValues(now); v.gain.gain.setTargetAtTime(0, now, 0.004); v.source.stop(Math.max(now + 0.04, v.time)); }
    this.last.clear();
  }

  /** One hit, to hear a lane or a new note. */
  async preview(lane: Lane, velocity = 100) {
    try { const ctx = await this.ready(); await this.sounds([lane.kit ?? this.kit]); if (this.ctx === ctx) this.hit(lane, velocity, ctx.currentTime); } catch (err) { this.onError(err instanceof Error ? err.message : String(err)); }
  }

  /** What is heard right now, in ticks. */
  get position() {
    const c = this.ctx;
    return this.playing && c ? this.sequencer.tickAt(c.currentTime - (c.outputLatency || c.baseLatency || 0)) : null;
  }
}
