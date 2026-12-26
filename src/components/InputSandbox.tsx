import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Keyboard,
  Layers,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Midi } from 'tonal';
import { pianoAudio } from '../engine/audio';
import { MAX_OCTAVE_SHIFT, MIN_OCTAVE_SHIFT } from '../engine/qwerty';
import type { PianoInputHandle } from './StudyCard';
import { VirtualPiano } from './VirtualPiano';

export interface InputSandboxProps {
  piano: PianoInputHandle;
}

export function InputSandbox({ piano }: InputSandboxProps) {
  const {
    octaveShift,
    shiftOctave,
    baseMidi,
    heldNotes,
    sustainedNotes,
    latchedNotes,
    sustainEngaged,
    latchMode,
    setLatchMode,
    clearLatchedNotes,
    playLatchedChord,
    pointerNoteOn,
    pointerNoteOff,
    activeNoteTheory,
    lastEvent,
    unlockAudio,
    timbre,
    setTimbre,
    samplerState,
    volumeDb,
    setVolumeDb,
    muted,
    setMuted,
    midiError,
  } = piano;

  const [showQwertyLabels, setShowQwertyLabels] = useState(true);
  const [showAllNoteNames, setShowAllNoteNames] = useState(false);

  const rangeStartName = Midi.midiToNoteName(baseMidi, { sharps: true });
  const rangeEndName = Midi.midiToNoteName(Math.min(127, baseMidi + 28), { sharps: true });

  const playDemoCMajor = async () => {
    await unlockAudio();
    pianoAudio.playChord([60, 64, 67], '2n', 0.78);
  };

  const playDemoTwoFiveOne = async () => {
    await unlockAudio();
    pianoAudio.playRhythmEvents(
      [
        { midis: [62, 65, 69, 72], beats: 1 },
        { midis: [59, 65, 67, 71], beats: 1 },
        { midis: [60, 64, 67, 71], beats: 2 },
      ],
      96
    );
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Optional MIDI Warning Banner */}
      {midiError && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          {midiError}
        </div>
      )}

      {/* Live Music Theory Readout Stage */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Active Chord / Interval / Note Analyzer */}
        <div className="flex flex-col justify-between rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5 lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-zinc-400">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                Live Pitch &amp; Chord Analyzer
              </div>

              <div className="mt-3 flex min-h-12 flex-wrap items-baseline gap-3">
                {activeNoteTheory.sortedMidis.length === 0 ? (
                  <span className="text-xl font-medium text-zinc-500">
                    Press any key on your keyboard or MIDI controller…
                  </span>
                ) : activeNoteTheory.detectedChords.length > 0 ? (
                  <>
                    <span className="text-3xl font-bold tracking-tight text-indigo-300">
                      {activeNoteTheory.detectedChords[0]}
                    </span>
                    {activeNoteTheory.detectedChords.length > 1 && (
                      <span className="text-xs text-zinc-400">
                        Also: {activeNoteTheory.detectedChords.slice(1, 4).join(' · ')}
                      </span>
                    )}
                  </>
                ) : activeNoteTheory.intervalLabel ? (
                  <span className="text-2xl font-bold tracking-tight text-indigo-300">
                    {activeNoteTheory.intervalLabel}
                  </span>
                ) : (
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl font-bold tracking-tight text-zinc-50">
                      {activeNoteTheory.noteNames[0]}
                    </span>
                    {activeNoteTheory.singleNoteFrequencyHz && (
                      <span className="font-mono text-sm text-zinc-400">
                        {activeNoteTheory.singleNoteFrequencyHz} Hz · MIDI{' '}
                        {activeNoteTheory.sortedMidis[0]}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Audio Preview Actions */}
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void playDemoCMajor()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-800/80 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-indigo-500/50 hover:bg-zinc-800"
              >
                <Play className="h-3 w-3 fill-current text-indigo-400" />
                C Maj
              </button>
              <button
                type="button"
                onClick={() => void playDemoTwoFiveOne()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-800/80 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-indigo-500/50 hover:bg-zinc-800"
              >
                <Play className="h-3 w-3 fill-current text-indigo-400" />
                ii–V–I
              </button>
            </div>
          </div>

          {/* Sounding / Latched Note Chips */}
          <div className="mt-4 flex min-h-8 flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-3">
            <span className="text-xs text-zinc-500">Active Notes:</span>
            {activeNoteTheory.sortedMidis.length === 0 ? (
              <span className="text-xs text-zinc-600">None</span>
            ) : (
              activeNoteTheory.sortedMidis.map((midi, idx) => {
                const isLatched = latchedNotes.has(midi);
                return (
                  <span
                    key={midi}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-xs font-medium ${
                      isLatched
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200'
                    }`}
                  >
                    <span>{activeNoteTheory.noteNames[idx]}</span>
                    <span className="text-[10px] opacity-70">#{midi}</span>
                  </span>
                );
              })
            )}
          </div>
        </div>

        {/* Input Telemetry & Audio Quick Settings */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                Piano &amp; Sound
              </span>
              <button
                type="button"
                onClick={() => setMuted(!muted)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-zinc-300 transition hover:bg-zinc-800"
              >
                {muted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                    Muted
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-indigo-400" />
                    {volumeDb} dB
                  </>
                )}
              </button>
            </div>

            {/* Timbre Switcher */}
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-950 p-1 ring-1 ring-zinc-800">
              <button
                type="button"
                onClick={() => setTimbre('grand-piano')}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition ${
                  timbre === 'grand-piano'
                    ? 'bg-indigo-500 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Grand{timbre === 'grand-piano' && samplerState === 'loading' ? '…' : ''}
              </button>
              <button
                type="button"
                onClick={() => setTimbre('warm-piano')}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition ${
                  timbre === 'warm-piano'
                    ? 'bg-indigo-500 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Warm Synth
              </button>
              <button
                type="button"
                onClick={() => setTimbre('electric-piano')}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition ${
                  timbre === 'electric-piano'
                    ? 'bg-indigo-500 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Electric
              </button>
            </div>

            {/* Volume Slider */}
            <input
              type="range"
              aria-label="Master Volume"
              min={-30}
              max={0}
              step={1}
              value={volumeDb}
              onChange={(e) => {
                if (muted) setMuted(false);
                setVolumeDb(Number(e.target.value));
              }}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-zinc-800 accent-indigo-500"
            />
          </div>

          {/* Last Input Event Diagnostics */}
          <div className="flex items-center justify-between border-t border-zinc-800/80 pt-3 text-xs">
            <span className="text-zinc-500">Last Event</span>
            {lastEvent ? (
              <span className="font-mono text-zinc-300">
                <span className="uppercase text-indigo-400">{lastEvent.source}</span> ·{' '}
                {lastEvent.noteName} · vel {Math.round(lastEvent.velocity * 127)}
              </span>
            ) : (
              <span className="text-zinc-600">Waiting for input…</span>
            )}
          </div>
        </div>
      </section>

      {/* Piano Controls Toolbar */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-4 py-2.5">
        {/* Octave Shift */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-zinc-400">Range</span>
          <div className="inline-flex items-center rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
            <button
              type="button"
              disabled={octaveShift <= MIN_OCTAVE_SHIFT}
              onClick={() => shiftOctave(-1)}
              title="Octave Down ([ or ←)"
              className="rounded-md p-1 text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-20 px-2 text-center font-mono text-xs font-semibold text-zinc-100">
              {rangeStartName}–{rangeEndName}
            </span>
            <button
              type="button"
              disabled={octaveShift >= MAX_OCTAVE_SHIFT}
              onClick={() => shiftOctave(1)}
              title="Octave Up (] or →)"
              className="rounded-md p-1 text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* QWERTY Latch Mode */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLatchMode(!latchMode)}
            title="Toggle Chord Latch Mode (Tab) — build 3–4 note chords one key at a time on laptops with key rollover"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              latchMode
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Chord Latch {latchMode ? 'ON' : 'OFF'}
            <kbd className="ml-1 rounded bg-zinc-800/90 px-1 py-0.5 font-mono text-[10px] text-zinc-400">
              Tab
            </kbd>
          </button>

          {latchMode && (
            <>
              <button
                type="button"
                disabled={latchedNotes.size === 0}
                onClick={playLatchedChord}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-40"
              >
                <Play className="h-3 w-3 fill-current" />
                Hear ({latchedNotes.size})
              </button>
              <button
                type="button"
                disabled={latchedNotes.size === 0}
                onClick={clearLatchedNotes}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-40"
              >
                <Eraser className="h-3 w-3" />
                Clear
              </button>
            </>
          )}

          {/* Sustain Indicator */}
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
              sustainEngaged
                ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300'
                : 'border-zinc-800/70 bg-zinc-950/60 text-zinc-500'
            }`}
          >
            Sustain {sustainEngaged ? 'ON' : 'OFF'}
          </span>
        </div>

        {/* Label Visibility Toggles */}
        <div className="flex items-center gap-3 text-xs text-zinc-300">
          <label className="inline-flex cursor-pointer items-center gap-1.5 select-none">
            <input
              type="checkbox"
              checked={showQwertyLabels}
              onChange={(e) => setShowQwertyLabels(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
            />
            QWERTY Hints
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5 select-none">
            <input
              type="checkbox"
              checked={showAllNoteNames}
              onChange={(e) => setShowAllNoteNames(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
            />
            All Note Names
          </label>
        </div>
      </section>

      {/* Interactive Virtual Piano */}
      <VirtualPiano
        baseMidi={baseMidi}
        octaveShift={octaveShift}
        heldNotes={heldNotes}
        latchedNotes={latchedNotes}
        sustainedNotes={sustainedNotes}
        showQwertyLabels={showQwertyLabels}
        showAllNoteNames={showAllNoteNames}
        onPointerNoteOn={pointerNoteOn}
        onPointerNoteOff={pointerNoteOff}
      />

      {/* FL-Studio Keyboard Legend */}
      <footer className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800/70 bg-zinc-900/30 px-4 py-3 text-xs text-zinc-400">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 font-medium text-zinc-300">
            <Keyboard className="h-3.5 w-3.5 text-indigo-400" />
            FL-Studio Mapping
          </span>
          <span>
            Lower ({rangeStartName}–{Midi.midiToNoteName(baseMidi + 11, { sharps: true })}):{' '}
            <code className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-zinc-200">
              Z S X D C V G B H N J M
            </code>
          </span>
          <span>
            Upper ({Midi.midiToNoteName(baseMidi + 12, { sharps: true })}–{rangeEndName}):{' '}
            <code className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-zinc-200">
              Q 2 W 3 E R 5 T 6 Y 7 U I 9 O 0 P
            </code>
          </span>
        </div>
        <div className="flex items-center gap-3 text-zinc-500">
          <span>
            Octave:{' '}
            <kbd className="rounded bg-zinc-800 px-1 py-0.5 font-mono text-zinc-300">[</kbd>{' '}
            <kbd className="rounded bg-zinc-800 px-1 py-0.5 font-mono text-zinc-300">]</kbd>
          </span>
          <span>
            Latch Clear:{' '}
            <kbd className="rounded bg-zinc-800 px-1 py-0.5 font-mono text-zinc-300">Esc</kbd>
          </span>
        </div>
      </footer>
    </div>
  );
}
