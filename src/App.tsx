import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  Download,
  HelpCircle,
  Layers,
  Music,
  Music2,
  Piano,
  Radio,
  RefreshCw,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { DrillRunner } from './components/DrillRunner';
import { HelpModal } from './components/HelpModal';
import { InputSandbox } from './components/InputSandbox';
import {
  DEFAULT_USER_SETTINGS,
  getAllDrillStatsMap,
  getAllProgressMap,
  getOrInitSettings,
  getTodayReviewLogs,
  recordDrillAttempt,
  resetDrillStats,
  saveUserSettings,
} from './db/database';
import type {
  CardDefinition,
  CardProgress,
  DrillTopicStatRecord,
  InputMode,
  ReviewLog,
  UserSettings,
} from './db/types';
import { CURRICULUM_CARDS } from './engine/curriculum';
import {
  generateNextDrill,
  type DrillAdvanceMode,
  type GeneratedDrill,
} from './engine/drillGenerator';
import { buildStudyQueue, getEffectiveNowMs } from './engine/srs';
import { usePianoInput } from './hooks/usePianoInput';
import { Dashboard } from './pages/Dashboard';
import { DrillsPage } from './pages/DrillsPage';
import { SightReadingSandbox } from './pages/SightReadingSandbox';
import { StudySession } from './pages/StudySession';
import {
  TheoryGuide,
  getTheoryLessonForTopic,
  type TheoryLessonId,
} from './pages/TheoryGuide';

type ActiveTab = 'drills' | 'study' | 'sight-reading' | 'theory' | 'sandbox';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('drills');
  const [helpOpen, setHelpOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [progressMap, setProgressMap] = useState<Map<string, CardProgress>>(() => new Map());
  const [drillStatsMap, setDrillStatsMap] = useState<Map<string, DrillTopicStatRecord>>(
    () => new Map()
  );
  const [todayLogs, setTodayLogs] = useState<ReviewLog[]>([]);
  const [dbLoaded, setDbLoaded] = useState(false);

  // Active procedural Drill session state
  const [currentDrill, setCurrentDrill] = useState<GeneratedDrill | null>(null);
  const [viewingDrill, setViewingDrill] = useState(false);
  const [drillPreviousInputMode, setDrillPreviousInputMode] = useState<InputMode | null>(null);
  const [drillRecentSignatures, setDrillRecentSignatures] = useState<string[]>([]);
  const [drillSessionSolved, setDrillSessionSolved] = useState(0);
  const [drillSessionClean, setDrillSessionClean] = useState(0);
  const [drillCurrentStreak, setDrillCurrentStreak] = useState(0);
  const [theoryReturnTarget, setTheoryReturnTarget] = useState<'drills' | 'study'>('drills');
  const [theoryJumpTarget, setTheoryJumpTarget] = useState<{
    lessonId: TheoryLessonId;
    nonce: number;
  } | null>(null);

  // Active study session queue (kept mounted when paused on Dashboard/Theory Guide)
  const [sessionQueue, setSessionQueue] = useState<CardDefinition[] | null>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const [viewingSession, setViewingSession] = useState(false);
  // Mount TheoryGuide on first visit so VexFlow never initializes inside display:none, then keep mounted
  const [hasVisitedTheory, setHasVisitedTheory] = useState(false);

  useEffect(() => {
    if (activeTab === 'theory' && !hasVisitedTheory) {
      setHasVisitedTheory(true);
    }
  }, [activeTab, hasVisitedTheory]);

  // Single shared MIDI + QWERTY + Tone.js audio controller across all views
  const piano = usePianoInput();
  const hydratedPrefsRef = useRef(false);

  const refreshFromDb = useCallback(async () => {
    const loadedSettings = await getOrInitSettings();
    const effectiveNow = getEffectiveNowMs(loadedSettings);
    const [loadedProgress, loadedLogs, loadedDrillStats] = await Promise.all([
      getAllProgressMap(),
      getTodayReviewLogs(effectiveNow),
      getAllDrillStatsMap(),
    ]);
    setSettings(loadedSettings);
    setProgressMap(loadedProgress);
    setTodayLogs(loadedLogs);
    setDrillStatsMap(loadedDrillStats);

    if (!hydratedPrefsRef.current) {
      hydratedPrefsRef.current = true;
      piano.setVolumeDb(loadedSettings.volumeDb);
      piano.setTimbre(loadedSettings.preferredTimbre);
      piano.setLatchMode(loadedSettings.qwertyLatchMode);
      piano.setSelectedMidiDeviceId(loadedSettings.preferredMidiInputId);
    }

    setDbLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void refreshFromDb();
  }, [refreshFromDb]);

  // Persist user audio volume, timbre, latch mode, and MIDI device selection to Dexie
  useEffect(() => {
    if (!dbLoaded || !hydratedPrefsRef.current) return;
    if (
      settings.volumeDb === piano.volumeDb &&
      settings.preferredTimbre === piano.timbre &&
      settings.qwertyLatchMode === piano.latchMode &&
      settings.preferredMidiInputId === piano.selectedMidiDeviceId
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      void saveUserSettings({
        volumeDb: piano.volumeDb,
        preferredTimbre: piano.timbre,
        qwertyLatchMode: piano.latchMode,
        preferredMidiInputId: piano.selectedMidiDeviceId,
      }).then(setSettings);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [
    dbLoaded,
    piano.latchMode,
    piano.selectedMidiDeviceId,
    piano.timbre,
    piano.volumeDb,
    settings.preferredMidiInputId,
    settings.preferredTimbre,
    settings.qwertyLatchMode,
    settings.volumeDb,
  ]);

  // Capture Chrome/Edge PWA desktop install prompt
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  // Keep QWERTY piano active only where appropriate
  useEffect(() => {
    if (helpOpen) {
      piano.setQwertyActive(false);
    } else if (activeTab === 'sandbox' || activeTab === 'sight-reading') {
      piano.setQwertyActive(true);
    } else if (
      activeTab === 'theory' ||
      (activeTab === 'study' && !viewingSession) ||
      (activeTab === 'drills' && !viewingDrill)
    ) {
      piano.setQwertyActive(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, helpOpen, viewingDrill, viewingSession]);

  // Reset scroll to top when switching to non-Theory views (TheoryGuide restores its own scroll)
  useEffect(() => {
    if (activeTab !== 'theory') {
      window.scrollTo(0, 0);
    }
  }, [activeTab]);

  const effectiveNowMs = getEffectiveNowMs(settings);

  const queueSummary = useMemo(
    () => buildStudyQueue(CURRICULUM_CARDS, progressMap, todayLogs, settings, effectiveNowMs),
    [effectiveNowMs, progressMap, settings, todayLogs]
  );

  const handleUpdateSettings = useCallback(
    async (patch: Partial<Omit<UserSettings, 'id'>>) => {
      const next = await saveUserSettings(patch);
      setSettings(next);
      if (patch.simulatedDayOffset !== undefined) {
        const logs = await getTodayReviewLogs(getEffectiveNowMs(next));
        setTodayLogs(logs);
      }
    },
    []
  );

  const handleAdvanceDay = useCallback(async () => {
    const nextOffset = (settings.simulatedDayOffset ?? 0) + 1;
    const next = await saveUserSettings({ simulatedDayOffset: nextOffset });
    const logs = await getTodayReviewLogs(getEffectiveNowMs(next));
    // Clear any stale paused session from the previous day so the fresh day's queue is ready
    setViewingSession(false);
    setSessionQueue(null);
    setSettings(next);
    setTodayLogs(logs);
  }, [settings.simulatedDayOffset]);

  const handleStartSession = useCallback(
    async (extraNewBonus = 0) => {
      await piano.unlockAudio();
      const loadedProgress = await getAllProgressMap();
      const loadedLogs = await getTodayReviewLogs(getEffectiveNowMs(settings));
      setProgressMap(loadedProgress);
      setTodayLogs(loadedLogs);

      // Build a freshly shuffled queue on session start / Start Over
      const freshSummary = buildStudyQueue(
        CURRICULUM_CARDS,
        loadedProgress,
        loadedLogs,
        settings,
        getEffectiveNowMs(settings),
        extraNewBonus
      );

      if (freshSummary.queue.length === 0) return;
      setSessionQueue(freshSummary.queue);
      setSessionKey((k) => k + 1);
      setViewingSession(true);
      setActiveTab('study');
    },
    [piano, settings]
  );

  const handleResumeSession = useCallback(async () => {
    if (!sessionQueue) return;
    await piano.unlockAudio();
    setViewingSession(true);
    setActiveTab('study');
  }, [piano, sessionQueue]);

  const handlePauseToDashboard = useCallback(async () => {
    setViewingSession(false);
    await refreshFromDb();
  }, [refreshFromDb]);

  const handleFinishToDashboard = useCallback(async () => {
    setViewingSession(false);
    setSessionQueue(null);
    await refreshFromDb();
  }, [refreshFromDb]);

  const handleDataChanged = useCallback(async () => {
    setViewingSession(false);
    setSessionQueue(null);
    await refreshFromDb();
  }, [refreshFromDb]);

  // Procedural Drill session handlers
  const handleStartDrills = useCallback(async () => {
    await piano.unlockAudio();
    const first = generateNextDrill({
      enabledTopicIds: settings.drillEnabledTopics,
      inputFilter: settings.drillInputFilter,
      adaptiveWeighting: settings.drillAdaptiveWeighting,
      statsMap: drillStatsMap,
      recentSignatures: [],
    });
    setCurrentDrill(first);
    setDrillPreviousInputMode(null);
    setDrillRecentSignatures([first.signature]);
    setDrillSessionSolved(0);
    setDrillSessionClean(0);
    setDrillCurrentStreak(0);
    setViewingDrill(true);
    setActiveTab('drills');
  }, [
    drillStatsMap,
    piano,
    settings.drillAdaptiveWeighting,
    settings.drillEnabledTopics,
    settings.drillInputFilter,
  ]);

  const handleResumeDrills = useCallback(async () => {
    if (!currentDrill) return;
    await piano.unlockAudio();
    setViewingDrill(true);
    setActiveTab('drills');
  }, [currentDrill, piano]);

  const handleRecordDrillResult = useCallback(
    (topicId: string, correctFirstTry: boolean) => {
      const nextStreak = correctFirstTry ? drillCurrentStreak + 1 : 0;
      setDrillSessionSolved((c) => c + 1);
      if (correctFirstTry) {
        setDrillSessionClean((c) => c + 1);
      }
      setDrillCurrentStreak(nextStreak);

      void recordDrillAttempt(topicId, correctFirstTry, nextStreak).then((updated) => {
        setDrillStatsMap((prev) => {
          const next = new Map(prev);
          next.set(updated.topicId, updated);
          return next;
        });
      });
    },
    [drillCurrentStreak]
  );

  const handleNextDrill = useCallback(
    (isSkip = false) => {
      const prevMode = isSkip ? drillPreviousInputMode : (currentDrill?.card.inputMode ?? null);
      const next = generateNextDrill({
        enabledTopicIds: settings.drillEnabledTopics,
        inputFilter: settings.drillInputFilter,
        adaptiveWeighting: settings.drillAdaptiveWeighting,
        statsMap: drillStatsMap,
        recentSignatures: drillRecentSignatures,
      });
      setDrillPreviousInputMode(prevMode);
      setCurrentDrill(next);
      setDrillRecentSignatures((prev) => [...prev.slice(-11), next.signature]);
    },
    [
      currentDrill?.card.inputMode,
      drillPreviousInputMode,
      drillRecentSignatures,
      drillStatsMap,
      settings.drillAdaptiveWeighting,
      settings.drillEnabledTopics,
      settings.drillInputFilter,
    ]
  );

  const handleChangeDrillAdvanceMode = useCallback(
    (mode: DrillAdvanceMode) => {
      void handleUpdateSettings({ drillAdvanceMode: mode });
    },
    [handleUpdateSettings]
  );

  const handleResetDrillStats = useCallback(async () => {
    await resetDrillStats();
    setDrillStatsMap(new Map());
  }, []);

  const handleOpenTheoryForTopic = useCallback(
    (returnTo: 'drills' | 'study', subTopic?: string) => {
      setTheoryReturnTarget(returnTo);
      if (subTopic) {
        setTheoryJumpTarget({
          lessonId: getTheoryLessonForTopic(subTopic),
          nonce: Date.now(),
        });
      }
      setActiveTab('theory');
    },
    []
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Shared Application Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-zinc-800/80 pb-2">
          <button
            type="button"
            onClick={() => {
              setViewingDrill(false);
              setActiveTab('drills');
            }}
            title="Return to Musica Home"
            className="flex items-center gap-2.5 rounded-xl pr-2 text-left transition hover:opacity-90 focus:outline-none"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 ring-1 ring-indigo-500/30">
              <Music className="h-4 w-4 text-indigo-400" />
            </div>
            <h1 className="text-base font-bold tracking-tight text-zinc-50 leading-tight">
              Musica
            </h1>
          </button>

          {/* Primary Navigation */}
          <nav
            aria-label="Primary Views"
            className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1"
          >
            <button
              type="button"
              onClick={() => setActiveTab('drills')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'drills'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              {viewingDrill && currentDrill ? 'Drilling' : 'Drills'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('study')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'study'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              {viewingSession ? 'Study Session' : 'Flashcards'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sight-reading')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'sight-reading'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Music2 className="h-3.5 w-3.5" />
              Sight-Reading
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('theory')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'theory'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" />
              Theory Guide
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sandbox')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'sandbox'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Piano className="h-3.5 w-3.5" />
              Piano Sandbox
            </button>
          </nav>

          {/* Status & Audio Quick Controls (anchored right) */}
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {/* Audio Status & Quick Timbre Cycler */}
            <button
              type="button"
              onClick={() => {
                if (!piano.audioUnlocked) {
                  void piano.unlockAudio();
                  return;
                }
                const cycle = ['grand-piano', 'warm-piano', 'electric-piano'] as const;
                const nextTimbre =
                  cycle[(cycle.indexOf(piano.timbre) + 1) % cycle.length] ?? 'grand-piano';
                piano.setTimbre(nextTimbre);
              }}
              title={
                piano.audioUnlocked
                  ? 'Click to cycle piano sound (Grand Piano → Warm Synth → Electric Piano)'
                  : 'Click to enable audio'
              }
              className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                piano.audioUnlocked
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400/50 hover:bg-emerald-500/20'
                  : 'border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  piano.audioUnlocked ? 'bg-emerald-400' : 'animate-pulse bg-amber-400'
                }`}
              />
              {piano.audioUnlocked
                ? piano.timbre === 'grand-piano'
                  ? piano.samplerState === 'loaded'
                    ? 'Grand Piano'
                    : piano.samplerState === 'loading'
                      ? 'Loading Piano…'
                      : 'Grand (Synth)'
                  : piano.timbre === 'warm-piano'
                    ? 'Warm Synth'
                    : 'Electric Piano'
                : 'Enable Audio'}
            </button>

            {/* Unmissable Mute Toggle */}
            <button
              type="button"
              onClick={() => piano.setMuted(!piano.muted)}
              title={piano.muted ? 'Unmute Audio' : 'Mute Audio'}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                piano.muted
                  ? 'border-rose-500/50 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white'
              }`}
            >
              {piano.muted ? (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                  <span>Muted</span>
                </>
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-indigo-400" />
              )}
            </button>

            {/* MIDI Status & Rescan */}
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs">
              <Radio
                className={`h-3.5 w-3.5 ${
                  piano.midiDevices.length > 0
                    ? 'text-emerald-400'
                    : piano.midiStatus === 'ready'
                      ? 'text-zinc-500'
                      : 'text-amber-400'
                }`}
              />
              {piano.midiStatus === 'ready' && piano.midiDevices.length > 0 ? (
                <select
                  aria-label="MIDI Input Device"
                  value={piano.selectedMidiDeviceId ?? ''}
                  onChange={(e) => piano.setSelectedMidiDeviceId(e.target.value || null)}
                  className="bg-transparent text-xs font-medium text-zinc-200 focus:outline-none"
                >
                  <option value="" className="bg-zinc-900">
                    All MIDI ({piano.midiDevices.length})
                  </option>
                  {piano.midiDevices.map((d) => (
                    <option key={d.id} value={d.id} className="bg-zinc-900">
                      {d.name}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => void piano.rescanMidi()}
                  title={
                    piano.midiError ??
                    'Click to rescan USB MIDI devices. On Windows, close DAWs like FL Studio or refresh Chrome/Edge after plugging in.'
                  }
                  className="inline-flex items-center gap-1.5 text-zinc-400 transition hover:text-zinc-100"
                >
                  <span>
                    {piano.midiStatus === 'ready'
                      ? 'No MIDI'
                      : piano.midiStatus === 'denied'
                        ? 'MIDI Blocked'
                        : 'MIDI Off'}
                  </span>
                  <RefreshCw className="h-3 w-3 opacity-70" />
                </button>
              )}
            </div>

            {/* Install Desktop PWA Button (shown when browser allows install) */}
            {installPrompt && (
              <button
                type="button"
                onClick={() => void handleInstallApp()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
              >
                <Download className="h-3.5 w-3.5" />
                Install App
              </button>
            )}

            {/* How to Play & Shortcuts (?) Button */}
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              aria-label="How to Play & Shortcuts"
              title="How to Play, Controls & Shortcuts"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-indigo-500/50 hover:bg-zinc-800 hover:text-indigo-200"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Active View — Drills & StudySession stay mounted when visiting Theory Guide */}
        {!dbLoaded ? (
          <div className="flex items-center justify-center py-20 text-sm text-zinc-400">
            Loading local database…
          </div>
        ) : (
          <>
            {activeTab === 'drills' && !viewingDrill && (
              <DrillsPage
                settings={settings}
                drillStatsMap={drillStatsMap}
                hasPausedDrill={Boolean(currentDrill)}
                onUpdateSettings={handleUpdateSettings}
                onStartDrills={handleStartDrills}
                onResumeDrills={handleResumeDrills}
                onResetDrillStats={handleResetDrillStats}
              />
            )}

            {currentDrill && (
              <div className={activeTab === 'drills' && viewingDrill ? 'block' : 'hidden'}>
                <DrillRunner
                  drill={currentDrill}
                  previousInputMode={drillPreviousInputMode}
                  advanceMode={settings.drillAdvanceMode}
                  sessionSolved={drillSessionSolved}
                  sessionFirstTryCorrect={drillSessionClean}
                  currentStreak={drillCurrentStreak}
                  isActive={activeTab === 'drills' && viewingDrill && !helpOpen}
                  piano={piano}
                  onChangeAdvanceMode={handleChangeDrillAdvanceMode}
                  onRecordResult={handleRecordDrillResult}
                  onNextDrill={() => handleNextDrill(false)}
                  onSkipDrill={() => handleNextDrill(true)}
                  onExitToSetup={() => setViewingDrill(false)}
                  onOpenTheoryGuide={(subTopic) => handleOpenTheoryForTopic('drills', subTopic)}
                />
              </div>
            )}

            {sessionQueue && (
              <div className={activeTab === 'study' && viewingSession ? 'block' : 'hidden'}>
                <StudySession
                  key={sessionKey}
                  initialQueue={sessionQueue}
                  initialProgressMap={progressMap}
                  settings={settings}
                  isActive={activeTab === 'study' && viewingSession && !helpOpen}
                  piano={piano}
                  onPauseToDashboard={handlePauseToDashboard}
                  onFinishToDashboard={handleFinishToDashboard}
                  onOpenTheoryGuide={(subTopic) => handleOpenTheoryForTopic('study', subTopic)}
                />
              </div>
            )}

            {activeTab === 'study' && !viewingSession && (
              <Dashboard
                settings={settings}
                summary={queueSummary}
                hasPausedSession={Boolean(sessionQueue)}
                onUpdateSettings={handleUpdateSettings}
                onStartSession={handleStartSession}
                onResumeSession={handleResumeSession}
                onAdvanceDay={handleAdvanceDay}
                onOpenTheoryGuide={() => {
                  setTheoryReturnTarget('study');
                  setActiveTab('theory');
                }}
                onDataChanged={handleDataChanged}
              />
            )}

            {activeTab === 'sight-reading' && (
              <SightReadingSandbox piano={piano} isActive={!helpOpen} />
            )}

            {hasVisitedTheory && (
              <div className={activeTab === 'theory' ? 'block' : 'hidden'}>
                <TheoryGuide
                  isActive={activeTab === 'theory'}
                  jumpTarget={theoryJumpTarget}
                  hasActiveSession={
                    theoryReturnTarget === 'drills'
                      ? Boolean(currentDrill)
                      : Boolean(sessionQueue)
                  }
                  returnLabel={
                    theoryReturnTarget === 'drills'
                      ? 'Resume Drill Session'
                      : 'Resume Study Session'
                  }
                  onReturnToSession={() => {
                    if (theoryReturnTarget === 'drills' && currentDrill) {
                      setViewingDrill(true);
                      setActiveTab('drills');
                    } else if (sessionQueue) {
                      setViewingSession(true);
                      setActiveTab('study');
                    }
                  }}
                />
              </div>
            )}

            {activeTab === 'sandbox' && <InputSandbox piano={piano} />}
          </>
        )}
      </div>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}

export default App;
