# Pattern Cloner

Makes drum patterns by genre and style and exports them as MIDI for Ableton Live 12.4. **How it sounds to the owner decides.**
Until 0.3.1 this was a tool that reads patterns from screenshots. The owner changed direction; recognition is paused and hidden (`engine/src/vision`, `web/src/ui/{importsheet,viewer,recordingcheck}.ts` are not in the app), but its code and tests stay.
The owner works from an iPhone: reply in Hebrew, code and UI text in English, never ask for a Mac or a terminal except to test files in Live, and give exact taps for GitHub.

## Structure
- `engine/`: pattern model, drums, `arrange` (repeat, split, note mapping), MIDI writer, pattern file, `vision/` (recognition from pictures), `compare`. No DOM, no Node APIs, no dependencies. `tsconfig.json` leaves the DOM types out to enforce this. Imports end in `.ts`, so Node runs the source directly.
- `packages/live-set/`: XML of a Live Set (audio tracks, MIDI tracks, locators). **LoopSketch uses it too**: it keeps a copy in `vendor/live-set/`, made by `scripts/vendor-live-set.mjs` there from a pinned commit of this repository. Change it here only, then update the pin there and run its tests.
- `web/`: the PWA. Plain TypeScript, no framework. `desktop/`: README only, for a later Max for Live device.

## Generator (`engine/src/generate/`)
- `styles.ts`: one function per style that says where hits go, plus tempo, swing, lean and kit. Rules are written from general genre knowledge and public tutorials (Attack, MusicRadar, Native Instruments). No loops are copied. No AI service, no network.
- `canvas.ts`: every decision takes `chance(seed, key)`, so a slider changes only what it is about. Never use a running random stream here.
- Bars repeat in pairs, and the last of every four may turn around. Steps are in sixteenths before swing; swing, human timing and velocity come after in `generate.ts`.
- `variation` takes about a quarter of the half bars from another pattern of the same style, from the notes as they are now. Locked drums (`locked` in `Work`) are never touched.
- `made` (the recipe) and `locked` stay in localStorage and are not in the pattern file.
- To add a style: function in `styles.ts`, entry in `STYLES` and `GENRES`, a test of what must always be true for it.
- Plan: the owner judges Trap, Deep House and Glitch by ear first. Then Boom Bap, Drill, Lo-fi; Tech, Chicago, Afro, UK Garage; Peak Time, Minimal, Dub, Acid, Industrial techno; Deep, Brostep, Riddim dubstep; Drill'n'Bass, Ambient, Electro IDM; Jungle, Liquid, Neurofunk.

## Planned: Mash (the owner's idea, meant to set the app apart; next to build. The owner has tried the three styles and gave no corrections)
The owner picks two patterns they like, and Mash combines them in a smart way. Their examples: only the short sounds (cowbell, rimshot) of one mixed into the other; all toms of one replaced by the toms of the other; half Trap, half Dubstep.
**The screen, as the owner described it:** like two DJ decks. Pick pattern one, go and find pattern two. Then both stand side by side, also in portrait, as small overviews and not as full grids, with a crossfader between them. Far left plays 100 % of the first, far right 100 % of the second. Moving away from an end, parts of that pattern disappear one after another and are taken over by parts of the other. In the exact middle it is an even 50/50. It is a live preview. The Mash button then fixes the result and returns to the grid with the mix.

Confirmed by the owner:
- The tempo moves with the fader (140 and 122 give 131 in the middle).
- Each pattern keeps its own drum machine, so a mix can have a 707 kick and a 909 hat, in the preview and after Mash. The machine is part of the name of the exported MIDI, as a reminder of which sound to look for in Live.

Built in 0.5.0 for normal patterns: see Decisions. Mash only has to keep `kit` when it takes a lane.

Proposals, not yet confirmed by the owner:
- Parts are families: kick, snare and clap, hats, toms, short percussion, cymbals. The fader hands them over one by one, small ones first, kick and backbeat near the middle. The same position always gives the same mix.
- A tap on a part pins it to one side, whatever the fader does. A shuffle button changes the order of the handover.
- Swing glides with the fader too. The shorter pattern repeats. Hits that collide are thinned out, and there is one clear backbeat at every position.
- The second pattern can be the current one, a new one from Generate, or a saved favorite, so favorites help but are not required.
- The result is a normal pattern: edit, lock, undo, export.

## Decisions
- Time is whole ticks, 960 per beat, never rounded to the grid. Quantize is only ever an explicit action.
- Always 4/4. One MIDI file = format 0, one track, end-of-track at the full length. All parts of an export have equal length.
- C1 = 36, C3 = 60 (Live's names). Whole-pattern exports use Drum Rack notes; separate drums default to C3.
- Never hide a guess: `uncertain` and `velocityEstimated` on notes, and `remarks` from `arrange` for everything an export changes.
- The `.als` format is undocumented. Templates come from real sets saved by Live 10.1.15 (als-parser test files, ISC). Do not invent elements; take them from a real set.
- iOS opens the share menu only right after a tap, so files are made before it.
- Test kits: 808 from `tidalcycles/sounds-tr808-fischer` (CC0, checked), 707 from `fluid-music/open-drums` (its README.txt says public domain, checked). The 909 set there may not be changed or sold, so the 909 is synthesized.
- Every lane has its own `kit` (707, 808, 909). The buttons at the bottom change all drums that are not locked; the drum's own screen changes one. A new style brings its machine for the drums it makes, and locked drums keep theirs. Exports add the machine to the name (`exportName`), except when the machine lacks the drum. It is no sound information, only the owner's reminder.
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

## Stages of the paused recognition project (stop after each for the owner's test)
1. Export (done, owner confirmed all three kinds in Live) 2. Editable grid and test kits (done, owner confirmed on iPhone) 3. Ableton piano roll from screenshots (built; waiting for the owner's test and two or three real screenshots with known notes) 4. Screen recordings 5. Step sequencers, FL Studio, Logic 6. Projects, backup, polish.

**Paused by the owner during stage 3 (0.3.1).** Reading no longer hangs, but accuracy on real pictures is unproven: the owner found the first real result far off. That picture showed the Arrangement with the drum track folded, about 3 pixels per 1/16, so it held no readable drum notes. Next:
- Get one or two real screenshots of an open drum clip (piano roll of a Drum Rack track) with known notes, and fix what they show.
- Warn when the picture is too small for 1/16 (`precision` above half a step).
- `findGrid` suggests a wrong area on a full Live window with browser and Arrangement. Say clearly that it is not a piano roll, or suggest nothing.

For stage 4, measured on the owner's iPhone (iOS Safari 27.2) with a 40 s recording, 67 MB, 1180x2556: opens in 0.2 s, about 120 ms per frame when seeking and 30 ms in a row, sound decodes in 0.1 s, WebCodecs for video and audio available. A recording of 3 to 5 minutes has not been measured yet.

Never say that something works on iPhone or in Live before the owner confirms it.
