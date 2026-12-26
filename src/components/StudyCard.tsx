import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Headphones,
  HelpCircle,
  Keyboard,
  Layers,
  ListChecks,
  PenLine,
  Piano,
  Volume2,
  XCircle,
} from 'lucide-react';
import { Midi } from 'tonal';
import type { CardDefinition, CardProgress, InputMode, SrsRating } from '../db/types';
import { pianoAudio } from '../engine/audio';
import { playCardAudio } from '../engine/curriculum';
import {
  evaluateChoiceAnswer,
  evaluateMidiAnswer,
  evaluateMidiTarget,
  evaluateTextAnswer,
} from '../engine/evaluator';
import { MAX_OCTAVE_SHIFT, MIN_OCTAVE_SHIFT, isEditableEventTarget } from '../engine/qwerty';
import { getRatingPreviews, suggestRating } from '../engine/srs';
import type { usePianoInput } from '../hooks/usePianoInput';
import { StaffDisplay, type StaffFeedbackState } from './StaffDisplay';
import { VirtualPiano } from './VirtualPiano';

export type PianoInputHandle = ReturnType<typeof usePianoInput>;

export interface CardReviewMeta {
  passed: boolean;
  attempts: number;
  usedHint: boolean;
  responseTimeMs: number;
}

export interface StudyCardProps {
  card: CardDefinition;
  /** Unique key per appearance (so re-queued intra-day cards cleanly reset state) */
  instanceKey: string;
  /** Previous card's inputMode so switching into Play on Keys can pause QWERTY until ready */
  previousInputMode?: InputMode | null;
  progress: CardProgress | undefined;
  remainingCount: number;
  reviewedInSession: number;
  autoAdvanceOnCleanPass: boolean;
  /** Effective SRS timestamp (accounts for Advance +1 Day offset) */
  effectiveNowMs: number;
  /** False when hidden behind Theory Guide, Sandbox, or Help modal so shortcuts pause cleanly */
  isActive: boolean;
  piano: PianoInputHandle;
  onRate: (rating: SrsRating, meta: CardReviewMeta) => void;
  onOpenTheoryLesson?: (subTopic: string) => void;
}

const MODULE_BADGE: Record<CardDefinition['module'], { label: string; classes: string }> = {
  notation: {
    label: 'Notation',
    classes: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  },
  rhythm: {
    label: 'Rhythm',
    classes: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
  chords: {
    label: 'Chords',
    classes: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
  },
  progressions: {
    label: 'Progressions',
    classes: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  terminology: {
    label: 'Terminology',
    classes: 'border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300',
  },
};

const MODE_THEME: Record<
  CardDefinition['inputMode'],
  {
    label: string;
    bannerTitle: string;
    bannerSub: string;
    cardAccent: string;
    badgeClasses: string;
    bannerClasses: string;
  }
> = {
  midi_or_qwerty: {
    label: 'Play on Piano',
    bannerTitle: 'PLAY ON PIANO',
    bannerSub: 'Use MIDI, QWERTY piano keys, or click the piano below',
    cardAccent: 'border-indigo-500/35 border-t-4 border-t-indigo-500',
    badgeClasses: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200',
    bannerClasses: 'border-indigo-500/35 bg-indigo-500/12 text-indigo-100',
  },
  text: {
    label: 'Type Answer',
    bannerTitle: 'TYPE ANSWER',
    bannerSub: 'Type the name in the box below and press Enter',
    cardAccent: 'border-amber-500/35 border-t-4 border-t-amber-500',
    badgeClasses: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
    bannerClasses: 'border-amber-500/35 bg-amber-500/12 text-amber-100',
  },
  multiple_choice: {
    label: 'Quick Select',
    bannerTitle: 'QUICK SELECT',
    bannerSub: 'Click an option below or press keys 1–4',
    cardAccent: 'border-emerald-500/35 border-t-4 border-t-emerald-500',
    badgeClasses: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
    bannerClasses: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-100',
  },
  rhythm_tap: {
    label: 'Tap Rhythm',
    bannerTitle: 'TAP RHYTHM',
    bannerSub: 'Tap along with the beat',
    cardAccent: 'border-violet-500/35 border-t-4 border-t-violet-500',
    badgeClasses: 'border-violet-500/40 bg-violet-500/15 text-violet-200',
    bannerClasses: 'border-violet-500/35 bg-violet-500/12 text-violet-100',
  },
};

const STATE_BADGE: Record<number, { label: string; classes: string }> = {
  0: { label: 'New', classes: 'border-sky-500/30 bg-sky-500/10 text-sky-300' },
  1: { label: 'Learning', classes: 'border-amber-500/30 bg-amber-500/10 text-amber-300' },
  2: { label: 'Review', classes: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' },
  3: { label: 'Relearning', classes: 'border-rose-500/30 bg-rose-500/10 text-rose-300' },
};

const RATING_STYLE: Record<SrsRating, { idle: string; suggested: string }> = {
  1: {
    idle: 'border-rose-500/30 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20',
    suggested: 'border-rose-400 bg-rose-500/25 text-rose-100 ring-2 ring-rose-400/40',
  },
  2: {
    idle: 'border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20',
    suggested: 'border-amber-400 bg-amber-500/25 text-amber-100 ring-2 ring-amber-400/40',
  },
  3: {
    idle: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20',
    suggested: 'border-emerald-400 bg-emerald-500/25 text-emerald-100 ring-2 ring-emerald-400/40',
  },
  4: {
    idle: 'border-sky-500/30 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20',
    suggested: 'border-sky-400 bg-sky-500/25 text-sky-100 ring-2 ring-sky-400/40',
  },
};

function shuffleChoices(choices: readonly string[] | undefined): string[] {
  if (!choices || choices.length <= 1) return choices ? [...choices] : [];
  const copy = [...choices];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function StudyCard({
  card,
  instanceKey,
  previousInputMode = null,
  progress,
  remainingCount,
  reviewedInSession,
  autoAdvanceOnCleanPass,
  effectiveNowMs,
  isActive,
  piano,
  onRate,
  onOpenTheoryLesson,
}: StudyCardProps) {
  const switchedIntoPiano =
    card.inputMode === 'midi_or_qwerty' &&
    previousInputMode !== null &&
    previousInputMode !== 'midi_or_qwerty';

  const [status, setStatus] = useState<'answering' | 'correct' | 'revealed'>('answering');
  const [feedbackHint, setFeedbackHint] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [resolvedMeta, setResolvedMeta] = useState<CardReviewMeta | null>(null);
  const [autoAdvanceCancelled, setAutoAdvanceCancelled] = useState(false);
  const [pianoReady, setPianoReady] = useState(!switchedIntoPiano);
  const [wrongModeNudge, setWrongModeNudge] = useState(false);
  const [flashState, setFlashState] = useState<'none' | 'correct' | 'wrong'>('none');

  const [textValue, setTextValue] = useState('');
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [sequenceStepIndex, setSequenceStepIndex] = useState(0);

  const cardShownAtRef = useRef<number>(Date.now());
  const stepReadyAtRef = useRef<number>(Date.now());
  const ratedRef = useRef(false);
  const lastEvaluatedMidisKeyRef = useRef('');
  const flashTimerRef = useRef<number | null>(null);

  const triggerFlash = useCallback((kind: 'correct' | 'wrong') => {
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    setFlashState(kind);
    flashTimerRef.current = window.setTimeout(() => {
      setFlashState('none');
      flashTimerRef.current = null;
    }, 480);
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  // Randomize multiple-choice options fresh on every appearance AND every revision/re-queue
  const shuffledChoices = useMemo(
    () => shuffleChoices(card.expectedAnswer.choices),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [instanceKey, card.expectedAnswer.choices]
  );

  const midiSequence = card.expectedAnswer.midiSequence;
  const isSequenceCard = Boolean(midiSequence && midiSequence.length > 0 && card.inputMode === 'midi_or_qwerty');

  // Reset per-card state when card instance changes
  useEffect(() => {
    setStatus('answering');
    setFeedbackHint(null);
    setAttempts(0);
    setUsedHint(false);
    setResolvedMeta(null);
    setAutoAdvanceCancelled(false);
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
    const now = Date.now();
    cardShownAtRef.current = now;
    stepReadyAtRef.current = now;
    ratedRef.current = false;
    lastEvaluatedMidisKeyRef.current = '';

    // Clear logical held state without cutting ringing piano audio abruptly
    piano.clearInputStateOnly();

    // Enable QWERTY piano only on playable cards when armed (pauses briefly after switching from Type/Choice)
    piano.setQwertyActive(card.inputMode === 'midi_or_qwerty' && !requiresReady);

    // Auto-shift piano range so target notes/chords fit inside the visible 29-key window
    if (card.inputMode === 'midi_or_qwerty') {
      const targetMidis = isSequenceCard
        ? (midiSequence?.flat() ?? [])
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
  }, [instanceKey]);

  // Reset lingering notes when returning from Theory Guide / Help modal
  useEffect(() => {
    if (!isActive) return;
    stepReadyAtRef.current = Date.now();
    piano.clearInputStateOnly();
    if (card.inputMode === 'text' && status === 'answering') {
      window.setTimeout(() => textInputRef.current?.focus(), 30);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  // Keep QWERTY piano synced cleanly with mode, status, and readiness without clearing active MIDI notes
  useEffect(() => {
    if (!isActive) return;
    piano.setQwertyActive(card.inputMode === 'midi_or_qwerty' && status === 'answering' && pianoReady);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, status, card.inputMode, pianoReady]);

  const armPiano = useCallback(() => {
    setPianoReady(true);
    setWrongModeNudge(false);
    const now = Date.now();
    cardShownAtRef.current = now;
    stepReadyAtRef.current = now;
    piano.clearInputStateOnly();
    piano.setQwertyActive(true);
  }, [piano]);

  const ratingPreviews = useMemo(
    () => getRatingPreviews(progress, effectiveNowMs),
    // Recompute previews when card resolves or changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [progress, instanceKey, status, effectiveNowMs]
  );

  const suggested = useMemo<SrsRating>(() => {
    if (!resolvedMeta) return 3;
    return suggestRating(resolvedMeta);
  }, [resolvedMeta]);

  const finishAnswering = useCallback(
    (nextStatus: 'correct' | 'revealed', nextAttempts: number, nextUsedHint: boolean) => {
      const meta: CardReviewMeta = {
        passed: nextStatus === 'correct',
        attempts: Math.max(1, nextAttempts),
        usedHint: nextUsedHint,
        responseTimeMs: Date.now() - cardShownAtRef.current,
      };
      setResolvedMeta(meta);
      setStatus(nextStatus);
      setFeedbackHint(null);
      if (nextStatus === 'correct') {
        triggerFlash('correct');
        pianoAudio.playCorrectFeedback();
      }
    },
    [triggerFlash]
  );

  const submitRating = useCallback(
    (rating: SrsRating) => {
      if (ratedRef.current || !resolvedMeta) return;
      ratedRef.current = true;
      // Clear logical held input without abruptly muting the piano ring-out
      piano.clearInputStateOnly();
      onRate(rating, resolvedMeta);
    },
    [onRate, piano, resolvedMeta]
  );

  // Optional auto-advance as Good on clean first-try pass (paused if hidden or modal open)
  useEffect(() => {
    if (
      !isActive ||
      !autoAdvanceOnCleanPass ||
      autoAdvanceCancelled ||
      status !== 'correct' ||
      !resolvedMeta ||
      resolvedMeta.attempts > 1 ||
      resolvedMeta.usedHint
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      submitRating(3);
    }, 950);

    return () => window.clearTimeout(timer);
  }, [autoAdvanceCancelled, autoAdvanceOnCleanPass, isActive, resolvedMeta, status, submitRating]);

  const handleReveal = useCallback(() => {
    if (status !== 'answering') return;
    // Ensure highlighted answer keys are inside the visible piano octave window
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
    finishAnswering('revealed', attempts + 1, usedHint);
    void playCardAudio(card);
  }, [attempts, card, finishAnswering, isSequenceCard, midiSequence, piano, sequenceStepIndex, status, usedHint]);

  const handlePlayHint = useCallback(() => {
    if (!card.promptData.autoPlayAudio && status === 'answering') {
      setUsedHint(true);
    }
    void playCardAudio(card);
  }, [card, status]);

  // Live MIDI / QWERTY evaluation (single notes, triads, and step-by-step chord progressions)
  useEffect(() => {
    if (!isActive || card.inputMode !== 'midi_or_qwerty' || status !== 'answering') return;

    const activeMidis = piano.activeNoteTheory.sortedMidis;
    if (activeMidis.length === 0) {
      lastEvaluatedMidisKeyRef.current = '';
      return;
    }

    // Ignore lingering notes pressed before this card or progression step appeared
    if (!piano.lastEvent || piano.lastEvent.timestamp <= stepReadyAtRef.current) {
      return;
    }

    // While waiting on the mode-switch safety gate, ignore QWERTY but allow direct USB MIDI or mouse clicks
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
        // Advance to next chord in the progression
        setSequenceStepIndex((idx) => idx + 1);
        setFeedbackHint(null);
        stepReadyAtRef.current = Date.now();
        piano.clearInputStateOnly();
        return;
      }

      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      finishAnswering('correct', nextAttempts, usedHint);
      return;
    }

    if (immediateResult.status === 'incorrect') {
      const delayMs = expectedLen === 1 ? 0 : 180;
      const timer = window.setTimeout(() => {
        lastEvaluatedMidisKeyRef.current = key;
        setAttempts((a) => a + 1);
        setFeedbackHint(immediateResult.hint ?? 'Not quite — try again!');
        triggerFlash('wrong');
        pianoAudio.playWrongFeedback();
      }, delayMs);

      return () => window.clearTimeout(timer);
    }
  }, [
    attempts,
    card,
    finishAnswering,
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
    usedHint,
  ]);

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (status !== 'answering') {
      submitRating(suggested);
      return;
    }
    if (!textValue.trim()) return;

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    const result = evaluateTextAnswer(textValue, card);

    if (result.isCorrect) {
      finishAnswering('correct', nextAttempts, usedHint);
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
        finishAnswering('correct', nextAttempts, usedHint);
      } else {
        triggerFlash('wrong');
        pianoAudio.playWrongFeedback();
        finishAnswering('revealed', nextAttempts, usedHint);
      }
    },
    [attempts, card, finishAnswering, status, triggerFlash, usedHint]
  );

  // Keyboard shortcuts:
  // - Answering: Space replays audio; 1-4 picks multiple choice
  // - Resolved: 1-4 rates FSRS (Again/Hard/Good/Easy); Enter accepts suggested rating
  useEffect(() => {
    if (!isActive) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;

      const inEditable = isEditableEventTarget(e.target);

      if (status !== 'answering') {
        if (e.code === 'Enter') {
          e.preventDefault();
          submitRating(suggested);
          return;
        }
        if (e.code === 'Space' && !inEditable) {
          e.preventDefault();
          handlePlayHint();
          return;
        }
        const ratingDigits: Record<string, SrsRating> = {
          Digit1: 1,
          Digit2: 2,
          Digit3: 3,
          Digit4: 4,
        };
        const r = ratingDigits[e.code];
        if (r) {
          e.preventDefault();
          submitRating(r);
        }
        return;
      }

      if (inEditable) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handlePlayHint();
        return;
      }

      // Mode-switch safety gate when switching from Type/Choice into Play on Piano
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
        if (idx !== undefined && shuffledChoices[idx]) {
          e.preventDefault();
          handleChoicePick(shuffledChoices[idx]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [armPiano, card, handleChoicePick, handlePlayHint, isActive, pianoReady, shuffledChoices, status, submitRating, suggested]);

  // Target notes highlighted on the keyboard once answered or revealed (single notes, chords, inversions & sequences)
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

  // Auto-center visible keyboard range on revealed text-mode note/chord cards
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

  const moduleBadge = MODULE_BADGE[card.module];
  const moduleBadgeLabel =
    card.subTopic === 'ear-intervals' ? 'Ear Training' : moduleBadge.label;
  const modeTheme = MODE_THEME[card.inputMode];
  const stateBadge = STATE_BADGE[progress?.state ?? 0] ?? STATE_BADGE[0];
  const isAudioOnlyHidden = Boolean(card.promptData.hideNotation && status === 'answering');
  const isSymbolOnlyPrompt = Boolean(card.promptData.chordPrompt && status === 'answering');
  const hasAudioContent = Boolean(
    (card.promptData.events && card.promptData.events.length > 0) ||
      (card.expectedAnswer.midiNotes && card.expectedAnswer.midiNotes.length > 0) ||
      (card.expectedAnswer.midiSequence && card.expectedAnswer.midiSequence.length > 0)
  );
  const rangeStartName = Midi.midiToNoteName(piano.baseMidi, { sharps: true });
  const rangeEndName = Midi.midiToNoteName(Math.min(127, piano.baseMidi + 28), { sharps: true });
  const isAutoAdvancing =
    autoAdvanceOnCleanPass &&
    !autoAdvanceCancelled &&
    status === 'correct' &&
    resolvedMeta !== null &&
    resolvedMeta.attempts === 1 &&
    !resolvedMeta.usedHint;

  const flashClasses =
    flashState === 'correct'
      ? 'bg-emerald-500/20 ring-2 ring-emerald-400/75'
      : flashState === 'wrong'
        ? 'bg-rose-500/20 ring-2 ring-rose-400/75'
        : 'bg-zinc-900/65';

  const showSideBySideTextReveal =
    card.inputMode === 'text' && status !== 'answering' && revealedTargetMidis.size > 0;

  const notationStageNode = card.promptData.termPrompt ? (
    <div className="flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-fuchsia-500/30 bg-gradient-to-b from-fuchsia-950/35 via-indigo-950/30 to-zinc-950 px-6 py-6 text-center shadow-inner">
      {card.promptData.termPrompt.badge && (
        <span className="rounded-full border border-fuchsia-400/35 bg-fuchsia-500/15 px-3 py-0.5 text-[11px] font-semibold tracking-wide text-fuchsia-200">
          {card.promptData.termPrompt.badge}
        </span>
      )}
      <div className="font-serif text-4xl font-extrabold tracking-tight text-zinc-50 sm:text-5xl">
        {card.promptData.termPrompt.symbol}
      </div>
      {card.promptData.termPrompt.subtitle && (
        <p className="text-xs font-medium text-zinc-300">
          {card.promptData.termPrompt.subtitle}
        </p>
      )}
    </div>
  ) : isAudioOnlyHidden ? (
    <button
      type="button"
      onClick={handlePlayHint}
      className="group flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-violet-500/35 bg-gradient-to-b from-violet-950/40 to-zinc-950 px-6 py-5 transition hover:border-violet-400/60"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/20 ring-1 ring-violet-400/40 transition group-hover:scale-105">
        <Headphones className="h-5 w-5 text-violet-300" />
      </div>
      <div className="text-sm font-semibold text-violet-100">
        Click or press{' '}
        <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-xs">Space</kbd> to
        hear the {card.subTopic === 'root-triads' ? 'chord' : 'interval'}
      </div>
      <p className="text-xs text-zinc-400">Notation stays hidden until you answer</p>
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
        Build from keyboard memory — staff reveals after you answer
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
      events={card.promptData.events ?? []}
      feedbackState={staffFeedback}
      activeEventIndex={
        isSequenceCard && status === 'answering' ? sequenceStepIndex : null
      }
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
                ? 'Type chord symbol (e.g. C, F#m, Bb)…'
                : 'Type note name (e.g. C or C4)…'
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
    <div
      className={`flex flex-col gap-2 rounded-2xl border p-3 shadow-xl shadow-black/30 transition-all duration-300 sm:px-4 sm:py-3 ${modeTheme.cardAccent} ${flashClasses}`}
    >
      {/* Card Meta Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${stateBadge.classes}`}
          >
            {stateBadge.label}
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${moduleBadge.classes}`}
          >
            {moduleBadgeLabel}
          </span>
          <span className="ml-1 font-mono text-xs text-zinc-500">
            {remainingCount} left · {reviewedInSession} done
          </span>
        </div>

        <div className="flex items-center gap-2">
          {hasAudioContent && (
            <button
              type="button"
              onClick={handlePlayHint}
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
            <button
              type="button"
              onClick={handleReveal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
            >
              <Eye className="h-3.5 w-3.5" />
              Reveal
            </button>
          )}
        </div>
      </div>

      {/* Distinct Mode Banner + Prompt Heading */}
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

      {/* Side-by-side layout on desktop when a Type-Answer card reveals its target piano keys */}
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
        /* Centered Notation / Chord / Audio Stage */
        <div className="mx-auto w-full max-w-xl">{notationStageNode}</div>
      )}

      {/* Step-by-step Sequence Stepper (hides upcoming note names on melody sight-reading cards!) */}
      {isSequenceCard && card.promptData.progression && (
        <div className="mx-auto flex flex-wrap items-center justify-center gap-2">
          {card.promptData.progression.map((symbol, idx) => {
            const isDone = status === 'correct' || idx < sequenceStepIndex;
            const isCurrent = status === 'answering' && idx === sequenceStepIndex;
            const hideUpcomingLabel =
              card.subTopic === 'melody-reading' && status === 'answering' && !isDone;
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
                  {hideUpcomingLabel ? `#${idx + 1}` : symbol}
                </span>
                {idx < (card.promptData.progression?.length ?? 0) - 1 && (
                  <span className="text-xs text-zinc-600">→</span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Inline Feedback Hint */}
      {status === 'answering' && feedbackHint && (
        <div className="mx-auto flex max-w-xl items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-200">
          <HelpCircle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{feedbackHint}</span>
        </div>
      )}

      {/* Answer Interaction Area */}
      {card.inputMode === 'multiple_choice' && (
        <div className="mx-auto grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
          {shuffledChoices.map((choice, idx) => {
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

      {card.inputMode === 'text' && !showSideBySideTextReveal && textFormNode}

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

          {/* Zero-layout-shift wrapper: keyboard lock renders as a centered floating popup over the piano */}
          <div className="relative">
            <VirtualPiano
              baseMidi={piano.baseMidi}
              octaveShift={piano.octaveShift}
              heldNotes={piano.heldNotes}
              latchedNotes={piano.latchedNotes}
              sustainedNotes={piano.sustainedNotes}
              highlightedNotes={revealedTargetMidis}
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

      {/* Compact Explanation + FSRS Rating Bar */}
      {status !== 'answering' && (
        <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/75 p-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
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
              {onOpenTheoryLesson && (
                <button
                  type="button"
                  onClick={() => onOpenTheoryLesson(card.subTopic)}
                  title="Jump directly to the matching lesson in Theory Guide"
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-200 transition hover:bg-indigo-500/20"
                >
                  <BookOpen className="h-3 w-3" />
                  Theory
                </button>
              )}
              {isAutoAdvancing && (
                <button
                  type="button"
                  onClick={() => setAutoAdvanceCancelled(true)}
                  className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800"
                >
                  Auto-advancing… (Cancel)
                </button>
              )}
              {resolvedMeta && (
                <span className="font-mono text-[11px] text-zinc-500">
                  {(resolvedMeta.responseTimeMs / 1000).toFixed(1)}s
                </span>
              )}
            </div>
          </div>

          {/* FSRS 4-Button Rating Bar */}
          <div className="grid grid-cols-2 gap-2 border-t border-zinc-800/80 pt-2 sm:grid-cols-4">
            {ratingPreviews.map((preview) => {
              const isSuggested = preview.rating === suggested;
              const styles = RATING_STYLE[preview.rating];

              return (
                <button
                  key={preview.rating}
                  type="button"
                  onClick={() => submitRating(preview.rating)}
                  className={`relative flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
                    isSuggested ? styles.suggested : styles.idle
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-sm font-semibold">
                    <kbd className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[11px]">
                      {preview.rating}
                    </kbd>
                    <span>{preview.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isSuggested && (
                      <span className="hidden rounded bg-white/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider sm:inline">
                        Enter
                      </span>
                    )}
                    <span className="font-mono text-xs opacity-85">
                      {preview.intervalLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
