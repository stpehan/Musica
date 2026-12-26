import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  KeyRound,
  Layers,
  Music,
} from 'lucide-react';
import { pianoAudio } from '../engine/audio';
import { AccidentalsLesson, BasicsLesson, StaffClefsLesson } from './theory/FoundationsChapter';
import { ProgressionsInversionsLesson, TriadsRomanLesson } from './theory/HarmonyChapter';
import { NoteValuesLesson, RhythmModifiersLesson } from './theory/RhythmChapter';
import {
  IntervalEarLesson,
  IntervalsTheoryLesson,
  KeySignaturesLesson,
  MajorMinorScalesLesson,
} from './theory/ScalesKeysChapter';

export interface TheoryGuideProps {
  /** False when hidden behind Study / Dashboard / Sandbox so position & lesson persist cleanly */
  isActive?: boolean;
  hasActiveSession?: boolean;
  returnLabel?: string;
  onReturnToSession?: () => void;
}

type LessonId =
  | 'basics'
  | 'staff'
  | 'accidentals'
  | 'note-values'
  | 'rhythm-modifiers'
  | 'intervals-theory'
  | 'intervals-ear'
  | 'scales'
  | 'key-signatures'
  | 'triads-roman'
  | 'progressions-advanced';

interface LessonEntry {
  id: LessonId;
  step: number;
  label: string;
}

interface ChapterGroup {
  id: string;
  title: string;
  accent: string;
  icon: typeof Music;
  lessons: readonly LessonEntry[];
}

const CHAPTERS: readonly ChapterGroup[] = [
  {
    id: 'foundations',
    title: 'Foundations & Reading',
    accent: 'text-sky-400',
    icon: Music,
    lessons: [
      { id: 'basics', step: 1, label: 'Piano & Sheet Music Basics' },
      { id: 'staff', step: 2, label: 'Staff & Clefs' },
      { id: 'accidentals', step: 3, label: 'Sharps, Flats & Naturals' },
    ],
  },
  {
    id: 'rhythm',
    title: 'Rhythm & Timing',
    accent: 'text-amber-400',
    icon: Clock,
    lessons: [
      { id: 'note-values', step: 4, label: 'Note Values & Rests' },
      { id: 'rhythm-modifiers', step: 5, label: 'Dots, Staccato, Ties & Beams' },
    ],
  },
  {
    id: 'scales-keys',
    title: 'Intervals, Scales & Keys',
    accent: 'text-violet-400',
    icon: KeyRound,
    lessons: [
      { id: 'intervals-theory', step: 6, label: 'Intervals: Major, Minor & Perfect' },
      { id: 'intervals-ear', step: 7, label: 'Interval Ear Training' },
      { id: 'scales', step: 8, label: 'Major & Minor Scales' },
      { id: 'key-signatures', step: 9, label: 'Key Signatures & Relative Minor' },
    ],
  },
  {
    id: 'harmony',
    title: 'Chords & Harmony',
    accent: 'text-emerald-400',
    icon: Layers,
    lessons: [
      { id: 'triads-roman', step: 10, label: 'Triads & Roman Numerals' },
      { id: 'progressions-advanced', step: 11, label: 'Progressions, Inversions & 7ths' },
    ],
  },
] as const;

const FLAT_LESSONS: readonly LessonEntry[] = CHAPTERS.flatMap((c) => c.lessons);

function renderLessonContent(lessonId: LessonId) {
  switch (lessonId) {
    case 'basics':
      return <BasicsLesson />;
    case 'staff':
      return <StaffClefsLesson />;
    case 'accidentals':
      return <AccidentalsLesson />;
    case 'note-values':
      return <NoteValuesLesson />;
    case 'rhythm-modifiers':
      return <RhythmModifiersLesson />;
    case 'intervals-theory':
      return <IntervalsTheoryLesson />;
    case 'intervals-ear':
      return <IntervalEarLesson />;
    case 'scales':
      return <MajorMinorScalesLesson />;
    case 'key-signatures':
      return <KeySignaturesLesson />;
    case 'triads-roman':
      return <TriadsRomanLesson />;
    case 'progressions-advanced':
      return <ProgressionsInversionsLesson />;
  }
}

export function TheoryGuide({
  isActive = true,
  hasActiveSession,
  returnLabel = 'Resume Study Session',
  onReturnToSession,
}: TheoryGuideProps) {
  const [lesson, setLesson] = useState<LessonId>('basics');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const savedScrollYRef = useRef(0);

  const handleSelectLesson = (nextLessonId: LessonId) => {
    setLesson(nextLessonId);
    setMobileMenuOpen(false);
    savedScrollYRef.current = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Stop any playing melody when switching lessons, hiding Theory Guide, or unmounting
  useEffect(() => {
    pianoAudio.stopScheduledPlayback();
    return () => {
      pianoAudio.stopScheduledPlayback();
    };
  }, [lesson, isActive]);

  // Preserve & restore exact vertical scroll position across tab switches (e.g. Resume Study → Theory Guide)
  useEffect(() => {
    if (!isActive) return;

    const handleScroll = () => {
      savedScrollYRef.current = window.scrollY;
    };

    const rafId = window.requestAnimationFrame(() => {
      window.scrollTo(0, savedScrollYRef.current);
      window.addEventListener('scroll', handleScroll, { passive: true });
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [isActive]);

  const currentIdx = FLAT_LESSONS.findIndex((l) => l.id === lesson);
  const currentLesson = FLAT_LESSONS[currentIdx] ?? FLAT_LESSONS[0];
  const prevLesson = currentIdx > 0 ? FLAT_LESSONS[currentIdx - 1] : null;
  const nextLesson = currentIdx < FLAT_LESSONS.length - 1 ? FLAT_LESSONS[currentIdx + 1] : null;

  const renderChapterMenu = () => (
    <nav aria-label="Theory Guide Chapters" className="space-y-4">
      {CHAPTERS.map((chapter) => {
        const Icon = chapter.icon;
        return (
          <div key={chapter.id} className="space-y-1">
            <div className="flex items-center gap-1.5 px-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              <Icon className={`h-3.5 w-3.5 shrink-0 ${chapter.accent}`} />
              <span>{chapter.title}</span>
            </div>
            <div className="space-y-0.5">
              {chapter.lessons.map((item) => {
                const active = lesson === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectLesson(item.id)}
                    className={`flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition ${
                      active
                        ? 'border-indigo-500/50 bg-indigo-500/20 font-semibold text-indigo-100'
                        : 'border-transparent text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100'
                    }`}
                  >
                    <span
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                        active ? 'bg-indigo-500 text-white' : 'bg-zinc-800/90 text-zinc-400'
                      }`}
                    >
                      {item.step}
                    </span>
                    <span className="leading-snug">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
      {/* Narrow-Viewport Collapsible Chapter Menu */}
      <div className="space-y-2 lg:hidden">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 ring-1 ring-indigo-500/30">
              <BookOpen className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Contents · {currentLesson.step} of {FLAT_LESSONS.length}
              </div>
              <div className="truncate text-xs font-bold text-zinc-100">{currentLesson.label}</div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-semibold text-zinc-200">
              Menu
              {mobileMenuOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </span>
          </button>

          {hasActiveSession && onReturnToSession && (
            <button
              type="button"
              onClick={onReturnToSession}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-indigo-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Resume
            </button>
          )}
        </div>

        {mobileMenuOpen && (
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/80 p-4 shadow-xl">
            {renderChapterMenu()}
          </div>
        )}
      </div>

      {/* Desktop Sticky Left Chapter Menu */}
      <aside className="hidden lg:sticky lg:top-5 lg:flex lg:w-56 lg:shrink-0 lg:flex-col lg:gap-4 lg:self-start lg:rounded-2xl lg:border lg:border-zinc-800/90 lg:bg-zinc-900/55 lg:p-3.5">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-400" />
            <div>
              <div className="text-xs font-bold text-zinc-100">Theory Guide</div>
              <div className="text-[10px] text-zinc-500">
                {CHAPTERS.length} Chapters · {FLAT_LESSONS.length} Lessons
              </div>
            </div>
          </div>
        </div>

        {hasActiveSession && onReturnToSession && (
          <button
            type="button"
            onClick={onReturnToSession}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {returnLabel}
          </button>
        )}

        {renderChapterMenu()}
      </aside>

      {/* Main Lesson Content Column */}
      <div className="flex min-w-0 flex-1 flex-col gap-5">
        {renderLessonContent(lesson)}

        {/* Sequential Lesson Footer Navigation */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/80 pt-4">
          <div>
            {prevLesson && (
              <button
                type="button"
                onClick={() => handleSelectLesson(prevLesson.id)}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {prevLesson.step}. {prevLesson.label}
              </button>
            )}
          </div>
          <div>
            {nextLesson && (
              <button
                type="button"
                onClick={() => handleSelectLesson(nextLesson.id)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
              >
                {nextLesson.step}. {nextLesson.label}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
