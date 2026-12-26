import { useEffect, useMemo, useRef } from 'react';
import { Midi } from 'tonal';
import { getQwertyLabelForMidi } from '../engine/qwerty';

const BLACK_KEY_PITCH_CLASSES = new Set([1, 3, 6, 8, 10]);

export interface VirtualPianoProps {
  /** Lowest visible MIDI note (always a C, e.g., 48 = C3) */
  baseMidi: number;
  /** Current octave shift used to look up FL-Studio QWERTY key labels */
  octaveShift: number;
  /** Number of semitones to render (29 = C3..E5, matching the full FL-Studio QWERTY map) */
  semitoneCount?: number;
  heldNotes: ReadonlySet<number>;
  latchedNotes: ReadonlySet<number>;
  sustainedNotes: ReadonlySet<number>;
  /** Optional target answer notes to highlight in emerald (e.g. when revealing a note or chord flashcard) */
  highlightedNotes?: ReadonlySet<number>;
  /** Optional starting/reference notes highlighted subtly in sky blue (e.g. root of an interval prompt) */
  referenceNotes?: ReadonlySet<number>;
  /** Shorter vertical height so study flashcards fit comfortably on one screen */
  compact?: boolean;
  showQwertyLabels: boolean;
  showAllNoteNames: boolean;
  onPointerNoteOn: (midi: number) => void;
  onPointerNoteOff: (midi: number) => void;
}

interface PianoKeyLayout {
  midi: number;
  noteName: string;
  isBlack: boolean;
  qwertyLabel?: string;
  /** Index of the white key directly to the left (for positioning black keys accurately) */
  whiteIndex: number;
}

export function VirtualPiano({
  baseMidi,
  octaveShift,
  semitoneCount = 29,
  heldNotes,
  latchedNotes,
  sustainedNotes,
  highlightedNotes,
  referenceNotes,
  compact = false,
  showQwertyLabels,
  showAllNoteNames,
  onPointerNoteOn,
  onPointerNoteOff,
}: VirtualPianoProps) {
  const isPointerDownRef = useRef(false);
  const activePointerMidiRef = useRef<number | null>(null);

  const { whiteKeys, blackKeys, minMidi, maxMidi } = useMemo(() => {
    const whites: PianoKeyLayout[] = [];
    const blacks: PianoKeyLayout[] = [];
    let whiteCounter = 0;

    for (let i = 0; i < semitoneCount; i++) {
      const midi = baseMidi + i;
      if (midi > 127) break;

      const pc = midi % 12;
      const isBlack = BLACK_KEY_PITCH_CLASSES.has(pc);
      const noteName = Midi.midiToNoteName(midi, { sharps: true });
      const qwertyLabel = getQwertyLabelForMidi(midi, octaveShift);

      if (isBlack) {
        blacks.push({
          midi,
          noteName,
          isBlack: true,
          qwertyLabel,
          whiteIndex: whiteCounter - 1,
        });
      } else {
        whites.push({
          midi,
          noteName,
          isBlack: false,
          qwertyLabel,
          whiteIndex: whiteCounter,
        });
        whiteCounter++;
      }
    }

    return {
      whiteKeys: whites,
      blackKeys: blacks,
      minMidi: baseMidi,
      maxMidi: Math.min(127, baseMidi + semitoneCount - 1),
    };
  }, [baseMidi, octaveShift, semitoneCount]);

  // Detect any MIDI notes sounding outside the visible keyboard range
  const { outOfRangeLow, outOfRangeHigh } = useMemo(() => {
    const low: string[] = [];
    const high: string[] = [];
    const combined = new Set<number>([...heldNotes, ...latchedNotes, ...sustainedNotes]);
    for (const midi of combined) {
      if (midi < minMidi) low.push(Midi.midiToNoteName(midi, { sharps: true }));
      if (midi > maxMidi) high.push(Midi.midiToNoteName(midi, { sharps: true }));
    }
    return { outOfRangeLow: low, outOfRangeHigh: high };
  }, [heldNotes, latchedNotes, maxMidi, minMidi, sustainedNotes]);

  useEffect(() => {
    const handleGlobalPointerUp = () => {
      if (!isPointerDownRef.current) return;
      isPointerDownRef.current = false;
      if (activePointerMidiRef.current !== null) {
        onPointerNoteOff(activePointerMidiRef.current);
        activePointerMidiRef.current = null;
      }
    };

    window.addEventListener('pointerup', handleGlobalPointerUp);
    window.addEventListener('pointercancel', handleGlobalPointerUp);
    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerUp);
      window.removeEventListener('pointercancel', handleGlobalPointerUp);
    };
  }, [onPointerNoteOff]);

  const handleKeyPointerDown = (midi: number, e: React.PointerEvent) => {
    e.preventDefault();
    isPointerDownRef.current = true;
    activePointerMidiRef.current = midi;
    onPointerNoteOn(midi);
  };

  const handleKeyPointerEnter = (midi: number) => {
    if (!isPointerDownRef.current) return;
    if (activePointerMidiRef.current === midi) return;
    if (activePointerMidiRef.current !== null) {
      onPointerNoteOff(activePointerMidiRef.current);
    }
    activePointerMidiRef.current = midi;
    onPointerNoteOn(midi);
  };

  const whiteKeyWidthPct = 100 / whiteKeys.length;
  const blackKeyWidthPct = whiteKeyWidthPct * 0.62;

  return (
    <div className="relative w-full">
      {/* Out-of-range MIDI indicators for 61/88-key hardware controllers */}
      {(outOfRangeLow.length > 0 || outOfRangeHigh.length > 0) && (
        <div className="mb-2 flex items-center justify-between text-xs">
          <div className="min-h-5">
            {outOfRangeLow.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 font-medium text-indigo-300">
                ← Lower MIDI: {outOfRangeLow.join(', ')}
              </span>
            )}
          </div>
          <div className="min-h-5">
            {outOfRangeHigh.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 font-medium text-indigo-300">
                Upper MIDI: {outOfRangeHigh.join(', ')} →
              </span>
            )}
          </div>
        </div>
      )}

      {/* Piano Frame */}
      <div
        className={`piano-no-select relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl shadow-black/60 ${
          compact ? 'p-1.5 pt-1.5' : 'p-2 pt-3'
        }`}
      >
        {/* Subtle felt strip at top of keys */}
        <div
          className={`mb-0.5 w-full rounded-t-sm bg-gradient-to-r from-rose-950 via-rose-900/80 to-rose-950 opacity-85 ${
            compact ? 'h-1' : 'h-1.5'
          }`}
        />

        <div className={`relative w-full ${compact ? 'h-28 sm:h-[7.25rem]' : 'h-56 sm:h-64'}`}>
          {/* White Keys */}
          <div className="flex h-full w-full">
            {whiteKeys.map((key) => {
              const isHeld = heldNotes.has(key.midi);
              const isLatched = latchedNotes.has(key.midi);
              const isSustained = sustainedNotes.has(key.midi);
              const isHighlighted = Boolean(highlightedNotes?.has(key.midi));
              const isReference = Boolean(referenceNotes?.has(key.midi));
              const isC = key.midi % 12 === 0;

              let keyClasses =
                'bg-gradient-to-b from-zinc-50 via-white to-zinc-200 hover:from-white hover:to-zinc-100 border-zinc-300/90 text-zinc-700';
              if (isHeld) {
                keyClasses =
                  'bg-gradient-to-b from-indigo-400 to-indigo-500 border-indigo-400 text-white translate-y-[2px] shadow-inner';
              } else if (isHighlighted) {
                keyClasses =
                  'bg-gradient-to-b from-emerald-300 via-emerald-300 to-emerald-400 border-emerald-500 text-zinc-950 shadow-inner ring-1 ring-inset ring-emerald-500/60';
              } else if (isLatched) {
                keyClasses =
                  'bg-gradient-to-b from-emerald-400 to-emerald-500 border-emerald-400 text-zinc-950 translate-y-[1px]';
              } else if (isReference) {
                keyClasses =
                  'bg-gradient-to-b from-sky-100 via-sky-200 to-sky-300 border-sky-400 text-sky-950 ring-1 ring-inset ring-sky-400/70';
              } else if (isSustained) {
                keyClasses =
                  'bg-gradient-to-b from-indigo-100 to-indigo-200 border-indigo-300 text-indigo-900';
              }

              return (
                <button
                  key={key.midi}
                  type="button"
                  aria-label={`Piano key ${key.noteName}`}
                  onPointerDown={(e) => handleKeyPointerDown(key.midi, e)}
                  onPointerEnter={() => handleKeyPointerEnter(key.midi)}
                  style={{ width: `${whiteKeyWidthPct}%` }}
                  className={`relative flex h-full flex-col items-center justify-end rounded-b-lg border-r border-b border-l transition-[background-color,transform] duration-75 focus:outline-none ${
                    compact ? 'pb-1.5' : 'pb-2.5'
                  } ${keyClasses}`}
                >
                  {showQwertyLabels && key.qwertyLabel && (
                    <span
                      className={`${compact ? 'mb-1 h-4 min-w-4 text-[10px]' : 'mb-1.5 h-5 min-w-5 text-[11px]'} inline-flex items-center justify-center rounded px-1 font-mono font-semibold ${
                        isHeld
                          ? 'bg-white/25 text-white'
                          : isHighlighted || isLatched
                            ? 'bg-zinc-950/20 text-zinc-950'
                            : 'bg-zinc-200/90 text-zinc-600'
                      }`}
                    >
                      {key.qwertyLabel}
                    </span>
                  )}

                  {(showAllNoteNames || isC || isHeld || isLatched || isHighlighted || isReference) && (
                    <span
                      className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-medium tracking-tight ${
                        isHeld
                          ? 'text-indigo-50'
                          : isHighlighted || isLatched
                            ? 'font-bold text-zinc-950'
                            : isReference
                              ? 'font-bold text-sky-900'
                              : isC
                                ? 'font-bold text-zinc-900'
                                : 'text-zinc-500'
                      }`}
                    >
                      {isReference && !isHeld && !isHighlighted ? `Start` : key.noteName}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Black Keys Overlay */}
          {blackKeys.map((key) => {
            const isHeld = heldNotes.has(key.midi);
            const isLatched = latchedNotes.has(key.midi);
            const isSustained = sustainedNotes.has(key.midi);
            const isHighlighted = Boolean(highlightedNotes?.has(key.midi));
            const isReference = Boolean(referenceNotes?.has(key.midi));

            // Place black key straddling the right border of its preceding white key
            const leftPct = (key.whiteIndex + 1) * whiteKeyWidthPct - blackKeyWidthPct / 2;

            let keyClasses =
              'bg-gradient-to-b from-zinc-800 via-zinc-900 to-zinc-950 border-zinc-700/80 text-zinc-300 shadow-lg shadow-black/70 hover:from-zinc-700 hover:to-zinc-900';
            if (isHeld) {
              keyClasses =
                'bg-gradient-to-b from-indigo-500 to-indigo-600 border-indigo-300 text-white translate-y-[2px] shadow-md shadow-indigo-500/40';
            } else if (isHighlighted) {
              keyClasses =
                'bg-gradient-to-b from-emerald-400 to-emerald-600 border-emerald-200 text-zinc-950 shadow-md shadow-emerald-500/40 ring-1 ring-emerald-300';
            } else if (isLatched) {
              keyClasses =
                'bg-gradient-to-b from-emerald-500 to-emerald-600 border-emerald-300 text-zinc-950 translate-y-[1px] shadow-md shadow-emerald-500/40';
            } else if (isReference) {
              keyClasses =
                'bg-gradient-to-b from-sky-600 to-sky-800 border-sky-300 text-white shadow-md shadow-sky-500/30 ring-1 ring-sky-300';
            } else if (isSustained) {
              keyClasses =
                'bg-gradient-to-b from-indigo-900 to-indigo-950 border-indigo-400 text-indigo-200';
            }

            return (
              <button
                key={key.midi}
                type="button"
                aria-label={`Piano key ${key.noteName}`}
                onPointerDown={(e) => handleKeyPointerDown(key.midi, e)}
                onPointerEnter={() => handleKeyPointerEnter(key.midi)}
                style={{
                  left: `${leftPct}%`,
                  width: `${blackKeyWidthPct}%`,
                }}
                className={`absolute top-0 z-10 flex h-[60%] flex-col items-center justify-end rounded-b-md border-x border-b transition-[background-color,transform] duration-75 focus:outline-none ${
                  compact ? 'pb-1' : 'pb-2'
                } ${keyClasses}`}
              >
                {showQwertyLabels && key.qwertyLabel && (
                  <span
                    className={`${compact ? 'mb-0.5 h-3.5 min-w-3.5 text-[9px]' : 'mb-1 h-4 min-w-4 text-[10px]'} inline-flex items-center justify-center rounded px-0.5 font-mono font-semibold ${
                      isHeld
                        ? 'bg-white/25 text-white'
                        : isHighlighted || isLatched
                          ? 'bg-zinc-950/25 text-zinc-950'
                          : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {key.qwertyLabel}
                  </span>
                )}
                {(showAllNoteNames || isHeld || isLatched || isHighlighted || isReference) && (
                  <span
                    className={`text-[9px] font-medium leading-none ${
                      isHeld
                        ? 'text-indigo-50'
                        : isHighlighted || isLatched
                          ? 'font-bold text-zinc-950'
                          : isReference
                            ? 'font-bold text-sky-100'
                            : 'text-zinc-400'
                    }`}
                  >
                    {key.noteName.replace(/\d+$/, '')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
