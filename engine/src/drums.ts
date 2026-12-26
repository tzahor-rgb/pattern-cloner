/** Kinds of drums. They decide the note in a Drum Rack and the sound in the test kits. */
export const DRUMS = {
  kick: { name: 'Kick', note: 36 },
  rim: { name: 'Rim', note: 37 },
  snare: { name: 'Snare', note: 38 },
  clap: { name: 'Clap', note: 39 },
  lowTom: { name: 'Low Tom', note: 41 },
  closedHat: { name: 'Closed Hat', note: 42 },
  pedalHat: { name: 'Pedal Hat', note: 44 },
  openHat: { name: 'Open Hat', note: 46 },
  midTom: { name: 'Mid Tom', note: 47 },
  crash: { name: 'Crash', note: 49 },
  highTom: { name: 'High Tom', note: 50 },
  ride: { name: 'Ride', note: 51 },
  tambourine: { name: 'Tambourine', note: 54 },
  cowbell: { name: 'Cowbell', note: 56 },
  highConga: { name: 'High Conga', note: 63 },
  lowConga: { name: 'Low Conga', note: 64 },
  maracas: { name: 'Maracas', note: 70 },
  claves: { name: 'Claves', note: 75 },
} as const;

export type Drum = keyof typeof DRUMS;

/** Drum machines a lane can be meant for. Only a reminder of the sound: no MIDI depends on it. */
export const MACHINES = ['707', '808', '909'] as const;
export type Machine = typeof MACHINES[number];

/** Plays a sample at its original pitch in Simpler. */
export const C3 = 60;

/** Live's own names: C3 is note 60, so C1 is note 36. */
export const noteName = (note: number) => ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][note % 12] + (Math.floor(note / 12) - 2);
