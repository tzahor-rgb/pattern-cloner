# Desktop version (not built yet)

This will be a Max for Live device that uses the same engine through Node for Max.

- **Engine:** run `npm ci && npm run build:engine` in the root. That makes one file without dependencies, `engine/dist/pattern-cloner-engine.cjs`. In a `node.script` file: `const engine = require('./pattern-cloner-engine.cjs')`.
- **Open a pattern from the phone:** `engine.readPattern(text)` checks the file and returns a pattern, or throws an error that says what is wrong. The format is in [`docs/pattern-file.md`](../docs/pattern-file.md).
- **Notes for a clip:** `engine.arrange(pattern, { split, separateNote, fill })` returns the parts. Times are in ticks; divide by `engine.PPQ` for the beats that Live's API expects.
- The engine does not touch the browser or the disk. Pictures and sound go in as plain arrays.
