import { Midi } from 'tonal';
import { pianoAudio } from '../../engine/audio';

export const ONE_OCTAVE_WHITE_KEYS = [
  { note: 'C4', label: 'C', hint: 'Left of 2 blacks' },
  { note: 'D4', label: 'D', hint: 'Between 2 blacks' },
  { note: 'E4', label: 'E', hint: 'Right of 2 blacks' },
  { note: 'F4', label: 'F', hint: 'Left of 3 blacks' },
  { note: 'G4', label: 'G', hint: '' },
  { note: 'A4', label: 'A', hint: '' },
  { note: 'B4', label: 'B', hint: 'Right of 3 blacks' },
];

export const ONE_OCTAVE_BLACK_KEYS = [
  { note: 'C#4', label: 'C♯/D♭', leftPct: (1 / 7) * 100 - 4.4 },
  { note: 'D#4', label: 'D♯/E♭', leftPct: (2 / 7) * 100 - 4.4 },
  { note: 'F#4', label: 'F♯/G♭', leftPct: (4 / 7) * 100 - 4.4 },
  { note: 'G#4', label: 'G♯/A♭', leftPct: (5 / 7) * 100 - 4.4 },
  { note: 'A#4', label: 'A♯/B♭', leftPct: (6 / 7) * 100 - 4.4 },
];

export const DIAGRAM_WHITE_KEYS = [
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

export const DIAGRAM_BLACK_KEYS = [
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
export function formatNoteSymbol(text: string): string {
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
export function Note({ children }: { children: string }) {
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

export interface PianoHighlight {
  badge?: string;
  label?: string;
  tone: 'root' | 'scale' | 'sharp' | 'flat' | 'minor' | 'dim';
}

export async function playSinglePitch(noteName: string) {
  await pianoAudio.unlock();
  const midi = Midi.toMidi(noteName);
  if (midi !== null) {
    pianoAudio.playChord([midi], '2n', 0.8);
  }
}

export async function playMelody(noteNames: string[], bpm = 104) {
  await pianoAudio.unlock();
  const events = noteNames
    .map((n) => Midi.toMidi(n))
    .filter((m): m is number => m !== null)
    .map((m) => ({ midis: [m], beats: 1 }));
  pianoAudio.playRhythmEvents(events, bpm);
}

export function LessonPianoDiagram({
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
