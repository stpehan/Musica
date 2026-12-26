import { Chord, Midi, Note } from 'tonal';
import type { CardDefinition, MidiMatchMode } from '../db/types';

export interface MidiEvaluationResult {
  status: 'waiting' | 'correct' | 'incorrect';
  hint?: string;
}

export interface TextEvaluationResult {
  isCorrect: boolean;
  feedbackHint?: string;
}

/**
 * Evaluates currently active/latched MIDI notes against a single target note or chord.
 */
export function evaluateMidiTarget(
  activeMidis: number[],
  expected: number[],
  mode: MidiMatchMode = expected.length === 1 ? 'exact_midi' : 'pitch_class_set'
): MidiEvaluationResult {
  if (expected.length === 0 || activeMidis.length === 0) {
    return { status: 'waiting' };
  }

  // Wait until user has at least as many distinct pitches down as expected
  if (mode === 'exact_midi') {
    if (activeMidis.length < expected.length) {
      return { status: 'waiting' };
    }

    const sortedExpected = [...expected].sort((a, b) => a - b);
    const sortedActual = [...activeMidis].sort((a, b) => a - b);

    const exactMatch =
      sortedActual.length === sortedExpected.length &&
      sortedActual.every((m, idx) => m === sortedExpected[idx]);

    if (exactMatch) {
      return { status: 'correct' };
    }

    if (sortedExpected.length === 1 && sortedActual.length === 1) {
      const expMidi = sortedExpected[0];
      const actMidi = sortedActual[0];
      if (actMidi % 12 === expMidi % 12) {
        const expName = Midi.midiToNoteName(expMidi, { sharps: true });
        const actName = Midi.midiToNoteName(actMidi, { sharps: true });
        const direction = actMidi < expMidi ? 'higher' : 'lower';
        return {
          status: 'incorrect',
          hint: `Right note name (${actName}), wrong octave — play ${expName} (${direction} — use [ / ] to shift octave).`,
        };
      }
      const actName = Midi.midiToNoteName(actMidi, { sharps: true });
      return {
        status: 'incorrect',
        hint: `You played ${actName}. Try again or click Reveal.`,
      };
    }

    return {
      status: 'incorrect',
      hint: 'Those notes do not match the staff yet.',
    };
  }

  // pitch_class_set / any_octave / inversion matching (ideal for triads, inversions, 7ths & progressions)
  const expectedChromas = new Set(expected.map((m) => ((m % 12) + 12) % 12));
  const actualChromas = new Set(activeMidis.map((m) => ((m % 12) + 12) % 12));

  if (actualChromas.size < expectedChromas.size) {
    return { status: 'waiting' };
  }

  const pitchClassesMatch =
    expectedChromas.size === actualChromas.size &&
    Array.from(expectedChromas).every((c) => actualChromas.has(c));

  if (pitchClassesMatch) {
    if (mode === 'inversion') {
      const expectedBass = Math.min(...expected);
      const actualBass = Math.min(...activeMidis);
      const expectedBassChroma = ((expectedBass % 12) + 12) % 12;
      const actualBassChroma = ((actualBass % 12) + 12) % 12;

      if (actualBassChroma !== expectedBassChroma) {
        const expectedBassLetter = Midi.midiToNoteName(expectedBass, { sharps: true }).replace(
          /\d+$/,
          ''
        );
        const actualBassLetter = Midi.midiToNoteName(actualBass, { sharps: true }).replace(
          /\d+$/,
          ''
        );
        return {
          status: 'incorrect',
          hint: `Right chord notes, wrong bass note! You put ${actualBassLetter} on the bottom — put ${expectedBassLetter} as the lowest note for this inversion.`,
        };
      }
    }

    return { status: 'correct' };
  }

  const playedNames = [...activeMidis]
    .sort((a, b) => a - b)
    .map((m) => Midi.midiToNoteName(m, { sharps: true }))
    .join('–');

  return {
    status: 'incorrect',
    hint: `Played ${playedNames} — not quite the target chord. Tip: toggle Latch (Tab) on laptops!`,
  };
}

/**
 * Evaluates active MIDI notes against a single-target `midi_or_qwerty` card.
 */
export function evaluateMidiAnswer(
  activeMidis: number[],
  card: CardDefinition
): MidiEvaluationResult {
  const expected = card.expectedAnswer.midiNotes;
  if (!expected || expected.length === 0) {
    return { status: 'waiting' };
  }
  const mode =
    card.expectedAnswer.matchMode ?? (expected.length === 1 ? 'exact_midi' : 'pitch_class_set');
  return evaluateMidiTarget(activeMidis, expected, mode);
}

function normalizeNoteText(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, '')
    .replace(/sharp/gi, '#')
    .replace(/flat/gi, 'b')
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b');
}

function normalizePlainText(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeChordInput(raw: string): string {
  return raw
    .trim()
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/\s+sharp\b/gi, '#')
    .replace(/\s+flat\b/gi, 'b')
    .replace(/\s+(?:dominant|dom)\s*7\b/gi, '7')
    .replace(/\s+(?:major|maj)\s*7\b/gi, 'maj7')
    .replace(/\s+(?:minor|min)\s*7\b/gi, 'm7')
    .replace(/\s+major\b/gi, 'M')
    .replace(/\s+maj\b/gi, 'M')
    .replace(/\s+minor\b/gi, 'm')
    .replace(/\s+min\b/gi, 'm')
    .replace(/\s+/g, '');
}

function tokenizeRomanProgression(raw: string): string[] {
  return raw
    .trim()
    .replace(/°/g, 'o')
    .split(/[\s\-–—→>,/|]+/)
    .filter(Boolean);
}

/**
 * Evaluates typed answers using tonal.js chord/note normalization + Roman numeral progression parsing.
 */
export function evaluateTextAnswer(rawInput: string, card: CardDefinition): TextEvaluationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) return { isCorrect: false };

  const { canonicalText, textAliases = [], strictEnharmonic = false } = card.expectedAnswer;
  const plainInput = normalizePlainText(trimmed);

  // 1. Roman Numeral Progression Analysis (case-sensitive Major vs minor)
  if (card.module === 'progressions' && canonicalText) {
    const expectedTokens = tokenizeRomanProgression(canonicalText);
    const actualTokens = tokenizeRomanProgression(trimmed);

    if (
      actualTokens.length === expectedTokens.length &&
      actualTokens.every((t, i) => t === expectedTokens[i])
    ) {
      return { isCorrect: true };
    }

    if (
      actualTokens.length === expectedTokens.length &&
      actualTokens.every((t, i) => t.toLowerCase() === expectedTokens[i].toLowerCase())
    ) {
      return {
        isCorrect: false,
        feedbackHint: `Right scale degrees! Watch capitalization: uppercase = Major (I, IV, V) and lowercase = minor (ii, iii, vi).`,
      };
    }

    return {
      isCorrect: false,
      feedbackHint: `Format like "${expectedTokens.join(' - ')}" (uppercase = Major, lowercase = minor).`,
    };
  }

  // 2. Chord Name Normalization via tonal.js (`Chord.get`)
  if (card.module === 'chords' && canonicalText) {
    const parsedExpected = Chord.get(normalizeChordInput(canonicalText));
    const parsedInput = Chord.get(normalizeChordInput(trimmed));

    if (!parsedExpected.empty && !parsedInput.empty && parsedExpected.tonic && parsedInput.tonic) {
      const expChroma = Note.chroma(parsedExpected.tonic);
      const actChroma = Note.chroma(parsedInput.tonic);
      const sameQuality =
        parsedExpected.quality === parsedInput.quality &&
        parsedExpected.intervals.join(',') === parsedInput.intervals.join(',');

      if (expChroma === actChroma && sameQuality) {
        return { isCorrect: true };
      }

      if (expChroma === actChroma && !sameQuality) {
        const isSeventh = parsedExpected.intervals.length >= 4;
        return {
          isCorrect: false,
          feedbackHint: isSeventh
            ? `Right root note (${parsedExpected.tonic}), wrong 7th quality — check if it is Major 7th (maj7), Dominant 7th (7), or Minor 7th (m7)!`
            : `Right root note (${parsedExpected.tonic}), wrong chord quality — check if the 3rd is Major or Minor!`,
        };
      }
    }
  }

  // 3. Direct plain-text match against canonicalText or aliases
  const plainTargets = [canonicalText, ...textAliases]
    .filter((t): t is string => Boolean(t))
    .map(normalizePlainText);

  if (plainTargets.includes(plainInput)) {
    return { isCorrect: true };
  }

  // 4. Note-name normalization via tonal.js (handles "c4", "f sharp", "Bb", etc.)
  if (canonicalText) {
    const normInput = normalizeNoteText(trimmed);
    const normExpected = normalizeNoteText(canonicalText);

    const parsedInput = Note.get(normInput);
    const parsedExpected = Note.get(normExpected);

    if (!parsedInput.empty && !parsedExpected.empty) {
      const inputHasOctave = parsedInput.oct !== undefined;
      const expectedMidi = card.expectedAnswer.midiNotes?.[0];
      const expectedOctave =
        expectedMidi !== undefined ? Note.octave(Midi.midiToNoteName(expectedMidi)) : undefined;

      const sameSpelling = parsedInput.pc.toLowerCase() === parsedExpected.pc.toLowerCase();

      if (sameSpelling) {
        if (inputHasOctave && expectedOctave !== undefined && parsedInput.oct !== expectedOctave) {
          return {
            isCorrect: false,
            feedbackHint: `Right letter (${parsedInput.pc}), wrong octave — this note is ${parsedExpected.pc}${expectedOctave}.`,
          };
        }
        return { isCorrect: true };
      }

      if (parsedInput.chroma === parsedExpected.chroma) {
        if (strictEnharmonic) {
          return {
            isCorrect: false,
            feedbackHint: `${parsedInput.pc} sounds the same as ${parsedExpected.pc}, but this staff note is spelled ${parsedExpected.pc}.`,
          };
        }
        return { isCorrect: true };
      }
    }
  }

  return { isCorrect: false };
}

export function evaluateChoiceAnswer(choice: string, card: CardDefinition): boolean {
  const target = card.expectedAnswer.canonicalText;
  if (!target) return false;
  return normalizePlainText(choice) === normalizePlainText(target);
}
