import type { Part } from './arrange.ts';
import { PPQ } from './pattern.ts';

const varLength = (n: number) => {
  const out = [n & 127];
  while ((n >>>= 7)) out.unshift((n & 127) | 128);
  return out;
};
const text = (s: string) => new TextEncoder().encode(s);

/** A Standard MIDI File with one track (format 0). Its end-of-track mark sits at the full length, so silence at the end is part of the file. */
export function midiFile(part: Part, bpm: number): Uint8Array<ArrayBuffer> {
  const events: { at: number; order: number; bytes: number[] }[] = [];
  for (const n of part.notes) {
    events.push({ at: n.start, order: 1, bytes: [0x90, n.pitch, n.velocity] });
    // A note that ends where the next one begins has to end first.
    events.push({ at: n.start + n.length, order: 0, bytes: [0x80, n.pitch, 64] });
  }
  events.sort((a, b) => a.at - b.at || a.order - b.order || a.bytes[1] - b.bytes[1]);
  const name = text(part.name), tempo = Math.round(60e6 / bpm);
  const track = [
    0, 0xff, 0x03, ...varLength(name.length), ...name,
    0, 0xff, 0x51, 3, (tempo >> 16) & 255, (tempo >> 8) & 255, tempo & 255,
    0, 0xff, 0x58, 4, 4, 2, 24, 8,
  ];
  let at = 0;
  for (const e of events) { track.push(...varLength(e.at - at), ...e.bytes); at = e.at; }
  if (at > part.length) throw new Error('a note is longer than the file');
  track.push(...varLength(part.length - at), 0xff, 0x2f, 0);
  const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  return Uint8Array.from([...text('MThd'), ...u32(6), 0, 0, 0, 1, PPQ >> 8, PPQ & 255, ...text('MTrk'), ...u32(track.length), ...track]);
}
