import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flame,
  Headphones,
  HelpCircle,
  Keyboard,
  Layers,
  ListChecks,
  Pause,
  PenLine,
  Piano,
  SkipForward,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { Midi } from 'tonal';
import type { InputMode } from '../db/types';
import { pianoAudio } from '../engine/audio';
import { playCardAudio } from '../engine/curriculum';
import type { DrillAdvanceMode, GeneratedDrill } from '../engine/drillGenerator';
import {
  evaluateChoiceAnswer,
  evaluateMidiAnswer,
  evaluateMidiTarget,
  evaluateTextAnswer,
} from '../engine/evaluator';
import { MAX_OCTAVE_SHIFT, MIN_OCTAVE_SHIFT, isEditableEventTarget } from '../engine/qwerty';
import { StaffDisplay, type StaffFeedbackState } from './StaffDisplay';
import type { PianoInputHandle } from './StudyCard';
import { VirtualPiano } from './VirtualPiano';

export interface DrillRunnerProps {
  drill: GeneratedDrill;
  previousInputMode: InputMode | null;
  advanceMode: DrillAdvanceMode;
  sessionSolved: number;
  sessionFirstTryCorrect: number;
  currentStreak: number;
  isActive: boolean;
  piano: PianoInputHandle;
  onChangeAdvanceMode: (mode: DrillAdvanceMode) => void;
  onRecordResult: (topicId: string, correctFirstTry: boolean) => void;
  onNextDrill: () => void;
  onSkipDrill: () => void;
  onExitToSetup: () => void;
  onOpenTheoryGuide: (subTopic?: string) => void;
}

const MODE_THEME: Record<
  InputMode,
  {
    bannerTitle: string;
    cardAccent: string;
    bannerClasses: string;
  }
> = {
  midi_or_qwerty: {
    bannerTitle: 'PLAY ON PIANO',
    cardAccent: 'border-indigo-500/35 border-t-4 border-t-indigo-500',
    bannerClasses: 'border-indigo-500/35 bg-indigo-500/12 text-indigo-100',
  },
  text: {
    bannerTitle: 'TYPE ANSWER',
    cardAccent: 'border-amber-500/35 border-t-4 border-t-amber-500',
    bannerClasses: 'border-amber-500/35 bg-amber-500/12 text-amber-100',
  },
  multiple_choice: {
    bannerTitle: 'QUICK SELECT',
    cardAccent: 'border-emerald-500/35 border-t-4 border-t-emerald-500',
    bannerClasses: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-100',
  },
  rhythm_tap: {
    bannerTitle: 'TAP RHYTHM',
    cardAccent: 'border-violet-500/35 border-t-4 border-t-violet-500',
    bannerClasses: 'border-violet-500/35 bg-violet-500/12 text-violet-100',
  },
};

export function DrillRunner({
  drill,
  previousInputMode,
  advanceMode,
  sessionSolved,
  sessionFirstTryCorrect,
  currentStreak,
  isActive,
  piano,
  onChangeAdvanceMode,
  onRecordResult,
  onNextDrill,
  onSkipDrill,
  onExitToSetup,
  onOpenTheoryGuide,
}: DrillRunnerProps) {
  const { card } = drill;
  const switchedIntoPiano =
    card.inputMode === 'midi_or_qwerty' &&
    previousInputMode !== null &&
    previousInputMode !== 'midi_or_qwerty';

  const [status, setStatus] = useState<'answering' | 'correct' | 'revealed'>('answering');
  const [feedbackHint, setFeedbackHint] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [autoAdvancePaused, setAutoAdvancePaused] = useState(false);
  const [pianoReady, setPianoReady] = useState(!switchedIntoPiano);
  const [wrongModeNudge, setWrongModeNudge] = useState(false);
  const [flashState, setFlashState] = useState<'none' | 'correct' | 'wrong'>('none');

  const [textValue, setTextValue] = useState('');
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [sequenceStepIndex, setSequenceStepIndex] = useState(0);

  const stepReadyAtRef = useRef<number>(Date.now());
  const recordedRef = useRef(false);
  const advancedRef = useRef(false);
  const lastEvaluatedMidisKeyRef = useRef('');
  const flashTimerRef = useRef<number | null>(null);

  const midiSequence = card.expectedAnswer.midiSequence;
  const isSequenceCard = Boolean(
    midiSequence && midiSequence.length > 0 && card.inputMode === 'midi_or_qwerty'
  );
  const choices = useMemo(() => card.expectedAnswer.choices ?? [], [card.expectedAnswer.choices]);

  const triggerFlash = useCallback((kind: 'correct' | 'wrong') => {
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    setFlashState(kind);
    flashTimerRef.current = window.setTimeout(() => {
      setFlashState('none');
      flashTimerRef.current = null;
    }, 450);
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  // Reset per-drill state when a fresh drill is generated
  useEffect(() => {
    setStatus('answering');
    setFeedbackHint(null);
    setAttempts(0);
    setAutoAdvancePaused(false);
    setTextValue('');
    setSelectedChoice(null);
    setSequenceStepIndex(0);
    const requiresReady =
      card.inputMode === 'midi_or_qwerty' &&
      previousInputMode !== null &&
      previousInputMode !== 'midi_or_qwerty';
    setPianoReady(!requiresReady);
    setWrongModeNudge(false);
    setFlashState('none');
    stepReadyAtRef.current = Date.now();
    recordedRef.current = false;
    advancedRef.current = false;
    lastEvaluatedMidisKeyRef.current = '';

    piano.clearInputStateOnly();
    piano.setQwertyActive(card.inputMode === 'midi_or_qwerty' && !requiresReady);

    // Auto-shift visible keyboard range to cover both reference anchor and target notes
    if (card.inputMode === 'midi_or_qwerty') {
      const targetMidis = isSequenceCard
        ? (midiSequence?.flat() ?? [])
        : [...(card.promptData.referenceMidiNotes ?? []), ...(card.expectedAnswer.midiNotes ?? [])];
      if (targetMidis.length > 0) {
        const minTarget = Math.min(...targetMidis);
        const maxTarget = Math.max(...targetMidis);
        if (minTarget < 48) {
          piano.setOctaveShift(-1);
        } else if (maxTarget > 76) {
          piano.setOctaveShift(1);
        } else {
          piano.setOctaveShift(0);
        }
      }
    }

    if (card.inputMode === 'text') {
      window.setTimeout(() => textInputRef.current?.focus(), 30);
    }

    if (isActive && card.promptData.autoPlayAudio && pianoAudio.isUnlocked()) {
      const timer = window.setTimeout(() => {
        void playCardAudio(card);
      }, 220);
      return () => window.clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id]);

  // Refocus / clear stale held notes when returning from Theory Guide or Help modal
  useEffect(() => {
    if (!isActive) return;
    stepReadyAtRef.current = Date.now();
    piano.clearInputStateOnly();
    if (card.inputMode === 'text' && status === 'answering') {
      window.setTimeout(() => textInputRef.current?.focus(), 30);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  // Keep QWERTY active only when answering a ready piano drill
  useEffect(() => {
    if (!isActive) return;
    piano.setQwertyActive(card.inputMode === 'midi_or_qwerty' && status === 'answering' && pianoReady);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, status, card.inputMode, pianoReady]);

  const armPiano = useCallback(() => {
    setPianoReady(true);
    setWrongModeNudge(false);
    stepReadyAtRef.current = Date.now();
    piano.clearInputStateOnly();
    piano.setQwertyActive(true);
  }, [piano]);

  const advanceNow = useCallback(() => {
    if (advancedRef.current) return;
    advancedRef.current = true;
    piano.clearInputStateOnly();
    onNextDrill();
  }, [onNextDrill, piano]);

  const finishDrill = useCallback(
    (nextStatus: 'correct' | 'revealed', nextAttempts: number) => {
      setStatus(nextStatus);
      setFeedbackHint(null);
      if (!recordedRef.current) {
        recordedRef.current = true;
        onRecordResult(drill.topicId, nextStatus === 'correct' && nextAttempts === 1);
      }
      if (nextStatus === 'correct') {
        triggerFlash('correct');
        pianoAudio.playCorrectFeedback();
      }
    },
    [drill.topicId, onRecordResult, triggerFlash]
  );

  const isAutoAdvancing =
    advanceMode === 'auto' && !autoAdvancePaused && status === 'correct';

  // Auto-advance cleanly after ~850ms on a correct answer when Auto mode is enabled
  useEffect(() => {
    if (!isActive || !isAutoAdvancing) return;
    const timer = window.setTimeout(() => {
      advanceNow();
    }, 850);
    return () => window.clearTimeout(timer);
  }, [advanceNow, isActive, isAutoAdvancing]);

  const handlePlayAudio = useCallback(() => {
    if (card.promptData.revealedEvents) {
      void playCardAudio({
        ...card,
        promptData: { ...card.promptData, events: card.promptData.revealedEvents },
      });
      return;
    }
    void playCardAudio(card);
  }, [card]);

  const handleReveal = useCallback(() => {
    if (status !== 'answering') return;
    const targetMidis = isSequenceCard
      ? (midiSequence?.[Math.min(sequenceStepIndex, (midiSequence?.length ?? 1) - 1)] ?? [])
      : (card.expectedAnswer.midiNotes ?? []);
    if (targetMidis.length > 0) {
      const minTarget = Math.min(...targetMidis);
      const maxTarget = Math.max(...targetMidis);
      if (minTarget < 48) {
        piano.setOctaveShift(-1);
      } else if (maxTarget > 76) {
        piano.setOctaveShift(1);
      } else {
        piano.setOctaveShift(0);
      }
    }
    finishDrill('revealed', attempts + 1);
    handlePlayAudio();
  }, [attempts, card, finishDrill, handlePlayAudio, isSequenceCard, midiSequence, piano, sequenceStepIndex, status]);

  // Live MIDI / QWERTY evaluation
  useEffect(() => {
    if (!isActive || card.inputMode !== 'midi_or_qwerty' || status !== 'answering') return;

    const activeMidis = piano.activeNoteTheory.sortedMidis;
    if (activeMidis.length === 0) {
      lastEvaluatedMidisKeyRef.current = '';
      return;
    }

    if (!piano.lastEvent || piano.lastEvent.timestamp <= stepReadyAtRef.current) {
      return;
    }

    if (!pianoReady) {
      if (piano.lastEvent.source === 'qwerty') return;
      setPianoReady(true);
      setWrongModeNudge(false);
    }

    const key = `${sequenceStepIndex}:${activeMidis.join(',')}`;
    if (key === lastEvaluatedMidisKeyRef.current) return;

    const matchMode = card.expectedAnswer.matchMode ?? 'pitch_class_set';
    const currentTarget = isSequenceCard
      ? (midiSequence?.[sequenceStepIndex] ?? [])
      : (card.expectedAnswer.midiNotes ?? []);
    const expectedLen = currentTarget.length || 1;

    const immediateResult = isSequenceCard
      ? evaluateMidiTarget(activeMidis, currentTarget, matchMode)
      : evaluateMidiAnswer(activeMidis, card);

    if (immediateResult.status === 'correct') {
      lastEvaluatedMidisKeyRef.current = key;

      if (isSequenceCard && midiSequence && sequenceStepIndex < midiSequence.length - 1) {
        setSequenceStepIndex((idx) => idx + 1);
        setFeedbackHint(null);
        stepReadyAtRef.current = Date.now();
        piano.clearInputStateOnly();
        return;
      }

      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      finishDrill('correct', nextAttempts);
      return;
    }

    if (immediateResult.status === 'incorrect') {
      const delayMs = expectedLen === 1 ? 0 : 180;
      const timer = window.setTimeout(() => {
        lastEvaluatedMidisKeyRef.current = key;
        setAttempts((a) => a + 1);
        const refMidis = card.promptData.referenceMidiNotes ?? [];
        const playedReferenceOnly =
          activeMidis.length === 1 && refMidis.includes(activeMidis[0]);
        if (playedReferenceOnly) {
          const refName = Midi.midiToNoteName(activeMidis[0], { sharps: true });
          setFeedbackHint(
            `${refName} is the starting note (marked in blue) — play the target note ABOVE it!`
          );
        } else {
          setFeedbackHint(immediateResult.hint ?? 'Not quite — try again!');
        }
        triggerFlash('wrong');
        pianoAudio.playWrongFeedback();
      }, delayMs);

      return () => window.clearTimeout(timer);
    }
  }, [
    attempts,
    card,
    finishDrill,
    isActive,
    isSequenceCard,
    midiSequence,
    piano,
    piano.activeNoteTheory.sortedMidis,
    piano.lastEvent,
    pianoReady,
    sequenceStepIndex,
    status,
    triggerFlash,
  ]);

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (status !== 'answering') {
      advanceNow();
      return;
    }
    if (!textValue.trim()) return;

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    const result = evaluateTextAnswer(textValue, card);

    if (result.isCorrect) {
      finishDrill('correct', nextAttempts);
      void playCardAudio(card);
    } else {
      triggerFlash('wrong');
      pianoAudio.playWrongFeedback();
      setFeedbackHint(
        result.feedbackHint ?? `"${textValue.trim()}" isn't right yet — try again or reveal.`
      );
    }
  };

  const handleChoicePick = useCallback(
    (choice: string) => {
      if (status !== 'answering') return;

      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      setSelectedChoice(choice);

      if (evaluateChoiceAnswer(choice, card)) {
        finishDrill('correct', nextAttempts);
        void playCardAudio(card);
      } else {
        triggerFlash('wrong');
        pianoAudio.playWrongFeedback();
        finishDrill('revealed', nextAttempts);
      }
    },
    [attempts, card, finishDrill, status, triggerFlash]
  );

  // Keyboard shortcuts
  useEffect(() => {
    if (!isActive) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const inEditable = isEditableEventTarget(e.target);

      if (status !== 'answering') {
        if (e.code === 'Enter') {
          e.preventDefault();
          advanceNow();
          return;
        }
        if (e.code === 'Space' && !inEditable) {
          e.preventDefault();
          handlePlayAudio();
          return;
        }
        return;
      }

      if (inEditable) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handlePlayAudio();
        return;
      }

      if (card.inputMode === 'midi_or_qwerty' && !pianoReady) {
        if (e.code === 'Enter') {
          e.preventDefault();
          armPiano();
          return;
        }
        if (/^Key[A-Z]$/.test(e.code)) {
          e.preventDefault();
          setWrongModeNudge(true);
          return;
        }
      }

      if (card.inputMode === 'multiple_choice') {
        const digitMap: Record<string, number> = {
          Digit1: 0,
          Digit2: 1,
          Digit3: 2,
          Digit4: 3,
        };
        const idx = digitMap[e.code];
        if (idx !== undefined && choices[idx]) {
          e.preventDefault();
          handleChoicePick(choices[idx]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advanceNow, armPiano, card.inputMode, choices, handleChoicePick, handlePlayAudio, isActive, pianoReady, status]);

  // Reference starting notes shown subtly in sky blue (e.g. root of an interval drill)
  const referenceMidis = useMemo<ReadonlySet<number>>(
    () => new Set(card.promptData.referenceMidiNotes ?? []),
    [card.promptData.referenceMidiNotes]
  );

  // Target notes highlighted on the keyboard after answering or revealing
  const revealedTargetMidis = useMemo<ReadonlySet<number>>(() => {
    if (status === 'answering') return new Set();
    if (card.expectedAnswer.midiNotes && card.expectedAnswer.midiNotes.length > 0) {
      return new Set(card.expectedAnswer.midiNotes);
    }
    if (midiSequence && midiSequence.length > 0) {
      const idx = Math.min(sequenceStepIndex, midiSequence.length - 1);
      return new Set(midiSequence[idx] ?? []);
    }
    return new Set();
  }, [card.expectedAnswer.midiNotes, midiSequence, sequenceStepIndex, status]);

  const textRevealBaseMidi = useMemo(() => {
    if (revealedTargetMidis.size === 0) return 48;
    const midis = Array.from(revealedTargetMidis);
    const minM = Math.min(...midis);
    const maxM = Math.max(...midis);
    if (minM < 48) return 36;
    if (maxM > 76) return 60;
    return 48;
  }, [revealedTargetMidis]);

  const staffFeedback: StaffFeedbackState =
    status === 'correct'
      ? 'correct'
      : status === 'revealed' || feedbackHint
        ? 'incorrect'
        : 'idle';

  const modeTheme = MODE_THEME[card.inputMode];
  const isAudioOnlyHidden = Boolean(card.promptData.hideNotation && status === 'answering');
  const isSymbolOnlyPrompt = Boolean(card.promptData.chordPrompt && status === 'answering');
  const hasAudioContent = Boolean(
    (card.promptData.events && card.promptData.events.some((ev) => ev.notes.length > 0)) ||
      (card.promptData.revealedEvents && card.promptData.revealedEvents.length > 0) ||
      (card.expectedAnswer.midiNotes && card.expectedAnswer.midiNotes.length > 0) ||
      (card.expectedAnswer.midiSequence && card.expectedAnswer.midiSequence.length > 0)
  );
  const rangeStartName = Midi.midiToNoteName(piano.baseMidi, { sharps: true });
  const rangeEndName = Midi.midiToNoteName(Math.min(127, piano.baseMidi + 28), { sharps: true });
  const sessionAccuracy =
    sessionSolved > 0 ? Math.round((sessionFirstTryCorrect / sessionSolved) * 100) : null;

  const flashClasses =
    flashState === 'correct'
      ? 'bg-emerald-500/20 ring-2 ring-emerald-400/75'
      : flashState === 'wrong'
        ? 'bg-rose-500/20 ring-2 ring-rose-400/75'
        : 'bg-zinc-900/65';

  const showSideBySideTextReveal =
    card.inputMode === 'text' && status !== 'answering' && revealedTargetMidis.size > 0;

  const staffEvents =
    status !== 'answering' && card.promptData.revealedEvents
      ? card.promptData.revealedEvents
      : (card.promptData.events ?? []);

  const notationStageNode = isAudioOnlyHidden ? (
    <button
      type="button"
      onClick={handlePlayAudio}
      className="group flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-violet-500/35 bg-gradient-to-b from-violet-950/40 to-zinc-950 px-6 py-5 transition hover:border-violet-400/60"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/20 ring-1 ring-violet-400/40 transition group-hover:scale-105">
        <Headphones className="h-5 w-5 text-violet-300" />
      </div>
      <div className="text-sm font-semibold text-violet-100">
        Click or press{' '}
        <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-xs">Space</kbd> to hear the{' '}
        {card.subTopic === 'root-triads' ? 'chord' : 'interval'}
      </div>
      <p className="text-xs text-zinc-400">Staff notation reveals after you answer</p>
    </button>
  ) : isSymbolOnlyPrompt && card.promptData.chordPrompt ? (
    <div className="flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-indigo-500/35 bg-gradient-to-b from-indigo-950/45 to-zinc-950 px-6 py-5 text-center shadow-inner">
      {card.promptData.chordPrompt.badge && (
        <span className="rounded-full border border-indigo-400/40 bg-indigo-500/15 px-3 py-0.5 text-[11px] font-semibold tracking-wide text-indigo-200">
          {card.promptData.chordPrompt.badge}
        </span>
      )}
      <div className="font-sans text-4xl font-extrabold tracking-tight text-zinc-50 sm:text-5xl">
        {card.promptData.chordPrompt.symbol}
      </div>
      {card.promptData.chordPrompt.subtitle && (
        <p className="text-xs font-medium text-zinc-300">
          {card.promptData.chordPrompt.subtitle}
        </p>
      )}
      <p className="text-[11px] text-zinc-500">
        Build from theory — staff reveals after you answer
        {(card.expectedAnswer.midiNotes?.length ?? 0) >= 4
          ? ' · Tip: press Tab for Latch Mode on laptops'
          : ''}
      </p>
    </div>
  ) : (
    <StaffDisplay
      clef={card.promptData.clef ?? 'treble'}
      keySignature={card.promptData.keySignature}
      timeSignature={card.promptData.timeSignature}
      events={staffEvents}
      feedbackState={staffFeedback}
      activeEventIndex={isSequenceCard && status === 'answering' ? sequenceStepIndex : null}
    />
  );

  const textFormNode = (
    <form
      onSubmit={handleTextSubmit}
      className={`mx-auto flex w-full items-center gap-2 ${
        showSideBySideTextReveal ? 'max-w-full' : 'max-w-lg'
      }`}
    >
      <input
        ref={textInputRef}
        type="text"
        value={textValue}
        disabled={status !== 'answering'}
        onChange={(e) => {
          setTextValue(e.target.value);
          if (feedbackHint) setFeedbackHint(null);
        }}
        placeholder={
          card.module === 'progressions'
            ? 'Type Roman numerals (e.g. ii - V - I)…'
            : card.subTopic === 'seventh-chords'
              ? 'Type 7th chord (e.g. Cmaj7, G7, Dm7)…'
              : card.module === 'chords'
                ? 'Type chord symbol (e.g. C, F#m, Bdim)…'
                : 'Type note name (e.g. C, F#, Bb)…'
        }
        autoComplete="off"
        spellCheck={false}
        className="flex-1 rounded-xl border border-amber-500/45 bg-zinc-950 px-4 py-2.5 text-base font-medium text-zinc-100 placeholder-zinc-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500/25 disabled:opacity-65"
      />
      {status === 'answering' && (
        <button
          type="submit"
          className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
        >
          Check
        </button>
      )}
    </form>
  );

  return (
    <div className="flex flex-col gap-2">
      {/* Slim Live Drill Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 px-3 py-1.5">
        <button
          type="button"
          onClick={onExitToSetup}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Topics
        </button>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span
            className={`inline-flex items-center gap-1 font-mono font-bold ${
              currentStreak >= 3 ? 'text-amber-300' : 'text-zinc-300'
            }`}
          >
            <Flame className={`h-3.5 w-3.5 ${currentStreak >= 3 ? 'text-amber-400' : 'text-zinc-500'}`} />
            {currentStreak} streak
          </span>
          <span className="font-mono text-zinc-400">
            <strong className="text-zinc-100">{sessionSolved}</strong> solved
          </span>
          {sessionAccuracy !== null && (
            <span className="font-mono text-emerald-300">{sessionAccuracy}% clean</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Live Auto vs Manual Advance Toggle */}
          <div
            role="group"
            aria-label="Advance mode"
            className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-[11px]"
          >
            <button
              type="button"
              onClick={() => onChangeAdvanceMode('auto')}
              title="Automatically advance ~0.85s after a correct answer"
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold transition ${
                advanceMode === 'auto'
                  ? 'bg-indigo-500 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Zap className="h-3 w-3" />
              Auto
            </button>
            <button
              type="button"
              onClick={() => onChangeAdvanceMode('manual')}
              title="Wait for Enter or Next button after every answer"
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold transition ${
                advanceMode === 'manual'
                  ? 'bg-indigo-500 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Press Enter
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenTheoryGuide(drill.topicId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-indigo-500/40 hover:text-indigo-200"
          >
            <BookMarked className="h-3.5 w-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Theory</span>
          </button>
        </div>
      </div>

      {/* Main Drill Card */}
      <div
        className={`flex flex-col gap-2 rounded-2xl border p-3 shadow-xl shadow-black/30 transition-all duration-300 sm:px-4 sm:py-3 ${modeTheme.cardAccent} ${flashClasses}`}
      >
        {/* Card Meta Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-indigo-500/35 bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200">
              {drill.topicLabel}
            </span>
            <span className="text-[11px] text-zinc-500">Randomized drill</span>
          </div>

          <div className="flex items-center gap-2">
            {hasAudioContent && (
              <button
                type="button"
                onClick={handlePlayAudio}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-800/70 px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:border-indigo-500/50 hover:bg-zinc-800"
              >
                <Volume2 className="h-3.5 w-3.5 text-indigo-400" />
                {card.promptData.hideNotation ? 'Replay Audio' : 'Hear Target'}
                <kbd className="ml-0.5 rounded bg-zinc-900 px-1 py-0.5 font-mono text-[10px] text-zinc-400">
                  Space
                </kbd>
              </button>
            )}

            {status === 'answering' && (
              <>
                <button
                  type="button"
                  onClick={handleReveal}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Reveal
                </button>
                <button
                  type="button"
                  onClick={onSkipDrill}
                  title="Skip to a fresh random prompt"
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950/70 px-2 py-1 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mode Pill + Prompt Heading */}
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${modeTheme.bannerClasses}`}
          >
            {card.inputMode === 'midi_or_qwerty' ? (
              <Piano className="h-3 w-3" />
            ) : card.inputMode === 'text' ? (
              <PenLine className="h-3 w-3" />
            ) : (
              <ListChecks className="h-3 w-3" />
            )}
            <span>{modeTheme.bannerTitle}</span>
          </div>
          <h2 className="text-base font-semibold tracking-tight text-zinc-100 sm:text-lg">
            {card.promptData.label}
          </h2>
        </div>

        {/* Visual Stage (Side-by-side when Type Answer reveals piano keys) */}
        {showSideBySideTextReveal ? (
          <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-12">
            <div className="flex flex-col gap-2 lg:col-span-5">
              {notationStageNode}
              {textFormNode}
            </div>
            <div className="space-y-1 lg:col-span-7">
              <div className="text-center text-xs font-medium text-emerald-300">
                Target {revealedTargetMidis.size > 1 ? 'chord keys' : 'key'} highlighted on piano:
              </div>
              <VirtualPiano
                baseMidi={textRevealBaseMidi}
                octaveShift={Math.round((textRevealBaseMidi - 48) / 12)}
                heldNotes={piano.heldNotes}
                latchedNotes={piano.latchedNotes}
                sustainedNotes={piano.sustainedNotes}
                highlightedNotes={revealedTargetMidis}
                compact={true}
                showQwertyLabels={false}
                showAllNoteNames={false}
                onPointerNoteOn={piano.pointerNoteOn}
                onPointerNoteOff={piano.pointerNoteOff}
              />
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-xl">{notationStageNode}</div>
        )}

        {/* Progression Stepper */}
        {isSequenceCard && card.promptData.progression && (
          <div className="mx-auto flex flex-wrap items-center justify-center gap-2">
            {card.promptData.progression.map((symbol, idx) => {
              const isDone = status === 'correct' || idx < sequenceStepIndex;
              const isCurrent = status === 'answering' && idx === sequenceStepIndex;
              return (
                <div key={`${symbol}-${idx}`} className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 font-mono text-sm font-bold transition ${
                      isDone
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                        : isCurrent
                          ? 'border-indigo-400 bg-indigo-500/20 text-indigo-100 ring-2 ring-indigo-500/35'
                          : 'border-zinc-800 bg-zinc-950/70 text-zinc-500'
                    }`}
                  >
                    {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                    {symbol}
                  </span>
                  {idx < (card.promptData.progression?.length ?? 0) - 1 && (
                    <span className="text-xs text-zinc-600">→</span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Inline Hint */}
        {status === 'answering' && feedbackHint && (
          <div className="mx-auto flex max-w-xl items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-200">
            <HelpCircle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{feedbackHint}</span>
          </div>
        )}

        {/* Quick Select Options */}
        {card.inputMode === 'multiple_choice' && (
          <div className="mx-auto grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
            {choices.map((choice, idx) => {
              const isCorrectOption = evaluateChoiceAnswer(choice, card);
              const isPicked = selectedChoice === choice;

              let btnClasses =
                'border-zinc-800 bg-zinc-950/80 text-zinc-200 hover:border-indigo-500/50 hover:bg-zinc-900';

              if (status !== 'answering') {
                if (isCorrectOption) {
                  btnClasses =
                    'border-emerald-500/60 bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-500/30';
                } else if (isPicked && !isCorrectOption) {
                  btnClasses = 'border-rose-500/60 bg-rose-500/15 text-rose-200';
                } else {
                  btnClasses = 'border-zinc-800/60 bg-zinc-950/40 text-zinc-500';
                }
              }

              return (
                <button
                  key={choice}
                  type="button"
                  disabled={status !== 'answering'}
                  onClick={() => handleChoicePick(choice)}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition ${btnClasses}`}
                >
                  <kbd className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-zinc-800/90 font-mono text-xs font-semibold text-zinc-400">
                    {idx + 1}
                  </kbd>
                  <span>{choice}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Text Answer Input (when not in side-by-side reveal) */}
        {card.inputMode === 'text' && !showSideBySideTextReveal && textFormNode}

        {/* Play on Piano */}
        {card.inputMode === 'midi_or_qwerty' && (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
              <div className="flex items-center gap-2">
                <Keyboard className="h-3.5 w-3.5 text-indigo-400" />
                <span>
                  {!pianoReady && status === 'answering'
                    ? 'QWERTY paused until ready · Click keys or use USB MIDI anytime'
                    : status !== 'answering' && revealedTargetMidis.size > 0
                      ? 'Target keys highlighted in green below'
                      : 'Play on MIDI, QWERTY, or click the piano below'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
                  <button
                    type="button"
                    disabled={piano.octaveShift <= MIN_OCTAVE_SHIFT}
                    onClick={() => piano.shiftOctave(-1)}
                    title="Octave Down ([ or ←)"
                    className="rounded p-0.5 text-zinc-300 hover:bg-zinc-800 disabled:opacity-30"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-16 px-1.5 text-center font-mono text-[11px] font-semibold text-zinc-200">
                    {rangeStartName}–{rangeEndName}
                  </span>
                  <button
                    type="button"
                    disabled={piano.octaveShift >= MAX_OCTAVE_SHIFT}
                    onClick={() => piano.shiftOctave(1)}
                    title="Octave Up (] or →)"
                    className="rounded p-0.5 text-zinc-300 hover:bg-zinc-800 disabled:opacity-30"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => piano.setLatchMode(!piano.latchMode)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-medium transition ${
                    piano.latchMode
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Layers className="h-3 w-3" />
                  Latch {piano.latchMode ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>

            <div className="relative">
              <VirtualPiano
                baseMidi={piano.baseMidi}
                octaveShift={piano.octaveShift}
                heldNotes={piano.heldNotes}
                latchedNotes={piano.latchedNotes}
                sustainedNotes={piano.sustainedNotes}
                highlightedNotes={revealedTargetMidis}
                referenceNotes={referenceMidis}
                compact={true}
                showQwertyLabels={true}
                showAllNoteNames={false}
                onPointerNoteOn={piano.pointerNoteOn}
                onPointerNoteOff={piano.pointerNoteOff}
              />

              {status === 'answering' && !pianoReady && (
                <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-zinc-950/75 p-2 backdrop-blur-[2px]">
                  <div
                    className={`flex max-w-md flex-col items-center gap-1.5 rounded-2xl border px-4 py-2.5 text-center shadow-2xl transition ${
                      wrongModeNudge
                        ? 'border-amber-400/80 bg-zinc-900/95 text-amber-100 ring-2 ring-amber-400/40'
                        : 'border-indigo-500/50 bg-zinc-900/95 text-indigo-100 ring-1 ring-indigo-500/30'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold sm:text-sm">
                      {wrongModeNudge ? (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                      ) : (
                        <Piano className="h-4 w-4 shrink-0 text-indigo-300" />
                      )}
                      <span>
                        {wrongModeNudge
                          ? 'Typing paused — Play on Piano mode!'
                          : 'Switched to Play on Piano'}
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug text-zinc-300">
                      QWERTY piano keys are locked so you don&apos;t accidentally type a note letter.
                      USB MIDI works right away.
                    </p>
                    <button
                      type="button"
                      onClick={armPiano}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-1 text-xs font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:bg-indigo-400"
                    >
                      <Piano className="h-3.5 w-3.5" />
                      Ready to Play
                      <kbd className="rounded bg-indigo-700/80 px-1.5 py-0.5 font-mono text-[10px]">
                        Enter
                      </kbd>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Result + Theory Explanation + Next Action Bar */}
        {status !== 'answering' && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5">
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              {status === 'correct' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              )}
              <div className="min-w-0 text-xs leading-snug text-zinc-300 sm:text-sm">
                <span className="mr-2 font-semibold text-zinc-100">
                  {status === 'correct'
                    ? `Correct! ${card.expectedAnswer.canonicalText ?? ''}`
                    : `Answer: ${card.expectedAnswer.canonicalText ?? ''}`}
                </span>
                <span className="text-xs text-zinc-300">{card.explanation}</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {status === 'revealed' && (
                <button
                  type="button"
                  onClick={() => onOpenTheoryGuide(drill.topicId)}
                  title="Jump directly to the matching lesson in Theory Guide"
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1.5 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/20"
                >
                  <BookMarked className="h-3.5 w-3.5" />
                  Read Theory
                </button>
              )}
              {isAutoAdvancing && (
                <button
                  type="button"
                  onClick={() => setAutoAdvancePaused(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800"
                >
                  <Pause className="h-3 w-3" />
                  Stay
                </button>
              )}

              <button
                type="button"
                onClick={advanceNow}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-1.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:bg-indigo-400"
              >
                <span>{isAutoAdvancing ? 'Next now' : 'Next Drill'}</span>
                <kbd className="rounded bg-black/20 px-1.5 py-0.5 font-mono text-[10px]">
                  Enter
                </kbd>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
