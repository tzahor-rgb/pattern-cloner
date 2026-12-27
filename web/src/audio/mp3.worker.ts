import { encodeMp3, MP3_RATE } from '@pattern-cloner/mp3';
import type { KitId } from '../kits/kits.ts';
import { renderSong, type Samples, type SongPart } from './render.ts';

export interface Job { parts: SongPart[]; bpm: number; samples: Samples; kit: KitId }
export type Answer = { done: number } | { bytes: Uint8Array<ArrayBuffer> } | { error: string };

const say = (a: Answer) => (self as unknown as { postMessage(m: unknown): void }).postMessage(a);
self.onmessage = (e: MessageEvent<Job>) => {
  const { parts, bpm, samples, kit } = e.data;
  try { say({ bytes: encodeMp3(renderSong(parts, bpm, samples, kit, MP3_RATE), done => say({ done })) as Uint8Array<ArrayBuffer> }); } catch (err) { say({ error: err instanceof Error ? err.message : String(err) }); }
};
