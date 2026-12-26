import { Midi } from 'tonal';
import type { RhythmEvent } from '../db/types';

export type SightReadingLevel = 1 | 2 | 3 | 4;
export type SightReadingClef = 'treble' | 'bass' | 'grand';

export interface SightReadingMeasure {
  trebleEvents: RhythmEvent[];
  bassEvents?: RhythmEvent[];
}

export interface PlayableStep {
  stepIndex: number;
  measureIndex: number;
  trebleEventIndex: number;
  midis: number[];
  noteNames: string[];
  /** Start beat offset from the start of the piece (for reference audio sync) */
  startBeat: number;
  beats: number;
}

export interface SightReadingPiece {
  id: string;
  level: SightReadingLevel;
  clef: SightReadingClef;
  keySignature: string;
  keyLabel: string;
  timeSignature: '4/4';
  measures: SightReadingMeasure[];
  playableSteps: PlayableStep[];
  /** All audio events (including rests and bass harmony) for Play Reference Audio */
  audioTimeline: Array<{
    startBeat: number;
    beats: number;
    midis: number[];
    stepIndex: number | null;
  }>;
}

export interface GeneratorOptions {
  level: SightReadingLevel;
  clefPreference?: 'treble' | 'bass';
  keyPreference?: 'random' | 'C' | 'G' | 'F' | 'D' | 'Bb';
}

interface KeyScaleSpec {
  key: string;
  label: string;
  trebleScale: string[]; // 8–9 diatonic notes comfortable on treble staff
  bassScale: string[]; // 8–9 diatonic notes comfortable on bass staff
  /** Root MIDI pitches for I, IV, V, vi in bass register (for Level 4 Grand Staff accompaniment) */
  bassHarmony: Record<'I' | 'IV' | 'V' | 'vi', string>;
}

const KEY_SCALES: Record<string, KeyScaleSpec> = {
  C: {
    key: 'C',
    label: 'C Major',
    trebleScale: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5'],
    bassScale: ['G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3'],
    bassHarmony: { I: 'C3', IV: 'F3', V: 'G2', vi: 'A2' },
  },
  G: {
    key: 'G',
    label: 'G Major (1♯: F#)',
    trebleScale: ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'],
    bassScale: ['G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F#3', 'G3'],
    bassHarmony: { I: 'G2', IV: 'C3', V: 'D3', vi: 'E3' },
  },
  F: {
    key: 'F',
    label: 'F Major (1♭: Bb)',
    trebleScale: ['F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5'],
    bassScale: ['F2', 'G2', 'A2', 'Bb2', 'C3', 'D3', 'E3', 'F3'],
    bassHarmony: { I: 'F2', IV: 'Bb2', V: 'C3', vi: 'D3' },
  },
  D: {
    key: 'D',
    label: 'D Major (2♯: F#, C#)',
    trebleScale: ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5'],
    bassScale: ['D2', 'E2', 'F#2', 'G2', 'A2', 'B2', 'C#3', 'D3'],
    bassHarmony: { I: 'D3', IV: 'G2', V: 'A2', vi: 'B2' },
  },
  Bb: {
    key: 'Bb',
    label: 'Bb Major (2♭: Bb, Eb)',
    trebleScale: ['Bb3', 'C4', 'D4', 'Eb4', 'F4', 'G4', 'A4', 'Bb4'],
    bassScale: ['Bb2', 'C3', 'D3', 'Eb3', 'F3', 'G3', 'A3', 'Bb3'],
    bassHarmony: { I: 'Bb2', IV: 'Eb3', V: 'F2', vi: 'G2' },
  },
};

type RhythmPattern = Array<{ duration: string; dotted?: boolean; isRest?: boolean; beats: number }>;

const LEVEL_1_PATTERNS: readonly RhythmPattern[] = [
  [
    { duration: 'q', beats: 1 },
    { duration: 'q', beats: 1 },
    { duration: 'q', beats: 1 },
    { duration: 'q', beats: 1 },
  ],
  [
    { duration: 'h', beats: 2 },
    { duration: 'q', beats: 1 },
    { duration: 'q', beats: 1 },
  ],
  [
    { duration: 'q', beats: 1 },
    { duration: 'q', beats: 1 },
    { duration: 'h', beats: 2 },
  ],
  [
    { duration: 'h', beats: 2 },
    { duration: 'h', beats: 2 },
  ],
];

const LEVEL_2_PATTERNS: readonly RhythmPattern[] = [
  [
    { duration: 'q', beats: 1 },
    { duration: '8', beats: 0.5 },
    { duration: '8', beats: 0.5 },
    { duration: 'h', beats: 2 },
  ],
  [
    { duration: 'h', dotted: true, beats: 3 },
    { duration: 'q', beats: 1 },
  ],
  [
    { duration: '8', beats: 0.5 },
    { duration: '8', beats: 0.5 },
    { duration: 'q', beats: 1 },
    { duration: 'q', beats: 1 },
    { duration: 'qr', isRest: true, beats: 1 },
  ],
  [
    { duration: 'q', beats: 1 },
    { duration: 'q', beats: 1 },
    { duration: '8', beats: 0.5 },
    { duration: '8', beats: 0.5 },
    { duration: 'q', beats: 1 },
  ],
  [
    { duration: 'h', beats: 2 },
    { duration: 'q', beats: 1 },
    { duration: 'qr', isRest: true, beats: 1 },
  ],
];

const CADENCE_FINAL_PATTERNS: readonly RhythmPattern[] = [
  [
    { duration: 'q', beats: 1 },
    { duration: 'q', beats: 1 },
    { duration: 'h', beats: 2 },
  ],
  [
    { duration: 'h', beats: 2 },
    { duration: 'h', beats: 2 },
  ],
  [{ duration: 'w', beats: 4 }],
];

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Chooses the next scale degree with natural melodic contour (mostly steps, occasional 3rds). */
function nextMelodicIndex(current: number, maxIndex: number): number {
  const roll = Math.random();
  let step: number;
  if (roll < 0.36) step = 1;
  else if (roll < 0.72) step = -1;
  else if (roll < 0.84) step = 2;
  else if (roll < 0.95) step = -2;
  else step = 0;

  let next = current + step;
  if (next < 0) next = Math.min(maxIndex, current + Math.abs(step));
  if (next > maxIndex) next = Math.max(0, current - Math.abs(step));
  return next;
}

export function generateSightReadingPiece(options: GeneratorOptions): SightReadingPiece {
  const { level, clefPreference = 'treble', keyPreference = 'random' } = options;

  let keyName = 'C';
  if (level === 3) {
    keyName =
      keyPreference === 'random' ? pickRandom(['G', 'F', 'D', 'Bb']) : keyPreference;
  } else if (level === 4) {
    keyName =
      keyPreference === 'random' ? pickRandom(['C', 'G', 'F']) : keyPreference;
  }

  const keySpec = KEY_SCALES[keyName] ?? KEY_SCALES.C;
  const clef: SightReadingClef =
    level === 4 ? 'grand' : level === 1 ? 'treble' : clefPreference;

  // Pick pitch pool matching difficulty & clef
  const scalePool =
    level === 1
      ? keySpec.trebleScale.slice(0, 5) // 5-finger C4–G4
      : clef === 'bass'
        ? keySpec.bassScale
        : keySpec.trebleScale;

  const tonicIndex = clef === 'bass' && keyName === 'C' ? 3 : 0; // C3 in bass C Major, else index 0
  let currentDeg = tonicIndex;

  const measures: SightReadingMeasure[] = [];
  const playableSteps: PlayableStep[] = [];
  const audioTimeline: SightReadingPiece['audioTimeline'] = [];

  const harmonyProgression: Array<'I' | 'IV' | 'V' | 'vi'> = pickRandom([
    ['I', 'IV', 'V', 'I'],
    ['I', 'vi', 'IV', 'I'],
    ['I', 'V', 'vi', 'I'],
  ]);

  let runningBeat = 0;

  for (let m = 0; m < 4; m++) {
    const isFinalBar = m === 3;
    const pattern = isFinalBar
      ? pickRandom(CADENCE_FINAL_PATTERNS)
      : level === 1
        ? pickRandom(LEVEL_1_PATTERNS)
        : pickRandom(LEVEL_2_PATTERNS);

    const trebleEvents: RhythmEvent[] = [];
    const barStartBeat = runningBeat;

    // Optional simple left-hand bass accompaniment on Level 4 (whole note root per measure)
    let bassEvents: RhythmEvent[] | undefined;
    let bassNoteName: string | null = null;
    if (clef === 'grand') {
      const deg = harmonyProgression[m];
      bassNoteName = keySpec.bassHarmony[deg];
      bassEvents = [{ notes: [bassNoteName], duration: 'w' }];
    }

    pattern.forEach((slot, evIdx) => {
      const isLastNoteOfPiece = isFinalBar && evIdx === pattern.length - 1;

      if (slot.isRest) {
        trebleEvents.push({ notes: [], duration: slot.duration });
        audioTimeline.push({
          startBeat: runningBeat,
          beats: slot.beats,
          midis: [],
          stepIndex: null,
        });
        runningBeat += slot.beats;
        return;
      }

      if (m === 0 && evIdx === 0) {
        currentDeg = tonicIndex;
      } else if (isLastNoteOfPiece) {
        // Resolve gently home to the tonic
        currentDeg = tonicIndex;
      } else {
        currentDeg = nextMelodicIndex(currentDeg, scalePool.length - 1);
      }

      const pitch = scalePool[currentDeg];
      trebleEvents.push({
        notes: [pitch],
        duration: slot.duration,
        dotted: slot.dotted,
      });

      const melodyMidi = Midi.toMidi(pitch);
      const stepNotes = [pitch];
      const stepMidis = melodyMidi !== null ? [melodyMidi] : [];

      // On Level 4 Grand Staff downbeat (beat 0 of each bar), include the bass accompaniment note in audio
      // Wait-Mode checks melody pitch cleanly (or both hands on downbeat if bass note is present)
      const audioMidis = [...stepMidis];
      if (clef === 'grand' && evIdx === 0 && bassNoteName) {
        const bassMidi = Midi.toMidi(bassNoteName);
        if (bassMidi !== null) {
          audioMidis.unshift(bassMidi);
        }
      }

      const stepIndex = playableSteps.length;
      playableSteps.push({
        stepIndex,
        measureIndex: m,
        trebleEventIndex: evIdx,
        midis: stepMidis,
        noteNames: stepNotes,
        startBeat: runningBeat,
        beats: slot.beats,
      });

      audioTimeline.push({
        startBeat: runningBeat,
        beats: slot.beats,
        midis: audioMidis,
        stepIndex,
      });

      runningBeat += slot.beats;
    });

    // Ensure bass audio sustains across the measure if downbeat happened to be a rest
    if (clef === 'grand' && bassNoteName && pattern[0]?.isRest) {
      const bassMidi = Midi.toMidi(bassNoteName);
      if (bassMidi !== null) {
        audioTimeline.push({
          startBeat: barStartBeat,
          beats: 4,
          midis: [bassMidi],
          stepIndex: null,
        });
      }
    }

    measures.push({ trebleEvents, bassEvents });
  }

  return {
    id: `${level}-${clef}-${keySpec.key}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    level,
    clef,
    keySignature: keySpec.key,
    keyLabel: keySpec.label,
    timeSignature: '4/4',
    measures,
    playableSteps,
    audioTimeline,
  };
}
