/**
 * Physical `event.code` FL Studio-style QWERTY piano mapping.
 * Uses KeyboardEvent.code (physical key position) so non-US keyboard layouts
 * (AZERTY, QWERTZ, Cyrillic, Hebrew, etc.) preserve piano geometry.
 */

export interface QwertyKeySpec {
  code: string;
  label: string;
  semitoneOffset: number; // Relative to baseMidi (default C3 = MIDI 48)
  row: 'lower' | 'upper';
}

export const DEFAULT_BASE_MIDI = 48; // C3
export const MIN_OCTAVE_SHIFT = -2; // C1..E3
export const MAX_OCTAVE_SHIFT = 3; // C6..E8 (clamped inside MIDI 0..127)

export const QWERTY_PIANO_KEYS: readonly QwertyKeySpec[] = [
  // Lower Octave: C3–B3 (offsets 0..11)
  { code: 'KeyZ', label: 'Z', semitoneOffset: 0, row: 'lower' },
  { code: 'KeyS', label: 'S', semitoneOffset: 1, row: 'lower' },
  { code: 'KeyX', label: 'X', semitoneOffset: 2, row: 'lower' },
  { code: 'KeyD', label: 'D', semitoneOffset: 3, row: 'lower' },
  { code: 'KeyC', label: 'C', semitoneOffset: 4, row: 'lower' },
  { code: 'KeyV', label: 'V', semitoneOffset: 5, row: 'lower' },
  { code: 'KeyG', label: 'G', semitoneOffset: 6, row: 'lower' },
  { code: 'KeyB', label: 'B', semitoneOffset: 7, row: 'lower' },
  { code: 'KeyH', label: 'H', semitoneOffset: 8, row: 'lower' },
  { code: 'KeyN', label: 'N', semitoneOffset: 9, row: 'lower' },
  { code: 'KeyJ', label: 'J', semitoneOffset: 10, row: 'lower' },
  { code: 'KeyM', label: 'M', semitoneOffset: 11, row: 'lower' },

  // Upper Octave: C4–E5 (offsets 12..28) — full FL Studio upper row
  { code: 'KeyQ', label: 'Q', semitoneOffset: 12, row: 'upper' },
  { code: 'Digit2', label: '2', semitoneOffset: 13, row: 'upper' },
  { code: 'KeyW', label: 'W', semitoneOffset: 14, row: 'upper' },
  { code: 'Digit3', label: '3', semitoneOffset: 15, row: 'upper' },
  { code: 'KeyE', label: 'E', semitoneOffset: 16, row: 'upper' },
  { code: 'KeyR', label: 'R', semitoneOffset: 17, row: 'upper' },
  { code: 'Digit5', label: '5', semitoneOffset: 18, row: 'upper' },
  { code: 'KeyT', label: 'T', semitoneOffset: 19, row: 'upper' },
  { code: 'Digit6', label: '6', semitoneOffset: 20, row: 'upper' },
  { code: 'KeyY', label: 'Y', semitoneOffset: 21, row: 'upper' },
  { code: 'Digit7', label: '7', semitoneOffset: 22, row: 'upper' },
  { code: 'KeyU', label: 'U', semitoneOffset: 23, row: 'upper' },
  { code: 'KeyI', label: 'I', semitoneOffset: 24, row: 'upper' },
  { code: 'Digit9', label: '9', semitoneOffset: 25, row: 'upper' },
  { code: 'KeyO', label: 'O', semitoneOffset: 26, row: 'upper' },
  { code: 'Digit0', label: '0', semitoneOffset: 27, row: 'upper' },
  { code: 'KeyP', label: 'P', semitoneOffset: 28, row: 'upper' },
] as const;

export const CODE_TO_QWERTY_KEY: ReadonlyMap<string, QwertyKeySpec> = new Map(
  QWERTY_PIANO_KEYS.map((spec) => [spec.code, spec])
);

const OFFSET_TO_LABEL: ReadonlyMap<number, string> = new Map(
  QWERTY_PIANO_KEYS.map((spec) => [spec.semitoneOffset, spec.label])
);

export function getBaseMidiForOctaveShift(octaveShift: number): number {
  const clamped = Math.max(MIN_OCTAVE_SHIFT, Math.min(MAX_OCTAVE_SHIFT, octaveShift));
  return DEFAULT_BASE_MIDI + clamped * 12;
}

export function getQwertyLabelForMidi(midi: number, octaveShift: number): string | undefined {
  const offset = midi - getBaseMidiForOctaveShift(octaveShift);
  return OFFSET_TO_LABEL.get(offset);
}

/**
 * Returns true if keyboard focus is inside a text input / editable element so
 * QWERTY piano bindings don't hijack typing during text-entry cards.
 */
export function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}
