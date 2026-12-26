import { useCallback, useState } from 'react';
import { ArrowLeft, BookMarked, CheckCircle2, Trophy, XCircle } from 'lucide-react';
import { State } from 'ts-fsrs';
import type { CardDefinition, CardProgress, InputMode, SrsRating, UserSettings } from '../db/types';
import { getEffectiveNowMs, recordCardReview } from '../engine/srs';
import { StudyCard, type CardReviewMeta, type PianoInputHandle } from '../components/StudyCard';

interface QueueItem {
  card: CardDefinition;
  instanceKey: string;
}

export interface StudySessionProps {
  initialQueue: CardDefinition[];
  initialProgressMap: Map<string, CardProgress>;
  settings: UserSettings;
  isActive: boolean;
  piano: PianoInputHandle;
  /** Called when leaving mid-session (preserves session so user can Resume) */
  onPauseToDashboard: () => Promise<void>;
  /** Called when leaving after finishing all cards (clears finished session) */
  onFinishToDashboard: () => Promise<void>;
  onOpenTheoryGuide: (subTopic?: string) => void;
}

export function StudySession({
  initialQueue,
  initialProgressMap,
  settings,
  isActive,
  piano,
  onPauseToDashboard,
  onFinishToDashboard,
  onOpenTheoryGuide,
}: StudySessionProps) {
  const [queue, setQueue] = useState<QueueItem[]>(() =>
    initialQueue.map((card, idx) => ({ card, instanceKey: `${card.id}-0-${idx}` }))
  );
  const [progressMap, setProgressMap] = useState<Map<string, CardProgress>>(
    () => new Map(initialProgressMap)
  );
  const [reviewedCount, setReviewedCount] = useState(0);
  const [againCount, setAgainCount] = useState(0);
  const [goodOrBetterCount, setGoodOrBetterCount] = useState(0);
  const [stepCounter, setStepCounter] = useState(1);
  const [lastInputMode, setLastInputMode] = useState<InputMode | null>(null);

  const currentItem = queue[0];

  const handleRate = useCallback(
    async (rating: SrsRating, meta: CardReviewMeta) => {
      if (!currentItem) return;

      const { card } = currentItem;
      const existingProgress = progressMap.get(card.id);
      const nowMs = getEffectiveNowMs(settings);

      const { nextProgress } = await recordCardReview({
        card,
        existingProgress,
        rating,
        responseTimeMs: meta.responseTimeMs,
        attemptsCount: meta.attempts,
        usedHint: meta.usedHint,
        nowMs,
      });

      setProgressMap((prev) => {
        const next = new Map(prev);
        next.set(card.id, nextProgress);
        return next;
      });

      setReviewedCount((c) => c + 1);
      if (rating === 1) {
        setAgainCount((c) => c + 1);
      } else {
        setGoodOrBetterCount((c) => c + 1);
      }

      const nextStep = stepCounter + 1;
      setStepCounter(nextStep);
      setLastInputMode(card.inputMode);

      setQueue((prev) => {
        const rest = prev.slice(1);

        // Intra-day learning step re-queue:
        // - If rated Again: re-insert 2 cards ahead so you reinforce it right away
        // - If still in Learning/Relearning with due <= 15 min: place at end of session to graduate
        const isShortTermStep =
          (nextProgress.state === State.Learning || nextProgress.state === State.Relearning) &&
          nextProgress.dueDate - nowMs <= 15 * 60_000;

        if (rating === 1) {
          const insertIdx = Math.min(2, rest.length);
          const copy = [...rest];
          copy.splice(insertIdx, 0, {
            card,
            instanceKey: `${card.id}-${nextStep}`,
          });
          return copy;
        }

        if (isShortTermStep) {
          return [
            ...rest,
            {
              card,
              instanceKey: `${card.id}-${nextStep}`,
            },
          ];
        }

        return rest;
      });
    },
    [currentItem, progressMap, settings, stepCounter]
  );

  const totalStepsEstimate = reviewedCount + queue.length;
  const progressPct =
    totalStepsEstimate > 0 ? Math.round((reviewedCount / totalStepsEstimate) * 100) : 100;

  return (
    <div className="flex flex-col gap-2">
      {/* Session Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 px-3 py-1.5">
        <button
          type="button"
          onClick={() => void (currentItem ? onPauseToDashboard() : onFinishToDashboard())}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Flashcards
        </button>

        <div className="flex min-w-44 flex-1 items-center gap-3 px-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex shrink-0 items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {goodOrBetterCount}
            </span>
            <span className="inline-flex items-center gap-1 text-rose-400">
              <XCircle className="h-3.5 w-3.5" />
              {againCount}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenTheoryGuide()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-indigo-500/40 hover:text-indigo-200"
        >
          <BookMarked className="h-3.5 w-3.5 text-indigo-400" />
          Theory Guide
        </button>
      </div>

      {/* Active Card OR Session Complete */}
      {currentItem ? (
        <StudyCard
          card={currentItem.card}
          instanceKey={currentItem.instanceKey}
          previousInputMode={lastInputMode}
          progress={progressMap.get(currentItem.card.id)}
          remainingCount={queue.length}
          reviewedInSession={reviewedCount}
          autoAdvanceOnCleanPass={settings.autoAdvanceOnCleanPass}
          effectiveNowMs={getEffectiveNowMs(settings)}
          isActive={isActive}
          piano={piano}
          onRate={(rating, meta) => void handleRate(rating, meta)}
          onOpenTheoryLesson={(subTopic) => onOpenTheoryGuide(subTopic)}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-5 rounded-2xl border border-zinc-800 bg-zinc-900/60 px-6 py-14 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 ring-1 ring-emerald-500/30">
            <Trophy className="h-8 w-8 text-emerald-400" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold text-zinc-50">Study Session Complete!</h2>
            <p className="text-sm text-zinc-400">
              Completed{' '}
              <span className="font-semibold text-zinc-100">{reviewedCount}</span> reviews (
              <span className="font-semibold text-emerald-300">
                {reviewedCount > 0 ? Math.round((goodOrBetterCount / reviewedCount) * 100) : 100}%
              </span>{' '}
              recall). Your FSRS schedules have been saved locally.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onFinishToDashboard()}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Flashcards
          </button>
        </div>
      )}
    </div>
  );
}
