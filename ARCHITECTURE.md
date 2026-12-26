# Musica — Architecture & Implementation Blueprint (v3)

> **Status:** **Phase 1 (Milestones 1–4) + Phase 2 Milestones 5 & 6 Complete** on [stpehan/Musica](https://github.com/stpehan/Musica); **Procedural Drills & Terminology SRS** in progress on `feat/drills-mode`. Includes a procedural **Drills** engine (10 dynamically randomized topics with adaptive weak-spot weighting), **315 SRS flashcards across 20 Learning Topics** (including 77 Terminology & Symbols cards across 6 decks), a 4-level Sight-Reading Sandbox, a 4-chapter / 11-lesson interactive Theory Guide, real Salamander Grand Piano audio, Web MIDI + FL-Studio QWERTY + Chord Latch input, `ts-fsrs` + Dexie.js local persistence, zero-install `serve.mjs` launcher, GitHub Pages deployment, and offline PWA caching.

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

### Milestone 5 — Sight-Reading Sandbox & Melody Flashcards *(Completed)*
* **Sight-Reading Sandbox (`SightReadingSandbox.tsx`, `sightReadingGenerator.ts`, `MultiMeasureStaff.tsx`):**
  * 4-level multi-measure VexFlow sheet music generator with New Piece, Reference Audio + BPM slider, and Wait-Mode Pitch Cursor.
* **Melody Flashcards (`melody-reading`, 12 cards):**
  * Short 4–5 note treble & bass motifs played step-by-step via `midiSequence`.

### Milestone 6 — Expanded Chord Playing, Visual Intervals & Inversions *(Completed)*
* **No-Crutch Chord Playing (`root-triads` + `expanded-triads`):**
  * **Symbol-Only Play Cards (`chordPrompt`):** Shows only the chord symbol (e.g., `Am`, `E`, `B♭`, `Cmaj7`) with no staff while answering, revealing the staff on answer.
  * **Staff-Only Sight-Read Chord Cards:** Shows stacked notes without naming the chord in the prompt.
* **Expanded Harmony Curriculum:**
  * Remaining Major/Minor triads (`expanded-triads`: `E, A, B, B♭, E♭, F♯m, Bm, Gm, Fm`, 27 cards), **Chord Inversions** (`chord-inversions`: 1st & 2nd inversions across `C, F, G, Am, Dm, Em` with `matchMode: 'inversion'` bass-note enforcement, 24 cards), and **7th Chords** (`seventh-chords`: `Cmaj7, Fmaj7, G7, C7, D7, Dm7, Am7, Em7`, 24 cards) plus Theory Guide Lesson 7 reference.
* **Visual Interval Reading (`visual-intervals`, 12 cards):**
  * Recognizing written 2nds, 3rds, 4ths, 5ths, 6ths, and Octaves on Treble & Bass staves by visual shape/distance.

### Milestone 7 — Theory Guide Polish, Expression & Terminology Reference *(Planned Next)*
* **New Chapter 5 inside the Theory Guide (keeps nav clean at 5 tabs rather than adding a separate Glossary tab):**
  * **Lesson 12 — Dynamics, Tempo & Articulation:** Interactive visual + playable audio demos for `pp`–`ff`, `crescendo`/`diminuendo`, `sfz`/`fp`, tempo spectrum (`Largo` → `Presto`, `accel.`, `rit.`, `rubato`), and touch (`legato`, `staccato`, `tenuto`, `accent`, `marcato`, `arpeggio`, `trill`, `glissando`).
  * **Lesson 13 — Sheet-Music Roadmaps, Form & Cadences:** Visual walkthrough of `D.C. al Fine`, `D.S. al Coda`, repeat signs, 1st/2nd endings (Volta brackets), `Tacet`, plus clickable audio comparisons for **Authentic (`V → I`)**, **Plagal (`IV → I`)**, **Half (`→ V`)**, and **Deceptive (`V → vi`)** cadences, Modulation vs. Transposition, and Consonance vs. Dissonance.
* **Searchable Glossary View (inside Theory Guide sidebar):**
  * Filterable A–Z / category reference covering every term tested in the 6 Terminology SRS flashcard decks (`Notation`, `Dynamics`, `Tempo`, `Articulation`, `Roadmaps`, `Harmony`), ensuring zero terminology flashcards appear without a clear theory home.
* **Theory Guide Polish Pass:**
  * Audit & refine spacing, typography, visual consistency, and interactive demos across all chapters; optionally add "Learn in Theory Guide" jump links when missing a flashcard or drill.

### Milestone 8 — Relative-Pitch Ear Training (Approachable, No Perfect Pitch Needed)
* **Melodic Call-and-Response ("Echo Play Back"):**
  * Gives the starting anchor note (e.g. `Start on C4`), plays a 3–4 note phrase, and lets you play it back on your MIDI/QWERTY keyboard (builds ear-to-hand fluency without needing to type note names).
* **Chord Quality & Progression Ear Training:**
  * Expand chord quality by ear (`Major`, `Minor`, `Diminished`, `Dominant 7th`, `Major 7th`).
  * Anchored progression recognition: plays the tonic chord (`I`) first to establish the key, then plays a 3-chord cadence (`ii–V–I` vs. `I–IV–V` vs. `I–V–vi`) to identify by ear.

### Milestone 9 — Interactive Rhythm Tapping & Weak-Spot Analytics
* **Interactive Rhythm Tapping (`rhythm_tap`):**
  * `Tone.now()`-scheduled 4-beat count-in metronome (`1–2–3–4`) + `Spacebar` / MIDI key duration grading with forgiving human tolerance (±15% / ±100ms).
* **Weak-Spot Analytics Dashboard:**
  * Visualizes Dexie `reviewLogs` (`responseTimeMs`, lapses, accuracy by topic & modality) to pinpoint slowest notes/chords and suggest what to practice in the Sight-Reading Sandbox.
* *(Optional)* **GitHub Pages Hosting & Single-File Auto-Backup Sync** for seamless multi-device use.
