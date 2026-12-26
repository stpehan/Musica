import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  Download,
  HelpCircle,
  LayoutDashboard,
  Music,
  Music2,
  Piano,
  Radio,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HelpModal } from './components/HelpModal';
import { InputSandbox } from './components/InputSandbox';
import {
  DEFAULT_USER_SETTINGS,
  getAllProgressMap,
  getOrInitSettings,
  getTodayReviewLogs,
  saveUserSettings,
} from './db/database';
import type { CardDefinition, CardProgress, ReviewLog, UserSettings } from './db/types';
import { CURRICULUM_CARDS } from './engine/curriculum';
import { buildStudyQueue, getEffectiveNowMs } from './engine/srs';
import { usePianoInput } from './hooks/usePianoInput';
import { Dashboard } from './pages/Dashboard';
import { SightReadingSandbox } from './pages/SightReadingSandbox';
import { StudySession } from './pages/StudySession';
import { TheoryGuide } from './pages/TheoryGuide';

type ActiveTab = 'study' | 'sight-reading' | 'theory' | 'sandbox';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('study');
  const [helpOpen, setHelpOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [progressMap, setProgressMap] = useState<Map<string, CardProgress>>(() => new Map());
  const [todayLogs, setTodayLogs] = useState<ReviewLog[]>([]);
  const [dbLoaded, setDbLoaded] = useState(false);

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
    const [loadedProgress, loadedLogs] = await Promise.all([
      getAllProgressMap(),
      getTodayReviewLogs(effectiveNow),
    ]);
    setSettings(loadedSettings);
    setProgressMap(loadedProgress);
    setTodayLogs(loadedLogs);

    if (!hydratedPrefsRef.current) {
      hydratedPrefsRef.current = true;
      piano.setVolumeDb(loadedSettings.volumeDb);
      piano.setLatchMode(loadedSettings.qwertyLatchMode);
      piano.setSelectedMidiDeviceId(loadedSettings.preferredMidiInputId);
    }

    setDbLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void refreshFromDb();
  }, [refreshFromDb]);

  // Persist user audio volume, latch mode, and MIDI device selection to Dexie
  useEffect(() => {
    if (!dbLoaded || !hydratedPrefsRef.current) return;
    if (
      settings.volumeDb === piano.volumeDb &&
      settings.qwertyLatchMode === piano.latchMode &&
      settings.preferredMidiInputId === piano.selectedMidiDeviceId
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      void saveUserSettings({
        volumeDb: piano.volumeDb,
        qwertyLatchMode: piano.latchMode,
        preferredMidiInputId: piano.selectedMidiDeviceId,
      }).then(setSettings);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [
    dbLoaded,
    piano.latchMode,
    piano.selectedMidiDeviceId,
    piano.volumeDb,
    settings.preferredMidiInputId,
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
    } else if (activeTab === 'theory' || (activeTab === 'study' && !viewingSession)) {
      piano.setQwertyActive(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, helpOpen, viewingSession]);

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

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Shared Application Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-zinc-800/80 pb-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 ring-1 ring-indigo-500/30">
              <Music className="h-4 w-4 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-zinc-50 leading-tight">
                Musica
              </h1>
              <p className="hidden text-[11px] text-zinc-400 xl:block">
                Music Theory SRS &amp; Piano Trainer
              </p>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav
            aria-label="Primary Views"
            className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1"
          >
            <button
              type="button"
              onClick={() => setActiveTab('study')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'study'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              {viewingSession ? 'Study Session' : 'Dashboard'}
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
            {/* Audio Status */}
            <button
              type="button"
              onClick={() => void piano.unlockAudio()}
              className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                piano.audioUnlocked
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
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
                      : 'Synth Ready'
                  : 'Audio Ready'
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

        {/* Active View — StudySession stays mounted when paused or visiting Theory Guide */}
        {!dbLoaded ? (
          <div className="flex items-center justify-center py-20 text-sm text-zinc-400">
            Loading local SRS database…
          </div>
        ) : (
          <>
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
                  onOpenTheoryGuide={() => setActiveTab('theory')}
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
                onOpenTheoryGuide={() => setActiveTab('theory')}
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
                  hasActiveSession={Boolean(sessionQueue)}
                  onReturnToSession={() => {
                    setViewingSession(true);
                    setActiveTab('study');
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
