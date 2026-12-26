import { useState } from 'react';
import { Play, Volume2 } from 'lucide-react';
import { StaffDisplay } from '../../components/StaffDisplay';
import { pianoAudio } from '../../engine/audio';
import {
  LessonPianoDiagram,
  Note,
  playMelody,
  playSinglePitch,
  type PianoHighlight,
} from './shared';

const INTERVAL_CARDS = [
  {
    name: 'Minor 2nd (m2)',
    semitones: 1,
    vibe: 'Tense & suspenseful (very close)',
    notes: ['E4', 'F4'],
    midis: [64, 65],
    cue: 'Jaws theme ("da-dum")',
  },
  {
    name: 'Major 2nd (M2)',
    semitones: 2,
    vibe: 'Stepwise & bright (1 whole step)',
    notes: ['C4', 'D4'],
    midis: [60, 62],
    cue: 'Happy Birthday ("Hap-py")',
  },
  {
    name: 'Minor 3rd (m3)',
    semitones: 3,
    vibe: 'Dark, sad, or moody',
    notes: ['A4', 'C5'],
    midis: [69, 72],
    cue: 'Greensleeves / Smoke on the Water',
  },
  {
    name: 'Major 3rd (M3)',
    semitones: 4,
    vibe: 'Warm, sunny, and happy',
    notes: ['C4', 'E4'],
    midis: [60, 64],
    cue: 'When the Saints Go Marching In',
  },
  {
    name: 'Perfect 4th (P4)',
    semitones: 5,
    vibe: 'Bold, announcing, ceremonial',
    notes: ['C4', 'F4'],
    midis: [60, 65],
    cue: 'Here Comes the Bride / Amazing Grace',
  },
  {
    name: 'Perfect 5th (P5)',
    semitones: 7,
    vibe: 'Open, hollow, and heroic',
    notes: ['C4', 'G4'],
    midis: [60, 67],
    cue: 'Star Wars / Twinkle Twinkle Little Star',
  },
  {
    name: 'Octave (P8)',
    semitones: 12,
    vibe: 'Same letter, one level higher',
    notes: ['C4', 'C5'],
    midis: [60, 72],
    cue: 'Somewhere Over the Rainbow',
  },
];

const MAJOR_SCALE_STEPS: ReadonlyArray<'W' | 'H'> = ['W', 'W', 'H', 'W', 'W', 'W', 'H'];
const MINOR_SCALE_STEPS: ReadonlyArray<'W' | 'H'> = ['W', 'H', 'W', 'W', 'H', 'W', 'W'];

type ScaleMode = 'major' | 'minor';

const SCALE_EXPLORER_OPTIONS = {
  major: [
    {
      id: 'C',
      label: 'C Major (0♯/♭)',
      notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
      display: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'],
      midis: [60, 62, 64, 65, 67, 69, 71, 72],
      noteSummary: (
        <>
          Notice <Note>E</Note> → <Note>F</Note> and <Note>B</Note> → <Note>C</Note> have NO black
          key between them—so starting on <Note>C</Note> naturally hits both Half Steps (H) using
          only white keys!
        </>
      ),
    },
    {
      id: 'G',
      label: 'G Major (1♯ · F♯)',
      notes: ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'],
      display: ['G', 'A', 'B', 'C', 'D', 'E', 'F♯', 'G'],
      midis: [67, 69, 71, 72, 74, 76, 78, 79],
      noteSummary: (
        <>
          From <Note>E</Note> (#6), the recipe demands a Whole Step (skip 1 key). Plain{' '}
          <Note>F</Note> is only a half step away, so we jump onto the black key <Note>F♯</Note>{' '}
          (#7)—leaving a clean Half Step to <Note>G</Note>!
        </>
      ),
    },
    {
      id: 'F',
      label: 'F Major (1♭ · B♭)',
      notes: ['F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5'],
      display: ['F', 'G', 'A', 'B♭', 'C', 'D', 'E', 'F'],
      midis: [65, 67, 69, 70, 72, 74, 76, 77],
      noteSummary: (
        <>
          From <Note>A</Note> (#3), the recipe demands a Half Step (immediately touching key). Plain{' '}
          <Note>B</Note> is a whole step away, so we drop onto the black key <Note>B♭</Note> (#4)!
        </>
      ),
    },
    {
      id: 'D',
      label: 'D Major (2♯ · F♯, C♯)',
      notes: ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'],
      display: ['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯', 'D'],
      midis: [62, 64, 66, 67, 69, 71, 73, 74],
      noteSummary: (
        <>
          Starting on <Note>D</Note> forces TWO black keys (<Note>F♯</Note> and <Note>C♯</Note>) to
          keep the exact same W–W–H–W–W–W–H spacing!
        </>
      ),
    },
  ],
  minor: [
    {
      id: 'Am',
      label: 'A Minor (0♯/♭)',
      notes: ['A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5'],
      display: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'A'],
      midis: [69, 71, 72, 74, 76, 77, 79, 81],
      noteSummary: (
        <>
          Exact same all-white keys as <strong>C Major</strong>, just starting on <Note>A</Note>!
          Because <Note>B</Note> → <Note>C</Note> (#2→#3) and <Note>E</Note> → <Note>F</Note>{' '}
          (#5→#6) are natural Half Steps, starting on <Note>A</Note> creates the moody minor sound
          automatically!
        </>
      ),
    },
    {
      id: 'Em',
      label: 'E Minor (1♯ · F♯)',
      notes: ['E4', 'F#4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5'],
      display: ['E', 'F♯', 'G', 'A', 'B', 'C', 'D', 'E'],
      midis: [64, 66, 67, 69, 71, 72, 74, 76],
      noteSummary: (
        <>
          Shares the exact same 1-sharp (<Note>F♯</Note>) key signature as <strong>G Major</strong>!
          From <Note>E</Note> (#1), the first Whole Step jumps onto <Note>F♯</Note> (#2), leaving a
          Half Step to <Note>G</Note> (#3).
        </>
      ),
    },
    {
      id: 'Dm',
      label: 'D Minor (1♭ · B♭)',
      notes: ['D4', 'E4', 'F4', 'G4', 'A4', 'Bb4', 'C5', 'D5'],
      display: ['D', 'E', 'F', 'G', 'A', 'B♭', 'C', 'D'],
      midis: [62, 64, 65, 67, 69, 70, 72, 74],
      noteSummary: (
        <>
          Shares the exact same 1-flat (<Note>B♭</Note>) key signature as <strong>F Major</strong>!
          From <Note>A</Note> (#5), the Half Step drops onto <Note>B♭</Note> (#6).
        </>
      ),
    },
    {
      id: 'Cm',
      label: 'C Minor (3♭ · B♭, E♭, A♭)',
      notes: ['C4', 'D4', 'Eb4', 'F4', 'G4', 'Ab4', 'Bb4', 'C5'],
      display: ['C', 'D', 'E♭', 'F', 'G', 'A♭', 'B♭', 'C'],
      midis: [60, 62, 63, 65, 67, 68, 70, 72],
      noteSummary: (
        <>
          Compare right against <strong>C Major</strong>: lowering scale notes #3 (<Note>E♭</Note>),
          #6 (<Note>A♭</Note>), and #7 (<Note>B♭</Note>) by 1 half step transforms bright C Major
          into dramatic C Minor!
        </>
      ),
    },
  ],
} as const;

export function IntervalsTheoryLesson() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-400">
          Chapter 3 · Intervals, Scales &amp; Keys
        </div>
        <h2 className="mt-0.5 text-base font-bold text-zinc-50">
          6. Intervals: Major, Minor &amp; Perfect
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
          An <strong>interval</strong> is the pitch distance between two notes. Played one after
          another is a <strong>Melodic interval</strong>; played together is a{' '}
          <strong>Harmonic interval</strong>. Every interval name (like{' '}
          <strong className="font-mono text-violet-300">m2</strong>,{' '}
          <strong className="font-mono text-sky-300">M3</strong>, or{' '}
          <strong className="font-mono text-emerald-300">P5</strong>) is built from just{' '}
          <strong>two simple steps</strong>: a <strong>Number</strong> and a{' '}
          <strong>Quality</strong>.
        </p>
      </div>

      {/* Step 1 + Step 2 stacked cleanly so neither card has awkward empty space */}
      <div className="space-y-4">
        <div className="space-y-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
          <h3 className="text-sm font-bold text-indigo-300">
            Step 1: The Number (2nd, 3rd, 4th, 5th…) = Count Letter Names
          </h3>
          <p className="text-xs leading-relaxed text-zinc-300">
            Start on the lower note as <strong>1</strong> and count every letter name up to the
            higher note (ignoring sharps/flats for this step):
          </p>

          <div className="grid grid-cols-4 gap-2 pt-0.5 font-mono text-xs sm:grid-cols-8">
            {[
              ['1', 'C', 'Unison'],
              ['2', 'D', '2nd'],
              ['3', 'E', '3rd'],
              ['4', 'F', '4th'],
              ['5', 'G', '5th'],
              ['6', 'A', '6th'],
              ['7', 'B', '7th'],
              ['8', 'C', 'Octave'],
            ].map(([num, letter, ord]) => (
              <div
                key={`${num}-${letter}`}
                className="flex flex-col items-center rounded-lg border border-zinc-700/80 bg-zinc-950 px-2 py-1.5"
              >
                <span className="text-[10px] font-bold text-indigo-400">{ord}</span>
                <span className="text-sm font-bold text-zinc-100">{letter}</span>
                <span className="text-[10px] text-zinc-500">#{num}</span>
              </div>
            ))}
          </div>

          <p className="text-xs leading-relaxed text-zinc-400">
            Example: <Note>C</Note> → <Note>E</Note> spans 3 letters (<Note>C</Note>–<Note>D</Note>–
            <Note>E</Note>) = a <strong className="text-zinc-200">3rd</strong>. <Note>C</Note> →{' '}
            <Note>E♭</Note> also spans 3 letters (<Note>C</Note>–<Note>D</Note>–<Note>E</Note>) =
            still a <strong className="text-zinc-200">3rd</strong>! To tell them apart, we need Step
            2.
          </p>
        </div>

        <div className="space-y-3.5 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-sky-300">
              Step 2: The Quality (Major, Minor, Perfect) = Exact Semitone Size
            </h3>
            <p className="text-xs leading-relaxed text-zinc-300">
              Think of Latin:{' '}
              <strong className="text-sky-300">Major (M) = &ldquo;larger&rdquo;</strong> and{' '}
              <strong className="text-violet-300">Minor (m) = &ldquo;smaller&rdquo;</strong>{' '}
              (always <strong>1 semitone narrower</strong> than Major).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5 text-xs">
              <div className="font-bold text-sky-200">
                Major (M) &amp; Minor (m) — 2nds, 3rds, 6ths, and 7ths
              </div>
              <p className="mt-1.5 leading-relaxed text-zinc-300">
                These four intervals come in <strong>two standard sizes</strong>: the wider{' '}
                <strong>Major (M)</strong> version (which naturally occurs in a Major scale from the
                root, e.g., <Note>C</Note> → <Note>E</Note> = 4 semitones) and the 1-semitone
                smaller <strong>Minor (m)</strong> version (<Note>C</Note> → <Note>E♭</Note> = 3
                semitones).
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs">
              <div className="font-bold text-emerald-200">
                Why &ldquo;Perfect&rdquo; (P)? — Unisons (1), 4ths, 5ths, and Octaves (8)
              </div>
              <p className="mt-1.5 leading-relaxed text-zinc-300">
                There is <em>no</em> &ldquo;Major 5th&rdquo; or &ldquo;Minor 4th&rdquo;! Why are
                they called <strong>Perfect</strong>? Because of sound-wave physics: an Octave
                vibrates in a pure <strong>2:1</strong> ratio, a 5th in <strong>3:2</strong>, and a
                4th in <strong>4:3</strong>. They blend so cleanly—sounding open and stable rather
                than &ldquo;happy&rdquo; or &ldquo;sad&rdquo;—that early theorists named them{' '}
                <em>perfect consonances</em> with one standard size (<code>P4</code> = 5,{' '}
                <code>P5</code> = 7, <code>P8</code> = 12 semitones).
              </p>
            </div>
          </div>

          {/* Clear breakdown of Diminished, Augmented & The Tritone */}
          <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/8 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-amber-200">
                Bonus Terms You&apos;ll See: Diminished, Augmented &amp; The Tritone
              </div>
              <button
                type="button"
                onClick={async () => {
                  await pianoAudio.unlock();
                  pianoAudio.playArpeggio([60, 66], 0.35, '2n');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25"
              >
                <Play className="h-3 w-3 fill-current" />
                Hear Tritone (C → F♯ · 6 semi)
              </button>
            </div>
            <ul className="space-y-1 leading-relaxed text-zinc-300">
              <li>
                • <strong className="text-amber-200">Diminished (dim)</strong> simply means{' '}
                <strong>&ldquo;shrunk by 1 half step.&rdquo;</strong> Shrink a <code>P5</code> (7 →
                6 semitones) to get a <em>diminished 5th</em>. A <strong>diminished chord</strong>{' '}
                stacks two minor 3rds (<Note>B</Note>–<Note>D</Note>–<Note>F</Note>) so its outer
                5th is shrunk to 6 semitones, creating spooky tension.
              </li>
              <li>
                • <strong className="text-amber-200">Augmented (aug)</strong> simply means{' '}
                <strong>&ldquo;stretched by 1 half step.&rdquo;</strong> Stretch a <code>P4</code>{' '}
                (5 → 6 semitones) to get an <em>augmented 4th</em>. An{' '}
                <strong>augmented chord</strong> stacks two major 3rds (<Note>C</Note>–
                <Note>E</Note>–<Note>G♯</Note>) so its outer 5th stretches to 8 semitones, sounding
                dreamy and unsettled.
              </li>
              <li>
                • <strong className="text-amber-200">Tritone (TT · 6 semitones)</strong> = literally{' '}
                <em>&ldquo;three whole tones&rdquo;</em> (3 × 2 = 6 semitones, e.g. <Note>C</Note> →{' '}
                <Note>F♯</Note>). It sits dead-center between <code>P4</code> (5) and{' '}
                <code>P5</code> (7)—so both a diminished 5th and an augmented 4th are tritones!
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-3">
            <span className="text-[11px] font-medium text-zinc-400">
              Hear the 1-semitone difference between Minor &amp; Major:
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  await pianoAudio.unlock();
                  pianoAudio.playArpeggio([60, 63], 0.35, '2n');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-500/15 px-2.5 py-1 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
              >
                <Play className="h-3 w-3 fill-current" />
                m3: C → E♭ (3 semi · moody)
              </button>
              <button
                type="button"
                onClick={async () => {
                  await pianoAudio.unlock();
                  pianoAudio.playArpeggio([60, 64], 0.35, '2n');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
              >
                <Play className="h-3 w-3 fill-current" />
                M3: C → E (4 semi · bright)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Worked Example + Complete 1-to-12 Semitone Ladder */}
      <div className="space-y-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-zinc-100">
              Putting It Together: Complete 1–12 Semitone Cheat Sheet (from C4)
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Notice how every number either splits into a{' '}
              <span className="font-semibold text-violet-300">Minor</span> /{' '}
              <span className="font-semibold text-sky-300">Major</span> pair (2, 3, 6, 7) or stands
              alone as <span className="font-semibold text-emerald-300">Perfect</span> (4, 5, 8).
              Click any tile to hear it:
            </p>
          </div>
          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-[11px] text-indigo-100">
            <strong className="text-indigo-300">
              Worked Example (<Note>A4</Note> → <Note>C5</Note>):
            </strong>{' '}
            ① Letters <Note>A</Note>–<Note>B</Note>–<Note>C</Note> = <strong>3rd</strong> · ② Keys{' '}
            <Note>A</Note> → <Note>A♯</Note> → <Note>B</Note> → <Note>C</Note> ={' '}
            <strong>3 semitones</strong> → <strong>Minor 3rd (m3)</strong>!
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {[
            { semi: 1, sym: 'm2', name: 'Minor 2nd', to: 'D♭', midi: 61, kind: 'minor' },
            { semi: 2, sym: 'M2', name: 'Major 2nd', to: 'D', midi: 62, kind: 'major' },
            { semi: 3, sym: 'm3', name: 'Minor 3rd', to: 'E♭', midi: 63, kind: 'minor' },
            { semi: 4, sym: 'M3', name: 'Major 3rd', to: 'E', midi: 64, kind: 'major' },
            { semi: 5, sym: 'P4', name: 'Perfect 4th', to: 'F', midi: 65, kind: 'perfect' },
            { semi: 6, sym: 'TT', name: 'Tritone (d5/A4)', to: 'F♯', midi: 66, kind: 'tritone' },
            { semi: 7, sym: 'P5', name: 'Perfect 5th', to: 'G', midi: 67, kind: 'perfect' },
            { semi: 8, sym: 'm6', name: 'Minor 6th', to: 'A♭', midi: 68, kind: 'minor' },
            { semi: 9, sym: 'M6', name: 'Major 6th', to: 'A', midi: 69, kind: 'major' },
            { semi: 10, sym: 'm7', name: 'Minor 7th', to: 'B♭', midi: 70, kind: 'minor' },
            { semi: 11, sym: 'M7', name: 'Major 7th', to: 'B', midi: 71, kind: 'major' },
            { semi: 12, sym: 'P8', name: 'Octave', to: 'C5', midi: 72, kind: 'perfect' },
          ].map((row) => {
            const color =
              row.kind === 'major'
                ? 'border-sky-500/35 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200'
                : row.kind === 'minor'
                  ? 'border-violet-500/35 bg-violet-500/10 hover:bg-violet-500/20 text-violet-200'
                  : row.kind === 'perfect'
                    ? 'border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200'
                    : 'border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200';
            return (
              <button
                key={row.sym}
                type="button"
                onClick={async () => {
                  await pianoAudio.unlock();
                  pianoAudio.playArpeggio([60, row.midi], 0.34, '2n');
                }}
                className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${color}`}
              >
                <div className="flex w-full items-baseline justify-between">
                  <span className="font-mono text-sm font-bold">{row.sym}</span>
                  <span className="font-mono text-[10px] opacity-80">{row.semi} semi</span>
                </div>
                <span className="mt-0.5 text-[11px] font-medium text-zinc-100">{row.name}</span>
                <span className="text-[10px] text-zinc-400">
                  <Note>C</Note> → <Note>{row.to}</Note>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function IntervalEarLesson() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-400">
          Chapter 3 · Intervals, Scales &amp; Keys
        </div>
        <h2 className="mt-0.5 text-base font-bold text-zinc-50">
          7. Interval Ear Training &amp; Song Cues
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
          The fastest way to recognize intervals by ear (without perfect pitch!) is to pair each
          distance with the opening two notes of a song you already know. Click{' '}
          <strong>Melodic</strong> to hear notes one-by-one, or <strong>Together</strong> to hear
          their blended harmonic sound.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {INTERVAL_CARDS.map((iv) => (
          <div
            key={iv.name}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-zinc-100">{iv.name}</h3>
                <div className="font-mono text-xs text-violet-300">
                  {iv.semitones} {iv.semitones === 1 ? 'semitone' : 'semitones'} ·{' '}
                  {iv.notes.join(' → ')}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    await pianoAudio.unlock();
                    pianoAudio.playArpeggio(iv.midis, 0.42, '2n');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-500/15 px-2.5 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Melodic
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await pianoAudio.unlock();
                    pianoAudio.playChord(iv.midis, '2n', 0.8);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-indigo-400"
                >
                  <Volume2 className="h-3 w-3 text-indigo-400" />
                  Together
                </button>
              </div>
            </div>

            <StaffDisplay
              clef="treble"
              events={[
                { notes: [iv.notes[0]], duration: 'h' },
                { notes: [iv.notes[1]], duration: 'h' },
              ]}
            />

            <div className="space-y-0.5 text-xs">
              <div className="text-zinc-300">
                <strong className="text-zinc-100">Sound:</strong> {iv.vibe}
              </div>
              <div className="text-zinc-400">
                <strong className="text-emerald-300">Song cue:</strong> {iv.cue}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MajorMinorScalesLesson() {
  const [selectedScaleMode, setSelectedScaleMode] = useState<ScaleMode>('major');
  const [selectedScaleId, setSelectedScaleId] = useState<string>('C');

  const handleSelectScaleMode = (mode: ScaleMode) => {
    setSelectedScaleMode(mode);
    setSelectedScaleId(mode === 'major' ? 'C' : 'Am');
  };

  const modeOptions = SCALE_EXPLORER_OPTIONS[selectedScaleMode];
  const activeScale = modeOptions.find((s) => s.id === selectedScaleId) ?? modeOptions[0];
  const activeSteps = selectedScaleMode === 'major' ? MAJOR_SCALE_STEPS : MINOR_SCALE_STEPS;

  const scaleHighlights: Record<number, PianoHighlight> = {};
  activeScale.midis.forEach((midi, idx) => {
    const disp = activeScale.display[idx];
    const isSharp = disp.includes('♯');
    const isFlat = disp.includes('♭');
    scaleHighlights[midi] = {
      badge: String(idx + 1),
      label: disp,
      tone: idx === 0 || idx === 7 ? 'root' : isSharp ? 'sharp' : isFlat ? 'flat' : 'scale',
    };
  });

  return (
    <div className="space-y-5">
      {/* Intro */}
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-400">
          Chapter 3 · Intervals, Scales &amp; Keys
        </div>
        <h2 className="mt-0.5 text-base font-bold text-zinc-50">8. Major &amp; Minor Scales</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
          A <strong>Scale</strong> is a 7-note musical alphabet built by climbing a fixed pattern of{' '}
          <strong>Whole steps</strong> and <strong>Half steps</strong> from a starting
          &ldquo;home&rdquo; note. Every <strong className="text-sky-300">Major Scale</strong>{' '}
          (bright &amp; sunny) and every{' '}
          <strong className="text-violet-300">Natural Minor Scale</strong> (dark &amp; emotional)
          follows its own 7-step recipe—and each note gets a number from <strong>1 to 7</strong>{' '}
          (its <em>scale degree</em>), which unlocks chords and Roman numerals in Chapter 4!
        </p>
      </div>

      {/* Interactive Visual Scale Recipe + Piano Keyboard */}
      <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
        {/* Prominent Major / Natural Minor Switch + Compact W/H Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-3.5">
          <div className="inline-flex rounded-xl border border-zinc-700/80 bg-zinc-950 p-1 shadow-inner">
            <button
              type="button"
              onClick={() => handleSelectScaleMode('major')}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                selectedScaleMode === 'major'
                  ? 'bg-sky-500/25 text-sky-100 ring-1 ring-sky-400/60 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Major Scale <span className="font-normal opacity-80">(Bright)</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectScaleMode('minor')}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                selectedScaleMode === 'minor'
                  ? 'bg-violet-500/25 text-violet-100 ring-1 ring-violet-400/60 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Natural Minor <span className="font-normal opacity-80">(Moody)</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-sky-500 text-[10px] font-black text-zinc-950">
                W
              </span>
              Whole = 2 keys (skip 1)
            </span>
            <span className="text-zinc-700">·</span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-amber-400 text-[10px] font-black text-zinc-950">
                H
              </span>
              Half = 1 key (neighbor)
            </span>
          </div>
        </div>

        {/* Scale Key Picker + Hear Scale */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {modeOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedScaleId(opt.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  activeScale.id === opt.id
                    ? selectedScaleMode === 'major'
                      ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                      : 'border-violet-400 bg-violet-500/20 text-violet-100'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void playMelody([...activeScale.notes], 120)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
          >
            <Play className="h-3 w-3 fill-current" />
            Hear Scale
          </button>
        </div>

        {/* Compact High-Contrast Step Diagram (4×2 on narrow panes, 1 row on desktop) */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/75 p-2.5 sm:p-3.5">
          <div className="grid grid-cols-4 gap-x-1 gap-y-2 md:flex md:w-full md:items-center md:justify-between md:gap-1">
            {activeScale.display.map((noteLabel, idx) => {
              const step = activeSteps[idx];
              const isRoot = idx === 0 || idx === 7;
              const isSharp = noteLabel.includes('♯');
              const isFlat = noteLabel.includes('♭');
              return (
                <div
                  key={`${noteLabel}-${idx}`}
                  className={`flex min-w-0 items-center gap-1 ${step ? 'md:flex-1' : 'md:shrink-0'}`}
                >
                  <button
                    type="button"
                    onClick={() => void playSinglePitch(activeScale.notes[idx])}
                    className={`flex min-w-0 flex-1 flex-col items-center rounded-lg border px-1 py-1.5 transition md:min-w-10 md:px-2 ${
                      isRoot
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                        : isSharp
                          ? 'border-sky-400/60 bg-sky-500/20'
                          : isFlat
                            ? 'border-amber-400/60 bg-amber-500/20'
                            : 'border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-indigo-400'
                    }`}
                  >
                    <span className="font-mono text-[9px] leading-none text-zinc-400">
                      #{idx + 1}
                    </span>
                    <span className="mt-0.5 font-sans text-xs font-extrabold sm:text-sm">
                      <Note>{noteLabel}</Note>
                    </span>
                  </button>

                  {step && (
                    <span
                      title={step === 'W' ? 'Whole Step (2 keys)' : 'Half Step (1 key)'}
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-sans text-[11px] font-black shadow-sm xl:h-7 xl:w-7 xl:text-xs ${
                        step === 'W'
                          ? 'border-sky-400/70 bg-sky-500/25 text-sky-200'
                          : 'border-amber-400/80 bg-amber-400 text-zinc-950'
                      }`}
                    >
                      {step}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Accompanied Interactive Piano Keyboard */}
        <div className="space-y-2">
          <LessonPianoDiagram highlights={scaleHighlights} />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="leading-relaxed text-zinc-300">{activeScale.noteSummary}</p>
            <span className="shrink-0 text-[11px] text-zinc-500">
              Click any key on the piano to hear it
            </span>
          </div>
        </div>

        {/* Quick Side-by-Side Comparison: Major vs. Natural Minor */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-500/30 bg-violet-500/5 px-4 py-3 text-xs">
          <div className="space-y-0.5">
            <div className="font-bold text-violet-200">Major vs. Natural Minor at a Glance</div>
            <p className="text-zinc-300">
              Major puts its Half Steps at <strong>3→4</strong> and <strong>7→8</strong> (bright);
              Natural Minor shifts them earlier to <strong>2→3</strong> and <strong>5→6</strong>
              —lowering notes <strong>3, 6, and 7</strong> by a half step for a darker sound.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                void playMelody(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], 130)
              }
              className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
            >
              <Play className="h-3 w-3 fill-current" />
              Hear C Major
            </button>
            <button
              type="button"
              onClick={() =>
                void playMelody(['C4', 'D4', 'Eb4', 'F4', 'G4', 'Ab4', 'Bb4', 'C5'], 130)
              }
              className="inline-flex items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-500/15 px-2.5 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
            >
              <Play className="h-3 w-3 fill-current" />
              Hear C Minor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function KeySignaturesLesson() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-400">
          Chapter 3 · Intervals, Scales &amp; Keys
        </div>
        <h2 className="mt-0.5 text-base font-bold text-zinc-50">
          9. Key Signatures &amp; Relative Minor
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
          When a piece of music is &ldquo;in the <strong>key of D Major</strong>,&rdquo; it means
          two things: (1) <Note>D</Note> feels like musical &ldquo;home,&rdquo; and (2) the song
          draws its notes from the <strong>D Major scale</strong>, where every <Note>F</Note> is{' '}
          <Note>F♯</Note> and every <Note>C</Note> is <Note>C♯</Note>. Writing a <Note>♯</Note>{' '}
          symbol in front of every <Note>F</Note> and <Note>C</Note> would clutter the page—so
          composers group those sharps or flats <strong>once right after the clef</strong> as a{' '}
          <strong className="text-indigo-200">Key Signature</strong>.
        </p>
      </div>

      {/* 1. Before vs After + 3 Golden Rules + Order of Sharps & Flats */}
      <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
        <h3 className="text-sm font-bold text-indigo-300">
          1. How Key Signatures Work &amp; The Fixed Order of Sharps/Flats
        </h3>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-zinc-200">Without a Key Signature (Cluttered)</span>
              <span className="text-[11px] text-zinc-400">
                Must write <Note>♯</Note> on every <Note>F</Note> and <Note>C</Note>
              </span>
            </div>
            <StaffDisplay
              clef="treble"
              events={['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'].map((n) => ({
                notes: [n],
                duration: 'q',
              }))}
              caption="Accidentals repeated inside the music every time"
            />
          </div>

          <div className="space-y-2 rounded-xl border border-emerald-500/35 bg-zinc-950/70 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-emerald-300">
                With D Major Key Signature (Clean!)
              </span>
              <button
                type="button"
                onClick={() =>
                  void playMelody(['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'], 120)
                }
                className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
              >
                <Play className="h-2.5 w-2.5 fill-current" />
                Hear D Major
              </button>
            </div>
            <StaffDisplay
              clef="treble"
              keySignature="D"
              events={['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'].map((n) => ({
                notes: [n],
                duration: 'q',
              }))}
              caption="F♯ and C♯ declared once at the start → applies to ALL F's & C's automatically!"
            />
          </div>
        </div>

        {/* 3 Golden Rules */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/65 p-3.5 text-xs">
            <div className="font-bold text-sky-300">Rule 1: Works in EVERY Octave</div>
            <p className="mt-1 leading-relaxed text-zinc-400">
              Even though the <Note>♯</Note> sits on the top <Note>F</Note> line (<Note>F5</Note>),
              it automatically sharpens every <Note>F</Note> on the staff (low <Note>F4</Note>, high{' '}
              <Note>F5</Note>, etc.) unless cancelled by a natural sign (<Note>♮</Note>).
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/65 p-3.5 text-xs">
            <div className="font-bold text-amber-300">Rule 2: Never Mixed</div>
            <p className="mt-1 leading-relaxed text-zinc-400">
              A standard key signature contains <strong>only sharps</strong>,{' '}
              <strong>only flats</strong>, or <strong>nothing</strong> (C Major)—never both at the
              same time.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/65 p-3.5 text-xs">
            <div className="font-bold text-emerald-300">Rule 3: Always One Fixed Order</div>
            <p className="mt-1 leading-relaxed text-zinc-400">
              Sharps and flats are <em>never</em> random. They are added in one exact, predictable
              order every single time—so counting them tells you which exact notes are changed!
            </p>
          </div>
        </div>

        {/* Fixed Order of Sharps & Flats */}
        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-zinc-100">
              Why Do Musicians Memorize the Order of Sharps &amp; Flats?
            </div>
            <p className="text-xs leading-relaxed text-zinc-300">
              On real sheet music, the <Note>♯</Note> and <Note>♭</Note> symbols at the start of the
              staff are tiny and packed tightly together. Instead of squinting at which line each
              symbol sits on, <strong>you just count how many symbols there are!</strong> Because
              music <strong>always</strong> adds sharps (and flats) in one strict order, the{' '}
              <strong>first letter of each word</strong> in the two memory sentences below instantly
              tells you <em>which notes</em> are altered:
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {/* Sharps Order */}
            <div className="space-y-2.5 rounded-xl border border-sky-500/30 bg-sky-500/5 p-4">
              <div className="text-xs font-bold text-sky-300">
                Order of Sharps (♯) — Take the First Letter of Each Word
              </div>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                {[
                  { note: 'F♯', first: 'F', rest: 'ather' },
                  { note: 'C♯', first: 'C', rest: 'harles' },
                  { note: 'G♯', first: 'G', rest: 'oes' },
                  { note: 'D♯', first: 'D', rest: 'own' },
                  { note: 'A♯', first: 'A', rest: 'nd' },
                  { note: 'E♯', first: 'E', rest: 'nds' },
                  { note: 'B♯', first: 'B', rest: 'attle' },
                ].map((item, i) => (
                  <div
                    key={item.note}
                    className="flex flex-col items-center rounded-lg border border-sky-500/35 bg-zinc-950 px-1 py-2 text-center"
                  >
                    <span className="font-mono text-[9px] text-zinc-500">#{i + 1}</span>
                    <span className="text-xs font-extrabold">
                      <Note>{item.note}</Note>
                    </span>
                    <span className="mt-1 text-[10px] leading-tight text-zinc-400">
                      <strong className="text-sky-300 underline decoration-sky-400/60">
                        {item.first}
                      </strong>
                      {item.rest}
                    </span>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 py-2 text-[11px] leading-relaxed text-zinc-300">
                <strong className="text-sky-200">How to use it:</strong> Count 3 sharps at the
                start? Say the first 3 words (<strong>F</strong>ather <strong>C</strong>harles{' '}
                <strong>G</strong>oes) → the 3 sharp notes are automatically <Note>F♯</Note>,{' '}
                <Note>C♯</Note>, <Note>G♯</Note>!
              </div>
            </div>

            {/* Flats Order */}
            <div className="space-y-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
              <div className="text-xs font-bold text-amber-300">
                Order of Flats (♭) — The Exact Same Sentence Backwards!
              </div>
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                {[
                  { note: 'B♭', first: 'B', rest: 'attle' },
                  { note: 'E♭', first: 'E', rest: 'nds' },
                  { note: 'A♭', first: 'A', rest: 'nd' },
                  { note: 'D♭', first: 'D', rest: 'own' },
                  { note: 'G♭', first: 'G', rest: 'oes' },
                  { note: 'C♭', first: 'C', rest: "harles's" },
                  { note: 'F♭', first: 'F', rest: 'ather' },
                ].map((item, i) => (
                  <div
                    key={item.note}
                    className="flex flex-col items-center rounded-lg border border-amber-500/35 bg-zinc-950 px-1 py-2 text-center"
                  >
                    <span className="font-mono text-[9px] text-zinc-500">#{i + 1}</span>
                    <span className="text-xs font-extrabold">
                      <Note>{item.note}</Note>
                    </span>
                    <span className="mt-1 text-[10px] leading-tight text-zinc-400">
                      <strong className="text-amber-300 underline decoration-amber-400/60">
                        {item.first}
                      </strong>
                      {item.rest}
                    </span>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 py-2 text-[11px] leading-relaxed text-zinc-300">
                <strong className="text-amber-200">How to use it:</strong> Notice the first 4
                letters even spell <strong className="text-amber-200">B–E–A–D</strong>! Count 2
                flats? Say the first 2 words (<strong>B</strong>attle <strong>E</strong>nds) →
                always <Note>B♭</Note>, <Note>E♭</Note>!
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Reading a Key Signature: Sharp Keys, Flat Keys & Relative Minor */}
      <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
        <div className="space-y-1.5">
          <h3 className="text-sm font-bold text-zinc-100">
            2. Reading a Key Signature: 3 Fast Visual Tricks
          </h3>
          <p className="text-xs leading-relaxed text-zinc-300">
            Open sheet music and see sharps or flats right after the clef? Use these three visual
            tricks to instantly name the key (and <strong>0 sharps/flats is always C Major / A Minor</strong>):
          </p>
        </div>

        {/* Trick A: Sharp Keys */}
        <div className="space-y-3 rounded-xl border border-sky-500/30 bg-sky-500/5 p-4">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-sky-300">
              Trick A · Sharp Keys (♯): Find the Last Sharp → Go Up 1 Half Step
            </h4>
            <p className="text-xs leading-relaxed text-zinc-300">
              Look at the <strong>rightmost (last) sharp</strong>, then move{' '}
              <strong>1 key to the right on the piano</strong> (up 1 half step). Because the newest
              sharp is always note <strong>#7</strong>, one half step above it is always the home
              note (<strong>#1</strong>)!
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
            {[
              {
                keySig: 'G',
                count: '1 Sharp',
                sharps: ['F♯'],
                result: 'G Major',
                stepExplain: 'F♯ + 1 half step → G',
              },
              {
                keySig: 'D',
                count: '2 Sharps',
                sharps: ['F♯', 'C♯'],
                result: 'D Major',
                stepExplain: 'C♯ + 1 half step → D',
              },
              {
                keySig: 'A',
                count: '3 Sharps',
                sharps: ['F♯', 'C♯', 'G♯'],
                result: 'A Major',
                stepExplain: 'G♯ + 1 half step → A',
              },
            ].map((ex) => (
              <div
                key={ex.result}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-zinc-400">{ex.count}</span>
                  <span className="rounded-md bg-sky-500/20 px-2 py-0.5 font-bold text-sky-200">
                    = {ex.result}
                  </span>
                </div>

                <StaffDisplay clef="treble" compact keySignature={ex.keySig} events={[]} />

                <div className="space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[11px] text-zinc-400">①</span>
                    {ex.sharps.map((sh, i) => {
                      const isLast = i === ex.sharps.length - 1;
                      return (
                        <span
                          key={sh}
                          className={`rounded border px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                            isLast
                              ? 'border-sky-400 bg-sky-500/25 text-sky-100'
                              : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                          }`}
                        >
                          {sh}
                        </span>
                      );
                    })}
                    <span className="text-[10px] text-sky-300">(last)</span>
                  </div>
                  <div className="rounded-lg border border-sky-500/25 bg-sky-500/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-sky-200">
                    ② {ex.stepExplain}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Trick B: Flat Keys */}
        <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-amber-300">
              Trick B · Flat Keys (♭): Just Read the Second-to-Last Flat!
            </h4>
            <p className="text-xs leading-relaxed text-zinc-300">
              For <strong>2 or more flats</strong>, the <strong>second-to-last flat</strong>{' '}
              <em>literally is</em> the Major key name! The only special case to memorize is{' '}
              <strong>1 flat (<Note>B♭</Note>) = F Major</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
            {[
              {
                keySig: 'F',
                count: '1 Flat',
                flats: ['B♭'],
                targetIdx: -1,
                result: 'F Major',
                stepExplain: '1 flat → memorize F Major',
              },
              {
                keySig: 'Bb',
                count: '2 Flats',
                flats: ['B♭', 'E♭'],
                targetIdx: 0,
                result: 'B♭ Major',
                stepExplain: '2nd-to-last is B♭ → B♭ Major',
              },
              {
                keySig: 'Eb',
                count: '3 Flats',
                flats: ['B♭', 'E♭', 'A♭'],
                targetIdx: 1,
                result: 'E♭ Major',
                stepExplain: '2nd-to-last is E♭ → E♭ Major',
              },
            ].map((ex) => (
              <div
                key={ex.result}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-zinc-400">{ex.count}</span>
                  <span className="rounded-md bg-amber-500/20 px-2 py-0.5 font-bold text-amber-200">
                    = {ex.result}
                  </span>
                </div>

                <StaffDisplay clef="treble" compact keySignature={ex.keySig} events={[]} />

                <div className="space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[11px] text-zinc-400">①</span>
                    {ex.flats.map((fl, i) => {
                      const isTarget = i === ex.targetIdx;
                      return (
                        <span
                          key={fl}
                          className={`rounded border px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                            isTarget
                              ? 'border-amber-400 bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/50'
                              : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                          }`}
                        >
                          {fl}
                        </span>
                      );
                    })}
                    {ex.targetIdx >= 0 && (
                      <span className="text-[10px] text-amber-300">(2nd-to-last)</span>
                    )}
                  </div>
                  <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-200">
                    ② {ex.stepExplain}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Trick C: Relative Minor */}
        <div className="space-y-3 rounded-xl border border-violet-500/30 bg-violet-500/5 p-4">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-violet-300">
              Trick C · Relative Minor: Every Key Signature Belongs to Two Keys!
            </h4>
            <p className="text-xs leading-relaxed text-zinc-300">
              Every Major key shares its <em>exact same notes and key signature</em> with a{' '}
              <strong className="text-violet-200">Relative Minor</strong> key. Find it by going to{' '}
              <strong>scale note #6</strong> (or <strong>3 semitones down</strong> from the Major
              root—which is also why chord <strong className="font-serif text-violet-200">vi</strong>{' '}
              in Chapter 4 is always minor!):
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              {
                sig: '0♯ / 0♭',
                major: 'C Major',
                minor: 'A Minor',
                majorNotes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
                minorNotes: ['A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5'],
              },
              {
                sig: '1♯ (F♯)',
                major: 'G Major',
                minor: 'E Minor',
                majorNotes: ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'],
                minorNotes: ['E4', 'F#4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5'],
              },
              {
                sig: '1♭ (B♭)',
                major: 'F Major',
                minor: 'D Minor',
                majorNotes: ['F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5'],
                minorNotes: ['D4', 'E4', 'F4', 'G4', 'A4', 'Bb4', 'C5', 'D5'],
              },
              {
                sig: '2♯ (F♯, C♯)',
                major: 'D Major',
                minor: 'B Minor',
                majorNotes: ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'],
                minorNotes: ['B3', 'C#4', 'D4', 'E4', 'F#4', 'G4', 'A4', 'B4'],
              },
            ].map((pair) => (
              <div
                key={pair.major}
                className="flex flex-col justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <div>
                    <span className="text-sky-200">{pair.major}</span>{' '}
                    <span className="text-zinc-500">↔</span>{' '}
                    <span className="text-violet-200">{pair.minor}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-zinc-400">
                    <Note>{pair.sig}</Note>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => void playMelody(pair.majorNotes, 132)}
                    className="inline-flex items-center justify-center gap-1 rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-1 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/20"
                  >
                    <Play className="h-2.5 w-2.5 fill-current" />
                    Hear Major
                  </button>
                  <button
                    type="button"
                    onClick={() => void playMelody(pair.minorNotes, 132)}
                    className="inline-flex items-center justify-center gap-1 rounded-md border border-violet-500/35 bg-violet-500/10 px-2 py-1 text-[10px] font-semibold text-violet-200 hover:bg-violet-500/20"
                  >
                    <Play className="h-2.5 w-2.5 fill-current" />
                    Hear Minor
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Visual Gallery: The 7 Most Common Key Signatures */}
      <div className="space-y-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
        <h3 className="text-sm font-bold text-zinc-100">
          3. Visual Gallery: The 7 Most Common Key Signatures (Major &amp; Relative Minor)
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[
            {
              key: 'C',
              title: 'C Major / A minor',
              sub: '0 sharps / flats',
              hasAcc: false,
              notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
            },
            {
              key: 'G',
              title: 'G Major / E minor',
              sub: '1♯ · F♯',
              hasAcc: true,
              notes: ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'],
            },
            {
              key: 'D',
              title: 'D Major / B minor',
              sub: '2♯ · F♯, C♯',
              hasAcc: true,
              notes: ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'],
            },
            {
              key: 'A',
              title: 'A Major / F♯ minor',
              sub: '3♯ · F♯, C♯, G♯',
              hasAcc: true,
              notes: ['A3', 'B3', 'C#4', 'D4', 'E4', 'F#4', 'G#4', 'A4'],
            },
            {
              key: 'F',
              title: 'F Major / D minor',
              sub: '1♭ · B♭',
              hasAcc: true,
              notes: ['F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5'],
            },
            {
              key: 'Bb',
              title: 'B♭ Major / G minor',
              sub: '2♭ · B♭, E♭',
              hasAcc: true,
              notes: ['Bb3', 'C4', 'D4', 'Eb4', 'F4', 'G4', 'A4', 'Bb4'],
            },
            {
              key: 'Eb',
              title: 'E♭ Major / C minor',
              sub: '3♭ · B♭, E♭, A♭',
              hasAcc: true,
              notes: ['Eb4', 'F4', 'G4', 'Ab4', 'Bb4', 'C5', 'D5', 'Eb5'],
            },
          ].map((ks) => (
            <div
              key={ks.key}
              className="flex flex-col justify-between gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-zinc-100">
                    <Note>{ks.title}</Note>
                  </div>
                  <div className="text-[11px] font-semibold text-zinc-400">
                    {ks.hasAcc ? <Note>{ks.sub}</Note> : ks.sub}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void playMelody(ks.notes, 132)}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] font-semibold text-zinc-200 hover:border-indigo-400"
                >
                  <Play className="h-2.5 w-2.5 fill-current text-indigo-400" />
                  Scale
                </button>
              </div>
              <StaffDisplay clef="treble" compact keySignature={ks.key} events={[]} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
