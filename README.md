# Musica

A personal, local-first music theory trainer, procedural drill studio, and spaced-repetition piano app built with **React 19, TypeScript, Vite 6, Tailwind CSS v4, VexFlow 5, Tone.js, Tonal.js, Dexie.js, and `ts-fsrs`**.

## Features
* **Procedural Drills (Main Tab):** Endless, freshly generated exercises across 10 topics (*Treble & Bass Notes, Sharps & Flats, Key Signatures, Visual Intervals, Triads, Chord Inversions with bass-note enforcement, Seventh Chords, Chord Progressions, and Ear Training*). Includes **Piano Only / Type & Quiz / Mixed** filtering, live **Auto-Advance vs. Press Enter** pacing, anti-repeat signatures, and optional **Focus Weak Spots** adaptive weighting.
* **Flashcards (`ts-fsrs` Spaced Repetition):** Dedicated **Terminology & Symbols** section (77 cards across 6 decks: *Notation & Rhythm, Dynamics, Tempo, Articulation & Expression, Roadmaps & Form, Harmony & Theory*) plus 14 classic multi-modal SRS decks (238 cards) with sibling burying, daily new-card caps, and **Advance +1 Day**.
* **4-Level Sight-Reading Sandbox:** Procedural 4-bar Treble, Bass, and Grand Staff sheet music with BPM playback and a stress-free Wait-Mode pitch cursor.
* **Interactive Theory Guide & Searchable Glossary:** 5 chapters (13 interactive lessons with live VexFlow notation and click-to-hear Salamander Grand Piano demos for scales, intervals, chords, dynamics, tempos, articulations, and cadences) plus an A–Z searchable **Musical Glossary** synced with the Terminology flashcards.
* **Real Grand Piano Audio & Flexible Input:**
  * Eagerly preloaded Salamander Grand Piano samples via `Tone.Sampler`, plus **Warm Synth** and **Electric Piano** timbres switchable anytime from the top bar (persisted locally).
  * **Web MIDI API** (USB keyboards + Sustain Pedal CC64) in Chrome & Edge.
  * **FL Studio-style QWERTY piano mapping** (`Z–M`, `Q–P`, `[` / `]` octave shift) + **Chord Latch Mode (`Tab`)** for laptops with key rollover.
* **Local-First & Offline PWA:** All progress, drill stats, and settings are saved locally in IndexedDB via Dexie.js with JSON Backup/Restore and Workbox offline PWA support.

---

## Quick Start (Any PC or Laptop)

### Prerequisites
* [Node.js](https://nodejs.org/) (v18+)
* Chrome or Edge (recommended for Web MIDI & Desktop PWA install)

### Setup & Run
```bash
git clone https://github.com/stpehan/Musica.git
cd Musica
npm install
npm run build
```

Then either:
* **Double-click `Start Musica.bat`** on Windows (starts the local production server at `http://localhost:4173/` and opens your browser), **or**
* Run `node serve.mjs` (production PWA on `http://localhost:4173/`), **or**
* Run `npm run dev` (development mode with hot reload on `http://localhost:5173/`).

> **Windows / Cross-Machine Tip:** If `npm install` ever reports a missing `@tailwindcss/oxide` native binding on a different machine, delete `node_modules` and `package-lock.json`, then run `npm install` again.

## Syncing Progress Between Devices
Browser IndexedDB data stays local per device/URL. Use **Flashcards → Local Storage & Backups → Export JSON Backup** and **Import Backup** to transfer your progress, drill stats, and settings between computers.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for full technical architecture and roadmap notes.
