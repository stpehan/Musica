import { useEffect, useRef } from 'react';
import {
  Accidental,
  Articulation,
  Beam,
  Dot,
  Formatter,
  ModifierPosition,
  Renderer,
  Stave,
  StaveConnector,
  StaveNote,
  StaveTie,
  Voice,
  VoiceMode,
} from 'vexflow';
import { Midi } from 'tonal';
import type { ClefType, RhythmEvent } from '../db/types';

export type StaffFeedbackState = 'idle' | 'correct' | 'incorrect';
export type DisplayClefType = ClefType | 'alto' | 'none';

export interface StaffDisplayProps {
  clef?: DisplayClefType;
  keySignature?: string;
  timeSignature?: string;
  events: RhythmEvent[];
  feedbackState?: StaffFeedbackState;
  /** Optional active event index for step-by-step sequences (completed = emerald, active = indigo) */
  activeEventIndex?: number | null;
  /** Compact horizontal framing for narrow 2- or 3-column symbol cards */
  compact?: boolean;
  /** Optional caption shown subtly under the staff (e.g., revealed note name) */
  caption?: string;
  className?: string;
}

interface ParsedPitch {
  vfKey: string;
  accidental: string | null;
  midi: number;
}

/** Converts scientific pitch like "F#4", "Bb3", "Fn4", "C4" into VexFlow key "f#/4", "bb/3", "f/4", "c/4" */
function parsePitchForVexFlow(pitch: string): ParsedPitch {
  const match = /^([A-Ga-g])(##|bb|#|b|n)?(-?\d+)$/.exec(pitch.trim());
  if (!match) {
    return { vfKey: 'b/4', accidental: null, midi: 60 };
  }
  const letter = match[1].toLowerCase();
  const accidental = match[2] ?? null;
  const octave = match[3];
  const soundingAccidental = accidental && accidental !== 'n' ? accidental : '';
  const midi = Midi.toMidi(`${letter.toUpperCase()}${soundingAccidental}${octave}`) ?? 60;
  return {
    vfKey: `${letter}${soundingAccidental}/${octave}`,
    accidental,
    midi,
  };
}

function buildStaveNotes(
  events: RhythmEvent[],
  clef: 'treble' | 'bass' | 'alto',
  hasNonCKeySignature: boolean,
  activeEventIndex?: number | null
): {
  staveNotes: StaveNote[];
  ties: StaveTie[];
  beams: Beam[];
} {
  const staveNotes: StaveNote[] = [];

  for (let evIdx = 0; evIdx < events.length; evIdx++) {
    const ev = events[evIdx];
    const isGhost = Boolean(ev.ghostLabel);
    const isRest = !isGhost && (ev.notes.length === 0 || ev.duration.endsWith('r'));
    const baseDur = ev.duration.replace(/r$/, '');
    const durWithDot = ev.dotted ? `${baseDur}d` : baseDur;
    const vfDuration = isRest ? `${durWithDot}r` : durWithDot;

    let note: StaveNote;

    if (isGhost) {
      // Invisible spacer note so VexFlow's Formatter reserves proper horizontal room for the "?" target badge
      const midKey = clef === 'bass' ? 'd/3' : clef === 'alto' ? 'c/4' : 'b/4';
      note = new StaveNote({
        clef,
        keys: [midKey],
        duration: baseDur || 'h',
      });
      note.setStyle({ fillStyle: 'transparent', strokeStyle: 'transparent' });
      note.setStemStyle({ fillStyle: 'transparent', strokeStyle: 'transparent' });
    } else if (isRest) {
      const restKey = clef === 'bass' ? 'd/3' : clef === 'alto' ? 'c/4' : 'b/4';
      note = new StaveNote({
        clef,
        keys: [restKey],
        duration: vfDuration,
      });
    } else {
      const parsed = ev.notes.map(parsePitchForVexFlow).sort((a, b) => a.midi - b.midi);
      note = new StaveNote({
        clef,
        keys: parsed.map((p) => p.vfKey),
        duration: vfDuration,
        autoStem: true,
      });

      // VexFlow 4/5 does not draw accidentals automatically unless added or applied
      if (!hasNonCKeySignature) {
        parsed.forEach((p, idx) => {
          if (p.accidental) {
            note.addModifier(new Accidental(p.accidental), idx);
          }
        });
      }

      if (ev.muted) {
        note.setStyle({ fillStyle: '#71717a', strokeStyle: '#71717a' });
        note.setStemStyle({ fillStyle: '#71717a', strokeStyle: '#71717a' });
      }

      // Apply optional step-by-step highlight colors (emerald completed, indigo active)
      if (activeEventIndex !== undefined && activeEventIndex !== null) {
        if (evIdx < activeEventIndex) {
          note.setStyle({ fillStyle: '#059669', strokeStyle: '#059669' });
        } else if (evIdx === activeEventIndex) {
          note.setStyle({ fillStyle: '#4f46e5', strokeStyle: '#4f46e5' });
        }
      }
    }

    if (ev.dotted) {
      Dot.buildAndAttach([note], { all: true });
    }

    if (!isRest && ev.staccato) {
      // Place staccato dot on the notehead side (below for low/stem-up notes, above for high/stem-down notes)
      const parsed = ev.notes.map(parsePitchForVexFlow);
      const avgMidi =
        parsed.length > 0 ? parsed.reduce((sum, p) => sum + p.midi, 0) / parsed.length : 67;
      const middleLineMidi = clef === 'bass' ? 50 : clef === 'alto' ? 60 : 71;
      const pos = avgMidi >= middleLineMidi ? ModifierPosition.ABOVE : ModifierPosition.BELOW;
      note.addModifier(new Articulation('a.').setPosition(pos), 0);
    }

    staveNotes.push(note);
  }

  // Generate ties between consecutive events flagged with tiedToNext
  const ties: StaveTie[] = [];
  for (let i = 0; i < events.length - 1; i++) {
    if (events[i].tiedToNext && events[i].notes.length > 0 && events[i + 1].notes.length > 0) {
      ties.push(
        new StaveTie({
          firstNote: staveNotes[i],
          lastNote: staveNotes[i + 1],
          firstIndexes: [0],
          lastIndexes: [0],
        })
      );
    }
  }

  // Generate automatic beams for consecutive 8th/16th pitched notes
  const beamableCandidates = staveNotes.filter((_, idx) => {
    const ev = events[idx];
    const isRest = ev.notes.length === 0 || ev.duration.endsWith('r');
    return !isRest && (ev.duration === '8' || ev.duration === '16');
  });

  const beams = beamableCandidates.length >= 2 ? Beam.generateBeams(staveNotes) : [];

  return { staveNotes, ties, beams };
}

function parseTimeSignature(sig?: string): { numBeats: number; beatValue: number } {
  if (!sig) return { numBeats: 4, beatValue: 4 };
  const [n, d] = sig.split('/').map(Number);
  if (Number.isFinite(n) && Number.isFinite(d) && n > 0 && d > 0) {
    return { numBeats: n, beatValue: d };
  }
  return { numBeats: 4, beatValue: 4 };
}

export function StaffDisplay({
  clef = 'treble',
  keySignature,
  timeSignature,
  events,
  feedbackState = 'idle',
  activeEventIndex = null,
  compact = false,
  caption,
  className = '',
}: StaffDisplayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // React 18/19 StrictMode safe: clear before drawing and on cleanup
    container.innerHTML = '';

    const isGrand = clef === 'grand';
    const width = compact
      ? Math.max(200, Math.min(360, 150 + events.length * 58))
      : Math.max(320, Math.min(540, 240 + events.length * 64));
    const height = isGrand ? 250 : 134;

    const renderer = new Renderer(container, Renderer.Backends.SVG);
    renderer.resize(width, height);
    const context = renderer.getContext();
    context.setFillStyle('#18181b');
    context.setStrokeStyle('#18181b');

    const { numBeats, beatValue } = parseTimeSignature(timeSignature);
    const hasNonCKey = Boolean(keySignature && keySignature !== 'C');

    if (!isGrand) {
      const staveX = compact ? 12 : 20;
      const staveY = 12;
      const staveWidth = width - staveX * 2;

      const stave = new Stave(staveX, staveY, staveWidth);
      if (clef !== 'none') {
        stave.addClef(clef);
      }
      if (hasNonCKey && keySignature) {
        stave.addKeySignature(keySignature);
      }
      if (timeSignature) {
        stave.addTimeSignature(timeSignature);
      }
      stave.setContext(context).draw();

      if (events.length > 0) {
        const noteClef: 'treble' | 'bass' | 'alto' = clef === 'none' ? 'treble' : clef;
        const { staveNotes, ties, beams } = buildStaveNotes(
          events,
          noteClef,
          hasNonCKey,
          activeEventIndex
        );
        const voice = new Voice({ numBeats, beatValue });
        voice.setMode(VoiceMode.SOFT);
        voice.addTickables(staveNotes);

        if (hasNonCKey && keySignature) {
          Accidental.applyAccidentals([voice], keySignature);
        }

        const formatWidth = Math.max(64, staveWidth - (stave.getNoteStartX() - staveX) - (compact ? 14 : 24));
        new Formatter().joinVoices([voice]).format([voice], formatWidth);

        voice.draw(context, stave);
        for (const beam of beams) {
          beam.setContext(context).draw();
        }
        for (const tie of ties) {
          tie.setContext(context).draw();
        }

        // Draw crisp dashed "?" target slot badges for any ghost placeholder events
        const svgEl = container.querySelector('svg');
        if (svgEl) {
          const ns = 'http://www.w3.org/2000/svg';
          events.forEach((ev, idx) => {
            if (!ev.ghostLabel) return;
            const ghostNote = staveNotes[idx];
            if (!ghostNote) return;

            const gx = ghostNote.getAbsoluteX();
            const midY = stave.getYForLine(2);
            const labelText = ev.ghostLabel;
            const pillW = Math.max(58, labelText.length * 8 + 18);
            const pillH = 28;

            const group = document.createElementNS(ns, 'g');

            // Subtle arrow from previous reference note toward the missing target slot
            if (idx > 0 && staveNotes[idx - 1]) {
              const prevX = staveNotes[idx - 1].getAbsoluteX() + 18;
              const arrowEndX = gx - pillW / 2 + 4;
              if (arrowEndX - prevX > 14) {
                const arrow = document.createElementNS(ns, 'text');
                arrow.setAttribute('x', String((prevX + arrowEndX) / 2));
                arrow.setAttribute('y', String(midY + 4));
                arrow.setAttribute('text-anchor', 'middle');
                arrow.setAttribute('fill', '#6366f1');
                arrow.setAttribute('font-size', '14');
                arrow.setAttribute('font-weight', '700');
                arrow.setAttribute('font-family', 'system-ui, -apple-system, sans-serif');
                arrow.textContent = '→';
                group.appendChild(arrow);
              }
            }

            const rect = document.createElementNS(ns, 'rect');
            rect.setAttribute('x', String(gx - pillW / 2 + 8));
            rect.setAttribute('y', String(midY - pillH / 2));
            rect.setAttribute('width', String(pillW));
            rect.setAttribute('height', String(pillH));
            rect.setAttribute('rx', '8');
            rect.setAttribute('fill', '#eef2ff');
            rect.setAttribute('stroke', '#6366f1');
            rect.setAttribute('stroke-width', '1.8');
            rect.setAttribute('stroke-dasharray', '4 3');
            group.appendChild(rect);

            const text = document.createElementNS(ns, 'text');
            text.setAttribute('x', String(gx + 8));
            text.setAttribute('y', String(midY + 4.5));
            text.setAttribute('text-anchor', 'middle');
            text.setAttribute('fill', '#4338ca');
            text.setAttribute('font-size', '12.5');
            text.setAttribute('font-weight', '700');
            text.setAttribute('font-family', 'system-ui, -apple-system, sans-serif');
            text.textContent = labelText;
            group.appendChild(text);

            svgEl.appendChild(group);
          });
        }
      }
    } else {
      // Grand Staff (Treble + Bass connected with Brace)
      const staveX = 34;
      const staveWidth = width - 58;
      const trebleStave = new Stave(staveX, 20, staveWidth);
      const bassStave = new Stave(staveX, 125, staveWidth);

      trebleStave.addClef('treble');
      bassStave.addClef('bass');
      if (hasNonCKey && keySignature) {
        trebleStave.addKeySignature(keySignature);
        bassStave.addKeySignature(keySignature);
      }
      if (timeSignature) {
        trebleStave.addTimeSignature(timeSignature);
        bassStave.addTimeSignature(timeSignature);
      }

      trebleStave.setContext(context).draw();
      bassStave.setContext(context).draw();

      new StaveConnector(trebleStave, bassStave)
        .setType(StaveConnector.type.BRACE)
        .setContext(context)
        .draw();
      new StaveConnector(trebleStave, bassStave)
        .setType(StaveConnector.type.SINGLE_LEFT)
        .setContext(context)
        .draw();
      new StaveConnector(trebleStave, bassStave)
        .setType(StaveConnector.type.SINGLE_RIGHT)
        .setContext(context)
        .draw();

      if (events.length > 0) {
        const trebleEvents: RhythmEvent[] = events.map((ev) => ({
          ...ev,
          notes: ev.notes.filter((n) => (Midi.toMidi(n) ?? 60) >= 60),
        }));
        const bassEvents: RhythmEvent[] = events.map((ev) => ({
          ...ev,
          notes: ev.notes.filter((n) => (Midi.toMidi(n) ?? 60) < 60),
        }));

        const trebleBuilt = buildStaveNotes(trebleEvents, 'treble', hasNonCKey);
        const bassBuilt = buildStaveNotes(bassEvents, 'bass', hasNonCKey);

        const trebleVoice = new Voice({ numBeats, beatValue }).setMode(VoiceMode.SOFT);
        const bassVoice = new Voice({ numBeats, beatValue }).setMode(VoiceMode.SOFT);
        trebleVoice.addTickables(trebleBuilt.staveNotes);
        bassVoice.addTickables(bassBuilt.staveNotes);

        if (hasNonCKey && keySignature) {
          Accidental.applyAccidentals([trebleVoice], keySignature);
          Accidental.applyAccidentals([bassVoice], keySignature);
        }

        const noteStartOffset =
          Math.max(trebleStave.getNoteStartX(), bassStave.getNoteStartX()) - staveX;
        const formatWidth = Math.max(120, staveWidth - noteStartOffset - 24);
        new Formatter().joinVoices([trebleVoice, bassVoice]).format([trebleVoice, bassVoice], formatWidth);

        trebleVoice.draw(context, trebleStave);
        bassVoice.draw(context, bassStave);

        for (const b of [...trebleBuilt.beams, ...bassBuilt.beams]) {
          b.setContext(context).draw();
        }
        for (const t of [...trebleBuilt.ties, ...bassBuilt.ties]) {
          t.setContext(context).draw();
        }
      }
    }

    // VexFlow 5's SVGContext.resize() writes a fixed pixel inline width onto the container div,
    // which causes horizontal clipping (cutting off clefs and trailing notes) inside narrower cards.
    // Reset container sizing and make the generated SVG cleanly responsive via viewBox.
    container.style.width = '100%';
    container.style.height = 'auto';

    const svg = container.querySelector('svg');
    if (svg) {
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svg.removeAttribute('width');
      svg.removeAttribute('height');
      svg.style.width = '100%';
      svg.style.maxWidth = `${width}px`;
      svg.style.height = 'auto';
      svg.style.aspectRatio = `${width} / ${height}`;
      svg.style.display = 'block';
      svg.style.margin = '0 auto';
    }

    return () => {
      container.innerHTML = '';
      container.style.width = '';
      container.style.height = '';
    };
  }, [activeEventIndex, clef, compact, events, keySignature, timeSignature]);

  const borderClasses =
    feedbackState === 'correct'
      ? 'border-emerald-400 ring-2 ring-emerald-500/35'
      : feedbackState === 'incorrect'
        ? 'border-rose-400 ring-2 ring-rose-500/35'
        : 'border-zinc-200/90';

  return (
    <div
      className={`flex min-w-0 flex-col items-center justify-center overflow-hidden rounded-2xl border bg-zinc-50 px-3 py-1.5 shadow-inner transition ${borderClasses} ${className}`}
    >
      <div ref={containerRef} className="w-full min-w-0" />
      {caption && (
        <div className="mt-0.5 border-t border-zinc-200/80 pt-1 text-center text-xs font-semibold tracking-tight text-zinc-700">
          {caption}
        </div>
      )}
    </div>
  );
}
