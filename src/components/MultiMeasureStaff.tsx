import { useEffect, useRef } from 'react';
import {
  Accidental,
  BarlineType,
  Beam,
  Dot,
  Formatter,
  Renderer,
  Stave,
  StaveConnector,
  StaveNote,
  Voice,
  VoiceMode,
} from 'vexflow';
import { Midi } from 'tonal';
import type { RhythmEvent } from '../db/types';
import type { SightReadingPiece } from '../engine/sightReadingGenerator';

export interface MultiMeasureStaffProps {
  piece: SightReadingPiece;
  /** When non-null, highlights completed notes in emerald and active note in indigo */
  activeStepIndex: number | null;
  /** Number of completed playable steps (used when Wait-Mode is enabled) */
  completedStepCount: number;
  showCursorColors: boolean;
}

function parsePitchForVf(pitch: string): { vfKey: string; accidental: string | null; midi: number } {
  const match = /^([A-Ga-g])(##|bb|#|b|n)?(-?\d+)$/.exec(pitch.trim());
  if (!match) return { vfKey: 'b/4', accidental: null, midi: 60 };
  return {
    vfKey: `${match[1].toLowerCase()}${match[2] ?? ''}/${match[3]}`,
    accidental: match[2] ?? null,
    midi: Midi.toMidi(pitch) ?? 60,
  };
}

function buildMeasureNotes(
  events: RhythmEvent[],
  clef: 'treble' | 'bass',
  hasNonCKey: boolean,
  stepIndexByEvent: Map<number, number>,
  activeStepIndex: number | null,
  completedStepCount: number,
  showCursorColors: boolean
): { staveNotes: StaveNote[]; beams: Beam[] } {
  const staveNotes: StaveNote[] = [];

  events.forEach((ev, evIdx) => {
    const isRest = ev.notes.length === 0 || ev.duration.endsWith('r');
    const baseDur = ev.duration.replace(/r$/, '');
    const durWithDot = ev.dotted ? `${baseDur}d` : baseDur;
    const vfDuration = isRest ? `${durWithDot}r` : durWithDot;

    let note: StaveNote;
    if (isRest) {
      note = new StaveNote({
        clef,
        keys: [clef === 'bass' ? 'd/3' : 'b/4'],
        duration: vfDuration,
      });
    } else {
      const parsed = ev.notes.map(parsePitchForVf).sort((a, b) => a.midi - b.midi);
      note = new StaveNote({
        clef,
        keys: parsed.map((p) => p.vfKey),
        duration: vfDuration,
        autoStem: true,
      });

      if (!hasNonCKey) {
        parsed.forEach((p, idx) => {
          if (p.accidental) {
            note.addModifier(new Accidental(p.accidental), idx);
          }
        });
      }

      if (showCursorColors) {
        const stepIdx = stepIndexByEvent.get(evIdx);
        if (stepIdx !== undefined) {
          if (stepIdx < completedStepCount) {
            note.setStyle({ fillStyle: '#059669', strokeStyle: '#059669' });
          } else if (activeStepIndex !== null && stepIdx === activeStepIndex) {
            note.setStyle({ fillStyle: '#4f46e5', strokeStyle: '#4f46e5' });
          }
        }
      }
    }

    if (ev.dotted) {
      Dot.buildAndAttach([note], { all: true });
    }

    staveNotes.push(note);
  });

  const beamable = staveNotes.filter((_, idx) => {
    const ev = events[idx];
    const isRest = ev.notes.length === 0 || ev.duration.endsWith('r');
    return !isRest && (ev.duration === '8' || ev.duration === '16');
  });

  const beams = beamable.length >= 2 ? Beam.generateBeams(staveNotes) : [];
  return { staveNotes, beams };
}

/**
 * Renders a 4-measure Sight-Reading piece cleanly in a 2-system (2 bars per line) layout.
 * Supports Treble, Bass, and Grand Staff with optional Wait-Mode / Audio Playback cursor colors.
 */
export function MultiMeasureStaff({
  piece,
  activeStepIndex,
  completedStepCount,
  showCursorColors,
}: MultiMeasureStaffProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = '';

    const isGrand = piece.clef === 'grand';
    const hasNonCKey = Boolean(piece.keySignature && piece.keySignature !== 'C');

    // Lookup (measureIndex, trebleEventIndex) -> playableStepIndex
    const measureStepMaps = piece.measures.map(() => new Map<number, number>());
    for (const step of piece.playableSteps) {
      measureStepMaps[step.measureIndex]?.set(step.trebleEventIndex, step.stepIndex);
    }

    const svgWidth = isGrand ? 1040 : 960;
    const systemHeight = isGrand ? 184 : 106;
    const systemsCount = Math.ceil(piece.measures.length / 2);
    const svgHeight = systemsCount * systemHeight + 16;

    const renderer = new Renderer(container, Renderer.Backends.SVG);
    renderer.resize(svgWidth, svgHeight);
    const context = renderer.getContext();
    context.setFillStyle('#18181b');
    context.setStrokeStyle('#18181b');

    const marginLeft = isGrand ? 36 : 20;
    const marginRight = 20;
    const usableWidth = svgWidth - marginLeft - marginRight;

    // First bar on each line is slightly wider to accommodate clef + key signature + time signature
    const firstBarWidth = Math.round(usableWidth * 0.54);
    const secondBarWidth = usableWidth - firstBarWidth;

    for (let sys = 0; sys < systemsCount; sys++) {
      const yTop = 4 + sys * systemHeight;

      for (let col = 0; col < 2; col++) {
        const mIdx = sys * 2 + col;
        const measure = piece.measures[mIdx];
        if (!measure) continue;

        const x = col === 0 ? marginLeft : marginLeft + firstBarWidth;
        const w = col === 0 ? firstBarWidth : secondBarWidth;
        const isFirstBarOfSystem = col === 0;
        const isVeryFirstBar = mIdx === 0;
        const isVeryLastBar = mIdx === piece.measures.length - 1;

        if (!isGrand) {
          const singleClef: 'treble' | 'bass' = piece.clef === 'bass' ? 'bass' : 'treble';
          const stave = new Stave(x, yTop, w);
          if (isFirstBarOfSystem) {
            stave.addClef(singleClef);
            if (hasNonCKey) stave.addKeySignature(piece.keySignature);
          }
          if (isVeryFirstBar) {
            stave.addTimeSignature(piece.timeSignature);
          }
          if (isVeryLastBar) {
            stave.setEndBarType(BarlineType.END);
          }
          stave.setContext(context).draw();

          const { staveNotes, beams } = buildMeasureNotes(
            measure.trebleEvents,
            singleClef,
            hasNonCKey,
            measureStepMaps[mIdx],
            activeStepIndex,
            completedStepCount,
            showCursorColors
          );

          const voice = new Voice({ numBeats: 4, beatValue: 4 }).setMode(VoiceMode.SOFT);
          voice.addTickables(staveNotes);
          if (hasNonCKey) {
            Accidental.applyAccidentals([voice], piece.keySignature);
          }

          const noteStartOffset = stave.getNoteStartX() - x;
          const formatW = Math.max(120, w - noteStartOffset - 22);
          new Formatter().joinVoices([voice]).format([voice], formatW);

          voice.draw(context, stave);
          for (const beam of beams) {
            beam.setContext(context).draw();
          }
        } else {
          // Grand Staff system (Treble + Bass connected with Brace)
          const trebleStave = new Stave(x, yTop, w);
          const bassStave = new Stave(x, yTop + 82, w);

          if (isFirstBarOfSystem) {
            trebleStave.addClef('treble');
            bassStave.addClef('bass');
            if (hasNonCKey) {
              trebleStave.addKeySignature(piece.keySignature);
              bassStave.addKeySignature(piece.keySignature);
            }
          }
          if (isVeryFirstBar) {
            trebleStave.addTimeSignature(piece.timeSignature);
            bassStave.addTimeSignature(piece.timeSignature);
          }
          if (isVeryLastBar) {
            trebleStave.setEndBarType(BarlineType.END);
            bassStave.setEndBarType(BarlineType.END);
          }

          trebleStave.setContext(context).draw();
          bassStave.setContext(context).draw();

          if (isFirstBarOfSystem) {
            new StaveConnector(trebleStave, bassStave)
              .setType(StaveConnector.type.BRACE)
              .setContext(context)
              .draw();
            new StaveConnector(trebleStave, bassStave)
              .setType(StaveConnector.type.SINGLE_LEFT)
              .setContext(context)
              .draw();
          }
          new StaveConnector(trebleStave, bassStave)
            .setType(isVeryLastBar ? StaveConnector.type.BOLD_DOUBLE_RIGHT : StaveConnector.type.SINGLE_RIGHT)
            .setContext(context)
            .draw();

          const trebleBuilt = buildMeasureNotes(
            measure.trebleEvents,
            'treble',
            hasNonCKey,
            measureStepMaps[mIdx],
            activeStepIndex,
            completedStepCount,
            showCursorColors
          );
          const bassBuilt = buildMeasureNotes(
            measure.bassEvents ?? [{ notes: [], duration: 'wr' }],
            'bass',
            hasNonCKey,
            new Map(),
            null,
            0,
            false
          );

          const trebleVoice = new Voice({ numBeats: 4, beatValue: 4 }).setMode(VoiceMode.SOFT);
          const bassVoice = new Voice({ numBeats: 4, beatValue: 4 }).setMode(VoiceMode.SOFT);
          trebleVoice.addTickables(trebleBuilt.staveNotes);
          bassVoice.addTickables(bassBuilt.staveNotes);

          if (hasNonCKey) {
            Accidental.applyAccidentals([trebleVoice], piece.keySignature);
            Accidental.applyAccidentals([bassVoice], piece.keySignature);
          }

          const noteStartOffset =
            Math.max(trebleStave.getNoteStartX(), bassStave.getNoteStartX()) - x;
          const formatW = Math.max(120, w - noteStartOffset - 22);
          new Formatter()
            .joinVoices([trebleVoice, bassVoice])
            .format([trebleVoice, bassVoice], formatW);

          trebleVoice.draw(context, trebleStave);
          bassVoice.draw(context, bassStave);
          for (const b of [...trebleBuilt.beams, ...bassBuilt.beams]) {
            b.setContext(context).draw();
          }
        }
      }
    }

    // VexFlow 5's SVGContext.resize() writes a fixed pixel inline width onto the container div;
    // reset it so the SVG scales cleanly inside any card width without clipping clefs or barlines.
    container.style.width = '100%';
    container.style.height = 'auto';

    const svg = container.querySelector('svg');
    if (svg) {
      svg.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svg.removeAttribute('width');
      svg.removeAttribute('height');
      svg.style.width = '100%';
      svg.style.maxWidth = `${isGrand ? 820 : svgWidth}px`;
      svg.style.height = 'auto';
      svg.style.aspectRatio = `${svgWidth} / ${svgHeight}`;
      svg.style.display = 'block';
      svg.style.margin = '0 auto';
    }

    return () => {
      container.innerHTML = '';
      container.style.width = '';
      container.style.height = '';
    };
  }, [activeStepIndex, completedStepCount, piece, showCursorColors]);

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-zinc-200/90 bg-zinc-50 px-3 py-2 shadow-inner sm:px-4">
      <div ref={containerRef} className="w-full min-w-0" />
    </div>
  );
}
