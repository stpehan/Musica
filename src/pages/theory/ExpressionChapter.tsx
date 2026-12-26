import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { pianoAudio } from '../../engine/audio';
import { Note } from './shared';

async function playDemo(
  events: Array<{ midis: number[]; startMs: number; durationSec: number; velocity?: number }>
) {
  await pianoAudio.unlock();
  pianoAudio.playTimedEvents(events);
}

const DYNAMICS_LEVELS = [
  { sym: 'pp', italian: 'pianissimo', meaning: 'Very soft', velocity: 0.16, barPct: 16 },
  { sym: 'p', italian: 'piano', meaning: 'Soft', velocity: 0.3, barPct: 30 },
  { sym: 'mp', italian: 'mezzo-piano', meaning: 'Moderately soft', velocity: 0.45, barPct: 45 },
  { sym: 'mf', italian: 'mezzo-forte', meaning: 'Moderately loud', velocity: 0.62, barPct: 62 },
  { sym: 'f', italian: 'forte', meaning: 'Loud / strong', velocity: 0.8, barPct: 80 },
  { sym: 'ff', italian: 'fortissimo', meaning: 'Very loud', velocity: 0.98, barPct: 98 },
] as const;

const TEMPO_SPECTRUM = [
  { name: 'Largo', bpm: 52, range: '40–60 BPM', feel: 'Very slow & broad' },
  { name: 'Adagio', bpm: 70, range: '66–76 BPM', feel: 'Slow & expressive ("at ease")' },
  { name: 'Andante', bpm: 92, range: '76–108 BPM', feel: 'Comfortable walking pace' },
  { name: 'Moderato', bpm: 112, range: '108–120 BPM', feel: 'Moderate, middle speed' },
  { name: 'Allegretto', bpm: 120, range: '112–120 BPM', feel: 'Moderately fast & light' },
  { name: 'Allegro', bpm: 138, range: '120–156 BPM', feel: 'Fast, lively & bright' },
  { name: 'Vivace', bpm: 164, range: '156–176 BPM', feel: 'Very lively & energetic' },
  { name: 'Presto', bpm: 192, range: '168–200+ BPM', feel: 'Extremely fast' },
] as const;

const MOTIF_MIDIS = [60, 64, 67, 72, 67, 64, 60]; // C4 E4 G4 C5 G4 E4 C4

export function ExpressionDynamicsLesson() {
  const [activeDyn, setActiveDyn] = useState<string>('mf');
  const [activeTempo, setActiveTempo] = useState<string>('Andante');

  const playDynamicLevel = (sym: string, velocity: number) => {
    setActiveDyn(sym);
    void playDemo([
      { midis: [60, 64, 67], startMs: 0, durationSec: 0.9, velocity },
    ]);
  };

  const playCrescendo = () => {
    const vels = [0.18, 0.28, 0.4, 0.54, 0.68, 0.82, 0.98];
    void playDemo(
      [60, 62, 64, 65, 67, 69, 72].map((m, i) => ({
        midis: [m],
        startMs: i * 260,
        durationSec: i === 6 ? 0.85 : 0.24,
        velocity: vels[i],
      }))
    );
  };

  const playDiminuendo = () => {
    const vels = [0.95, 0.78, 0.62, 0.48, 0.35, 0.24, 0.14];
    void playDemo(
      [72, 71, 69, 67, 65, 64, 60].map((m, i) => ({
        midis: [m],
        startMs: i * 260,
        durationSec: i === 6 ? 0.9 : 0.24,
        velocity: vels[i],
      }))
    );
  };

  const playSforzando = () => {
    void playDemo([
      { midis: [60], startMs: 0, durationSec: 0.3, velocity: 0.32 },
      { midis: [64], startMs: 320, durationSec: 0.3, velocity: 0.32 },
      { midis: [60, 64, 67, 72], startMs: 640, durationSec: 0.85, velocity: 0.99 },
    ]);
  };

  const playFortePiano = () => {
    void playDemo([
      { midis: [60, 64, 67, 72], startMs: 0, durationSec: 0.45, velocity: 0.96 },
      { midis: [60, 64, 67], startMs: 420, durationSec: 0.32, velocity: 0.22 },
      { midis: [60, 64, 67], startMs: 760, durationSec: 0.32, velocity: 0.22 },
      { midis: [60, 64, 67], startMs: 1100, durationSec: 0.6, velocity: 0.22 },
    ]);
  };

  const playTempoDemo = (name: string, bpm: number) => {
    setActiveTempo(name);
    const stepMs = Math.round((60 / bpm) * 500); // eighth-note feel for crisp preview
    void playDemo(
      MOTIF_MIDIS.map((m, i) => ({
        midis: [m],
        startMs: i * stepMs,
        durationSec: i === MOTIF_MIDIS.length - 1 ? 0.7 : Math.max(0.1, (stepMs / 1000) * 0.85),
        velocity: i === 0 || i === 3 ? 0.82 : 0.68,
      }))
    );
  };

  const playAccelerando = () => {
    const gaps = [420, 360, 300, 245, 195, 155, 125];
    let t = 0;
    const notes = [60, 62, 64, 65, 67, 69, 71, 72];
    void playDemo(
      notes.map((m, i) => {
        const startMs = t;
        t += gaps[i] ?? 150;
        return {
          midis: [m],
          startMs,
          durationSec: i === notes.length - 1 ? 0.7 : Math.max(0.1, (gaps[i] ?? 150) / 1000 * 0.9),
          velocity: 0.75,
        };
      })
    );
  };

  const playRitardando = () => {
    const gaps = [190, 215, 255, 315, 395, 495];
    let t = 0;
    const notes = [72, 71, 69, 67, 64, 62, 60];
    void playDemo(
      notes.map((m, i) => {
        const startMs = t;
        t += gaps[i] ?? 500;
        return {
          midis: [m],
          startMs,
          durationSec: i === notes.length - 1 ? 1.0 : Math.max(0.14, (gaps[i] ?? 450) / 1000 * 0.92),
          velocity: 0.72,
        };
      })
    );
  };

  const playRubato = () => {
    const times = [0, 340, 760, 1220, 1480, 1740, 2060];
    const notes = [64, 67, 72, 71, 69, 67, 64];
    void playDemo(
      notes.map((m, i) => ({
        midis: [m],
        startMs: times[i],
        durationSec: i === notes.length - 1 ? 0.95 : 0.36,
        velocity: i === 2 ? 0.85 : 0.65,
      }))
    );
  };

  const articulationDemos = [
    {
      sym: 'Legato',
      sub: 'Curved slur over different pitches',
      desc: 'Smooth and connected — no air or silence between notes.',
      onPlay: () =>
        void playDemo(
          [60, 62, 64, 65, 67].map((m, i) => ({
            midis: [m],
            startMs: i * 320,
            durationSec: 0.38,
            velocity: 0.72,
          }))
        ),
    },
    {
      sym: 'Staccato',
      sub: 'Dot above/below notehead',
      desc: 'Short, crisp, and detached — release the key early.',
      onPlay: () =>
        void playDemo(
          [60, 62, 64, 65, 67].map((m, i) => ({
            midis: [m],
            startMs: i * 320,
            durationSec: 0.08,
            velocity: 0.75,
          }))
        ),
    },
    {
      sym: 'Tenuto (—)',
      sub: 'Horizontal dash over/under note',
      desc: 'Hold for the note’s full written length with gentle, warm weight.',
      onPlay: () =>
        void playDemo(
          [60, 64, 67].map((m, i) => ({
            midis: [m],
            startMs: i * 480,
            durationSec: 0.47,
            velocity: 0.8,
          }))
        ),
    },
    {
      sym: 'Accent (>)',
      sub: 'Compact > on a single note',
      desc: 'Noticeably stronger emphasis on that specific note.',
      onPlay: () =>
        void playDemo([
          { midis: [60], startMs: 0, durationSec: 0.28, velocity: 0.45 },
          { midis: [64], startMs: 300, durationSec: 0.28, velocity: 0.95 },
          { midis: [67], startMs: 600, durationSec: 0.28, velocity: 0.45 },
          { midis: [72], startMs: 900, durationSec: 0.55, velocity: 0.95 },
        ]),
    },
    {
      sym: 'Marcato (^)',
      sub: '"Housetop" strong accent',
      desc: 'Even punchier, sharper, and slightly detached than a regular accent.',
      onPlay: () =>
        void playDemo([
          { midis: [60, 64, 67], startMs: 0, durationSec: 0.16, velocity: 0.98 },
          { midis: [60, 64, 67], startMs: 360, durationSec: 0.16, velocity: 0.98 },
          { midis: [62, 67, 71], startMs: 720, durationSec: 0.45, velocity: 0.98 },
        ]),
    },
    {
      sym: 'Arpeggio',
      sub: 'Wavy vertical line beside chord',
      desc: 'Roll the chord rapidly bottom-to-top like strumming a harp.',
      onPlay: () =>
        void playDemo([
          { midis: [60], startMs: 0, durationSec: 0.9, velocity: 0.72 },
          { midis: [64], startMs: 65, durationSec: 0.85, velocity: 0.75 },
          { midis: [67], startMs: 130, durationSec: 0.8, velocity: 0.78 },
          { midis: [72], startMs: 195, durationSec: 0.75, velocity: 0.84 },
        ]),
    },
    {
      sym: 'Trill (tr ~~~)',
      sub: 'Rapid neighbor alternation',
      desc: 'Flutter swiftly between the written note and the scale note just above it.',
      onPlay: () => {
        const pitches = [67, 69, 67, 69, 67, 69, 67, 69, 67, 72];
        void playDemo(
          pitches.map((m, i) => ({
            midis: [m],
            startMs: i * 95,
            durationSec: i === pitches.length - 1 ? 0.65 : 0.1,
            velocity: 0.72,
          }))
        );
      },
    },
    {
      sym: 'Glissando (gliss.)',
      sub: 'Continuous slide across keys',
      desc: 'Sweep rapidly through every pitch from start note to target note.',
      onPlay: () => {
        const whites = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 84];
        void playDemo(
          whites.map((m, i) => ({
            midis: [m],
            startMs: i * 48,
            durationSec: i === whites.length - 1 ? 0.75 : 0.09,
            velocity: 0.65 + i * 0.02,
          }))
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="text-xs font-bold uppercase tracking-wider text-fuchsia-400">
          Chapter 5 · Expression &amp; Roadmaps
        </div>
        <h2 className="mt-1 text-xl font-bold text-zinc-50">
          12. Dynamics, Tempo &amp; Articulation
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Notes and rhythms tell you <strong className="text-zinc-100">what</strong> and{' '}
          <strong className="text-zinc-100">when</strong> to play—while{' '}
          <strong className="text-fuchsia-300">dynamics, tempo, and articulation</strong> tell you{' '}
          <strong className="text-zinc-100">how</strong> to bring it to life. Click any tile below
          to hear the difference on the piano!
        </p>
      </div>

      {/* Section 1: Dynamics */}
      <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-indigo-300">
              1. Dynamics (How Loud or Soft)
            </h3>
            <p className="text-xs text-zinc-400">
              Click any level to hear a C Major chord played at that real dynamic velocity.
            </p>
          </div>
          <span className="rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] text-zinc-400">
            Italian: <strong className="text-zinc-200">piano</strong> = soft ·{' '}
            <strong className="text-zinc-200">forte</strong> = strong/loud ·{' '}
            <strong className="text-zinc-200">mezzo</strong> = moderately
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {DYNAMICS_LEVELS.map((d) => {
            const selected = activeDyn === d.sym;
            return (
              <button
                key={d.sym}
                type="button"
                onClick={() => playDynamicLevel(d.sym, d.velocity)}
                className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition ${
                  selected
                    ? 'border-fuchsia-400/60 bg-fuchsia-500/15 text-zinc-50'
                    : 'border-zinc-800 bg-zinc-950/75 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <span className="font-serif text-2xl font-extrabold italic text-zinc-50">
                  {d.sym}
                </span>
                <span className="text-[11px] font-semibold text-fuchsia-300">{d.italian}</span>
                <span className="text-[11px] text-zinc-400">{d.meaning}</span>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-fuchsia-400"
                    style={{ width: `${d.barPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Dynamic Changes & Accents */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={playCrescendo}
            className="flex flex-col gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-left transition hover:border-emerald-500/45"
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-base font-bold italic text-emerald-300">
                cresc. &lt;
              </span>
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <div className="text-xs font-semibold text-zinc-100">Crescendo</div>
            <p className="text-[11px] text-zinc-400">Gradually swell louder over a phrase.</p>
          </button>

          <button
            type="button"
            onClick={playDiminuendo}
            className="flex flex-col gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-left transition hover:border-sky-500/45"
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-base font-bold italic text-sky-300">
                dim. / decresc. &gt;
              </span>
              <Volume2 className="h-3.5 w-3.5 text-sky-400" />
            </div>
            <div className="text-xs font-semibold text-zinc-100">Diminuendo</div>
            <p className="text-[11px] text-zinc-400">Gradually fade softer toward quiet.</p>
          </button>

          <button
            type="button"
            onClick={playSforzando}
            className="flex flex-col gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-left transition hover:border-amber-500/45"
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-base font-bold italic text-amber-300">sfz</span>
              <Volume2 className="h-3.5 w-3.5 text-amber-400" />
            </div>
            <div className="text-xs font-semibold text-zinc-100">Sforzando</div>
            <p className="text-[11px] text-zinc-400">Sudden, strong forced punch on one chord.</p>
          </button>

          <button
            type="button"
            onClick={playFortePiano}
            className="flex flex-col gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-left transition hover:border-violet-500/45"
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-base font-bold italic text-violet-300">fp</span>
              <Volume2 className="h-3.5 w-3.5 text-violet-400" />
            </div>
            <div className="text-xs font-semibold text-zinc-100">Fortepiano</div>
            <p className="text-[11px] text-zinc-400">Strike loud, then drop immediately to soft.</p>
          </button>
        </div>
      </section>

      {/* Section 2: Tempo */}
      <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div>
          <h3 className="text-base font-bold text-indigo-300">
            2. Tempo (Speed &amp; Speed Changes)
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Click any tempo to hear the same <Note>C</Note>–<Note>E</Note>–<Note>G</Note>–
            <Note>C</Note> motif played at that real BPM. Exact speeds are also written as{' '}
            <strong className="font-mono text-zinc-200">♩ = 120</strong> (120 Beats Per Minute).
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TEMPO_SPECTRUM.map((t) => {
            const active = activeTempo === t.name;
            return (
              <button
                key={t.name}
                type="button"
                onClick={() => playTempoDemo(t.name, t.bpm)}
                className={`flex flex-col gap-0.5 rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-indigo-400/60 bg-indigo-500/15 text-zinc-50'
                    : 'border-zinc-800 bg-zinc-950/75 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-zinc-100">{t.name}</span>
                  <Volume2 className="h-3.5 w-3.5 text-indigo-400" />
                </div>
                <span className="font-mono text-[11px] text-indigo-300">{t.range}</span>
                <span className="text-[11px] text-zinc-400">{t.feel}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={playAccelerando}
            className="flex flex-col gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-left transition hover:border-emerald-500/45"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-emerald-300">accel.</span>
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <div className="text-xs font-semibold text-zinc-100">Accelerando</div>
            <p className="text-[11px] text-zinc-400">Gradually speed up (like a gas pedal).</p>
          </button>

          <button
            type="button"
            onClick={playRitardando}
            className="flex flex-col gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-left transition hover:border-amber-500/45"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-amber-300">rit. / rall.</span>
              <Volume2 className="h-3.5 w-3.5 text-amber-400" />
            </div>
            <div className="text-xs font-semibold text-zinc-100">Ritardando</div>
            <p className="text-[11px] text-zinc-400">Gradually slow down — common at endings.</p>
          </button>

          <div className="flex flex-col gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3">
            <span className="text-sm font-bold text-sky-300">a tempo</span>
            <div className="text-xs font-semibold text-zinc-100">Back to Original Speed</div>
            <p className="text-[11px] text-zinc-400">
              Cancels a temporary <em>rit.</em> or <em>accel.</em> and resumes the main pulse.
            </p>
          </div>

          <button
            type="button"
            onClick={playRubato}
            className="flex flex-col gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-left transition hover:border-violet-500/45"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-violet-300">Rubato</span>
              <Volume2 className="h-3.5 w-3.5 text-violet-400" />
            </div>
            <div className="text-xs font-semibold text-zinc-100">"Stolen Time"</div>
            <p className="text-[11px] text-zinc-400">
              Expressively stretch and catch up the beat instead of staying robotic.
            </p>
          </button>
        </div>
      </section>

      {/* Section 3: Articulation & Mood Cues */}
      <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div>
          <h3 className="text-base font-bold text-indigo-300">
            3. Articulation, Ornaments &amp; Expression Cues
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Articulation controls the shape, attack, and connection of every note. Click to hear
            each touch style:
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {articulationDemos.map((item) => (
            <button
              key={item.sym}
              type="button"
              onClick={item.onPlay}
              className="flex flex-col gap-1 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-left transition hover:border-indigo-500/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-zinc-100">{item.sym}</span>
                <Volume2 className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
              </div>
              <span className="text-[10px] font-medium text-indigo-300">{item.sub}</span>
              <p className="text-[11px] leading-snug text-zinc-400">{item.desc}</p>
            </button>
          ))}
        </div>

        {/* Common Italian Expression Words */}
        <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/60 p-3.5">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-fuchsia-300">
            Common Mood &amp; Style Words on Sheet Music
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { word: 'Dolce', meaning: 'Sweetly, gently, tenderly' },
              { word: 'Cantabile', meaning: 'In a smooth, singing style' },
              { word: 'Maestoso', meaning: 'Majestic, stately, grand' },
              { word: 'Espressivo', meaning: 'With rich emotion & phrasing' },
            ].map((m) => (
              <div key={m.word} className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5">
                <div className="font-serif text-sm font-bold italic text-zinc-100">{m.word}</div>
                <div className="mt-0.5 text-[11px] text-zinc-400">{m.meaning}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function RoadmapsCadencesLesson() {
  const playAuthentic = () =>
    void playDemo([
      { midis: [55, 59, 62, 65], startMs: 0, durationSec: 0.7, velocity: 0.78 }, // G7 (V7)
      { midis: [60, 64, 67, 72], startMs: 720, durationSec: 1.1, velocity: 0.82 }, // C (I)
    ]);

  const playPlagal = () =>
    void playDemo([
      { midis: [53, 57, 60, 65], startMs: 0, durationSec: 0.75, velocity: 0.74 }, // F (IV)
      { midis: [60, 64, 67], startMs: 780, durationSec: 1.1, velocity: 0.78 }, // C (I)
    ]);

  const playHalf = () =>
    void playDemo([
      { midis: [60, 64, 67], startMs: 0, durationSec: 0.55, velocity: 0.74 }, // C (I)
      { midis: [53, 57, 60], startMs: 580, durationSec: 0.55, velocity: 0.74 }, // F (IV)
      { midis: [55, 59, 62], startMs: 1160, durationSec: 1.0, velocity: 0.8 }, // G (V — open!)
    ]);

  const playDeceptive = () =>
    void playDemo([
      { midis: [55, 59, 62, 65], startMs: 0, durationSec: 0.7, velocity: 0.78 }, // G7 (V7)
      { midis: [57, 60, 64, 69], startMs: 740, durationSec: 1.15, velocity: 0.76 }, // Am (vi!)
    ]);

  const playModulation = () =>
    void playDemo([
      // C Major (I -> V7 -> I) then pivot A7 -> D Major!
      { midis: [60, 64, 67], startMs: 0, durationSec: 0.45, velocity: 0.72 },
      { midis: [55, 59, 62, 65], startMs: 480, durationSec: 0.45, velocity: 0.74 },
      { midis: [60, 64, 67], startMs: 960, durationSec: 0.55, velocity: 0.76 },
      { midis: [57, 61, 64, 67], startMs: 1620, durationSec: 0.55, velocity: 0.82 }, // A7
      { midis: [62, 66, 69, 74], startMs: 2220, durationSec: 1.1, velocity: 0.88 }, // D Major!
    ]);

  const playRelativeVsParallel = (kind: 'c-maj' | 'a-min' | 'c-min') => {
    const scales: Record<typeof kind, number[]> = {
      'c-maj': [60, 62, 64, 65, 67, 69, 71, 72],
      'a-min': [57, 59, 60, 62, 64, 65, 67, 69],
      'c-min': [60, 62, 63, 65, 67, 68, 70, 72],
    };
    void playDemo(
      scales[kind].map((m, i) => ({
        midis: [m],
        startMs: i * 210,
        durationSec: i === 7 ? 0.7 : 0.2,
        velocity: 0.76,
      }))
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="text-xs font-bold uppercase tracking-wider text-fuchsia-400">
          Chapter 5 · Expression &amp; Roadmaps
        </div>
        <h2 className="mt-1 text-xl font-bold text-zinc-50">
          13. Sheet-Music Roadmaps, Cadences &amp; Key Motion
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-300">
          Real sheet music uses compact <strong className="text-zinc-100">roadmap signs</strong> to
          avoid reprinting repeated sections, and tonal music relies on{' '}
          <strong className="text-emerald-300">cadences</strong> (musical punctuation) to create
          tension, surprise, and resolution.
        </p>
      </div>

      {/* Section 1: Sheet-Music Roadmaps */}
      <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div>
          <h3 className="text-base font-bold text-indigo-300">
            1. Navigating Repeats &amp; Roadmaps
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Follow these signs like highway exit ramps on a score:
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              sym: '𝄆 ··· 𝄇',
              name: 'Repeat Signs',
              desc: 'When you hit 𝄇, loop back to 𝄆 (or to bar 1 if there is no opening 𝄆).',
            },
            {
              sym: '⌈1. ⌉  ⌈2. ⌉',
              name: '1st & 2nd Endings',
              desc: 'Volta brackets: play 1st ending & repeat; on pass 2, skip 1st and take 2nd.',
            },
            {
              sym: 'D.C.',
              name: 'Da Capo ("from the head")',
              desc: 'Jump all the way back to Measure 1.',
            },
            {
              sym: 'D.S. 𝄋',
              name: 'Dal Segno ("from the sign")',
              desc: 'Jump back to the ornate Segno sign (𝄋) rather than bar 1.',
            },
            {
              sym: 'Fine',
              name: 'Fine ("FEE-nay")',
              desc: 'The true finish line — ignore on pass 1, stop here after a D.C. or D.S. jump.',
            },
            {
              sym: '𝄌 Coda',
              name: 'Coda ("tail")',
              desc: 'Separate outro section. On pass 2, "To Coda 𝄌" leaps straight to 𝄌.',
            },
            {
              sym: '𝄐',
              name: 'Fermata ("bird’s eye")',
              desc: 'Hold the note or rest longer than written at your own expressive pace.',
            },
            {
              sym: 'Tacet',
              name: 'Tacet ("it is silent")',
              desc: 'In band/orchestra scores: sit out silently for the entire movement/section.',
            },
          ].map((item) => (
            <div key={item.name} className="rounded-xl border border-zinc-800 bg-zinc-950/75 p-3">
              <div className="font-serif text-lg font-extrabold text-indigo-300">{item.sym}</div>
              <div className="mt-0.5 text-xs font-bold text-zinc-100">{item.name}</div>
              <p className="mt-1 text-[11px] leading-snug text-zinc-400">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Visual Roadmap Walkthroughs */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/8 p-3.5">
            <div className="text-xs font-bold text-indigo-200">
              Example A: <span className="font-mono">D.C. al Fine</span> (Classic A–B–A Form)
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-xs">
              <span className="rounded-md bg-zinc-900 px-2 py-1 text-zinc-100">Bar 1 (Start)</span>
              <span className="text-zinc-500">→</span>
              <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-emerald-200">
                Section A · Fine
              </span>
              <span className="text-zinc-500">→</span>
              <span className="rounded-md bg-zinc-900 px-2 py-1 text-zinc-200">
                Section B · D.C. al Fine
              </span>
            </div>
            <p className="mt-2 text-[11px] text-zinc-300">
              Play order: <strong>A → B → jump back to Bar 1 → A → STOP at Fine!</strong>
            </p>
          </div>

          <div className="rounded-xl border border-fuchsia-500/25 bg-fuchsia-500/8 p-3.5">
            <div className="text-xs font-bold text-fuchsia-200">
              Example B: <span className="font-mono">D.S. al Coda</span> (Pop / Jazz Chart)
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-xs">
              <span className="rounded-md bg-zinc-900 px-2 py-1 text-zinc-400">Intro</span>
              <span className="text-zinc-500">→</span>
              <span className="rounded-md border border-sky-500/40 bg-sky-500/15 px-2 py-1 text-sky-200">
                𝄋 Verse → To Coda 𝄌
              </span>
              <span className="text-zinc-500">→</span>
              <span className="rounded-md bg-zinc-900 px-2 py-1 text-zinc-200">
                Bridge · D.S. al Coda
              </span>
              <span className="text-zinc-500">→</span>
              <span className="rounded-md border border-fuchsia-500/40 bg-fuchsia-500/15 px-2 py-1 text-fuchsia-200">
                𝄌 Coda Outro
              </span>
            </div>
            <p className="mt-2 text-[11px] text-zinc-300">
              Play order: <strong>Intro → Verse → Bridge → jump to 𝄋 → Verse → leap to 𝄌 Coda!</strong>
            </p>
          </div>
        </div>

        {/* Meter & Rhythm Quick Extras */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              sym: '𝄴 (Common Time)',
              desc: 'Shorthand for 4/4 (four quarter-note beats per measure).',
            },
            {
              sym: '𝄵 (Cut Time)',
              desc: 'Alla breve — shorthand for 2/2 (two brisk half-note beats per bar).',
            },
            {
              sym: 'Anacrusis (Pickup)',
              desc: 'An incomplete opening bar before the first full beat 1 ("Happy Birth-day").',
            },
            {
              sym: 'Syncopation',
              desc: 'Accenting off-beats ("ands") or tying across strong beats for groove.',
            },
          ].map((r) => (
            <div key={r.sym} className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
              <div className="text-xs font-bold text-amber-300">{r.sym}</div>
              <p className="mt-1 text-[11px] text-zinc-400">{r.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Harmonic Roles & Cadences */}
      <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div>
          <h3 className="text-base font-bold text-indigo-300">
            2. Functional Harmony &amp; Cadences (Musical Punctuation)
          </h3>
          <p className="mt-0.5 text-xs text-zinc-400">
            Every chord in a key has a gravity role—and <strong className="text-zinc-100">cadences</strong>{' '}
            are the two-chord endings that feel like periods, commas, or plot twists. Click to hear
            each cadence in C Major:
          </p>
        </div>

        {/* Functional Roles Strip */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-3">
            <div className="text-xs font-bold text-emerald-300">Tonic (I / i) · Degree 1</div>
            <p className="mt-1 text-[11px] text-zinc-300">
              Musical "home base" — stable, grounded, completely resolved.
            </p>
          </div>
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/8 p-3">
            <div className="text-xs font-bold text-sky-300">Subdominant (IV / iv) · Degree 4</div>
            <p className="mt-1 text-[11px] text-zinc-300">
              Warm lift away from home; smoothly prepares the Dominant.
            </p>
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-3">
            <div className="text-xs font-bold text-amber-300">Dominant (V / V7) · Degree 5</div>
            <p className="mt-1 text-[11px] text-zinc-300">
              High tension pulling magnetically back home to the Tonic (I).
            </p>
          </div>
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/8 p-3">
            <div className="text-xs font-bold text-rose-300">Leading Tone · Degree 7</div>
            <p className="mt-1 text-[11px] text-zinc-300">
              Just 1 half step below Tonic (<Note>B</Note> → <Note>C</Note>); begs to step up home!
            </p>
          </div>
        </div>

        {/* 4 Interactive Cadence Buttons */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={playAuthentic}
            className="flex flex-col gap-1 rounded-xl border border-emerald-500/35 bg-zinc-950/80 p-3.5 text-left transition hover:border-emerald-400"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-base font-extrabold text-emerald-300">V → I</span>
              <Volume2 className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-xs font-bold text-zinc-100">Authentic Cadence</div>
            <p className="text-[11px] text-zinc-400">
              <Note>G7</Note> → <Note>C</Note>. The strongest, definitive musical "period."
            </p>
          </button>

          <button
            type="button"
            onClick={playPlagal}
            className="flex flex-col gap-1 rounded-xl border border-sky-500/35 bg-zinc-950/80 p-3.5 text-left transition hover:border-sky-400"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-base font-extrabold text-sky-300">IV → I</span>
              <Volume2 className="h-4 w-4 text-sky-400" />
            </div>
            <div className="text-xs font-bold text-zinc-100">Plagal ("Amen") Cadence</div>
            <p className="text-[11px] text-zinc-400">
              <Note>F</Note> → <Note>C</Note>. Warm, gentle hymn/rock resolution.
            </p>
          </button>

          <button
            type="button"
            onClick={playHalf}
            className="flex flex-col gap-1 rounded-xl border border-amber-500/35 bg-zinc-950/80 p-3.5 text-left transition hover:border-amber-400"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-base font-extrabold text-amber-300">··· → V</span>
              <Volume2 className="h-4 w-4 text-amber-400" />
            </div>
            <div className="text-xs font-bold text-zinc-100">Half Cadence</div>
            <p className="text-[11px] text-zinc-400">
              Pauses on <Note>G</Note> (V) — an open musical "comma" that wants to keep going.
            </p>
          </button>

          <button
            type="button"
            onClick={playDeceptive}
            className="flex flex-col gap-1 rounded-xl border border-violet-500/35 bg-zinc-950/80 p-3.5 text-left transition hover:border-violet-400"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-base font-extrabold text-violet-300">V → vi</span>
              <Volume2 className="h-4 w-4 text-violet-400" />
            </div>
            <div className="text-xs font-bold text-zinc-100">Deceptive Cadence</div>
            <p className="text-[11px] text-zinc-400">
              <Note>G7</Note> → <Note>Am</Note>. Expects <Note>C</Note>, twists to bittersweet minor!
            </p>
          </button>
        </div>
      </section>

      {/* Section 3: Key Relationships & Harmony Terms */}
      <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <h3 className="text-base font-bold text-indigo-300">
          3. Essential Harmony Distinctions
        </h3>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            <div className="text-xs font-bold text-zinc-100">
              Relative Minor vs. Parallel Minor
            </div>
            <p className="text-xs leading-relaxed text-zinc-300">
              • <strong className="text-emerald-300">Relative Minor</strong> shares the{' '}
              <strong>exact same key signature &amp; notes</strong> (e.g. <Note>C</Note> Major &amp;{' '}
              <Note>A</Note> Minor both have 0♯/0♭).
              <br />• <strong className="text-amber-300">Parallel Minor</strong> starts on the{' '}
              <strong>exact same home note</strong> with a different key signature (e.g.{' '}
              <Note>C</Note> Major vs. <Note>C</Note> Minor with <Note>E♭</Note>, <Note>A♭</Note>,{' '}
              <Note>B♭</Note>).
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => playRelativeVsParallel('c-maj')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:border-indigo-400"
              >
                <Volume2 className="h-3.5 w-3.5 text-indigo-400" />
                Hear C Major
              </button>
              <button
                type="button"
                onClick={() => playRelativeVsParallel('a-min')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Relative: A Minor
              </button>
              <button
                type="button"
                onClick={() => playRelativeVsParallel('c-min')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-500/20"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Parallel: C Minor
              </button>
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            <div className="text-xs font-bold text-zinc-100">
              Modulation vs. Transposition · Diatonic vs. Chromatic
            </div>
            <p className="text-xs leading-relaxed text-zinc-300">
              • <strong className="text-fuchsia-300">Modulation</strong> changes key{' '}
              <strong>mid-song</strong> (like a dramatic key lift into a final chorus).{' '}
              <strong className="text-sky-300">Transposition</strong> moves an{' '}
              <strong>entire piece</strong> into a new key (e.g., to fit a singer’s range).
              <br />• <strong className="text-zinc-100">Diatonic</strong> = strictly inside the
              current scale; <strong className="text-zinc-100">Chromatic</strong> = borrowing
              outside half-step notes for color and tension.
            </p>
            <button
              type="button"
              onClick={playModulation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-500/35 bg-fuchsia-500/10 px-3 py-1.5 text-xs font-semibold text-fuchsia-200 transition hover:bg-fuchsia-500/20"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Hear Key Modulation (<Note>C</Note> Major → <Note>D</Note> Major lift!)
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
