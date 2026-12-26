/**
 * Web MIDI API listener with:
 * - NoteOn velocity === 0 treated as NoteOff (common on hardware MIDI keyboards)
 * - Sustain pedal (CC 64) support
 * - Live USB hot-plugging via `midiAccess.onstatechange`
 * - Graceful unsupported / permission-denied states (Safari / Firefox fallback)
 */

export type MidiStatus = 'idle' | 'unsupported' | 'denied' | 'ready';

export interface MidiDeviceInfo {
  id: string;
  name: string;
  manufacturer: string;
  state: string;
  connection: string;
}

export interface MidiCallbacks {
  onNoteOn: (midi: number, velocity: number, deviceId: string) => void;
  onNoteOff: (midi: number, deviceId: string) => void;
  onSustainChange: (engaged: boolean, deviceId: string) => void;
  onDevicesChange: (devices: MidiDeviceInfo[]) => void;
  onStatusChange: (status: MidiStatus, errorMessage?: string) => void;
}

export class WebMidiController {
  private midiAccess: MIDIAccess | null = null;
  private selectedDeviceId: string | null = null; // null = listen to all connected inputs
  private callbacks: MidiCallbacks;
  private boundInputs = new Map<string, MIDIInput>();

  constructor(callbacks: MidiCallbacks) {
    this.callbacks = callbacks;
  }

  public setSelectedDeviceId(deviceId: string | null): void {
    this.selectedDeviceId = deviceId;
  }

  public async connect(): Promise<MidiStatus> {
    if (typeof navigator === 'undefined' || typeof navigator.requestMIDIAccess !== 'function') {
      this.callbacks.onStatusChange(
        'unsupported',
        'Web MIDI is unavailable in this browser. Use Chrome/Edge for MIDI, or play with your QWERTY keyboard.'
      );
      this.callbacks.onDevicesChange([]);
      return 'unsupported';
    }

    try {
      this.midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      this.midiAccess.onstatechange = () => {
        this.syncInputs();
      };
      this.syncInputs();
      this.callbacks.onStatusChange('ready');
      return 'ready';
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'MIDI permission was denied. Check your browser site permissions.';
      this.callbacks.onStatusChange('denied', message);
      this.callbacks.onDevicesChange([]);
      return 'denied';
    }
  }

  public async rescan(): Promise<MidiStatus> {
    this.disconnect();
    return this.connect();
  }

  public syncNow(): void {
    this.syncInputs();
  }

  private syncInputs(): void {
    if (!this.midiAccess) return;

    const currentIds = new Set<string>();
    const devices: MidiDeviceInfo[] = [];

    for (const input of this.midiAccess.inputs.values()) {
      currentIds.add(input.id);
      if (input.state === 'connected') {
        devices.push({
          id: input.id,
          name: input.name || 'Unnamed MIDI Device',
          manufacturer: input.manufacturer || 'Unknown',
          state: input.state,
          connection: input.connection,
        });
      }

      if (!this.boundInputs.has(input.id)) {
        input.onmidimessage = (event) => this.handleMidiMessage(event, input.id);
        this.boundInputs.set(input.id, input);
        // Explicitly open port so Chromium activates the hardware input stream
        if (input.connection === 'closed') {
          void input.open().catch(() => {
            // Port may be exclusively held by another Windows app (e.g., FL Studio)
          });
        }
      }
    }

    for (const [id, oldInput] of this.boundInputs.entries()) {
      if (!currentIds.has(id)) {
        oldInput.onmidimessage = null;
        this.boundInputs.delete(id);
      }
    }

    this.callbacks.onDevicesChange(devices);
  }

  private handleMidiMessage(event: MIDIMessageEvent, deviceId: string): void {
    if (this.selectedDeviceId && this.selectedDeviceId !== deviceId) {
      return;
    }

    const data = event.data;
    if (!data || data.length < 2) return;

    const status = data[0];
    const command = status & 0xf0;
    const data1 = data[1];
    const data2 = data.length > 2 ? data[2] : 0;

    if (command === 0x90) {
      // NoteOn with velocity 0 MUST be treated as NoteOff
      if (data2 > 0) {
        this.callbacks.onNoteOn(data1, data2 / 127, deviceId);
      } else {
        this.callbacks.onNoteOff(data1, deviceId);
      }
    } else if (command === 0x80) {
      this.callbacks.onNoteOff(data1, deviceId);
    } else if (command === 0xb0 && data1 === 64) {
      // Sustain Pedal (Damper CC64)
      this.callbacks.onSustainChange(data2 >= 64, deviceId);
    }
  }

  public disconnect(): void {
    if (this.midiAccess) {
      this.midiAccess.onstatechange = null;
    }
    for (const input of this.boundInputs.values()) {
      input.onmidimessage = null;
    }
    this.boundInputs.clear();
    this.midiAccess = null;
  }
}
