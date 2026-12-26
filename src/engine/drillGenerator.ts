import { Chord, Key, Midi, Note } from 'tonal';
import type { CardDefinition, InputMode, ModuleType } from '../db/types';

export type DrillInputFilter = 'all' | 'piano' | 'quiz';
export type DrillAdvanceMode = 'auto' | 'manual';
export type DrillCategory = 'reading' | 'harmony' | 'ear';

export interface DrillTopicInfo {
  id: string;
  category: DrillCategory;
  module: ModuleType;
  label: string;
  description: string;
  supportedInputs: ReadonlyArray<'piano' | 'quiz'>;
  defaultEnabled: boolean;
}

export interface DrillPreset {
  id: string;
  label: string;
  description: string;
  topicIds: readonly string[];
  inputFilter?: DrillInputFilter;
}

export interface DrillTopicStat {
  topicId: string;
  totalAnswered: number;
  correctFirstTry: number;
  bestStreak: number;
  lastPracticedAt: number;
}

export interface GeneratedDrill {
  card: CardDefinition;
  topicId: string;
  topicLabel: string;
  /** Uniquely identifies this musical prompt so back-to-back repeats never occur */
  signature: string;
}

export const DRILL_CATEGORY_META: ReadonlyArray<{
  id: DrillCategory;
  label: string;
  description: string;
}> = [
  {
    id: 'reading',
    label: 'Reading & Theory',
    description: 'Notes, accidentals, key signatures & visual intervals generated fresh every time',
  },
  {
    id: 'harmony',
    label: 'Chords & Progressions',
    description: 'Random roots, qualities, inversions, 7th chords & functional progressions',
  },
  {
    id: 'ear',
    label: 'Ear Training',
    description: 'Audio-first interval & triad quality recognition from randomized pitches',
  },
];

export const DRILL_TOPICS: readonly DrillTopicInfo[] = [
  {
    id: 'treble-notes',
    category: 'reading',
    module: 'notation',
    label: 'Treble Clef Notes',
    description: 'Random C4–A5 notes on the treble staff (Play or Name)',
    supportedInputs: ['piano', 'quiz'],
    defaultEnabled: true,
  },
  {
    id: 'bass-notes',
    category: 'reading',
    module: 'notation',
    label: 'Bass Clef Notes',
    description: 'Random E2–C4 notes on the bass staff (Play or Name)',
    supportedInputs: ['piano', 'quiz'],
    defaultEnabled: false,
  },
  {
    id: 'accidentals',
    category: 'reading',
    module: 'notation',
    label: 'Sharps & Flats',
    description: 'Randomized sharp & flat notes across treble and bass staves',
    supportedInputs: ['piano', 'quiz'],
    defaultEnabled: true,
  },
  {
    id: 'key-signatures',
    category: 'reading',
    module: 'notation',
    label: 'Key Signatures',
    description: 'Identify randomized Major & Relative Minor keys (up to 4♯ / 4♭)',
    supportedInputs: ['quiz'],
    defaultEnabled: true,
  },
  {
    id: 'visual-intervals',
    category: 'reading',
    module: 'notation',
    label: 'Visual Intervals',
    description: 'Spot m2 through P8 intervals from randomized starting pitches',
    supportedInputs: ['piano', 'quiz'],
    defaultEnabled: true,
  },
  {
    id: 'triads',
    category: 'harmony',
    module: 'chords',
    label: 'Triads (Maj, Min, Dim, Aug)',
    description: 'Build from chord symbols or read off the staff across 12 keys',
    supportedInputs: ['piano', 'quiz'],
    defaultEnabled: true,
  },
  {
    id: 'chord-inversions',
    category: 'harmony',
    module: 'chords',
    label: 'Chord Inversions',
    description: '1st & 2nd inversions with bass-note enforcement on the piano',
    supportedInputs: ['piano', 'quiz'],
    defaultEnabled: false,
  },
  {
    id: 'seventh-chords',
    category: 'harmony',
    module: 'chords',
    label: 'Seventh Chords',
    description: 'Maj7, Dominant 7, Min7, Half-Dim7 & Dim7 from random roots',
    supportedInputs: ['piano', 'quiz'],
    defaultEnabled: false,
  },
  {
    id: 'progressions',
    category: 'harmony',
    module: 'progressions',
    label: 'Chord Progressions',
    description: 'Play or analyze ii–V–I, I–V–vi–IV, I–IV–V in random keys',
    supportedInputs: ['piano', 'quiz'],
    defaultEnabled: false,
  },
  {
    id: 'ear-training',
    category: 'ear',
    module: 'notation',
    label: 'Ear: Intervals & Triads',
    description: 'Audio-only intervals (m2–P8) and triad qualities from random roots',
    supportedInputs: ['quiz'],
    defaultEnabled: false,
  },
];

export const DRILL_PRESETS: readonly DrillPreset[] = [
  {
    id: 'core-fundamentals',
    label: 'Core Mix',
    description: 'Treble, accidentals, key sigs, intervals & triads',
    topicIds: ['treble-notes', 'accidentals', 'key-signatures', 'visual-intervals', 'triads'],
  },
  {
    id: 'piano-hands-on',
    label: 'Piano Hands-On',
    description: 'Pure keyboard play: notes, triads, inversions & 7ths',
    topicIds: ['treble-notes', 'bass-notes', 'accidentals', 'triads', 'chord-inversions', 'seventh-chords'],
    inputFilter: 'piano',
  },
  {
    id: 'sight-reading-notes',
    label: 'Note & Clef Sprint',
    description: 'Treble, bass, accidentals & visual intervals',
    topicIds: ['treble-notes', 'bass-notes', 'accidentals', 'visual-intervals'],
  },
  {
    id: 'harmony-lab',
    label: 'Harmony Lab',
    description: 'Triads, inversions, 7th chords & progressions',
    topicIds: ['triads', 'chord-inversions', 'seventh-chords', 'progressions'],
  },
  {
    id: 'ear-workout',
    label: 'Ear & Intervals',
    description: 'Audio-first intervals, triad qualities & visual intervals',
    topicIds: ['ear-training', 'visual-intervals'],
    inputFilter: 'quiz',
  },
];

const TOPIC_MAP = new Map(DRILL_TOPICS.map((t) => [t.id, t]));

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function prettyAccidental(name: string): string {
  return name.replace(/#/g, '♯').replace(/([A-G])b/g, '$1♭');
}

function resolveMode(
  filter: DrillInputFilter,
  available: readonly ('piano' | 'quiz')[],
  quizMode: 'text' | 'multiple_choice'
): InputMode {
  const allowed =
    filter === 'all' ? available : available.filter((m) => m === filter);
  const chosen = allowed.length > 0 ? pickRandom(allowed) : available[0];
  return chosen === 'piano' ? 'midi_or_qwerty' : quizMode;
}

function makeChoices(correct: string, pool: readonly string[], count = 4): string[] {
  const distractors = shuffle(pool.filter((p) => p !== correct)).slice(0, count - 1);
  return shuffle([correct, ...distractors]);
}

// ---------------------------------------------------------------------------
// 1. Treble & Bass Natural Notes
// ---------------------------------------------------------------------------

const TREBLE_NATURALS = [
  'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4',
  'C5', 'D5', 'E5', 'F5', 'G5', 'A5',
] as const;

const BASS_NATURALS = [
  'E2', 'F2', 'G2', 'A2', 'B2',
  'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4',
] as const;

function notePositionHint(pitch: string, clef: 'treble' | 'bass'): string {
  const letter = pitch.slice(0, -1);
  if (clef === 'treble') {
    const hints: Record<string, string> = {
      C4: 'Middle C sits on the first ledger line just below the treble staff.',
      D4: 'D4 hangs directly beneath the bottom line (E4) of the treble staff.',
      E4: 'E4 is the bottom line of the treble staff (Every Good Boy Does Fine).',
      F4: 'F4 is the first space of the treble staff (FACE).',
      G4: 'G4 sits on the 2nd line — right where the G-clef spiral wraps around.',
      A4: 'A4 is the 2nd space of the treble staff (FACE).',
      B4: 'B4 is the middle (3rd) line of the treble staff.',
      C5: 'C5 is the 3rd space of the treble staff (FACE).',
      D5: 'D5 is the 4th line of the treble staff.',
      E5: 'E5 is the top space of the treble staff (FACE).',
      F5: 'F5 is the top (5th) line of the treble staff.',
      G5: 'G5 sits directly on top of the 5th line of the treble staff.',
      A5: 'A5 sits on the first ledger line above the treble staff.',
    };
    return hints[pitch] ?? `${letter} (${pitch}) on the treble staff.`;
  }
  const bassHints: Record<string, string> = {
    E2: 'E2 sits on the first ledger line below the bass staff.',
    F2: 'F2 hangs just beneath the bottom line (G2) of the bass staff.',
    G2: 'G2 is the bottom line of the bass staff (Good Boys Do Fine Always).',
    A2: 'A2 is the 1st space of the bass staff (All Cows Eat Grass).',
    B2: 'B2 is the 2nd line of the bass staff.',
    C3: 'C3 is the 2nd space of the bass staff (All Cows Eat Grass).',
    D3: 'D3 is the middle (3rd) line of the bass staff.',
    E3: 'E3 is the 3rd space of the bass staff (All Cows Eat Grass).',
    F3: 'F3 sits on the 4th line — right between the two dots of the Bass (F) Clef.',
    G3: 'G3 is the top space of the bass staff (All Cows Eat Grass).',
    A3: 'A3 is the top (5th) line of the bass staff.',
    B3: 'B3 sits directly above the top line of the bass staff.',
    C4: 'Middle C sits on the first ledger line above the bass staff.',
  };
  return bassHints[pitch] ?? `${letter} (${pitch}) on the bass staff.`;
}

function generateNaturalNoteDrill(
  clef: 'treble' | 'bass',
  filter: DrillInputFilter,
  seq: number
): GeneratedDrill {
  const pool = clef === 'treble' ? TREBLE_NATURALS : BASS_NATURALS;
  const pitch = pickRandom(pool);
  const midi = Midi.toMidi(pitch) ?? 60;
  const letter = pitch.replace(/\d+$/, '');
  const inputMode = resolveMode(filter, ['piano', 'quiz'], 'text');
  const topicId = clef === 'treble' ? 'treble-notes' : 'bass-notes';

  const label =
    inputMode === 'midi_or_qwerty'
      ? `Play this ${clef} clef note on the piano`
      : `Name this ${clef} clef note`;

  return {
    topicId,
    topicLabel: TOPIC_MAP.get(topicId)!.label,
    signature: `${topicId}:${pitch}:${inputMode}`,
    card: {
      id: `drill-${topicId}-${seq}`,
      conceptId: topicId,
      module: 'notation',
      subTopic: topicId,
      inputMode,
      promptData: {
        clef,
        events: [{ notes: [pitch], duration: 'q' }],
        label,
      },
      expectedAnswer: {
        midiNotes: [midi],
        matchMode: 'exact_midi',
        canonicalText: letter,
        textAliases: [pitch],
      },
      explanation: `${pitch}: ${notePositionHint(pitch, clef)}`,
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Sharps & Flats (Accidentals)
// ---------------------------------------------------------------------------

const ACCIDENTAL_POOL: ReadonlyArray<{ pitch: string; clef: 'treble' | 'bass' }> = [
  { pitch: 'C#4', clef: 'treble' },
  { pitch: 'Eb4', clef: 'treble' },
  { pitch: 'F#4', clef: 'treble' },
  { pitch: 'Ab4', clef: 'treble' },
  { pitch: 'G#4', clef: 'treble' },
  { pitch: 'Bb4', clef: 'treble' },
  { pitch: 'C#5', clef: 'treble' },
  { pitch: 'Eb5', clef: 'treble' },
  { pitch: 'F#5', clef: 'treble' },
  { pitch: 'Db5', clef: 'treble' },
  { pitch: 'F#3', clef: 'bass' },
  { pitch: 'Bb2', clef: 'bass' },
  { pitch: 'Eb3', clef: 'bass' },
  { pitch: 'C#3', clef: 'bass' },
  { pitch: 'Ab2', clef: 'bass' },
  { pitch: 'G#3', clef: 'bass' },
];

function generateAccidentalDrill(filter: DrillInputFilter, seq: number): GeneratedDrill {
  const pick = pickRandom(ACCIDENTAL_POOL);
  const midi = Midi.toMidi(pick.pitch) ?? 61;
  const pc = pick.pitch.replace(/\d+$/, '');
  const baseLetter = pc[0];
  const isSharp = pc.includes('#');
  const inputMode = resolveMode(filter, ['piano', 'quiz'], 'text');

  return {
    topicId: 'accidentals',
    topicLabel: TOPIC_MAP.get('accidentals')!.label,
    signature: `accidentals:${pick.pitch}:${inputMode}`,
    card: {
      id: `drill-acc-${seq}`,
      conceptId: 'accidentals',
      module: 'notation',
      subTopic: 'accidentals',
      inputMode,
      promptData: {
        clef: pick.clef,
        events: [{ notes: [pick.pitch], duration: 'q' }],
        label:
          inputMode === 'midi_or_qwerty'
            ? `Play ${pick.clef === 'bass' ? 'this bass' : 'this treble'} accidental note`
            : `Name this ${isSharp ? 'sharp' : 'flat'} note (use # or b)`,
      },
      expectedAnswer: {
        midiNotes: [midi],
        matchMode: 'exact_midi',
        canonicalText: pc,
        textAliases: [pick.pitch],
        strictEnharmonic: true,
      },
      explanation: `${prettyAccidental(pick.pitch)} is ${baseLetter}${pick.pitch.slice(-1)} ${
        isSharp ? 'raised' : 'lowered'
      } by 1 half step (1 adjacent key ${isSharp ? 'right' : 'left'}).`,
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Key Signatures (Major & Relative Minor)
// ---------------------------------------------------------------------------

interface KeySigSpec {
  vfKey: string;
  major: string;
  minor: string;
  accidentalsText: string;
  trick: string;
}

const KEY_SIG_SPECS: readonly KeySigSpec[] = [
  { vfKey: 'C', major: 'C Major', minor: 'A Minor', accidentalsText: '0 sharps / 0 flats', trick: 'No sharps or flats = C Major (or its relative minor, A Minor — 3 half steps down).' },
  { vfKey: 'G', major: 'G Major', minor: 'E Minor', accidentalsText: '1♯ (F♯)', trick: 'Last sharp is F♯ → go 1 half step up to G Major (relative minor: E Minor).' },
  { vfKey: 'D', major: 'D Major', minor: 'B Minor', accidentalsText: '2♯ (F♯, C♯)', trick: 'Last sharp is C♯ → go 1 half step up to D Major (relative minor: B Minor).' },
  { vfKey: 'A', major: 'A Major', minor: 'F♯ Minor', accidentalsText: '3♯ (F♯, C♯, G♯)', trick: 'Last sharp is G♯ → go 1 half step up to A Major (relative minor: F♯ Minor).' },
  { vfKey: 'E', major: 'E Major', minor: 'C♯ Minor', accidentalsText: '4♯ (F♯, C♯, G♯, D♯)', trick: 'Last sharp is D♯ → go 1 half step up to E Major (relative minor: C♯ Minor).' },
  { vfKey: 'F', major: 'F Major', minor: 'D Minor', accidentalsText: '1♭ (B♭)', trick: '1 flat (B♭) is the classic exception to memorize: F Major (relative minor: D Minor).' },
  { vfKey: 'Bb', major: 'B♭ Major', minor: 'G Minor', accidentalsText: '2♭ (B♭, E♭)', trick: 'Second-to-last flat is B♭ → B♭ Major (relative minor: G Minor).' },
  { vfKey: 'Eb', major: 'E♭ Major', minor: 'C Minor', accidentalsText: '3♭ (B♭, E♭, A♭)', trick: 'Second-to-last flat is E♭ → E♭ Major (relative minor: C Minor).' },
  { vfKey: 'Ab', major: 'A♭ Major', minor: 'F Minor', accidentalsText: '4♭ (B♭, E♭, A♭, D♭)', trick: 'Second-to-last flat is A♭ → A♭ Major (relative minor: F Minor).' },
];

function generateKeySignatureDrill(seq: number): GeneratedDrill {
  const spec = pickRandom(KEY_SIG_SPECS);
  const askMinor = Math.random() < 0.38;
  const clef = Math.random() < 0.28 ? 'bass' : 'treble';
  const answer = askMinor ? spec.minor : spec.major;
  const pool = KEY_SIG_SPECS.map((k) => (askMinor ? k.minor : k.major));
  const choices = makeChoices(answer, pool, 4);

  return {
    topicId: 'key-signatures',
    topicLabel: TOPIC_MAP.get('key-signatures')!.label,
    signature: `key-sig:${spec.vfKey}:${askMinor ? 'min' : 'maj'}:${clef}`,
    card: {
      id: `drill-keysig-${seq}`,
      conceptId: 'key-signatures',
      module: 'notation',
      subTopic: 'key-signatures',
      inputMode: 'multiple_choice',
      promptData: {
        clef,
        keySignature: spec.vfKey,
        events: [],
        label: askMinor
          ? 'Which Natural Minor key uses this key signature?'
          : 'Which Major key uses this key signature?',
      },
      expectedAnswer: {
        canonicalText: answer,
        choices,
      },
      explanation: `${spec.accidentalsText} → ${spec.major} / ${spec.minor}. ${spec.trick}`,
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Visual Intervals (Procedural roots + proper tonal diatonic spelling)
// ---------------------------------------------------------------------------

interface IntervalSpec {
  tonal: string;
  name: string;
  short: string;
  semitones: number;
  tip: string;
}

const INTERVAL_SPECS: readonly IntervalSpec[] = [
  { tonal: '2m', name: 'Minor 2nd (m2)', short: 'm2', semitones: 1, tip: '1 half step (adjacent keys, e.g. E→F or C→D♭).' },
  { tonal: '2M', name: 'Major 2nd (M2)', short: 'M2', semitones: 2, tip: '2 half steps (1 whole step — skips 1 piano key).' },
  { tonal: '3m', name: 'Minor 3rd (m3)', short: 'm3', semitones: 3, tip: '3 half steps — line-to-next-line or space-to-next-space.' },
  { tonal: '3M', name: 'Major 3rd (M3)', short: 'M3', semitones: 4, tip: '4 half steps — bright bottom of a Major triad.' },
  { tonal: '4P', name: 'Perfect 4th (P4)', short: 'P4', semitones: 5, tip: '5 half steps — "Here Comes the Bride".' },
  { tonal: '4A', name: 'Tritone (A4 / d5)', short: 'TT', semitones: 6, tip: '6 half steps — splits the octave exactly in half.' },
  { tonal: '5P', name: 'Perfect 5th (P5)', short: 'P5', semitones: 7, tip: '7 half steps — "Star Wars" / power chord.' },
  { tonal: '6m', name: 'Minor 6th (m6)', short: 'm6', semitones: 8, tip: '8 half steps — 1 half step wider than a Perfect 5th.' },
  { tonal: '6M', name: 'Major 6th (M6)', short: 'M6', semitones: 9, tip: '9 half steps — "My Bonnie Lies Over the Ocean".' },
  { tonal: '7m', name: 'Minor 7th (m7)', short: 'm7', semitones: 10, tip: '10 half steps — 1 whole step shy of an octave.' },
  { tonal: '7M', name: 'Major 7th (M7)', short: 'M7', semitones: 11, tip: '11 half steps — just 1 half step shy of an octave.' },
  { tonal: '8P', name: 'Perfect Octave (P8)', short: 'P8', semitones: 12, tip: '12 half steps — same note letter, 1 octave higher.' },
];

const INTERVAL_ROOTS_TREBLE = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'Bb4'] as const;
const INTERVAL_ROOTS_BASS = ['G2', 'A2', 'Bb2', 'C3', 'D3', 'E3'] as const;

function sanitizeSpelledNote(raw: string): string | null {
  if (!raw || raw.includes('##') || raw.includes('bb')) return null;
  // Avoid awkward white-key enharmonics like E#, Fb, B#, Cb in beginner/intermediate drills
  if (/^(E#|Fb|B#|Cb)\d+$/.test(raw)) return null;
  return raw;
}

function generateVisualIntervalDrill(filter: DrillInputFilter, seq: number): GeneratedDrill {
  const inputMode = resolveMode(filter, ['piano', 'quiz'], 'multiple_choice');
  const clef: 'treble' | 'bass' = Math.random() < 0.25 ? 'bass' : 'treble';
  const rootPool = clef === 'treble' ? INTERVAL_ROOTS_TREBLE : INTERVAL_ROOTS_BASS;

  let root = 'C4';
  let top = 'G4';
  let spec = INTERVAL_SPECS[6];

  for (let attempt = 0; attempt < 20; attempt++) {
    const candRoot = pickRandom(rootPool);
    const candSpec = pickRandom(INTERVAL_SPECS);
    const transposed = sanitizeSpelledNote(Note.transpose(candRoot, candSpec.tonal));
    const topMidi = transposed ? Midi.toMidi(transposed) : null;
    if (transposed && topMidi !== null && topMidi <= (clef === 'treble' ? 81 : 64)) {
      root = candRoot;
      top = transposed;
      spec = candSpec;
      break;
    }
  }

  const rootMidi = Midi.toMidi(root) ?? 60;
  const topMidi = Midi.toMidi(top) ?? 67;

  if (inputMode === 'midi_or_qwerty') {
    return {
      topicId: 'visual-intervals',
      topicLabel: TOPIC_MAP.get('visual-intervals')!.label,
      signature: `vis-int:${root}:${spec.tonal}:piano`,
      card: {
        id: `drill-visint-${seq}`,
        conceptId: 'visual-intervals',
        module: 'notation',
        subTopic: 'visual-intervals',
        inputMode: 'midi_or_qwerty',
        promptData: {
          clef,
          events: [
            { notes: [root], duration: 'h', muted: true },
            { notes: [], duration: 'h', ghostLabel: `? +${spec.short}` },
          ],
          revealedEvents: [
            { notes: [root], duration: 'h', muted: true },
            { notes: [top], duration: 'h' },
          ],
          referenceMidiNotes: [rootMidi],
          label: `Starting from ${prettyAccidental(root)}, play the missing note a ${spec.name} ABOVE`,
        },
        expectedAnswer: {
          midiNotes: [topMidi],
          matchMode: 'exact_midi',
          canonicalText: `${prettyAccidental(top)} (${spec.short} above ${prettyAccidental(root)})`,
        },
        explanation: `${prettyAccidental(root)} + ${spec.name} (${spec.semitones} semitones) = ${prettyAccidental(top)}. ${spec.tip}`,
      },
    };
  }

  const choices = makeChoices(
    spec.name,
    INTERVAL_SPECS.map((s) => s.name),
    4
  );

  return {
    topicId: 'visual-intervals',
    topicLabel: TOPIC_MAP.get('visual-intervals')!.label,
    signature: `vis-int:${root}:${spec.tonal}:quiz`,
    card: {
      id: `drill-visint-${seq}`,
      conceptId: 'visual-intervals',
      module: 'notation',
      subTopic: 'visual-intervals',
      inputMode: 'multiple_choice',
      promptData: {
        clef,
        events: [
          { notes: [root], duration: 'h' },
          { notes: [top], duration: 'h' },
        ],
        label: 'Identify this melodic interval on the staff',
      },
      expectedAnswer: {
        midiNotes: [rootMidi, topMidi],
        canonicalText: spec.name,
        choices,
      },
      explanation: `${prettyAccidental(root)} → ${prettyAccidental(top)} is a ${spec.name} (${spec.semitones} half steps). ${spec.tip}`,
    },
  };
}

// ---------------------------------------------------------------------------
// 5. Triads (Major, Minor, Diminished, Augmented)
// ---------------------------------------------------------------------------

const PRACTICAL_CHORD_ROOTS = ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab', 'F#', 'B'] as const;

interface TriadQualitySpec {
  suffix: string;
  label: string;
  formula: string;
  intervals: [string, string];
  weight: number;
}

const TRIAD_QUALITIES: readonly TriadQualitySpec[] = [
  { suffix: '', label: 'Major', formula: 'Root + M3 (4st) + P5 (7st)', intervals: ['3M', '5P'], weight: 4 },
  { suffix: 'm', label: 'Minor', formula: 'Root + m3 (3st) + P5 (7st)', intervals: ['3m', '5P'], weight: 4 },
  { suffix: 'dim', label: 'Diminished', formula: 'Root + m3 (3st) + d5 (6st)', intervals: ['3m', '5d'], weight: 2 },
  { suffix: 'aug', label: 'Augmented', formula: 'Root + M3 (4st) + A5 (8st)', intervals: ['3M', '5A'], weight: 1 },
];

function pickWeighted<T extends { weight: number }>(items: readonly T[]): T {
  const total = items.reduce((s, item) => s + item.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[0];
}

function buildChordNotesInOctave(root: string, intervals: readonly string[], octave = 4): string[] {
  const rootPitch = `${root}${octave}`;
  const rootMidi = Midi.toMidi(rootPitch) ?? 60;
  // Keep chords centered comfortably around C4–A5
  const adjOctave = rootMidi >= 69 ? octave - 1 : octave;
  const start = `${root}${adjOctave}`;
  const notes = [start];
  for (const iv of intervals) {
    const raw = Note.transpose(start, iv);
    const midi = Midi.toMidi(raw);
    if (midi !== null) {
      const clean = sanitizeSpelledNote(raw) ?? Midi.midiToNoteName(midi, { sharps: !root.includes('b') });
      notes.push(clean);
    }
  }
  return notes;
}

function generateTriadDrill(filter: DrillInputFilter, seq: number): GeneratedDrill {
  const root = pickRandom(PRACTICAL_CHORD_ROOTS);
  const quality = pickWeighted(TRIAD_QUALITIES);
  const symbol = `${root}${quality.suffix}`;
  const prettySym = prettyAccidental(symbol);
  const notes = buildChordNotesInOctave(root, quality.intervals, 4);
  const midis = notes.map((n) => Midi.toMidi(n) ?? 60);
  const noteLetters = notes.map((n) => prettyAccidental(n.replace(/\d+$/, ''))).join(' – ');

  const inputMode = resolveMode(filter, ['piano', 'quiz'], 'text');

  if (inputMode === 'midi_or_qwerty') {
    const symbolOnly = Math.random() < 0.65;
    return {
      topicId: 'triads',
      topicLabel: TOPIC_MAP.get('triads')!.label,
      signature: `triads:${symbol}:piano:${symbolOnly ? 'sym' : 'staff'}`,
      card: {
        id: `drill-triad-${seq}`,
        conceptId: 'triads',
        module: 'chords',
        subTopic: 'triads',
        inputMode: 'midi_or_qwerty',
        promptData: {
          clef: 'treble',
          events: [{ notes, duration: 'h' }],
          chordPrompt: symbolOnly
            ? {
                symbol: prettySym,
                badge: `${quality.label} Triad`,
                subtitle: 'Play all 3 notes together on the keyboard',
              }
            : undefined,
          label: symbolOnly
            ? `Build and play ${prettySym} from memory`
            : 'Sight-read and play this triad on the piano',
        },
        expectedAnswer: {
          midiNotes: midis,
          matchMode: 'pitch_class_set',
          canonicalText: `${prettySym} (${noteLetters})`,
        },
        explanation: `${prettySym} (${quality.label}) = ${noteLetters} · Formula: ${quality.formula}.`,
      },
    };
  }

  return {
    topicId: 'triads',
    topicLabel: TOPIC_MAP.get('triads')!.label,
    signature: `triads:${symbol}:text`,
    card: {
      id: `drill-triad-${seq}`,
      conceptId: 'triads',
      module: 'chords',
      subTopic: 'triads',
      inputMode: 'text',
      promptData: {
        clef: 'treble',
        events: [{ notes, duration: 'h' }],
        label: 'Identify this triad (e.g. C, Dm, Bdim, Caug)',
      },
      expectedAnswer: {
        midiNotes: midis,
        canonicalText: symbol,
      },
      explanation: `${prettySym} (${quality.label}) = ${noteLetters} · Formula: ${quality.formula}.`,
    },
  };
}

// ---------------------------------------------------------------------------
// 6. Chord Inversions (1st & 2nd inversion with bass-note enforcement!)
// ---------------------------------------------------------------------------

const INVERSION_ROOTS = ['C', 'G', 'F', 'D', 'A', 'E', 'Bb', 'Eb'] as const;

function generateInversionDrill(filter: DrillInputFilter, seq: number): GeneratedDrill {
  const root = pickRandom(INVERSION_ROOTS);
  const isMinor = Math.random() < 0.45;
  const inv: 1 | 2 = Math.random() < 0.5 ? 1 : 2;

  const baseIntervals: [string, string] = isMinor ? ['3m', '5P'] : ['3M', '5P'];
  const rootPosNotes = buildChordNotesInOctave(root, baseIntervals, 4);
  const rootPosMidis = rootPosNotes.map((n) => Midi.toMidi(n) ?? 60);

  // Rotate chord tones upward for 1st or 2nd inversion
  const rotatedMidis =
    inv === 1
      ? [rootPosMidis[1], rootPosMidis[2], rootPosMidis[0] + 12]
      : [rootPosMidis[2] - 12, rootPosMidis[0], rootPosMidis[1]];

  const useFlats = root.includes('b') || (isMinor && ['D', 'G', 'C', 'F'].includes(root));
  const voicedNotes = rotatedMidis.map((m) => Midi.midiToNoteName(m, { sharps: !useFlats }));
  const bassLetter = voicedNotes[0].replace(/\d+$/, '');
  const chordSym = `${root}${isMinor ? 'm' : ''}`;
  const slashSym = `${chordSym}/${bassLetter}`;
  const prettySlash = prettyAccidental(slashSym);
  const invLabel = inv === 1 ? '1st Inversion' : '2nd Inversion';
  const noteLetters = voicedNotes.map((n) => prettyAccidental(n.replace(/\d+$/, ''))).join(' – ');

  const inputMode = resolveMode(filter, ['piano', 'quiz'], 'multiple_choice');

  if (inputMode === 'midi_or_qwerty') {
    const symbolOnly = Math.random() < 0.6;
    return {
      topicId: 'chord-inversions',
      topicLabel: TOPIC_MAP.get('chord-inversions')!.label,
      signature: `inv:${slashSym}:piano:${symbolOnly ? 'sym' : 'staff'}`,
      card: {
        id: `drill-inv-${seq}`,
        conceptId: 'chord-inversions',
        module: 'chords',
        subTopic: 'chord-inversions',
        inputMode: 'midi_or_qwerty',
        promptData: {
          clef: 'treble',
          events: [{ notes: voicedNotes, duration: 'h' }],
          chordPrompt: symbolOnly
            ? {
                symbol: prettySlash,
                badge: invLabel,
                subtitle: `Put ${prettyAccidental(bassLetter)} as the lowest note`,
              }
            : undefined,
          label: symbolOnly
            ? `Play ${prettyAccidental(chordSym)} in ${invLabel} (${prettySlash})`
            : 'Play this inverted chord with the exact bass note on bottom',
        },
        expectedAnswer: {
          midiNotes: rotatedMidis,
          matchMode: 'inversion',
          canonicalText: `${prettySlash} (${invLabel})`,
        },
        explanation: `${prettySlash} is ${prettyAccidental(chordSym)} in ${invLabel} (${
          inv === 1 ? '3rd' : '5th'
        } in the bass): ${noteLetters}.`,
      },
    };
  }

  const correctChoice = `${prettyAccidental(chordSym)} · ${invLabel} (${prettySlash})`;
  const otherInv = inv === 1 ? '2nd Inversion' : '1st Inversion';
  const otherBass =
    inv === 1
      ? prettyAccidental(rootPosNotes[2].replace(/\d+$/, ''))
      : prettyAccidental(rootPosNotes[1].replace(/\d+$/, ''));
  const altQualitySym = prettyAccidental(`${root}${isMinor ? '' : 'm'}`);
  const choices = shuffle([
    correctChoice,
    `${prettyAccidental(chordSym)} · Root Position`,
    `${prettyAccidental(chordSym)} · ${otherInv} (${prettyAccidental(chordSym)}/${otherBass})`,
    `${altQualitySym} · ${invLabel}`,
  ]);

  return {
    topicId: 'chord-inversions',
    topicLabel: TOPIC_MAP.get('chord-inversions')!.label,
    signature: `inv:${slashSym}:quiz`,
    card: {
      id: `drill-inv-${seq}`,
      conceptId: 'chord-inversions',
      module: 'chords',
      subTopic: 'chord-inversions',
      inputMode: 'multiple_choice',
      promptData: {
        clef: 'treble',
        events: [{ notes: voicedNotes, duration: 'h' }],
        label: 'Identify this chord and its inversion',
      },
      expectedAnswer: {
        midiNotes: rotatedMidis,
        canonicalText: correctChoice,
        choices,
      },
      explanation: `Bottom-to-top notes are ${noteLetters} → ${prettyAccidental(chordSym)} with ${prettyAccidental(bassLetter)} in the bass (${invLabel}).`,
    },
  };
}

// ---------------------------------------------------------------------------
// 7. Seventh Chords (Maj7, Dom7, Min7, m7b5, dim7)
// ---------------------------------------------------------------------------

interface SeventhSpec {
  suffix: string;
  label: string;
  formula: string;
  intervals: [string, string, string];
  weight: number;
}

const SEVENTH_SPECS: readonly SeventhSpec[] = [
  { suffix: 'maj7', label: 'Major 7th', formula: 'Major triad + M7 (11st)', intervals: ['3M', '5P', '7M'], weight: 4 },
  { suffix: '7', label: 'Dominant 7th', formula: 'Major triad + m7 (10st)', intervals: ['3M', '5P', '7m'], weight: 4 },
  { suffix: 'm7', label: 'Minor 7th', formula: 'Minor triad + m7 (10st)', intervals: ['3m', '5P', '7m'], weight: 4 },
  { suffix: 'm7b5', label: 'Half-Diminished 7th', formula: 'Dim triad + m7 (10st)', intervals: ['3m', '5d', '7m'], weight: 2 },
  { suffix: 'dim7', label: 'Diminished 7th', formula: 'Dim triad + d7 (9st)', intervals: ['3m', '5d', '7d'], weight: 1 },
];

const SEVENTH_ROOTS = ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb'] as const;

function generateSeventhDrill(filter: DrillInputFilter, seq: number): GeneratedDrill {
  const root = pickRandom(SEVENTH_ROOTS);
  const spec = pickWeighted(SEVENTH_SPECS);
  const symbol = `${root}${spec.suffix}`;
  const prettySym = prettyAccidental(symbol);
  const notes = buildChordNotesInOctave(root, spec.intervals, 4);
  const midis = notes.map((n) => Midi.toMidi(n) ?? 60);
  const noteLetters = notes.map((n) => prettyAccidental(n.replace(/\d+$/, ''))).join(' – ');

  const inputMode = resolveMode(filter, ['piano', 'quiz'], 'text');

  if (inputMode === 'midi_or_qwerty') {
    const symbolOnly = Math.random() < 0.65;
    return {
      topicId: 'seventh-chords',
      topicLabel: TOPIC_MAP.get('seventh-chords')!.label,
      signature: `7th:${symbol}:piano:${symbolOnly ? 'sym' : 'staff'}`,
      card: {
        id: `drill-7th-${seq}`,
        conceptId: 'seventh-chords',
        module: 'chords',
        subTopic: 'seventh-chords',
        inputMode: 'midi_or_qwerty',
        promptData: {
          clef: 'treble',
          events: [{ notes, duration: 'h' }],
          chordPrompt: symbolOnly
            ? {
                symbol: prettySym,
                badge: `${spec.label} Chord`,
                subtitle: 'Build all 4 notes on the keyboard',
              }
            : undefined,
          label: symbolOnly
            ? `Build and play ${prettySym} on the piano`
            : 'Sight-read and play this 7th chord',
        },
        expectedAnswer: {
          midiNotes: midis,
          matchMode: 'pitch_class_set',
          canonicalText: `${prettySym} (${noteLetters})`,
        },
        explanation: `${prettySym} (${spec.label}) = ${noteLetters} · ${spec.formula}.`,
      },
    };
  }

  return {
    topicId: 'seventh-chords',
    topicLabel: TOPIC_MAP.get('seventh-chords')!.label,
    signature: `7th:${symbol}:text`,
    card: {
      id: `drill-7th-${seq}`,
      conceptId: 'seventh-chords',
      module: 'chords',
      subTopic: 'seventh-chords',
      inputMode: 'text',
      promptData: {
        clef: 'treble',
        events: [{ notes, duration: 'h' }],
        label: 'Identify this 7th chord (e.g. Cmaj7, G7, Dm7, Bm7b5)',
      },
      expectedAnswer: {
        midiNotes: midis,
        canonicalText: symbol,
      },
      explanation: `${prettySym} (${spec.label}) = ${noteLetters} · ${spec.formula}.`,
    },
  };
}

// ---------------------------------------------------------------------------
// 8. Chord Progressions in Randomized Keys
// ---------------------------------------------------------------------------

interface ProgressionTemplate {
  romans: string[];
  degrees: number[]; // 0-indexed scale degrees
  name: string;
}

const PROGRESSION_TEMPLATES: readonly ProgressionTemplate[] = [
  { romans: ['I', 'IV', 'V', 'I'], degrees: [0, 3, 4, 0], name: 'Classic Cadence' },
  { romans: ['ii', 'V', 'I'], degrees: [1, 4, 0], name: 'Jazz Turnaround' },
  { romans: ['I', 'V', 'vi', 'IV'], degrees: [0, 4, 5, 3], name: 'Pop Axis Progression' },
  { romans: ['I', 'vi', 'IV', 'V'], degrees: [0, 5, 3, 4], name: '50s Doo-Wop Progression' },
  { romans: ['vi', 'IV', 'I', 'V'], degrees: [5, 3, 0, 4], name: 'Minor-Start Axis' },
];

const PROGRESSION_KEYS = ['C', 'G', 'F', 'D', 'Bb', 'A', 'Eb'] as const;

function buildTriadFromSymbol(sym: string): { notes: string[]; midis: number[] } {
  const info = Chord.get(sym);
  const tonic = info.tonic ?? 'C';
  const intervals = info.intervals.slice(1); // omit '1P'
  const notes = buildChordNotesInOctave(tonic, intervals, 4);
  const midis = notes.map((n) => Midi.toMidi(n) ?? 60);
  return { notes, midis };
}

function generateProgressionDrill(filter: DrillInputFilter, seq: number): GeneratedDrill {
  const keyName = pickRandom(PROGRESSION_KEYS);
  const template = pickRandom(PROGRESSION_TEMPLATES);
  const majorKey = Key.majorKey(keyName);
  const chordSymbols = template.degrees.map((d) => majorKey.triads[d] ?? 'C');
  const built = chordSymbols.map(buildTriadFromSymbol);
  const romanStr = template.romans.join(' - ');
  const prettyChords = chordSymbols.map(prettyAccidental).join(' → ');

  const inputMode = resolveMode(filter, ['piano', 'quiz'], 'text');

  if (inputMode === 'midi_or_qwerty') {
    return {
      topicId: 'progressions',
      topicLabel: TOPIC_MAP.get('progressions')!.label,
      signature: `prog:${keyName}:${romanStr}:piano`,
      card: {
        id: `drill-prog-${seq}`,
        conceptId: 'progressions',
        module: 'progressions',
        subTopic: 'progressions',
        inputMode: 'midi_or_qwerty',
        promptData: {
          clef: 'treble',
          keySignature: keyName,
          events: built.map((b) => ({ notes: b.notes, duration: 'h' })),
          progression: chordSymbols.map(prettyAccidental),
          label: `Play ${romanStr} in ${prettyAccidental(keyName)} Major`,
        },
        expectedAnswer: {
          midiSequence: built.map((b) => b.midis),
          matchMode: 'pitch_class_set',
          canonicalText: `${romanStr} in ${prettyAccidental(keyName)} Major (${prettyChords})`,
        },
        explanation: `In ${prettyAccidental(keyName)} Major, ${romanStr} (${template.name}) spells ${prettyChords}.`,
      },
    };
  }

  return {
    topicId: 'progressions',
    topicLabel: TOPIC_MAP.get('progressions')!.label,
    signature: `prog:${keyName}:${romanStr}:text`,
    card: {
      id: `drill-prog-${seq}`,
      conceptId: 'progressions',
      module: 'progressions',
      subTopic: 'progressions',
      inputMode: 'text',
      promptData: {
        clef: 'treble',
        keySignature: keyName,
        events: built.map((b) => ({ notes: b.notes, duration: 'h' })),
        label: `Analyze in ${prettyAccidental(keyName)} Major: ${prettyChords}`,
      },
      expectedAnswer: {
        midiSequence: built.map((b) => b.midis),
        canonicalText: romanStr,
      },
      explanation: `In ${prettyAccidental(keyName)} Major, ${prettyChords} is ${romanStr} (${template.name}).`,
    },
  };
}

// ---------------------------------------------------------------------------
// 9. Ear Training (Audio-Only Intervals & Triad Qualities)
// ---------------------------------------------------------------------------

const EAR_ROOTS = ['C4', 'D4', 'Eb4', 'E4', 'F4', 'G4', 'A4'] as const;

function generateEarTrainingDrill(seq: number): GeneratedDrill {
  const isTriadQuality = Math.random() < 0.35;

  if (isTriadQuality) {
    const root = pickRandom(['C', 'D', 'E', 'F', 'G', 'A', 'Bb'] as const);
    const quality = pickRandom(TRIAD_QUALITIES);
    const notes = buildChordNotesInOctave(root, quality.intervals, 4);
    const midis = notes.map((n) => Midi.toMidi(n) ?? 60);
    const prettySym = prettyAccidental(`${root}${quality.suffix}`);
    const choices = shuffle(TRIAD_QUALITIES.map((q) => `${q.label} Triad`));
    const answer = `${quality.label} Triad`;

    return {
      topicId: 'ear-training',
      topicLabel: TOPIC_MAP.get('ear-training')!.label,
      signature: `ear-triad:${root}:${quality.label}`,
      card: {
        id: `drill-ear-${seq}`,
        conceptId: 'ear-training',
        module: 'chords',
        subTopic: 'root-triads',
        inputMode: 'multiple_choice',
        promptData: {
          clef: 'treble',
          events: [{ notes, duration: 'h' }],
          hideNotation: true,
          autoPlayAudio: true,
          label: 'Listen carefully — what triad quality is this?',
        },
        expectedAnswer: {
          midiNotes: midis,
          canonicalText: answer,
          choices,
        },
        explanation: `That chord was ${prettySym} (${answer}): ${quality.formula}.`,
      },
    };
  }

  // Melodic interval by ear
  const root = pickRandom(EAR_ROOTS);
  const spec = pickRandom(INTERVAL_SPECS);
  const topRaw = Note.transpose(root, spec.tonal);
  const rootMidi = Midi.toMidi(root) ?? 60;
  const topMidi = Midi.toMidi(topRaw) ?? rootMidi + spec.semitones;
  const topNote = sanitizeSpelledNote(topRaw) ?? Midi.midiToNoteName(topMidi, { sharps: true });
  const choices = makeChoices(
    spec.name,
    INTERVAL_SPECS.map((s) => s.name),
    4
  );

  return {
    topicId: 'ear-training',
    topicLabel: TOPIC_MAP.get('ear-training')!.label,
    signature: `ear-int:${root}:${spec.tonal}`,
    card: {
      id: `drill-ear-${seq}`,
      conceptId: 'ear-training',
      module: 'notation',
      subTopic: 'ear-intervals',
      inputMode: 'multiple_choice',
      promptData: {
        clef: 'treble',
        events: [
          { notes: [root], duration: 'h' },
          { notes: [topNote], duration: 'h' },
        ],
        hideNotation: true,
        autoPlayAudio: true,
        label: 'Listen carefully — identify this melodic interval',
      },
      expectedAnswer: {
        midiNotes: [rootMidi, topMidi],
        canonicalText: spec.name,
        choices,
      },
      explanation: `${prettyAccidental(root)} → ${prettyAccidental(topNote)} is a ${spec.name} (${spec.semitones} half steps). ${spec.tip}`,
    },
  };
}

// ---------------------------------------------------------------------------
// Public Generator API (with Adaptive Weak-Spot Weighting & Anti-Repeat)
// ---------------------------------------------------------------------------

let globalDrillCounter = 1;

export function getCompatibleTopics(
  enabledTopicIds: readonly string[],
  inputFilter: DrillInputFilter
): DrillTopicInfo[] {
  const enabledSet = new Set(enabledTopicIds);
  const selected = DRILL_TOPICS.filter((t) => enabledSet.has(t.id));
  if (inputFilter === 'all') return selected;
  return selected.filter((t) => t.supportedInputs.includes(inputFilter));
}

function generateForTopic(
  topicId: string,
  filter: DrillInputFilter,
  seq: number
): GeneratedDrill {
  switch (topicId) {
    case 'treble-notes':
      return generateNaturalNoteDrill('treble', filter, seq);
    case 'bass-notes':
      return generateNaturalNoteDrill('bass', filter, seq);
    case 'accidentals':
      return generateAccidentalDrill(filter, seq);
    case 'key-signatures':
      return generateKeySignatureDrill(seq);
    case 'visual-intervals':
      return generateVisualIntervalDrill(filter, seq);
    case 'triads':
      return generateTriadDrill(filter, seq);
    case 'chord-inversions':
      return generateInversionDrill(filter, seq);
    case 'seventh-chords':
      return generateSeventhDrill(filter, seq);
    case 'progressions':
      return generateProgressionDrill(filter, seq);
    case 'ear-training':
      return generateEarTrainingDrill(seq);
    default:
      return generateNaturalNoteDrill('treble', filter, seq);
  }
}

export function generateNextDrill(options: {
  enabledTopicIds: readonly string[];
  inputFilter: DrillInputFilter;
  adaptiveWeighting: boolean;
  statsMap: ReadonlyMap<string, DrillTopicStat>;
  recentSignatures: readonly string[];
}): GeneratedDrill {
  const { enabledTopicIds, inputFilter, adaptiveWeighting, statsMap, recentSignatures } = options;

  let pool = getCompatibleTopics(enabledTopicIds, inputFilter);
  if (pool.length === 0) {
    // Fallback to any enabled topic if input filter excludes all selected topics
    pool = DRILL_TOPICS.filter((t) => enabledTopicIds.includes(t.id));
  }
  if (pool.length === 0) {
    pool = [DRILL_TOPICS[0]];
  }

  // Compute adaptive sampling weights: lower-accuracy or unpracticed topics appear more often
  const weighted = pool.map((topic) => {
    if (!adaptiveWeighting) return { topic, weight: 1 };
    const stat = statsMap.get(topic.id);
    if (!stat || stat.totalAnswered < 3) {
      return { topic, weight: 1.45 };
    }
    const accuracy = stat.correctFirstTry / stat.totalAnswered;
    // Accuracy 100% -> weight 0.75, 70% -> weight 1.5, 40% -> weight 2.25
    const weight = Math.max(0.65, 3.25 - accuracy * 2.5);
    return { topic, weight };
  });

  const recentSet = new Set(recentSignatures.slice(-8));
  let chosen: GeneratedDrill | null = null;

  for (let attempt = 0; attempt < 16; attempt++) {
    const picked = pickWeighted(weighted).topic;
    const seq = globalDrillCounter++;
    const candidate = generateForTopic(picked.id, inputFilter, seq);
    chosen = candidate;
    if (!recentSet.has(candidate.signature)) {
      break;
    }
  }

  return chosen!;
}
