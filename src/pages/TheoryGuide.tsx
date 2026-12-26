import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Compass,
  Headphones,
  KeyRound,
  Layers,
  Music,
  Play,
  Sliders,
  Square,
  Volume2,
} from 'lucide-react';
import { Midi } from 'tonal';
import { StaffDisplay } from '../components/StaffDisplay';
import type { RhythmEvent } from '../db/types';
import { pianoAudio } from '../engine/audio';

export interface TheoryGuideProps {
  hasActiveSession?: boolean;
  onReturnToSession?: () => void;
}

type LessonId =
  | 'basics'
  | 'staff'
  | 'rhythm'
  | 'accidentals'
  | 'intervals'
  | 'scales'
  | 'chords';

const LESSONS: ReadonlyArray<{
  id: LessonId;
  step: number;
  label: string;
  icon: typeof Music;
}> = [
  { id: 'basics', step: 1, label: 'Start Here: Basics', icon: Compass },
  { id: 'staff', step: 2, label: 'Staff & Clefs', icon: Music },
  { id: 'rhythm', step: 3, label: 'Notes, Rests & Rhythm', icon: Clock },
  { id: 'accidentals', step: 4, label: 'Sharps & Flats', icon: Sliders },
  { id: 'intervals', step: 5, label: 'Intervals & Ear', icon: Headphones },
  { id: 'scales', step: 6, label: 'Scales & Key Signatures', icon: KeyRound },
  { id: 'chords', step: 7, label: 'Chords & Progressions', icon: Layers },
];

const SINGLE_NOTE_SYMBOLS: ReadonlyArray<{
  name: string;
  beats: string;
  looksLike: string;
  events: RhythmEvent[];
  audioSteps: Array<{ midis: number[]; beats: number }>;
  playLabel: string;
}> = [
  {
    name: 'Whole Note',
    beats: '4 beats',
    looksLike: 'A hollow (open) oval notehead with no stem. Hold it for an entire 4/4 measure.',
    events: [{ notes: ['G4'], duration: 'w' }],
    audioSteps: [{ midis: [67], beats: 4 }],
    playLabel: 'Hear Whole Note (4 beats)',
  },
  {
    name: 'Half Note',
    beats: '2 beats',
    looksLike: 'A hollow (open) notehead with a vertical stem. Half as long as a whole note.',
    events: [{ notes: ['G4'], duration: 'h' }],
    audioSteps: [{ midis: [67], beats: 2 }],
    playLabel: 'Hear Half Note (2 beats)',
  },
  {
    name: 'Quarter Note',
    beats: '1 beat',
    looksLike: 'A solid (filled-in) notehead with a stem and no flag. Equals 1 steady beat in 4/4.',
    events: [{ notes: ['G4'], duration: 'q' }],
    audioSteps: [{ midis: [67], beats: 1 }],
    playLabel: 'Hear Quarter Note (1 beat)',
  },
  {
    name: 'Eighth Note',
    beats: '½ beat',
    looksLike:
      'A solid notehead, stem, and 1 curved flag. Two eighth notes fit into a single beat (counted "1-and").',
    events: [{ notes: ['G4'], duration: '8' }],
    audioSteps: [
      { midis: [67], beats: 0.5 },
      { midis: [67], beats: 0.5 },
    ],
    playLabel: 'Hear 2 Eighth Notes (1 beat)',
  },
];

const SINGLE_REST_SYMBOLS: ReadonlyArray<{
  name: string;
  beats: string;
  looksLike: string;
  memoryTrick: string;
  events: RhythmEvent[];
}> = [
  {
    name: 'Whole Rest',
    beats: '4 beats of silence',
    looksLike: 'A dark rectangle hanging DOWN underneath the 4th line.',
    memoryTrick: 'Think "Whole = Hole" — it drops down into the ground.',
    events: [{ notes: [], duration: 'wr' }],
  },
  {
    name: 'Half Rest',
    beats: '2 beats of silence',
    looksLike: 'A dark rectangle sitting ON TOP of the 3rd (middle) line.',
    memoryTrick: 'Think "Half = Hat" — it sits upright like a top hat.',
    events: [{ notes: [], duration: 'hr' }],
  },
  {
    name: 'Quarter Rest',
    beats: '1 beat of silence',
    looksLike: 'A vertical squiggly lightning-bolt symbol centered on the staff.',
    memoryTrick: 'One quick silent beat, matching one Quarter Note.',
    events: [{ notes: [], duration: 'qr' }],
  },
  {
    name: 'Eighth Rest',
    beats: '½ beat of silence',
    looksLike: 'A slanted line with a single curved flag on the left.',
    memoryTrick: 'Has 1 flag — just like an Eighth Note!',
    events: [{ notes: [], duration: '8r' }],
  },
];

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

const ONE_OCTAVE_WHITE_KEYS = [
  { note: 'C4', label: 'C', hint: 'Left of 2 blacks' },
  { note: 'D4', label: 'D', hint: 'Between 2 blacks' },
  { note: 'E4', label: 'E', hint: 'Right of 2 blacks' },
  { note: 'F4', label: 'F', hint: 'Left of 3 blacks' },
  { note: 'G4', label: 'G', hint: '' },
  { note: 'A4', label: 'A', hint: '' },
  { note: 'B4', label: 'B', hint: 'Right of 3 blacks' },
];

const ONE_OCTAVE_BLACK_KEYS = [
  { note: 'C#4', label: 'C#/Db', leftPct: (1 / 7) * 100 - 4.4 },
  { note: 'D#4', label: 'D#/Eb', leftPct: (2 / 7) * 100 - 4.4 },
  { note: 'F#4', label: 'F#/Gb', leftPct: (4 / 7) * 100 - 4.4 },
  { note: 'G#4', label: 'G#/Ab', leftPct: (5 / 7) * 100 - 4.4 },
  { note: 'A#4', label: 'A#/Bb', leftPct: (6 / 7) * 100 - 4.4 },
];

async function playSinglePitch(noteName: string) {
  await pianoAudio.unlock();
  const midi = Midi.toMidi(noteName);
  if (midi !== null) {
    pianoAudio.playChord([midi], '2n', 0.8);
  }
}

async function playMelody(noteNames: string[], bpm = 104) {
  await pianoAudio.unlock();
  const events = noteNames
    .map((n) => Midi.toMidi(n))
    .filter((m): m is number => m !== null)
    .map((m) => ({ midis: [m], beats: 1 }));
  pianoAudio.playRhythmEvents(events, bpm);
}

export function TheoryGuide({ hasActiveSession, onReturnToSession }: TheoryGuideProps) {
  const [lesson, setLesson] = useState<LessonId>('basics');

  // Stop any playing melody when switching lessons or leaving the Theory Guide
  useEffect(() => {
    pianoAudio.stopScheduledPlayback();
    return () => {
      pianoAudio.stopScheduledPlayback();
    };
  }, [lesson]);

  const currentIdx = LESSONS.findIndex((l) => l.id === lesson);
  const prevLesson = currentIdx > 0 ? LESSONS[currentIdx - 1] : null;
  const nextLesson = currentIdx < LESSONS.length - 1 ? LESSONS[currentIdx + 1] : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Lesson Stepper Header */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {LESSONS.map((item) => {
            const Icon = item.icon;
            const active = lesson === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setLesson(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-indigo-500/60 bg-indigo-500/20 text-indigo-100'
                    : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                <span
                  className={`inline-flex h-4 w-4 items-center justify-center rounded-full font-mono text-[10px] ${
                    active ? 'bg-indigo-500 text-white' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {item.step}
                </span>
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => pianoAudio.stopScheduledPlayback()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
          >
            <Square className="h-3 w-3 fill-current" />
            Stop Demo
          </button>

          {hasActiveSession && onReturnToSession && (
            <button
              type="button"
              onClick={onReturnToSession}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Resume Study
            </button>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* LESSON 1: START HERE — ABSOLUTE BASICS                                */}
      {/* ===================================================================== */}
      {lesson === 'basics' && (
        <div className="space-y-5">
          {/* Intro Banner */}
          <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-950/50 to-zinc-900/80 p-5">
            <h2 className="text-lg font-bold text-zinc-50">
              Lesson 1: What Sheet Music &amp; Piano Notes Actually Mean
            </h2>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-zinc-300">
              Never read sheet music before? Start right here. Every flashcard in this trainer boils
              down to just two questions: <strong className="text-indigo-200">which pitch</strong>{' '}
              to play (high or low), and <strong className="text-amber-200">how long</strong> to
              hold it (rhythm).
            </p>
          </div>

          {/* The 7 Musical Letters & Octaves */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-sky-300">
                  1. Only 7 Note Letters (A through G)
                </h3>
                <p className="text-xs leading-relaxed text-zinc-300">
                  Music uses just 7 letters:{' '}
                  <span className="font-mono font-bold text-zinc-100">
                    C – D – E – F – G – A – B
                  </span>
                  . After <strong>B</strong>, the pattern simply starts over at a higher{' '}
                  <strong>C</strong>. That 8-note distance from one C to the next C is called an{' '}
                  <strong className="text-indigo-300">Octave</strong>.
                </p>
                <p className="text-xs leading-relaxed text-zinc-400">
                  To tell low C from high C, we add an octave number: <code>C3</code> is lower,{' '}
                  <strong className="text-zinc-100">C4 is Middle C</strong> (the center of the
                  piano), and <code>C5</code> is one octave higher.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-3">
                <button
                  type="button"
                  onClick={() => void playMelody(['C3', 'C4', 'C5'], 84)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Hear Octaves (C3 → C4 → C5)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void playMelody(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], 126)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-indigo-400"
                >
                  <Play className="h-3 w-3 fill-current text-indigo-400" />
                  Hear Scale (C4 → C5)
                </button>
              </div>
            </div>

            {/* Finding Notes on a Piano Keyboard */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-emerald-300">
                  2. How to Find Any Key on the Piano
                </h3>
                <p className="text-xs leading-relaxed text-zinc-300">
                  Black keys always come in repeating groups of <strong>2</strong> and{' '}
                  <strong>3</strong>. Use them as landmarks: <strong>C</strong> is always the white
                  key immediately to the left of the 2 black keys; <strong>F</strong> is immediately
                  left of the 3 black keys. Click any key below to hear it:
                </p>
              </div>

              {/* Interactive Mini 1-Octave Piano Diagram */}
              <div className="relative h-32 w-full select-none overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-1.5">
                <div className="relative flex h-full w-full">
                  {ONE_OCTAVE_WHITE_KEYS.map((k) => (
                    <button
                      key={k.note}
                      type="button"
                      onClick={() => void playSinglePitch(k.note)}
                      className="flex h-full flex-1 flex-col items-center justify-end rounded-b-md border-r border-b border-l border-zinc-300 bg-gradient-to-b from-white to-zinc-200 pb-2 text-zinc-800 transition hover:from-indigo-50 hover:to-indigo-100 active:from-indigo-400 active:to-indigo-500 active:text-white"
                    >
                      <span className="text-xs font-bold">{k.label}</span>
                      {k.hint && (
                        <span className="mt-0.5 hidden text-[9px] leading-tight text-zinc-500 sm:inline">
                          {k.hint}
                        </span>
                      )}
                    </button>
                  ))}

                  {ONE_OCTAVE_BLACK_KEYS.map((bk) => (
                    <button
                      key={bk.note}
                      type="button"
                      onClick={() => void playSinglePitch(bk.note)}
                      style={{ left: `${bk.leftPct}%`, width: '8.8%' }}
                      className="absolute top-0 z-10 flex h-[56%] items-end justify-center rounded-b bg-gradient-to-b from-zinc-800 to-zinc-950 pb-1.5 text-[9px] font-semibold text-zinc-300 shadow-md transition hover:from-indigo-600 hover:to-indigo-800 hover:text-white"
                    >
                      {bk.label.split('/')[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Anatomy of Sheet Music — with Visual VexFlow Symbols */}
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-bold text-zinc-100">
                3. The 4 Building Blocks of Sheet Music
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                Every piece of sheet music is built from these four visual symbols:
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Block 1: The Staff */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
                <div>
                  <div className="text-sm font-bold text-sky-300">1. The Staff</div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                    5 horizontal lines and 4 spaces. Higher on the staff = higher pitch; lower =
                    lower pitch. Extra short lines added above or below for very high/low notes are
                    called <strong>ledger lines</strong>.
                  </p>
                </div>
                <StaffDisplay
                  clef="none"
                  events={[]}
                  caption="5 lines & 4 spaces (pitch ladder)"
                />
              </div>

              {/* Block 2: The Clef */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
                <div>
                  <div className="text-sm font-bold text-indigo-300">2. The Clef</div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                    The big symbol on the far left. Think of it as a map key: it tells you which
                    exact pitches the 5 lines represent (<strong>Treble</strong> for high notes,{' '}
                    <strong>Bass</strong> for low notes).
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <StaffDisplay clef="treble" compact events={[]} caption="Treble Clef" />
                  <StaffDisplay clef="bass" compact events={[]} caption="Bass Clef" />
                </div>
              </div>

              {/* Block 3: Time Signature */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
                <div>
                  <div className="text-sm font-bold text-amber-300">3. Time Signature</div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                    Two stacked numbers placed after the clef, like{' '}
                    <strong className="font-mono text-zinc-100">4/4</strong>. The top number tells
                    you how many beats fit in each bar (measure); the bottom tells you which note
                    gets 1 beat.
                  </p>
                </div>
                <StaffDisplay
                  clef="treble"
                  timeSignature="4/4"
                  events={[]}
                  caption="4/4 Time = 4 quarter-note beats per measure"
                />
              </div>

              {/* Block 4: Notes & Rests */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-emerald-300">4. Notes &amp; Rests</div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                      A <strong>Note</strong> tells you which pitch to play and how long to hold it.
                      A <strong>Rest</strong> marks measured silence for the same duration.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void playSinglePitch('G4')}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Hear G4
                  </button>
                </div>
                <StaffDisplay
                  clef="treble"
                  events={[
                    { notes: ['G4'], duration: 'q' },
                    { notes: [], duration: 'qr' },
                  ]}
                  caption="Quarter Note (sound) + Quarter Rest (silence)"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* LESSON 2: STAFF & CLEFS                                               */}
      {/* ===================================================================== */}
      {lesson === 'staff' && (
        <div className="space-y-5">
          {/* What Is a Clef & All 3 Clef Families (G, F, and C Clef) */}
          <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-zinc-50">
                Lesson 2: What Clefs Are &amp; How to Read the Staff
              </h2>
              <p className="text-xs leading-relaxed text-zinc-300">
                By itself, a blank 5-line staff has <em>no fixed note names</em>. A{' '}
                <strong className="text-indigo-300">Clef</strong> acts like a map key: it locks{' '}
                <strong>one reference line</strong> to one exact pitch, and every other line and
                space simply counts alphabetically up or down from there. In Western music there are{' '}
                <strong>3 clef families (G, F, and C)</strong>—piano and modern sheet music use the
                first two (<strong>Treble</strong> and <strong>Bass</strong>) almost exclusively:
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* G Clef (Treble) */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-sky-500/30 bg-zinc-950/70 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-sky-300">
                      G Clef → Treble Clef
                    </div>
                    <span className="text-[11px] font-medium text-emerald-300">
                      Standard · Piano Right Hand
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void playSinglePitch('G4')}
                    className="rounded-md border border-sky-500/40 bg-sky-500/15 px-2 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                  >
                    Hear G4
                  </button>
                </div>
                <StaffDisplay
                  clef="treble"
                  compact
                  events={[{ notes: ['G4'], duration: 'w' }]}
                  caption="Spiral locks Line 2 = G4"
                />
                <p className="text-xs leading-relaxed text-zinc-400">
                  Used for higher instruments (piano right hand, vocals, guitar, violin, flute).
                </p>
              </div>

              {/* F Clef (Bass) */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-500/30 bg-zinc-950/70 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-indigo-300">
                      F Clef → Bass Clef
                    </div>
                    <span className="text-[11px] font-medium text-emerald-300">
                      Standard · Piano Left Hand
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void playSinglePitch('F3')}
                    className="rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2 py-1 text-[11px] font-semibold text-indigo-200 hover:bg-indigo-500/25"
                  >
                    Hear F3
                  </button>
                </div>
                <StaffDisplay
                  clef="bass"
                  compact
                  events={[{ notes: ['F3'], duration: 'w' }]}
                  caption="Two dots lock Line 4 = F3"
                />
                <p className="text-xs leading-relaxed text-zinc-400">
                  Used for lower instruments (piano left hand, bass guitar, cello, trombone).
                </p>
              </div>

              {/* C Clef (Alto / Tenor) */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-700/80 bg-zinc-950/70 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-amber-300">
                      C Clef → Alto / Tenor Clef
                    </div>
                    <span className="text-[11px] font-medium text-zinc-400">
                      Specialty · Orchestral Strings
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void playSinglePitch('C4')}
                    className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25"
                  >
                    Hear C4
                  </button>
                </div>
                <StaffDisplay
                  clef="alto"
                  compact
                  events={[{ notes: ['C4'], duration: 'w' }]}
                  caption="Center notch locks Middle C (C4)"
                />
                <p className="text-xs leading-relaxed text-zinc-400">
                  Yes, there really is a C Clef! Its center pointer marks Middle C—used mainly by
                  the <strong>viola</strong> (Alto) and high <strong>cello/trombone</strong> parts
                  (Tenor) so they avoid tons of ledger lines. You don&apos;t need it for piano!
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Treble Clef */}
            <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div>
                <h3 className="text-sm font-bold text-sky-300">
                  Treble Clef (G Clef — Higher Notes / Right Hand)
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  Look at the big spiral of the Treble Clef: it wraps right around the{' '}
                  <strong className="text-zinc-200">2nd line from the bottom</strong>, marking that
                  line as <strong className="text-sky-300">G4</strong>.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-200">
                    The 5 Lines: E – G – B – D – F (&ldquo;Every Good Boy Does Fine&rdquo;)
                  </span>
                  <button
                    type="button"
                    onClick={() => void playMelody(['E4', 'G4', 'B4', 'D5', 'F5'], 100)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-sky-400"
                  >
                    <Play className="h-3 w-3 fill-current text-sky-400" />
                    Hear Lines
                  </button>
                </div>
                <StaffDisplay
                  clef="treble"
                  events={[
                    { notes: ['E4'], duration: 'q' },
                    { notes: ['G4'], duration: 'q' },
                    { notes: ['B4'], duration: 'q' },
                    { notes: ['D5'], duration: 'q' },
                    { notes: ['F5'], duration: 'q' },
                  ]}
                  caption="Bottom line → Top line: E4 · G4 · B4 · D5 · F5"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-200">
                    The 4 Spaces: F – A – C – E (Spells &ldquo;FACE&rdquo;)
                  </span>
                  <button
                    type="button"
                    onClick={() => void playMelody(['F4', 'A4', 'C5', 'E5'], 100)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-sky-400"
                  >
                    <Play className="h-3 w-3 fill-current text-sky-400" />
                    Hear Spaces
                  </button>
                </div>
                <StaffDisplay
                  clef="treble"
                  events={[
                    { notes: ['F4'], duration: 'q' },
                    { notes: ['A4'], duration: 'q' },
                    { notes: ['C5'], duration: 'q' },
                    { notes: ['E5'], duration: 'q' },
                  ]}
                  caption="Bottom space → Top space: F4 · A4 · C5 · E5"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-800/80 pt-3">
                <span className="mr-1 text-[11px] text-zinc-500">Tap any note to hear:</span>
                {['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5'].map(
                  (note) => (
                    <button
                      key={note}
                      type="button"
                      onClick={() => void playSinglePitch(note)}
                      className="rounded-md border border-zinc-700/80 bg-zinc-950 px-2 py-1 font-mono text-[11px] font-medium text-zinc-200 transition hover:border-sky-400 hover:text-sky-200"
                    >
                      {note}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Bass Clef */}
            <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div>
                <h3 className="text-sm font-bold text-indigo-300">
                  Bass Clef (F Clef — Lower Notes / Left Hand)
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  The two dots on the right side of the Bass Clef sit above and below the{' '}
                  <strong className="text-zinc-200">4th line from the bottom</strong>, marking that
                  line as <strong className="text-indigo-300">F3</strong>.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-200">
                    The 5 Lines: G – B – D – F – A (&ldquo;Good Boys Do Fine Always&rdquo;)
                  </span>
                  <button
                    type="button"
                    onClick={() => void playMelody(['G2', 'B2', 'D3', 'F3', 'A3'], 100)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-indigo-400"
                  >
                    <Play className="h-3 w-3 fill-current text-indigo-400" />
                    Hear Lines
                  </button>
                </div>
                <StaffDisplay
                  clef="bass"
                  events={[
                    { notes: ['G2'], duration: 'q' },
                    { notes: ['B2'], duration: 'q' },
                    { notes: ['D3'], duration: 'q' },
                    { notes: ['F3'], duration: 'q' },
                    { notes: ['A3'], duration: 'q' },
                  ]}
                  caption="Bottom line → Top line: G2 · B2 · D3 · F3 · A3"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-200">
                    The 4 Spaces: A – C – E – G (&ldquo;All Cows Eat Grass&rdquo;)
                  </span>
                  <button
                    type="button"
                    onClick={() => void playMelody(['A2', 'C3', 'E3', 'G3'], 100)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-indigo-400"
                  >
                    <Play className="h-3 w-3 fill-current text-indigo-400" />
                    Hear Spaces
                  </button>
                </div>
                <StaffDisplay
                  clef="bass"
                  events={[
                    { notes: ['A2'], duration: 'q' },
                    { notes: ['C3'], duration: 'q' },
                    { notes: ['E3'], duration: 'q' },
                    { notes: ['G3'], duration: 'q' },
                  ]}
                  caption="Bottom space → Top space: A2 · C3 · E3 · G3"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-800/80 pt-3">
                <span className="mr-1 text-[11px] text-zinc-500">Tap any note to hear:</span>
                {['F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'].map(
                  (note) => (
                    <button
                      key={note}
                      type="button"
                      onClick={() => void playSinglePitch(note)}
                      className="rounded-md border border-zinc-700/80 bg-zinc-950 px-2 py-1 font-mono text-[11px] font-medium text-zinc-200 transition hover:border-indigo-400 hover:text-indigo-200"
                    >
                      {note}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Middle C Bridge */}
          <div className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5 md:grid-cols-3">
            <div className="space-y-2 md:col-span-1">
              <h3 className="text-sm font-bold text-emerald-300">
                Middle C (C4): One Note, Two Ways to Write It
              </h3>
              <p className="text-xs leading-relaxed text-zinc-300">
                Middle C sits on its own mini ledger line right between the two staves—just{' '}
                <strong>below</strong> the Treble Clef and just <strong>above</strong> the Bass
                Clef. Both notes on the right are the exact same key on the piano!
              </p>
              <button
                type="button"
                onClick={() => void playSinglePitch('C4')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Hear Middle C (C4)
              </button>
            </div>
            <StaffDisplay
              clef="treble"
              events={[{ notes: ['C4'], duration: 'w' }]}
              caption="Middle C (C4) in Treble Clef"
            />
            <StaffDisplay
              clef="bass"
              events={[{ notes: ['C4'], duration: 'w' }]}
              caption="The exact same C4 in Bass Clef"
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* LESSON 3: NOTE SYMBOLS, RESTS & RHYTHM                                */}
      {/* ===================================================================== */}
      {lesson === 'rhythm' && (
        <div className="space-y-6">
          {/* Beats & 4/4 Time Intro */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
            <div className="max-w-2xl space-y-1.5">
              <h2 className="text-base font-bold text-zinc-50">
                Lesson 3: What Every Note &amp; Rest Symbol Means
              </h2>
              <p className="text-xs leading-relaxed text-zinc-300">
                Music moves along a steady pulse called the <strong>beat</strong> (like a clock
                ticking &ldquo;1 – 2 – 3 – 4&rdquo;). In{' '}
                <strong className="font-mono text-amber-300">4/4 time</strong>, each measure holds{' '}
                <strong>4 beats</strong>, and one <strong>Quarter Note = 1 beat</strong>. Every
                symbol below is shown on its own so you can see exactly what it looks like and hear
                how long it lasts.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await pianoAudio.unlock();
                pianoAudio.playRhythmEvents(
                  [
                    { midis: [72], beats: 1 },
                    { midis: [67], beats: 1 },
                    { midis: [67], beats: 1 },
                    { midis: [67], beats: 1 },
                  ],
                  96
                );
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Hear 4 Steady Beats (1-2-3-4)
            </button>
          </div>

          {/* Individual Note Symbols */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-zinc-100">
              1. Note Symbols (Sound Duration in 4/4 Time)
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {SINGLE_NOTE_SYMBOLS.map((sym) => (
                <div
                  key={sym.name}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-zinc-100">
                        This is {/^[AEIOU]/i.test(sym.name) ? 'an' : 'a'}{' '}
                        <span className="text-sky-300">{sym.name}</span>
                      </div>
                      <span className="font-mono text-xs font-semibold text-amber-300">
                        {sym.beats}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await pianoAudio.unlock();
                        pianoAudio.playRhythmEvents(sym.audioSteps, 96);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      {sym.playLabel}
                    </button>
                  </div>

                  <StaffDisplay clef="treble" timeSignature="4/4" events={sym.events} />

                  <p className="text-xs leading-relaxed text-zinc-300">{sym.looksLike}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Individual Rest Symbols */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-zinc-100">
              2. Rest Symbols (Measured Silence in 4/4 Time)
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {SINGLE_REST_SYMBOLS.map((rest) => (
                <div
                  key={rest.name}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="text-sm font-bold text-zinc-100">
                      This is {/^[AEIOU]/i.test(rest.name) ? 'an' : 'a'}{' '}
                      <span className="text-violet-300">{rest.name}</span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-amber-300">
                      {rest.beats}
                    </span>
                  </div>

                  <StaffDisplay clef="treble" timeSignature="4/4" events={rest.events} />

                  <div className="space-y-1 text-xs leading-relaxed">
                    <p className="text-zinc-300">{rest.looksLike}</p>
                    <p className="text-zinc-400">
                      <strong className="text-emerald-300">Memory trick:</strong> {rest.memoryTrick}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Modifiers: Dots, Ties & Beams — Detailed Beginner Breakdown */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-4">
              <h3 className="text-sm font-bold text-zinc-100">
                3. Rhythm Modifiers: Why Dots, Ties &amp; Beams Exist
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                Our 4 basic notes only give us powers of two:{' '}
                <strong className="font-mono text-zinc-100">4, 2, 1, and ½ beats</strong>. What if a
                song needs a note held for <strong>3 beats</strong> or <strong>1.5 beats</strong>,
                or needs to hold smoothly into the next measure, or simply group fast notes so they
                are easy to read? That&apos;s what <strong>Dots</strong>, <strong>Ties</strong>, and{' '}
                <strong>Beams</strong> do.
              </p>
            </div>

            {/* A. Augmentation Dots */}
            <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="max-w-2xl space-y-1.5">
                  <h4 className="text-sm font-bold text-amber-300">
                    A. The Augmentation Dot (Adds +50% to a Note&apos;s Length)
                  </h4>
                  <p className="text-xs leading-relaxed text-zinc-300">
                    A small dot placed directly to the <strong>right</strong> of a notehead stretches
                    that note by <strong>half of its own value</strong>. Think of it as{' '}
                    <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-amber-200">
                      Original + Half of Original
                    </code>
                    . (Note: a dot <em>above or below</em> a note means play it short/staccato—only
                    a dot to the <em>right</em> adds duration!)
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await pianoAudio.unlock();
                      pianoAudio.playRhythmEvents([{ midis: [67], beats: 2 }], 96);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Plain Half (2 beats)
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await pianoAudio.unlock();
                      pianoAudio.playRhythmEvents([{ midis: [67], beats: 3 }], 96);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Dotted Half (3 beats)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-100">Dotted Half Note</span>
                    <span className="font-mono text-amber-300">2 + 1 = 3 beats</span>
                  </div>
                  <StaffDisplay
                    clef="treble"
                    timeSignature="4/4"
                    events={[{ notes: ['G4'], duration: 'h', dotted: true }]}
                    caption="Half Note (2) + half of 2 (1) = 3 beats"
                  />
                </div>

                <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-100">Dotted Quarter Note</span>
                    <span className="font-mono text-amber-300">1 + ½ = 1.5 beats</span>
                  </div>
                  <StaffDisplay
                    clef="treble"
                    timeSignature="4/4"
                    events={[{ notes: ['A4'], duration: 'q', dotted: true }]}
                    caption="Quarter Note (1) + half of 1 (½) = 1.5 beats"
                  />
                </div>
              </div>
            </div>

            {/* B. Ties & C. Beams side-by-side */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* B. Ties */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold text-emerald-300">
                    B. Ties (Glue Two Same-Pitch Notes Into One Hold)
                  </h4>
                  <p className="text-xs leading-relaxed text-zinc-300">
                    A <strong>Tie</strong> is a curved arc connecting two notes on the{' '}
                    <strong>exact same pitch</strong>. Press the key <strong>once</strong> on the
                    first note and keep holding it through the second note—do{' '}
                    <em>not</em> press it again! Ties are also how notes hold across a barline into
                    the next measure.
                  </p>
                </div>

                <StaffDisplay
                  clef="treble"
                  timeSignature="4/4"
                  events={[
                    { notes: ['C5'], duration: 'h', tiedToNext: true },
                    { notes: ['C5'], duration: 'q' },
                  ]}
                  caption="Half (2) ⌒ Quarter (1) = 3 beats held continuously (sounds just like a Dotted Half!)"
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await pianoAudio.unlock();
                      pianoAudio.playRhythmEvents([{ midis: [72], beats: 3 }], 96);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Hear Tied (1 long hold)
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await pianoAudio.unlock();
                      pianoAudio.playRhythmEvents(
                        [
                          { midis: [72], beats: 2 },
                          { midis: [72], beats: 1 },
                        ],
                        96
                      );
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-500"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Hear Untied (2 hits)
                  </button>
                </div>
              </div>

              {/* C. Beams */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold text-sky-300">
                    C. Beams (Visual Grouping — Doesn&apos;t Change Speed!)
                  </h4>
                  <p className="text-xs leading-relaxed text-zinc-300">
                    A single Eighth Note wears a curved <strong>flag</strong>. When two or more
                    eighth notes appear back-to-back, separate flags look cluttered—so notation
                    connects their stems with a flat horizontal bar called a <strong>Beam</strong>.{' '}
                    <strong>Beaming never changes the timing</strong>; it just bundles eighth notes
                    into tidy 1-beat chunks so you can read the beat at a glance.
                  </p>
                </div>

                <StaffDisplay
                  clef="treble"
                  timeSignature="4/4"
                  events={[
                    { notes: ['E4'], duration: '8' },
                    { notes: ['G4'], duration: '8' },
                    { notes: ['A4'], duration: 'q' },
                    { notes: ['G4'], duration: 'q' },
                    { notes: ['E4'], duration: 'q' },
                  ]}
                  caption='Count aloud: "1 - and" (beamed pair = 1 beat) · "2" · "3" · "4"'
                />

                <button
                  type="button"
                  onClick={async () => {
                    await pianoAudio.unlock();
                    pianoAudio.playRhythmEvents(
                      [
                        { midis: [64], beats: 0.5 },
                        { midis: [67], beats: 0.5 },
                        { midis: [69], beats: 1 },
                        { midis: [67], beats: 1 },
                        { midis: [64], beats: 1 },
                      ],
                      96
                    );
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Hear Pattern (&ldquo;1-and, 2, 3, 4&rdquo;)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* LESSON 4: SHARPS, FLATS & ACCIDENTALS                                 */}
      {/* ===================================================================== */}
      {lesson === 'accidentals' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
            <h2 className="text-base font-bold text-zinc-50">
              Lesson 4: Half Steps, Sharps (#), Flats (b) &amp; Naturals (♮)
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
              Moving to the very next piano key (white or black) is a{' '}
              <strong className="text-indigo-300">Half Step (1 semitone)</strong>. Skipping one key
              in between is a <strong className="text-sky-300">Whole Step (2 semitones)</strong>.
              Symbols called <em>accidentals</em> placed right before a notehead shift it up or down
              by one half step.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void playMelody(['E4', 'F4'], 84)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-indigo-400"
              >
                <Play className="h-3 w-3 fill-current text-indigo-400" />
                Hear Half Step (E4 → F4)
              </button>
              <button
                type="button"
                onClick={() => void playMelody(['C4', 'D4'], 84)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-sky-400"
              >
                <Play className="h-3 w-3 fill-current text-sky-400" />
                Hear Whole Step (C4 → D4)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Sharp Card */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-sky-300">Sharp Symbol ( # )</h3>
                  <p className="mt-1 text-xs text-zinc-300">
                    Raises a note by <strong>1 half step</strong> (move 1 key to the{' '}
                    <strong>right</strong> on the piano).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void playMelody(['F4', 'F#4'], 80)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Hear F4 → F#4
                </button>
              </div>
              <StaffDisplay
                clef="treble"
                events={[
                  { notes: ['F4'], duration: 'h' },
                  { notes: ['F#4'], duration: 'h' },
                ]}
                caption="F4 (natural white key) → F#4 (black key 1 step higher)"
              />
            </div>

            {/* Flat Card */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-amber-300">Flat Symbol ( b )</h3>
                  <p className="mt-1 text-xs text-zinc-300">
                    Lowers a note by <strong>1 half step</strong> (move 1 key to the{' '}
                    <strong>left</strong> on the piano).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void playMelody(['B4', 'Bb4'], 80)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Hear B4 → Bb4
                </button>
              </div>
              <StaffDisplay
                clef="treble"
                events={[
                  { notes: ['B4'], duration: 'h' },
                  { notes: ['Bb4'], duration: 'h' },
                ]}
                caption="B4 (natural white key) → Bb4 (black key 1 step lower)"
              />
            </div>
          </div>

          {/* Enharmonics & Natural Sign */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <h3 className="text-sm font-bold text-emerald-300">
                Why One Black Key Has Two Names (Enharmonics)
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                The black key between <strong>F</strong> and <strong>G</strong> is 1 step above F (
                <code>F#</code>) and also 1 step below G (<code>Gb</code>). They play the exact same
                piano key! On naming flashcards, look at <em>which line or space</em> the notehead
                sits on: if it&apos;s on the F space with a <code>#</code>, type <code>F#</code>.
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <h3 className="text-sm font-bold text-zinc-100">The Natural Symbol ( ♮ )</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                A <strong>Natural sign (♮)</strong> cancels an earlier sharp or flat and returns the
                note to its plain white-key pitch (e.g., bringing <code>F#</code> back to plain{' '}
                <code>F</code>).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* LESSON 5: INTERVALS & EAR TRAINING                                    */}
      {/* ===================================================================== */}
      {lesson === 'intervals' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
            <h2 className="text-base font-bold text-zinc-50">
              Lesson 5: Intervals &amp; Training Your Ear
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
              An <strong>interval</strong> is the distance between two pitches, counted in{' '}
              <strong>semitones</strong> (half steps). Played one after another is called a{' '}
              <strong>Melodic interval</strong>; played at the same time is a{' '}
              <strong>Harmonic interval</strong>. Click any row below to hear both.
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
      )}

      {/* ===================================================================== */}
      {/* LESSON 6: MAJOR SCALES & KEY SIGNATURES                               */}
      {/* ===================================================================== */}
      {lesson === 'scales' && (
        <div className="space-y-5">
          {/* Intro */}
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
            <h2 className="text-base font-bold text-zinc-50">
              Lesson 6: Major Scales &amp; Key Signatures
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
              A <strong>Scale</strong> is a 7-note musical alphabet built on a fixed pattern of{' '}
              <strong>Whole steps (W = 2 keys)</strong> and{' '}
              <strong>Half steps (H = 1 key)</strong>. Every <strong>Major Scale</strong> follows
              the exact same recipe:{' '}
              <code className="rounded bg-indigo-500/20 px-2 py-0.5 font-mono font-bold text-indigo-200">
                W – W – H – W – W – W – H
              </code>
              . Each note in the scale gets a number from <strong>1 to 7</strong> (its{' '}
              <em>scale degree</em>)—which is what unlocks chords and Roman numerals in Lesson 7!
            </p>
          </div>

          {/* C Major vs G Major Scale Comparison */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-500/30 bg-zinc-900/60 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-sky-300">
                    C Major Scale (0 Sharps, 0 Flats)
                  </h3>
                  <p className="mt-1 text-xs text-zinc-300">
                    Starting on <strong>C</strong> and following <code>W–W–H–W–W–W–H</code> lands
                    exclusively on white keys: <code>1:C · 2:D · 3:E · 4:F · 5:G · 6:A · 7:B</code>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void playMelody(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], 120)
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Hear C Major
                </button>
              </div>
              <StaffDisplay
                clef="treble"
                keySignature="C"
                events={['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'].map((n) => ({
                  notes: [n],
                  duration: 'q',
                }))}
                caption="1:C — 2:D — 3:E — 4:F — 5:G — 6:A — 7:B — (8:C)"
              />
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-zinc-900/60 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-emerald-300">
                    G Major Scale (Why F Becomes F#!)
                  </h3>
                  <p className="mt-1 text-xs text-zinc-300">
                    Start the exact same <code>W–W–H–W–W–W–H</code> recipe on <strong>G</strong>:
                    step 7 must be 1 half step below G, so plain <code>F</code> gets raised to{' '}
                    <strong className="text-emerald-200">F#</strong>!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void playMelody(['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'], 120)
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Hear G Major
                </button>
              </div>
              <StaffDisplay
                clef="treble"
                keySignature="G"
                events={['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'].map((n) => ({
                  notes: [n],
                  duration: 'q',
                }))}
                caption="Notice the # on the top F line at the start — every F in this key is automatically F#!"
              />
            </div>
          </div>

          {/* What Is a Key Signature + 2 Fast Tricks */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <h3 className="text-sm font-bold text-sky-300">
                Shortcut 1: Identifying Sharp Keys (#)
              </h3>
              <p className="text-xs leading-relaxed text-zinc-300">
                A <strong>Key Signature</strong> collects a scale&apos;s sharps or flats right after
                the clef so they don&apos;t have to be repeated on every note. To name any{' '}
                <strong>sharp key</strong>: look at the <strong>last (rightmost) sharp</strong> and
                go <strong>up 1 half step</strong>:
              </p>
              <ul className="space-y-1 font-mono text-xs text-zinc-200">
                <li>
                  • 1 sharp (<code>F#</code>) → up 1 half step ={' '}
                  <strong className="text-sky-300">G Major</strong>
                </li>
                <li>
                  • 2 sharps (<code>F#, C#</code>) → up from C# ={' '}
                  <strong className="text-sky-300">D Major</strong>
                </li>
                <li>
                  • 3 sharps (<code>F#, C#, G#</code>) → up from G# ={' '}
                  <strong className="text-sky-300">A Major</strong>
                </li>
              </ul>
            </div>

            <div className="space-y-2 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <h3 className="text-sm font-bold text-amber-300">
                Shortcut 2: Identifying Flat Keys (b)
              </h3>
              <p className="text-xs leading-relaxed text-zinc-300">
                To name any <strong>flat key</strong> with 2 or more flats, simply read the{' '}
                <strong>second-to-last flat</strong>! (And just memorize 1 flat ={' '}
                <strong className="text-amber-300">F Major</strong>):
              </p>
              <ul className="space-y-1 font-mono text-xs text-zinc-200">
                <li>
                  • 1 flat (<code>Bb</code>) → memorize:{' '}
                  <strong className="text-amber-300">F Major</strong>
                </li>
                <li>
                  • 2 flats (<code>Bb, Eb</code>) → 2nd-to-last is{' '}
                  <strong className="text-amber-300">Bb Major</strong>
                </li>
                <li>
                  • 3 flats (<code>Bb, Eb, Ab</code>) → 2nd-to-last is{' '}
                  <strong className="text-amber-300">Eb Major</strong>
                </li>
              </ul>
            </div>
          </div>

          {/* 7 Common Key Signatures Visual Gallery */}
          <div className="space-y-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
            <h3 className="text-sm font-bold text-zinc-100">
              The 7 Most Common Major Key Signatures
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  key: 'C',
                  title: 'C Major',
                  sub: '0 sharps/flats',
                  notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
                },
                {
                  key: 'G',
                  title: 'G Major',
                  sub: '1♯ · F#',
                  notes: ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'],
                },
                {
                  key: 'D',
                  title: 'D Major',
                  sub: '2♯ · F#, C#',
                  notes: ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'],
                },
                {
                  key: 'A',
                  title: 'A Major',
                  sub: '3♯ · F#, C#, G#',
                  notes: ['A3', 'B3', 'C#4', 'D4', 'E4', 'F#4', 'G#4', 'A4'],
                },
                {
                  key: 'F',
                  title: 'F Major',
                  sub: '1♭ · Bb',
                  notes: ['F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5'],
                },
                {
                  key: 'Bb',
                  title: 'Bb Major',
                  sub: '2♭ · Bb, Eb',
                  notes: ['Bb3', 'C4', 'D4', 'Eb4', 'F4', 'G4', 'A4', 'Bb4'],
                },
                {
                  key: 'Eb',
                  title: 'Eb Major',
                  sub: '3♭ · Bb, Eb, Ab',
                  notes: ['Eb4', 'F4', 'G4', 'Ab4', 'Bb4', 'C5', 'D5', 'Eb5'],
                },
              ].map((ks) => (
                <div
                  key={ks.key}
                  className="flex flex-col justify-between gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-zinc-100">{ks.title}</div>
                      <div className="font-mono text-[11px] text-indigo-300">{ks.sub}</div>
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
      )}

      {/* ===================================================================== */}
      {/* LESSON 7: CHORDS & ROMAN NUMERAL PROGRESSIONS                         */}
      {/* ===================================================================== */}
      {lesson === 'chords' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
            <h2 className="text-base font-bold text-zinc-50">
              Lesson 7: Building Triads &amp; Understanding Roman Numerals
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
              A <strong>Triad</strong> is a 3-note chord built by stacking every other letter on the
              staff (<strong>Root + 3rd + 5th</strong>—like <code>C – E – G</code>). Just one
              semitone on the middle note changes the entire mood from bright <strong>Major</strong>{' '}
              to moody <strong>Minor</strong>.
            </p>
          </div>

          {/* Major vs Minor Triad Side-by-Side */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-500/30 bg-zinc-900/60 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-sky-300">
                    Major Triad (Bright &amp; Happy)
                  </h3>
                  <p className="mt-1 text-xs text-zinc-300">
                    Formula: <strong>Root + 4 semitones (M3) + 3 semitones (m3)</strong>. Written
                    just as the letter: <code className="text-sky-200">C</code>,{' '}
                    <code className="text-sky-200">F</code>, <code className="text-sky-200">G</code>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await pianoAudio.unlock();
                    pianoAudio.playChord([60, 64, 67], '2n', 0.8);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Hear C Major
                </button>
              </div>
              <StaffDisplay
                clef="treble"
                events={[{ notes: ['C4', 'E4', 'G4'], duration: 'w' }]}
                caption="C Major Triad: C4 – E4 – G4"
              />
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-violet-500/30 bg-zinc-900/60 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-violet-300">
                    Minor Triad (Dark &amp; Moody)
                  </h3>
                  <p className="mt-1 text-xs text-zinc-300">
                    Formula: <strong>Root + 3 semitones (m3) + 4 semitones (M3)</strong> — just
                    lower the middle note by 1 half step! Written with lowercase{' '}
                    <code className="text-violet-200">m</code>: <code>Cm</code>, <code>Am</code>,{' '}
                    <code>Dm</code>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await pianoAudio.unlock();
                    pianoAudio.playChord([60, 63, 67], '2n', 0.8);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Hear C Minor
                </button>
              </div>
              <StaffDisplay
                clef="treble"
                events={[{ notes: ['C4', 'Eb4', 'G4'], duration: 'w' }]}
                caption="C Minor Triad: C4 – Eb4 – G4 (only E → Eb changed!)"
              />
            </div>
          </div>

          {/* Crystal-Clear Explanation of What Roman Numerals Actually Mean */}
          <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-emerald-300">
                What Do Roman Numerals (ii, IV, V, vi) Actually Mean?
              </h3>
              <p className="text-xs leading-relaxed text-zinc-300">
                A Roman numeral tells you <strong>two things at once</strong>:
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {/* Rule 1: The Number */}
              <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
                <div className="text-xs font-bold text-indigo-300">
                  1. The Number = Which Scale Note the Chord Starts On
                </div>
                <p className="text-xs leading-relaxed text-zinc-300">
                  Remember the 7 numbered notes of a Major scale from Lesson 6? In{' '}
                  <strong>C Major</strong>, they are:
                </p>
                <div className="flex flex-wrap gap-1.5 font-mono text-xs">
                  {[
                    ['1', 'C'],
                    ['2', 'D'],
                    ['3', 'E'],
                    ['4', 'F'],
                    ['5', 'G'],
                    ['6', 'A'],
                    ['7', 'B'],
                  ].map(([num, letter]) => (
                    <span
                      key={num}
                      className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-200"
                    >
                      <span className="text-indigo-400">{num}</span>={letter}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-zinc-400">
                  So <strong>I</strong> is a chord built on note <strong>#1</strong> (C),{' '}
                  <strong>ii</strong> is built on note <strong>#2</strong> (D),{' '}
                  <strong>IV</strong> is built on note <strong>#4</strong> (F), and{' '}
                  <strong>V</strong> is built on note <strong>#5</strong> (G).
                </p>
              </div>

              {/* Rule 2: Uppercase vs Lowercase */}
              <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
                <div className="text-xs font-bold text-emerald-300">
                  2. Uppercase vs. Lowercase = Major vs. Minor (Happens Automatically!)
                </div>
                <p className="text-xs leading-relaxed text-zinc-300">
                  If you build a 3-note chord on each step using <em>only the notes in that scale</em>{' '}
                  (e.g., only white keys in C Major), the spacing automatically makes some Major and
                  others minor:
                </p>
                <ul className="space-y-1 text-xs text-zinc-300">
                  <li>
                    • Start on <strong>#4 (F)</strong> → <code>F – A – C</code>: F to A is{' '}
                    <strong>4 semitones (Major 3rd)</strong> → naturally <strong>Major</strong> →{' '}
                    <strong className="font-serif text-sky-300">IV</strong> (uppercase).
                  </li>
                  <li>
                    • Start on <strong>#2 (D)</strong> → <code>D – F – A</code>: D to F is only{' '}
                    <strong>3 semitones (Minor 3rd)</strong> → naturally <strong>minor</strong> →{' '}
                    <strong className="font-serif text-violet-300">ii</strong> (lowercase).
                  </li>
                  <li>
                    • Start on <strong>#7 (B)</strong> → <code>B – D – F</code>: two minor 3rds
                    stacked (3 + 3) → tense <strong>diminished</strong> →{' '}
                    <strong className="font-serif text-amber-300">vii°</strong>.
                  </li>
                </ul>
              </div>
            </div>

            {/* Interactive 7-chord Diatonic Row in C Major */}
            <div className="space-y-2">
              <div className="text-xs text-zinc-400">
                Because every Major scale uses the same <code>W–W–H–W–W–W–H</code> spacing, this
                exact pattern (<strong className="text-zinc-200">I – ii – iii – IV – V – vi – vii°</strong>)
                holds true in <strong>every Major key</strong>. Click any chord in C Major to hear it:
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {[
                  { numeral: 'I', step: '#1', chord: 'C', quality: 'Major', midis: [60, 64, 67], major: true },
                  { numeral: 'ii', step: '#2', chord: 'Dm', quality: 'minor', midis: [62, 65, 69], major: false },
                  { numeral: 'iii', step: '#3', chord: 'Em', quality: 'minor', midis: [64, 67, 71], major: false },
                  { numeral: 'IV', step: '#4', chord: 'F', quality: 'Major', midis: [65, 69, 72], major: true },
                  { numeral: 'V', step: '#5', chord: 'G', quality: 'Major', midis: [67, 71, 74], major: true },
                  { numeral: 'vi', step: '#6', chord: 'Am', quality: 'minor', midis: [69, 72, 76], major: false },
                  { numeral: 'vii°', step: '#7', chord: 'Bdim', quality: 'dim', midis: [71, 74, 77], major: false },
                ].map((d) => (
                  <button
                    key={d.numeral}
                    type="button"
                    onClick={async () => {
                      await pianoAudio.unlock();
                      pianoAudio.playChord(d.midis, '2n', 0.78);
                    }}
                    className={`flex flex-col items-center rounded-xl border p-3 transition ${
                      d.major
                        ? 'border-sky-500/35 bg-sky-500/10 hover:bg-sky-500/20'
                        : 'border-violet-500/35 bg-violet-500/10 hover:bg-violet-500/20'
                    }`}
                  >
                    <span className="font-mono text-[10px] text-zinc-500">{d.step}</span>
                    <span className="font-serif text-base font-bold text-zinc-100">{d.numeral}</span>
                    <span className="font-mono text-xs font-semibold text-indigo-300">{d.chord}</span>
                    <span className="text-[10px] text-zinc-400">{d.quality}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Transposition Payoff: Hear ii - V - I in 3 keys */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3">
              <div className="space-y-0.5 text-xs">
                <div className="font-semibold text-emerald-300">
                  3. The Payoff: One Formula Works in Every Key
                </div>
                <p className="text-zinc-400">
                  Hear how <strong className="text-zinc-200">ii – V – I</strong> gives the exact
                  same musical resolution whether you play it in C, G, or F Major:
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    label: 'In C (Dm → G → C)',
                    steps: [
                      { midis: [62, 65, 69], beats: 1.2 },
                      { midis: [67, 71, 74], beats: 1.2 },
                      { midis: [60, 64, 67], beats: 2 },
                    ],
                  },
                  {
                    label: 'In G (Am → D → G)',
                    steps: [
                      { midis: [69, 72, 76], beats: 1.2 },
                      { midis: [62, 66, 69], beats: 1.2 },
                      { midis: [67, 71, 74], beats: 2 },
                    ],
                  },
                  {
                    label: 'In F (Gm → C → F)',
                    steps: [
                      { midis: [67, 70, 74], beats: 1.2 },
                      { midis: [60, 64, 67], beats: 1.2 },
                      { midis: [65, 69, 72], beats: 2 },
                    ],
                  },
                ].map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    onClick={async () => {
                      await pianoAudio.unlock();
                      pianoAudio.playRhythmEvents(ex.steps, 96);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/15"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3 Iconic Progressions */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {[
              {
                title: 'ii – V – I (Jazz & Pop Turnaround)',
                chords: 'Dm → G → C (Key of C)',
                events: [
                  { notes: ['D4', 'F4', 'A4'], duration: 'h' },
                  { notes: ['G4', 'B4', 'D5'], duration: 'h' },
                  { notes: ['C4', 'E4', 'G4'], duration: 'w' },
                ],
                steps: [
                  { midis: [62, 65, 69], beats: 1.5 },
                  { midis: [67, 71, 74], beats: 1.5 },
                  { midis: [60, 64, 67], beats: 2.5 },
                ],
              },
              {
                title: 'I – IV – V – I (Classic Resolution)',
                chords: 'C → F → G → C (Key of C)',
                events: [
                  { notes: ['C4', 'E4', 'G4'], duration: 'h' },
                  { notes: ['F4', 'A4', 'C5'], duration: 'h' },
                  { notes: ['G4', 'B4', 'D5'], duration: 'h' },
                  { notes: ['C4', 'E4', 'G4'], duration: 'h' },
                ],
                steps: [
                  { midis: [60, 64, 67], beats: 1.5 },
                  { midis: [65, 69, 72], beats: 1.5 },
                  { midis: [67, 71, 74], beats: 1.5 },
                  { midis: [60, 64, 67], beats: 2 },
                ],
              },
              {
                title: 'I – V – vi – IV (Pop Anthem)',
                chords: 'C → G → Am → F (Key of C)',
                events: [
                  { notes: ['C4', 'E4', 'G4'], duration: 'h' },
                  { notes: ['G4', 'B4', 'D5'], duration: 'h' },
                  { notes: ['A4', 'C5', 'E5'], duration: 'h' },
                  { notes: ['F4', 'A4', 'C5'], duration: 'h' },
                ],
                steps: [
                  { midis: [60, 64, 67], beats: 1.5 },
                  { midis: [67, 71, 74], beats: 1.5 },
                  { midis: [69, 72, 76], beats: 1.5 },
                  { midis: [65, 69, 72], beats: 2 },
                ],
              },
            ].map((prog) => (
              <div
                key={prog.title}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4"
              >
                <div>
                  <h4 className="text-sm font-bold text-zinc-100">{prog.title}</h4>
                  <p className="font-mono text-xs text-emerald-300">{prog.chords}</p>
                </div>
                <StaffDisplay clef="treble" compact events={prog.events} />
                <button
                  type="button"
                  onClick={async () => {
                    await pianoAudio.unlock();
                    pianoAudio.playRhythmEvents(prog.steps, 96);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Hear Progression
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sequential Lesson Footer Navigation */}
      <footer className="flex items-center justify-between gap-3 border-t border-zinc-800/80 pt-4">
        <div>
          {prevLesson && (
            <button
              type="button"
              onClick={() => setLesson(prevLesson.id)}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Lesson {prevLesson.step}: {prevLesson.label}
            </button>
          )}
        </div>
        <div>
          {nextLesson && (
            <button
              type="button"
              onClick={() => setLesson(nextLesson.id)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
            >
              Lesson {nextLesson.step}: {nextLesson.label}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
