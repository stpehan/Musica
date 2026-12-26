import { useState } from 'react';
import { Play } from 'lucide-react';
import { StaffDisplay } from '../../components/StaffDisplay';
import { pianoAudio } from '../../engine/audio';
import { LessonPianoDiagram, Note, formatNoteSymbol, type PianoHighlight } from './shared';

interface DiatonicChordSpec {
  numeral: string;
  stepIdx: number;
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

export function TriadsRomanLesson() {
  const [selectedRomanKey, setSelectedRomanKey] = useState<'C' | 'G' | 'F'>('C');
  const [selectedRomanIdx, setSelectedRomanIdx] = useState<number>(1);

  const activeKeyObj = DIATONIC_KEYS.find((k) => k.key === selectedRomanKey) ?? DIATONIC_KEYS[0];
  const activeChord = activeKeyObj.chords[selectedRomanIdx] ?? activeKeyObj.chords[0];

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
        <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
          Chapter 4 · Chords &amp; Harmony
        </div>
        <h2 className="mt-0.5 text-base font-bold text-zinc-50">
          10. Triads &amp; Roman Numerals
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
          A <strong>Triad</strong> is a 3-note chord built by stacking every other letter on the
          staff (<strong>Root + 3rd + 5th</strong>—like <Note>C</Note> – <Note>E</Note> –{' '}
          <Note>G</Note>). Just one semitone on the middle note changes the entire mood from bright{' '}
          <strong>Major</strong> to moody <strong>Minor</strong>.
        </p>
      </div>

      {/* Major vs Minor Triad Side-by-Side */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-500/30 bg-zinc-900/60 p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-sky-300">Major Triad (Bright &amp; Happy)</h3>
              <p className="mt-1 text-xs text-zinc-300">
                Formula: <strong>Root + 4 semitones (M3) + 3 semitones (m3)</strong>. Written just
                as the letter: <Note>C</Note>, <Note>F</Note>, <Note>G</Note>.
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
              <h3 className="text-sm font-bold text-violet-300">Minor Triad (Dark &amp; Moody)</h3>
              <p className="mt-1 text-xs text-zinc-300">
                Formula: <strong>Root + 3 semitones (m3) + 4 semitones (M3)</strong> — just lower
                the middle note by 1 half step! Written with lowercase{' '}
                <strong className="text-violet-200">m</strong>: <Note>Cm</Note>, <Note>Am</Note>,{' '}
                <Note>Dm</Note>.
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
            Instead of memorizing chords separately for every song key, musicians label each chord
            in a scale with a <strong>Roman numeral</strong>. Every Roman numeral packs{' '}
            <strong>two visual clues</strong> into one symbol:
          </p>
        </div>

        {/* Visual Anatomy Cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="flex items-center gap-3.5 rounded-xl border border-sky-500/35 bg-sky-500/10 p-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-sky-400/50 bg-zinc-950 font-serif text-xl font-bold text-sky-200">
              IV
            </div>
            <div className="space-y-0.5 text-xs">
              <div className="font-bold text-sky-200">UPPERCASE = Major</div>
              <div className="text-zinc-300">Built on scale note #4</div>
              <div className="font-mono text-[11px] text-sky-300">4 + 3 semitones</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-xl border border-violet-500/35 bg-violet-500/10 p-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-violet-400/50 bg-zinc-950 font-serif text-xl font-bold text-violet-200">
              ii
            </div>
            <div className="space-y-0.5 text-xs">
              <div className="font-bold text-violet-200">lowercase = Minor</div>
              <div className="text-zinc-300">Built on scale note #2</div>
              <div className="font-mono text-[11px] text-violet-300">3 + 4 semitones</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-400/50 bg-zinc-950 font-serif text-xl font-bold text-amber-200">
              vii°
            </div>
            <div className="space-y-0.5 text-xs">
              <div className="font-bold text-amber-200">lowercase + ° = Dim</div>
              <div className="text-zinc-300">Built on scale note #7</div>
              <div className="font-mono text-[11px] text-amber-300">3 + 3 semitones</div>
            </div>
          </div>
        </div>

        {/* Interactive Visual Diatonic Chord Explorer */}
        <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-950/75 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-zinc-100">
                Interactive Explorer: Click Any Roman Numeral to See Why It&apos;s Major or Minor!
              </div>
              <p className="text-[11px] text-zinc-400">
                Every chord uses <em>only notes inside the scale</em> (pick 1, skip 1, pick 1, skip
                1, pick 1). The piano&apos;s natural key spacing automatically makes{' '}
                <strong>I, IV, V</strong> Major and <strong>ii, iii, vi</strong> minor!
              </p>
            </div>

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

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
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
                  <span className="font-serif text-lg font-bold text-zinc-50">{d.numeral}</span>
                  <span className="font-mono text-xs font-semibold text-indigo-200">{d.chord}</span>
                  <span className="text-[10px] text-zinc-400">{d.quality}</span>
                </button>
              );
            })}
          </div>

          {/* Live Visual Breakdown */}
          <div className="space-y-4 rounded-xl border border-zinc-800/90 bg-zinc-900/75 p-4">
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
                        <span>
                          <Note>{letter}</Note>
                        </span>
                        <span className="font-sans text-[9px]">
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

            <div className="grid grid-cols-1 items-center gap-4 xl:grid-cols-3">
              <div className="space-y-1.5 xl:col-span-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Step C · On the Piano (R = Root, 3 = 3rd, 5 = 5th):
                </div>
                <LessonPianoDiagram highlights={chordHighlights} />
              </div>
              <div className="space-y-1.5 xl:col-span-1">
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
      </div>
    </div>
  );
}

export function ProgressionsInversionsLesson() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
          Chapter 4 · Chords &amp; Harmony
        </div>
        <h2 className="mt-0.5 text-base font-bold text-zinc-50">
          11. Progressions, Inversions &amp; 7th Chords
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
          Now put Roman numerals into motion! Learn the three chord progressions behind thousands of
          songs, how <strong>Chord Inversions</strong> keep your hand moving smoothly, and how{' '}
          <strong>7th Chords</strong> add rich jazz and pop color.
        </p>
      </div>

      {/* Transposition Payoff + 3 Iconic Progressions */}
      <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3">
          <div className="space-y-0.5 text-xs">
            <div className="font-semibold text-emerald-300">
              1. The Payoff: One Roman Numeral Pattern Works in Every Key
            </div>
            <p className="text-zinc-400">
              Hear how <strong className="text-zinc-200">ii – V – I</strong> gives the exact same
              musical resolution whether you play it in C, G, or F Major:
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

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
              className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4"
            >
              <div>
                <h4 className="text-xs font-bold text-zinc-100">{prog.title}</h4>
                <p className="font-mono text-[11px] text-emerald-300">{prog.chords}</p>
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

      {/* 2. Chord Inversions */}
      <div className="space-y-3 rounded-2xl border border-indigo-500/30 bg-zinc-900/60 p-5">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-indigo-300">
            2. Chord Inversions (Slash Chords) — Same 3 Notes, Different Bass Note
          </h3>
          <p className="text-xs leading-relaxed text-zinc-300">
            Instead of jumping your hand all over the keyboard, you can move the bottom note of a
            triad up an octave. Written as a <strong>slash chord</strong> like{' '}
            <strong className="text-zinc-100">C/E</strong> (&ldquo;C Major over <Note>E</Note> in
            the bass&rdquo;). Spot them on the staff by the wider <strong>4th gap</strong>: gap on
            top = <strong>1st inversion</strong>, gap on bottom = <strong>2nd inversion</strong>!
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {[
            {
              title: 'Root Position · C',
              sub: 'C – E – G (root on bottom)',
              notes: ['C4', 'E4', 'G4'],
              midis: [60, 64, 67],
              caption: 'Even snowman stack (3rd + 3rd)',
            },
            {
              title: '1st Inversion · C/E',
              sub: 'E – G – C (3rd on bottom)',
              notes: ['E4', 'G4', 'C5'],
              midis: [64, 67, 72],
              caption: 'Wider 4th gap sits on TOP',
            },
            {
              title: '2nd Inversion · C/G',
              sub: 'G – C – E (5th on bottom)',
              notes: ['G3', 'C4', 'E4'],
              midis: [55, 60, 64],
              caption: 'Wider 4th gap sits on BOTTOM',
            },
          ].map((inv) => (
            <div
              key={inv.title}
              className="flex flex-col justify-between gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/75 p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-zinc-100">{inv.title}</div>
                  <div className="text-[11px] text-indigo-300">{inv.sub}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await pianoAudio.unlock();
                    pianoAudio.playChord(inv.midis, '2n', 0.8);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2 py-1 text-[10px] font-semibold text-indigo-200 hover:bg-indigo-500/25"
                >
                  <Play className="h-2.5 w-2.5 fill-current" />
                  Hear
                </button>
              </div>
              <StaffDisplay
                clef="treble"
                compact
                events={[{ notes: inv.notes, duration: 'w' }]}
                caption={inv.caption}
              />
            </div>
          ))}
        </div>
      </div>

      {/* 3. 7th Chords */}
      <div className="space-y-3 rounded-2xl border border-violet-500/30 bg-zinc-900/60 p-5">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-violet-300">
            3. 7th Chords — Adding One More Note on Top (Root + 3rd + 5th + 7th)
          </h3>
          <p className="text-xs leading-relaxed text-zinc-300">
            Stack one more skip on top of a triad to get a 4-note <strong>7th chord</strong>. Three
            core flavors cover almost all pop, jazz, and classical music:
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {[
            {
              symbol: 'Cmaj7',
              name: 'Major 7th (Dreamy & Lush)',
              formula: 'Major triad + Major 7th (C–E–G–B)',
              notes: ['C4', 'E4', 'G4', 'B4'],
              midis: [60, 64, 67, 71],
              accent: 'border-sky-500/35',
            },
            {
              symbol: 'G7',
              name: 'Dominant 7th (Bluesy Tension)',
              formula: 'Major triad + Minor 7th (G–B–D–F)',
              notes: ['G4', 'B4', 'D5', 'F5'],
              midis: [67, 71, 74, 77],
              accent: 'border-amber-500/35',
            },
            {
              symbol: 'Dm7',
              name: 'Minor 7th (Warm & Jazzy)',
              formula: 'Minor triad + Minor 7th (D–F–A–C)',
              notes: ['D4', 'F4', 'A4', 'C5'],
              midis: [62, 65, 69, 72],
              accent: 'border-violet-500/35',
            },
          ].map((ch) => (
            <div
              key={ch.symbol}
              className={`flex flex-col justify-between gap-2.5 rounded-xl border bg-zinc-950/75 p-3.5 ${ch.accent}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-zinc-100">
                    {ch.symbol} · <span className="font-normal text-zinc-300">{ch.name}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-400">{ch.formula}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await pianoAudio.unlock();
                    pianoAudio.playChord(ch.midis, '2n', 0.8);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[10px] font-semibold text-zinc-200 hover:border-indigo-400"
                >
                  <Play className="h-2.5 w-2.5 fill-current text-indigo-400" />
                  Hear
                </button>
              </div>
              <StaffDisplay clef="treble" compact events={[{ notes: ch.notes, duration: 'w' }]} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
