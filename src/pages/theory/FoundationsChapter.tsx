import { Play, Volume2 } from 'lucide-react';
import { StaffDisplay } from '../../components/StaffDisplay';
import {
  Note,
  ONE_OCTAVE_BLACK_KEYS,
  ONE_OCTAVE_WHITE_KEYS,
  playMelody,
  playSinglePitch,
} from './shared';

export function BasicsLesson() {
  return (
    <div className="space-y-5">
      {/* Intro Banner */}
      <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-950/50 to-zinc-900/80 p-5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
          Chapter 1 · Foundations &amp; Reading
        </div>
        <h2 className="mt-0.5 text-lg font-bold text-zinc-50">
          1. Piano &amp; Sheet Music Basics
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-zinc-300">
          Never read sheet music before? Start right here. Every flashcard in this trainer boils
          down to just two questions: <strong className="text-indigo-200">which pitch</strong> to
          play (high or low), and <strong className="text-amber-200">how long</strong> to hold it
          (rhythm).
        </p>
      </div>

      {/* The 7 Musical Letters & Octaves */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-sky-300">
              1. Only 7 Note Letters (A through G)
            </h3>
            <p className="text-xs leading-relaxed text-zinc-300">
              Music uses just 7 letters: <Note>C</Note> – <Note>D</Note> – <Note>E</Note> –{' '}
              <Note>F</Note> – <Note>G</Note> – <Note>A</Note> – <Note>B</Note>. After{' '}
              <Note>B</Note>, the pattern simply starts over at a higher <Note>C</Note>. That 8-note
              distance from one <Note>C</Note> to the next <Note>C</Note> is called an{' '}
              <strong className="text-indigo-300">Octave</strong>.
            </p>
            <p className="text-xs leading-relaxed text-zinc-400">
              To tell low <Note>C</Note> from high <Note>C</Note>, we add an octave number:{' '}
              <Note>C3</Note> is lower, <Note>C4</Note> is{' '}
              <strong className="text-zinc-100">Middle C</strong> (the center of the piano), and{' '}
              <Note>C5</Note> is one octave higher.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-3">
            <button
              type="button"
              onClick={() => void playMelody(['C3', 'C4', 'C5'], 84)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
            >
              <Play className="h-3 w-3 fill-current" />
              Hear Octaves (C3 → C4 → C5)
            </button>
            <button
              type="button"
              onClick={() =>
                void playMelody(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], 126)
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-indigo-400"
            >
              <Play className="h-3 w-3 fill-current text-indigo-400" />
              Hear Scale (C4 → C5)
            </button>
          </div>
        </div>

        {/* Finding Notes on a Piano Keyboard */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-emerald-300">
              2. How to Find Any Key on the Piano
            </h3>
            <p className="text-xs leading-relaxed text-zinc-300">
              Black keys always come in repeating groups of <strong>2</strong> and{' '}
              <strong>3</strong>. Use them as landmarks: <Note>C</Note> is always the white key
              immediately to the left of the 2 black keys; <Note>F</Note> is immediately left of the
              3 black keys. Click any key below to hear it:
            </p>
          </div>

          {/* Interactive Mini 1-Octave Piano Diagram */}
          <div className="relative h-32 w-full select-none overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-1.5">
            <div className="relative flex h-full w-full">
              {ONE_OCTAVE_WHITE_KEYS.map((k) => (
                <button
                  key={k.note}
                  type="button"
                  onClick={() => void playSinglePitch(k.note)}
                  className="flex h-full flex-1 flex-col items-center justify-end rounded-b-md border-r border-b border-l border-zinc-300 bg-gradient-to-b from-white to-zinc-200 pb-2 text-zinc-800 transition hover:from-indigo-50 hover:to-indigo-100 active:from-indigo-400 active:to-indigo-500 active:text-white"
                >
                  <span className="text-xs font-bold">{k.label}</span>
                  {k.hint && (
                    <span className="mt-0.5 hidden text-[9px] leading-tight text-zinc-500 sm:inline">
                      {k.hint}
                    </span>
                  )}
                </button>
              ))}

              {ONE_OCTAVE_BLACK_KEYS.map((bk) => (
                <button
                  key={bk.note}
                  type="button"
                  onClick={() => void playSinglePitch(bk.note)}
                  style={{ left: `${bk.leftPct}%`, width: '8.8%' }}
                  className="absolute top-0 z-10 flex h-[56%] items-end justify-center rounded-b bg-gradient-to-b from-zinc-800 to-zinc-950 pb-1.5 text-[9px] font-semibold text-zinc-300 shadow-md transition hover:from-indigo-600 hover:to-indigo-800 hover:text-white"
                >
                  {bk.label.split('/')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Anatomy of Sheet Music — with Visual VexFlow Symbols */}
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-bold text-zinc-100">
            3. The 4 Building Blocks of Sheet Music
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Every piece of sheet music is built from these four visual symbols:
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
            <div>
              <div className="text-sm font-bold text-sky-300">1. The Staff</div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                5 horizontal lines and 4 spaces. Higher on the staff = higher pitch; lower = lower
                pitch. Extra short lines added above or below for very high/low notes are called{' '}
                <strong>ledger lines</strong>.
              </p>
            </div>
            <StaffDisplay clef="none" events={[]} caption="5 lines & 4 spaces (pitch ladder)" />
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
            <div>
              <div className="text-sm font-bold text-indigo-300">2. The Clef</div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                The big symbol on the far left. Think of it as a map key: it tells you which exact
                pitches the 5 lines represent (<strong>Treble</strong> for high notes,{' '}
                <strong>Bass</strong> for low notes).
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <StaffDisplay clef="treble" compact events={[]} caption="Treble Clef" />
              <StaffDisplay clef="bass" compact events={[]} caption="Bass Clef" />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
            <div>
              <div className="text-sm font-bold text-amber-300">3. Time Signature</div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                Two stacked numbers placed after the clef, like{' '}
                <strong className="font-mono text-zinc-100">4/4</strong>. The top number tells you
                how many beats fit in each bar (measure); the bottom tells you which note gets 1
                beat.
              </p>
            </div>
            <StaffDisplay
              clef="treble"
              timeSignature="4/4"
              events={[]}
              caption="4/4 Time = 4 quarter-note beats per measure"
            />
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-emerald-300">4. Notes &amp; Rests</div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                  A <strong>Note</strong> tells you which pitch to play and how long to hold it. A{' '}
                  <strong>Rest</strong> marks measured silence for the same duration.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void playSinglePitch('G4')}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
              >
                <Play className="h-3 w-3 fill-current" />
                Hear G4
              </button>
            </div>
            <StaffDisplay
              clef="treble"
              events={[
                { notes: ['G4'], duration: 'q' },
                { notes: [], duration: 'qr' },
              ]}
              caption="Quarter Note (sound) + Quarter Rest (silence)"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function StaffClefsLesson() {
  return (
    <div className="space-y-5">
      {/* What Is a Clef & All 3 Clef Families (G, F, and C Clef) */}
      <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
            Chapter 1 · Foundations &amp; Reading
          </div>
          <h2 className="text-base font-bold text-zinc-50">
            2. Staff &amp; Clefs (Treble, Bass &amp; Middle C)
          </h2>
          <p className="text-xs leading-relaxed text-zinc-300">
            By itself, a blank 5-line staff has <em>no fixed note names</em>. A{' '}
            <strong className="text-indigo-300">Clef</strong> acts like a map key: it locks{' '}
            <strong>one reference line</strong> to one exact pitch, and every other line and space
            simply counts alphabetically up or down from there. In Western music there are{' '}
            <strong>3 clef families (G, F, and C)</strong>—piano and modern sheet music use the
            first two (<strong>Treble</strong> and <strong>Bass</strong>) almost exclusively:
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          {/* G Clef (Treble) */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-sky-500/30 bg-zinc-950/70 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-sky-300">G Clef → Treble Clef</div>
                <span className="text-[11px] font-medium text-emerald-300">
                  Standard · Piano Right Hand
                </span>
              </div>
              <button
                type="button"
                onClick={() => void playSinglePitch('G4')}
                className="rounded-md border border-sky-500/40 bg-sky-500/15 px-2 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
              >
                Hear G4
              </button>
            </div>
            <StaffDisplay
              clef="treble"
              compact
              events={[{ notes: ['G4'], duration: 'w' }]}
              caption="Spiral locks Line 2 = G4"
            />
            <p className="text-xs leading-relaxed text-zinc-400">
              Used for higher instruments (piano right hand, vocals, guitar, violin, flute).
            </p>
          </div>

          {/* F Clef (Bass) */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-500/30 bg-zinc-950/70 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-indigo-300">F Clef → Bass Clef</div>
                <span className="text-[11px] font-medium text-emerald-300">
                  Standard · Piano Left Hand
                </span>
              </div>
              <button
                type="button"
                onClick={() => void playSinglePitch('F3')}
                className="rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2 py-1 text-[11px] font-semibold text-indigo-200 hover:bg-indigo-500/25"
              >
                Hear F3
              </button>
            </div>
            <StaffDisplay
              clef="bass"
              compact
              events={[{ notes: ['F3'], duration: 'w' }]}
              caption="Two dots lock Line 4 = F3"
            />
            <p className="text-xs leading-relaxed text-zinc-400">
              Used for lower instruments (piano left hand, bass guitar, cello, trombone).
            </p>
          </div>

          {/* C Clef (Alto / Tenor) */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-700/80 bg-zinc-950/70 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-amber-300">
                  C Clef → Alto / Tenor Clef
                </div>
                <span className="text-[11px] font-medium text-zinc-400">
                  Specialty · Orchestral Strings
                </span>
              </div>
              <button
                type="button"
                onClick={() => void playSinglePitch('C4')}
                className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25"
              >
                Hear C4
              </button>
            </div>
            <StaffDisplay
              clef="alto"
              compact
              events={[{ notes: ['C4'], duration: 'w' }]}
              caption="Center notch locks Middle C (C4)"
            />
            <p className="text-xs leading-relaxed text-zinc-400">
              Yes, there really is a C Clef! Its center pointer marks Middle C—used mainly by the{' '}
              <strong>viola</strong> (Alto) and high <strong>cello/trombone</strong> parts (Tenor).
              You don&apos;t need it for piano!
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Treble Clef */}
        <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
          <div>
            <h3 className="text-sm font-bold text-sky-300">
              Treble Clef (G Clef — Higher Notes / Right Hand)
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Look at the big spiral of the Treble Clef: it wraps right around the{' '}
              <strong className="text-zinc-200">2nd line from the bottom</strong>, marking that line
              as <Note>G4</Note>.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-200">
                The 5 Lines: E – G – B – D – F (&ldquo;Every Good Boy Does Fine&rdquo;)
              </span>
              <button
                type="button"
                onClick={() => void playMelody(['E4', 'G4', 'B4', 'D5', 'F5'], 100)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-sky-400"
              >
                <Play className="h-3 w-3 fill-current text-sky-400" />
                Hear Lines
              </button>
            </div>
            <StaffDisplay
              clef="treble"
              events={[
                { notes: ['E4'], duration: 'q' },
                { notes: ['G4'], duration: 'q' },
                { notes: ['B4'], duration: 'q' },
                { notes: ['D5'], duration: 'q' },
                { notes: ['F5'], duration: 'q' },
              ]}
              caption="Bottom line → Top line: E4 · G4 · B4 · D5 · F5"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-200">
                The 4 Spaces: F – A – C – E (Spells &ldquo;FACE&rdquo;)
              </span>
              <button
                type="button"
                onClick={() => void playMelody(['F4', 'A4', 'C5', 'E5'], 100)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-sky-400"
              >
                <Play className="h-3 w-3 fill-current text-sky-400" />
                Hear Spaces
              </button>
            </div>
            <StaffDisplay
              clef="treble"
              events={[
                { notes: ['F4'], duration: 'q' },
                { notes: ['A4'], duration: 'q' },
                { notes: ['C5'], duration: 'q' },
                { notes: ['E5'], duration: 'q' },
              ]}
              caption="Bottom space → Top space: F4 · A4 · C5 · E5"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-800/80 pt-3">
            <span className="mr-1 text-[11px] text-zinc-500">Tap any note to hear:</span>
            {['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5'].map((note) => (
              <button
                key={note}
                type="button"
                onClick={() => void playSinglePitch(note)}
                className="rounded-md border border-zinc-700/80 bg-zinc-950 px-2 py-1 font-mono text-[11px] font-medium text-zinc-200 transition hover:border-sky-400 hover:text-sky-200"
              >
                {note}
              </button>
            ))}
          </div>
        </div>

        {/* Bass Clef */}
        <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
          <div>
            <h3 className="text-sm font-bold text-indigo-300">
              Bass Clef (F Clef — Lower Notes / Left Hand)
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              The two dots on the right side of the Bass Clef sit above and below the{' '}
              <strong className="text-zinc-200">4th line from the bottom</strong>, marking that line
              as <Note>F3</Note>.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-200">
                The 5 Lines: G – B – D – F – A (&ldquo;Good Boys Do Fine Always&rdquo;)
              </span>
              <button
                type="button"
                onClick={() => void playMelody(['G2', 'B2', 'D3', 'F3', 'A3'], 100)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-indigo-400"
              >
                <Play className="h-3 w-3 fill-current text-indigo-400" />
                Hear Lines
              </button>
            </div>
            <StaffDisplay
              clef="bass"
              events={[
                { notes: ['G2'], duration: 'q' },
                { notes: ['B2'], duration: 'q' },
                { notes: ['D3'], duration: 'q' },
                { notes: ['F3'], duration: 'q' },
                { notes: ['A3'], duration: 'q' },
              ]}
              caption="Bottom line → Top line: G2 · B2 · D3 · F3 · A3"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-200">
                The 4 Spaces: A – C – E – G (&ldquo;All Cows Eat Grass&rdquo;)
              </span>
              <button
                type="button"
                onClick={() => void playMelody(['A2', 'C3', 'E3', 'G3'], 100)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:border-indigo-400"
              >
                <Play className="h-3 w-3 fill-current text-indigo-400" />
                Hear Spaces
              </button>
            </div>
            <StaffDisplay
              clef="bass"
              events={[
                { notes: ['A2'], duration: 'q' },
                { notes: ['C3'], duration: 'q' },
                { notes: ['E3'], duration: 'q' },
                { notes: ['G3'], duration: 'q' },
              ]}
              caption="Bottom space → Top space: A2 · C3 · E3 · G3"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-800/80 pt-3">
            <span className="mr-1 text-[11px] text-zinc-500">Tap any note to hear:</span>
            {['F2', 'G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'].map((note) => (
              <button
                key={note}
                type="button"
                onClick={() => void playSinglePitch(note)}
                className="rounded-md border border-zinc-700/80 bg-zinc-950 px-2 py-1 font-mono text-[11px] font-medium text-zinc-200 transition hover:border-indigo-400 hover:text-indigo-200"
              >
                {note}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Middle C Bridge */}
      <div className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5 xl:grid-cols-3">
        <div className="space-y-2 xl:col-span-1">
          <h3 className="text-sm font-bold text-emerald-300">
            Middle C (C4): One Note, Two Ways to Write It
          </h3>
          <p className="text-xs leading-relaxed text-zinc-300">
            Middle C sits on its own mini ledger line right between the two staves—just{' '}
            <strong>below</strong> the Treble Clef and just <strong>above</strong> the Bass Clef.
            Both notes on the right are the exact same key on the piano!
          </p>
          <button
            type="button"
            onClick={() => void playSinglePitch('C4')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Hear Middle C (C4)
          </button>
        </div>
        <StaffDisplay
          clef="treble"
          events={[{ notes: ['C4'], duration: 'w' }]}
          caption="Middle C (C4) in Treble Clef"
        />
        <StaffDisplay
          clef="bass"
          events={[{ notes: ['C4'], duration: 'w' }]}
          caption="The exact same C4 in Bass Clef"
        />
      </div>
    </div>
  );
}

export function AccidentalsLesson() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
          Chapter 1 · Foundations &amp; Reading
        </div>
        <h2 className="mt-0.5 text-base font-bold text-zinc-50">
          3. Sharps (<Note>♯</Note>), Flats (<Note>♭</Note>) &amp; Naturals (<Note>♮</Note>)
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
          Moving to the very next piano key (white or black) is a{' '}
          <strong className="text-indigo-300">Half Step (1 semitone)</strong>. Skipping one key in
          between is a <strong className="text-sky-300">Whole Step (2 semitones)</strong>. Symbols
          called <em>accidentals</em> placed right before a notehead shift it up or down by one half
          step.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void playMelody(['E4', 'F4'], 84)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-indigo-400"
          >
            <Play className="h-3 w-3 fill-current text-indigo-400" />
            Hear Half Step (E4 → F4)
          </button>
          <button
            type="button"
            onClick={() => void playMelody(['C4', 'D4'], 84)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-sky-400"
          >
            <Play className="h-3 w-3 fill-current text-sky-400" />
            Hear Whole Step (C4 → D4)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Sharp Card */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-sky-300">Sharp Symbol ( ♯ )</h3>
              <p className="mt-1 text-xs text-zinc-300">
                Raises a note by <strong>1 half step</strong> (move 1 key to the{' '}
                <strong>right</strong> on the piano).
              </p>
            </div>
            <button
              type="button"
              onClick={() => void playMelody(['F4', 'F#4'], 80)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
            >
              <Play className="h-3 w-3 fill-current" />
              Hear F4 → F♯4
            </button>
          </div>
          <StaffDisplay
            clef="treble"
            events={[
              { notes: ['F4'], duration: 'h' },
              { notes: ['F#4'], duration: 'h' },
            ]}
            caption="F4 (natural white key) → F♯4 (black key 1 step higher)"
          />
        </div>

        {/* Flat Card */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-amber-300">Flat Symbol ( ♭ )</h3>
              <p className="mt-1 text-xs text-zinc-300">
                Lowers a note by <strong>1 half step</strong> (move 1 key to the{' '}
                <strong>left</strong> on the piano).
              </p>
            </div>
            <button
              type="button"
              onClick={() => void playMelody(['B4', 'Bb4'], 80)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
            >
              <Play className="h-3 w-3 fill-current" />
              Hear B4 → B♭4
            </button>
          </div>
          <StaffDisplay
            clef="treble"
            events={[
              { notes: ['B4'], duration: 'h' },
              { notes: ['Bb4'], duration: 'h' },
            ]}
            caption="B4 (natural white key) → B♭4 (black key 1 step lower)"
          />
        </div>
      </div>

      {/* Natural Sign — Full Visual Explanation */}
      <div className="space-y-4 rounded-2xl border border-indigo-500/30 bg-zinc-900/60 p-5">
        <div className="space-y-1.5">
          <h3 className="text-sm font-bold text-indigo-300">
            The Natural Symbol ( ♮ ) — The &ldquo;Reset Button&rdquo;
          </h3>
          <p className="text-xs leading-relaxed text-zinc-300">
            A <strong>Natural sign (<Note>♮</Note>)</strong> cancels any previous sharp (
            <Note>♯</Note>) or flat (<Note>♭</Note>) and restores the note to its plain white-key
            pitch. You will run into it in <strong>two main situations</strong>:
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="text-xs font-bold text-zinc-100">
                  1. Cancelling a Sharp or Flat Earlier in the Same Measure
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">
                  Once a <Note>♯</Note> or <Note>♭</Note> appears on a note, it stays active for
                  that same pitch <strong>for the rest of the measure</strong>. If the music wants
                  plain <Note>F</Note> back before the next barline, it writes <Note>F♮</Note>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void playMelody(['F4', 'F#4', 'F4'], 80)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
              >
                <Play className="h-3 w-3 fill-current" />
                Hear F → F♯ → F♮
              </button>
            </div>
            <StaffDisplay
              clef="treble"
              events={[
                { notes: ['F4'], duration: 'q' },
                { notes: ['F#4'], duration: 'q' },
                { notes: ['Fn4'], duration: 'h' },
              ]}
              caption="F4 (plain) → F♯4 (raised) → F♮4 (natural cancels ♯ back to plain F4!)"
            />
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="text-xs font-bold text-zinc-100">
                  2. Temporarily Overriding a Key Signature
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">
                  In keys like <strong>G Major</strong> (covered in Chapter 3), the <Note>♯</Note>{' '}
                  at the start turns <em>every</em> <Note>F</Note> into <Note>F♯</Note>{' '}
                  automatically. A <Note>♮</Note> temporarily overrides that rule for one measure so
                  you play plain white-key <Note>F</Note>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void playMelody(['F#4', 'F4'], 80)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
              >
                <Play className="h-3 w-3 fill-current" />
                Hear F♯ → F♮
              </button>
            </div>
            <StaffDisplay
              clef="treble"
              keySignature="G"
              events={[
                { notes: ['F#4'], duration: 'h' },
                { notes: ['Fn4'], duration: 'h' },
              ]}
              caption="Key of G Major: F♯4 (from key signature) → F♮4 (overridden to plain F4)"
            />
          </div>
        </div>
      </div>

      {/* Enharmonics */}
      <div className="rounded-2xl border border-emerald-500/25 bg-zinc-900/60 p-5">
        <h3 className="text-sm font-bold text-emerald-300">
          Why One Black Key Has Two Names (Enharmonics)
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
          The black key between <Note>F</Note> and <Note>G</Note> is 1 step above <Note>F</Note> (
          <Note>F♯</Note>) and also 1 step below <Note>G</Note> (<Note>G♭</Note>). They play the
          exact same piano key! On naming flashcards, look at <em>which line or space</em> the
          notehead sits on: if it&apos;s on the <Note>F</Note> space with a <Note>♯</Note>, answer{' '}
          <Note>F♯</Note> (typed <code>F#</code>); if it&apos;s on the <Note>G</Note> line with a{' '}
          <Note>♭</Note>, answer <Note>G♭</Note> (typed <code>Gb</code>).
        </p>
      </div>
    </div>
  );
}
