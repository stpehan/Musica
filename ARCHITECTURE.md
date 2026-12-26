# Music Theory Trainer — Architecture & Implementation Blueprint (v2)

> **Revision Notes (v2):** Incorporates architectural refinements from blueprint review: separates immutable curriculum definitions from IndexedDB SRS state, upgrades scheduling to `ts-fsrs` with sibling burying and daily new-card caps, adds ear-training / grand staff / chord sequence / multi-beat rhythm support to the schema, fixes FL-Studio QWERTY mapping & laptop key rollover via chord latch mode, documents MIDI/VexFlow/Tone.js browser edge cases, and moves interactive rhythm tapping to Milestone 5.

---

## 1. Project Overview & Philosophy
* **Goal:** A personal, desktop-friendly, local-first music theory trainer built for rapid iteration, clean Git maintenance, and maximum retention.
* **Core Pedagogy (Flexible Learning Topics + FSRS):**
  * **Spaced Repetition (`ts-fsrs`):** Modern Anki-grade scheduling (`Again`, `Hard`, `Good`, `Easy`) with proper `New / Learning / Review / Relearning` states and intra-day learning steps—no XP gimmicks or streak anxiety.
  * **Multi-Modal Mastery with Sibling Burying:** One musical concept (`conceptId`, e.g., `triad-C-major`) is tested across **Piano/MIDI**, **Text Naming**, and **Audio Recognition (Ear Training)**. Sibling burying spaces modalities of the same concept apart so one card doesn't spoil another in the same session.
  * **Learning Topics with Guardrails:** Toggle any topics on or off in the **Dashboard**, balanced by a configurable **daily new-card limit** (`newCardsPerDay`) so enabling several topics at once stays sustainable.
  * **Built-In Theory Guide + Learn on Miss:** A dedicated **Theory Guide** reference page teaches staff reading, accidentals, rhythm symbols, and intervals with interactive audio demos, and every card carries an `explanation` revealed after answering.

---

## 2. Tech Stack

| Layer | Technology | Why This Choice? |
| :--- | :--- | :--- |
| **Runtime / UI** | **React 19 + TypeScript + Vite** | Fast HMR, strict typing across music & SRS models, clean component architecture. |
| **Desktop / Offline** | **PWA via `vite-plugin-pwa`** *(Optional later: Tauri)* | Reliable "Install as App" desktop window + offline caching for JS and audio assets. |
| **Styling** | **Tailwind CSS v4 + Lucide Icons** | Dark-mode-first, minimal boilerplate, clean responsive piano & card layouts. |
| **Sheet Music** | **VexFlow 4** | Crisp SVG notation (treble, bass, grand staff, chords, ties, dotted notes, rests, time signatures). |
| **Music Theory** | **`tonal` (Tonal.js)** | Battle-tested chord detection, intervals, scales, Roman numerals, and dynamic answer normalization. |
| **Audio Synthesis** | **Tone.js** | Low-latency Web Audio playback (warm musical polyphonic synth in MVP; optional sparse `Tone.Sampler` piano later). |
| **MIDI & QWERTY** | **Web MIDI API** + Physical `event.code` Mapper | Hot-plug USB MIDI + Sustain (CC64) + FL Studio QWERTY piano + Latch Mode for laptop key rollover. |
| **Local Storage** | **IndexedDB via `Dexie.js`** | Stores user progress (`CardProgress`), `ReviewLog`, and `UserSettings` separately from code-defined cards. |
| **SRS Algorithm** | **`ts-fsrs`** | Zero-dependency FSRS scheduler; avoids SM-2 ease hell and handles overdue reviews & learning steps natively. |

---

## 3. Core Gameplay & Input Modalities

Unified **Exercise Card** engine supporting 5 input/presentation workflows:

1. **Play It (`midi_or_qwerty`):**
   * *Prompt:* Sheet music or chord label asks for a note, interval, chord, or progression.
   * *Action:* Press matching keys on MIDI controller, QWERTY keyboard, or on-screen virtual piano.
   * *Grading Rules:*
     * `matchMode: 'exact_midi'` for sight-reading single staff notes (`C4` ≠ `C5`).
     * `matchMode: 'pitch_class_set'` or `'any_octave'` for chords/triads (supports compact 25-key MIDI controllers).
     * Brief settlement debounce (~120ms) so imperfect simultaneous chord presses don't falsely fail.
     * **QWERTY Latch Mode:** Toggleable mode allowing users on laptops with 2-key rollover/ghosting to build chords one key at a time and submit with `Enter` (or clear with `Escape`/`Backspace`).
2. **Name It (`text` / `multiple_choice`):**
   * *Prompt:* Sheet music shows a note, interval, chord, or rhythm symbol.
   * *Action:* Type answer or click quick-choice buttons. Normalized dynamically with `tonal` (e.g., `Cmaj`, `C`, `C major` match; configurable `strictEnharmonic` when spelling matters).
3. **Ear Training (`audio_only` presentation flag):**
   * *Prompt:* Plays an interval, chord quality, or progression automatically (`hideNotation: true` until answered).
   * *Action:* Answer via `multiple_choice`, `text`, or `midi_or_qwerty`.
4. **Read Rhythm (`multiple_choice` / `text` in MVP; `rhythm_tap` in Milestone 5):**
   * *Prompt:* Displays a measure or rhythm figure (Whole, Half, Quarter, Eighth, Sixteenth, Dotted, Ties, Rests) with time signature and optional metronome playback.
   * *Action (MVP):* Identify name or beat value.
   * *Action (Milestone 5):* Interactive `Spacebar` hold/tap graded against `Tone.now()` with a 4-beat count-in, `e.repeat` suppression, and forgiving human tolerance windows (±15% / ±100ms).
5. **Analyze Progression (`text` / `midi_or_qwerty` sequence):**
   * *Prompt:* Key signature + chord sequence (e.g., *Key of C Major*: `Dm → G → C`) with audio playback.
   * *Action:* Type Roman numerals (`ii - V - I`, normalized for dashes/spacing) or play the chord sequence step-by-step (`midiSequence: number[][]`).

### Hands-Free Rating Flow
To avoid breaking flow by grabbing the mouse after every MIDI chord:
* Auto-suggest a rating based on accuracy, `usedHint`, and `responseTimeMs` (e.g., clean fast first try → `Good`, slow/hinted → `Hard`, missed → `Again`).
* Keyboard shortcuts: `1`–`4` to rate, `Space` to replay audio / reveal answer.
* Optional setting: **Auto-advance as `Good` on clean first-try match**.

### FL Studio-Style QWERTY Mapping (Physical `event.code`)
Mapped via physical keycodes (`KeyZ`, `Digit2`, etc.) so non-US layouts behave identically to a piano, and automatically muted whenever a text input has focus.
* **Lower Octave (Default C3–B3):** `Z` (C3), `S` (C#3), `X` (D3), `D` (D#3), `C` (E3), `V` (F3), `G` (F#3), `B` (G3), `H` (G#3), `N` (A3), `J` (A#3), `M` (B3)
* **Upper Octave (Default C4–E5):** `Q` (C4), `2` (C#4), `W` (D4), `3` (D#4), `E` (E4), `R` (F4), `5` (F#4), `T` (G4), `6` (G#4), `Y` (A4), `7` (A#4), `U` (B4), `I` (C5), `9` (C#5), `O` (D5), `0` (D#5), `P` (E5)
* **Octave Shift:** `[` / `]` or `ArrowLeft` / `ArrowRight` (clamped to safe playable range, e.g., C1–C6).
* **Latch Mode Controls (Optional):** `Tab` toggles Latch Mode; `Backspace` / `Escape` clears latched notes; `Enter` submits/re-triggers latched chord.

---

## 4. Pedagogical Curriculum (Learning Topics)

* **Module A — Core Notation (Fundamentals)**
  * `treble-naturals` (`C4`–`G5`) → `bass-naturals` (`F2`–`C4`) → `accidentals` (sharps/flats) → `ledger-lines`.
* **Module B — Rhythm & Symbols**
  * `basic-durations` (Whole, Half, Quarter, Eighth + Rests).
  * `dotted-and-ties` (Beat counts in 4/4 & 3/4, dotted notes, tied durations).
* **Module C — Intervals & Triads**
  * `basic-intervals` (m2, M2, m3, M3, P4, P5, P8 — visual + ear training).
  * `root-triads` (Major & Minor triads: Play, Name, and Hear).
  * *Later:* Diminished/Augmented, 7th chords, and Inversions.
* **Module D — Keys & Chord Progressions**
  * `major-scales` & key signatures (C, G, F, D, Bb Major first).
  * `diatonic-numerals` (`I, ii, iii, IV, V, vi, vii°`).
  * `common-progressions` (`I–V–vi–IV`, `ii–V–I`, `I–IV–V`).

---

## 5. Folder Structure

```text
music-theory-srs/
├── ARCHITECTURE.md            # This v2 blueprint
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── components/
    │   ├── InputSandbox.tsx   # Milestone 1 interactive piano/MIDI/QWERTY testbench
    │   ├── VirtualPiano.tsx   # Multi-octave piano w/ QWERTY hints, latch & sustain UI
    │   ├── StaffDisplay.tsx   # VexFlow wrapper (explicit accidentals, StrictMode cleanup)
    │   ├── StudyCard.tsx      # Card container, hint/explanation reveal, keyboard ratings
    │   └── TopicSelector.tsx  # "Controlled Chaos" module/sub-topic filters
    ├── engine/
    │   ├── audio.ts           # Tone.js polyphonic piano synth, Tone.start() unlock, releaseAll()
    │   ├── qwerty.ts          # Physical event.code FL-Studio mapper, focus guard, octave shift
    │   ├── midi.ts            # Web MIDI API (NoteOn vel=0 fix, CC64 sustain, hot-plugging)
    │   ├── srs.ts             # ts-fsrs wrapper, sibling burying, daily new-card cap
    │   ├── curriculum.ts      # Immutable card catalog / deterministic generators
    │   └── evaluator.ts       # tonal.js answer normalizer, chord debounce & sequence checker
    ├── hooks/
    │   └── usePianoInput.ts   # Unified MIDI + QWERTY + pointer input & live chord detection
    ├── db/
    │   ├── types.ts           # TypeScript interfaces (Definitions vs. Progress vs. Settings)
    │   └── database.ts        # Dexie.js schema + JSON backup/restore helpers
    ├── pages/
    │   ├── Dashboard.tsx      # Due counts, Learning Topics toggles, settings, Backup/Restore
    │   ├── StudySession.tsx   # Active ts-fsrs review loop with intra-day re-queueing
    │   └── TheoryGuide.tsx    # Interactive reference guide (clefs, rhythm, intervals, controls)
    ├── App.tsx
    ├── index.css
    └── main.tsx
```

---

## 6. Data Architecture (`src/db/types.ts`)

Curriculum definitions stay in code (so fixes and new aliases ship automatically); Dexie persists only user state, logs, and settings:

```typescript
export type ModuleType = 'notation' | 'rhythm' | 'chords' | 'progressions';
export type InputMode = 'midi_or_qwerty' | 'text' | 'multiple_choice' | 'rhythm_tap';
export type MidiMatchMode = 'exact_midi' | 'pitch_class_set' | 'any_octave';
export type ClefType = 'treble' | 'bass' | 'grand';

export interface RhythmEvent {
  notes: string[];          // e.g., ["C4", "E4", "G4"] or [] for rest
  duration: string;         // VexFlow duration: "w", "h", "q", "8", "16", "qr", etc.
  dotted?: boolean;
  tiedToNext?: boolean;
}

/** Immutable card definition (code-driven / generated; not duplicated in IndexedDB) */
export interface CardDefinition {
  id: string;               // e.g., "chords-triad-C-major-play"
  conceptId: string;        // Shared across modalities for sibling burying (e.g., "triad-C-major")
  module: ModuleType;
  subTopic: string;         // e.g., "treble-naturals", "root-triads"
  inputMode: InputMode;
  promptData: {
    clef?: ClefType;
    keySignature?: string;  // e.g., "C", "G", "F"
    timeSignature?: string; // e.g., "4/4", "3/4"
    events?: RhythmEvent[]; // Supports single notes, chords, rests, and multi-beat measures
    progression?: string[]; // e.g., ["Dm", "G", "C"]
    hideNotation?: boolean; // True for Ear Training / Audio Recognition cards
    autoPlayAudio?: boolean;
    label: string;
  };
  expectedAnswer: {
    midiNotes?: number[];        // Single note or chord: [60, 64, 67]
    midiSequence?: number[][];   // Multi-chord progression sequence
    matchMode?: MidiMatchMode;   // Default: 'exact_midi' for notes, 'pitch_class_set' for chords
    canonicalText?: string;      // Canonical chord/interval/numeral for tonal.js normalization
    textAliases?: string[];      // Extra human-friendly aliases (e.g., "Half Note", "2 beats")
    strictEnharmonic?: boolean;  // True when staff spelling (C# vs Db) must match
    choices?: string[];          // Options for multiple_choice cards
  };
  explanation: string;           // Pedagogical explanation shown on reveal / miss
}

/** Persisted in Dexie (`cardProgress` table, primary key: `cardId`) */
export interface CardProgress {
  cardId: string;
  conceptId: string;
  state: 0 | 1 | 2 | 3;     // ts-fsrs State: New | Learning | Review | Relearning
  dueDate: number;          // Unix timestamp (ms)
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  lastReview?: number;
}

/** Persisted in Dexie (`reviewLogs` table) */
export interface ReviewLog {
  id?: number;
  cardId: string;
  conceptId: string;
  inputMode: InputMode;
  rating: 1 | 2 | 3 | 4;    // 1=Again, 2=Hard, 3=Good, 4=Easy
  responseTimeMs: number;
  attemptsCount: number;
  usedHint: boolean;
  timestamp: number;
}

/** Persisted in Dexie (`settings` table) */
export interface UserSettings {
  id: 'default';
  enabledSubTopics: string[];
  newCardsPerDay: number;
  octaveShift: number;
  qwertyLatchMode: boolean;
  autoAdvanceOnCleanPass: boolean;
  volumeDb: number;
  preferredMidiInputId: string | null;
}
```

---

## 7. Critical Implementation Guardrails

1. **Web Audio Autoplay Policy:** Call `Tone.start()` on the first user gesture (e.g., clicking "Start Session" or pressing any piano key) and surface a subtle unlock state if audio is suspended. Always call `releaseAll()` on unmount/card change.
2. **MIDI Spec Edge Cases:** Treat `NoteOn` (`0x90`) with `velocity === 0` identically to `NoteOff` (`0x80`). Support Sustain Pedal (`CC 64 >= 64`) and hot-plugging via `midiAccess.onstatechange`.
3. **VexFlow + React StrictMode:** Always clear the SVG container before drawing and in `useEffect` cleanup. Explicitly attach VexFlow `Accidental` modifiers (or `Accidental.applyAccidentals`) since VexFlow 4 does not infer accidentals solely from note key strings.
4. **QWERTY Focus & Repeat Safety:** Guard listeners with `if (e.repeat) return` and ignore keystrokes when focus is inside `<input>`, `<textarea>`, `<select>`, or `contentEditable`.

---

## 8. Phased Build Roadmap

* **Milestone 1: Input + Sound Sandbox (Current)**
  * Vite + React + TypeScript + Tailwind v4 + `Tone.js` + `tonal`.
  * Physical `event.code` FL-Studio QWERTY (full `C3–E5` + octave shift + Latch Mode) & Web MIDI API (velocity-0 fix, CC64 sustain, hot-plugging).
  * Interactive multi-octave Virtual Piano with live note readout & `tonal` chord detection.
* **Milestone 2: Sheet Music + Beginner Cards**
  * `VexFlow` `StaffDisplay.tsx` (treble/bass/grand staff, explicit accidentals, StrictMode-safe).
  * Code-driven curriculum for Treble/Bass naturals + Whole/Half/Quarter/Eighth notes & rests + basic ear-training cards.
* **Milestone 3: `ts-fsrs` Engine & Dexie Persistence**
  * Wire up `Dexie.js` (`cardProgress`, `reviewLogs`, `settings`) and `ts-fsrs` with sibling burying & `newCardsPerDay`.
  * Build the "Controlled Chaos" Topic Dashboard + Study Session with hands-free shortcuts & JSON Backup/Restore.
* **Milestone 4: Chords, Progressions & Offline PWA**
  * Root-position triads, intervals, and Roman numeral progressions (`ii–V–I`, `I–V–vi–IV`) with `tonal` answer normalization and sequence playing.
  * Add `vite-plugin-pwa` for standalone desktop install & offline asset caching.
* **Milestone 5: Interactive Rhythm Tap & Analytics (Stretch)**
  * `Tone.now()`-scheduled count-in metronome + `Spacebar` duration grading (`rhythm_tap`).
  * Weak-spot stats powered by `ReviewLog` (`responseTimeMs`, `lapses` by sub-topic/modality).
