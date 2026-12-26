# Pattern Cloner

Copies drum patterns from a screenshot or a screen recording to MIDI, for Ableton Live. Installable web app for iPhone Safari. Everything stays on the device.

**App:** https://tzahor-rgb.github.io/pattern-cloner/

Status: stage 1 of 6, export of a fixed test pattern.

| Folder | What |
|---|---|
| `engine/` | Pattern model, MIDI and, later, recognition. Runs in browsers and in Node.js |
| `packages/live-set/` | Writes Ableton Live Sets. Shared with [LoopSketch](https://github.com/tzahor-rgb/loopsketch) |
| `web/` | The iPhone app |
| `desktop/` | Placeholder for a Max for Live device |
| `docs/pattern-file.md` | The pattern file format |

`npm ci`, then `npm test`, `npm run dev` or `npm run build`. A push to `main` tests, builds and publishes.

## Third-party licenses

| Component | Use | License |
|---|---|---|
| als-parser 1.2.0 test sets, by Shresth Agrawal | Templates for the Live Set (shipped, personal data and instruments removed) | ISC |
| ableton-als, midi-file | Check exported files (tests only) | MIT |
| Vite, Vitest, @types/node | Build and tests only | MIT |
| TypeScript | Build only | Apache-2.0 |

Never commit screenshots, recordings or music. `.gitignore` blocks the common formats.
