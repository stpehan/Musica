import * as Tone from 'tone';

export type PianoTimbre = 'grand-piano' | 'warm-piano' | 'electric-piano';
export type SamplerLoadState = 'idle' | 'loading' | 'loaded' | 'error';

type UnlockListener = (unlocked: boolean) => void;
type SamplerListener = (state: SamplerLoadState) => void;

const SALAMANDER_BASE_URL = 'https://tonejs.github.io/audio/salamander/';
const SALAMANDER_URLS: Record<string, string> = {
  C2: 'C2.mp3',
  'F#2': 'Fs2.mp3',
  C3: 'C3.mp3',
  'F#3': 'Fs3.mp3',
  C4: 'C4.mp3',
  'F#4': 'Fs4.mp3',
  C5: 'C5.mp3',
  'F#5': 'Fs5.mp3',
  C6: 'C6.mp3',
};

/**
 * Low-latency Tone.js polyphonic piano engine.
 * - Default `'grand-piano'` uses Tone.Sampler with sparse Salamander Grand Piano samples,
 *   transparently falling back to `'warm-piano'` while loading or offline.
 * - Handles Web Audio autoplay policy via explicit unlock() + gesture auto-resume.
 * - Routes voices through a warm filter, light reverb, volume node, and safety limiter.
 */
class PianoAudioEngine {
  private synth: Tone.PolySynth | null = null;
  private uiSynth: Tone.Synth | null = null;
  private sampler: Tone.Sampler | null = null;
  private filter: Tone.Filter | null = null;
  private reverb: Tone.Reverb | null = null;
  private volumeNode: Tone.Volume | null = null;
  private limiter: Tone.Limiter | null = null;

  private timbre: PianoTimbre = 'grand-piano';
  private samplerState: SamplerLoadState = 'idle';
  private volumeDb = -4;
  private muted = false;
  private unlocked = false;
  private unlockListeners = new Set<UnlockListener>();
  private samplerListeners = new Set<SamplerListener>();
  private scheduledTimers: number[] = [];
  private playbackGeneration = 0;
  private samplerReadyPromise: Promise<boolean> | null = null;

  private ensureGraph(): void {
    if (this.volumeNode) return;

    this.limiter = new Tone.Limiter(-1.5).toDestination();
    this.volumeNode = new Tone.Volume(this.muted ? -Infinity : this.volumeDb).connect(this.limiter);
    this.reverb = new Tone.Reverb({ decay: 1.5, preDelay: 0.01, wet: 0.14 }).connect(this.volumeNode);
    this.filter = new Tone.Filter({ frequency: 3200, type: 'lowpass', rolloff: -12 }).connect(this.reverb);

    // Always build a fallback synth so immediate/offline playback never drops notes
    this.synth = this.createSynthForTimbre(this.timbre === 'electric-piano' ? 'electric-piano' : 'warm-piano');
    this.synth.connect(this.filter);

    // Lightweight dedicated synth for subtle right/wrong UI pop feedback (never interrupts ringing piano)
    this.uiSynth = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.004, decay: 0.08, sustain: 0, release: 0.06 },
    }).connect(this.volumeNode);

    if (this.timbre === 'grand-piano') {
      this.ensureGrandPianoSampler();
    }
  }

  /**
   * Begins fetching & decoding Salamander Grand Piano samples eagerly on app startup
   * (fetching audio buffers does not require a user gesture) so the very first note
   * the user plays is a real grand piano instead of a fallback synth.
   */
  public preloadGrandPiano(): void {
    this.ensureGraph();
    this.ensureGrandPianoSampler();
  }

  private ensureGrandPianoSampler(): void {
    if (this.sampler || this.samplerState === 'loading' || !this.reverb) return;

    this.setSamplerState('loading');
    this.samplerReadyPromise = new Promise<boolean>((resolve) => {
      this.sampler = new Tone.Sampler({
        urls: SALAMANDER_URLS,
        baseUrl: SALAMANDER_BASE_URL,
        release: 1.4,
        onload: () => {
          this.setSamplerState('loaded');
          resolve(true);
        },
        onerror: () => {
          this.setSamplerState('error');
          resolve(false);
        },
      }).connect(this.reverb!);
    });
  }

  private createSynthForTimbre(timbre: 'warm-piano' | 'electric-piano'): Tone.PolySynth {
    if (timbre === 'electric-piano') {
      return new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: 2,
        modulationIndex: 1.6,
        oscillator: { type: 'sine' },
        modulation: { type: 'triangle' },
        envelope: {
          attack: 0.006,
          decay: 1.2,
          sustain: 0.22,
          release: 0.9,
        },
        modulationEnvelope: {
          attack: 0.004,
          decay: 0.35,
          sustain: 0.08,
          release: 0.4,
        },
      });
    }

    // Piano-like percussive FM fallback if offline or samples fail
    return new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 1,
      modulationIndex: 2.4,
      oscillator: { type: 'triangle' },
      modulation: { type: 'sine' },
      envelope: {
        attack: 0.004,
        decay: 1.4,
        sustain: 0.12,
        release: 0.9,
      },
      modulationEnvelope: {
        attack: 0.002,
        decay: 0.22,
        sustain: 0.04,
        release: 0.3,
      },
    });
  }

  private getActiveInstrument(): Tone.Sampler | Tone.PolySynth | null {
    if (this.timbre === 'grand-piano' && this.sampler && this.sampler.loaded) {
      return this.sampler;
    }
    return this.synth;
  }

  private setSamplerState(next: SamplerLoadState): void {
    this.samplerState = next;
    for (const listener of this.samplerListeners) {
      listener(next);
    }
  }

  public getSamplerState(): SamplerLoadState {
    return this.samplerState;
  }

  public onSamplerStateChange(listener: SamplerListener): () => void {
    this.samplerListeners.add(listener);
    listener(this.samplerState);
    return () => {
      this.samplerListeners.delete(listener);
    };
  }

  public isUnlocked(): boolean {
    const running = Tone.getContext().state === 'running';
    if (running !== this.unlocked) {
      this.unlocked = running;
      this.notifyUnlock();
    }
    return this.unlocked;
  }

  public onUnlockChange(listener: UnlockListener): () => void {
    this.unlockListeners.add(listener);
    listener(this.isUnlocked());
    return () => {
      this.unlockListeners.delete(listener);
    };
  }

  private notifyUnlock(): void {
    for (const listener of this.unlockListeners) {
      listener(this.unlocked);
    }
  }

  /** Must be called from a user gesture (click/keydown/pointerdown) to unlock Web Audio. */
  public async unlock(): Promise<boolean> {
    try {
      this.ensureGraph();
      if (Tone.getContext().state !== 'running') {
        await Tone.start();
      }
      this.unlocked = Tone.getContext().state === 'running';
      this.notifyUnlock();

      // If Grand Piano samples are mid-flight, wait briefly so the first click plays real piano
      if (this.timbre === 'grand-piano' && this.samplerState === 'loading' && this.samplerReadyPromise) {
        await Promise.race([
          this.samplerReadyPromise,
          new Promise<void>((resolve) => window.setTimeout(resolve, 1200)),
        ]);
      }

      return this.unlocked;
    } catch {
      return false;
    }
  }

  public setTimbre(timbre: PianoTimbre): void {
    if (this.timbre === timbre) return;
    this.timbre = timbre;
    if (!this.filter) return;

    this.releaseAll();

    if (timbre === 'grand-piano') {
      this.ensureGrandPianoSampler();
      return;
    }

    if (this.synth) {
      this.synth.disconnect();
      this.synth.dispose();
    }
    this.synth = this.createSynthForTimbre(timbre);
    this.synth.connect(this.filter);
  }

  public getTimbre(): PianoTimbre {
    return this.timbre;
  }

  public setVolumeDb(db: number): void {
    this.volumeDb = Math.max(-36, Math.min(0, db));
    if (this.volumeNode && !this.muted) {
      this.volumeNode.volume.rampTo(this.volumeDb, 0.03);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.volumeNode) {
      this.volumeNode.mute = muted;
    }
  }

  public noteOn(midi: number, velocity = 0.8): void {
    this.ensureGraph();
    const clampedVelocity = Math.max(0.08, Math.min(1, velocity));
    const noteName = Tone.Midi(midi).toNote();

    // On the very first gesture on page load, wait briefly for AudioContext + Grand Piano samples
    if (
      Tone.getContext().state !== 'running' ||
      (this.timbre === 'grand-piano' && this.samplerState === 'loading')
    ) {
      void this.unlock().then(() => {
        const inst = this.getActiveInstrument();
        inst?.triggerAttack(noteName, Tone.now(), clampedVelocity);
      });
      return;
    }

    const inst = this.getActiveInstrument();
    if (!inst) return;
    inst.triggerAttack(noteName, Tone.now(), clampedVelocity);
  }

  public noteOff(midi: number): void {
    const noteName = Tone.Midi(midi).toNote();
    const now = Tone.now();
    // Release slightly after very short clicks so piano tones bloom naturally instead of clipping abruptly
    const releaseTime = now + 0.12;
    this.sampler?.triggerRelease(noteName, releaseTime);
    this.synth?.triggerRelease(noteName, releaseTime);
  }

  /** Cancels any in-progress melody/arpeggio sequence and silences ringing voices. */
  public stopScheduledPlayback(): void {
    this.playbackGeneration++;
    for (const id of this.scheduledTimers) {
      window.clearTimeout(id);
    }
    this.scheduledTimers = [];
    this.releaseAll();
  }

  public playChord(midis: number[], duration = '2n', velocity = 0.78): void {
    if (midis.length === 0) return;
    this.ensureGraph();
    if (Tone.getContext().state !== 'running') {
      void this.unlock();
    }
    this.stopScheduledPlayback();
    const inst = this.getActiveInstrument();
    if (!inst) return;

    const notes = midis.map((m) => Tone.Midi(m).toNote());
    inst.triggerAttackRelease(notes, duration, Tone.now(), velocity);
  }

  public playArpeggio(midis: number[], stepSeconds = 0.28, noteDuration = '4n'): void {
    if (midis.length === 0) return;
    this.ensureGraph();
    if (Tone.getContext().state !== 'running') {
      void this.unlock();
    }
    this.stopScheduledPlayback();
    const gen = this.playbackGeneration;
    const sorted = [...midis].sort((a, b) => a - b);

    sorted.forEach((midi, idx) => {
      const delayMs = Math.round(idx * stepSeconds * 1000);
      const trigger = () => {
        if (this.playbackGeneration !== gen) return;
        const inst = this.getActiveInstrument();
        if (!inst) return;
        const noteName = Tone.Midi(midi).toNote();
        inst.triggerAttackRelease(noteName, noteDuration, Tone.now(), 0.8);
      };

      if (delayMs === 0) {
        trigger();
      } else {
        const timerId = window.setTimeout(trigger, delayMs);
        this.scheduledTimers.push(timerId);
      }
    });
  }

  /** Plays a rhythmic or melodic sequence of events (cancels any prior sequence first). */
  public playRhythmEvents(
    events: Array<{ midis: number[]; beats: number }>,
    bpm = 96
  ): void {
    if (events.length === 0) return;
    this.ensureGraph();
    if (Tone.getContext().state !== 'running') {
      void this.unlock();
    }
    this.stopScheduledPlayback();
    const gen = this.playbackGeneration;

    const secPerBeat = 60 / bpm;
    let offsetMs = 0;

    for (const ev of events) {
      const durSec = Math.max(0.12, ev.beats * secPerBeat);
      const startMs = Math.round(offsetMs);

      if (ev.midis.length > 0) {
        const midisSnapshot = [...ev.midis];
        const trigger = () => {
          if (this.playbackGeneration !== gen) return;
          const inst = this.getActiveInstrument();
          if (!inst) return;
          const notes = midisSnapshot.map((m) => Tone.Midi(m).toNote());
          inst.triggerAttackRelease(notes, durSec * 0.92, Tone.now(), 0.8);
        };

        if (startMs === 0) {
          trigger();
        } else {
          const timerId = window.setTimeout(trigger, startMs);
          this.scheduledTimers.push(timerId);
        }
      }

      offsetMs += durSec * 1000;
    }
  }

  /**
   * Plays an expressive sequence with exact per-event start times, durations, and velocities.
   * Powers interactive Theory Guide demos (crescendo, sfz, accelerando, ritardando, staccato vs legato, trills, cadences).
   */
  public playTimedEvents(
    events: Array<{ midis: number[]; startMs: number; durationSec: number; velocity?: number }>
  ): void {
    if (events.length === 0) return;
    this.ensureGraph();
    if (Tone.getContext().state !== 'running') {
      void this.unlock();
    }
    this.stopScheduledPlayback();
    const gen = this.playbackGeneration;

    for (const ev of events) {
      if (ev.midis.length === 0) continue;
      const midisSnapshot = [...ev.midis];
      const durSec = Math.max(0.06, ev.durationSec);
      const velocity = Math.max(0.1, Math.min(1, ev.velocity ?? 0.78));
      const startMs = Math.max(0, Math.round(ev.startMs));

      const trigger = () => {
        if (this.playbackGeneration !== gen) return;
        const inst = this.getActiveInstrument();
        if (!inst) return;
        const notes = midisSnapshot.map((m) => Tone.Midi(m).toNote());
        inst.triggerAttackRelease(notes, durSec, Tone.now(), velocity);
      };

      if (startMs === 0) {
        trigger();
      } else {
        const timerId = window.setTimeout(trigger, startMs);
        this.scheduledTimers.push(timerId);
      }
    }
  }

  /** Plays a gentle, crisp upward pop for a correct flashcard answer without cutting piano audio. */
  public playCorrectFeedback(): void {
    this.ensureGraph();
    if (this.muted || Tone.getContext().state !== 'running' || !this.uiSynth) return;
    try {
      const now = Tone.now() + 0.01;
      this.uiSynth.volume.value = -8;
      this.uiSynth.triggerAttackRelease('G5', 0.05, now, 0.55);
      this.uiSynth.triggerAttackRelease('C6', 0.09, now + 0.075, 0.65);
    } catch {
      // Ignore rapid overlapping UI trigger collisions
    }
  }

  /** Plays a soft low thud for a wrong flashcard attempt without being harsh. */
  public playWrongFeedback(): void {
    this.ensureGraph();
    if (this.muted || Tone.getContext().state !== 'running' || !this.uiSynth) return;
    try {
      const now = Tone.now() + 0.01;
      this.uiSynth.volume.value = -6;
      this.uiSynth.triggerAttackRelease('Eb3', 0.055, now, 0.6);
      this.uiSynth.triggerAttackRelease('C3', 0.1, now + 0.08, 0.55);
    } catch {
      // Ignore rapid overlapping UI trigger collisions
    }
  }

  public releaseAll(): void {
    const now = Tone.now();
    this.sampler?.releaseAll(now);
    this.synth?.releaseAll(now);
  }

  public dispose(): void {
    this.stopScheduledPlayback();
    this.sampler?.dispose();
    this.synth?.dispose();
    this.uiSynth?.dispose();
    this.filter?.dispose();
    this.reverb?.dispose();
    this.volumeNode?.dispose();
    this.limiter?.dispose();
    this.sampler = null;
    this.synth = null;
    this.uiSynth = null;
    this.filter = null;
    this.reverb = null;
    this.volumeNode = null;
    this.limiter = null;
  }
}

export const pianoAudio = new PianoAudioEngine();
