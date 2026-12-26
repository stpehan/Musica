import Dexie, { type EntityTable } from 'dexie';
import { SUBTOPIC_CATALOG } from '../engine/curriculum';
import { DRILL_TOPICS } from '../engine/drillGenerator';
import type {
  BackupPayloadV1,
  CardProgress,
  DrillTopicStatRecord,
  ReviewLog,
  UserSettings,
} from './types';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  id: 'default',
  enabledSubTopics: SUBTOPIC_CATALOG.filter((s) => s.defaultEnabled).map((s) => s.id),
  newCardsPerDay: 15,
  burySiblings: true,
  simulatedDayOffset: 0,
  octaveShift: 0,
  qwertyLatchMode: false,
  autoAdvanceOnCleanPass: false,
  volumeDb: -4,
  preferredTimbre: 'grand-piano',
  preferredMidiInputId: null,
  drillEnabledTopics: DRILL_TOPICS.filter((t) => t.defaultEnabled).map((t) => t.id),
  drillInputFilter: 'all',
  drillAdvanceMode: 'auto',
  drillAdaptiveWeighting: true,
};

class MusicTheorySRSDatabase extends Dexie {
  public cardProgress!: EntityTable<CardProgress, 'cardId'>;
  public reviewLogs!: EntityTable<ReviewLog, 'id'>;
  public settings!: EntityTable<UserSettings, 'id'>;
  public drillStats!: EntityTable<DrillTopicStatRecord, 'topicId'>;

  constructor() {
    super('MusicTheorySRSDB');
    this.version(1).stores({
      cardProgress: 'cardId, conceptId, dueDate, state',
      reviewLogs: '++id, cardId, conceptId, timestamp',
      settings: 'id',
    });
    this.version(2).stores({
      cardProgress: 'cardId, conceptId, dueDate, state',
      reviewLogs: '++id, cardId, conceptId, timestamp',
      settings: 'id',
      drillStats: 'topicId, lastPracticedAt',
    });
  }
}

export const db = new MusicTheorySRSDatabase();

export async function getOrInitSettings(): Promise<UserSettings> {
  const existing = await db.settings.get('default');
  if (existing) {
    // Merge with defaults in case new settings fields were added in a code update
    return { ...DEFAULT_USER_SETTINGS, ...existing, id: 'default' };
  }
  await db.settings.put(DEFAULT_USER_SETTINGS);
  return { ...DEFAULT_USER_SETTINGS };
}

export async function saveUserSettings(
  patch: Partial<Omit<UserSettings, 'id'>>
): Promise<UserSettings> {
  const current = await getOrInitSettings();
  const next: UserSettings = { ...current, ...patch, id: 'default' };
  await db.settings.put(next);
  return next;
}

export async function getAllProgressMap(): Promise<Map<string, CardProgress>> {
  const rows = await db.cardProgress.toArray();
  return new Map(rows.map((r) => [r.cardId, r]));
}

export async function getAllDrillStatsMap(): Promise<Map<string, DrillTopicStatRecord>> {
  const rows = await db.drillStats.toArray();
  return new Map(rows.map((r) => [r.topicId, r]));
}

export async function recordDrillAttempt(
  topicId: string,
  correctFirstTry: boolean,
  currentStreak: number
): Promise<DrillTopicStatRecord> {
  const existing = await db.drillStats.get(topicId);
  const next: DrillTopicStatRecord = {
    topicId,
    totalAnswered: (existing?.totalAnswered ?? 0) + 1,
    correctFirstTry: (existing?.correctFirstTry ?? 0) + (correctFirstTry ? 1 : 0),
    bestStreak: Math.max(existing?.bestStreak ?? 0, currentStreak),
    lastPracticedAt: Date.now(),
  };
  await db.drillStats.put(next);
  return next;
}

export async function resetDrillStats(): Promise<void> {
  await db.drillStats.clear();
}

export async function getTodayReviewLogs(now = Date.now()): Promise<ReviewLog[]> {
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);
  return db.reviewLogs
    .where('timestamp')
    .between(startOfDay.getTime(), endOfDay.getTime(), true, false)
    .toArray();
}

export async function exportBackupPayload(): Promise<BackupPayloadV1> {
  const [cardProgress, reviewLogs, settings, drillStats] = await Promise.all([
    db.cardProgress.toArray(),
    db.reviewLogs.toArray(),
    getOrInitSettings(),
    db.drillStats.toArray(),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    cardProgress,
    reviewLogs,
    settings,
    drillStats,
  };
}

export async function importBackupPayload(rawJson: string): Promise<{
  cardsRestored: number;
  logsRestored: number;
}> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON file — could not parse backup.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup file must be a JSON object.');
  }

  const candidate = parsed as Partial<BackupPayloadV1>;
  if (candidate.version !== 1) {
    throw new Error(`Unsupported backup version: ${String(candidate.version)}.`);
  }
  if (!Array.isArray(candidate.cardProgress) || !Array.isArray(candidate.reviewLogs)) {
    throw new Error('Backup is missing cardProgress or reviewLogs arrays.');
  }

  const sanitizedProgress: CardProgress[] = candidate.cardProgress.filter(
    (p): p is CardProgress =>
      Boolean(p) &&
      typeof p.cardId === 'string' &&
      typeof p.conceptId === 'string' &&
      typeof p.dueDate === 'number'
  );

  const sanitizedLogs: ReviewLog[] = candidate.reviewLogs
    .filter(
      (l): l is ReviewLog =>
        Boolean(l) &&
        typeof l.cardId === 'string' &&
        typeof l.rating === 'number' &&
        typeof l.timestamp === 'number'
    )
    .map(({ id: _ignoredId, ...rest }) => rest);

  const nextSettings: UserSettings =
    candidate.settings && typeof candidate.settings === 'object'
      ? { ...DEFAULT_USER_SETTINGS, ...candidate.settings, id: 'default' }
      : { ...DEFAULT_USER_SETTINGS };

  const sanitizedDrillStats: DrillTopicStatRecord[] = Array.isArray(candidate.drillStats)
    ? candidate.drillStats.filter(
        (d): d is DrillTopicStatRecord =>
          Boolean(d) &&
          typeof d.topicId === 'string' &&
          typeof d.totalAnswered === 'number' &&
          typeof d.correctFirstTry === 'number'
      )
    : [];

  await db.transaction(
    'rw',
    db.cardProgress,
    db.reviewLogs,
    db.settings,
    db.drillStats,
    async () => {
      await db.cardProgress.clear();
      await db.reviewLogs.clear();
      await db.drillStats.clear();
      if (sanitizedProgress.length > 0) {
        await db.cardProgress.bulkPut(sanitizedProgress);
      }
      if (sanitizedLogs.length > 0) {
        await db.reviewLogs.bulkAdd(sanitizedLogs);
      }
      if (sanitizedDrillStats.length > 0) {
        await db.drillStats.bulkPut(sanitizedDrillStats);
      }
      await db.settings.put(nextSettings);
    }
  );

  return {
    cardsRestored: sanitizedProgress.length,
    logsRestored: sanitizedLogs.length,
  };
}

export async function resetAllProgress(): Promise<void> {
  await db.transaction('rw', db.cardProgress, db.reviewLogs, db.settings, async () => {
    await db.cardProgress.clear();
    await db.reviewLogs.clear();
    const current = await db.settings.get('default');
    if (current) {
      await db.settings.put({ ...DEFAULT_USER_SETTINGS, ...current, simulatedDayOffset: 0, id: 'default' });
    }
  });
}
