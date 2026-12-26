import { useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  FastForward,
  Flame,
  GraduationCap,
  Headphones,
  Layers,
  Music,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  exportBackupPayload,
  importBackupPayload,
  resetAllProgress,
} from '../db/database';
import type { UserSettings } from '../db/types';
import {
  SUBTOPIC_CATALOG,
  TOPIC_CATEGORY_CATALOG,
  TOPIC_PRESETS,
  type DifficultyTier,
  type SubTopicInfo,
  type TopicCategory,
} from '../engine/curriculum';
import type { StudyQueueSummary } from '../engine/srs';

export interface DashboardProps {
  settings: UserSettings;
  summary: StudyQueueSummary;
  hasPausedSession: boolean;
  onUpdateSettings: (patch: Partial<Omit<UserSettings, 'id'>>) => Promise<void>;
  onStartSession: (extraNewBonus?: number) => Promise<void>;
  onResumeSession: () => Promise<void>;
  onAdvanceDay: () => Promise<void>;
  onOpenTheoryGuide: () => void;
  onDataChanged: () => Promise<void>;
}

const LEVEL_BADGE: Record<DifficultyTier, { label: string; classes: string }> = {
  beginner: {
    label: 'Beginner',
    classes: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
  },
  intermediate: {
    label: 'Intermediate',
    classes: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
  },
  advanced: {
    label: 'Advanced',
    classes: 'text-violet-300 bg-violet-500/10 border-violet-500/25',
  },
};

const CATEGORY_ICON: Record<TopicCategory, { icon: typeof Music; accent: string }> = {
  terminology: { icon: BookOpen, accent: 'text-fuchsia-400' },
  notation: { icon: Music, accent: 'text-sky-400' },
  rhythm: { icon: Clock, accent: 'text-amber-400' },
  harmony: { icon: Layers, accent: 'text-emerald-400' },
  ear: { icon: Headphones, accent: 'text-violet-400' },
};

export function Dashboard({
  settings,
  summary,
  hasPausedSession,
  onUpdateSettings,
  onStartSession,
  onResumeSession,
  onAdvanceDay,
  onOpenTheoryGuide,
  onDataChanged,
}: DashboardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupNotice, setBackupNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const enabledSet = useMemo(() => new Set(settings.enabledSubTopics), [settings.enabledSubTopics]);

  const terminologyTopics = useMemo(
    () => SUBTOPIC_CATALOG.filter((t) => t.category === 'terminology'),
    []
  );
  const classicCategories = useMemo(
    () => TOPIC_CATEGORY_CATALOG.filter((c) => c.id !== 'terminology'),
    []
  );
  const classicTopics = useMemo(
    () => SUBTOPIC_CATALOG.filter((t) => t.category !== 'terminology'),
    []
  );

  // Default to expanding classic pillars that currently have at least one active topic
  const [expandedCategories, setExpandedCategories] = useState<Set<TopicCategory>>(() => {
    const initial = new Set<TopicCategory>();
    for (const topic of SUBTOPIC_CATALOG) {
      if (topic.category !== 'terminology' && settings.enabledSubTopics.includes(topic.id)) {
        initial.add(topic.category);
      }
    }
    return initial;
  });

  const toggleCategory = (category: TopicCategory) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const allCategoriesExpanded = expandedCategories.size === classicCategories.length;

  const toggleExpandAllCategories = () => {
    if (allCategoriesExpanded) {
      setExpandedCategories(new Set());
    } else {
      setExpandedCategories(new Set(classicCategories.map((c) => c.id)));
    }
  };

  const applyPreset = async (subTopicIds: readonly string[]) => {
    await onUpdateSettings({ enabledSubTopics: [...subTopicIds] });
    // Expand every classic pillar touched by the chosen preset so changes are immediately visible
    const touched = new Set<TopicCategory>();
    for (const topic of SUBTOPIC_CATALOG) {
      if (topic.category !== 'terminology' && subTopicIds.includes(topic.id)) {
        touched.add(topic.category);
      }
    }
    setExpandedCategories(touched);
  };

  const isPresetActive = (subTopicIds: readonly string[]): boolean =>
    subTopicIds.length === enabledSet.size && subTopicIds.every((id) => enabledSet.has(id));

  const toggleSubTopic = async (subTopicId: string) => {
    const next = new Set(enabledSet);
    if (next.has(subTopicId)) {
      next.delete(subTopicId);
    } else {
      next.add(subTopicId);
    }
    await onUpdateSettings({ enabledSubTopics: Array.from(next) });
  };

  const handleExportBackup = async () => {
    try {
      const payload = await exportBackupPayload();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `musica-backup-${dateStr}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupNotice({
        kind: 'success',
        text: `Exported ${payload.cardProgress.length} cards and ${payload.reviewLogs.length} review logs.`,
      });
    } catch (err) {
      setBackupNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to export backup.',
      });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const res = await importBackupPayload(text);
      await onDataChanged();
      setBackupNotice({
        kind: 'success',
        text: `Restored ${res.cardsRestored} cards and ${res.logsRestored} review logs.`,
      });
    } catch (err) {
      setBackupNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Could not import backup file.',
      });
    }
  };

  const handleResetProgress = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    await resetAllProgress();
    await onDataChanged();
    setConfirmReset(false);
    setBackupNotice({
      kind: 'success',
      text: 'All SRS progress and review logs were cleared.',
    });
  };

  const totalReady = summary.queue.length;
  const hasMoreNewBehindCap =
    summary.newCapRemaining === 0 &&
    Array.from(enabledSet).some((id) => (summary.perSubTopic.get(id)?.newCount ?? 0) > 0);

  const renderTopicCard = (topic: SubTopicInfo, accent: 'fuchsia' | 'indigo') => {
    const isEnabled = enabledSet.has(topic.id);
    const stats = summary.perSubTopic.get(topic.id) ?? {
      total: 0,
      due: 0,
      newCount: 0,
      learning: 0,
      mastered: 0,
    };
    const levelBadge = LEVEL_BADGE[topic.level];
    const activeCardClass =
      accent === 'fuchsia'
        ? 'border-fuchsia-500/50 bg-fuchsia-500/10 hover:bg-fuchsia-500/15'
        : 'border-indigo-500/50 bg-indigo-500/10 hover:bg-indigo-500/15';
    const activeBoxClass =
      accent === 'fuchsia'
        ? 'border-fuchsia-400 bg-fuchsia-500 text-white'
        : 'border-indigo-400 bg-indigo-500 text-white';

    return (
      <button
        key={topic.id}
        type="button"
        onClick={() => void toggleSubTopic(topic.id)}
        className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
          isEnabled
            ? activeCardClass
            : 'border-zinc-800 bg-zinc-950/60 opacity-85 hover:border-zinc-700 hover:opacity-100'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  isEnabled ? activeBoxClass : 'border-zinc-600 bg-zinc-900'
                }`}
              >
                {isEnabled && <CheckCircle2 className="h-3 w-3" />}
              </span>
              <span className="text-sm font-semibold text-zinc-100">{topic.label}</span>
            </div>
            <p className="text-xs text-zinc-400">{topic.description}</p>
          </div>

          <span
            className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${levelBadge.classes}`}
          >
            {levelBadge.label}
          </span>
        </div>

        <div className="flex items-center justify-between border-t border-zinc-800/70 pt-2 font-mono text-[11px]">
          <div className="flex items-center gap-2.5">
            <span className={stats.due > 0 ? 'text-amber-300' : 'text-zinc-500'}>
              {stats.due} due
            </span>
            <span className={stats.newCount > 0 ? 'text-sky-300' : 'text-zinc-500'}>
              {stats.newCount} new
            </span>
          </div>
          <span className="text-zinc-500">
            {stats.mastered}/{stats.total} mastered
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top KPI Row */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Due Reviews</span>
            <CalendarClock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-zinc-50">
            {summary.dueCount}
          </div>
          <p className="mt-0.5 text-[11px] text-zinc-500">Scheduled by FSRS</p>
        </div>

        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>New Today</span>
            <Sparkles className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-zinc-50">
            {summary.newAvailableToday}
          </div>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {summary.newIntroducedToday} / {settings.newCardsPerDay} introduced today
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Reviewed Today</span>
            <Flame className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-zinc-50">
            {summary.reviewedTodayCount}
          </div>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {summary.todayAccuracyPct !== null
              ? `${summary.todayAccuracyPct}% retention today`
              : 'No reviews logged yet'}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Mastered</span>
            <GraduationCap className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-zinc-50">
            {summary.masteredCount}{' '}
            <span className="text-sm font-normal text-zinc-500">
              / {summary.totalEnabledCount}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-zinc-500">Interval ≥ 7 days</p>
        </div>
      </section>

      {/* Primary Study CTA Banner */}
      <section className="flex flex-col gap-4 rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950/60 via-zinc-900/90 to-zinc-900/90 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Spaced Repetition Queue (FSRS)</span>
            </div>
            {hasPausedSession ? (
              <>
                <h2 className="text-xl font-bold tracking-tight text-zinc-50">
                  Study session in progress
                </h2>
                <p className="text-xs text-zinc-400">
                  Pick up right where you left off, or start over with a freshly shuffled queue.
                </p>
              </>
            ) : totalReady > 0 ? (
              <>
                <h2 className="text-xl font-bold tracking-tight text-zinc-50">
                  {totalReady} {totalReady === 1 ? 'card' : 'cards'} ready for this session
                </h2>
                <p className="text-xs text-zinc-400">
                  {summary.dueCount} due review{summary.dueCount === 1 ? '' : 's'} +{' '}
                  {summary.newAvailableToday} new card{summary.newAvailableToday === 1 ? '' : 's'}
                  {summary.buriedCount > 0 &&
                    ` · ${summary.buriedCount} sibling ${summary.buriedCount === 1 ? 'card' : 'cards'} buried until tomorrow`}
                </p>
              </>
            ) : (
              <>
                <h2 className="text-xl font-bold tracking-tight text-emerald-300">
                  All caught up for today!
                </h2>
                <p className="text-xs text-zinc-400">
                  {settings.enabledSubTopics.length === 0
                    ? 'Select one or more Learning Topics below to build your queue.'
                    : 'Your scheduled reviews and daily new cards are complete.'}
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenTheoryGuide}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700/90 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-indigo-500/50 hover:bg-zinc-800"
            >
              <BookMarked className="h-4 w-4 text-indigo-400" />
              Theory Guide
            </button>

            {hasPausedSession ? (
              <>
                <button
                  type="button"
                  disabled={totalReady === 0}
                  onClick={() => void onStartSession(0)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700/90 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-amber-500/50 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw className="h-4 w-4 text-zinc-400" />
                  Start Over
                </button>
                <button
                  type="button"
                  onClick={() => void onResumeSession()}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Resume Study Session
                </button>
              </>
            ) : (
              <>
                {totalReady === 0 && hasMoreNewBehindCap && (
                  <button
                    type="button"
                    onClick={() => void onStartSession(5)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-4 py-2.5 text-sm font-semibold text-sky-200 transition hover:bg-sky-500/25"
                  >
                    <Plus className="h-4 w-4" />
                    Study 5 Extra New Cards
                  </button>
                )}

                <button
                  type="button"
                  disabled={totalReady === 0}
                  onClick={() => void onStartSession(0)}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Start Study Session
                </button>
              </>
            )}
          </div>
        </div>

        {/* Compact Secondary Action Row — tucked below primary buttons to prevent misclicks */}
        <div className="flex items-center justify-end border-t border-zinc-800/70 pt-3">
          <button
            type="button"
            onClick={() => void onAdvanceDay()}
            title="Unlock next day's due reviews and reset the daily new-card limit"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-xs font-medium text-zinc-400 transition hover:border-amber-500/40 hover:bg-zinc-900 hover:text-amber-200"
          >
            <FastForward className="h-3 w-3" />
            Advance +1 Day
          </button>
        </div>
      </section>

      {/* Primary Section: Terminology & Symbols Flashcards */}
      {(() => {
        let termActive = 0;
        let termDue = 0;
        let termNew = 0;
        let termMastered = 0;
        let termTotal = 0;
        for (const t of terminologyTopics) {
          if (enabledSet.has(t.id)) termActive++;
          const st = summary.perSubTopic.get(t.id);
          if (st) {
            termDue += st.due;
            termNew += st.newCount;
            termMastered += st.mastered;
            termTotal += st.total;
          }
        }
        const coreTermIds = ['term-notation', 'term-dynamics', 'term-tempo'];
        const allTermIds = terminologyTopics.map((t) => t.id);

        return (
          <section className="space-y-4 rounded-2xl border border-fuchsia-500/30 bg-gradient-to-br from-fuchsia-950/20 via-zinc-900/60 to-zinc-900/60 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-fuchsia-400" />
                  <h3 className="text-sm font-bold text-zinc-100">
                    Terminology &amp; Symbols Flashcards
                  </h3>
                  <span className="rounded-full border border-fuchsia-500/35 bg-fuchsia-500/15 px-2 py-0.5 text-[10px] font-semibold text-fuchsia-200">
                    {termTotal} cards
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  Essential sheet-music symbols, dynamics, tempo, articulation, roadmaps &amp; theory
                  vocabulary.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span
                  className={`rounded-full border px-2 py-0.5 font-semibold ${
                    termActive > 0
                      ? 'border-fuchsia-500/40 bg-fuchsia-500/15 text-fuchsia-200'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-500'
                  }`}
                >
                  {termActive}/{terminologyTopics.length} active
                </span>
                <span className={termDue > 0 ? 'text-amber-300' : 'text-zinc-500'}>
                  {termDue} due
                </span>
                <span className={termNew > 0 ? 'text-sky-300' : 'text-zinc-500'}>
                  {termNew} new
                </span>
                <span className="hidden text-zinc-500 md:inline">
                  {termMastered}/{termTotal} mastered
                </span>
              </div>
            </div>

            {/* Terminology Quick Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-zinc-500">Quick select:</span>
              <button
                type="button"
                onClick={() => void applyPreset(coreTermIds)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  isPresetActive(coreTermIds)
                    ? 'border-fuchsia-500/60 bg-fuchsia-500/20 text-fuchsia-200'
                    : 'border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-fuchsia-500/40 hover:text-fuchsia-100'
                }`}
              >
                Core Terminology (3 decks)
              </button>
              <button
                type="button"
                onClick={() => void applyPreset(allTermIds)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  isPresetActive(allTermIds)
                    ? 'border-fuchsia-500/60 bg-fuchsia-500/20 text-fuchsia-200'
                    : 'border-zinc-800 bg-zinc-950/70 text-zinc-300 hover:border-fuchsia-500/40 hover:text-fuchsia-100'
                }`}
              >
                All Terminology (6 decks)
              </button>
              {termActive > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    void onUpdateSettings({
                      enabledSubTopics: settings.enabledSubTopics.filter(
                        (id) => !allTermIds.includes(id)
                      ),
                    })
                  }
                  className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
                >
                  Clear Terminology
                </button>
              )}
            </div>

            {/* 6 Terminology Deck Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {terminologyTopics.map((topic) => renderTopicCard(topic, 'fuchsia'))}
            </div>
          </section>
        );
      })()}

      {/* Secondary Section: Classic Practice Flashcards (Original SRS Decks) */}
      <section className="space-y-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">
              Classic Practice Flashcards (Original Decks)
            </h3>
            <p className="text-xs text-zinc-400">
              Original note-reading, rhythm, chord &amp; ear-training SRS decks — also available as
              randomized prompts in the Drills tab.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-zinc-500">
              {classicTopics.filter((t) => enabledSet.has(t.id)).length} / {classicTopics.length}{' '}
              active
            </span>
            <button
              type="button"
              onClick={toggleExpandAllCategories}
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
            >
              {allCategoriesExpanded ? 'Collapse All' : 'Expand All'}
            </button>
          </div>
        </div>

        {/* Classic Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-zinc-500">Presets:</span>
          {TOPIC_PRESETS.map((preset) => {
            const active = isPresetActive(preset.subTopicIds);
            return (
              <button
                key={preset.id}
                type="button"
                title={preset.description}
                onClick={() => void applyPreset(preset.subTopicIds)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? 'border-indigo-500/60 bg-indigo-500/20 text-indigo-200'
                    : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => void applyPreset(classicTopics.map((t) => t.id))}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              isPresetActive(classicTopics.map((t) => t.id))
                ? 'border-indigo-500/60 bg-indigo-500/20 text-indigo-200'
                : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
            }`}
          >
            All Classic
          </button>
          {classicTopics.some((t) => enabledSet.has(t.id)) && (
            <button
              type="button"
              onClick={() =>
                void onUpdateSettings({
                  enabledSubTopics: settings.enabledSubTopics.filter((id) =>
                    terminologyTopics.some((t) => t.id === id)
                  ),
                })
              }
              className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
            >
              Clear Classic
            </button>
          )}
        </div>

        {/* Collapsible Original Skill Pillars */}
        <div className="space-y-2.5">
          {classicCategories.map((category) => {
            const topicsInCategory = SUBTOPIC_CATALOG.filter((t) => t.category === category.id);
            const isExpanded = expandedCategories.has(category.id);
            const Icon = CATEGORY_ICON[category.id].icon;
            const iconAccent = CATEGORY_ICON[category.id].accent;

            let activeInCat = 0;
            let dueInCat = 0;
            let newInCat = 0;
            let masteredInCat = 0;
            let totalCardsInCat = 0;

            for (const t of topicsInCategory) {
              if (enabledSet.has(t.id)) activeInCat++;
              const st = summary.perSubTopic.get(t.id);
              if (st) {
                dueInCat += st.due;
                newInCat += st.newCount;
                masteredInCat += st.mastered;
                totalCardsInCat += st.total;
              }
            }

            return (
              <div
                key={category.id}
                className="overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-950/50"
              >
                {/* Accordion Header */}
                <button
                  type="button"
                  onClick={() => toggleCategory(category.id)}
                  aria-expanded={isExpanded}
                  className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left transition hover:bg-zinc-900/60"
                >
                  <div className="flex items-center gap-2.5">
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-zinc-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-zinc-500" />
                    )}
                    <Icon className={`h-4 w-4 ${iconAccent}`} />
                    <div>
                      <span className="text-sm font-semibold text-zinc-100">{category.label}</span>
                      <span className="ml-2 hidden text-xs text-zinc-500 sm:inline">
                        {category.description}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 font-mono text-[11px]">
                    <span
                      className={`rounded-full border px-2 py-0.5 font-semibold ${
                        activeInCat > 0
                          ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300'
                          : 'border-zinc-800 bg-zinc-900 text-zinc-500'
                      }`}
                    >
                      {activeInCat}/{topicsInCategory.length} active
                    </span>
                    <span className={dueInCat > 0 ? 'text-amber-300' : 'text-zinc-500'}>
                      {dueInCat} due
                    </span>
                    <span className={newInCat > 0 ? 'text-sky-300' : 'text-zinc-500'}>
                      {newInCat} new
                    </span>
                    <span className="hidden text-zinc-500 md:inline">
                      {masteredInCat}/{totalCardsInCat} mastered
                    </span>
                  </div>
                </button>

                {/* Expanded Topic Cards */}
                {isExpanded && (
                  <div className="grid grid-cols-1 gap-3 border-t border-zinc-800/80 p-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {topicsInCategory.map((topic) => renderTopicCard(topic, 'indigo'))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Study Preferences + Data Backup */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Preferences */}
        <div className="flex flex-col gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <Settings2 className="h-4 w-4 text-indigo-400" />
            Study Preferences
          </div>

          <div className="space-y-4">
            {/* Daily New-Card Cap */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-200">New Cards Per Day</span>
                <span className="font-mono font-semibold text-indigo-300">
                  {settings.newCardsPerDay} cards/day
                </span>
              </div>
              <input
                type="range"
                aria-label="New Cards Per Day"
                min={5}
                max={40}
                step={5}
                value={settings.newCardsPerDay}
                onChange={(e) => void onUpdateSettings({ newCardsPerDay: Number(e.target.value) })}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-zinc-800 accent-indigo-500"
              />
            </div>

            {/* Sibling Burying */}
            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-zinc-200">
                  Bury Sibling Cards Until Tomorrow
                </div>
                <p className="text-[11px] text-zinc-400">
                  Avoids testing Play and Name for the exact same note in one sitting so one card
                  doesn&apos;t spoil the other.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.burySiblings}
                onChange={(e) => void onUpdateSettings({ burySiblings: e.target.checked })}
                className="mt-1 h-4 w-4 shrink-0 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
              />
            </label>

            {/* Auto-Advance */}
            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-zinc-200">
                  Auto-Advance as Good on Clean First Try
                </div>
                <p className="text-[11px] text-zinc-400">
                  Hands-free MIDI flow: automatically rates Good after ~1s when you nail a card
                  without hints or retries.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoAdvanceOnCleanPass}
                onChange={(e) =>
                  void onUpdateSettings({ autoAdvanceOnCleanPass: e.target.checked })
                }
                className="mt-1 h-4 w-4 shrink-0 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
              />
            </label>
          </div>
        </div>

        {/* Backup & Local Data */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-5">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-zinc-100">Local Storage &amp; Backups</h3>
            <p className="text-xs leading-relaxed text-zinc-400">
              All SRS schedules, review history, and preferences are stored locally in your
              browser&apos;s IndexedDB via Dexie.js. Export a JSON snapshot anytime to back up or
              move your progress to another computer.
            </p>
          </div>

          {backupNotice && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                backupNotice.kind === 'success'
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
              }`}
            >
              {backupNotice.text}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleExportBackup()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-indigo-500/50 hover:bg-zinc-800"
            >
              <Download className="h-3.5 w-3.5 text-indigo-400" />
              Export JSON Backup
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-indigo-500/50 hover:bg-zinc-800"
            >
              <Upload className="h-3.5 w-3.5 text-emerald-400" />
              Import Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => void handleResetProgress()}
              onBlur={() => setConfirmReset(false)}
              title="Clears all local FSRS progress and logs. Export a JSON backup first if you want a copy."
              className={`ml-auto inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                confirmReset
                  ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-rose-500/40 hover:text-rose-300'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {confirmReset ? 'Click Again to Confirm Reset' : 'Reset Progress'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
