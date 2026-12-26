import { DRUMS, type Drum, type Lane } from '@pattern-cloner/engine';

export type KitId = '707' | '808' | '909';
export const KITS: KitId[] = ['707', '808', '909'];

/** The drums each machine has. */
const HAS: Record<KitId, Drum[]> = {
  707: ['kick', 'rim', 'snare', 'clap', 'lowTom', 'closedHat', 'openHat', 'midTom', 'crash', 'highTom', 'ride', 'tambourine', 'cowbell'],
  808: ['kick', 'rim', 'snare', 'clap', 'lowTom', 'closedHat', 'openHat', 'midTom', 'crash', 'highTom', 'cowbell', 'highConga', 'lowConga', 'maracas', 'claves'],
  909: ['kick', 'rim', 'snare', 'clap', 'lowTom', 'closedHat', 'openHat', 'midTom', 'crash', 'highTom', 'ride'],
};
/** What to use instead, best first. */
const NEAR: Partial<Record<Drum, Drum[]>> = {
  pedalHat: ['closedHat'], ride: ['crash'], tambourine: ['maracas', 'closedHat'], maracas: ['tambourine', 'closedHat'],
  cowbell: ['rim'], claves: ['rim'], highConga: ['highTom'], lowConga: ['lowTom'],
};

/** The sound a kit plays for a lane. `instead` names it when the kit does not have the drum itself. */
export function soundFor(kit: KitId, lane: Pick<Lane, 'drum' | 'note'>): { drum: Drum; instead: string | null } {
  // An unknown drum goes by its MIDI note.
  const want = lane.drum ?? (Object.keys(DRUMS) as Drum[]).reduce((a, b) => (Math.abs(DRUMS[b].note - lane.note) < Math.abs(DRUMS[a].note - lane.note) ? b : a));
  const drum = HAS[kit].includes(want) ? want : NEAR[want]!.find(d => HAS[kit].includes(d))!;
  return { drum, instead: drum === lane.drum ? null : kit === '808' && drum === 'crash' ? 'Cymbal' : DRUMS[drum].name };
}

export const soundsOf = (kit: KitId) => HAS[kit];

/** Peak level of each drum, so that the kits are balanced alike. */
export const LEVEL: Record<Drum, number> = {
  kick: 1, snare: 0.75, clap: 0.7, rim: 0.55, lowTom: 0.75, midTom: 0.75, highTom: 0.75, closedHat: 0.4, pedalHat: 0.4, openHat: 0.42,
  crash: 0.5, ride: 0.4, tambourine: 0.4, cowbell: 0.45, highConga: 0.6, lowConga: 0.6, maracas: 0.35, claves: 0.45,
};
/** Hats cut each other off. Every other drum only cuts off itself. */
export const chokeGroup = (d: Drum) => (d === 'openHat' || d === 'closedHat' || d === 'pedalHat' ? 'hat' : d);
/** Velocity 127 is full level, 64 is about 10 dB less. */
export const velocityGain = (v: number) => (v / 127) ** 1.7;
