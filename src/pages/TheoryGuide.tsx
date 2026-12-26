import { useEffect, useState } from 'react';
import {
  AlertCircle,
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
      'A solid notehead, stem, and 1 curved flag. Half as long as a Quarter Note (two eighth notes fit into a single beat, counted "1-and").',
    events: [{ notes: ['G4'], duration: '8' }],
    audioSteps: [{ midis: [67], beats: 0.5 }],
    playLabel: 'Hear Eighth Note (½ beat)',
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
  { note: 'C#4', label: 'C♯/D♭', leftPct: (1 / 7) * 100 - 4.4 },
  { note: 'D#4', label: 'D♯/E♭', leftPct: (2 / 7) * 100 - 4.4 },
  { note: 'F#4', label: 'F♯/G♭', leftPct: (4 / 7) * 100 - 4.4 },
  { note: 'G#4', label: 'G♯/A♭', leftPct: (5 / 7) * 100 - 4.4 },
  { note: 'A#4', label: 'A♯/B♭', leftPct: (6 / 7) * 100 - 4.4 },
];

const DIAGRAM_WHITE_KEYS = [
  { midi: 60, note: 'C4', label: 'C' },
  { midi: 62, note: 'D4', label: 'D' },
  { midi: 64, note: 'E4', label: 'E' },
  { midi: 65, note: 'F4', label: 'F' },
  { midi: 67, note: 'G4', label: 'G' },
  { midi: 69, note: 'A4', label: 'A' },
  { midi: 71, note: 'B4', label: 'B' },
  { midi: 72, note: 'C5', label: 'C' },
  { midi: 74, note: 'D5', label: 'D' },
  { midi: 76, note: 'E5', label: 'E' },
  { midi: 77, note: 'F5', label: 'F' },
  { midi: 79, note: 'G5', label: 'G' },
  { midi: 81, note: 'A5', label: 'A' },
];

const DIAGRAM_BLACK_KEYS = [
  { midi: 61, note: 'C#4', label: 'C♯', leftPct: (1 / 13) * 100 - 2.5 },
  { midi: 63, note: 'D#4', label: 'E♭', leftPct: (2 / 13) * 100 - 2.5 },
  { midi: 66, note: 'F#4', label: 'F♯', leftPct: (4 / 13) * 100 - 2.5 },
  { midi: 68, note: 'G#4', label: 'A♭', leftPct: (5 / 13) * 100 - 2.5 },
  { midi: 70, note: 'A#4', label: 'B♭', leftPct: (6 / 13) * 100 - 2.5 },
  { midi: 73, note: 'C#5', label: 'C♯', leftPct: (8 / 13) * 100 - 2.5 },
  { midi: 75, note: 'D#5', label: 'E♭', leftPct: (9 / 13) * 100 - 2.5 },
  { midi: 78, note: 'F#5', label: 'F♯', leftPct: (11 / 13) * 100 - 2.5 },
  { midi: 80, note: 'G#5', label: 'G♯', leftPct: (12 / 13) * 100 - 2.5 },
];

/** Converts scientific pitch/note strings like "F#4" or "Bb" into proper musical glyphs ("F♯4", "B♭") */
function formatNoteSymbol(text: string): string {
  return text.replace(/#/g, '♯').replace(/([A-G])b(?=$|[\d\s,→–-]|dim|m)/g, '$1♭');
}

/**
 * Consistent inline typography for notes & accidentals across the entire Theory Guide:
 *  - Every note letter & octave stays crisp bold white (`text-zinc-100`)
 *  - Only the accidental symbol itself is color-coded:
 *    - Sharp (`♯`): Sky Blue (`text-sky-300`)
 *    - Flat (`♭`): Amber (`text-amber-300`)
 *    - Natural (`♮`): Indigo (`text-indigo-300`)
 */
function Note({ children }: { children: string }) {
  const formatted = formatNoteSymbol(children);
  const parts = formatted.split(/(♯|♭|♮)/g);
  return (
    <strong className="font-semibold text-zinc-100">
      {parts.map((part, idx) => {
        if (part === '♯') {
          return (
            <span key={idx} className="text-sky-300">
              ♯
            </span>
          );
        }
        if (part === '♭') {
          return (
            <span key={idx} className="text-amber-300">
              ♭
            </span>
          );
        }
        if (part === '♮') {
          return (
            <span key={idx} className="text-indigo-300">
              ♮
            </span>
          );
        }
        return part ? <span key={idx}>{part}</span> : null;
      })}
    </strong>
  );
}

interface PianoHighlight {
  badge?: string;
  label?: string;
  tone: 'root' | 'scale' | 'sharp' | 'flat' | 'minor' | 'dim';
}

function LessonPianoDiagram({
  highlights,
}: {
  highlights: Record<number, PianoHighlight>;
}) {
  const whiteToneClasses: Record<PianoHighlight['tone'], string> = {
    root: 'from-emerald-300 to-emerald-400 text-zinc-950 border-emerald-500',
    scale: 'from-indigo-100 to-indigo-200 text-zinc-950 border-indigo-400',
    sharp: 'from-sky-200 to-sky-300 text-zinc-950 border-sky-400',
    flat: 'from-amber-200 to-amber-300 text-zinc-950 border-amber-400',
    minor: 'from-violet-200 to-violet-300 text-zinc-950 border-violet-400',
    dim: 'from-amber-200 to-amber-300 text-zinc-950 border-amber-400',
  };

  const blackToneClasses: Record<PianoHighlight['tone'], string> = {
    root: 'from-emerald-400 to-emerald-600 text-zinc-950 ring-2 ring-emerald-300',
    scale: 'from-indigo-400 to-indigo-600 text-white ring-2 ring-indigo-300',
    sharp: 'from-sky-400 to-sky-600 text-zinc-950 ring-2 ring-sky-300',
    flat: 'from-amber-400 to-amber-600 text-zinc-950 ring-2 ring-amber-300',
    minor: 'from-violet-400 to-violet-600 text-white ring-2 ring-violet-300',
    dim: 'from-amber-400 to-amber-600 text-zinc-950 ring-2 ring-amber-300',
  };

  return (
    <div className="relative h-32 w-full select-none overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-1.5 sm:h-36">
      <div className="relative flex h-full w-full">
        {DIAGRAM_WHITE_KEYS.map((k) => {
          const hl = highlights[k.midi];
          return (
            <button
              key={k.midi}
              type="button"
              onClick={() => void playSinglePitch(k.note)}
              className={`flex h-full flex-1 flex-col items-center justify-end rounded-b-md border-r border-b border-l pb-2 transition ${
                hl
                  ? `bg-gradient-to-b font-bold ${whiteToneClasses[hl.tone]}`
                  : 'border-zinc-300 bg-gradient-to-b from-white to-zinc-200 text-zinc-500 hover:from-indigo-50 hover:to-indigo-100'
              }`}
            >
              {hl?.badge && (
                <span className="mb-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-950/85 font-mono text-[10px] font-bold text-white shadow-sm">
                  {hl.badge}
                </span>
              )}
              <span className={`text-[11px] sm:text-xs ${hl ? 'font-extrabold' : 'font-medium'}`}>
                {hl?.label ?? k.label}
              </span>
            </button>
          );
        })}

        {DIAGRAM_BLACK_KEYS.map((bk) => {
          const hl = highlights[bk.midi];
          return (
            <button
              key={bk.midi}
              type="button"
              onClick={() => void playSinglePitch(bk.note)}
              style={{ left: `${bk.leftPct}%`, width: '5.0%' }}
              className={`absolute top-0 z-10 flex h-[57%] flex-col items-center justify-end rounded-b pb-1.5 shadow-md transition ${
                hl
                  ? `bg-gradient-to-b font-bold ${blackToneClasses[hl.tone]}`
                  : 'bg-gradient-to-b from-zinc-800 to-zinc-950 text-zinc-500 hover:from-indigo-600 hover:to-indigo-800 hover:text-white'
              }`}
            >
              {hl?.badge && (
                <span className="mb-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-zinc-950/85 font-mono text-[9px] font-bold text-white">
                  {hl.badge}
                </span>
              )}
              <span className="text-[9px] font-bold leading-none">{hl?.label ?? ''}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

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

interface DiatonicChordSpec {
  numeral: string;
  stepIdx: number; // 0..6
  chord: string;
  quality: 'Major' | 'minor' | 'dim';
  notes: [string, string, string];
  midis: [number, number, number];
  gap1: number;
  gap2: number;
}

const DIATONIC_KEYS: ReadonlyArray<{
  key: 'C' | 'G' | 'F';
  label: string;
  scaleNotes: [string, string, string, string, string, string, string];
  chords: DiatonicChordSpec[];
}> = [
  {
    key: 'C',
    label: 'Key of C Major',
    scaleNotes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
    chords: [
      { numeral: 'I', stepIdx: 0, chord: 'C', quality: 'Major', notes: ['C4', 'E4', 'G4'], midis: [60, 64, 67], gap1: 4, gap2: 3 },
      { numeral: 'ii', stepIdx: 1, chord: 'Dm', quality: 'minor', notes: ['D4', 'F4', 'A4'], midis: [62, 65, 69], gap1: 3, gap2: 4 },
      { numeral: 'iii', stepIdx: 2, chord: 'Em', quality: 'minor', notes: ['E4', 'G4', 'B4'], midis: [64, 67, 71], gap1: 3, gap2: 4 },
      { numeral: 'IV', stepIdx: 3, chord: 'F', quality: 'Major', notes: ['F4', 'A4', 'C5'], midis: [65, 69, 72], gap1: 4, gap2: 3 },
      { numeral: 'V', stepIdx: 4, chord: 'G', quality: 'Major', notes: ['G4', 'B4', 'D5'], midis: [67, 71, 74], gap1: 4, gap2: 3 },
      { numeral: 'vi', stepIdx: 5, chord: 'Am', quality: 'minor', notes: ['A4', 'C5', 'E5'], midis: [69, 72, 76], gap1: 3, gap2: 4 },
      { numeral: 'vii°', stepIdx: 6, chord: 'Bdim', quality: 'dim', notes: ['B4', 'D5', 'F5'], midis: [71, 74, 77], gap1: 3, gap2: 3 },
    ],
  },
  {
    key: 'G',
    label: 'Key of G Major (F♯)',
    scaleNotes: ['G', 'A', 'B', 'C', 'D', 'E', 'F♯'],
    chords: [
      { numeral: 'I', stepIdx: 0, chord: 'G', quality: 'Major', notes: ['G4', 'B4', 'D5'], midis: [67, 71, 74], gap1: 4, gap2: 3 },
      { numeral: 'ii', stepIdx: 1, chord: 'Am', quality: 'minor', notes: ['A4', 'C5', 'E5'], midis: [69, 72, 76], gap1: 3, gap2: 4 },
      { numeral: 'iii', stepIdx: 2, chord: 'Bm', quality: 'minor', notes: ['B4', 'D5', 'F#5'], midis: [71, 74, 78], gap1: 3, gap2: 4 },
      { numeral: 'IV', stepIdx: 3, chord: 'C', quality: 'Major', notes: ['C4', 'E4', 'G4'], midis: [60, 64, 67], gap1: 4, gap2: 3 },
      { numeral: 'V', stepIdx: 4, chord: 'D', quality: 'Major', notes: ['D4', 'F#4', 'A4'], midis: [62, 66, 69], gap1: 4, gap2: 3 },
      { numeral: 'vi', stepIdx: 5, chord: 'Em', quality: 'minor', notes: ['E4', 'G4', 'B4'], midis: [64, 67, 71], gap1: 3, gap2: 4 },
      { numeral: 'vii°', stepIdx: 6, chord: 'F♯dim', quality: 'dim', notes: ['F#4', 'A4', 'C5'], midis: [66, 69, 72], gap1: 3, gap2: 3 },
    ],
  },
  {
    key: 'F',
    label: 'Key of F Major (B♭)',
    scaleNotes: ['F', 'G', 'A', 'B♭', 'C', 'D', 'E'],
    chords: [
      { numeral: 'I', stepIdx: 0, chord: 'F', quality: 'Major', notes: ['F4', 'A4', 'C5'], midis: [65, 69, 72], gap1: 4, gap2: 3 },
      { numeral: 'ii', stepIdx: 1, chord: 'Gm', quality: 'minor', notes: ['G4', 'Bb4', 'D5'], midis: [67, 70, 74], gap1: 3, gap2: 4 },
      { numeral: 'iii', stepIdx: 2, chord: 'Am', quality: 'minor', notes: ['A4', 'C5', 'E5'], midis: [69, 72, 76], gap1: 3, gap2: 4 },
      { numeral: 'IV', stepIdx: 3, chord: 'B♭', quality: 'Major', notes: ['Bb4', 'D5', 'F5'], midis: [70, 74, 77], gap1: 4, gap2: 3 },
      { numeral: 'V', stepIdx: 4, chord: 'C', quality: 'Major', notes: ['C4', 'E4', 'G4'], midis: [60, 64, 67], gap1: 4, gap2: 3 },
      { numeral: 'vi', stepIdx: 5, chord: 'Dm', quality: 'minor', notes: ['D4', 'F4', 'A4'], midis: [62, 65, 69], gap1: 3, gap2: 4 },
      { numeral: 'vii°', stepIdx: 6, chord: 'Edim', quality: 'dim', notes: ['E4', 'G4', 'Bb4'], midis: [64, 67, 70], gap1: 3, gap2: 3 },
    ],
  },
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
  const [selectedScaleMode, setSelectedScaleMode] = useState<ScaleMode>('major');
  const [selectedScaleId, setSelectedScaleId] = useState<string>('C');
  const [selectedRomanKey, setSelectedRomanKey] = useState<'C' | 'G' | 'F'>('C');
  const [selectedRomanIdx, setSelectedRomanIdx] = useState<number>(1); // Default to 'ii' to show why minor emerges!

  const handleSelectScaleMode = (mode: ScaleMode) => {
    setSelectedScaleMode(mode);
    setSelectedScaleId(mode === 'major' ? 'C' : 'Am');
  };

  const handleSelectLesson = (nextLessonId: LessonId) => {
    setLesson(nextLessonId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
                onClick={() => handleSelectLesson(item.id)}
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

        {hasActiveSession && onReturnToSession && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReturnToSession}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Resume Study
            </button>
          </div>
        )}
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
                  <Note>C</Note> – <Note>D</Note> – <Note>E</Note> – <Note>F</Note> –{' '}
                  <Note>G</Note> – <Note>A</Note> – <Note>B</Note>. After <Note>B</Note>, the
                  pattern simply starts over at a higher <Note>C</Note>. That 8-note distance from
                  one <Note>C</Note> to the next <Note>C</Note> is called an{' '}
                  <strong className="text-indigo-300">Octave</strong>.
                </p>
                <p className="text-xs leading-relaxed text-zinc-400">
                  To tell low <Note>C</Note> from high <Note>C</Note>, we add an octave number:{' '}
                  <Note>C3</Note> is lower, <Note>C4</Note> is{' '}
                  <strong className="text-zinc-100">Middle C</strong> (the center of the piano), and{' '}
                  <Note>C5</Note> is one octave higher.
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
                  <strong>3</strong>. Use them as landmarks: <Note>C</Note> is always the white key
                  immediately to the left of the 2 black keys; <Note>F</Note> is immediately left of
                  the 3 black keys. Click any key below to hear it:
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
                  line as <Note>G4</Note>.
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
                  line as <Note>F3</Note>.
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
                    .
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

            {/* Dedicated Info Box: Augmentation Dot vs. Staccato Dot */}
            <div className="space-y-4 rounded-2xl border border-rose-500/35 bg-gradient-to-br from-rose-950/25 via-zinc-900/75 to-zinc-900/60 p-5">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-rose-200">
                    Watch Out: Dot to the Right vs. Staccato Dot (Above or Below)
                  </h4>
                  <p className="text-xs leading-relaxed text-zinc-300">
                    Where a dot sits around a note completely changes its meaning! A dot to the{' '}
                    <strong className="text-amber-200">right</strong> stretches duration, while a
                    dot <strong className="text-rose-200">above or below</strong> the notehead is a{' '}
                    <strong>Staccato</strong> mark—meaning play the note{' '}
                    <strong>short, crisp, and detached</strong> (release early, leaving a brief gap
                    of silence before the next beat).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-amber-500/30 bg-zinc-950/70 p-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-amber-200">
                      Dot to the RIGHT = Longer (+50%)
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await pianoAudio.unlock();
                        pianoAudio.playRhythmEvents([{ midis: [67], beats: 1.5 }], 96);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25"
                    >
                      <Play className="h-2.5 w-2.5 fill-current" />
                      Hear Dotted
                    </button>
                  </div>
                  <StaffDisplay
                    clef="treble"
                    timeSignature="4/4"
                    events={[{ notes: ['G4'], duration: 'q', dotted: true }]}
                    caption="Augmentation dot sits to the right → hold for 1.5 beats"
                  />
                </div>

                <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-rose-500/30 bg-zinc-950/70 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-rose-200">
                      Dot ABOVE / BELOW = Staccato (Short!)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await pianoAudio.unlock();
                          pianoAudio.playRhythmEvents(
                            [
                              { midis: [67], beats: 0.25 },
                              { midis: [], beats: 0.75 },
                              { midis: [72], beats: 0.25 },
                              { midis: [], beats: 0.75 },
                            ],
                            96
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25"
                      >
                        <Play className="h-2.5 w-2.5 fill-current" />
                        Hear Staccato
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await pianoAudio.unlock();
                          pianoAudio.playRhythmEvents(
                            [
                              { midis: [67], beats: 1 },
                              { midis: [72], beats: 1 },
                            ],
                            96
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-300 hover:border-zinc-500"
                      >
                        Normal
                      </button>
                    </div>
                  </div>
                  <StaffDisplay
                    clef="treble"
                    timeSignature="4/4"
                    events={[
                      { notes: ['G4'], duration: 'q', staccato: true },
                      { notes: ['C5'], duration: 'q', staccato: true },
                    ]}
                    caption="Dot below (stem up) or above (stem down) → crisp, detached touch"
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
              Lesson 4: Half Steps, Sharps (♯), Flats (♭) &amp; Naturals (♮)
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
                  <h3 className="text-sm font-bold text-sky-300">Sharp Symbol ( ♯ )</h3>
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
                  Hear F4 → F♯4
                </button>
              </div>
              <StaffDisplay
                clef="treble"
                events={[
                  { notes: ['F4'], duration: 'h' },
                  { notes: ['F#4'], duration: 'h' },
                ]}
                caption="F4 (natural white key) → F♯4 (black key 1 step higher)"
              />
            </div>

            {/* Flat Card */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-amber-300">Flat Symbol ( ♭ )</h3>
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
                  Hear B4 → B♭4
                </button>
              </div>
              <StaffDisplay
                clef="treble"
                events={[
                  { notes: ['B4'], duration: 'h' },
                  { notes: ['Bb4'], duration: 'h' },
                ]}
                caption="B4 (natural white key) → B♭4 (black key 1 step lower)"
              />
            </div>
          </div>

          {/* Natural Sign — Full Visual Explanation */}
          <div className="space-y-4 rounded-2xl border border-indigo-500/30 bg-zinc-900/60 p-5">
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-indigo-300">
                The Natural Symbol ( ♮ ) — The &ldquo;Reset Button&rdquo;
              </h3>
              <p className="text-xs leading-relaxed text-zinc-300">
                A <strong>Natural sign (<Note>♮</Note>)</strong> cancels any previous sharp (
                <Note>♯</Note>) or flat (<Note>♭</Note>) and restores the note to its plain
                white-key pitch. You will run into it in <strong>two main situations</strong>:
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Case 1: Same measure cancellation */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-zinc-100">
                      1. Cancelling a Sharp or Flat Earlier in the Same Measure
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-400">
                      Once a <Note>♯</Note> or <Note>♭</Note> appears on a note, it stays active for
                      that same pitch <strong>for the rest of the measure</strong>. If the music
                      wants plain <Note>F</Note> back before the next barline, it writes{' '}
                      <Note>F♮</Note>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void playMelody(['F4', 'F#4', 'F4'], 80)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Hear F → F♯ → F♮
                  </button>
                </div>
                <StaffDisplay
                  clef="treble"
                  events={[
                    { notes: ['F4'], duration: 'q' },
                    { notes: ['F#4'], duration: 'q' },
                    { notes: ['Fn4'], duration: 'h' },
                  ]}
                  caption="F4 (plain) → F♯4 (raised) → F♮4 (natural cancels ♯ back to plain F4!)"
                />
              </div>

              {/* Case 2: Overriding a Key Signature */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-zinc-100">
                      2. Temporarily Overriding a Key Signature
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-400">
                      In keys like <strong>G Major</strong> (covered in Lesson 6), the{' '}
                      <Note>♯</Note> at the start turns <em>every</em> <Note>F</Note> into{' '}
                      <Note>F♯</Note> automatically. A <Note>♮</Note> temporarily overrides that
                      rule for one measure so you play plain white-key <Note>F</Note>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void playMelody(['F#4', 'F4'], 80)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Hear F♯ → F♮
                  </button>
                </div>
                <StaffDisplay
                  clef="treble"
                  keySignature="G"
                  events={[
                    { notes: ['F#4'], duration: 'h' },
                    { notes: ['Fn4'], duration: 'h' },
                  ]}
                  caption="Key of G Major: F♯4 (from key signature) → F♮4 (overridden to plain F4)"
                />
              </div>
            </div>
          </div>

          {/* Enharmonics */}
          <div className="rounded-2xl border border-emerald-500/25 bg-zinc-900/60 p-5">
            <h3 className="text-sm font-bold text-emerald-300">
              Why One Black Key Has Two Names (Enharmonics)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
              The black key between <Note>F</Note> and <Note>G</Note> is 1 step above{' '}
              <Note>F</Note> (<Note>F♯</Note>) and also 1 step below <Note>G</Note> (
              <Note>G♭</Note>). They play the exact same piano key! On naming flashcards, look at{' '}
              <em>which line or space</em> the notehead sits on: if it&apos;s on the <Note>F</Note>{' '}
              space with a <Note>♯</Note>, answer <Note>F♯</Note> (typed <code>F#</code>); if
              it&apos;s on the <Note>G</Note> line with a <Note>♭</Note>, answer <Note>G♭</Note>{' '}
              (typed <code>Gb</code>).
            </p>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* LESSON 5: INTERVALS & EAR TRAINING                                    */}
      {/* ===================================================================== */}
      {lesson === 'intervals' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
            <h2 className="text-base font-bold text-zinc-50">
              Lesson 5: Intervals — Major, Minor, Perfect &amp; How Names Work
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
              An <strong>interval</strong> is the pitch distance between two notes. Played one after
              another is a <strong>Melodic interval</strong>; played together is a{' '}
              <strong>Harmonic interval</strong>. Every interval name (like{' '}
              <code className="text-violet-300">m2</code>, <code className="text-sky-300">M3</code>,
              or <code className="text-emerald-300">P5</code>) is built from just{' '}
              <strong>two simple steps</strong>: a <strong>Number</strong> and a{' '}
              <strong>Quality</strong>.
            </p>
          </div>

          {/* Step 1 + Step 2: How to get m2, M3, P5 etc. */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Step 1: The Number */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-indigo-300">
                  Step 1: The Number (2nd, 3rd, 4th, 5th…) = Count Letter Names
                </h3>
                <p className="text-xs leading-relaxed text-zinc-300">
                  Start on the lower note as <strong>1</strong> and count every letter name up to
                  the higher note (ignoring sharps/flats for this step):
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1 font-mono text-xs">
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
                      className="flex flex-col items-center rounded-lg border border-zinc-700/80 bg-zinc-950 px-2.5 py-1.5"
                    >
                      <span className="text-[10px] font-bold text-indigo-400">{ord}</span>
                      <span className="text-sm font-bold text-zinc-100">{letter}</span>
                      <span className="text-[10px] text-zinc-500">#{num}</span>
                    </div>
                  ))}
                </div>

                <p className="text-xs leading-relaxed text-zinc-400">
                  Example: <Note>C</Note> → <Note>E</Note> spans 3 letters (<Note>C</Note>–
                  <Note>D</Note>–<Note>E</Note>) = a <strong className="text-zinc-200">3rd</strong>.{' '}
                  <Note>C</Note> → <Note>E♭</Note> also spans 3 letters (<Note>C</Note>–
                  <Note>D</Note>–<Note>E</Note>) = still a{' '}
                  <strong className="text-zinc-200">3rd</strong>! To tell them apart, we need Step
                  2.
                </p>
              </div>
            </div>

            {/* Step 2: The Quality (Major, Minor, Perfect) */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-sky-300">
                  Step 2: The Quality (Major, Minor, Perfect) = Exact Semitone Size
                </h3>
                <p className="text-xs leading-relaxed text-zinc-300">
                  Think of Latin: <strong className="text-sky-300">Major (M) = &ldquo;larger&rdquo;</strong>{' '}
                  and <strong className="text-violet-300">Minor (m) = &ldquo;smaller&rdquo;</strong>{' '}
                  (always <strong>1 semitone narrower</strong> than Major).
                </p>
                <div className="space-y-2 text-xs">
                  <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
                    <div className="font-bold text-sky-200">
                      Major (M) &amp; Minor (m) — used for 2nds, 3rds, 6ths, and 7ths
                    </div>
                    <p className="mt-1 leading-relaxed text-zinc-300">
                      These four intervals come in <strong>two standard sizes</strong>: the wider{' '}
                      <strong>Major (M)</strong> version (which naturally occurs in a Major scale
                      from the root, e.g., <Note>C</Note> → <Note>E</Note> = 4 semitones) and the
                      1-semitone smaller <strong>Minor (m)</strong> version (<Note>C</Note> →{' '}
                      <Note>E♭</Note> = 3 semitones).
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                    <div className="font-bold text-emerald-200">
                      Perfect (P) — used for Unisons (1), 4ths, 5ths, and Octaves (8)
                    </div>
                    <p className="mt-1 leading-relaxed text-zinc-300">
                      There is <em>no</em> &ldquo;Major 5th&rdquo; or &ldquo;Minor 4th&rdquo;! 4ths,
                      5ths, and Octaves have pure, open sound-wave ratios that feel neither happy
                      nor sad—just stable and resonant—so they have{' '}
                      <strong>one standard &ldquo;Perfect&rdquo; size</strong> (<code>P4</code> = 5,{' '}
                      <code>P5</code> = 7, <code>P8</code> = 12 semitones).{' '}
                      <span className="text-zinc-400">
                        (Shrinking or stretching a Perfect interval by 1 semitone makes it{' '}
                        <em>diminished</em> or <em>augmented</em>, like the 6-semitone Tritone.)
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Instant Audio Comparison: m3 vs M3 */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-3">
                <span className="text-[11px] font-medium text-zinc-400">
                  Hear the 1-semitone difference:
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
                  <span className="font-semibold text-sky-300">Major</span> pair (2, 3, 6, 7) or
                  stands alone as <span className="font-semibold text-emerald-300">Perfect</span>{' '}
                  (4, 5, 8). Click any tile to hear it:
                </p>
              </div>
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-[11px] text-indigo-100">
                <strong className="text-indigo-300">Worked Example (<Note>A4</Note> → <Note>C5</Note>):</strong>{' '}
                ① Letters <Note>A</Note>–<Note>B</Note>–<Note>C</Note> = <strong>3rd</strong> · ②
                Keys <Note>A</Note> → <Note>A♯</Note> → <Note>B</Note> → <Note>C</Note> ={' '}
                <strong>3 semitones</strong> → <strong>Minor 3rd (m3)</strong>!
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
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

          <h3 className="text-sm font-bold text-zinc-100">
            Ear-Training Spotlight: The Core Intervals &amp; Famous Song Cues
          </h3>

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
      {/* LESSON 6: MAJOR & MINOR SCALES + KEY SIGNATURES                       */}
      {/* ===================================================================== */}
      {lesson === 'scales' && (() => {
        const modeOptions = SCALE_EXPLORER_OPTIONS[selectedScaleMode];
        const activeScale =
          modeOptions.find((s) => s.id === selectedScaleId) ?? modeOptions[0];
        const activeSteps =
          selectedScaleMode === 'major' ? MAJOR_SCALE_STEPS : MINOR_SCALE_STEPS;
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
          <div className="space-y-6">
            {/* Intro */}
            <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
              <h2 className="text-base font-bold text-zinc-50">
                Lesson 6: Major &amp; Minor Scales and Key Signatures
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                A <strong>Scale</strong> is a 7-note musical alphabet built by climbing a fixed
                pattern of <strong>Whole steps</strong> and <strong>Half steps</strong> from a
                starting &ldquo;home&rdquo; note. Every <strong className="text-sky-300">Major Scale</strong>{' '}
                (bright &amp; sunny) and every <strong className="text-violet-300">Natural Minor Scale</strong>{' '}
                (dark &amp; emotional) follows its own 7-step recipe—and each note gets a number from{' '}
                <strong>1 to 7</strong> (its <em>scale degree</em>), which unlocks chords and Roman
                numerals in Lesson 7!
              </p>
            </div>

            {/* 1. Interactive Visual Major & Minor Scale Recipe + Piano Keyboard */}
            <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-sm font-bold text-zinc-100">
                      1. Scale Formulas (See Them on the Piano!)
                    </h3>
                    {/* Major vs Natural Minor Toggle */}
                    <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
                      <button
                        type="button"
                        onClick={() => handleSelectScaleMode('major')}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                          selectedScaleMode === 'major'
                            ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Major (Bright)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectScaleMode('minor')}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                          selectedScaleMode === 'minor'
                            ? 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/50'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Natural Minor (Moody)
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/20 px-2.5 py-1 font-sans font-bold text-sky-200">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-sky-500 text-xs font-extrabold text-zinc-950">
                        W
                      </span>
                      Whole Step = 2 keys (skip 1 key)
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/55 bg-amber-500/20 px-2.5 py-1 font-sans font-bold text-amber-200">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-amber-400 text-xs font-extrabold text-zinc-950">
                        H
                      </span>
                      Half Step = 1 key (touching neighbor)
                    </span>
                  </div>
                </div>

                {/* Scale Picker Pills */}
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
                  <button
                    type="button"
                    onClick={() => void playMelody([...activeScale.notes], 120)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Hear Scale
                  </button>
                </div>
              </div>

              {/* Compact High-Contrast Step Diagram (2 neat 4-note rows on narrow panes, 1 row on desktop) */}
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
                            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-sans text-[11px] font-black shadow-sm lg:h-7 lg:w-7 lg:text-xs ${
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
                  <div className="font-bold text-violet-200">
                    Major vs. Natural Minor at a Glance
                  </div>
                  <p className="text-zinc-300">
                    Major puts its Half Steps at <strong>3→4</strong> and <strong>7→8</strong>{' '}
                    (bright); Natural Minor shifts them earlier to <strong>2→3</strong> and{' '}
                    <strong>5→6</strong>—lowering notes <strong>3, 6, and 7</strong> by a half step
                    for a darker sound.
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

            {/* 2. Thorough Key Signatures Deep-Dive */}
            <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-indigo-300">
                  2. What Is a Key Signature — And Why Does Sheet Music Use One?
                </h3>
                <p className="text-xs leading-relaxed text-zinc-300">
                  When a piece of music is &ldquo;in the <strong>key of D Major</strong>,&rdquo; it
                  means two things: (1) <Note>D</Note> feels like musical &ldquo;home,&rdquo; and
                  (2) the song draws its notes from the <strong>D Major scale</strong>, where every{' '}
                  <Note>F</Note> is <Note>F♯</Note> and every <Note>C</Note> is <Note>C♯</Note>.
                  Writing a <Note>♯</Note> symbol in front of every single <Note>F</Note> and{' '}
                  <Note>C</Note> in a whole song would clutter the page—so composers group those
                  sharps or flats <strong>once right after the clef</strong>. That cluster is the{' '}
                  <strong className="text-indigo-200">Key Signature</strong>.
                </p>
              </div>

              {/* Visual Before vs After Comparison */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-zinc-200">
                      Without a Key Signature (Cluttered)
                    </span>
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
                    Even though the <Note>♯</Note> sits on the top <Note>F</Note> line (
                    <Note>F5</Note>), it automatically sharpens every <Note>F</Note> on the staff
                    (low <Note>F4</Note>, high <Note>F5</Note>, etc.) unless cancelled by a natural
                    sign (<Note>♮</Note>).
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/65 p-3.5 text-xs">
                  <div className="font-bold text-amber-300">Rule 2: Never Mixed</div>
                  <p className="mt-1 leading-relaxed text-zinc-400">
                    A standard key signature contains <strong>only sharps</strong>,{' '}
                    <strong>only flats</strong>, or <strong>nothing</strong> (C Major)—never both
                    at the same time.
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/65 p-3.5 text-xs">
                  <div className="font-bold text-emerald-300">Rule 3: Always One Fixed Order</div>
                  <p className="mt-1 leading-relaxed text-zinc-400">
                    Sharps and flats are <em>never</em> random. They are added in one exact,
                    predictable order every single time—so counting them tells you which exact notes
                    are changed!
                  </p>
                </div>
              </div>

              {/* Fixed Order of Sharps & Flats — Clearly Explained with Mapped Mnemonics */}
              <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-zinc-100">
                    Why Do Musicians Memorize the Order of Sharps &amp; Flats?
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-300">
                    On real sheet music, the <Note>♯</Note> and <Note>♭</Note> symbols at the start
                    of the staff are tiny and packed tightly together. Instead of squinting at which
                    line each symbol sits on, <strong>you just count how many symbols there are!</strong>{' '}
                    Because music <strong>always</strong> adds sharps (and flats) in one strict
                    order, the <strong>first letter of each word</strong> in the two memory
                    sentences below instantly tells you <em>which notes</em> are altered:
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {/* Sharps Order */}
                  <div className="space-y-3 rounded-xl border border-sky-500/30 bg-sky-500/5 p-4">
                    <div className="text-xs font-bold text-sky-300">
                      Order of Sharps (♯) — Take the First Letter of Each Word
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7 sm:gap-1">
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
                          <span className="text-xs font-extrabold text-sky-200">{item.note}</span>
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
                      <strong>G</strong>oes) → the 3 sharp notes are automatically{' '}
                      <strong className="text-sky-200">F♯, C♯, G♯</strong>!
                    </div>
                  </div>

                  {/* Flats Order */}
                  <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                    <div className="text-xs font-bold text-amber-300">
                      Order of Flats (♭) — The Exact Same Sentence Backwards!
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7 sm:gap-1">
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
                          <span className="text-xs font-extrabold text-amber-200">{item.note}</span>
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
                      letters even spell <strong className="text-amber-200">B–E–A–D</strong>! Count
                      2 flats? Say the first 2 words (<strong>B</strong>attle <strong>E</strong>nds)
                      → always <strong className="text-amber-200">B♭, E♭</strong>!
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. How to Identify Which Major Key a Song Is In — Visual Step-by-Step */}
            <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-zinc-100">
                  3. Reading a Key Signature: How to Tell Which Major Key a Song Is In
                </h3>
                <p className="text-xs leading-relaxed text-zinc-300">
                  Suppose you open a piece of sheet music and see sharps or flats sitting right
                  after the clef. How do you quickly figure out its <strong>home note</strong> (for
                  example, &ldquo;this song is in <strong>D Major</strong>&rdquo; or &ldquo;
                  <strong>E♭ Major</strong>&rdquo;)? There are two simple visual tricks—one for
                  sharp key signatures and one for flat key signatures (and{' '}
                  <strong>0 sharps/flats is always C Major</strong>):
                </p>
              </div>

              {/* 3A: Sharp Keys with real VexFlow Staff Visuals */}
              <div className="space-y-3 rounded-xl border border-sky-500/30 bg-sky-500/5 p-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-sky-300">
                    Trick A · Sharp Keys (♯): Find the Last Sharp → Go Up 1 Half Step
                  </h4>
                  <p className="text-xs leading-relaxed text-zinc-300">
                    <strong>How to do it:</strong> Look at the <strong>rightmost (last) sharp</strong>{' '}
                    in the key signature, then move <strong>1 key to the right on the piano</strong>{' '}
                    (up 1 half step). <strong>Why?</strong> Because in every sharp Major scale, the
                    newest sharp is always note <strong>#7</strong>—which sits 1 half step right
                    below the home note (<strong>#8 / #1</strong>)!
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {[
                    {
                      keySig: 'G',
                      count: '1 Sharp',
                      sharps: ['F♯'],
                      lastSharp: 'F♯',
                      result: 'G Major',
                      stepExplain: 'F♯ + 1 half step → G',
                    },
                    {
                      keySig: 'D',
                      count: '2 Sharps',
                      sharps: ['F♯', 'C♯'],
                      lastSharp: 'C♯',
                      result: 'D Major',
                      stepExplain: 'C♯ + 1 half step → D',
                    },
                    {
                      keySig: 'A',
                      count: '3 Sharps',
                      sharps: ['F♯', 'C♯', 'G♯'],
                      lastSharp: 'G♯',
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
                          <span className="text-[11px] text-zinc-400">① Sharps:</span>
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
                          ② {ex.stepExplain} → <strong>{ex.result}</strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3B: Flat Keys with real VexFlow Staff Visuals */}
              <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-amber-300">
                    Trick B · Flat Keys (♭): Just Read the Second-to-Last Flat!
                  </h4>
                  <p className="text-xs leading-relaxed text-zinc-300">
                    <strong>How to do it:</strong> Whenever you see <strong>2 or more flats</strong>
                    , don&apos;t move up or down at all—just look at the{' '}
                    <strong>second-to-last flat</strong> (the one right before the rightmost flat).
                    Its letter name <em>literally is</em> the name of the Major key! The only one to
                    memorize by heart is <strong>1 flat (B♭) = F Major</strong> (because with only
                    one flat, there is no second-to-last flat).
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {[
                    {
                      keySig: 'F',
                      count: '1 Flat',
                      flats: ['B♭'],
                      targetIdx: -1,
                      result: 'F Major',
                      stepExplain: 'Special case (only 1 flat) → memorize F Major',
                    },
                    {
                      keySig: 'Bb',
                      count: '2 Flats',
                      flats: ['B♭', 'E♭'],
                      targetIdx: 0,
                      result: 'B♭ Major',
                      stepExplain: '2nd-to-last flat is B♭ → B♭ Major',
                    },
                    {
                      keySig: 'Eb',
                      count: '3 Flats',
                      flats: ['B♭', 'E♭', 'A♭'],
                      targetIdx: 1,
                      result: 'E♭ Major',
                      stepExplain: '2nd-to-last flat is E♭ → E♭ Major',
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
                          <span className="text-[11px] text-zinc-400">① Flats:</span>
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
              {/* 3C: Relative Minor — Every Key Signature Has Two Keys! */}
              <div className="space-y-3 rounded-xl border border-violet-500/30 bg-violet-500/5 p-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-violet-300">
                    Trick C · Relative Minor: Every Key Signature Belongs to Two Keys!
                  </h4>
                  <p className="text-xs leading-relaxed text-zinc-300">
                    Every Major key shares its <em>exact same notes and key signature</em> with a{' '}
                    <strong className="text-violet-200">Relative Minor</strong> key. To find any
                    Major key&apos;s Relative Minor, simply go to <strong>scale note #6</strong> (or
                    step <strong>3 semitones down</strong> from the Major root—which is also why
                    chord <strong className="font-serif text-violet-200">vi</strong> in Lesson 7 is
                    always minor!):
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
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
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3"
                    >
                      <div className="text-[11px] font-semibold text-zinc-400">
                        <Note>{pair.sig}</Note>
                      </div>
                      <div className="flex items-center justify-between gap-1 text-xs font-bold">
                        <span className="text-sky-200">{pair.major}</span>
                        <span className="text-zinc-500">↔</span>
                        <span className="text-violet-200">{pair.minor}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => void playMelody(pair.majorNotes, 132)}
                          className="inline-flex items-center justify-center gap-1 rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-1 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/20"
                        >
                          <Play className="h-2.5 w-2.5 fill-current" />
                          Major
                        </button>
                        <button
                          type="button"
                          onClick={() => void playMelody(pair.minorNotes, 132)}
                          className="inline-flex items-center justify-center gap-1 rounded-md border border-violet-500/35 bg-violet-500/10 px-2 py-1 text-[10px] font-semibold text-violet-200 hover:bg-violet-500/20"
                        >
                          <Play className="h-2.5 w-2.5 fill-current" />
                          Minor
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 4. 7 Common Key Signatures Visual Gallery */}
            <div className="space-y-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
              <h3 className="text-sm font-bold text-zinc-100">
                4. Visual Gallery: The 7 Most Common Key Signatures (Major &amp; Relative Minor)
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    key: 'C',
                    title: 'C Major / A minor',
                    sub: '0 sharps / flats',
                    kind: 'none' as const,
                    notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
                  },
                  {
                    key: 'G',
                    title: 'G Major / E minor',
                    sub: '1♯ · F♯',
                    kind: 'sharp' as const,
                    notes: ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'],
                  },
                  {
                    key: 'D',
                    title: 'D Major / B minor',
                    sub: '2♯ · F♯, C♯',
                    kind: 'sharp' as const,
                    notes: ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'],
                  },
                  {
                    key: 'A',
                    title: 'A Major / F♯ minor',
                    sub: '3♯ · F♯, C♯, G♯',
                    kind: 'sharp' as const,
                    notes: ['A3', 'B3', 'C#4', 'D4', 'E4', 'F#4', 'G#4', 'A4'],
                  },
                  {
                    key: 'F',
                    title: 'F Major / D minor',
                    sub: '1♭ · B♭',
                    kind: 'flat' as const,
                    notes: ['F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5'],
                  },
                  {
                    key: 'Bb',
                    title: 'B♭ Major / G minor',
                    sub: '2♭ · B♭, E♭',
                    kind: 'flat' as const,
                    notes: ['Bb3', 'C4', 'D4', 'Eb4', 'F4', 'G4', 'A4', 'Bb4'],
                  },
                  {
                    key: 'Eb',
                    title: 'E♭ Major / C minor',
                    sub: '3♭ · B♭, E♭, A♭',
                    kind: 'flat' as const,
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
                          <Note>{ks.sub}</Note>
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
      })()}

      {/* ===================================================================== */}
      {/* LESSON 7: CHORDS & ROMAN NUMERAL PROGRESSIONS                         */}
      {/* ===================================================================== */}
      {lesson === 'chords' && (() => {
        const activeKeyObj =
          DIATONIC_KEYS.find((k) => k.key === selectedRomanKey) ?? DIATONIC_KEYS[0];
        const activeChord = activeKeyObj.chords[selectedRomanIdx] ?? activeKeyObj.chords[0];

        // Scale degree indices used to build this triad ("Pick 1, skip 1, pick 1, skip 1, pick 1")
        const pickedDegrees = new Set<number>([
          activeChord.stepIdx,
          (activeChord.stepIdx + 2) % 7,
          (activeChord.stepIdx + 4) % 7,
        ]);

        const chordHighlights: Record<number, PianoHighlight> = {};
        const roleBadges = ['R', '3', '5'];
        const chordTone: PianoHighlight['tone'] =
          activeChord.quality === 'Major'
            ? 'scale'
            : activeChord.quality === 'minor'
              ? 'minor'
              : 'dim';
        activeChord.midis.forEach((midi, idx) => {
          const prettyLabel = formatNoteSymbol(activeChord.notes[idx].replace(/\d+$/, ''));
          chordHighlights[midi] = {
            badge: roleBadges[idx],
            label: prettyLabel,
            tone:
              idx === 0
                ? 'root'
                : prettyLabel.includes('♯')
                  ? 'sharp'
                  : prettyLabel.includes('♭')
                    ? 'flat'
                    : chordTone,
          };
        });

        return (
          <div className="space-y-5">
            <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
              <h2 className="text-base font-bold text-zinc-50">
                Lesson 7: Building Triads &amp; Understanding Roman Numerals
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                A <strong>Triad</strong> is a 3-note chord built by stacking every other letter on
                the staff (<strong>Root + 3rd + 5th</strong>—like <Note>C</Note> – <Note>E</Note> –{' '}
                <Note>G</Note>). Just one semitone on the middle note changes the entire mood from
                bright <strong>Major</strong> to moody <strong>Minor</strong>.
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
                      just as the letter: <Note>C</Note>, <Note>F</Note>, <Note>G</Note>.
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
                      <strong className="text-violet-200">m</strong>: <Note>Cm</Note>,{' '}
                      <Note>Am</Note>, <Note>Dm</Note>.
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
                  caption="C Minor Triad: C4 – E♭4 – G4 (only E → E♭ changed!)"
                />
              </div>
            </div>

            {/* Visual Guide: Decoding Roman Numerals */}
            <div className="space-y-5 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-emerald-300">
                  How to Read Roman Numerals (I, ii, IV, V, vi) — Visual Guide
                </h3>
                <p className="text-xs leading-relaxed text-zinc-300">
                  Instead of memorizing chords separately for every song key, musicians label each
                  chord in a scale with a <strong>Roman numeral</strong>. Every Roman numeral packs{' '}
                  <strong>two visual clues</strong> into one symbol:
                </p>
              </div>

              {/* Visual Anatomy Cards */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="flex items-center gap-4 rounded-xl border border-sky-500/35 bg-sky-500/10 p-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-sky-400/50 bg-zinc-950 font-serif text-2xl font-bold text-sky-200">
                    IV
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="font-bold text-sky-200">UPPERCASE = Major Chord</div>
                    <div className="text-zinc-300">
                      <strong>Number (4)</strong> = starts on scale note #4
                    </div>
                    <div className="font-mono text-[11px] text-sky-300">
                      Spacing: 4 + 3 semitones (bright)
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-violet-500/35 bg-violet-500/10 p-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-violet-400/50 bg-zinc-950 font-serif text-2xl font-bold text-violet-200">
                    ii
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="font-bold text-violet-200">lowercase = Minor Chord</div>
                    <div className="text-zinc-300">
                      <strong>Number (2)</strong> = starts on scale note #2
                    </div>
                    <div className="font-mono text-[11px] text-violet-300">
                      Spacing: 3 + 4 semitones (moody)
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-amber-400/50 bg-zinc-950 font-serif text-2xl font-bold text-amber-200">
                    vii°
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="font-bold text-amber-200">lowercase + ° = Diminished</div>
                    <div className="text-zinc-300">
                      <strong>Number (7)</strong> = starts on scale note #7
                    </div>
                    <div className="font-mono text-[11px] text-amber-300">
                      Spacing: 3 + 3 semitones (tense)
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Visual Diatonic Chord Explorer */}
              <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-950/75 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-zinc-100">
                      Interactive Explorer: Click Any Roman Numeral to See Why It&apos;s Major or
                      Minor!
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      Every chord uses <em>only notes inside the scale</em> (pick 1, skip 1, pick 1,
                      skip 1, pick 1). The piano&apos;s natural key spacing automatically makes{' '}
                      <strong>I, IV, V</strong> Major and <strong>ii, iii, vi</strong> minor!
                    </p>
                  </div>

                  {/* Key Switcher */}
                  <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
                    {DIATONIC_KEYS.map((k) => (
                      <button
                        key={k.key}
                        type="button"
                        onClick={() => setSelectedRomanKey(k.key)}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                          selectedRomanKey === k.key
                            ? 'bg-indigo-500 text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {k.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 7 Selectable Roman Numeral Buttons */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {activeKeyObj.chords.map((d, idx) => {
                    const isSelected = idx === selectedRomanIdx;
                    const baseStyle =
                      d.quality === 'Major'
                        ? isSelected
                          ? 'border-sky-400 bg-sky-500/25 ring-2 ring-sky-400/40'
                          : 'border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20'
                        : d.quality === 'minor'
                          ? isSelected
                            ? 'border-violet-400 bg-violet-500/25 ring-2 ring-violet-400/40'
                            : 'border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20'
                          : isSelected
                            ? 'border-amber-400 bg-amber-500/25 ring-2 ring-amber-400/40'
                            : 'border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20';

                    return (
                      <button
                        key={d.numeral}
                        type="button"
                        onClick={async () => {
                          setSelectedRomanIdx(idx);
                          await pianoAudio.unlock();
                          pianoAudio.playChord(d.midis, '2n', 0.78);
                        }}
                        className={`flex flex-col items-center rounded-xl border p-2.5 transition ${baseStyle}`}
                      >
                        <span className="font-mono text-[10px] text-zinc-400">#{idx + 1}</span>
                        <span className="font-serif text-lg font-bold text-zinc-50">
                          {d.numeral}
                        </span>
                        <span className="font-mono text-xs font-semibold text-indigo-200">
                          {d.chord}
                        </span>
                        <span className="text-[10px] text-zinc-400">{d.quality}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Visual Breakdown for the Selected Roman Numeral */}
                <div className="space-y-4 rounded-xl border border-zinc-800/90 bg-zinc-900/75 p-4">
                  {/* Top Row: Scale "Pick 1, Skip 1" Strip + Formula Pill */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        Step A · Pick every other note from {activeKeyObj.label}:
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {activeKeyObj.scaleNotes.map((letter, idx) => {
                          const isRoot = idx === activeChord.stepIdx;
                          const isPicked = pickedDegrees.has(idx);
                          return (
                            <div
                              key={`${letter}-${idx}`}
                              className={`flex flex-col items-center rounded-lg border px-2.5 py-1.5 font-mono text-xs transition ${
                                isRoot
                                  ? 'border-emerald-400 bg-emerald-500/25 font-bold text-emerald-100'
                                  : isPicked
                                    ? 'border-indigo-400 bg-indigo-500/25 font-bold text-indigo-100'
                                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-600'
                              }`}
                            >
                              <span className="text-[9px]">#{idx + 1}</span>
                              <span>{letter}</span>
                              <span className="text-[9px] font-sans">
                                {isRoot ? 'Root' : isPicked ? 'Pick' : 'skip'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        await pianoAudio.unlock();
                        pianoAudio.playChord(activeChord.midis, '2n', 0.8);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Hear {activeChord.numeral} ({activeChord.chord})
                    </button>
                  </div>

                  {/* Step B: Visual Semitone Gap Chain */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Step B · Count the semitones between the 3 notes:
                    </div>
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-xs">
                      <span className="rounded-lg border border-emerald-400/60 bg-emerald-500/20 px-2.5 py-1 font-semibold">
                        <Note>{activeChord.notes[0].replace(/\d+$/, '')}</Note>
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                          activeChord.gap1 === 4
                            ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                            : 'border-violet-400/60 bg-violet-500/20 text-violet-200'
                        }`}
                      >
                        +{activeChord.gap1} semi ({activeChord.gap1 === 4 ? 'M3' : 'm3'}) →
                      </span>
                      <span className="rounded-lg border border-indigo-400/60 bg-indigo-500/20 px-2.5 py-1 font-semibold">
                        <Note>{activeChord.notes[1].replace(/\d+$/, '')}</Note>
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                          activeChord.gap2 === 4
                            ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                            : 'border-violet-400/60 bg-violet-500/20 text-violet-200'
                        }`}
                      >
                        +{activeChord.gap2} semi ({activeChord.gap2 === 4 ? 'M3' : 'm3'}) →
                      </span>
                      <span className="rounded-lg border border-indigo-400/60 bg-indigo-500/20 px-2.5 py-1 font-semibold">
                        <Note>{activeChord.notes[2].replace(/\d+$/, '')}</Note>
                      </span>
                      <span className="text-zinc-500">=</span>
                      <span
                        className={`rounded-lg border px-3 py-1 font-bold ${
                          activeChord.quality === 'Major'
                            ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                            : activeChord.quality === 'minor'
                              ? 'border-violet-400/60 bg-violet-500/20 text-violet-200'
                              : 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                        }`}
                      >
                        {activeChord.chord} ({activeChord.quality}) →{' '}
                        <span className="font-serif text-sm">{activeChord.numeral}</span>
                      </span>
                    </div>
                  </div>

                  {/* Step C: Live Piano Keyboard + Sheet Music Side-by-Side */}
                  <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-3">
                    <div className="space-y-1.5 lg:col-span-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        Step C · On the Piano (R = Root, 3 = 3rd, 5 = 5th):
                      </div>
                      <LessonPianoDiagram highlights={chordHighlights} />
                    </div>
                    <div className="space-y-1.5 lg:col-span-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                        On the Staff:
                      </div>
                      <StaffDisplay
                        clef="treble"
                        compact
                        keySignature={activeKeyObj.key}
                        events={[{ notes: [...activeChord.notes], duration: 'w' }]}
                        caption={`${activeChord.numeral} = ${activeChord.chord} (${activeChord.notes.map((n) => formatNoteSymbol(n.replace(/\d+$/, ''))).join('–')})`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Transposition Payoff: Hear ii - V - I in 3 keys */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3">
                <div className="space-y-0.5 text-xs">
                  <div className="font-semibold text-emerald-300">
                    The Payoff: One Roman Numeral Pattern Works in Every Key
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
        );
      })()}

      {/* Sequential Lesson Footer Navigation */}
      <footer className="flex items-center justify-between gap-3 border-t border-zinc-800/80 pt-4">
        <div>
          {prevLesson && (
            <button
              type="button"
              onClick={() => handleSelectLesson(prevLesson.id)}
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
              onClick={() => handleSelectLesson(nextLesson.id)}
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
