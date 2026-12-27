# Patterner 27 (Pattern Cloner until 1.0.0)

**The owner renamed both apps at 1.0.0: this one is Patterner 27, LoopSketch is Sketcher 27.** Only what the user sees has the new names. Repositories, addresses, storage keys, package names and file formats keep the old ones, or the work on the phone would be lost. When something is broken, start with `TROUBLESHOOTING.md`.

Makes drum patterns by genre and style and exports them as MIDI for Ableton Live 12.4. **How it sounds to the owner decides.**
Until 0.3.1 this was a tool that reads patterns from screenshots. The owner changed direction; recognition is paused and hidden (`engine/src/vision`, `web/src/ui/{importsheet,viewer,recordingcheck}.ts` are not in the app), but its code and tests stay.
The owner works from an iPhone: reply in Hebrew, code and UI text in English, never ask for a Mac or a terminal except to test files in Live, and give exact taps for GitHub.

## Structure
- `engine/`: pattern model, drums, `arrange` (repeat, split, note mapping), MIDI writer, pattern file, `vision/` (recognition from pictures), `compare`. No DOM, no Node APIs, no dependencies. `tsconfig.json` leaves the DOM types out to enforce this. Imports end in `.ts`, so Node runs the source directly.
- `packages/live-set/`: XML of a Live Set (audio tracks, MIDI tracks, locators). **LoopSketch uses it too**: it keeps a copy in `vendor/live-set/`, made by `scripts/vendor-live-set.mjs` there from a pinned commit of this repository. Change it here only, then update the pin there and run its tests.
- `packages/mp3/`: MP3 encoder. No DOM, no dependencies.
- `web/`: the PWA. Plain TypeScript, no framework. `desktop/`: README only, for a later Max for Live device.

## Generator (`engine/src/generate/`)
- `styles.ts`: one function per style that says where hits go, plus tempo, swing, lean and kit. Rules are written from general genre knowledge and public tutorials (Attack, MusicRadar, Native Instruments). No loops are copied. No AI service, no network.
- `canvas.ts`: every decision takes `chance(seed, key)`, so a slider changes only what it is about. Never use a running random stream here.
- Bars repeat in pairs, and the last of every four may turn around. Steps are in sixteenths before swing; swing, human timing and velocity come after in `generate.ts`.
- `variation` takes about a quarter of the half bars from another pattern of the same style, from the notes as they are now. Locked drums (`locked` in `Work`) are never touched.
- `made` (the recipe) and `locked` stay in localStorage and are not in the pattern file.
- To add a style: function in `styles.ts`, entry in `STYLES` and `GENRES`, a test of what must always be true for it.
- Done: Trap, Boom Bap, Drill, Lo-fi; Deep House, Tech House, Chicago, Afro House, UK Garage; Peak Time, Minimal, Dub Techno, Acid, Industrial; Deep 140, Brostep, Riddim; Jungle, Liquid, Neurofunk; Glitch, Drill'n'Bass, Ambient, Electro. The planned list is complete.
- From tutorials: boom bap about 93 BPM with kicks on eighths 1, 4, 6, snare on 2 and 4, swing 54-58 %; drill hats on sixteenths 1, 4, 7, 9, 12, 15 and snare on beat 3, then beat 4; lo-fi 70-90 BPM, simple and swung. Electro: 808, snare on 2 and 4, kick woven around it; its tempo, the cowbell and all of Ambient and Drill'n'Bass are general knowledge. Drum and bass: kick on eighths 1 and 6, snare on 2 and 4, ghosts around the snare, 170-175 BPM; an Amen-like break has a second bar with displaced kick and snare. Jungle at 165 BPM, hats, ride and all of neurofunk but its tempo are general knowledge. House: tech house open hat offbeat, clap on 2 and 4, about 120-130 BPM, swung; Chicago 115-130 BPM, 707 rim between kick and open hat, open hat not always on the offbeat; afro house 118-122 BPM, shaker in the offbeat role; UK garage 130-136 BPM, kick on sixteenths 1 and 11, snare on 2 and 4, triplet rim fills. Amounts of swing, toms, congas, claves and ghosts are general knowledge. Techno: peak time 126-132 BPM, hat on every offbeat, sixteenth hats, 909 ride, claps optional; dub techno moves by delay and not by swing; Jeff Mills style 909 at 137 BPM. Tempo of the other techno styles, the odd counts, toms and fills are general knowledge. Drill kicks, ghosts, fills and the late lo-fi snare come from general knowledge.
- Dubstep: 140, kick on 1, backbeat on 3 and the triplet kick between them are in several tutorials. Hats, percussion, fills and what sets the three apart come from general knowledge.

## Mash (`engine/src/mash.ts`, `web/src/ui/home.ts`; the owner's idea, meant to set the app apart)
Two patterns side by side like DJ decks, a crossfader between them. Far left is exactly the first, far right exactly the second, the middle is an even split. It is a live preview; the Mash button puts the mix in the grid as a normal pattern.
- What the owner asked for: small overviews and not full grids, also in portrait; parts leave one by one; tempo moves with the fader; every part keeps its own drum machine; taking only the short sounds or only the toms from one pattern (that is what tapping a part is for).
- The decks are the first screen (the owner asked for it in 0.7.0): it says which deck is empty, what to make next, and what the mix is. There are three fixed slots, `a`, `b` and `mix`; the grid always shows one of them and names it. Every slot has its own undo. Everything is one `Desk` in localStorage (`store.ts`); what 0.6 and older stored is taken over once.
- Mash writes the slot `mix` and leaves both decks alone.
- `handover` gives each part its place on the fader. In the middle both patterns have the same number of parts that sound. With an odd number one part is shared, and they take turns bar by bar. Small sounds go first, kick and snare near the middle; snare is shared only when nothing else can be. Shuffle is another `seed`.
- Swing is measured from the notes (`swingOf`, only in the second half of each beat, where triplets cannot look like swing), not taken from the recipe, because notes can be edited. At the ends nothing is recalculated.
- Hits that collide across patterns give way (`YIELD`); the number is shown on the screen.
- A mix can have two lanes of one drum with different machines. Code that finds a lane by its drum must expect that.
- Every new mix of a pair is numbered 01, 02, ... (`mixNumber`, the last number is kept in `Desk.mixes`). The number stays visible when a name is cut (`nameHtml`), and is dropped from the name when the mix itself is mixed.
- After a mash, Generate, Variation, the sliders and New go on with both sides (the owner's rule): `Work.blend` (`engine/src/blend.ts`) keeps both recipes, the fader and who plays what. A side without a recipe keeps its notes. Choosing a style replaces the mix. At an end of the fader the mix is just that side.

## Saved patterns (`web/src/lib/saved.ts`, `web/src/ui/savedsheet.ts`, 0.8.0)
- The heart in the grid and on the decks saves a copy, in localStorage. It is lit when these very notes, tempo and machines are saved already (`printOf`, the name does not count), and then a tap removes. A changed pattern is a new one; what was saved never changes from the grid.
- The list plays a pattern, renames it, and puts it on deck A or B. Removing can be undone while the list is open.
- Only on this device: deleting the app from the home screen deletes them. So `web/src/lib/backup.ts` writes the whole list to one JSON file and reads it back (0.14.0), with recipes and mixes. Restoring only ever adds: the same notes are not added twice, equal names get a number, and Undo takes it back. A single pattern file can be restored too. What is in no backup yet is counted. The decks are not in the backup.

## MP3 (`packages/mp3`, `web/src/audio/render.ts`, `web/src/ui/songsheet.ts`, 0.15.0)
- The owner wants one long MP3 (2-3 minutes) of all drums with the sounds of the app, parts A, B, C, D in one file, as a rough reference to load into LoopSketch. The real work in Live is done with the MIDI. No WAV.
- A song is a list of decks and saved patterns, each with its bars, at one tempo. It is only for the MP3. At most 128 bars and 5 minutes, the same limits as LoopSketch (`MAX_SECONDS`, `MAX_LOOP_BARS` there, raised in its 0.7.3 for this).
- Every ready encoder is LAME or Shine (LGPL), so this one is our own. Do not add mpg123-decoder or the like to the tests either: it holds LGPL code. The tests use `ffmpeg` when the machine has it.
- The first frame carries delay and padding behind the tag name `LAME`, because decoders look only for that. ffmpeg, mpg123 and Chromium then give back exactly the input, to the sample. What Safari does with it is unknown; LoopSketch cuts the silence itself when the browser did not.
- Everything is mono because all kits are. The render has the player's levels and chokes, but its own limiter: the compressor of Web Audio would add delay and gain.
- The file name has "Drums" and the BPM, which LoopSketch reads.

## Keeping it alive (1.0.0, the owner's wish)
- `TROUBLESHOOTING.md` for developers, `web/public/help.html` for the owner in Hebrew. Keep both true when something changes. Sketcher 27 has the same files.
- `web/src/rescue.html` saves the work, repairs and reports without any code of the app. It reads the storage itself, so it must follow every change of a storage format.
- `main.ts` sets `data-started` in its last line; without it the splash says that the app did not start.
- `deploy.yml` puts every new version number into a GitHub release with `scripts/archive.sh`.
- `checks/` are the screen checks. Run them all before a release.
- The owner also uses both apps on an iPad and a Mac, each device with its own work. Without a touch screen files are saved to the downloads (`web/src/lib/hand.ts`).

## Decisions
- Both apps open with a short splash (logo, name, version; inline in `index.html`), so that the owner can tell a new start from a window that was still open. It must never show when the app only comes back to the front. While it is up, `html.starting` hides dialogs, because they lie above everything.
- A pattern that gets longer is never left with a hole (the owner's rule): `setBars` goes on with its round, also from the style screen. Only Generate, style and sliders make new notes.
- Time is whole ticks, 960 per beat, never rounded to the grid. Quantize is only ever an explicit action.
- Always 4/4. One MIDI file = format 0, one track, end-of-track at the full length. All parts of an export have equal length.
- C1 = 36, C3 = 60 (Live's names). Whole-pattern exports use Drum Rack notes; separate drums default to C3.
- Never hide a guess: `uncertain` and `velocityEstimated` on notes, and `remarks` from `arrange` for everything an export changes.
- The `.als` format is undocumented. Templates come from real sets saved by Live 10.1.15 (als-parser test files, ISC). Do not invent elements; take them from a real set.
- iOS opens the share menu only right after a tap, so files are made before it.
- Test kits: 808 from `tidalcycles/sounds-tr808-fischer` (CC0, checked), 707 from `fluid-music/open-drums` (its README.txt says public domain, checked). The 909 set there may not be changed or sold, so the 909 is synthesized.
- Every lane has its own `kit` (707, 808, 909). The buttons at the bottom change all drums that are not locked; the drum's own screen changes one. A new style brings its machine for the drums it makes, and locked drums keep theirs. Exports add the machine to the name (`exportName`), except when the machine lacks the drum. It is no sound information, only the owner's reminder.
- Starting sound on iOS (0.7.1, after the owner's Play got stuck): a new `AudioContext` must be made inside the tap, before any `await`. After the app was in the background, or when the state is not `running`, the old one is thrown away, not resumed: iOS can say `running` with a clock that stands still. `pump` watches the clock, tries once with a new output, then says so. Sounds are decoded with an `OfflineAudioContext`, so they outlive the output, and everything loaded has a time limit; the 909 stands in, because it needs no files. On the decks the pattern always repeats.
- Player: `Sequencer` decides what sounds when and reads the pattern anew every 25 ms, so edits, kit and tempo change without a restart. It has no Web Audio in it and is tested in Node.
- Grid: touch scrolls; only the selected note can be dragged, so nothing moves by accident. Moves are whole steps and keep the note's own shift.
- Several projects come in stage 6.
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
