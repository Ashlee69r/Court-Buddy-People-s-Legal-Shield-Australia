import { useMemo, useState } from 'react';
import { BookOpen, Check, Copy, Download, Languages, Search } from 'lucide-react';
import {
  CALD_LANGUAGES,
  CALD_LEGAL_GLOSSARY,
  CaldLanguageCode,
} from '../data/caldGlossary';
import { CaseProfile } from '../types/legal';
import { downloadNaatiInterpreterBriefingPdf } from '../utils/caldInterpreterPdf';

interface CaldGlossaryPanelProps {
  profile: CaseProfile;
  customDialectNote?: string;
}

export function CaldGlossaryPanel({ profile, customDialectNote }: CaldGlossaryPanelProps) {
  const [selectedLang, setSelectedLang] = useState<CaldLanguageCode>('ar');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadedPdf, setDownloadedPdf] = useState(false);

  const activeLang = useMemo(
    () => CALD_LANGUAGES.find((l) => l.code === selectedLang) ?? CALD_LANGUAGES[0],
    [selectedLang]
  );

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CALD_LEGAL_GLOSSARY.filter((entry) => {
      if (categoryFilter !== 'All' && entry.category !== categoryFilter) return false;
      if (!q) return true;
      const tr = entry.translations[selectedLang];
      return (
        entry.englishTerm.toLowerCase().includes(q) ||
        entry.plainEnglish.toLowerCase().includes(q) ||
        tr.native.toLowerCase().includes(q) ||
        tr.transliteration.toLowerCase().includes(q)
      );
    });
  }, [query, categoryFilter, selectedLang]);

  const handleCopyTerm = (id: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 1800);
  };

  const handleDownloadPdf = () => {
    downloadNaatiInterpreterBriefingPdf(profile, selectedLang, customDialectNote);
    setDownloadedPdf(true);
    window.setTimeout(() => setDownloadedPdf(false), 2200);
  };

  return (
    <article className="bg-white border border-slate-200 rounded-md p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Languages className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">
              Multilingual / CALD Australian Courtroom Glossary &amp; NAATI Briefing Pack
            </h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
            Plain-English Australian legal terminology translated into 5 key community languages
            with phonetic transliteration and courtroom action tips. Export a 1-click{' '}
            <strong className="text-slate-800">NAATI Interpreter Briefing Sheet (.pdf)</strong>{' '}
            pre-filled with your case details to hand to your interpreter before your listing.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadPdf}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer no-print"
        >
          {downloadedPdf ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              <span>NAATI Briefing Saved</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download NAATI Briefing ({activeLang.englishName} .pdf)</span>
            </>
          )}
        </button>
      </div>

      {/* Language Selector + Search Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
        <div
          role="tablist"
          aria-label="Select CALD glossary language"
          className="flex flex-wrap items-center gap-1.5"
        >
          {CALD_LANGUAGES.map((lang) => {
            const isSelected = lang.code === selectedLang;
            return (
              <button
                key={lang.code}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedLang(lang.code)}
                className={`px-3 py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-blue-900 text-white border-blue-900 font-semibold'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {lang.englishName} · <span>{lang.nativeLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search legal term..."
              aria-label="Search CALD legal glossary"
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 w-48"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter glossary category"
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
          >
            <option value="All">All Categories (16)</option>
            <option value="Documents">Documents</option>
            <option value="Procedure">Procedure</option>
            <option value="Evidence">Evidence</option>
            <option value="People & Support">People &amp; Support</option>
          </select>
        </div>
      </div>

      {/* Active Language NAATI Tip */}
      <div className="bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5 text-xs text-slate-700 flex items-start gap-2">
        <BookOpen className="w-4 h-4 text-blue-900 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong className="text-slate-900">{activeLang.englishName} NAATI Booking Tip:</strong>{' '}
          {activeLang.naatiNote}
        </p>
      </div>

      {/* Glossary Cards Grid */}
      {filteredEntries.length === 0 ? (
        <p className="text-xs text-slate-500 py-6 text-center">
          No matching glossary terms found. Clear the search filter to view all 16 courtroom terms.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredEntries.map((entry) => {
            const tr = entry.translations[selectedLang];
            const copyPayload = `${entry.englishTerm} (${activeLang.englishName}: ${tr.native} / ${tr.transliteration}) — ${entry.plainEnglish}`;
            return (
              <div
                key={entry.id}
                className="border border-slate-200 rounded-md p-3.5 bg-white space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">{entry.englishTerm}</h4>
                      <span className="text-[10px] font-mono uppercase text-slate-500">
                        {entry.category}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyTerm(entry.id, copyPayload)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded transition-colors shrink-0 cursor-pointer no-print"
                    >
                      {copiedId === entry.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div
                    dir={activeLang.dir}
                    className="p-2 bg-blue-50/50 border border-blue-100 rounded space-y-0.5"
                  >
                    <p className="text-sm font-semibold text-blue-950">{tr.native}</p>
                    <p dir="ltr" className="text-[11px] font-mono text-slate-600">
                      {tr.transliteration}
                    </p>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">{entry.plainEnglish}</p>
                </div>

                <p className="text-[11px] text-slate-500 pt-1.5 border-t border-slate-100">
                  <strong className="text-slate-700">Courtroom Tip:</strong> {entry.courtroomTip}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}
