import { useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { TERMINOLOGY_CARDS } from '../../engine/terminologyCards';

const GLOSSARY_CATEGORIES = [
  { id: 'all', label: 'All Terms' },
  { id: 'term-notation', label: 'Notation & Rhythm' },
  { id: 'term-dynamics', label: 'Dynamics' },
  { id: 'term-tempo', label: 'Tempo' },
  { id: 'term-articulation', label: 'Articulation & Expression' },
  { id: 'term-form', label: 'Roadmaps & Form' },
  { id: 'term-harmony', label: 'Harmony & Theory' },
] as const;

type GlossaryFilterId = (typeof GLOSSARY_CATEGORIES)[number]['id'];

const CATEGORY_BADGE_CLASSES: Record<string, string> = {
  'term-notation': 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  'term-dynamics': 'border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300',
  'term-tempo': 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  'term-articulation': 'border-violet-500/30 bg-violet-500/10 text-violet-300',
  'term-form': 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
  'term-harmony': 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
};

export function GlossaryView() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GlossaryFilterId>('all');

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TERMINOLOGY_CARDS.filter((card) => {
      if (category !== 'all' && card.subTopic !== category) return false;
      if (!q) return true;
      const haystack = [
        card.promptData.termPrompt?.symbol ?? '',
        card.promptData.termPrompt?.subtitle ?? '',
        card.promptData.termPrompt?.badge ?? '',
        card.expectedAnswer.canonicalText ?? '',
        card.explanation,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [category, query]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-fuchsia-400">
              Quick Reference · Synced with Flashcards
            </div>
            <h2 className="mt-1 flex items-center gap-2 text-xl font-bold text-zinc-50">
              <BookOpen className="h-5 w-5 text-fuchsia-400" />
              Musical Glossary ({TERMINOLOGY_CARDS.length} Terms)
            </h2>
          </div>
          <span className="font-mono text-xs text-zinc-400">
            Showing {entries.length} of {TERMINOLOGY_CARDS.length}
          </span>
        </div>
        <p className="mt-1.5 text-sm text-zinc-300">
          Search every symbol, Italian expression, tempo marking, roadmap sign, and harmony term
          covered across Musica’s Terminology flashcard decks.
        </p>

        {/* Search Input */}
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by symbol, Italian term, or meaning (e.g. sfz, coda, cadence, walking pace)…"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pr-9 pl-10 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {GLOSSARY_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? 'border-indigo-500/60 bg-indigo-500/20 text-indigo-100'
                    : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Grid */}
      {entries.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 px-6 py-12 text-center text-sm text-zinc-400">
          No terms matched <strong className="text-zinc-200">“{query}”</strong>. Try clearing the
          filter or searching a shorter keyword.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {entries.map((card) => {
            const tp = card.promptData.termPrompt;
            const badgeClasses =
              CATEGORY_BADGE_CLASSES[card.subTopic] ??
              'border-zinc-700 bg-zinc-800/70 text-zinc-300';
            return (
              <article
                key={card.id}
                className="flex flex-col gap-1.5 rounded-2xl border border-zinc-800/90 bg-zinc-900/55 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-serif text-lg font-extrabold text-zinc-50">
                      {tp?.symbol ?? card.id}
                    </div>
                    {tp?.subtitle && (
                      <div className="text-[11px] font-medium text-zinc-400">{tp.subtitle}</div>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeClasses}`}
                  >
                    {tp?.badge ?? 'Term'}
                  </span>
                </div>
                <div className="text-xs font-semibold text-indigo-200">
                  {card.expectedAnswer.canonicalText}
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">{card.explanation}</p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
