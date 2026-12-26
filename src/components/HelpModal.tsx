import { useEffect } from 'react';
import { HelpCircle, Keyboard, X } from 'lucide-react';

export interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export function HelpModal({ open, onClose }: HelpModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl shadow-black/80"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 ring-1 ring-indigo-500/30">
              <HelpCircle className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <h2 id="help-modal-title" className="text-base font-bold text-zinc-50">
                How to Play, Controls &amp; Shortcuts
              </h2>
              <p className="text-xs text-zinc-400">
                Flashcards, FSRS spaced repetition, MIDI, and FL-Studio QWERTY bindings
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close help modal"
            className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="mt-5 space-y-5">
          {/* How FSRS & Dashboard Work */}
          <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/55 p-4">
            <h3 className="text-sm font-bold text-zinc-100">How Studying Works</h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-zinc-300">
              <li>
                <strong className="text-indigo-300">1. Pick Learning Topics:</strong> On the{' '}
                <strong>Dashboard</strong>, toggle whichever topics you want to mix together, then
                click <strong>Start Study Session</strong>.
              </li>
              <li>
                <strong className="text-emerald-300">2. Rate Your Recall (FSRS):</strong> After
                answering each card, rate how easily you remembered it (
                <strong>1 Again · 2 Hard · 3 Good · 4 Easy</strong>). Missed cards come back right
                away in the same session; mastered cards wait days or weeks.
              </li>
              <li>
                <strong className="text-amber-300">3. Advance +1 Day:</strong> Want to keep
                practicing tomorrow&apos;s due reviews right now without waiting for the clock? Use{' '}
                <strong>Advance +1 Day</strong> on the Dashboard.
              </li>
            </ul>
          </div>

          {/* Controls Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* QWERTY & MIDI */}
            <div className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/60 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-zinc-100">
                <Keyboard className="h-4 w-4 text-indigo-400" />
                FL-Studio QWERTY Piano &amp; MIDI
              </div>
              <div className="space-y-2.5 text-xs text-zinc-300">
                <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-3">
                  <div className="font-semibold text-indigo-300">Lower Octave (Default C3–B3)</div>
                  <code className="mt-1 block font-mono text-zinc-200">
                    Z (C) · S (C#) · X (D) · D (D#) · C (E) · V (F) · G (F#) · B (G) · H (G#) · N
                    (A) · J (A#) · M (B)
                  </code>
                </div>
                <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-3">
                  <div className="font-semibold text-indigo-300">Upper Octave (Default C4–E5)</div>
                  <code className="mt-1 block font-mono text-zinc-200">
                    Q (C) · 2 (C#) · W (D) · 3 (D#) · E (E) · R (F) · 5 (F#) · T (G) · 6 (G#) · Y
                    (A) · 7 (A#) · U (B) · I (C5) · 9 (C#5) · O (D5) · 0 (D#5) · P (E5)
                  </code>
                </div>
                <p className="text-zinc-400">
                  USB MIDI keyboards work automatically in Chrome &amp; Edge (close DAWs like FL
                  Studio first, and click <strong>No MIDI ↻</strong> if plugged in late). On
                  laptops that drop 3+ simultaneous keys, enable{' '}
                  <strong className="text-emerald-300">Chord Latch (Tab)</strong> to build chords
                  one key at a time.
                </p>
              </div>
            </div>

            {/* Study Shortcuts */}
            <div className="space-y-3 rounded-xl border border-zinc-800/90 bg-zinc-900/60 p-4">
              <h3 className="text-sm font-bold text-zinc-100">Study Session Shortcuts</h3>
              <ul className="space-y-2 text-xs text-zinc-300">
                <li className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-2">
                  <span>Shift Piano Octave Down / Up</span>
                  <span className="shrink-0 font-mono text-zinc-200">[ / ] or ← / →</span>
                </li>
                <li className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-2">
                  <span>Toggle Chord Latch Mode</span>
                  <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono">Tab</kbd>
                </li>
                <li className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-2">
                  <span>Clear Latched Notes</span>
                  <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono">Esc</kbd>
                </li>
                <li className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-2">
                  <span>Play / Replay Target Audio</span>
                  <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono">Space</kbd>
                </li>
                <li className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-2">
                  <span>Pick Choice / Rate FSRS</span>
                  <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono">1 · 2 · 3 · 4</kbd>
                </li>
                <li className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-2">
                  <span>Accept Suggested Rating &amp; Next</span>
                  <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono">Enter</kbd>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
