import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Music2,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Target,
} from 'lucide-react';
import { MultiMeasureStaff } from '../components/MultiMeasureStaff';
import type { PianoInputHandle } from '../components/StudyCard';
import { VirtualPiano } from '../components/VirtualPiano';
import { pianoAudio } from '../engine/audio';
import {
  generateSightReadingPiece,
  type SightReadingLevel,
  type SightReadingPiece,
} from '../engine/sightReadingGenerator';

export interface SightReadingSandboxProps {
  piano: PianoInputHandle;
  isActive: boolean;
}

const LEVEL_SPECS: ReadonlyArray<{
  level: SightReadingLevel;
  label: string;
  sub: string;
}> = [
  { level: 1, label: 'Lv.1 · 5-Finger', sub: 'C4–G4 · Quarters & Halves' },
  { level: 2, label: 'Lv.2 · Rhythm', sub: 'Full Clef · Eighths, Dots & Rests' },
  { level: 3, label: 'Lv.3 · Key Sigs', sub: 'G, F, D, Bb Major' },
  { level: 4, label: 'Lv.4 · Grand Staff', sub: 'Melody + Bass Accompaniment' },
];

export function SightReadingSandbox({ piano, isActive }: SightReadingSandboxProps) {
  const [level, setLevel] = useState<SightReadingLevel>(1);
  const [clefPref, setClefPref] = useState<'treble' | 'bass'>('treble');
  const [keyPref, setKeyPref] = useState<'random' | 'C' | 'G' | 'F' | 'D' | 'Bb'>('random');
  const [bpm, setBpm] = useState(84);

  const [waitMode, setWaitMode] = useState(true);
  const [showPiano, setShowPiano] = useState(true);
  const [isPlayingRefAudio, setIsPlayingRefAudio] = useState(false);
  const [playbackCursorStep, setPlaybackCursorStep] = useState<number | null>(null);

  const [piece, setPiece] = useState<SightReadingPiece>(() =>
    generateSightReadingPiece({ level: 1, clefPreference: 'treble', keyPreference: 'random' })
  );
  const [cursorIndex, setCursorIndex] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);

  const stepReadyAtRef = useRef<number>(Date.now());
  const playbackTimersRef = useRef<number[]>([]);

  const stopReferenceAudio = useCallback(() => {
    for (const id of playbackTimersRef.current) {
      window.clearTimeout(id);
    }
    playbackTimersRef.current = [];
    pianoAudio.stopScheduledPlayback();
    setIsPlayingRefAudio(false);
    setPlaybackCursorStep(null);
  }, []);

  const createNewPiece = useCallback(
    (
      nextLevel: SightReadingLevel = level,
      nextClef: 'treble' | 'bass' = clefPref,
      nextKey: 'random' | 'C' | 'G' | 'F' | 'D' | 'Bb' = keyPref
    ) => {
      stopReferenceAudio();
      const next = generateSightReadingPiece({
        level: nextLevel,
        clefPreference: nextClef,
        keyPreference: nextKey,
      });
      setPiece(next);
      setCursorIndex(0);
      setCompletedCount(0);
      stepReadyAtRef.current = Date.now();
      piano.clearInputStateOnly();

      // Auto-position piano range comfortably for Bass vs Treble
      if (next.clef === 'bass') {
        piano.setOctaveShift(-1); // C2–E4
      } else {
        piano.setOctaveShift(0); // C3–E5
      }
    },
    [clefPref, keyPref, level, piano, stopReferenceAudio]
  );

  const restartPiece = useCallback(() => {
    stopReferenceAudio();
    setCursorIndex(0);
    setCompletedCount(0);
    stepReadyAtRef.current = Date.now();
    piano.clearInputStateOnly();
  }, [piano, stopReferenceAudio]);

  // Stop reference playback when leaving tab
  useEffect(() => {
    if (!isActive) {
      stopReferenceAudio();
    }
  }, [isActive, stopReferenceAudio]);

  useEffect(() => {
    return () => {
      stopReferenceAudio();
    };
  }, [stopReferenceAudio]);

  const handlePlayReference = async () => {
    if (isPlayingRefAudio) {
      stopReferenceAudio();
      return;
    }

    await pianoAudio.unlock();
    stopReferenceAudio();
    setIsPlayingRefAudio(true);

    const secPerBeat = 60 / bpm;
    let maxEndMs = 0;

    for (const ev of piece.audioTimeline) {
      const startMs = Math.round(ev.startBeat * secPerBeat * 1000);
      const durSec = Math.max(0.14, ev.beats * secPerBeat * 0.92);
      const endMs = startMs + Math.round(ev.beats * secPerBeat * 1000);
      if (endMs > maxEndMs) maxEndMs = endMs;

      const timerId = window.setTimeout(() => {
        if (ev.stepIndex !== null) {
          setPlaybackCursorStep(ev.stepIndex);
        }
        if (ev.midis.length > 0) {
          // Trigger via low-level noteOn/chord without cancelling our own timeline
          for (const midi of ev.midis) {
            pianoAudio.noteOn(midi, 0.78);
            const relId = window.setTimeout(() => pianoAudio.noteOff(midi), Math.round(durSec * 1000));
            playbackTimersRef.current.push(relId);
          }
        }
      }, startMs);
      playbackTimersRef.current.push(timerId);
    }

    const doneTimer = window.setTimeout(() => {
      setIsPlayingRefAudio(false);
      setPlaybackCursorStep(null);
    }, maxEndMs + 250);
    playbackTimersRef.current.push(doneTimer);
  };

  const isPieceComplete = waitMode && completedCount >= piece.playableSteps.length;

  // Wait-Mode pitch cursor: advances smoothly when the user plays the highlighted note (ignores speed/timing!)
  useEffect(() => {
    if (!isActive || !waitMode || isPlayingRefAudio || isPieceComplete) return;

    const currentStep = piece.playableSteps[cursorIndex];
    if (!currentStep) return;

    const lastEv = piano.lastEvent;
    if (!lastEv || lastEv.timestamp <= stepReadyAtRef.current) return;

    // Match the awaited melody pitch (exact MIDI or pitch-class on Grand Staff/compact controllers)
    const activeMidis = piano.activeNoteTheory.sortedMidis;
    if (activeMidis.length === 0) return;

    const targetMidi = currentStep.midis[0];
    if (targetMidi === undefined) return;

    const matched =
      activeMidis.includes(targetMidi) ||
      (piece.clef === 'grand' && activeMidis.some((m) => m % 12 === targetMidi % 12));

    if (matched) {
      stepReadyAtRef.current = Date.now();
      setCompletedCount((c) => c + 1);
      setCursorIndex((i) => i + 1);
      piano.clearInputStateOnly();
    }
  }, [
    cursorIndex,
    isActive,
    isPieceComplete,
    isPlayingRefAudio,
    piano,
    piano.activeNoteTheory.sortedMidis,
    piano.lastEvent,
    piece.clef,
    piece.playableSteps,
    waitMode,
  ]);

  // Enter generates a new piece once you complete the current one
  useEffect(() => {
    if (!isActive || !isPieceComplete) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' && !e.repeat) {
        e.preventDefault();
        createNewPiece();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createNewPiece, isActive, isPieceComplete]);

  const activeVisualStep = isPlayingRefAudio
    ? playbackCursorStep
    : waitMode && !isPieceComplete
      ? cursorIndex
      : null;

  const showCursorColors = isPlayingRefAudio || waitMode;
  const completedVisualCount = isPlayingRefAudio ? 0 : completedCount;

  return (
    <div className="flex flex-col gap-2.5">
      {/* Level & Options Toolbar */}
      <section className="space-y-2 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <div className="flex items-center gap-1.5 text-sm font-bold text-zinc-100">
              <Music2 className="h-4 w-4 text-indigo-400" />
              Sight-Reading Sandbox
            </div>
            <p className="hidden text-xs text-zinc-400 md:block">
              Fresh 4-bar sheet music at your own pace—no timers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setWaitMode((w) => !w)}
              title="When ON, highlights the next note and waits patiently until you play it (ignores timing/speed)"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                waitMode
                  ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-200'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Target className="h-3.5 w-3.5" />
              Wait-Mode {waitMode ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => setShowPiano((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
            >
              {showPiano ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPiano ? 'Hide Piano' : 'Show Piano'}
            </button>
          </div>
        </div>

        {/* 4 Difficulty Level Cards */}
        <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
          {LEVEL_SPECS.map((spec) => {
            const active = level === spec.level;
            return (
              <button
                key={spec.level}
                type="button"
                onClick={() => {
                  setLevel(spec.level);
                  const nextKey = spec.level <= 2 ? 'random' : keyPref;
                  if (spec.level <= 2) setKeyPref('random');
                  createNewPiece(spec.level, clefPref, nextKey);
                }}
                className={`flex flex-col rounded-xl border px-3 py-1.5 text-left transition ${
                  active
                    ? 'border-indigo-500/60 bg-indigo-500/15 text-indigo-100'
                    : 'border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <span className="text-xs font-bold leading-tight">{spec.label}</span>
                <span className="text-[11px] leading-tight text-zinc-400">{spec.sub}</span>
              </button>
            );
          })}
        </div>

        {/* Sub-options & Playback Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-2">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Clef selector for Lv.2 and Lv.3 */}
            {(level === 2 || level === 3) && (
              <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
                {(['treble', 'bass'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setClefPref(c);
                      createNewPiece(level, c, keyPref);
                    }}
                    className={`rounded-md px-2.5 py-1 font-medium capitalize transition ${
                      clefPref === c
                        ? 'bg-indigo-500 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {c} Clef
                  </button>
                ))}
              </div>
            )}

            {/* Key selector for Lv.3 and Lv.4 */}
            {(level === 3 || level === 4) && (
              <select
                aria-label="Key Signature"
                value={keyPref}
                onChange={(e) => {
                  const nextKey = e.target.value as typeof keyPref;
                  setKeyPref(nextKey);
                  createNewPiece(level, clefPref, nextKey);
                }}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-200 focus:border-indigo-500 focus:outline-none"
              >
                <option value="random">Random Key</option>
                {level === 4 && <option value="C">C Major</option>}
                <option value="G">G Major (1♯)</option>
                <option value="F">F Major (1♭)</option>
                {level === 3 && <option value="D">D Major (2♯)</option>}
                {level === 3 && <option value="Bb">Bb Major (2♭)</option>}
              </select>
            )}

            <span className="rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-1 font-mono text-[11px] text-zinc-300">
              {piece.keyLabel} · {piece.timeSignature}
            </span>

            {waitMode && (
              <span className="font-mono text-xs text-zinc-400">
                {completedCount} / {piece.playableSteps.length} notes
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* BPM Slider */}
            <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-400">
              <span className="font-mono">{bpm} BPM</span>
              <input
                type="range"
                aria-label="Playback Tempo BPM"
                min={60}
                max={130}
                step={5}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className="h-1 w-20 cursor-pointer appearance-none rounded bg-zinc-800 accent-indigo-500"
              />
            </label>

            <button
              type="button"
              onClick={() => void handlePlayReference()}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                isPlayingRefAudio
                  ? 'border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
              }`}
            >
              {isPlayingRefAudio ? (
                <>
                  <Square className="h-3 w-3 fill-current" />
                  Stop Reference
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 fill-current" />
                  Hear Piece
                </>
              )}
            </button>

            {waitMode && completedCount > 0 && (
              <button
                type="button"
                onClick={restartPiece}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restart
              </button>
            )}

            <button
              type="button"
              onClick={() => createNewPiece()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-400"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              New Piece
            </button>
          </div>
        </div>
      </section>

      {/* Multi-Measure VexFlow Sheet Music Canvas */}
      <MultiMeasureStaff
        piece={piece}
        activeStepIndex={activeVisualStep}
        completedStepCount={completedVisualCount}
        showCursorColors={showCursorColors}
      />

      {/* Completion Banner (Wait-Mode) */}
      {isPieceComplete && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-200 sm:text-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              Nice sight-reading! Completed all {piece.playableSteps.length} notes in {piece.keyLabel}.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={restartPiece}
              className="rounded-lg border border-emerald-500/35 bg-zinc-950 px-2.5 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/15"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={() => createNewPiece()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
            >
              Next Piece
              <kbd className="rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10px]">Enter</kbd>
            </button>
          </div>
        </div>
      )}

      {/* Optional Virtual Piano */}
      {showPiano && (
        <VirtualPiano
          baseMidi={piano.baseMidi}
          octaveShift={piano.octaveShift}
          heldNotes={piano.heldNotes}
          latchedNotes={piano.latchedNotes}
          sustainedNotes={piano.sustainedNotes}
          compact={true}
          showQwertyLabels={true}
          showAllNoteNames={false}
          onPointerNoteOn={piano.pointerNoteOn}
          onPointerNoteOff={piano.pointerNoteOff}
        />
      )}
    </div>
  );
}
