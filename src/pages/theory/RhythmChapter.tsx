import { AlertCircle, Play } from 'lucide-react';
import { StaffDisplay } from '../../components/StaffDisplay';
import type { RhythmEvent } from '../../db/types';
import { pianoAudio } from '../../engine/audio';

const SINGLE_NOTE_SYMBOLS: ReadonlyArray<{
  name: string;
  beats: string;
  looksLike: string;
  events: RhythmEvent[];
  audioSteps: Array<{ midis: number[]; beats: number }>;
  playLabel: string;
}> = [
  {
    name: 'Whole Note',
    beats: '4 beats',
    looksLike: 'A hollow (open) oval notehead with no stem. Hold it for an entire 4/4 measure.',
    events: [{ notes: ['G4'], duration: 'w' }],
    audioSteps: [{ midis: [67], beats: 4 }],
    playLabel: 'Hear Whole Note (4 beats)',
  },
  {
    name: 'Half Note',
    beats: '2 beats',
    looksLike: 'A hollow (open) notehead with a vertical stem. Half as long as a whole note.',
    events: [{ notes: ['G4'], duration: 'h' }],
    audioSteps: [{ midis: [67], beats: 2 }],
    playLabel: 'Hear Half Note (2 beats)',
  },
  {
    name: 'Quarter Note',
    beats: '1 beat',
    looksLike: 'A solid (filled-in) notehead with a stem and no flag. Equals 1 steady beat in 4/4.',
    events: [{ notes: ['G4'], duration: 'q' }],
    audioSteps: [{ midis: [67], beats: 1 }],
    playLabel: 'Hear Quarter Note (1 beat)',
  },
  {
    name: 'Eighth Note',
    beats: '½ beat',
    looksLike:
      'A solid notehead, stem, and 1 curved flag. Half as long as a Quarter Note (two eighth notes fit into a single beat, counted "1-and").',
    events: [{ notes: ['G4'], duration: '8' }],
    audioSteps: [{ midis: [67], beats: 0.5 }],
    playLabel: 'Hear Eighth Note (½ beat)',
  },
];

const SINGLE_REST_SYMBOLS: ReadonlyArray<{
  name: string;
  beats: string;
  looksLike: string;
  memoryTrick: string;
  events: RhythmEvent[];
}> = [
  {
    name: 'Whole Rest',
    beats: '4 beats of silence',
    looksLike: 'A dark rectangle hanging DOWN underneath the 4th line.',
    memoryTrick: 'Think "Whole = Hole" — it drops down into the ground.',
    events: [{ notes: [], duration: 'wr' }],
  },
  {
    name: 'Half Rest',
    beats: '2 beats of silence',
    looksLike: 'A dark rectangle sitting ON TOP of the 3rd (middle) line.',
    memoryTrick: 'Think "Half = Hat" — it sits upright like a top hat.',
    events: [{ notes: [], duration: 'hr' }],
  },
  {
    name: 'Quarter Rest',
    beats: '1 beat of silence',
    looksLike: 'A vertical squiggly lightning-bolt symbol centered on the staff.',
    memoryTrick: 'One quick silent beat, matching one Quarter Note.',
    events: [{ notes: [], duration: 'qr' }],
  },
  {
    name: 'Eighth Rest',
    beats: '½ beat of silence',
    looksLike: 'A slanted line with a single curved flag on the left.',
    memoryTrick: 'Has 1 flag — just like an Eighth Note!',
    events: [{ notes: [], duration: '8r' }],
  },
];

export function NoteValuesLesson() {
  return (
    <div className="space-y-6">
      {/* Beats & 4/4 Time Intro */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
        <div className="max-w-xl space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
            Chapter 2 · Rhythm &amp; Timing
          </div>
          <h2 className="text-base font-bold text-zinc-50">4. Note Values &amp; Rests</h2>
          <p className="text-xs leading-relaxed text-zinc-300">
            Music moves along a steady pulse called the <strong>beat</strong> (like a clock ticking
            &ldquo;1 – 2 – 3 – 4&rdquo;). In{' '}
            <strong className="font-mono text-amber-300">4/4 time</strong>, each measure holds{' '}
            <strong>4 beats</strong>, and one <strong>Quarter Note = 1 beat</strong>. Every symbol
            below is shown on its own so you can see exactly what it looks like and hear how long it
            lasts.
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await pianoAudio.unlock();
            pianoAudio.playRhythmEvents(
              [
                { midis: [72], beats: 1 },
                { midis: [67], beats: 1 },
                { midis: [67], beats: 1 },
                { midis: [67], beats: 1 },
              ],
              96
            );
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          Hear 4 Steady Beats (1-2-3-4)
        </button>
      </div>

      {/* Individual Note Symbols */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-zinc-100">
          1. Note Symbols (Sound Duration in 4/4 Time)
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SINGLE_NOTE_SYMBOLS.map((sym) => (
            <div
              key={sym.name}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-zinc-100">
                    This is {/^[AEIOU]/i.test(sym.name) ? 'an' : 'a'}{' '}
                    <span className="text-sky-300">{sym.name}</span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-amber-300">
                    {sym.beats}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await pianoAudio.unlock();
                    pianoAudio.playRhythmEvents(sym.audioSteps, 96);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
                >
                  <Play className="h-3 w-3 fill-current" />
                  {sym.playLabel}
                </button>
              </div>

              <StaffDisplay clef="treble" timeSignature="4/4" events={sym.events} />

              <p className="text-xs leading-relaxed text-zinc-300">{sym.looksLike}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Individual Rest Symbols */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-zinc-100">
          2. Rest Symbols (Measured Silence in 4/4 Time)
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SINGLE_REST_SYMBOLS.map((rest) => (
            <div
              key={rest.name}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-sm font-bold text-zinc-100">
                  This is {/^[AEIOU]/i.test(rest.name) ? 'an' : 'a'}{' '}
                  <span className="text-violet-300">{rest.name}</span>
                </div>
                <span className="font-mono text-xs font-semibold text-amber-300">{rest.beats}</span>
              </div>

              <StaffDisplay clef="treble" timeSignature="4/4" events={rest.events} />

              <div className="space-y-1 text-xs leading-relaxed">
                <p className="text-zinc-300">{rest.looksLike}</p>
                <p className="text-zinc-400">
                  <strong className="text-emerald-300">Memory trick:</strong> {rest.memoryTrick}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RhythmModifiersLesson() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
          Chapter 2 · Rhythm &amp; Timing
        </div>
        <h2 className="mt-0.5 text-base font-bold text-zinc-50">
          5. Dots, Staccato, Ties &amp; Beams
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
          Our 4 basic notes only give us powers of two:{' '}
          <strong className="font-mono text-zinc-100">4, 2, 1, and ½ beats</strong>. What if a song
          needs a note held for <strong>3 beats</strong> or <strong>1.5 beats</strong>, or needs to
          hold smoothly into the next measure, or simply group fast notes so they are easy to read?
          That&apos;s what <strong>Dots</strong>, <strong>Ties</strong>, and <strong>Beams</strong>{' '}
          do.
        </p>
      </div>

      {/* A. Augmentation Dots */}
      <div className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl space-y-1.5">
            <h3 className="text-sm font-bold text-amber-300">
              A. The Augmentation Dot (Adds +50% to a Note&apos;s Length)
            </h3>
            <p className="text-xs leading-relaxed text-zinc-300">
              A small dot placed directly to the <strong>right</strong> of a notehead stretches that
              note by <strong>half of its own value</strong>. Think of it as{' '}
              <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-amber-200">
                Original + Half of Original
              </code>
              .
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                await pianoAudio.unlock();
                pianoAudio.playRhythmEvents([{ midis: [67], beats: 2 }], 96);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500"
            >
              <Play className="h-3 w-3 fill-current" />
              Plain Half (2 beats)
            </button>
            <button
              type="button"
              onClick={async () => {
                await pianoAudio.unlock();
                pianoAudio.playRhythmEvents([{ midis: [67], beats: 3 }], 96);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
            >
              <Play className="h-3 w-3 fill-current" />
              Dotted Half (3 beats)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-100">Dotted Half Note</span>
              <span className="font-mono text-amber-300">2 + 1 = 3 beats</span>
            </div>
            <StaffDisplay
              clef="treble"
              timeSignature="4/4"
              events={[{ notes: ['G4'], duration: 'h', dotted: true }]}
              caption="Half Note (2) + half of 2 (1) = 3 beats"
            />
          </div>

          <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-100">Dotted Quarter Note</span>
              <span className="font-mono text-amber-300">1 + ½ = 1.5 beats</span>
            </div>
            <StaffDisplay
              clef="treble"
              timeSignature="4/4"
              events={[{ notes: ['A4'], duration: 'q', dotted: true }]}
              caption="Quarter Note (1) + half of 1 (½) = 1.5 beats"
            />
          </div>
        </div>
      </div>

      {/* Dedicated Info Box: Augmentation Dot vs. Staccato Dot */}
      <div className="space-y-4 rounded-2xl border border-rose-500/35 bg-gradient-to-br from-rose-950/25 via-zinc-900/75 to-zinc-900/60 p-5">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-rose-200">
              Watch Out: Dot to the Right vs. Staccato Dot (Above or Below)
            </h3>
            <p className="text-xs leading-relaxed text-zinc-300">
              Where a dot sits around a note completely changes its meaning! A dot to the{' '}
              <strong className="text-amber-200">right</strong> stretches duration, while a dot{' '}
              <strong className="text-rose-200">above or below</strong> the notehead is a{' '}
              <strong>Staccato</strong> mark—meaning play the note{' '}
              <strong>short, crisp, and detached</strong> (release early, leaving a brief gap of
              silence before the next beat).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-amber-500/30 bg-zinc-950/70 p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-amber-200">
                Dot to the RIGHT = Longer (+50%)
              </span>
              <button
                type="button"
                onClick={async () => {
                  await pianoAudio.unlock();
                  pianoAudio.playRhythmEvents([{ midis: [67], beats: 1.5 }], 96);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25"
              >
                <Play className="h-2.5 w-2.5 fill-current" />
                Hear Dotted
              </button>
            </div>
            <StaffDisplay
              clef="treble"
              timeSignature="4/4"
              events={[{ notes: ['G4'], duration: 'q', dotted: true }]}
              caption="Augmentation dot sits to the right → hold for 1.5 beats"
            />
          </div>

          <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-rose-500/30 bg-zinc-950/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-rose-200">
                Dot ABOVE / BELOW = Staccato (Short!)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    await pianoAudio.unlock();
                    pianoAudio.playRhythmEvents(
                      [
                        { midis: [67], beats: 0.25 },
                        { midis: [], beats: 0.75 },
                        { midis: [72], beats: 0.25 },
                        { midis: [], beats: 0.75 },
                      ],
                      96
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25"
                >
                  <Play className="h-2.5 w-2.5 fill-current" />
                  Hear Staccato
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await pianoAudio.unlock();
                    pianoAudio.playRhythmEvents(
                      [
                        { midis: [67], beats: 1 },
                        { midis: [72], beats: 1 },
                      ],
                      96
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-zinc-300 hover:border-zinc-500"
                >
                  Normal
                </button>
              </div>
            </div>
            <StaffDisplay
              clef="treble"
              timeSignature="4/4"
              events={[
                { notes: ['G4'], duration: 'q', staccato: true },
                { notes: ['C5'], duration: 'q', staccato: true },
              ]}
              caption="Dot below (stem up) or above (stem down) → crisp, detached touch"
            />
          </div>
        </div>
      </div>

      {/* B. Ties & C. Beams side-by-side */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-emerald-300">
              B. Ties (Glue Two Same-Pitch Notes Into One Hold)
            </h3>
            <p className="text-xs leading-relaxed text-zinc-300">
              A <strong>Tie</strong> is a curved arc connecting two notes on the{' '}
              <strong>exact same pitch</strong>. Press the key <strong>once</strong> on the first
              note and keep holding it through the second note—do <em>not</em> press it again! Ties
              are also how notes hold across a barline into the next measure.
            </p>
          </div>

          <StaffDisplay
            clef="treble"
            timeSignature="4/4"
            events={[
              { notes: ['C5'], duration: 'h', tiedToNext: true },
              { notes: ['C5'], duration: 'q' },
            ]}
            caption="Half (2) ⌒ Quarter (1) = 3 beats held continuously (sounds just like a Dotted Half!)"
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={async () => {
                await pianoAudio.unlock();
                pianoAudio.playRhythmEvents([{ midis: [72], beats: 3 }], 96);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
            >
              <Play className="h-3 w-3 fill-current" />
              Hear Tied (1 long hold)
            </button>
            <button
              type="button"
              onClick={async () => {
                await pianoAudio.unlock();
                pianoAudio.playRhythmEvents(
                  [
                    { midis: [72], beats: 2 },
                    { midis: [72], beats: 1 },
                  ],
                  96
                );
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-500"
            >
              <Play className="h-3 w-3 fill-current" />
              Hear Untied (2 hits)
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-sky-300">
              C. Beams (Visual Grouping — Doesn&apos;t Change Speed!)
            </h3>
            <p className="text-xs leading-relaxed text-zinc-300">
              A single Eighth Note wears a curved <strong>flag</strong>. When two or more eighth
              notes appear back-to-back, separate flags look cluttered—so notation connects their
              stems with a flat horizontal bar called a <strong>Beam</strong>.{' '}
              <strong>Beaming never changes the timing</strong>; it just bundles eighth notes into
              tidy 1-beat chunks so you can read the beat at a glance.
            </p>
          </div>

          <StaffDisplay
            clef="treble"
            timeSignature="4/4"
            events={[
              { notes: ['E4'], duration: '8' },
              { notes: ['G4'], duration: '8' },
              { notes: ['A4'], duration: 'q' },
              { notes: ['G4'], duration: 'q' },
              { notes: ['E4'], duration: 'q' },
            ]}
            caption='Count aloud: "1 - and" (beamed pair = 1 beat) · "2" · "3" · "4"'
          />

          <button
            type="button"
            onClick={async () => {
              await pianoAudio.unlock();
              pianoAudio.playRhythmEvents(
                [
                  { midis: [64], beats: 0.5 },
                  { midis: [67], beats: 0.5 },
                  { midis: [69], beats: 1 },
                  { midis: [67], beats: 1 },
                  { midis: [64], beats: 1 },
                ],
                96
              );
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
          >
            <Play className="h-3 w-3 fill-current" />
            Hear Pattern (&ldquo;1-and, 2, 3, 4&rdquo;)
          </button>
        </div>
      </div>
    </div>
  );
}
