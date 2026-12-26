# Music Theory SRS

A personal, local-first spaced repetition music theory and piano trainer built with **React, TypeScript, Vite, Tailwind CSS, VexFlow 5, Tone.js, Tonal.js, Dexie.js, and `ts-fsrs`**.

## Features
* **FSRS Spaced Repetition (`ts-fsrs`):** Modern Anki-style scheduling (`Again`, `Hard`, `Good`, `Easy`) with intra-day learning steps, sibling burying, daily new-card caps, and a manual **Advance +1 Day** button.
* **Multi-Modal Practice Across 8 Learning Topics (113 Cards):**
  * Treble & Bass Clef sight-reading (`Play on Keys` & `Type Answer`)
  * Sharps & Flats (strict staff enharmonic checking)
  * Note Values, Rests, Dots, Ties & Beaming
  * Ear Training (intervals & Major/Minor triads with hidden notation revealed on answer)
  * Major & Minor Triads + Roman Numeral Chord Progressions (`ii–V–I`, `I–V–vi–IV`, `I–IV–V–I`) with step-by-step keyboard playing
* **Real Grand Piano Audio & Flexible Input:**
  * Eagerly preloaded Salamander Grand Piano samples via `Tone.Sampler` (plus Warm Synth & Electric Piano timbres)
  * **Web MIDI API** (USB keyboards + Sustain Pedal CC64) in Chrome & Edge
  * **FL Studio-style QWERTY piano mapping** (`Z–M`, `Q–P`, `[` / `]` octave shift) + **Chord Latch Mode (`Tab`)** for laptops with key rollover
* **Interactive 6-Lesson Theory Guide:** Start-from-zero visual primer with live VexFlow notation and click-to-hear demos.
* **Local-First & Offline PWA:** All progress is saved in IndexedDB via Dexie.js with JSON Backup/Restore and Workbox offline PWA support.

---

## Quick Start (Any PC or Laptop)

### Prerequisites
* [Node.js](https://nodejs.org/) (v18+)
* Chrome or Edge (recommended for Web MIDI & Desktop PWA install)

### Setup & Run
```bash
git clone <your-repo-url>
cd music-theory-srs
npm install
npm run build
```

Then either:
* **Double-click `Start Music Theory SRS.bat`** on Windows (starts the local production server at `http://localhost:4173/` and opens your browser), **or**
* Run `node serve.mjs` (production PWA on `http://localhost:4173/`), **or**
* Run `npm run dev` (development mode with hot reload on `http://localhost:5173/`).

> **Windows / Cross-Machine Tip:** If `npm install` ever reports a missing `@tailwindcss/oxide` native binding on a different machine, delete `node_modules` and `package-lock.json`, then run `npm install` again.

## Syncing Progress Between Devices
Browser IndexedDB data stays local per device/URL. Use **Dashboard → Local Storage & Backups → Export JSON Backup** and **Import Backup** to transfer your FSRS progress between computers.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for full technical architecture and roadmap notes.
