# Patterner 27

Called Pattern Cloner until 1.0.0. The repository and its address keep that name, because the work of the user is stored under it.

Makes drum patterns by genre and style, and exports them as MIDI for Ableton Live. Installable web app for iPhone Safari. Everything stays on the device.

**App:** https://tzahor-rgb.github.io/pattern-cloner/

Styles so far: Trap, Boom Bap, Drill, Lo-fi, Deep House, Tech House, Chicago, Afro House, UK Garage, Jungle, Liquid, Neurofunk, Drill'n'Bass, Ambient, Electro, Peak Time, Minimal, Dub Techno, Acid, Industrial, Glitch (IDM), and Deep 140, Brostep and Riddim (Dubstep). Generate, vary, lock drums, mix two patterns with a crossfader (Mash), edit in the grid, hear with a 707, 808 or 909 kit, save the good ones, back them up to one file, export. An MP3 of several patterns in a row, with the sounds of the app, lets you hear the drums next to other samples. Works offline, without any AI service.

The app began as a tool that reads patterns from screenshots. That part (`engine/src/vision`, `web/src/ui/importsheet.ts`) is paused and not shown.

| Folder | What |
|---|---|
| `engine/` | Pattern model, generator, MIDI and the paused recognition. Runs in browsers and in Node.js |
| `packages/live-set/` | Writes Ableton Live Sets. Shared with [Sketcher 27](https://github.com/tzahor-rgb/loopsketch) |
| `packages/mp3/` | A small MP3 encoder (mono, 48 kHz, 192 kbit/s), written for this app |
| `web/` | The iPhone app |
| `desktop/` | Placeholder for a Max for Live device |
| `checks/` | Clicks through the built app in Chromium: `node checks/run.mjs` |
| `docs/pattern-file.md` | The pattern file format |

`npm ci`, then `npm test`, `npm run dev` or `npm run build`. A push to `main` tests, builds and publishes.

## When something breaks
- [Help for the user, in Hebrew](https://tzahor-rgb.github.io/pattern-cloner/help.html), also inside the app.
- [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md) for developers and AI assistants.
- Every version is kept in [Releases](https://github.com/tzahor-rgb/pattern-cloner/releases): finished app, source, history and build tools.

## Third-party licenses

| Component | Use | License |
|---|---|---|
| als-parser 1.2.0 test sets, by Shresth Agrawal | Templates for the Live Set (shipped, personal data and instruments removed) | ISC |
| TR-808 samples by Michael Fischer, from [sounds-tr808-fischer](https://github.com/tidalcycles/sounds-tr808-fischer) | Test kit (shipped, heard in the MP3 only) | CC0 1.0 |
| TR-707 samples by Francois Dion, from [open-drums](https://github.com/fluid-music/open-drums) | Test kit (shipped, heard in the MP3 only) | Public domain, by their README.txt |
| 909 kit | Synthesized by this app | No third-party material |
| Huffman and window tables from [PDMP3](https://github.com/technosaurus/PDMP3) by Krister Lagerström and technosaurus | MP3 encoder (shipped, in another form) | Public domain |
| ableton-als, midi-file | Check exported files (tests only) | MIT |
| Vite, Vitest, @types/node | Build and tests only | MIT |
| TypeScript | Build only | Apache-2.0 |

Never commit screenshots, recordings or music. `.gitignore` blocks the common formats.
