import { useMemo, useState } from 'react';
import {
  Check,
  Flame,
  Keyboard,
  PenLine,
  Piano,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import type { DrillTopicStatRecord, UserSettings } from '../db/types';
import {
  DRILL_CATEGORY_META,
  DRILL_PRESETS,
  DRILL_TOPICS,
  getCompatibleTopics,
  type DrillAdvanceMode,
  type DrillInputFilter,
} from '../engine/drillGenerator';

export interface DrillsPageProps {
  settings: UserSettings;
  drillStatsMap: ReadonlyMap<string, DrillTopicStatRecord>;
  hasPausedDrill: boolean;
  onUpdateSettings: (patch: Partial<Omit<UserSettings, 'id'>>) => Promise<void>;
  onStartDrills: () => Promise<void>;
  onResumeDrills: () => Promise<void>;
  onResetDrillStats: () => Promise<void>;
}

const INPUT_FILTER_OPTIONS: ReadonlyArray<{
  value: DrillInputFilter;
  label: string;
  desc: string;
}> = [
  { value: 'all', label: 'Mixed', desc: 'Piano + Typing + Quiz' },
  { value: 'piano', label: 'Piano Only', desc: 'MIDI / QWERTY / Click' },
  { value: 'quiz', label: 'Type & Quiz', desc: 'No piano needed' },
];

export function DrillsPage({
  settings,
  drillStatsMap,
  hasPausedDrill,
  onUpdateSettings,
  onStartDrills,
  onResumeDrills,
  onResetDrillStats,
}: DrillsPageProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const enabledSet = useMemo(
    () => new Set(settings.drillEnabledTopics),
    [settings.drillEnabledTopics]
  );

  const compatibleTopics = useMemo(
    () => getCompatibleTopics(settings.drillEnabledTopics, settings.drillInputFilter),
    [settings.drillEnabledTopics, settings.drillInputFilter]
  );

  const totals = useMemo(() => {
    let answered = 0;
    let clean = 0;
    let bestStreak = 0;
    for (const stat of drillStatsMap.values()) {
      answered += stat.totalAnswered;
      clean += stat.correctFirstTry;
      if (stat.bestStreak > bestStreak) bestStreak = stat.bestStreak;
    }
    return {
      answered,
      accuracy: answered > 0 ? Math.round((clean / answered) * 100) : null,
      bestStreak,
    };
  }, [drillStatsMap]);

  const toggleTopic = (topicId: string) => {
    const next = new Set(settings.drillEnabledTopics);
    if (next.has(topicId)) {
      if (next.size <= 1) return; // Keep at least 1 topic selected
      next.delete(topicId);
    } else {
      next.add(topicId);
    }
    void onUpdateSettings({ drillEnabledTopics: Array.from(next) });
  };

  const applyPreset = (topicIds: readonly string[], inputFilter?: DrillInputFilter) => {
    const patch: Partial<Omit<UserSettings, 'id'>> = {
      drillEnabledTopics: [...topicIds],
    };
    if (inputFilter) {
      patch.drillInputFilter = inputFilter;
    }
    void onUpdateSettings(patch);
  };

  const setAdvanceMode = (mode: DrillAdvanceMode) => {
    void onUpdateSettings({ drillAdvanceMode: mode });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Hero & Quick Controls */}
      <section className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/45 via-zinc-900/80 to-zinc-900/80 p-4 shadow-xl shadow-black/25 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200">
              <Sparkles className="h-3 w-3" />
              Procedural Practice · Freshly Randomized Every Time
            </div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-50 sm:text-2xl">
              Theory &amp; Piano Drills
            </h2>
            <p className="text-xs leading-relaxed text-zinc-300 sm:text-sm">
              Every prompt generates a brand-new root note, key, interval, or chord voicing on the
              fly to sharpen your music theory instincts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasPausedDrill && (
              <button
                type="button"
                onClick={() => void onResumeDrills()}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume Drill
              </button>
            )}
            <button
              type="button"
              disabled={compatibleTopics.length === 0}
              onClick={() => void onStartDrills()}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Play className="h-4 w-4 fill-current" />
              Start Drilling ({compatibleTopics.length}{' '}
              {compatibleTopics.length === 1 ? 'topic' : 'topics'})
            </button>
          </div>
        </div>

        {/* Inline Practice Controls Row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-3.5">
          {/* Input Style Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Input:
            </span>
            <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-0.5">
              {INPUT_FILTER_OPTIONS.map((opt) => {
                const active = settings.drillInputFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    title={opt.desc}
                    onClick={() => void onUpdateSettings({ drillInputFilter: opt.value })}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? 'bg-indigo-500 text-white shadow-sm'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {opt.value === 'piano' ? (
                      <Piano className="h-3.5 w-3.5" />
                    ) : opt.value === 'quiz' ? (
                      <PenLine className="h-3.5 w-3.5" />
                    ) : (
                      <Keyboard className="h-3.5 w-3.5" />
                    )}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Advance Pacing Toggle (Auto vs Press Enter) */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Advance:
            </span>
            <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-0.5">
              <button
                type="button"
                onClick={() => setAdvanceMode('auto')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  settings.drillAdvanceMode === 'auto'
                    ? 'bg-indigo-500 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                Auto-Advance
              </button>
              <button
                type="button"
                onClick={() => setAdvanceMode('manual')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  settings.drillAdvanceMode === 'manual'
                    ? 'bg-indigo-500 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Press Enter
              </button>
            </div>
          </div>

          {/* Adaptive Weak-Spot Focus Toggle */}
          <button
            type="button"
            onClick={() =>
              void onUpdateSettings({
                drillAdaptiveWeighting: !settings.drillAdaptiveWeighting,
              })
            }
            title="When ON, topics with lower accuracy appear slightly more often — always with fresh random roots/keys"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              settings.drillAdaptiveWeighting
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            Focus Weak Spots: {settings.drillAdaptiveWeighting ? 'ON' : 'OFF'}
          </button>
        </div>
      </section>

      {/* Quick Presets + Lifetime Drill Stats */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-3.5 lg:col-span-8">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Quick Presets
            </span>
            <button
              type="button"
              onClick={() =>
                void onUpdateSettings({
                  drillEnabledTopics: DRILL_TOPICS.map((t) => t.id),
                  drillInputFilter: 'all',
                })
              }
              className="text-[11px] font-medium text-indigo-300 hover:text-indigo-200"
            >
              Select All Topics
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {DRILL_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.topicIds, preset.inputFilter)}
                title={preset.description}
                className="rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-1.5 text-left transition hover:border-indigo-500/50 hover:bg-zinc-900"
              >
                <div className="text-xs font-semibold text-zinc-100">{preset.label}</div>
                <div className="text-[10px] text-zinc-400">{preset.description}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-3.5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Drill Stats
            </span>
            {totals.answered > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (!confirmReset) {
                    setConfirmReset(true);
                    return;
                  }
                  setConfirmReset(false);
                  void onResetDrillStats();
                }}
                onBlur={() => setConfirmReset(false)}
                title="Reset local drill statistics"
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition ${
                  confirmReset
                    ? 'border border-rose-500/60 bg-rose-500/20 text-rose-200'
                    : 'text-zinc-500 hover:text-rose-300'
                }`}
              >
                <RotateCcw className="h-3 w-3" />
                {confirmReset ? 'Click to Confirm' : 'Reset'}
              </button>
            )}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-2 py-2">
              <div className="font-mono text-lg font-bold text-zinc-100">{totals.answered}</div>
              <div className="text-[10px] text-zinc-400">Drilled</div>
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-2 py-2">
              <div className="font-mono text-lg font-bold text-emerald-300">
                {totals.accuracy !== null ? `${totals.accuracy}%` : '—'}
              </div>
              <div className="text-[10px] text-zinc-400">Clean 1st Try</div>
            </div>
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-2 py-2">
              <div className="inline-flex items-center justify-center gap-1 font-mono text-lg font-bold text-amber-300">
                <Flame className="h-4 w-4 text-amber-400" />
                {totals.bestStreak}
              </div>
              <div className="text-[10px] text-zinc-400">Best Streak</div>
            </div>
          </div>
        </div>
      </div>

      {/* Warning if selected topics don't match input filter */}
      {compatibleTopics.length === 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          None of your currently checked topics support{' '}
          <strong>
            {settings.drillInputFilter === 'piano' ? 'Piano Only' : 'Type & Quiz'}
          </strong>{' '}
          input. Enable a compatible topic below or switch Input back to <strong>Mixed</strong>.
        </div>
      )}

      {/* Categorized Drill Topic Picker */}
      <div className="space-y-4">
        {DRILL_CATEGORY_META.map((cat) => {
          const catTopics = DRILL_TOPICS.filter((t) => t.category === cat.id);
          return (
            <section key={cat.id} className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-zinc-100">{cat.label}</h3>
                  <p className="text-xs text-zinc-400">{cat.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {catTopics.map((topic) => {
                  const isEnabled = enabledSet.has(topic.id);
                  const isCompatibleWithFilter =
                    settings.drillInputFilter === 'all' ||
                    topic.supportedInputs.includes(settings.drillInputFilter);
                  const stat = drillStatsMap.get(topic.id);
                  const acc =
                    stat && stat.totalAnswered > 0
                      ? Math.round((stat.correctFirstTry / stat.totalAnswered) * 100)
                      : null;

                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => toggleTopic(topic.id)}
                      className={`flex items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                        isEnabled
                          ? isCompatibleWithFilter
                            ? 'border-indigo-500/55 bg-indigo-500/10 text-zinc-100'
                            : 'border-amber-500/35 bg-zinc-900/60 text-zinc-300 opacity-75'
                          : 'border-zinc-800/90 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold">{topic.label}</span>
                          {!isCompatibleWithFilter && (
                            <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                              {topic.supportedInputs.includes('piano') ? 'Piano' : 'Quiz only'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs leading-snug text-zinc-400">{topic.description}</p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {topic.supportedInputs.includes('piano') && (
                            <span className="rounded-md border border-indigo-500/25 bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300">
                              Piano
                            </span>
                          )}
                          {topic.supportedInputs.includes('quiz') && (
                            <span className="rounded-md border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                              Quiz/Type
                            </span>
                          )}
                          {acc !== null && stat ? (
                            <span
                              className={`ml-auto font-mono text-[11px] font-semibold ${
                                acc >= 85
                                  ? 'text-emerald-300'
                                  : acc >= 65
                                    ? 'text-amber-300'
                                    : 'text-rose-300'
                              }`}
                            >
                              {acc}% · {stat.totalAnswered}
                            </span>
                          ) : (
                            <span className="ml-auto text-[10px] text-zinc-500">Unpracticed</span>
                          )}
                        </div>
                      </div>

                      <div
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          isEnabled
                            ? 'border-indigo-400 bg-indigo-500 text-white'
                            : 'border-zinc-700 bg-zinc-950'
                        }`}
                      >
                        {isEnabled && <Check className="h-3.5 w-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
