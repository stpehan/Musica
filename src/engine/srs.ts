import {
  Rating,
  State,
  createEmptyCard,
  fsrs,
  generatorParameters,
  type Card as FsrsCard,
  type Grade,
} from 'ts-fsrs';
import { db } from '../db/database';
import type {
  CardDefinition,
  CardProgress,
  ReviewLog,
  SrsRating,
  UserSettings,
} from '../db/types';

export const MASTERED_MIN_DAYS = 7;

const scheduler = fsrs(
  generatorParameters({
    enable_fuzz: true,
    enable_short_term: true,
    maximum_interval: 365,
  })
);

export interface RatingPreview {
  rating: SrsRating;
  label: 'Again' | 'Hard' | 'Good' | 'Easy';
  intervalLabel: string;
  nextDueMs: number;
}

export interface SubTopicStats {
  total: number;
  due: number;
  newCount: number;
  learning: number;
  mastered: number;
}

export interface StudyQueueSummary {
  queue: CardDefinition[];
  dueCount: number;
  newAvailableToday: number;
  newIntroducedToday: number;
  newCapRemaining: number;
  reviewedTodayCount: number;
  todayAccuracyPct: number | null;
  masteredCount: number;
  totalEnabledCount: number;
  buriedCount: number;
  perSubTopic: Map<string, SubTopicStats>;
}

export function getEffectiveNowMs(settings: Pick<UserSettings, 'simulatedDayOffset'>): number {
  const days = Math.max(0, Math.floor(settings.simulatedDayOffset ?? 0));
  return Date.now() + days * 86_400_000;
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function cardProgressToFsrsCard(
  progress: CardProgress | undefined,
  now = new Date()
): FsrsCard {
  if (!progress) {
    return createEmptyCard(now);
  }
  return {
    due: new Date(progress.dueDate),
    stability: progress.stability,
    difficulty: progress.difficulty,
    scheduled_days: progress.scheduledDays,
    learning_steps: progress.learningSteps ?? 0,
    reps: progress.reps,
    lapses: progress.lapses,
    state: progress.state as State,
    last_review: progress.lastReview ? new Date(progress.lastReview) : undefined,
  };
}

export function fsrsCardToCardProgress(
  cardDef: CardDefinition,
  fsrsCard: FsrsCard
): CardProgress {
  return {
    cardId: cardDef.id,
    conceptId: cardDef.conceptId,
    state: fsrsCard.state as 0 | 1 | 2 | 3,
    dueDate: fsrsCard.due.getTime(),
    stability: fsrsCard.stability,
    difficulty: fsrsCard.difficulty,
    elapsedDays: 0,
    scheduledDays: fsrsCard.scheduled_days,
    learningSteps: fsrsCard.learning_steps ?? 0,
    reps: fsrsCard.reps,
    lapses: fsrsCard.lapses,
    lastReview: fsrsCard.last_review ? fsrsCard.last_review.getTime() : undefined,
  };
}

export function formatIntervalFromMs(diffMs: number): string {
  const safeMs = Math.max(0, diffMs);
  const mins = Math.round(safeMs / 60_000);
  if (mins < 1) return '<1m';
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(safeMs / 86_400_000);
  if (days < 30) return `${days}d`;
  const months = Math.round((days / 30) * 10) / 10;
  return `${months}mo`;
}

/** Computes live next-interval labels for all 4 FSRS rating buttons. */
export function getRatingPreviews(
  progress: CardProgress | undefined,
  nowMs = Date.now()
): RatingPreview[] {
  const now = new Date(nowMs);
  const fsrsCard = cardProgressToFsrsCard(progress, now);
  const outcomes = scheduler.repeat(fsrsCard, now);

  const spec: Array<{ rating: SrsRating; grade: Grade; label: RatingPreview['label'] }> = [
    { rating: 1, grade: Rating.Again, label: 'Again' },
    { rating: 2, grade: Rating.Hard, label: 'Hard' },
    { rating: 3, grade: Rating.Good, label: 'Good' },
    { rating: 4, grade: Rating.Easy, label: 'Easy' },
  ];

  return spec.map(({ rating, grade, label }) => {
    const nextCard = outcomes[grade].card;
    const nextDueMs = nextCard.due.getTime();
    return {
      rating,
      label,
      nextDueMs,
      intervalLabel: formatIntervalFromMs(nextDueMs - nowMs),
    };
  });
}

/** Recommends an FSRS rating based on accuracy, retries, hint usage, and response time. */
export function suggestRating(params: {
  passed: boolean;
  attempts: number;
  usedHint: boolean;
  responseTimeMs: number;
}): SrsRating {
  if (!params.passed) return 1; // Again
  if (params.attempts > 1 || params.usedHint || params.responseTimeMs > 9000) {
    return 2; // Hard
  }
  if (params.attempts === 1 && !params.usedHint && params.responseTimeMs < 2400) {
    return 4; // Easy
  }
  return 3; // Good
}

/** Schedules a review with ts-fsrs and persists both CardProgress and ReviewLog atomically. */
export async function recordCardReview(params: {
  card: CardDefinition;
  existingProgress: CardProgress | undefined;
  rating: SrsRating;
  responseTimeMs: number;
  attemptsCount: number;
  usedHint: boolean;
  nowMs?: number;
}): Promise<{ nextProgress: CardProgress; log: ReviewLog }> {
  const nowMs = params.nowMs ?? Date.now();
  const now = new Date(nowMs);
  const wasNew = !params.existingProgress || params.existingProgress.state === State.New;

  const fsrsCard = cardProgressToFsrsCard(params.existingProgress, now);
  const outcome = scheduler.next(fsrsCard, now, params.rating as Grade);
  const nextProgress = fsrsCardToCardProgress(params.card, outcome.card);

  const log: ReviewLog = {
    cardId: params.card.id,
    conceptId: params.card.conceptId,
    inputMode: params.card.inputMode,
    rating: params.rating,
    wasNew,
    responseTimeMs: Math.max(0, Math.round(params.responseTimeMs)),
    attemptsCount: Math.max(1, params.attemptsCount),
    usedHint: params.usedHint,
    timestamp: nowMs,
  };

  await db.transaction('rw', db.cardProgress, db.reviewLogs, async () => {
    await db.cardProgress.put(nextProgress);
    await db.reviewLogs.add(log);
  });

  return { nextProgress, log };
}

/**
 * Builds today's SRS study queue from enabled Learning Topics:
 * - Includes all due Learning / Relearning / Review cards first (most overdue first)
 * - Adds New cards up to `settings.newCardsPerDay` (minus new cards already introduced today)
 * - Optionally buries sibling modalities sharing a `conceptId` reviewed today or already queued
 */
export function buildStudyQueue(
  allCards: readonly CardDefinition[],
  progressMap: ReadonlyMap<string, CardProgress>,
  todayLogs: readonly ReviewLog[],
  settings: UserSettings,
  nowMs = Date.now(),
  extraNewBonus = 0
): StudyQueueSummary {
  const enabledSet = new Set(settings.enabledSubTopics);
  const perSubTopic = new Map<string, SubTopicStats>();

  // Calculate per-subtopic stats across the full catalog
  for (const card of allCards) {
    let stats = perSubTopic.get(card.subTopic);
    if (!stats) {
      stats = { total: 0, due: 0, newCount: 0, learning: 0, mastered: 0 };
      perSubTopic.set(card.subTopic, stats);
    }
    stats.total++;

    const prog = progressMap.get(card.id);
    if (!prog || prog.state === State.New) {
      stats.newCount++;
    } else {
      if (prog.dueDate <= nowMs) {
        stats.due++;
      }
      if (prog.state === State.Learning || prog.state === State.Relearning) {
        stats.learning++;
      } else if (prog.state === State.Review && prog.scheduledDays >= MASTERED_MIN_DAYS) {
        stats.mastered++;
      }
    }
  }

  const enabledCards = allCards.filter((c) => enabledSet.has(c.subTopic));

  // Count how many distinct new cards were introduced today
  const introducedNewCardIds = new Set(
    todayLogs.filter((l) => l.wasNew).map((l) => l.cardId)
  );
  const newIntroducedToday = introducedNewCardIds.size;
  const newCapRemaining = Math.max(0, settings.newCardsPerDay + extraNewBonus - newIntroducedToday);

  // Concepts already reviewed today (for sibling burying)
  const reviewedConceptCardPairs = new Map<string, Set<string>>();
  for (const log of todayLogs) {
    let set = reviewedConceptCardPairs.get(log.conceptId);
    if (!set) {
      set = new Set();
      reviewedConceptCardPairs.set(log.conceptId, set);
    }
    set.add(log.cardId);
  }

  const dueCandidates: Array<{ card: CardDefinition; dueDate: number }> = [];
  const newCandidates: CardDefinition[] = [];
  let masteredCount = 0;

  for (const card of enabledCards) {
    const prog = progressMap.get(card.id);
    if (!prog || prog.state === State.New) {
      newCandidates.push(card);
    } else {
      if (prog.state === State.Review && prog.scheduledDays >= MASTERED_MIN_DAYS) {
        masteredCount++;
      }
      if (prog.dueDate <= nowMs) {
        dueCandidates.push({ card, dueDate: prog.dueDate });
      }
    }
  }

  // Most overdue due cards first; randomize new cards so they never arrive in A-B-C scale order
  dueCandidates.sort((a, b) => a.dueDate - b.dueDate);
  const randomizedNewCandidates = shuffleArray(newCandidates);

  const queue: CardDefinition[] = [];
  const claimedConcepts = new Set<string>();
  let buriedCount = 0;

  const isBuriedSibling = (card: CardDefinition): boolean => {
    if (!settings.burySiblings) return false;
    // Allow the exact same card if it's due again today (intra-day learning step),
    // but bury a *different* card sharing the same conceptId.
    const seenToday = reviewedConceptCardPairs.get(card.conceptId);
    if (seenToday && !seenToday.has(card.id)) {
      return true;
    }
    if (claimedConcepts.has(card.conceptId)) {
      return true;
    }
    return false;
  };

  let dueCount = 0;
  for (const { card } of dueCandidates) {
    if (isBuriedSibling(card)) {
      buriedCount++;
      continue;
    }
    queue.push(card);
    claimedConcepts.add(card.conceptId);
    dueCount++;
  }

  let newAdded = 0;
  for (const card of randomizedNewCandidates) {
    if (newAdded >= newCapRemaining) break;
    if (isBuriedSibling(card)) {
      buriedCount++;
      continue;
    }
    queue.push(card);
    claimedConcepts.add(card.conceptId);
    newAdded++;
  }

  // Interleave/shuffle the final queue so sessions feel genuinely varied across topics & modalities
  const shuffledQueue = shuffleArray(queue);

  const reviewedTodayCount = todayLogs.length;
  const passedToday = todayLogs.filter((l) => l.rating >= 2).length;
  const todayAccuracyPct =
    reviewedTodayCount > 0 ? Math.round((passedToday / reviewedTodayCount) * 100) : null;

  return {
    queue: shuffledQueue,
    dueCount,
    newAvailableToday: newAdded,
    newIntroducedToday,
    newCapRemaining,
    reviewedTodayCount,
    todayAccuracyPct,
    masteredCount,
    totalEnabledCount: enabledCards.length,
    buriedCount,
    perSubTopic,
  };
}
