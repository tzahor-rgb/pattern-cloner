import type { Drum, Lane, Pattern } from '@pattern-cloner/engine';
import { chokeGroup, KITS, LEVEL, soundFor, soundsOf, velocityGain, type KitId } from '../kits/kits.ts';
import { DRUMS_909, synth909 } from '../kits/synth909.ts';
import { Sequencer } from './sequencer.ts';

/** Notes are handed to the audio clock this long ahead. A change is heard after at most this time. */
const AHEAD = 0.12, EVERY = 25;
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

  constructor(private readonly pattern: () => Pattern) {
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.playing) this.stop(); });
  }

  /** Downloads the sample files, before the first tap. */
  preload() { for (const k of KITS) if (k !== '909') for (const d of soundsOf(k)) void this.file(k, d).catch(() => {}); }

  private file(kit: KitId, drum: Drum) {
    const url = `./kits/${kit}/${drum}.wav`;
    let f = this.files.get(url);
    if (!f) {
      f = fetch(url).then(r => { if (!r.ok) throw new Error(`the ${kit} sounds could not be loaded`); return r.arrayBuffer(); });
      f.catch(() => this.files.delete(url));
      this.files.set(url, f);
    }
    return f;
  }

  /** Call directly from a tap. iOS starts sound only then. */
  private async ready(): Promise<AudioContext> {
    // Asks iOS to treat this as media playback, which should ignore the silent switch.
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) { try { session.type = 'playback'; } catch { /* unsupported */ } }
    if (this.ctx && this.ctx.state !== 'running') {
      await Promise.race([this.ctx.resume().catch(() => {}), wait(800)]);
      if ((this.ctx.state as string) !== 'running') { this.ctx.onstatechange = null; void this.ctx.close().catch(() => {}); this.ctx = null; }
    }
    if (!this.ctx) {
      const ctx = new AudioContext({ latencyHint: 'interactive' });
      const resumed = ctx.resume().catch(() => {});
      this.ctx = ctx;
      this.kits.clear();
      this.loaded.clear();
      // Several loud drums at once must not distort.
      const limiter = new DynamicsCompressorNode(ctx, { threshold: -4, knee: 2, ratio: 20, attack: 0.002, release: 0.08 });
      this.out = new GainNode(ctx, { gain: 0.7 });
      this.out.connect(limiter).connect(ctx.destination);
      ctx.onstatechange = () => { if (this.ctx === ctx && this.playing && ctx.state !== 'running') this.stop(); };
      await Promise.race([resumed, wait(1500)]);
    }
    return this.ctx;
  }

  private load(kit: KitId): Promise<Sounds> {
    let k = this.kits.get(kit);
    if (k) return k;
    const ctx = this.ctx!, sounds: Sounds = {};
    const add = (drum: Drum, buffer: AudioBuffer) => {
      const x = buffer.getChannelData(0), fade = Math.min(x.length, Math.round(buffer.sampleRate * 0.004));
      let peak = 0;
      for (const v of x) peak = Math.max(peak, Math.abs(v));
      // Some samples end abruptly.
      for (let i = 0; i < fade; i++) x[x.length - 1 - i] *= i / fade;
      sounds[drum] = { buffer, scale: LEVEL[drum] / (peak || 1) };
    };
    k = kit === '909'
      ? Promise.resolve().then(() => { for (const d of DRUMS_909) { const x = synth909(d, ctx.sampleRate), b = ctx.createBuffer(1, x.length, ctx.sampleRate); b.getChannelData(0).set(x); add(d, b); } return sounds; })
      : Promise.all(soundsOf(kit).map(async d => add(d, await ctx.decodeAudioData((await this.file(kit, d)).slice(0))))).then(() => sounds);
    k.then(s => { if (this.ctx === ctx) this.loaded.set(kit, s); }, () => this.kits.delete(kit));
    this.kits.set(kit, k);
    return k;
  }
  private readonly loaded = new Map<KitId, Sounds>();

  private hit(lane: Lane, velocity: number, time: number) {
    const ctx = this.ctx!, kit = lane.kit ?? this.kit, { drum } = soundFor(kit, lane), s = this.loaded.get(kit)?.[drum];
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

  async play(fromTick = 0) {
    const mine = ++this.request;
    try {
      const ctx = await this.ready();
      await Promise.all([...new Set(this.pattern().lanes.map(l => l.kit ?? this.kit))].map(k => this.load(k)));
      if (mine !== this.request) return;
      this.silence();
      this.sequencer.start(ctx.currentTime + 0.06, fromTick);
      this.playing = true;
      clearInterval(this.timer);
      this.timer = window.setInterval(() => this.pump(), EVERY);
      this.pump();
    } catch (err) { this.onError(err instanceof Error ? err.message : String(err)); }
    this.onChange();
    for (const k of KITS) if (this.ctx) void this.load(k).catch(() => {});
  }

  private pump() {
    const now = this.ctx!.currentTime;
    for (const h of this.sequencer.advance(now + AHEAD, this.pattern(), this.loop)) this.hit(h.lane, h.note.velocity, h.time);
    if (this.sequencer.ended && now > this.sequencer.endTime) this.finish();
  }

  stop() { this.request++; this.silence(); this.finish(); }
  private finish() { clearInterval(this.timer); this.playing = false; this.onChange(); }
  private silence() {
    const now = this.ctx?.currentTime ?? 0;
    for (const v of this.voices) { v.gain.gain.cancelScheduledValues(now); v.gain.gain.setTargetAtTime(0, now, 0.004); v.source.stop(Math.max(now + 0.04, v.time)); }
    this.last.clear();
  }

  /** One hit, to hear a lane or a new note. */
  async preview(lane: Lane, velocity = 100) {
    try { const ctx = await this.ready(); await this.load(lane.kit ?? this.kit); this.hit(lane, velocity, ctx.currentTime); } catch (err) { this.onError(err instanceof Error ? err.message : String(err)); }
  }

  /** What is heard right now, in ticks. */
  get position() {
    const c = this.ctx;
    return this.playing && c ? this.sequencer.tickAt(c.currentTime - (c.outputLatency || c.baseLatency || 0)) : null;
  }
}
