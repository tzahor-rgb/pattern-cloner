# Pattern Cloner

Turns a screenshot or screen recording of a drum pattern into MIDI for Ableton Live 12.4. **Accurate notes are the priority.**
The owner works from an iPhone: reply in Hebrew, code and UI text in English, never ask for a Mac or a terminal except to test files in Live, and give exact taps for GitHub.

## Structure
- `engine/`: pattern model, drums, `arrange` (repeat, split, note mapping), MIDI writer, pattern file, `vision/` (recognition from pictures), `compare`. No DOM, no Node APIs, no dependencies. `tsconfig.json` leaves the DOM types out to enforce this. Imports end in `.ts`, so Node runs the source directly.
- `packages/live-set/`: XML of a Live Set (audio tracks, MIDI tracks, locators). **LoopSketch uses it too**: it keeps a copy in `vendor/live-set/`, made by `scripts/vendor-live-set.mjs` there from a pinned commit of this repository. Change it here only, then update the pin there and run its tests.
- `web/`: the PWA. Plain TypeScript, no framework. `desktop/`: README only, for a later Max for Live device.

## Decisions
- Time is whole ticks, 960 per beat, never rounded to the grid. Quantize is only ever an explicit action.
- Always 4/4. One MIDI file = format 0, one track, end-of-track at the full length. All parts of an export have equal length.
- C1 = 36, C3 = 60 (Live's names). Whole-pattern exports use Drum Rack notes; separate drums default to C3.
- Never hide a guess: `uncertain` and `velocityEstimated` on notes, and `remarks` from `arrange` for everything an export changes.
- The `.als` format is undocumented. Templates come from real sets saved by Live 10.1.15 (als-parser test files, ISC). Do not invent elements; take them from a real set.
- iOS opens the share menu only right after a tap, so files are made before it.
- Test kits: 808 from `tidalcycles/sounds-tr808-fischer` (CC0, checked), 707 from `fluid-music/open-drums` (its README.txt says public domain, checked). The 909 set there may not be changed or sold, so the 909 is synthesized.
- Player: `Sequencer` decides what sounds when and reads the pattern anew every 25 ms, so edits, kit and tempo change without a restart. It has no Web Audio in it and is tested in Node.
- Grid: touch scrolls; only the selected note can be dragged, so nothing moves by accident. Moves are whole steps and keep the note's own shift.
- The current pattern is in localStorage as a pattern file. Several projects come in stage 6.
- Recognition is classical image processing on plain RGBA arrays, no model: evenly spaced lines give the grid (`findGrid`), what differs from its row's background is a note (`readNotes`). A start is put on a grid line only within the precision of the picture (about 1.5 pixels); everything else keeps its measured place.
- `engine/test/draw.ts` draws piano rolls with known notes. Tuned on seeds 0-119, checked on unseen seeds 1000-1059 and 2000-2059: at most 0.3 % of notes missed or extra in sharp pictures, about 1 % in scaled, blurred, noisy ones. **These are drawings, not Live.** Real screenshots from the owner have the last word; how Live shades velocity is assumed, so it stays marked as an estimate.
- Rows show how far drums are apart, not which drums they are. The first guess assumes a Drum Rack; the import screen asks to check it. BPM is always asked, never read.
- `source` on the pattern (pictures and the raw reading) stays in the browser: pictures in IndexedDB, the rest in localStorage. It is never exported. The reading report compares the raw reading with the corrected pattern.
- Imported lanes keep the order of the picture, highest first.
- Pages deploys from the `gh-pages` branch.
- The repository is public: never commit the owner's screenshots, recordings or sets. Test images are generated.

## Stages (stop after each for the owner's test)
1. Export (done, owner confirmed all three kinds in Live) 2. Editable grid and test kits (done, owner confirmed on iPhone) 3. Ableton piano roll from screenshots (built; waiting for the owner's test and two or three real screenshots with known notes) 4. Screen recordings 5. Step sequencers, FL Studio, Logic 6. Projects, backup, polish.

**Paused by the owner during stage 3 (0.3.1).** Reading no longer hangs, but accuracy on real pictures is unproven: the owner found the first real result far off. That picture showed the Arrangement with the drum track folded, about 3 pixels per 1/16, so it held no readable drum notes. Next:
- Get one or two real screenshots of an open drum clip (piano roll of a Drum Rack track) with known notes, and fix what they show.
- Warn when the picture is too small for 1/16 (`precision` above half a step).
- `findGrid` suggests a wrong area on a full Live window with browser and Arrangement. Say clearly that it is not a piano roll, or suggest nothing.

For stage 4, measured on the owner's iPhone (iOS Safari 27.2) with a 40 s recording, 67 MB, 1180x2556: opens in 0.2 s, about 120 ms per frame when seeking and 30 ms in a row, sound decodes in 0.1 s, WebCodecs for video and audio available. A recording of 3 to 5 minutes has not been measured yet.

Never say that something works on iPhone or in Live before the owner confirms it.
