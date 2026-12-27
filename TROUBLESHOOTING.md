# Patterner 27: troubleshooting for developers and AI assistants

Read this first when the app stopped working. It was written with version 1.0.0 (December 2026), when everything worked. The owner's own guide, in Hebrew, is `web/public/help.html`.

## The owner, and what must not break
- Works only from an iPhone, without a Mac or a terminal, and does not write code. **Reply in Hebrew.** You run every command; give exact taps for anything on GitHub or the phone.
- **The owner's work exists only in the browser storage of the installed app.** Storage belongs to the address (origin) and, for an app on the home screen, to that icon. So:
  - Never tell the owner to delete the icon, to clear Safari's data, or to "reinstall", before a rescue file is safely in the Files app.
  - Never change `pattern-cloner:*` in localStorage or the IndexedDB `pattern-cloner`, or the backup formats, without code that reads the old ones.
  - Keep the address `https://tzahor-rgb.github.io/pattern-cloner/`. Renaming the repository changes it. A new address starts empty and needs a rescue file from the old one.
- The names are historical: Patterner 27 was called Pattern Cloner until 1.0.0. The repository, the storage keys, the package names and the `format` or `app` field in files keep the old name **on purpose**.
- The repository is public. Never commit the owner's files, screenshots or recordings.
- Chromium is not Safari. Never say that something works on the iPhone before the owner confirms it.

## First ten minutes
1. Ask for the report: in the app, the name of the pattern at the top of the grid > **Rescue** > **Copy the report**. When the app does not start, its splash offers the same page after at most 10 seconds. Or open `…/pattern-cloner/rescue.html` inside the installed app. In Safari the page works too, but Safari has a storage of its own and will not see the work.
2. Ask the owner to save the work there (step 1 on that page) **before** any repair.
3. Read the report with the table below. Ask what changed: an iOS update, a new version of the app, a full phone?
4. Look at the last runs under *Actions* and at the last commits. If a new version broke it, revert that commit and push: the old version is live again in about two minutes.
5. `npm ci && npm test && npm run build && node checks/run.mjs`. If all of it passes, the fault is most likely in Safari, on the server or in the owner's data, not in the logic.

| The report says | It means | Do |
|---|---|---|
| Version on the server is newer than the copy on the phone | The update did not arrive | Close the app fully and open it twice. Then **Load a new copy** |
| Version on the server: answered 404 | GitHub Pages is off, or the repository was renamed, made private or deleted | "The site is gone" below |
| Files on the server: some are not there | A half-finished or damaged deploy | *Actions* > last run > Re-run all jobs, or push an empty commit |
| Copies kept for offline: none | iOS removed them, or the service worker could not be installed | **Load a new copy**. If one file of `FILES` is missing on the server, the whole installation fails |
| Last errors: `not loaded: …/assets/…js` | An old page asks for files that a deploy replaced | **Load a new copy** |
| Last errors: `… is not a function`, `undefined …` | Code or a browser feature. File, line and column are of the built file | Build the same commit with `build.sourcemap: true`, or search the text in `src` |
| A feature is MISSING | iOS removed or renamed it, Lockdown Mode is on, or the page is not on HTTPS | Look at who uses it below |
| Making sound without a speaker: SILENT or FAILED | Web Audio itself changed | See the sound section |
| localStorage FAILED, Storage used near its limit | The phone is full, or a private window | Free space. Rescue first |
| Work found: none, but there was some | Other icon, Safari instead of the app, or iOS removed the data | Try every icon and Safari. After that only backups help |

## How it is built
- `CLAUDE.md` has the structure, every decision and the reasons. Read it before changing anything.
- An npm workspace: `engine/` (patterns, generator, MIDI; no browser code), `packages/live-set/` (.als), `packages/mp3/` (own MP3 encoder), `web/` (the app; paths below are in there). Plain TypeScript, no framework, no server.
- `index.html` holds the splash, a note of the last ten errors (`pattern-cloner:errors` in localStorage) and a guard: `main.ts` sets `data-started` on `<html>` **in its last line**. Without it the splash turns into "The app did not start".
- `src/rescue.html` is a template that `vite.config.ts` fills in. It must not use any code of the app. When a storage format changes, change this page too.
- `src/sw.js` is the service worker, also a template. It keeps every file of one version in one cache (`pattern-cloner-<version>-<commit>`). Pages come from the network first (3 seconds, then the cache), everything else from the cache first. A new version takes over at the next start.
- Building needs Node 22 or newer. Nothing is loaded from other sites at run time.

## What the app needs from Safari
Checked on the owner's iPhone with iOS Safari 27.2. The build target is Safari 16 (`vite.config.ts`).

| Feature | Used in | If it breaks |
|---|---|---|
| `AudioContext`, `DynamicsCompressorNode` | `src/audio/player.ts` | No sound. `Player.ready` and `rescue` hold all that is known about iOS |
| `OfflineAudioContext.decodeAudioData` | `player.ts`, sounds of 707 and 808 | The 909 plays instead, because it is computed |
| Module worker | `src/audio/mp3.worker.ts` | Only the MP3 fails. `renderSong` and `encodeMp3` also run on the page itself |
| `CompressionStream('gzip')` | `src/lib/exports.ts`, .als | Only the Live Set fails. Write gzip with stored blocks instead |
| localStorage, about 5 MB | `src/lib/store.ts`, `saved.ts`, `song.ts` | Nothing is kept. The app says so |
| IndexedDB | `src/lib/pictures.ts` | Only pictures of the paused recognition |
| Service worker, Cache Storage | `src/sw.js` | The app still works online |
| `navigator.share` with files, only right after a tap | exports, backups | The code must have the file ready **before** the tap. Fall back to a download link |
| `<dialog>` and `showModal` | all sheets | Dialogs lie above everything, the splash included |
| `navigator.storage.persist` | start | iOS may remove the data sooner |
| `100dvh`, `env(safe-area-inset-*)` | `style.css` | Buttons under the home bar or the notch. A fault of layout only |

### Sound on iOS, the part that breaks most
- An `AudioContext` may start only inside a tap, before any `await`.
- After the background, a call or another app, iOS can report `running` with a clock that stands still. `Player` throws the old one away, watches the clock and tries once with a new one (`player.ts`).
- The silent switch mutes Web Audio unless `navigator.audioSession.type = 'playback'` works.
- `decodeAudioData` needs its own copy of the bytes. MP3 files have silence at the start that some decoders keep.
- To find the fault without a Mac, add lines to the report on the rescue page (state of the context, `currentTime` twice, sample rate), publish, and ask for the report again. That is the only console there is.

## What the app needs from others
| What | Where it is written | When it is gone |
|---|---|---|
| GitHub Pages, from the branch `gh-pages` | *Settings > Pages* | "The site is gone" |
| GitHub Actions `checkout`, `setup-node`, runner `ubuntu-latest`, Node 22 | `.github/workflows/deploy.yml` | Raise the version numbers. The phone is not affected, only new versions are |
| npm packages, exact versions in `package-lock.json` | `package.json` | Unzip `…-build-tools-linux-x64.zip` from the release. All of them are for building and tests only |
| Sounds of the 707 and 808 | `web/public/kits/`, in the repository | Nothing is loaded from the original projects |
| Ableton Live reads .als | `packages/live-set/`, templates of Live 10, checked by the owner in Live 12.4 | Take a new template from a set saved by the new Live. MIDI files are the way out until then |
| Sketcher 27 (`loopsketch`) copies `packages/live-set` from a fixed commit | `scripts/vendor-live-set.mjs` there | It has its own copy in `vendor/` and does not need this repository to build |

## The site is gone
Installed apps should go on from their cache. Get the rescue file first.
1. Take `Patterner-27-v….zip` from the release page or from the owner. `site/` is the finished app: a static folder that runs on any HTTPS server, in any subfolder, without a build.
2. On GitHub again: make a public repository with the same owner and the **same name** `pattern-cloner`, push `history.bundle` or `source/` to `main`, let the action run once, then choose *Settings > Pages > Deploy from a branch > gh-pages, / (root)*. The address is the same as before, and the work on the phone is there again.
3. Elsewhere: the address is new and so the storage is empty. The owner restores the rescue file in the new app.

A release is made by the last step of `deploy.yml` for every new version number, by `scripts/archive.sh`. If the step fails, the app is live all the same.

## Publishing a repair
1. Change the code, add a test, and raise `version` in `web/package.json` (then `npm install --package-lock-only`). The number is on the splash, so the owner can see that the new version arrived.
2. `npm test && npm run build && node checks/run.mjs`, commit, push to `main`.
3. Wait about two minutes and check that `https://tzahor-rgb.github.io/pattern-cloner/sw.js` names the new version.
4. Ask the owner to close the app fully, open it, and look at the number on the splash. The first start may still show the old one.

## Data formats
- One pattern: `docs/pattern-file.md`.
- Backup and rescue file: `{ "format": "pattern-cloner-backup", "version": 1, "saved": [{ "id", "at", "work" }] }`, read by `web/src/lib/backup.ts`. The rescue file also has `raw`: every `pattern-cloner:*` key of localStorage as it was. The app ignores it; use it to repair by hand.
- localStorage: `desk` (both decks and the mix), `saved` (the list), `backed-up` (ids), `settings`, `song` (parts of the MP3), `errors`. `saved:damaged` is a copy of a list that could not be read completely. `pattern`, `source`, `made` and `mash` are from before 0.7 and only read.

## Known limits, not faults
- iPad and Mac work with the same address. Every device has its own storage. Without a touch screen (`onDesk` in `web/src/lib/hand.ts`) files are saved to the downloads, because the share menu of macOS cannot save into a folder. iPads say that they are a Mac, but have touch points.
- At most 64 bars in a pattern, 128 bars and 5 minutes in an MP3. The MP3 is mono and a rough reference.
- Undo is lost when the app closes.
- The label under the icon stays what it was when the icon was added.
- iOS closes apps in the background when it needs memory. Then the splash appears although the owner did not close the app.
- Reading patterns from screenshots is paused and hidden (`engine/src/vision`).
