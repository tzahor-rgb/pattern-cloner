# Pattern file, version 1

A UTF-8 JSON file (`.json`). The web app writes it, `readPattern` in `engine/` reads and checks it, and the desktop version will open it.

```json
{
  "format": "pattern-cloner",
  "version": 1,
  "name": "Pattern",
  "bpm": 124,
  "timeSignature": [4, 4],
  "bars": 2,
  "ticksPerBeat": 960,
  "lanes": [
    { "name": "Kick", "drum": "kick", "note": 36,
      "notes": [{ "start": 0, "length": 120, "velocity": 120 }] }
  ]
}
```

| Field | Meaning |
|---|---|
| `format`, `version` | Always `"pattern-cloner"` and `1`. A reader must refuse versions it does not know. |
| `bpm` | 20 to 300, decimals allowed. |
| `timeSignature` | Always `[4, 4]` in version 1. |
| `bars` | Length of the pattern, 1 to 64. Silence at the end counts. Repeats chosen for an export are not stored. |
| `ticksPerBeat` | Always 960. A beat is a quarter note, a bar is 3840 ticks, a sixteenth is 240. |
| `lanes[].drum` | A key of `DRUMS` in `engine/src/drums.ts`, or `null` when the kind of drum is not known. |
| `lanes[].note` | MIDI note in a Drum Rack, 0 to 127. Kick is 36, which Live calls C1. |
| `lanes[].kit` | Optional: `"707"`, `"808"` or `"909"`, the drum machine this drum is meant to sound like. |
| `notes[].start` | Whole ticks from the start of the pattern. Not rounded to a grid: swing and small shifts are in here. |
| `notes[].length` | Whole ticks, at least 1. May reach past the end; exports cut it there. |
| `notes[].velocity` | 1 to 127. |
| `notes[].velocityEstimated` | Optional, `true` when the velocity was estimated and not seen. |
| `notes[].uncertain` | Optional text: why the note may be wrong. Absent when the note is certain or confirmed. |

Readers should ignore fields they do not know.
