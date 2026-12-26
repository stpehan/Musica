import { Midi } from 'tonal';
import type { CardDefinition, ModuleType, RhythmEvent } from '../db/types';
import { pianoAudio } from './audio';
import { TERMINOLOGY_CARDS } from './terminologyCards';

export type TopicCategory = 'terminology' | 'notation' | 'rhythm' | 'harmony' | 'ear';
export type DifficultyTier = 'beginner' | 'intermediate' | 'advanced';

export interface TopicCategoryInfo {
  id: TopicCategory;
  label: string;
  description: string;
}

export interface TopicPreset {
  id: string;
  label: string;
  description: string;
  subTopicIds: readonly string[];
}

export interface SubTopicInfo {
  id: string;
  module: ModuleType;
  category: TopicCategory;
  level: DifficultyTier;
  label: string;
  description: string;
  defaultEnabled: boolean;
}

export const TOPIC_CATEGORY_CATALOG: readonly TopicCategoryInfo[] = [
  {
    id: 'terminology',
    label: 'Terminology & Symbols',
    description: 'Essential sheet-music symbols, dynamics, tempo, articulation, roadmaps & theory vocabulary',
  },
  {
    id: 'notation',
    label: 'Reading & Notation',
    description: 'Treble & bass staves, accidentals, key signatures, intervals & melodies',
  },
  {
    id: 'rhythm',
    label: 'Rhythm & Timing',
    description: 'Note durations, rests, dots, ties, and beamed rhythm figures',
  },
  {
    id: 'harmony',
    label: 'Chords & Harmony',
    description: 'Major & minor triads, inversions, 7th chords & Roman numeral progressions',
  },
  {
    id: 'ear',
    label: 'Ear Training',
    description: 'Audio-first recognition of intervals and musical distance',
  },
] as const;

export const SUBTOPIC_CATALOG: readonly SubTopicInfo[] = [
  {
    id: 'term-notation',
    module: 'terminology',
    category: 'terminology',
    level: 'beginner',
    label: 'Notation & Rhythm Essentials',
    description: 'Clefs, ledger lines, accidentals, dots, ties vs. slurs, fermata & meters',
    defaultEnabled: true,
  },
  {
    id: 'term-dynamics',
    module: 'terminology',
    category: 'terminology',
    level: 'beginner',
    label: 'Dynamics (Volume & Contrast)',
    description: 'pp through ff, crescendo, diminuendo, sfz & fp markings',
    defaultEnabled: true,
  },
  {
    id: 'term-tempo',
    module: 'terminology',
    category: 'terminology',
    level: 'beginner',
    label: 'Tempo (Speed & Flow)',
    description: 'Largo through Presto, accel., rit., a tempo, rubato & BPM',
    defaultEnabled: false,
  },
  {
    id: 'term-articulation',
    module: 'terminology',
    category: 'terminology',
    level: 'intermediate',
    label: 'Articulation & Expression',
    description: 'Legato, staccato, tenuto, accents, arpeggio, trill, dolce & cantabile',
    defaultEnabled: false,
  },
  {
    id: 'term-form',
    module: 'terminology',
    category: 'terminology',
    level: 'intermediate',
    label: 'Sheet Music Roadmaps & Form',
    description: 'D.C., D.S., Fine, Coda, D.C. al Fine, D.S. al Coda, volta brackets & tacet',
    defaultEnabled: false,
  },
  {
    id: 'term-harmony',
    module: 'terminology',
    category: 'terminology',
    level: 'intermediate',
    label: 'Harmony & Theory Vocabulary',
    description: 'Tonic, dominant, leading tone, tritone, cadences, inversions & modulation',
    defaultEnabled: false,
  },
  {
    id: 'treble-naturals',
    module: 'notation',
    category: 'notation',
    level: 'beginner',
    label: 'Treble Clef Naturals',
    description: 'C4–G5 sight-reading (Play & Name)',
    defaultEnabled: true,
  },
  {
    id: 'bass-naturals',
    module: 'notation',
    category: 'notation',
    level: 'beginner',
    label: 'Bass Clef Naturals',
    description: 'F2–C4 sight-reading (Play & Name)',
    defaultEnabled: false,
  },
  {
    id: 'accidentals',
    module: 'notation',
    category: 'notation',
    level: 'beginner',
    label: 'Sharps & Flats',
    description: 'Treble accidentals (F♯, B♭, C♯, E♭, G♯)',
    defaultEnabled: false,
  },
  {
    id: 'key-signatures',
    module: 'notation',
    category: 'notation',
    level: 'intermediate',
    label: 'Key Signatures & Scales',
    description: 'Identify major key signatures (C, G, D, A, F, B♭, E♭) & play scales',
    defaultEnabled: false,
  },
  {
    id: 'visual-intervals',
    module: 'notation',
    category: 'notation',
    level: 'intermediate',
    label: 'Visual Interval Reading',
    description: 'Spot 2nds, 3rds, 4ths, 5ths, 6ths & Octaves on the staff by shape',
    defaultEnabled: false,
  },
  {
    id: 'melody-reading',
    module: 'notation',
    category: 'notation',
    level: 'intermediate',
    label: 'Melody Sight-Reading',
    description: 'Play 4–5 note melodic phrases in order from treble & bass staves',
    defaultEnabled: false,
  },
  {
    id: 'basic-durations',
    module: 'rhythm',
    category: 'rhythm',
    level: 'beginner',
    label: 'Note Values & Rests',
    description: 'Whole, Half, Quarter, Eighth notes & rests',
    defaultEnabled: true,
  },
  {
    id: 'dotted-and-ties',
    module: 'rhythm',
    category: 'rhythm',
    level: 'intermediate',
    label: 'Dotted Notes & Ties',
    description: 'Dotted half/quarter notes, ties, and beamed eighths',
    defaultEnabled: false,
  },
  {
    id: 'root-triads',
    module: 'chords',
    category: 'harmony',
    level: 'intermediate',
    label: 'Core Major & Minor Triads',
    description: 'Symbol-only, staff-only, naming & ear cards (C, F, G, D, Am, Dm, Em, Cm)',
    defaultEnabled: false,
  },
  {
    id: 'expanded-triads',
    module: 'chords',
    category: 'harmony',
    level: 'intermediate',
    label: 'All Major & Minor Triads',
    description: 'Build from memory & sight-read E, A, B, B♭, E♭, F♯m, Bm, Gm & Fm',
    defaultEnabled: false,
  },
  {
    id: 'common-progressions',
    module: 'progressions',
    category: 'harmony',
    level: 'intermediate',
    label: 'Chord Progressions',
    description: 'Roman numeral analysis & playing ii–V–I, I–V–vi–IV, I–IV–V',
    defaultEnabled: false,
  },
  {
    id: 'chord-inversions',
    module: 'chords',
    category: 'harmony',
    level: 'advanced',
    label: 'Chord Inversions',
    description: '1st & 2nd inversions for smooth voice leading (Play & Identify)',
    defaultEnabled: false,
  },
  {
    id: 'seventh-chords',
    module: 'chords',
    category: 'harmony',
    level: 'advanced',
    label: '7th Chords',
    description: 'Major 7th, Dominant 7th & Minor 7th (Cmaj7, G7, Dm7, Am7 & more)',
    defaultEnabled: false,
  },
  {
    id: 'ear-intervals',
    module: 'chords',
    category: 'ear',
    level: 'beginner',
    label: 'Ear Training: Intervals',
    description: 'Audio-first recognition of 3rds, 4ths, 5ths & Octaves',
    defaultEnabled: true,
  },
] as const;

export const TOPIC_PRESETS: readonly TopicPreset[] = [
  {
    id: 'terminology-core',
    label: 'Terminology · Core',
    description: 'Essential notation symbols, dynamics & tempo terms',
    subTopicIds: ['term-notation', 'term-dynamics', 'term-tempo'],
  },
  {
    id: 'terminology-all',
    label: 'All Terminology',
    description: 'All 6 terminology & sheet-music symbol decks (77 cards)',
    subTopicIds: [
      'term-notation',
      'term-dynamics',
      'term-tempo',
      'term-articulation',
      'term-form',
      'term-harmony',
    ],
  },
  {
    id: 'beginner-1',
    label: 'Beginner 1 · Starter',
    description: 'Treble clef, basic rhythm & intervals',
    subTopicIds: ['treble-naturals', 'basic-durations', 'ear-intervals'],
  },
  {
    id: 'beginner-2',
    label: 'Beginner 2 · Full Basics',
    description: 'Adds bass clef, sharps/flats & dotted/tied rhythms',
    subTopicIds: [
      'treble-naturals',
      'bass-naturals',
      'accidentals',
      'basic-durations',
      'dotted-and-ties',
      'ear-intervals',
    ],
  },
  {
    id: 'harmony-focus',
    label: 'Chords & Keys',
    description: 'Key signatures, core triads, visual intervals & progressions',
    subTopicIds: [
      'key-signatures',
      'visual-intervals',
      'root-triads',
      'common-progressions',
      'ear-intervals',
    ],
  },
  {
    id: 'advanced-harmony',
    label: 'Advanced Harmony',
    description: 'All triads, 1st & 2nd inversions, 7th chords & progressions',
    subTopicIds: [
      'expanded-triads',
      'chord-inversions',
      'seventh-chords',
      'common-progressions',
    ],
  },
  {
    id: 'all-topics',
    label: 'All Topics',
    description: 'Enable every available topic',
    subTopicIds: SUBTOPIC_CATALOG.map((s) => s.id),
  },
] as const;

const TREBLE_MNEMONICS: Record<string, string> = {
  C4: 'Middle C sits on the first ledger line just below the treble staff.',
  D4: 'D4 hangs directly underneath the bottom line (E4) of the treble staff.',
  E4: 'E4 is on the 1st (bottom) line of the treble staff — "Every Good Boy Does Fine".',
  F4: 'F4 sits in the 1st space of the treble staff — spells "F-A-C-E".',
  G4: 'G4 is on the 2nd line — the treble clef (G clef) curls right around this line.',
  A4: 'A4 sits in the 2nd space of the treble staff — "F-A-C-E" (440 Hz tuning reference).',
  B4: 'B4 is on the 3rd (middle) line of the treble staff — "Every Good Boy Does Fine".',
  C5: 'C5 sits in the 3rd space of the treble staff — "F-A-C-E" (one octave above Middle C).',
  D5: 'D5 is on the 4th line of the treble staff — "Every Good Boy Does Fine".',
  E5: 'E5 sits in the 4th (top) space of the treble staff — "F-A-C-E".',
  F5: 'F5 is on the 5th (top) line of the treble staff — "Every Good Boy Does Fine".',
  G5: 'G5 rests directly on top of the 5th line of the treble staff.',
};

const BASS_MNEMONICS: Record<string, string> = {
  F2: 'F2 sits just below the bottom line (G2) of the bass staff.',
  G2: 'G2 is on the 1st (bottom) line of the bass staff — "Good Boys Do Fine Always".',
  A2: 'A2 sits in the 1st space of the bass staff — "All Cows Eat Grass".',
  B2: 'B2 is on the 2nd line of the bass staff — "Good Boys Do Fine Always".',
  C3: 'C3 sits in the 2nd space of the bass staff — "All Cows Eat Grass" (one octave below Middle C).',
  D3: 'D3 is on the 3rd (middle) line of the bass staff — "Good Boys Do Fine Always".',
  E3: 'E3 sits in the 3rd space of the bass staff — "All Cows Eat Grass".',
  F3: 'F3 is on the 4th line — the two dots of the bass clef (F clef) frame this line.',
  G3: 'G3 sits in the 4th (top) space of the bass staff — "All Cows Eat Grass".',
  A3: 'A3 is on the 5th (top) line of the bass staff — "Good Boys Do Fine Always".',
  B3: 'B3 sits directly above the top line of the bass staff.',
  C4: 'Middle C sits on the first ledger line just above the bass staff.',
};

function createSingleNoteCards(
  clef: 'treble' | 'bass',
  subTopic: string,
  notes: string[],
  mnemonics: Record<string, string>,
  strictEnharmonic = false
): CardDefinition[] {
  const cards: CardDefinition[] = [];

  for (const note of notes) {
    const midi = Midi.toMidi(note);
    if (midi === null) continue;
    const pitchLetter = note.replace(/\d+$/, '');
    const conceptId = `note-${clef}-${note}`;
    const explanation =
      mnemonics[note] ?? `${note} (MIDI #${midi}) on the ${clef} clef staff.`;

    // Modality 1: Play It (MIDI / QWERTY)
    cards.push({
      id: `${subTopic}-${note}-play`,
      conceptId,
      module: 'notation',
      subTopic,
      inputMode: 'midi_or_qwerty',
      promptData: {
        clef,
        events: [{ notes: [note], duration: 'w' }],
        label: `Play this ${clef} clef note on your keyboard`,
      },
      expectedAnswer: {
        midiNotes: [midi],
        matchMode: 'exact_midi',
        canonicalText: note,
      },
      explanation,
    });

    // Modality 2: Name It (Text)
    cards.push({
      id: `${subTopic}-${note}-name`,
      conceptId,
      module: 'notation',
      subTopic,
      inputMode: 'text',
      promptData: {
        clef,
        events: [{ notes: [note], duration: 'q' }],
        label: `Name this ${clef} clef note (e.g., C or C4)`,
      },
      expectedAnswer: {
        midiNotes: [midi],
        canonicalText: pitchLetter,
        textAliases: [note],
        strictEnharmonic,
      },
      explanation,
    });
  }

  return cards;
}

const ACCIDENTAL_MNEMONICS: Record<string, string> = {
  'F#4': 'F#4 sits in the 1st space with a sharp (#), raising F4 by one semitone to the black key above F4.',
  'Bb4': 'Bb4 sits on the 3rd (middle) line with a flat (b), lowering B4 by one semitone.',
  'C#4': 'C#4 sits on the Middle C ledger line with a sharp (#), one semitone above C4.',
  'Eb4': 'Eb4 sits on the 1st (bottom) line with a flat (b), lowering E4 by one semitone.',
  'G#4': 'G#4 sits on the 2nd (G-clef) line with a sharp (#), one semitone above G4.',
};

const BASIC_RHYTHM_CARDS: CardDefinition[] = [
  {
    id: 'rhythm-whole-note-name',
    conceptId: 'rhythm-whole-note',
    module: 'rhythm',
    subTopic: 'basic-durations',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      timeSignature: '4/4',
      events: [{ notes: ['B4'], duration: 'w' }],
      label: 'Identify this note value (4/4 time)',
    },
    expectedAnswer: {
      canonicalText: 'Whole Note (4 beats)',
      choices: [
        'Whole Note (4 beats)',
        'Half Note (2 beats)',
        'Quarter Note (1 beat)',
        'Eighth Note (½ beat)',
      ],
    },
    explanation: 'A hollow oval with no stem is a Whole Note — it lasts 4 beats in 4/4 time.',
  },
  {
    id: 'rhythm-half-note-name',
    conceptId: 'rhythm-half-note',
    module: 'rhythm',
    subTopic: 'basic-durations',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      timeSignature: '4/4',
      events: [{ notes: ['B4'], duration: 'h' }],
      label: 'Identify this note value (4/4 time)',
    },
    expectedAnswer: {
      canonicalText: 'Half Note (2 beats)',
      choices: [
        'Whole Note (4 beats)',
        'Half Note (2 beats)',
        'Quarter Note (1 beat)',
        'Dotted Half Note (3 beats)',
      ],
    },
    explanation: 'A hollow notehead with a stem is a Half Note — it lasts 2 beats in 4/4 time.',
  },
  {
    id: 'rhythm-quarter-note-name',
    conceptId: 'rhythm-quarter-note',
    module: 'rhythm',
    subTopic: 'basic-durations',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      timeSignature: '4/4',
      events: [{ notes: ['B4'], duration: 'q' }],
      label: 'Identify this note value (4/4 time)',
    },
    expectedAnswer: {
      canonicalText: 'Quarter Note (1 beat)',
      choices: [
        'Half Note (2 beats)',
        'Quarter Note (1 beat)',
        'Eighth Note (½ beat)',
        'Sixteenth Note (¼ beat)',
      ],
    },
    explanation: 'A solid notehead with a stem and no flag is a Quarter Note — 1 beat in 4/4 time.',
  },
  {
    id: 'rhythm-eighth-note-name',
    conceptId: 'rhythm-eighth-note',
    module: 'rhythm',
    subTopic: 'basic-durations',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      timeSignature: '4/4',
      events: [{ notes: ['B4'], duration: '8' }],
      label: 'Identify this note value (4/4 time)',
    },
    expectedAnswer: {
      canonicalText: 'Eighth Note (½ beat)',
      choices: [
        'Quarter Note (1 beat)',
        'Eighth Note (½ beat)',
        'Sixteenth Note (¼ beat)',
        'Half Note (2 beats)',
      ],
    },
    explanation: 'A solid notehead with a stem and a single flag is an Eighth Note — ½ beat in 4/4 time.',
  },
  {
    id: 'rhythm-whole-rest-name',
    conceptId: 'rhythm-whole-rest',
    module: 'rhythm',
    subTopic: 'basic-durations',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      timeSignature: '4/4',
      events: [{ notes: [], duration: 'wr' }],
      label: 'Identify this rest symbol (4/4 time)',
    },
    expectedAnswer: {
      canonicalText: 'Whole Rest (4 beats)',
      choices: [
        'Whole Rest (4 beats)',
        'Half Rest (2 beats)',
        'Quarter Rest (1 beat)',
        'Eighth Rest (½ beat)',
      ],
    },
    explanation: 'A Whole Rest hangs DOWN from the 4th line (like a "hole" in the ground) — 4 beats of silence.',
  },
  {
    id: 'rhythm-half-rest-name',
    conceptId: 'rhythm-half-rest',
    module: 'rhythm',
    subTopic: 'basic-durations',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      timeSignature: '4/4',
      events: [{ notes: [], duration: 'hr' }],
      label: 'Identify this rest symbol (4/4 time)',
    },
    expectedAnswer: {
      canonicalText: 'Half Rest (2 beats)',
      choices: [
        'Whole Rest (4 beats)',
        'Half Rest (2 beats)',
        'Quarter Rest (1 beat)',
        'Eighth Rest (½ beat)',
      ],
    },
    explanation: 'A Half Rest sits ON TOP of the 3rd (middle) line (looks like a top "hat") — 2 beats of silence.',
  },
  {
    id: 'rhythm-quarter-rest-name',
    conceptId: 'rhythm-quarter-rest',
    module: 'rhythm',
    subTopic: 'basic-durations',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      timeSignature: '4/4',
      events: [{ notes: [], duration: 'qr' }],
      label: 'Identify this rest symbol (4/4 time)',
    },
    expectedAnswer: {
      canonicalText: 'Quarter Rest (1 beat)',
      choices: [
        'Whole Rest (4 beats)',
        'Half Rest (2 beats)',
        'Quarter Rest (1 beat)',
        'Eighth Rest (½ beat)',
      ],
    },
    explanation: 'The squiggly lightning-bolt symbol is a Quarter Rest — 1 beat of silence in 4/4 time.',
  },
  {
    id: 'rhythm-eighth-rest-name',
    conceptId: 'rhythm-eighth-rest',
    module: 'rhythm',
    subTopic: 'basic-durations',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      timeSignature: '4/4',
      events: [{ notes: [], duration: '8r' }],
      label: 'Identify this rest symbol (4/4 time)',
    },
    expectedAnswer: {
      canonicalText: 'Eighth Rest (½ beat)',
      choices: [
        'Half Rest (2 beats)',
        'Quarter Rest (1 beat)',
        'Eighth Rest (½ beat)',
        'Sixteenth Rest (¼ beat)',
      ],
    },
    explanation: 'A single-flagged slash is an Eighth Rest — ½ beat of silence in 4/4 time.',
  },
];

const DOTTED_AND_TIES_CARDS: CardDefinition[] = [
  {
    id: 'rhythm-dotted-half-beats',
    conceptId: 'rhythm-dotted-half',
    module: 'rhythm',
    subTopic: 'dotted-and-ties',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      timeSignature: '4/4',
      events: [{ notes: ['G4'], duration: 'h', dotted: true }],
      label: 'How many beats does this dotted note receive in 4/4 time?',
    },
    expectedAnswer: {
      canonicalText: '3 beats (Dotted Half Note)',
      choices: [
        '1.5 beats (Dotted Quarter)',
        '2 beats (Half Note)',
        '3 beats (Dotted Half Note)',
        '4 beats (Whole Note)',
      ],
    },
    explanation: 'A dot adds half of the note’s value: Half Note (2) + half of 2 (1) = 3 beats.',
  },
  {
    id: 'rhythm-dotted-quarter-beats',
    conceptId: 'rhythm-dotted-quarter',
    module: 'rhythm',
    subTopic: 'dotted-and-ties',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      timeSignature: '4/4',
      events: [{ notes: ['A4'], duration: 'q', dotted: true }],
      label: 'How many beats does this dotted note receive in 4/4 time?',
    },
    expectedAnswer: {
      canonicalText: '1.5 beats (Dotted Quarter)',
      choices: [
        '1 beat (Quarter Note)',
        '1.5 beats (Dotted Quarter)',
        '2 beats (Half Note)',
        '3 beats (Dotted Half)',
      ],
    },
    explanation: 'A dot adds half of a quarter note’s value: 1 + 0.5 = 1.5 beats (three eighth notes).',
  },
  {
    id: 'rhythm-tied-half-quarter',
    conceptId: 'rhythm-tied-half-quarter',
    module: 'rhythm',
    subTopic: 'dotted-and-ties',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      timeSignature: '4/4',
      events: [
        { notes: ['C5'], duration: 'h', tiedToNext: true },
        { notes: ['C5'], duration: 'q' },
      ],
      label: 'How many total beats is this tied note held in 4/4 time?',
    },
    expectedAnswer: {
      canonicalText: '3 beats (played once and held)',
      choices: [
        '2 beats (re-attacked)',
        '3 beats (played once and held)',
        '3 beats (played twice)',
        '4 beats (played once and held)',
      ],
    },
    explanation: 'A tie joins two identical pitches into one continuous sound: Half (2) + Quarter (1) = 3 beats held without re-striking.',
  },
  {
    id: 'rhythm-beamed-eighths-total',
    conceptId: 'rhythm-beamed-eighths',
    module: 'rhythm',
    subTopic: 'dotted-and-ties',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      timeSignature: '4/4',
      events: [
        { notes: ['E4'], duration: '8' },
        { notes: ['G4'], duration: '8' },
        { notes: ['A4'], duration: 'q' },
      ],
      label: 'How many total beats are in this rhythm figure (4/4 time)?',
    },
    expectedAnswer: {
      canonicalText: '2 beats total',
      choices: ['1 beat total', '1.5 beats total', '2 beats total', '3 beats total'],
    },
    explanation: 'Two beamed eighth notes equal 1 beat (½ + ½), plus one quarter note (1) = 2 beats total.',
  },
];

const EAR_INTERVAL_CARDS: CardDefinition[] = [
  {
    id: 'ear-interval-M3-C4-E4',
    conceptId: 'interval-M3',
    module: 'chords',
    subTopic: 'ear-intervals',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      events: [
        { notes: ['C4'], duration: 'h' },
        { notes: ['E4'], duration: 'h' },
      ],
      hideNotation: true,
      autoPlayAudio: true,
      label: 'Listen carefully — which ascending interval did you hear?',
    },
    expectedAnswer: {
      midiNotes: [60, 64],
      canonicalText: 'Major 3rd (4 semitones)',
      choices: [
        'Minor 3rd (3 semitones)',
        'Major 3rd (4 semitones)',
        'Perfect 4th (5 semitones)',
        'Perfect 5th (7 semitones)',
      ],
    },
    explanation: 'C4 → E4 spans 4 semitones: a bright Major 3rd (like the opening of "When the Saints Go Marching In").',
  },
  {
    id: 'ear-interval-m3-A4-C5',
    conceptId: 'interval-m3',
    module: 'chords',
    subTopic: 'ear-intervals',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      events: [
        { notes: ['A4'], duration: 'h' },
        { notes: ['C5'], duration: 'h' },
      ],
      hideNotation: true,
      autoPlayAudio: true,
      label: 'Listen carefully — which ascending interval did you hear?',
    },
    expectedAnswer: {
      midiNotes: [69, 72],
      canonicalText: 'Minor 3rd (3 semitones)',
      choices: [
        'Minor 3rd (3 semitones)',
        'Major 3rd (4 semitones)',
        'Perfect 4th (5 semitones)',
        'Perfect 5th (7 semitones)',
      ],
    },
    explanation: 'A4 → C5 spans 3 semitones: a darker Minor 3rd (like the opening of "Greensleeves").',
  },
  {
    id: 'ear-interval-P4-C4-F4',
    conceptId: 'interval-P4',
    module: 'chords',
    subTopic: 'ear-intervals',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      events: [
        { notes: ['C4'], duration: 'h' },
        { notes: ['F4'], duration: 'h' },
      ],
      hideNotation: true,
      autoPlayAudio: true,
      label: 'Listen carefully — which ascending interval did you hear?',
    },
    expectedAnswer: {
      midiNotes: [60, 65],
      canonicalText: 'Perfect 4th (5 semitones)',
      choices: [
        'Minor 3rd (3 semitones)',
        'Major 3rd (4 semitones)',
        'Perfect 4th (5 semitones)',
        'Perfect 5th (7 semitones)',
      ],
    },
    explanation: 'C4 → F4 spans 5 semitones: a Perfect 4th (the opening two notes of "Here Comes the Bride").',
  },
  {
    id: 'ear-interval-P5-C4-G4',
    conceptId: 'interval-P5',
    module: 'chords',
    subTopic: 'ear-intervals',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      events: [
        { notes: ['C4'], duration: 'h' },
        { notes: ['G4'], duration: 'h' },
      ],
      hideNotation: true,
      autoPlayAudio: true,
      label: 'Listen carefully — which ascending interval did you hear?',
    },
    expectedAnswer: {
      midiNotes: [60, 67],
      canonicalText: 'Perfect 5th (7 semitones)',
      choices: [
        'Major 3rd (4 semitones)',
        'Perfect 4th (5 semitones)',
        'Perfect 5th (7 semitones)',
        'Octave (12 semitones)',
      ],
    },
    explanation: 'C4 → G4 spans 7 semitones: a hollow, open Perfect 5th (like the opening of "Star Wars" or "Twinkle Twinkle").',
  },
  {
    id: 'ear-interval-P8-C4-C5',
    conceptId: 'interval-P8',
    module: 'chords',
    subTopic: 'ear-intervals',
    inputMode: 'multiple_choice',
    promptData: {
      clef: 'treble',
      events: [
        { notes: ['C4'], duration: 'h' },
        { notes: ['C5'], duration: 'h' },
      ],
      hideNotation: true,
      autoPlayAudio: true,
      label: 'Listen carefully — which ascending interval did you hear?',
    },
    expectedAnswer: {
      midiNotes: [60, 72],
      canonicalText: 'Octave (12 semitones)',
      choices: [
        'Major 3rd (4 semitones)',
        'Perfect 4th (5 semitones)',
        'Perfect 5th (7 semitones)',
        'Octave (12 semitones)',
      ],
    },
    explanation: 'C4 → C5 spans 12 semitones: a Perfect Octave (like the opening leap of "Somewhere Over the Rainbow").',
  },
];

interface TriadSpec {
  symbol: string;
  displayName: string;
  quality: 'major' | 'minor';
  notes: [string, string, string];
  formula: string;
}

const BEGINNER_TRIADS: readonly TriadSpec[] = [
  {
    symbol: 'C',
    displayName: 'C Major',
    quality: 'major',
    notes: ['C4', 'E4', 'G4'],
    formula: 'C (root) + E (Major 3rd, +4 semitones) + G (Perfect 5th, +7 semitones) — all white keys.',
  },
  {
    symbol: 'F',
    displayName: 'F Major',
    quality: 'major',
    notes: ['F4', 'A4', 'C5'],
    formula: 'F (root) + A (Major 3rd) + C (Perfect 5th) — all white keys.',
  },
  {
    symbol: 'G',
    displayName: 'G Major',
    quality: 'major',
    notes: ['G4', 'B4', 'D5'],
    formula: 'G (root) + B (Major 3rd) + D (Perfect 5th) — all white keys.',
  },
  {
    symbol: 'D',
    displayName: 'D Major',
    quality: 'major',
    notes: ['D4', 'F#4', 'A4'],
    formula: 'D (root) + F# (Major 3rd, raised middle black key) + A (Perfect 5th).',
  },
  {
    symbol: 'Am',
    displayName: 'A Minor',
    quality: 'minor',
    notes: ['A4', 'C5', 'E5'],
    formula: 'A (root) + C (Minor 3rd, +3 semitones) + E (Perfect 5th, +7 semitones) — all white keys.',
  },
  {
    symbol: 'Dm',
    displayName: 'D Minor',
    quality: 'minor',
    notes: ['D4', 'F4', 'A4'],
    formula: 'D (root) + F (Minor 3rd) + A (Perfect 5th) — all white keys.',
  },
  {
    symbol: 'Em',
    displayName: 'E Minor',
    quality: 'minor',
    notes: ['E4', 'G4', 'B4'],
    formula: 'E (root) + G (Minor 3rd) + B (Perfect 5th) — all white keys.',
  },
  {
    symbol: 'Cm',
    displayName: 'C Minor',
    quality: 'minor',
    notes: ['C4', 'Eb4', 'G4'],
    formula: 'C (root) + Eb (Minor 3rd — C Major with the middle note lowered by 1 half step) + G.',
  },
];

function createTriadCards(): CardDefinition[] {
  const cards: CardDefinition[] = [];

  for (const triad of BEGINNER_TRIADS) {
    const midis = triad.notes
      .map((n) => Midi.toMidi(n))
      .filter((m): m is number => m !== null);
    const conceptId = `triad-${triad.symbol}`;

    // Modality 1: Staff-Only Sight-Read Chord (no chord name spoiler in the prompt!)
    cards.push({
      id: `triads-${triad.symbol}-play`,
      conceptId,
      module: 'chords',
      subTopic: 'root-triads',
      inputMode: 'midi_or_qwerty',
      promptData: {
        clef: 'treble',
        events: [{ notes: [...triad.notes], duration: 'w' }],
        label: 'Sight-read and play this stacked triad on your keyboard',
      },
      expectedAnswer: {
        midiNotes: midis,
        matchMode: 'pitch_class_set',
        canonicalText: `${triad.displayName} (${triad.notes.join('–')})`,
      },
      explanation: `${triad.displayName} (${triad.symbol}): ${triad.formula}`,
    });

    // Modality 2: Symbol-Only From-Memory Play (no staff notes while answering!)
    cards.push({
      id: `triads-${triad.symbol}-symbol-play`,
      conceptId,
      module: 'chords',
      subTopic: 'root-triads',
      inputMode: 'midi_or_qwerty',
      promptData: {
        clef: 'treble',
        events: [{ notes: [...triad.notes], duration: 'w' }],
        chordPrompt: {
          symbol: triad.symbol,
          subtitle: `${triad.displayName} Triad`,
          badge: 'From Memory · No Staff',
        },
        label: `Build the ${triad.displayName} triad on your keyboard`,
      },
      expectedAnswer: {
        midiNotes: midis,
        matchMode: 'pitch_class_set',
        canonicalText: `${triad.displayName} (${triad.notes.join('–')})`,
      },
      explanation: `${triad.displayName} (${triad.symbol}): ${triad.formula}`,
    });

    // Modality 3: Name the written triad
    cards.push({
      id: `triads-${triad.symbol}-name`,
      conceptId,
      module: 'chords',
      subTopic: 'root-triads',
      inputMode: 'text',
      promptData: {
        clef: 'treble',
        events: [{ notes: [...triad.notes], duration: 'w' }],
        label: 'Name this triad (e.g., C or Am)',
      },
      expectedAnswer: {
        midiNotes: midis,
        canonicalText: triad.symbol,
        textAliases: [triad.displayName],
      },
      explanation: `${triad.displayName} (${triad.symbol}): ${triad.formula}`,
    });

    // Modality 4: Ear training — Major vs Minor quality
    cards.push({
      id: `triads-${triad.symbol}-ear`,
      conceptId,
      module: 'chords',
      subTopic: 'root-triads',
      inputMode: 'multiple_choice',
      promptData: {
        clef: 'treble',
        events: [{ notes: [...triad.notes], duration: 'w' }],
        hideNotation: true,
        autoPlayAudio: true,
        label: 'Listen carefully — is this triad Major or Minor?',
      },
      expectedAnswer: {
        midiNotes: midis,
        canonicalText:
          triad.quality === 'major'
            ? 'Major Triad (bright & happy)'
            : 'Minor Triad (dark & moody)',
        choices: ['Major Triad (bright & happy)', 'Minor Triad (dark & moody)'],
      },
      explanation: `That was ${triad.displayName} (${triad.symbol}). ${triad.formula}`,
    });
  }

  return cards;
}

const EXPANDED_TRIADS: readonly TriadSpec[] = [
  {
    symbol: 'E',
    displayName: 'E Major',
    quality: 'major',
    notes: ['E4', 'G#4', 'B4'],
    formula: 'E (root) + G♯ (Major 3rd, middle black key) + B (Perfect 5th).',
  },
  {
    symbol: 'A',
    displayName: 'A Major',
    quality: 'major',
    notes: ['A4', 'C#5', 'E5'],
    formula: 'A (root) + C♯ (Major 3rd, middle black key) + E (Perfect 5th).',
  },
  {
    symbol: 'B',
    displayName: 'B Major',
    quality: 'major',
    notes: ['B3', 'D#4', 'F#4'],
    formula: 'B (root) + D♯ (Major 3rd) + F♯ (Perfect 5th) — white root with two black keys.',
  },
  {
    symbol: 'Bb',
    displayName: 'B♭ Major',
    quality: 'major',
    notes: ['Bb3', 'D4', 'F4'],
    formula: 'B♭ (black-key root) + D (Major 3rd) + F (Perfect 5th).',
  },
  {
    symbol: 'Eb',
    displayName: 'E♭ Major',
    quality: 'major',
    notes: ['Eb4', 'G4', 'Bb4'],
    formula: 'E♭ (root) + G (white middle key, Major 3rd) + B♭ (Perfect 5th).',
  },
  {
    symbol: 'F#m',
    displayName: 'F♯ Minor',
    quality: 'minor',
    notes: ['F#4', 'A4', 'C#5'],
    formula: 'F♯ (root) + A (white middle key, Minor 3rd) + C♯ (Perfect 5th).',
  },
  {
    symbol: 'Bm',
    displayName: 'B Minor',
    quality: 'minor',
    notes: ['B3', 'D4', 'F#4'],
    formula: 'B (root) + D (Minor 3rd) + F♯ (Perfect 5th, raised top key).',
  },
  {
    symbol: 'Gm',
    displayName: 'G Minor',
    quality: 'minor',
    notes: ['G4', 'Bb4', 'D5'],
    formula: 'G (root) + B♭ (Minor 3rd, middle black key) + D (Perfect 5th).',
  },
  {
    symbol: 'Fm',
    displayName: 'F Minor',
    quality: 'minor',
    notes: ['F4', 'Ab4', 'C5'],
    formula: 'F (root) + A♭ (Minor 3rd, middle black key) + C (Perfect 5th).',
  },
];

function createExpandedTriadCards(): CardDefinition[] {
  const cards: CardDefinition[] = [];

  for (const triad of EXPANDED_TRIADS) {
    const midis = triad.notes
      .map((n) => Midi.toMidi(n))
      .filter((m): m is number => m !== null);
    const conceptId = `triad-${triad.symbol}`;
    const prettySymbol = triad.symbol.replace('#', '♯').replace(/^([A-G])b/, '$1♭');

    // Modality 1: Symbol-Only From-Memory Play
    cards.push({
      id: `expanded-triad-${triad.symbol}-symbol-play`,
      conceptId,
      module: 'chords',
      subTopic: 'expanded-triads',
      inputMode: 'midi_or_qwerty',
      promptData: {
        clef: 'treble',
        events: [{ notes: [...triad.notes], duration: 'w' }],
        chordPrompt: {
          symbol: prettySymbol,
          subtitle: `${triad.displayName} Triad`,
          badge: 'From Memory · No Staff',
        },
        label: `Build the ${triad.displayName} triad on your keyboard`,
      },
      expectedAnswer: {
        midiNotes: midis,
        matchMode: 'pitch_class_set',
        canonicalText: `${triad.displayName} (${triad.notes.join('–')})`,
      },
      explanation: `${triad.displayName} (${prettySymbol}): ${triad.formula}`,
    });

    // Modality 2: Staff-Only Sight-Read Play
    cards.push({
      id: `expanded-triad-${triad.symbol}-staff-play`,
      conceptId,
      module: 'chords',
      subTopic: 'expanded-triads',
      inputMode: 'midi_or_qwerty',
      promptData: {
        clef: 'treble',
        events: [{ notes: [...triad.notes], duration: 'w' }],
        label: 'Sight-read and play this triad on your keyboard',
      },
      expectedAnswer: {
        midiNotes: midis,
        matchMode: 'pitch_class_set',
        canonicalText: `${triad.displayName} (${triad.notes.join('–')})`,
      },
      explanation: `${triad.displayName} (${prettySymbol}): ${triad.formula}`,
    });

    // Modality 3: Name the Written Triad
    cards.push({
      id: `expanded-triad-${triad.symbol}-name`,
      conceptId,
      module: 'chords',
      subTopic: 'expanded-triads',
      inputMode: 'text',
      promptData: {
        clef: 'treble',
        events: [{ notes: [...triad.notes], duration: 'w' }],
        label: 'Name this triad (e.g., E, Bb, or F#m)',
      },
      expectedAnswer: {
        midiNotes: midis,
        canonicalText: triad.symbol,
        textAliases: [triad.displayName, prettySymbol],
      },
      explanation: `${triad.displayName} (${prettySymbol}): ${triad.formula}`,
    });
  }

  return cards;
}

interface InversionSpec {
  id: string;
  slashSymbol: string;
  chordName: string;
  inversionLabel: '1st Inversion' | '2nd Inversion';
  bassNote: string;
  notes: [string, string, string];
  choices: string[];
  correctChoice: string;
  explanation: string;
}

const CHORD_INVERSIONS: readonly InversionSpec[] = [
  {
    id: 'C-1st',
    slashSymbol: 'C/E',
    chordName: 'C Major',
    inversionLabel: '1st Inversion',
    bassNote: 'E',
    notes: ['E4', 'G4', 'C5'],
    correctChoice: 'C Major — 1st Inversion (C/E)',
    choices: [
      'C Major — Root Position (C–E–G)',
      'C Major — 1st Inversion (C/E)',
      'C Major — 2nd Inversion (C/G)',
      'E Minor — Root Position (E–G–B)',
    ],
    explanation: 'C Major 1st inversion moves the root C up to the top (E–G–C), putting the 3rd (E) in the bass and creating a 4th gap on top.',
  },
  {
    id: 'C-2nd',
    slashSymbol: 'C/G',
    chordName: 'C Major',
    inversionLabel: '2nd Inversion',
    bassNote: 'G',
    notes: ['G3', 'C4', 'E4'],
    correctChoice: 'C Major — 2nd Inversion (C/G)',
    choices: [
      'C Major — Root Position (C–E–G)',
      'C Major — 1st Inversion (C/E)',
      'C Major — 2nd Inversion (C/G)',
      'G Major — Root Position (G–B–D)',
    ],
    explanation: 'C Major 2nd inversion puts the 5th (G) in the bass (G–C–E), placing the wider 4th interval at the bottom.',
  },
  {
    id: 'F-1st',
    slashSymbol: 'F/A',
    chordName: 'F Major',
    inversionLabel: '1st Inversion',
    bassNote: 'A',
    notes: ['A3', 'C4', 'F4'],
    correctChoice: 'F Major — 1st Inversion (F/A)',
    choices: [
      'F Major — Root Position (F–A–C)',
      'F Major — 1st Inversion (F/A)',
      'F Major — 2nd Inversion (F/C)',
      'A Minor — Root Position (A–C–E)',
    ],
    explanation: 'F Major 1st inversion puts the 3rd (A) in the bass (A–C–F), with the root F sitting on top.',
  },
  {
    id: 'F-2nd',
    slashSymbol: 'F/C',
    chordName: 'F Major',
    inversionLabel: '2nd Inversion',
    bassNote: 'C',
    notes: ['C4', 'F4', 'A4'],
    correctChoice: 'F Major — 2nd Inversion (F/C)',
    choices: [
      'F Major — Root Position (F–A–C)',
      'F Major — 1st Inversion (F/A)',
      'F Major — 2nd Inversion (F/C)',
      'C Major — Root Position (C–E–G)',
    ],
    explanation: 'F Major 2nd inversion puts the 5th (C) in the bass (C–F–A)—great for smooth voice leading right from root-position C Major!',
  },
  {
    id: 'G-1st',
    slashSymbol: 'G/B',
    chordName: 'G Major',
    inversionLabel: '1st Inversion',
    bassNote: 'B',
    notes: ['B3', 'D4', 'G4'],
    correctChoice: 'G Major — 1st Inversion (G/B)',
    choices: [
      'G Major — Root Position (G–B–D)',
      'G Major — 1st Inversion (G/B)',
      'G Major — 2nd Inversion (G/D)',
      'B Minor — Root Position (B–D–F♯)',
    ],
    explanation: 'G Major 1st inversion puts the 3rd (B) in the bass (B–D–G), stepping smoothly right up into C Major!',
  },
  {
    id: 'G-2nd',
    slashSymbol: 'G/D',
    chordName: 'G Major',
    inversionLabel: '2nd Inversion',
    bassNote: 'D',
    notes: ['D4', 'G4', 'B4'],
    correctChoice: 'G Major — 2nd Inversion (G/D)',
    choices: [
      'G Major — Root Position (G–B–D)',
      'G Major — 1st Inversion (G/B)',
      'G Major — 2nd Inversion (G/D)',
      'D Major — Root Position (D–F♯–A)',
    ],
    explanation: 'G Major 2nd inversion puts the 5th (D) in the bass (D–G–B), with the 4th interval D–G on the bottom.',
  },
  {
    id: 'Am-1st',
    slashSymbol: 'Am/C',
    chordName: 'A Minor',
    inversionLabel: '1st Inversion',
    bassNote: 'C',
    notes: ['C4', 'E4', 'A4'],
    correctChoice: 'A Minor — 1st Inversion (Am/C)',
    choices: [
      'A Minor — Root Position (A–C–E)',
      'A Minor — 1st Inversion (Am/C)',
      'A Minor — 2nd Inversion (Am/E)',
      'C Major — Root Position (C–E–G)',
    ],
    explanation: 'A Minor 1st inversion puts the 3rd (C) in the bass (C–E–A)—only one note away from root-position C Major (G → A)!',
  },
  {
    id: 'Am-2nd',
    slashSymbol: 'Am/E',
    chordName: 'A Minor',
    inversionLabel: '2nd Inversion',
    bassNote: 'E',
    notes: ['E4', 'A4', 'C5'],
    correctChoice: 'A Minor — 2nd Inversion (Am/E)',
    choices: [
      'A Minor — Root Position (A–C–E)',
      'A Minor — 1st Inversion (Am/C)',
      'A Minor — 2nd Inversion (Am/E)',
      'E Minor — Root Position (E–G–B)',
    ],
    explanation: 'A Minor 2nd inversion puts the 5th (E) in the bass (E–A–C), with the 4th interval E–A at the bottom.',
  },
  {
    id: 'Dm-1st',
    slashSymbol: 'Dm/F',
    chordName: 'D Minor',
    inversionLabel: '1st Inversion',
    bassNote: 'F',
    notes: ['F4', 'A4', 'D5'],
    correctChoice: 'D Minor — 1st Inversion (Dm/F)',
    choices: [
      'D Minor — Root Position (D–F–A)',
      'D Minor — 1st Inversion (Dm/F)',
      'D Minor — 2nd Inversion (Dm/A)',
      'F Major — Root Position (F–A–C)',
    ],
    explanation: 'D Minor 1st inversion puts the 3rd (F) in the bass (F–A–D), with the root D raised to the top.',
  },
  {
    id: 'Dm-2nd',
    slashSymbol: 'Dm/A',
    chordName: 'D Minor',
    inversionLabel: '2nd Inversion',
    bassNote: 'A',
    notes: ['A3', 'D4', 'F4'],
    correctChoice: 'D Minor — 2nd Inversion (Dm/A)',
    choices: [
      'D Minor — Root Position (D–F–A)',
      'D Minor — 1st Inversion (Dm/F)',
      'D Minor — 2nd Inversion (Dm/A)',
      'A Minor — Root Position (A–C–E)',
    ],
    explanation: 'D Minor 2nd inversion puts the 5th (A) in the bass (A–D–F), with the 4th interval A–D at the bottom.',
  },
  {
    id: 'Em-1st',
    slashSymbol: 'Em/G',
    chordName: 'E Minor',
    inversionLabel: '1st Inversion',
    bassNote: 'G',
    notes: ['G4', 'B4', 'E5'],
    correctChoice: 'E Minor — 1st Inversion (Em/G)',
    choices: [
      'E Minor — Root Position (E–G–B)',
      'E Minor — 1st Inversion (Em/G)',
      'E Minor — 2nd Inversion (Em/B)',
      'G Major — Root Position (G–B–D)',
    ],
    explanation: 'E Minor 1st inversion puts the 3rd (G) in the bass (G–B–E), with the root E on top.',
  },
  {
    id: 'Em-2nd',
    slashSymbol: 'Em/B',
    chordName: 'E Minor',
    inversionLabel: '2nd Inversion',
    bassNote: 'B',
    notes: ['B3', 'E4', 'G4'],
    correctChoice: 'E Minor — 2nd Inversion (Em/B)',
    choices: [
      'E Minor — Root Position (E–G–B)',
      'E Minor — 1st Inversion (Em/G)',
      'E Minor — 2nd Inversion (Em/B)',
      'B Minor — Root Position (B–D–F♯)',
    ],
    explanation: 'E Minor 2nd inversion puts the 5th (B) in the bass (B–E–G), with the 4th interval B–E at the bottom.',
  },
];

function createInversionCards(): CardDefinition[] {
  const cards: CardDefinition[] = [];

  for (const inv of CHORD_INVERSIONS) {
    const midis = inv.notes
      .map((n) => Midi.toMidi(n))
      .filter((m): m is number => m !== null);
    const conceptId = `inv-${inv.id}`;

    // Modality 1: Play the Inversion from Symbol (enforces exact bass pitch class!)
    cards.push({
      id: `inv-${inv.id}-play`,
      conceptId,
      module: 'chords',
      subTopic: 'chord-inversions',
      inputMode: 'midi_or_qwerty',
      promptData: {
        clef: 'treble',
        events: [{ notes: [...inv.notes], duration: 'w' }],
        chordPrompt: {
          symbol: inv.slashSymbol,
          subtitle: `${inv.chordName} · ${inv.inversionLabel} (${inv.bassNote} in the bass)`,
          badge: `${inv.inversionLabel} · Lowest Key = ${inv.bassNote}`,
        },
        label: `Play ${inv.chordName} in ${inv.inversionLabel} with ${inv.bassNote} as the lowest note`,
      },
      expectedAnswer: {
        midiNotes: midis,
        matchMode: 'inversion',
        canonicalText: `${inv.slashSymbol} (${inv.notes.join('–')})`,
      },
      explanation: inv.explanation,
    });

    // Modality 2: Identify Written Inversion on the Staff
    cards.push({
      id: `inv-${inv.id}-identify`,
      conceptId,
      module: 'chords',
      subTopic: 'chord-inversions',
      inputMode: 'multiple_choice',
      promptData: {
        clef: 'treble',
        events: [{ notes: [...inv.notes], duration: 'w' }],
        label: 'Identify this chord and its inversion',
      },
      expectedAnswer: {
        midiNotes: midis,
        canonicalText: inv.correctChoice,
        choices: inv.choices,
      },
      explanation: inv.explanation,
    });
  }

  return cards;
}

interface SeventhChordSpec {
  symbol: string;
  displayName: string;
  qualityLabel: 'Major 7th' | 'Dominant 7th' | 'Minor 7th';
  notes: [string, string, string, string];
  formula: string;
}

const SEVENTH_CHORDS: readonly SeventhChordSpec[] = [
  {
    symbol: 'Cmaj7',
    displayName: 'C Major 7th',
    qualityLabel: 'Major 7th',
    notes: ['C4', 'E4', 'G4', 'B4'],
    formula: 'C Major triad (C–E–G) + Major 7th (B, 1 half step below C) — lush & dreamy, all white keys.',
  },
  {
    symbol: 'Fmaj7',
    displayName: 'F Major 7th',
    qualityLabel: 'Major 7th',
    notes: ['F4', 'A4', 'C5', 'E5'],
    formula: 'F Major triad (F–A–C) + Major 7th (E, 1 half step below F) — warm & open, all white keys.',
  },
  {
    symbol: 'G7',
    displayName: 'G Dominant 7th',
    qualityLabel: 'Dominant 7th',
    notes: ['G4', 'B4', 'D5', 'F5'],
    formula: 'G Major triad (G–B–D) + Minor 7th (F, 2 half steps below G) — pulls strongly home to C Major!',
  },
  {
    symbol: 'C7',
    displayName: 'C Dominant 7th',
    qualityLabel: 'Dominant 7th',
    notes: ['C4', 'E4', 'G4', 'Bb4'],
    formula: 'C Major triad (C–E–G) + Minor 7th (B♭, 2 half steps below C) — classic bluesy tension pulling to F.',
  },
  {
    symbol: 'D7',
    displayName: 'D Dominant 7th',
    qualityLabel: 'Dominant 7th',
    notes: ['D4', 'F#4', 'A4', 'C5'],
    formula: 'D Major triad (D–F♯–A) + Minor 7th (C, 2 half steps below D) — pulls strongly to G Major.',
  },
  {
    symbol: 'Dm7',
    displayName: 'D Minor 7th',
    qualityLabel: 'Minor 7th',
    notes: ['D4', 'F4', 'A4', 'C5'],
    formula: 'D Minor triad (D–F–A) + Minor 7th (C) — smooth, jazzy ii7 chord in C Major (all white keys).',
  },
  {
    symbol: 'Am7',
    displayName: 'A Minor 7th',
    qualityLabel: 'Minor 7th',
    notes: ['A4', 'C5', 'E5', 'G5'],
    formula: 'A Minor triad (A–C–E) + Minor 7th (G) — mellow vi7 chord in C Major (all white keys).',
  },
  {
    symbol: 'Em7',
    displayName: 'E Minor 7th',
    qualityLabel: 'Minor 7th',
    notes: ['E4', 'G4', 'B4', 'D5'],
    formula: 'E Minor triad (E–G–B) + Minor 7th (D) — soulful iii7 chord in C Major (all white keys).',
  },
];

function createSeventhChordCards(): CardDefinition[] {
  const cards: CardDefinition[] = [];

  for (const ch of SEVENTH_CHORDS) {
    const midis = ch.notes
      .map((n) => Midi.toMidi(n))
      .filter((m): m is number => m !== null);
    const conceptId = `seventh-${ch.symbol}`;

    // Modality 1: Symbol-Only From-Memory Play
    cards.push({
      id: `seventh-${ch.symbol}-symbol-play`,
      conceptId,
      module: 'chords',
      subTopic: 'seventh-chords',
      inputMode: 'midi_or_qwerty',
      promptData: {
        clef: 'treble',
        events: [{ notes: [...ch.notes], duration: 'w' }],
        chordPrompt: {
          symbol: ch.symbol,
          subtitle: `${ch.displayName} (${ch.qualityLabel})`,
          badge: '4-Note Chord · From Memory',
        },
        label: `Build ${ch.symbol} (${ch.displayName}) on your keyboard`,
      },
      expectedAnswer: {
        midiNotes: midis,
        matchMode: 'pitch_class_set',
        canonicalText: `${ch.symbol} (${ch.notes.join('–')})`,
      },
      explanation: `${ch.symbol} (${ch.displayName}): ${ch.formula}`,
    });

    // Modality 2: Staff-Only Sight-Read Play
    cards.push({
      id: `seventh-${ch.symbol}-staff-play`,
      conceptId,
      module: 'chords',
      subTopic: 'seventh-chords',
      inputMode: 'midi_or_qwerty',
      promptData: {
        clef: 'treble',
        events: [{ notes: [...ch.notes], duration: 'w' }],
        label: 'Sight-read and play this 7th chord on your keyboard',
      },
      expectedAnswer: {
        midiNotes: midis,
        matchMode: 'pitch_class_set',
        canonicalText: `${ch.symbol} (${ch.notes.join('–')})`,
      },
      explanation: `${ch.symbol} (${ch.displayName}): ${ch.formula}`,
    });

    // Modality 3: Name the Written 7th Chord
    cards.push({
      id: `seventh-${ch.symbol}-name`,
      conceptId,
      module: 'chords',
      subTopic: 'seventh-chords',
      inputMode: 'text',
      promptData: {
        clef: 'treble',
        events: [{ notes: [...ch.notes], duration: 'w' }],
        label: 'Name this 7th chord (e.g., Cmaj7, G7, or Dm7)',
      },
      expectedAnswer: {
        midiNotes: midis,
        canonicalText: ch.symbol,
        textAliases: [ch.displayName],
      },
      explanation: `${ch.symbol} (${ch.displayName}): ${ch.formula}`,
    });
  }

  return cards;
}

interface VisualIntervalSpec {
  id: string;
  clef: 'treble' | 'bass';
  presentation: 'harmonic' | 'melodic';
  notes: [string, string];
  canonical: string;
  choices: string[];
  explanation: string;
}

const VISUAL_INTERVALS: readonly VisualIntervalSpec[] = [
  {
    id: 'treble-2nd-harm',
    clef: 'treble',
    presentation: 'harmonic',
    notes: ['F4', 'G4'],
    canonical: '2nd (Step)',
    choices: ['2nd (Step)', '3rd (Skip)', '4th', '5th'],
    explanation: 'F4 → G4 is a 2nd: adjacent space-to-line noteheads sit right next to each other (offset diagonally when stacked).',
  },
  {
    id: 'treble-2nd-mel',
    clef: 'treble',
    presentation: 'melodic',
    notes: ['G4', 'A4'],
    canonical: '2nd (Step)',
    choices: ['2nd (Step)', '3rd (Skip)', '4th', '5th'],
    explanation: 'G4 → A4 steps directly from Line 2 to Space 2 — a visual 2nd (line to adjacent space).',
  },
  {
    id: 'treble-3rd-harm',
    clef: 'treble',
    presentation: 'harmonic',
    notes: ['E4', 'G4'],
    canonical: '3rd (Skip)',
    choices: ['2nd (Step)', '3rd (Skip)', '4th', '5th'],
    explanation: 'E4 → G4 is a 3rd: Line 1 directly to Line 2 (line-to-next-line or space-to-next-space = always a 3rd!).',
  },
  {
    id: 'bass-3rd-harm',
    clef: 'bass',
    presentation: 'harmonic',
    notes: ['C3', 'E3'],
    canonical: '3rd (Skip)',
    choices: ['2nd (Step)', '3rd (Skip)', '4th', '5th'],
    explanation: 'C3 → E3 sits in Space 2 and Space 3 — space-to-next-space stacked snugly together is always a 3rd.',
  },
  {
    id: 'treble-4th-harm',
    clef: 'treble',
    presentation: 'harmonic',
    notes: ['E4', 'A4'],
    canonical: '4th',
    choices: ['2nd (Step)', '3rd (Skip)', '4th', '5th'],
    explanation: 'E4 (Line 1) → A4 (Space 2) is a 4th: mixed line-to-space with one line/space gap in between.',
  },
  {
    id: 'treble-4th-mel',
    clef: 'treble',
    presentation: 'melodic',
    notes: ['G4', 'C5'],
    canonical: '4th',
    choices: ['3rd (Skip)', '4th', '5th', '6th'],
    explanation: 'G4 (Line 2) → C5 (Space 3) spans 4 letter names (G–A–B–C) — a melodic 4th (line to space).',
  },
  {
    id: 'treble-5th-harm',
    clef: 'treble',
    presentation: 'harmonic',
    notes: ['E4', 'B4'],
    canonical: '5th',
    choices: ['3rd (Skip)', '4th', '5th', '6th'],
    explanation: 'E4 (Line 1) → B4 (Line 3) is a 5th: line-to-line skipping one full line in the middle (like the outer frame of a triad!).',
  },
  {
    id: 'bass-5th-harm',
    clef: 'bass',
    presentation: 'harmonic',
    notes: ['G2', 'D3'],
    canonical: '5th',
    choices: ['3rd (Skip)', '4th', '5th', 'Octave (8th)'],
    explanation: 'G2 (Line 1) → D3 (Line 3) skips Line 2 in between — classic line-skip-line visual 5th!',
  },
  {
    id: 'treble-5th-mel',
    clef: 'treble',
    presentation: 'melodic',
    notes: ['F4', 'C5'],
    canonical: '5th',
    choices: ['3rd (Skip)', '4th', '5th', '6th'],
    explanation: 'F4 (Space 1) → C5 (Space 3) skips Space 2 in between — space-skip-space is always a 5th!',
  },
  {
    id: 'treble-6th-harm',
    clef: 'treble',
    presentation: 'harmonic',
    notes: ['F4', 'D5'],
    canonical: '6th',
    choices: ['4th', '5th', '6th', 'Octave (8th)'],
    explanation: 'F4 (Space 1) → D5 (Line 4) is one step wider than a 5th (space-to-line) = a 6th (F–G–A–B–C–D).',
  },
  {
    id: 'treble-8th-mel',
    clef: 'treble',
    presentation: 'melodic',
    notes: ['C4', 'C5'],
    canonical: 'Octave (8th)',
    choices: ['5th', '6th', '7th', 'Octave (8th)'],
    explanation: 'C4 (ledger line below) → C5 (Space 3) is an Octave (8th): always opposite parity (line to space) spanning 8 steps.',
  },
  {
    id: 'bass-8th-mel',
    clef: 'bass',
    presentation: 'melodic',
    notes: ['G2', 'G3'],
    canonical: 'Octave (8th)',
    choices: ['4th', '5th', '6th', 'Octave (8th)'],
    explanation: 'G2 (Line 1) → G3 (Space 4) spans a full Octave (8th) from bottom line to top space.',
  },
];

function createVisualIntervalCards(): CardDefinition[] {
  return VISUAL_INTERVALS.map((iv) => {
    const midis = iv.notes
      .map((n) => Midi.toMidi(n))
      .filter((m): m is number => m !== null);
    const events: RhythmEvent[] =
      iv.presentation === 'harmonic'
        ? [{ notes: [...iv.notes], duration: 'w' }]
        : [
            { notes: [iv.notes[0]], duration: 'h' },
            { notes: [iv.notes[1]], duration: 'h' },
          ];

    return {
      id: `visual-interval-${iv.id}`,
      conceptId: `visual-interval-${iv.id}`,
      module: 'notation',
      subTopic: 'visual-intervals',
      inputMode: 'multiple_choice',
      promptData: {
        clef: iv.clef,
        events,
        label: `Spot the interval distance by sight (${iv.presentation === 'harmonic' ? 'stacked' : 'melodic'})`,
      },
      expectedAnswer: {
        midiNotes: midis,
        canonicalText: iv.canonical,
        choices: iv.choices,
      },
      explanation: iv.explanation,
    };
  });
}

interface ProgressionSpec {
  id: string;
  keySignature: string;
  keyLabel: string;
  numerals: string;
  chords: Array<{ symbol: string; notes: string[] }>;
  explanation: string;
}

const COMMON_PROGRESSIONS: readonly ProgressionSpec[] = [
  {
    id: 'C-I-IV-V-I',
    keySignature: 'C',
    keyLabel: 'C Major',
    numerals: 'I - IV - V - I',
    chords: [
      { symbol: 'C', notes: ['C4', 'E4', 'G4'] },
      { symbol: 'F', notes: ['F4', 'A4', 'C5'] },
      { symbol: 'G', notes: ['G4', 'B4', 'D5'] },
      { symbol: 'C', notes: ['C4', 'E4', 'G4'] },
    ],
    explanation:
      'In C Major: C = I (tonic), F = IV (subdominant), G = V (dominant), resolving home to C = I.',
  },
  {
    id: 'C-ii-V-I',
    keySignature: 'C',
    keyLabel: 'C Major',
    numerals: 'ii - V - I',
    chords: [
      { symbol: 'Dm', notes: ['D4', 'F4', 'A4'] },
      { symbol: 'G', notes: ['G4', 'B4', 'D5'] },
      { symbol: 'C', notes: ['C4', 'E4', 'G4'] },
    ],
    explanation:
      'The classic jazz & pop cadence in C Major: Dm = ii (minor), G = V (dominant tension), C = I (resolution).',
  },
  {
    id: 'C-I-V-vi-IV',
    keySignature: 'C',
    keyLabel: 'C Major',
    numerals: 'I - V - vi - IV',
    chords: [
      { symbol: 'C', notes: ['C4', 'E4', 'G4'] },
      { symbol: 'G', notes: ['G4', 'B4', 'D5'] },
      { symbol: 'Am', notes: ['A4', 'C5', 'E5'] },
      { symbol: 'F', notes: ['F4', 'A4', 'C5'] },
    ],
    explanation:
      'The famous four-chord pop progression in C Major: C (I) → G (V) → Am (vi, lowercase minor) → F (IV).',
  },
  {
    id: 'C-I-vi-IV-V',
    keySignature: 'C',
    keyLabel: 'C Major',
    numerals: 'I - vi - IV - V',
    chords: [
      { symbol: 'C', notes: ['C4', 'E4', 'G4'] },
      { symbol: 'Am', notes: ['A4', 'C5', 'E5'] },
      { symbol: 'F', notes: ['F4', 'A4', 'C5'] },
      { symbol: 'G', notes: ['G4', 'B4', 'D5'] },
    ],
    explanation:
      'The classic 50s doo-wop progression in C Major: C (I) → Am (vi) → F (IV) → G (V).',
  },
  {
    id: 'G-I-IV-V-I',
    keySignature: 'G',
    keyLabel: 'G Major',
    numerals: 'I - IV - V - I',
    chords: [
      { symbol: 'G', notes: ['G4', 'B4', 'D5'] },
      { symbol: 'C', notes: ['C4', 'E4', 'G4'] },
      { symbol: 'D', notes: ['D4', 'F#4', 'A4'] },
      { symbol: 'G', notes: ['G4', 'B4', 'D5'] },
    ],
    explanation:
      'In G Major (1 sharp: F#): G = I, C = IV, D (D–F#–A) = V, resolving back to G = I.',
  },
  {
    id: 'G-ii-V-I',
    keySignature: 'G',
    keyLabel: 'G Major',
    numerals: 'ii - V - I',
    chords: [
      { symbol: 'Am', notes: ['A4', 'C5', 'E5'] },
      { symbol: 'D', notes: ['D4', 'F#4', 'A4'] },
      { symbol: 'G', notes: ['G4', 'B4', 'D5'] },
    ],
    explanation:
      'In G Major (1 sharp: F#): Am = ii (minor 2nd degree), D = V (major 5th degree), G = I.',
  },
  {
    id: 'F-ii-V-I',
    keySignature: 'F',
    keyLabel: 'F Major',
    numerals: 'ii - V - I',
    chords: [
      { symbol: 'Gm', notes: ['G4', 'Bb4', 'D5'] },
      { symbol: 'C', notes: ['C4', 'E4', 'G4'] },
      { symbol: 'F', notes: ['F4', 'A4', 'C5'] },
    ],
    explanation:
      'In F Major (1 flat: Bb): Gm (G–Bb–D) = ii (minor), C = V, resolving to F = I.',
  },
];

function createProgressionCards(): CardDefinition[] {
  const cards: CardDefinition[] = [];

  for (const prog of COMMON_PROGRESSIONS) {
    const conceptId = `prog-${prog.id}`;
    const events: RhythmEvent[] = prog.chords.map((c) => ({
      notes: c.notes,
      duration: 'h',
    }));
    const midiSequence: number[][] = prog.chords.map((c) =>
      c.notes.map((n) => Midi.toMidi(n)).filter((m): m is number => m !== null)
    );
    const progressionSymbols = prog.chords.map((c) => c.symbol);

    // Modality 1: Roman Numeral Analysis (Text)
    cards.push({
      id: `prog-${prog.id}-analyze`,
      conceptId,
      module: 'progressions',
      subTopic: 'common-progressions',
      inputMode: 'text',
      promptData: {
        clef: 'treble',
        keySignature: prog.keySignature,
        events,
        progression: progressionSymbols,
        autoPlayAudio: true,
        label: `Key of ${prog.keyLabel}: Write the Roman numerals for ${progressionSymbols.join(' → ')}`,
      },
      expectedAnswer: {
        midiSequence,
        canonicalText: prog.numerals,
      },
      explanation: prog.explanation,
    });

    // Modality 2: Play the Progression step-by-step on MIDI / QWERTY
    cards.push({
      id: `prog-${prog.id}-play`,
      conceptId,
      module: 'progressions',
      subTopic: 'common-progressions',
      inputMode: 'midi_or_qwerty',
      promptData: {
        clef: 'treble',
        keySignature: prog.keySignature,
        events,
        progression: progressionSymbols,
        label: `Key of ${prog.keyLabel}: Play ${prog.numerals} (${progressionSymbols.join(' → ')})`,
      },
      expectedAnswer: {
        midiSequence,
        matchMode: 'pitch_class_set',
        canonicalText: `${prog.numerals} (${progressionSymbols.join(' → ')})`,
      },
      explanation: prog.explanation,
    });
  }

  return cards;
}

interface KeySignatureSpec {
  key: string;
  label: string;
  accidentalsSummary: string;
  scaleNotes: string[];
  includePlayScale: boolean;
  trick: string;
}

const BEGINNER_KEY_SIGNATURES: readonly KeySignatureSpec[] = [
  {
    key: 'C',
    label: 'C Major',
    accidentalsSummary: 'No sharps or flats (all natural keys)',
    scaleNotes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
    includePlayScale: true,
    trick: 'C Major has 0 sharps and 0 flats — it uses only the white keys on the piano.',
  },
  {
    key: 'G',
    label: 'G Major',
    accidentalsSummary: '1 sharp (F#)',
    scaleNotes: ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'],
    includePlayScale: true,
    trick: 'Last-sharp trick: 1 sharp is F# — go up 1 half step from F# to land on G Major.',
  },
  {
    key: 'D',
    label: 'D Major',
    accidentalsSummary: '2 sharps (F#, C#)',
    scaleNotes: ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'],
    includePlayScale: true,
    trick: 'Last-sharp trick: the last sharp is C# — go up 1 half step from C# to land on D Major.',
  },
  {
    key: 'A',
    label: 'A Major',
    accidentalsSummary: '3 sharps (F#, C#, G#)',
    scaleNotes: ['A4', 'B4', 'C#5', 'D5', 'E5', 'F#5', 'G#5', 'A5'],
    includePlayScale: false,
    trick: 'Last-sharp trick: the 3rd (last) sharp is G# — go up 1 half step from G# to land on A Major.',
  },
  {
    key: 'F',
    label: 'F Major',
    accidentalsSummary: '1 flat (Bb)',
    scaleNotes: ['F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5'],
    includePlayScale: true,
    trick: '1 flat (Bb) is always F Major — the one flat key to memorize directly.',
  },
  {
    key: 'Bb',
    label: 'Bb Major',
    accidentalsSummary: '2 flats (Bb, Eb)',
    scaleNotes: ['Bb3', 'C4', 'D4', 'Eb4', 'F4', 'G4', 'A4', 'Bb4'],
    includePlayScale: true,
    trick: 'Second-to-last flat trick: with flats Bb and Eb, the second-to-last flat is Bb → Bb Major!',
  },
  {
    key: 'Eb',
    label: 'Eb Major',
    accidentalsSummary: '3 flats (Bb, Eb, Ab)',
    scaleNotes: ['Eb4', 'F4', 'G4', 'Ab4', 'Bb4', 'C5', 'D5', 'Eb5'],
    includePlayScale: false,
    trick: 'Second-to-last flat trick: with flats Bb, Eb, and Ab, the second-to-last flat is Eb → Eb Major!',
  },
];

function createKeySignatureCards(): CardDefinition[] {
  const cards: CardDefinition[] = [];

  const sharpChoices = ['C Major', 'G Major', 'D Major', 'A Major'];
  const flatChoices = ['C Major', 'F Major', 'Bb Major', 'Eb Major'];
  const accidentalChoicesPool = [
    '1 sharp (F#)',
    '2 sharps (F#, C#)',
    '3 sharps (F#, C#, G#)',
    '1 flat (Bb)',
    '2 flats (Bb, Eb)',
    '3 flats (Bb, Eb, Ab)',
  ];

  for (const spec of BEGINNER_KEY_SIGNATURES) {
    const conceptId = `key-${spec.key}`;
    const isFlatKey = spec.key === 'F' || spec.key.includes('b');

    // Modality 1: Identify Key Signature from Staff (Multiple Choice)
    cards.push({
      id: `keysig-${spec.key}-identify`,
      conceptId,
      module: 'notation',
      subTopic: 'key-signatures',
      inputMode: 'multiple_choice',
      promptData: {
        clef: 'treble',
        keySignature: spec.key,
        events: [],
        label: 'Which Major key has this key signature?',
      },
      expectedAnswer: {
        canonicalText: spec.label,
        choices: isFlatKey ? flatChoices : sharpChoices,
      },
      explanation: `${spec.label} (${spec.accidentalsSummary}). ${spec.trick}`,
    });

    // Modality 2: Recall which sharps/flats belong to this key (skip C Major)
    if (spec.key !== 'C') {
      const distractors = accidentalChoicesPool
        .filter((c) => c !== spec.accidentalsSummary)
        .slice(0, 3);
      const choices = [spec.accidentalsSummary, ...distractors].sort();

      cards.push({
        id: `keysig-${spec.key}-accidentals`,
        conceptId,
        module: 'notation',
        subTopic: 'key-signatures',
        inputMode: 'multiple_choice',
        promptData: {
          clef: 'treble',
          keySignature: spec.key,
          events: [{ notes: [spec.scaleNotes[0]], duration: 'w' }],
          label: `Which sharps or flats belong to ${spec.label}?`,
        },
        expectedAnswer: {
          canonicalText: spec.accidentalsSummary,
          choices,
        },
        explanation: `${spec.label} has ${spec.accidentalsSummary}. Scale: ${spec.scaleNotes.map((n) => n.replace(/\d+$/, '')).join(' – ')}.`,
      });
    }

    // Modality 3: Play the Major Scale step-by-step on MIDI / QWERTY
    if (spec.includePlayScale) {
      const scaleLabels = spec.scaleNotes.map((n) => n.replace(/\d+$/, ''));
      const midiSequence = spec.scaleNotes
        .map((n) => Midi.toMidi(n))
        .filter((m): m is number => m !== null)
        .map((m) => [m]);

      cards.push({
        id: `keysig-${spec.key}-scale-play`,
        conceptId,
        module: 'notation',
        subTopic: 'key-signatures',
        inputMode: 'midi_or_qwerty',
        promptData: {
          clef: 'treble',
          keySignature: spec.key,
          events: spec.scaleNotes.map((n) => ({ notes: [n], duration: 'q' })),
          progression: scaleLabels,
          label: `Play the ${spec.label} scale (1 octave, any comfortable octave)`,
        },
        expectedAnswer: {
          midiSequence,
          matchMode: 'pitch_class_set',
          canonicalText: `${spec.label} scale: ${scaleLabels.join(' – ')}`,
        },
        explanation: `${spec.label} follows W–W–H–W–W–W–H (${spec.accidentalsSummary}): ${scaleLabels.join(' – ')}.`,
      });
    }
  }

  return cards;
}

interface MelodyMotifSpec {
  id: string;
  clef: 'treble' | 'bass';
  keySignature: string;
  keyLabel: string;
  notes: string[];
  durations: string[];
  contourHint: string;
}

const MELODY_MOTIFS: readonly MelodyMotifSpec[] = [
  {
    id: 'treble-C-step-skip',
    clef: 'treble',
    keySignature: 'C',
    keyLabel: 'C Major',
    notes: ['C4', 'D4', 'E4', 'G4'],
    durations: ['q', 'q', 'q', 'h'],
    contourHint: 'Steps up C → D → E, then skips a 3rd up to G4.',
  },
  {
    id: 'treble-C-triad-arch',
    clef: 'treble',
    keySignature: 'C',
    keyLabel: 'C Major',
    notes: ['C4', 'E4', 'G4', 'E4', 'C4'],
    durations: ['q', 'q', 'q', 'q', 'h'],
    contourHint: 'Arpeggiates up and down the C Major triad (C–E–G–E–C).',
  },
  {
    id: 'treble-C-descend',
    clef: 'treble',
    keySignature: 'C',
    keyLabel: 'C Major',
    notes: ['G4', 'F4', 'E4', 'D4', 'C4'],
    durations: ['q', 'q', 'q', 'q', 'h'],
    contourHint: 'Smooth 5-finger descending scale from G4 down to Middle C.',
  },
  {
    id: 'treble-C-leap-resolve',
    clef: 'treble',
    keySignature: 'C',
    keyLabel: 'C Major',
    notes: ['E4', 'G4', 'F4', 'D4', 'C4'],
    durations: ['q', 'q', 'q', 'q', 'h'],
    contourHint: 'Skips up E4 → G4, steps down to F4, skips to D4, and resolves to C4.',
  },
  {
    id: 'treble-C-upper-phrase',
    clef: 'treble',
    keySignature: 'C',
    keyLabel: 'C Major',
    notes: ['G4', 'A4', 'B4', 'C5'],
    durations: ['q', 'q', 'q', 'h'],
    contourHint: 'Walks straight up the upper half of C Major from G4 to C5.',
  },
  {
    id: 'treble-C-ode-motif',
    clef: 'treble',
    keySignature: 'C',
    keyLabel: 'C Major',
    notes: ['E4', 'E4', 'F4', 'G4', 'G4'],
    durations: ['q', 'q', 'q', 'q', 'h'],
    contourHint: 'Classic Ode to Joy opening contour: repeated E4, step to F4, repeated G4.',
  },
  {
    id: 'bass-C-triad-climb',
    clef: 'bass',
    keySignature: 'C',
    keyLabel: 'C Major',
    notes: ['C3', 'E3', 'G3', 'C4'],
    durations: ['q', 'q', 'q', 'h'],
    contourHint: 'Bass clef C Major arpeggio climbing up to Middle C (C4).',
  },
  {
    id: 'bass-C-walking-line',
    clef: 'bass',
    keySignature: 'C',
    keyLabel: 'C Major',
    notes: ['G2', 'A2', 'B2', 'C3'],
    durations: ['q', 'q', 'q', 'h'],
    contourHint: 'Walks smoothly up from the bottom line (G2) to C3.',
  },
  {
    id: 'bass-C-cadence-bass',
    clef: 'bass',
    keySignature: 'C',
    keyLabel: 'C Major',
    notes: ['C3', 'F3', 'G3', 'C3'],
    durations: ['q', 'q', 'q', 'h'],
    contourHint: 'Classic I–IV–V–I bass root line: C3 → F3 → G3 → C3.',
  },
  {
    id: 'treble-G-major-motif',
    clef: 'treble',
    keySignature: 'G',
    keyLabel: 'G Major (F#)',
    notes: ['G4', 'A4', 'B4', 'D5'],
    durations: ['q', 'q', 'q', 'h'],
    contourHint: 'In G Major: steps G → A → B then skips up a 3rd to D5.',
  },
  {
    id: 'treble-G-leading-tone',
    clef: 'treble',
    keySignature: 'G',
    keyLabel: 'G Major (F#)',
    notes: ['G4', 'F#4', 'G4', 'B4'],
    durations: ['q', 'q', 'q', 'h'],
    contourHint: 'Remember the 1♯ key signature: the F dips to F#4 before resolving up to G4 → B4.',
  },
  {
    id: 'treble-F-major-motif',
    clef: 'treble',
    keySignature: 'F',
    keyLabel: 'F Major (Bb)',
    notes: ['F4', 'G4', 'A4', 'Bb4', 'A4'],
    durations: ['q', 'q', 'q', 'q', 'h'],
    contourHint: 'Remember the 1♭ key signature: the 4th note is Bb4 (black key) before stepping back to A4.',
  },
];

function createMelodyCards(): CardDefinition[] {
  return MELODY_MOTIFS.map((m) => {
    const midiSequence = m.notes
      .map((n) => Midi.toMidi(n))
      .filter((midi): midi is number => midi !== null)
      .map((midi) => [midi]);

    return {
      id: `melody-${m.id}-play`,
      conceptId: `melody-${m.id}`,
      module: 'notation',
      subTopic: 'melody-reading',
      inputMode: 'midi_or_qwerty',
      promptData: {
        clef: m.clef,
        keySignature: m.keySignature,
        events: m.notes.map((n, idx) => ({
          notes: [n],
          duration: m.durations[idx] ?? 'q',
        })),
        progression: m.notes,
        label: `Sight-read and play this ${m.clef} clef melody in order (${m.keyLabel})`,
      },
      expectedAnswer: {
        midiSequence,
        matchMode: 'exact_midi',
        canonicalText: m.notes.join(' → '),
      },
      explanation: `${m.notes.join(' → ')}: ${m.contourHint}`,
    };
  });
}

export const CURRICULUM_CARDS: readonly CardDefinition[] = [
  ...createSingleNoteCards(
    'treble',
    'treble-naturals',
    ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5'],
    TREBLE_MNEMONICS
  ),
  ...createSingleNoteCards(
    'bass',
    'bass-naturals',
    ['F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'],
    BASS_MNEMONICS
  ),
  ...createSingleNoteCards(
    'treble',
    'accidentals',
    ['F#4', 'Bb4', 'C#4', 'Eb4', 'G#4'],
    ACCIDENTAL_MNEMONICS,
    true
  ),
  ...createKeySignatureCards(),
  ...createVisualIntervalCards(),
  ...createMelodyCards(),
  ...BASIC_RHYTHM_CARDS,
  ...DOTTED_AND_TIES_CARDS,
  ...EAR_INTERVAL_CARDS,
  ...createTriadCards(),
  ...createExpandedTriadCards(),
  ...createInversionCards(),
  ...createSeventhChordCards(),
  ...createProgressionCards(),
  ...TERMINOLOGY_CARDS,
];

function durationToBeats(ev: RhythmEvent): number {
  const base = ev.duration.replace(/r$/, '');
  let beats = 1;
  if (base === 'w') beats = 4;
  else if (base === 'h') beats = 2;
  else if (base === 'q') beats = 1;
  else if (base === '8') beats = 0.5;
  else if (base === '16') beats = 0.25;
  return ev.dotted ? beats * 1.5 : beats;
}

/** Plays the audio representation of a card (target pitch hint, ear-training interval/triad, or progression). */
export async function playCardAudio(card: CardDefinition): Promise<void> {
  await pianoAudio.unlock();

  // Ear-training intervals: play melodically
  if (card.promptData.hideNotation && card.expectedAnswer.midiNotes && card.expectedAnswer.midiNotes.length === 2) {
    pianoAudio.playArpeggio(card.expectedAnswer.midiNotes, 0.45, '2n');
    return;
  }

  // Ear-training triads: play full chord cleanly
  if (card.promptData.hideNotation && card.expectedAnswer.midiNotes && card.expectedAnswer.midiNotes.length >= 3) {
    pianoAudio.playChord(card.expectedAnswer.midiNotes, '2n', 0.8);
    return;
  }

  // Multi-step sequences: brisk melody for scales (1 note/step), steady chord pulse for progressions
  if (card.expectedAnswer.midiSequence && card.expectedAnswer.midiSequence.length > 0) {
    const isSingleNoteScale = card.expectedAnswer.midiSequence.every((step) => step.length === 1);
    if (isSingleNoteScale) {
      pianoAudio.playRhythmEvents(
        card.expectedAnswer.midiSequence.map((midis, idx, arr) => ({
          midis,
          beats: idx === arr.length - 1 ? 1.5 : 0.55,
        })),
        112
      );
      return;
    }

    pianoAudio.playRhythmEvents(
      card.expectedAnswer.midiSequence.map((midis, idx, arr) => ({
        midis,
        beats: idx === arr.length - 1 ? 2 : 1.5,
      })),
      96
    );
    return;
  }

  const events = card.promptData.events;
  if (events && events.length > 0) {
    const playable: Array<{ midis: number[]; beats: number }> = [];
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      const isRest = ev.notes.length === 0 || ev.duration.endsWith('r');
      let beats = durationToBeats(ev);

      // Merge tied duration into the first note so it sounds continuously
      while (ev.tiedToNext && i + 1 < events.length) {
        i++;
        beats += durationToBeats(events[i]);
        if (!events[i].tiedToNext) break;
      }

      const midis = isRest
        ? []
        : ev.notes
            .map((n) => Midi.toMidi(n))
            .filter((m): m is number => m !== null);

      playable.push({ midis, beats });
    }
    pianoAudio.playRhythmEvents(playable, 96);
    return;
  }

  if (card.expectedAnswer.midiNotes && card.expectedAnswer.midiNotes.length > 0) {
    pianoAudio.playChord(card.expectedAnswer.midiNotes, '2n', 0.8);
  }
}
