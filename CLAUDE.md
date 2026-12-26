# Pattern Cloner

Turns a screenshot or screen recording of a drum pattern into MIDI for Ableton Live 12.4. **Accurate notes are the priority.**
The owner works from an iPhone: reply in Hebrew, code and UI text in English, never ask for a Mac or a terminal except to test files in Live, and give exact taps for GitHub.

## Structure
- `engine/`: pattern model, drums, `arrange` (repeat, split, note mapping), MIDI writer, pattern file, later recognition. No DOM, no Node APIs, no dependencies. `tsconfig.json` leaves the DOM types out to enforce this. Imports end in `.ts`, so Node runs the source directly.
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
- Pages deploys from the `gh-pages` branch.
- The repository is public: never commit the owner's screenshots, recordings or sets. Test images are generated.

## Stages (stop after each for the owner's test)
1. Export (done, owner confirmed all three kinds in Live) 2. Editable grid and test kits (built, waiting for the test on iPhone; also the owner's results of the recording check) 3. Ableton piano roll 4. Screen recordings 5. Step sequencers, FL Studio, Logic 6. Projects, backup, polish.
Never say that something works on iPhone or in Live before the owner confirms it.
