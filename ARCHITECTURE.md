# Musica — Architecture & Implementation Blueprint (v3)

> **Status:** **Phase 1 (Milestones 1–4 + Polish) Complete** and pushed to [stpehan/Musica](https://github.com/stpehan/Musica). Includes 131 flashcards across 9 Learning Topics organized into 4 collapsible skill pillars, a 7-lesson interactive Theory Guide, real Salamander Grand Piano audio, Web MIDI + FL-Studio QWERTY + Chord Latch input, `ts-fsrs` + Dexie.js local persistence, zero-install `serve.mjs` launcher, and offline PWA caching.

---

## 1. Project Overview & Philosophy
* **Goal:** A personal, desktop-friendly, local-first music theory and piano trainer designed for rapid iteration, clean Git maintenance, and real musical retention.
* **Core Pedagogy (Flexible Learning Topics + FSRS):**
  * **Spaced Repetition (`ts-fsrs`):** Modern Anki-grade scheduling (`Again`, `Hard`, `Good`, `Easy`) with proper `New / Learning / Review / Relearning` states, intra-day learning steps, and a manual **Advance +1 Day** control—no XP gimmicks or streak anxiety.
  * **Multi-Modal Mastery with Sibling Burying:** One musical concept (`conceptId`, e.g., `triad-C` or `note-treble-C4`) is tested across **Play on Keys**, **Type Answer**, **Quick Select**, and **Audio Recognition (Ear Training)**. Sibling burying spaces modalities of the same concept apart so one card doesn't spoil another in the same session.
  * **Collapsible Skill Pillars + Starter Presets:** Topics are grouped by musical skill (**Reading & Notation**, **Rhythm & Timing**, **Chords & Harmony**, **Ear Training**) with `Beginner / Intermediate / Advanced` badges, 1-click presets (`Beginner 1 · Starter`, `Beginner 2 · Full Basics`, `Chords & Keys`, `All Topics`), and a configurable daily new-card cap.
  * **Built-In Theory Guide + Learn on Miss:** A 7-lesson interactive **Theory Guide** teaches from absolute zero with live VexFlow symbols and click-to-hear audio, and every flashcard reveals a clear `explanation` after answering.

---

## 2. Tech Stack

| Layer | Technology | Why This Choice? |
| :--- | :--- | :--- |
| **Runtime / UI** | **React 19 + TypeScript + Vite 6** | Fast HMR, strict typing across music & SRS models, clean component architecture. |
| **Desktop / Offline** | **PWA (`vite-plugin-pwa`) + Zero-Install `serve.mjs`** | Standalone desktop install + Workbox offline precaching (split vendor chunks + `CacheFirst` piano samples) + `Start Musica.bat` zero-`node_modules` launcher. |
| **Styling** | **Tailwind CSS v4 + Lucide Icons** | Dark-mode-first, crisp single-row navigation, responsive piano & notation cards. |
| **Sheet Music** | **VexFlow 5** | Crisp responsive SVG notation (treble, bass, alto, grand, blank staves, key/time signatures, chords, ties, dots, rests, automatic beaming). |
| **Music Theory** | **`tonal` (Tonal.js)** | Chord detection, intervals, scales, Roman numerals, and dynamic chord/note answer normalization. |
| **Audio Synthesis** | **Tone.js (`Tone.Sampler` + FM fallback)** | Eagerly preloaded Salamander Grand Piano `.mp3` samples with seamless offline synth fallback, cancellable melody playback, and natural note decay. |
| **MIDI & QWERTY** | **Web MIDI API** + Physical `event.code` Mapper | Hot-plug USB MIDI (`NoteOn` vel=0 fix, CC64 sustain, manual rescan) + FL-Studio QWERTY (`Z–M`, `Q–P`) + Chord Latch Mode (`Tab`) for laptop key rollover. |
| **Local Storage** | **IndexedDB via `Dexie.js`** | Persists `cardProgress`, `reviewLogs`, and `settings` separately from code-driven cards, with JSON Backup/Restore. |
| **SRS Algorithm** | **`ts-fsrs`** | Zero-dependency FSRS scheduler with randomized new-card queues, intra-day re-queueing, and sibling burying. |

---

## 3. Core Gameplay & Input Modalities

1. **Play on Keys (`midi_or_qwerty`):**
   * Supports single notes (`exact_midi` with helpful wrong-octave hints), stacked chords (`pitch_class_set` so any comfortable octave works), and **step-by-step sequences** (`midiSequence`) for Major scales and chord progressions.
   * Instant grading on single notes & exact matches; brief 180ms error debounce on multi-note chords; **Chord Latch Mode (`Tab`)** for laptops with key rollover.
2. **Type Answer (`text`):**
   * Normalized dynamically via `tonal` (`Note.get()`, `Chord.get()`, case-sensitive Roman numeral tokenizer with helpful capitalization & enharmonic hints).
3. **Quick Select (`multiple_choice`) & Ear Training (`hideNotation`):**
   * `1`–`4` keyboard shortcuts; ear-training cards hide notation until answered, then reveal the VexFlow staff.
4. **Hands-Free FSRS Rating Flow:**
   * Auto-suggests `Again / Hard / Good / Easy` from accuracy, hints, retries, and `responseTimeMs`; `1`–`4` rates immediately, `Enter` accepts suggested, `Space` replays audio, plus optional *Auto-Advance as Good on Clean First Try*.

---

## 4. Phase 1 Curriculum (Implemented — 131 Cards Across 9 Topics)

* **Reading & Notation**
  * `treble-naturals` (`Beginner`, 24 cards) — `C4–G5` Play & Name
  * `bass-naturals` (`Beginner`, 24 cards) — `F2–C4` Play & Name
  * `accidentals` (`Beginner`, 10 cards) — `F#4, Bb4, C#4, Eb4, G#4` Play & Name (strict staff spelling)
  * `key-signatures` (`Intermediate`, 18 cards) — `C, G, D, A, F, Bb, Eb` Major key ID, accidentals recall, and playable 1-octave Major scales
* **Rhythm & Timing**
  * `basic-durations` (`Beginner`, 8 cards) — Whole, Half, Quarter, Eighth notes & rests
  * `dotted-and-ties` (`Intermediate`, 4 cards) — Dotted half/quarter, tied half+quarter, beamed eighths
* **Chords & Harmony**
  * `root-triads` (`Intermediate`, 24 cards) — `C, F, G, D, Am, Dm, Em, Cm` Play, Name & Ear Quality
  * `common-progressions` (`Intermediate`, 14 cards) — `I–IV–V–I`, `ii–V–I`, `I–V–vi–IV`, `I–vi–IV–V` in C, G & F Major (Roman numeral analysis + step-by-step play)
* **Ear Training**
  * `ear-intervals` (`Beginner`, 5 cards) — Ascending `m3, M3, P4, P5, P8`

---

## 5. Folder Structure

```text
music-theory-srs/
├── ARCHITECTURE.md            # This v3 blueprint
├── README.md                  # Quick-start & GitHub docs
├── Start Musica.bat           # 1-click Windows local PWA launcher
├── serve.mjs                  # Zero-dependency Node static server for dist/
├── index.html
├── package.json
├── vite.config.ts             # Tailwind v4 + VitePWA + vendor chunk splitting
├── public/
│   ├── favicon.svg
│   ├── pwa-192x192.png
│   └── pwa-512x512.png
└── src/
    ├── components/
    │   ├── HelpModal.tsx      # Top-right (?) How to Play, QWERTY & Shortcuts modal
    │   ├── InputSandbox.tsx   # Piano Sandbox (live chord/interval analyzer & timbre/MIDI controls)
    │   ├── StaffDisplay.tsx   # VexFlow 5 SVG renderer (treble/bass/alto/grand/blank)
    │   ├── StudyCard.tsx      # Unified FSRS flashcard runner (Play, Text, Choice, Sequences)
    │   └── VirtualPiano.tsx   # 29-key interactive piano w/ QWERTY hints, latch & sustain UI
    ├── engine/
    │   ├── audio.ts           # Tone.Sampler Salamander Grand Piano + cancellable playback
    │   ├── qwerty.ts          # Physical event.code FL-Studio mapper & focus guard
    │   ├── midi.ts            # Web MIDI API (vel=0 fix, CC64 sustain, rescan, hot-plugging)
    │   ├── srs.ts             # ts-fsrs scheduler, sibling burying, Advance Day, queue builder
    │   ├── curriculum.ts      # 131 code-driven cards, skill pillars, difficulty tiers & presets
    │   └── evaluator.ts       # tonal.js chord/note/Roman-numeral & MIDI sequence evaluator
    ├── hooks/
    │   └── usePianoInput.ts   # Unified MIDI + QWERTY + pointer input & live tonal detection
    ├── db/
    │   ├── types.ts           # CardDefinition vs. CardProgress, ReviewLog & UserSettings
    │   └── database.ts        # Dexie.js IndexedDB schema & JSON Backup/Restore
    ├── pages/
    │   ├── Dashboard.tsx      # KPIs, Resume/Start Over, Advance +1 Day, collapsible Learning Topics
    │   ├── StudySession.tsx   # Active ts-fsrs session loop (stays mounted across tab switches)
    │   └── TheoryGuide.tsx    # 7-lesson interactive primer (Basics → Chords & Roman Numerals)
    ├── App.tsx
    ├── index.css
    ├── main.tsx
    └── vite-env.d.ts
```

---

## 6. Phase 1 Roadmap (Completed)
* **Milestone 1:** Input + Audio Sandbox (Tone.js, Web MIDI, FL-Studio QWERTY, Latch Mode, Virtual Piano).
* **Milestone 2:** VexFlow 5 Sheet Music Renderer + Beginner Note, Rhythm & Ear Cards + Salamander Grand Piano.
* **Milestone 3:** `ts-fsrs` Spaced Repetition + Dexie.js Persistence + Dashboard + Backup/Restore + Theory Guide.
* **Milestone 4:** Major & Minor Triads, Roman Numeral Progressions (step-by-step play), Key Signatures & Scales, Collapsible Skill Pillars, Offline PWA & GitHub Repo.

---

## 7. Phase 2 Roadmap (Next Evolution)

Planned around bridging isolated flashcard recall into **real sight-reading, musical phrasing, and relative-pitch ear training**:

### Milestone 5 — Sight-Reading Sandbox & Melody Flashcards
* **Sight-Reading Sandbox (New Tab or Sandbox Mode):**
  * Multi-measure (4–8 bar) VexFlow sheet music generator with selectable difficulty tiers:
    * *Level 1:* 5-finger Treble (`C4–G4`), quarter & half notes in C Major.
    * *Level 2:* Full Treble or Bass clef, eighth notes, dotted halves, ties.
    * *Level 3:* Key signatures (`G, F, D, Bb` Major) + simple melodic skips.
    * *Level 4:* Easy Grand Staff (right-hand melody + simple left-hand bass/chords).
  * Includes **New Piece** generator, **Play Reference Audio** with BPM slider, and an **optional "Wait-Mode" Pitch Cursor** (highlights the current note and advances whenever you play the right pitch—zero stressful rhythm timing penalty, toggleable off for pure free reading).
* **Melody Flashcards (`Reading & Notation`):**
  * Short 3–5 note musical motifs rendered on the staff, played step-by-step via our existing `midiSequence` engine to train melodic contour reading (steps vs. skips) rather than isolated single-note spelling.

### Milestone 6 — Expanded Chord Playing, Visual Intervals & Inversions
* **No-Crutch Chord Playing (`Chords & Harmony`):**
  * **Symbol-Only Play Cards:** Prompt shows only **`Am`** or **`D Major`** (no staff notes!) so you build the triad from keyboard/theory memory.
  * **Staff-Only Sight-Read Chord Cards:** Shows stacked notes without naming the chord in the prompt.
* **Expanded Harmony Curriculum:**
  * Remaining Major/Minor triads (`E, A, B, Bb, Eb, F#m, Bm, Gm, Fm`), **Chord Inversions** (1st & 2nd inversion for smooth voice leading), and **7th Chords** (`Cmaj7`, `G7`, `Dm7`, `Am7`).
* **Visual Interval Reading (`Reading & Notation`):**
  * Recognizing written 2nds, 3rds, 4ths, 5ths, and Octaves on the staff by shape/distance.

### Milestone 7 — Relative-Pitch Ear Training (Approachable, No Perfect Pitch Needed)
* **Melodic Call-and-Response ("Echo Play Back"):**
  * Gives the starting anchor note (e.g. `Start on C4`), plays a 3–4 note phrase, and lets you play it back on your MIDI/QWERTY keyboard (builds ear-to-hand fluency without needing to type note names).
* **Chord Quality & Progression Ear Training:**
  * Expand chord quality by ear (`Major`, `Minor`, `Diminished`, `Dominant 7th`, `Major 7th`).
  * Anchored progression recognition: plays the tonic chord (`I`) first to establish the key, then plays a 3-chord cadence (`ii–V–I` vs. `I–IV–V` vs. `I–V–vi`) to identify by ear.

### Milestone 8 — Interactive Rhythm Tapping & Weak-Spot Analytics
* **Interactive Rhythm Tapping (`rhythm_tap`):**
  * `Tone.now()`-scheduled 4-beat count-in metronome (`1–2–3–4`) + `Spacebar` / MIDI key duration grading with forgiving human tolerance (±15% / ±100ms).
* **Weak-Spot Analytics Dashboard:**
  * Visualizes Dexie `reviewLogs` (`responseTimeMs`, lapses, accuracy by topic & modality) to pinpoint slowest notes/chords and suggest what to practice in the Sight-Reading Sandbox.
* *(Optional)* **GitHub Pages Hosting & Single-File Auto-Backup Sync** for seamless multi-device use.
