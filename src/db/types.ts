export type ModuleType = 'notation' | 'rhythm' | 'chords' | 'progressions' | 'terminology';
export type InputMode = 'midi_or_qwerty' | 'text' | 'multiple_choice' | 'rhythm_tap';
export type MidiMatchMode = 'exact_midi' | 'pitch_class_set' | 'any_octave' | 'inversion';
export type ClefType = 'treble' | 'bass' | 'grand';
export type SrsRating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

export interface RhythmEvent {
  notes: string[];
  duration: string;
  dotted?: boolean;
  tiedToNext?: boolean;
  staccato?: boolean;
  /** Render note in muted slate as a given starting/reference pitch rather than the target */
  muted?: boolean;
  /** Render an unmistakable dashed "?" target placeholder badge on the staff (e.g. "? +m6") */
  ghostLabel?: string;
}

/** Immutable curriculum card definition (code-driven; never stale in IndexedDB) */
export interface CardDefinition {
  id: string;
  conceptId: string;
  module: ModuleType;
  subTopic: string;
  inputMode: InputMode;
  promptData: {
    clef?: ClefType;
    keySignature?: string;
    timeSignature?: string;
    events?: RhythmEvent[];
    /** Optional events shown once the card is answered/revealed (e.g. replacing a ghost "?" interval slot with the real note) */
    revealedEvents?: RhythmEvent[];
    /** Optional reference MIDI notes highlighted subtly in sky blue on the piano (e.g. starting root of an interval drill) */
    referenceMidiNotes?: number[];
    progression?: string[];
    /** No-crutch chord symbol stage shown while answering (reveals staff once answered) */
    chordPrompt?: {
      symbol: string;
      subtitle?: string;
      badge?: string;
    };
    /** Visual symbol or Italian term card stage for terminology flashcards */
    termPrompt?: {
      symbol: string;
      subtitle?: string;
      badge?: string;
    };
    hideNotation?: boolean;
    autoPlayAudio?: boolean;
    label: string;
  };
  expectedAnswer: {
    midiNotes?: number[];
    midiSequence?: number[][];
    matchMode?: MidiMatchMode;
    canonicalText?: string;
    textAliases?: string[];
    strictEnharmonic?: boolean;
    choices?: string[];
  };
  explanation: string;
}

/** Persisted in Dexie (`cardProgress` table, PK: `cardId`) — mirrors ts-fsrs Card fields */
export interface CardProgress {
  cardId: string;
  conceptId: string;
  state: 0 | 1 | 2 | 3; // 0=New, 1=Learning, 2=Review, 3=Relearning
  dueDate: number; // Unix timestamp (ms)
  stability: number;
  difficulty: number;
  elapsedDays?: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  lastReview?: number; // Unix timestamp (ms)
}

/** Persisted in Dexie (`reviewLogs` table) */
export interface ReviewLog {
  id?: number;
  cardId: string;
  conceptId: string;
  inputMode: InputMode;
  rating: SrsRating;
  wasNew: boolean;
  responseTimeMs: number;
  attemptsCount: number;
  usedHint: boolean;
  timestamp: number;
}

/** Persisted in Dexie (`drillStats` table, PK: `topicId`) */
export interface DrillTopicStatRecord {
  topicId: string;
  totalAnswered: number;
  correctFirstTry: number;
  bestStreak: number;
  lastPracticedAt: number;
}

/** Persisted in Dexie (`settings` table) */
export interface UserSettings {
  id: 'default';
  enabledSubTopics: string[];
  newCardsPerDay: number;
  burySiblings: boolean;
  simulatedDayOffset: number;
  octaveShift: number;
  qwertyLatchMode: boolean;
  autoAdvanceOnCleanPass: boolean;
  volumeDb: number;
  preferredTimbre: 'grand-piano' | 'warm-piano' | 'electric-piano';
  preferredMidiInputId: string | null;
  /** Procedural Drills preferences */
  drillEnabledTopics: string[];
  drillInputFilter: 'all' | 'piano' | 'quiz';
  drillAdvanceMode: 'auto' | 'manual';
  drillAdaptiveWeighting: boolean;
}

export interface BackupPayloadV1 {
  version: 1;
  exportedAt: string;
  cardProgress: CardProgress[];
  reviewLogs: ReviewLog[];
  settings: UserSettings;
  drillStats?: DrillTopicStatRecord[];
}
