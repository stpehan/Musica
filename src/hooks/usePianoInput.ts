import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chord, Interval, Midi, Note } from 'tonal';
import { pianoAudio, type PianoTimbre, type SamplerLoadState } from '../engine/audio';
import { WebMidiController, type MidiDeviceInfo, type MidiStatus } from '../engine/midi';
import {
  CODE_TO_QWERTY_KEY,
  MAX_OCTAVE_SHIFT,
  MIN_OCTAVE_SHIFT,
  getBaseMidiForOctaveShift,
  isEditableEventTarget,
} from '../engine/qwerty';

export type InputSource = 'midi' | 'qwerty' | 'pointer';

export interface LastInputEvent {
  source: InputSource;
  midi: number;
  noteName: string;
  velocity: number;
  timestamp: number;
}

export interface UsePianoInputOptions {
  /** Disable QWERTY piano bindings when e.g. a modal or text-answer card owns the keyboard */
  qwertyEnabled?: boolean;
}

export interface ActiveNoteTheory {
  sortedMidis: number[];
  noteNames: string[];
  intervalLabel: string | null;
  detectedChords: string[];
  singleNoteFrequencyHz: number | null;
}

const INTERVAL_FULL_NAMES: Record<string, string> = {
  '1P': 'Unison',
  '2m': 'Minor 2nd',
  '2M': 'Major 2nd',
  '3m': 'Minor 3rd',
  '3M': 'Major 3rd',
  '4P': 'Perfect 4th',
  '4A': 'Augmented 4th / Tritone',
  '5d': 'Diminished 5th / Tritone',
  '5P': 'Perfect 5th',
  '6m': 'Minor 6th',
  '6M': 'Major 6th',
  '7m': 'Minor 7th',
  '7M': 'Major 7th',
  '8P': 'Octave',
  '9m': 'Minor 9th',
  '9M': 'Major 9th',
  '10m': 'Minor 10th',
  '10M': 'Major 10th',
  '11P': 'Perfect 11th',
  '12P': 'Perfect 12th',
};

export function usePianoInput(options: UsePianoInputOptions = {}) {
  const { qwertyEnabled = true } = options;

  const [octaveShift, setOctaveShiftState] = useState(0);
  const [qwertyActive, setQwertyActive] = useState(qwertyEnabled);
  const [latchMode, setLatchModeState] = useState(false);
  const [sustainEngaged, setSustainEngaged] = useState(false);

  const [heldNotes, setHeldNotes] = useState<Set<number>>(() => new Set());
  const [sustainedNotes, setSustainedNotes] = useState<Set<number>>(() => new Set());
  const [latchedNotes, setLatchedNotes] = useState<Set<number>>(() => new Set());

  const [audioUnlocked, setAudioUnlocked] = useState(() => pianoAudio.isUnlocked());
  const [timbre, setTimbreState] = useState<PianoTimbre>(() => pianoAudio.getTimbre());
  const [samplerState, setSamplerState] = useState<SamplerLoadState>(() =>
    pianoAudio.getSamplerState()
  );
  const [volumeDb, setVolumeDbState] = useState(-4);
  const [muted, setMutedState] = useState(false);

  const [midiStatus, setMidiStatus] = useState<MidiStatus>('idle');
  const [midiError, setMidiError] = useState<string | undefined>(undefined);
  const [midiDevices, setMidiDevices] = useState<MidiDeviceInfo[]>([]);
  const [selectedMidiDeviceId, setSelectedMidiDeviceIdState] = useState<string | null>(null);

  const [lastEvent, setLastEvent] = useState<LastInputEvent | null>(null);

  // Refs for synchronous source tracking (prevents stuck notes across octave shifts & multi-source overlap)
  const octaveShiftRef = useRef(octaveShift);
  octaveShiftRef.current = octaveShift;

  const latchModeRef = useRef(latchMode);
  latchModeRef.current = latchMode;

  const sustainRef = useRef(sustainEngaged);
  sustainRef.current = sustainEngaged;

  const qwertyCodeToMidiRef = useRef<Map<string, number>>(new Map());
  const midiHeldRef = useRef<Set<number>>(new Set());
  const pointerHeldRef = useRef<Set<number>>(new Set());
  const sustainedRef = useRef<Set<number>>(new Set());
  const latchedRef = useRef<Set<number>>(new Set());
  const midiControllerRef = useRef<WebMidiController | null>(null);

  const recomputeHeldState = useCallback(() => {
    const union = new Set<number>();
    for (const midi of qwertyCodeToMidiRef.current.values()) union.add(midi);
    for (const midi of midiHeldRef.current) union.add(midi);
    for (const midi of pointerHeldRef.current) union.add(midi);
    setHeldNotes(union);
    return union;
  }, []);

  const isHeldByAnySource = useCallback((midi: number): boolean => {
    if (midiHeldRef.current.has(midi) || pointerHeldRef.current.has(midi)) return true;
    for (const m of qwertyCodeToMidiRef.current.values()) {
      if (m === midi) return true;
    }
    return false;
  }, []);

  const triggerNoteOn = useCallback(
    (midi: number, velocity: number, source: InputSource) => {
      if (midi < 0 || midi > 127) return;

      const noteName = Midi.midiToNoteName(midi, { sharps: true });
      setLastEvent({
        source,
        midi,
        noteName,
        velocity,
        timestamp: Date.now(),
      });

      // In Latch Mode for QWERTY/pointer, pressing toggles the note in the latched chord set
      if (latchModeRef.current && source !== 'midi') {
        const nextLatched = new Set(latchedRef.current);
        if (nextLatched.has(midi)) {
          nextLatched.delete(midi);
          pianoAudio.noteOff(midi);
        } else {
          nextLatched.add(midi);
          pianoAudio.noteOn(midi, velocity);
          // Short preview release so latched tones don't drone endlessly
          window.setTimeout(() => {
            if (!isHeldByAnySource(midi)) {
              pianoAudio.noteOff(midi);
            }
          }, 550);
        }
        latchedRef.current = nextLatched;
        setLatchedNotes(new Set(nextLatched));
        return;
      }

      if (source === 'midi') {
        midiHeldRef.current.add(midi);
      } else if (source === 'pointer') {
        pointerHeldRef.current.add(midi);
      }

      if (sustainedRef.current.has(midi)) {
        sustainedRef.current.delete(midi);
        setSustainedNotes(new Set(sustainedRef.current));
      }

      recomputeHeldState();
      pianoAudio.noteOn(midi, velocity);
    },
    [isHeldByAnySource, recomputeHeldState]
  );

  const triggerNoteOff = useCallback(
    (midi: number, source: InputSource) => {
      if (latchModeRef.current && source !== 'midi') {
        return;
      }

      if (source === 'midi') {
        midiHeldRef.current.delete(midi);
      } else if (source === 'pointer') {
        pointerHeldRef.current.delete(midi);
      }

      recomputeHeldState();

      if (isHeldByAnySource(midi)) {
        return;
      }

      if (sustainRef.current) {
        sustainedRef.current.add(midi);
        setSustainedNotes(new Set(sustainedRef.current));
      } else {
        pianoAudio.noteOff(midi);
      }
    },
    [isHeldByAnySource, recomputeHeldState]
  );

  const handleSustainChange = useCallback(
    (engaged: boolean) => {
      sustainRef.current = engaged;
      setSustainEngaged(engaged);

      if (!engaged && sustainedRef.current.size > 0) {
        for (const midi of sustainedRef.current) {
          if (!isHeldByAnySource(midi)) {
            pianoAudio.noteOff(midi);
          }
        }
        sustainedRef.current.clear();
        setSustainedNotes(new Set());
      }
    },
    [isHeldByAnySource]
  );

  const clearLatchedNotes = useCallback(() => {
    for (const midi of latchedRef.current) {
      pianoAudio.noteOff(midi);
    }
    latchedRef.current.clear();
    setLatchedNotes(new Set());
  }, []);

  const playLatchedChord = useCallback(() => {
    const midis = Array.from(latchedRef.current).sort((a, b) => a - b);
    if (midis.length > 0) {
      pianoAudio.playChord(midis, '2n', 0.8);
    }
  }, []);

  const clearInputStateOnly = useCallback(() => {
    qwertyCodeToMidiRef.current.clear();
    midiHeldRef.current.clear();
    pointerHeldRef.current.clear();
    sustainedRef.current.clear();
    latchedRef.current.clear();
    sustainRef.current = false;

    setHeldNotes(new Set());
    setSustainedNotes(new Set());
    setLatchedNotes(new Set());
    setSustainEngaged(false);
  }, []);

  const panicReleaseAll = useCallback(() => {
    clearInputStateOnly();
    pianoAudio.stopScheduledPlayback();
  }, [clearInputStateOnly]);

  const shiftOctave = useCallback((delta: number) => {
    setOctaveShiftState((prev) =>
      Math.max(MIN_OCTAVE_SHIFT, Math.min(MAX_OCTAVE_SHIFT, prev + delta))
    );
  }, []);

  const setOctaveShift = useCallback((target: number) => {
    setOctaveShiftState(Math.max(MIN_OCTAVE_SHIFT, Math.min(MAX_OCTAVE_SHIFT, target)));
  }, []);

  const setLatchMode = useCallback(
    (enabled: boolean) => {
      latchModeRef.current = enabled;
      setLatchModeState(enabled);
      if (!enabled) {
        clearLatchedNotes();
      }
    },
    [clearLatchedNotes]
  );

  const unlockAudio = useCallback(async () => {
    const ok = await pianoAudio.unlock();
    setAudioUnlocked(ok);
    return ok;
  }, []);

  const setTimbre = useCallback((next: PianoTimbre) => {
    pianoAudio.setTimbre(next);
    setTimbreState(next);
  }, []);

  const setVolumeDb = useCallback((db: number) => {
    pianoAudio.setVolumeDb(db);
    setVolumeDbState(db);
  }, []);

  const setMuted = useCallback((next: boolean) => {
    pianoAudio.setMuted(next);
    setMutedState(next);
  }, []);

  const setSelectedMidiDeviceId = useCallback((deviceId: string | null) => {
    setSelectedMidiDeviceIdState(deviceId);
    midiControllerRef.current?.setSelectedDeviceId(deviceId);
  }, []);

  const rescanMidi = useCallback(async () => {
    if (!midiControllerRef.current) return 'idle' as MidiStatus;
    return midiControllerRef.current.rescan();
  }, []);

  // Track audio unlock & grand piano sample loading status
  useEffect(() => {
    const unsubUnlock = pianoAudio.onUnlockChange(setAudioUnlocked);
    const unsubSampler = pianoAudio.onSamplerStateChange(setSamplerState);
    return () => {
      unsubUnlock();
      unsubSampler();
    };
  }, []);

  // Connect Web MIDI API on mount
  useEffect(() => {
    const controller = new WebMidiController({
      onNoteOn: (midi, velocity) => triggerNoteOn(midi, velocity, 'midi'),
      onNoteOff: (midi) => triggerNoteOff(midi, 'midi'),
      onSustainChange: (engaged) => handleSustainChange(engaged),
      onDevicesChange: (devices) => setMidiDevices(devices),
      onStatusChange: (status, err) => {
        setMidiStatus(status);
        setMidiError(err);
      },
    });
    midiControllerRef.current = controller;
    void controller.connect();

    // Re-sync MIDI ports when returning focus to the window (helps Windows USB hot-plugging)
    const handleFocus = () => {
      controller.syncNow();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
      controller.disconnect();
      midiControllerRef.current = null;
    };
  }, [handleSustainChange, triggerNoteOff, triggerNoteOn]);

  // Attach physical `event.code` FL Studio QWERTY keyboard listeners
  useEffect(() => {
    if (!qwertyEnabled || !qwertyActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableEventTarget(e.target)) return;

      // Octave shifting
      if (e.code === 'BracketLeft' || e.code === 'ArrowLeft') {
        e.preventDefault();
        if (!e.repeat) shiftOctave(-1);
        return;
      }
      if (e.code === 'BracketRight' || e.code === 'ArrowRight') {
        e.preventDefault();
        if (!e.repeat) shiftOctave(1);
        return;
      }

      // Latch Mode controls
      if (e.code === 'Tab') {
        e.preventDefault();
        if (!e.repeat) setLatchMode(!latchModeRef.current);
        return;
      }
      if (latchModeRef.current && (e.code === 'Escape' || e.code === 'Backspace')) {
        e.preventDefault();
        if (!e.repeat) clearLatchedNotes();
        return;
      }
      if (latchModeRef.current && e.code === 'Enter') {
        e.preventDefault();
        if (!e.repeat) playLatchedChord();
        return;
      }

      const spec = CODE_TO_QWERTY_KEY.get(e.code);
      if (!spec) return;

      e.preventDefault();
      if (e.repeat) return;

      const midi = getBaseMidiForOctaveShift(octaveShiftRef.current) + spec.semitoneOffset;
      if (midi < 0 || midi > 127) return;

      if (!latchModeRef.current) {
        // Store the exact MIDI triggered for this physical key so octave-shifting while holding never sticks
        qwertyCodeToMidiRef.current.set(e.code, midi);
      }
      triggerNoteOn(midi, 0.82, 'qwerty');
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const triggeredMidi = qwertyCodeToMidiRef.current.get(e.code);
      if (triggeredMidi === undefined) return;

      qwertyCodeToMidiRef.current.delete(e.code);
      triggerNoteOff(triggeredMidi, 'qwerty');
    };

    const handleWindowBlur = () => {
      if (qwertyCodeToMidiRef.current.size === 0) return;
      const released = Array.from(qwertyCodeToMidiRef.current.values());
      qwertyCodeToMidiRef.current.clear();
      for (const midi of released) {
        triggerNoteOff(midi, 'qwerty');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);

      // Crucial: clear logical held state when detaching listeners (e.g., card resolved)
      // WITHOUT cutting the piano audio abruptly so the winning note/chord rings out naturally.
      if (qwertyCodeToMidiRef.current.size > 0) {
        qwertyCodeToMidiRef.current.clear();
        recomputeHeldState();
      }
    };
  }, [clearLatchedNotes, playLatchedChord, qwertyActive, qwertyEnabled, recomputeHeldState, setLatchMode, shiftOctave, triggerNoteOff, triggerNoteOn]);

  // Safety cleanup on unmount
  useEffect(() => {
    return () => {
      pianoAudio.releaseAll();
    };
  }, []);

  const activeNoteTheory: ActiveNoteTheory = useMemo(() => {
    const union = new Set<number>([...heldNotes, ...sustainedNotes, ...latchedNotes]);
    const sortedMidis = Array.from(union).sort((a, b) => a - b);
    const noteNames = sortedMidis.map((m) => Midi.midiToNoteName(m, { sharps: true }));

    let intervalLabel: string | null = null;
    if (sortedMidis.length === 2) {
      const dist = Interval.distance(noteNames[0], noteNames[1]);
      if (dist) {
        const pretty = INTERVAL_FULL_NAMES[dist];
        intervalLabel = pretty ? `${pretty} (${dist})` : dist;
      }
    }

    let detectedChords: string[] = [];
    if (sortedMidis.length >= 2) {
      const pitchClasses = noteNames.map((n) => Note.pitchClass(n));
      // Preserve bass note first while deduplicating pitch classes for accurate inversion detection
      const uniquePitchClasses: string[] = [];
      for (const pc of pitchClasses) {
        if (!uniquePitchClasses.includes(pc)) {
          uniquePitchClasses.push(pc);
        }
      }
      if (uniquePitchClasses.length >= 2) {
        detectedChords = Chord.detect(uniquePitchClasses);
      }
    }

    const singleNoteFrequencyHz =
      sortedMidis.length === 1 ? Math.round(Midi.midiToFreq(sortedMidis[0]) * 10) / 10 : null;

    return {
      sortedMidis,
      noteNames,
      intervalLabel,
      detectedChords,
      singleNoteFrequencyHz,
    };
  }, [heldNotes, latchedNotes, sustainedNotes]);

  const pointerNoteOn = useCallback(
    (midi: number) => triggerNoteOn(midi, 0.82, 'pointer'),
    [triggerNoteOn]
  );

  const pointerNoteOff = useCallback(
    (midi: number) => triggerNoteOff(midi, 'pointer'),
    [triggerNoteOff]
  );

  return {
    // Keyboard & pitch state
    octaveShift,
    shiftOctave,
    setOctaveShift,
    qwertyActive,
    setQwertyActive,
    baseMidi: getBaseMidiForOctaveShift(octaveShift),
    heldNotes,
    sustainedNotes,
    latchedNotes,
    sustainEngaged,
    latchMode,
    setLatchMode,
    clearLatchedNotes,
    playLatchedChord,
    clearInputStateOnly,
    panicReleaseAll,

    // Pointer handlers for VirtualPiano
    pointerNoteOn,
    pointerNoteOff,

    // Music theory readout
    activeNoteTheory,
    lastEvent,

    // Audio controls
    audioUnlocked,
    unlockAudio,
    timbre,
    setTimbre,
    samplerState,
    volumeDb,
    setVolumeDb,
    muted,
    setMuted,

    // MIDI state
    midiStatus,
    midiError,
    midiDevices,
    selectedMidiDeviceId,
    setSelectedMidiDeviceId,
    rescanMidi,
  };
}
