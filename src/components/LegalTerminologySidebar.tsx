import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  LEGAL_TERMINOLOGY_GLOSSARY,
  LegalTermEntry,
} from '../data/australianLegalData';

type TermCategoryFilter = 'All' | LegalTermEntry['category'];

const TERM_CATEGORIES: TermCategoryFilter[] = [
  'All',
  'Procedure',
  'Evidence',
  'Hearings',
];

export function LegalTerminologySidebar() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<TermCategoryFilter>('All');

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LEGAL_TERMINOLOGY_GLOSSARY.filter((entry) => {
      if (category !== 'All' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q) ||
        entry.contextExample.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <aside
      aria-labelledby="glossary-heading"
      className="lg:col-span-4 bg-white border border-slate-200 rounded-md p-6 space-y-4"
    >
      <div className="space-y-3 border-b border-slate-200 pb-4">
        <div className="flex items-baseline justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-slate-500">
              Plain-English Australian Court Reference
            </p>
            <h2 id="glossary-heading" className="text-xl font-semibold text-slate-900">
              Legal Terminology
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
            {filteredTerms.length}/{LEGAL_TERMINOLOGY_GLOSSARY.length}
          </span>
        </div>

        {/* Search Input */}
        <div className="relative no-print">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Look up term (e.g. interlocutory, hearsay)..."
            aria-label="Search Australian legal terminology"
            className="w-full pl-8 pr-8 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear terminology search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Category Filter */}
        <div
          role="group"
          aria-label="Filter glossary by category"
          className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-md no-print"
        >
          {TERM_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-1.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap truncate cursor-pointer ${
                category === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Glossary Definitions List */}
      {filteredTerms.length === 0 ? (
        <div className="py-6 text-center space-y-2">
          <p className="text-xs font-medium text-slate-800">
            No glossary entries match &ldquo;{query.trim()}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
            className="text-xs font-medium text-blue-900 hover:text-blue-950 underline underline-offset-4 cursor-pointer"
          >
            Show all {LEGAL_TERMINOLOGY_GLOSSARY.length} terms
          </button>
        </div>
      ) : (
        <dl className="divide-y divide-slate-200 max-h-[460px] overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
          {filteredTerms.map((entry) => (
            <div
              key={entry.term}
              className="py-3 first:pt-0 last:pb-0 space-y-1 print-avoid-break"
            >
              <dt className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">{entry.term}</span>
                <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                  {entry.category}
                </span>
              </dt>
              <dd className="text-xs text-slate-700 leading-relaxed">{entry.definition}</dd>
              <dd className="text-[11px] text-slate-500 leading-relaxed">
                In practice: {entry.contextExample}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </aside>
  );
}
