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
      <div className="piano-no-select relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 p-2 pt-3 shadow-2xl shadow-black/60">
        {/* Subtle felt strip at top of keys */}
        <div className="mb-0.5 h-1.5 w-full rounded-t-sm bg-gradient-to-r from-rose-950 via-rose-900/80 to-rose-950 opacity-85" />

        <div className="relative h-56 w-full sm:h-64">
          {/* White Keys */}
          <div className="flex h-full w-full">
            {whiteKeys.map((key) => {
              const isHeld = heldNotes.has(key.midi);
              const isLatched = latchedNotes.has(key.midi);
              const isSustained = sustainedNotes.has(key.midi);
              const isC = key.midi % 12 === 0;

              let keyClasses =
                'bg-gradient-to-b from-zinc-50 via-white to-zinc-200 hover:from-white hover:to-zinc-100 border-zinc-300/90 text-zinc-700';
              if (isHeld) {
                keyClasses =
                  'bg-gradient-to-b from-indigo-400 to-indigo-500 border-indigo-400 text-white translate-y-[2px] shadow-inner';
              } else if (isLatched) {
                keyClasses =
                  'bg-gradient-to-b from-emerald-400 to-emerald-500 border-emerald-400 text-zinc-950 translate-y-[1px]';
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
                  className={`relative flex h-full flex-col items-center justify-end rounded-b-lg border-r border-b border-l pb-2.5 transition-[background-color,transform] duration-75 focus:outline-none ${keyClasses}`}
                >
                  {showQwertyLabels && key.qwertyLabel && (
                    <span
                      className={`mb-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded px-1 font-mono text-[11px] font-semibold ${
                        isHeld
                          ? 'bg-white/25 text-white'
                          : isLatched
                            ? 'bg-zinc-950/20 text-zinc-950'
                            : 'bg-zinc-200/90 text-zinc-600'
                      }`}
                    >
                      {key.qwertyLabel}
                    </span>
                  )}

                  {(showAllNoteNames || isC || isHeld || isLatched) && (
                    <span
                      className={`text-[11px] font-medium tracking-tight ${
                        isHeld
                          ? 'text-indigo-50'
                          : isLatched
                            ? 'text-zinc-950 font-semibold'
                            : isC
                              ? 'font-bold text-zinc-900'
                              : 'text-zinc-500'
                      }`}
                    >
                      {key.noteName}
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

            // Place black key straddling the right border of its preceding white key
            const leftPct = (key.whiteIndex + 1) * whiteKeyWidthPct - blackKeyWidthPct / 2;

            let keyClasses =
              'bg-gradient-to-b from-zinc-800 via-zinc-900 to-zinc-950 border-zinc-700/80 text-zinc-300 shadow-lg shadow-black/70 hover:from-zinc-700 hover:to-zinc-900';
            if (isHeld) {
              keyClasses =
                'bg-gradient-to-b from-indigo-500 to-indigo-600 border-indigo-300 text-white translate-y-[2px] shadow-md shadow-indigo-500/40';
            } else if (isLatched) {
              keyClasses =
                'bg-gradient-to-b from-emerald-500 to-emerald-600 border-emerald-300 text-zinc-950 translate-y-[1px] shadow-md shadow-emerald-500/40';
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
                className={`absolute top-0 z-10 flex h-[60%] flex-col items-center justify-end rounded-b-md border-x border-b pb-2 transition-[background-color,transform] duration-75 focus:outline-none ${keyClasses}`}
              >
                {showQwertyLabels && key.qwertyLabel && (
                  <span
                    className={`mb-1 inline-flex h-4 min-w-4 items-center justify-center rounded px-0.5 font-mono text-[10px] font-semibold ${
                      isHeld
                        ? 'bg-white/25 text-white'
                        : isLatched
                          ? 'bg-zinc-950/25 text-zinc-950'
                          : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {key.qwertyLabel}
                  </span>
                )}
                {(showAllNoteNames || isHeld || isLatched) && (
                  <span
                    className={`text-[9px] font-medium leading-none ${
                      isHeld
                        ? 'text-indigo-50'
                        : isLatched
                          ? 'text-zinc-950 font-semibold'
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
