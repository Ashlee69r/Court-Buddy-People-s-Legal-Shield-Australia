import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  Calendar,
  Check,
  Copy,
  Plus,
  Quote,
} from 'lucide-react';
import {
  formatAustralianDate,
  formatParagraphCitationList,
} from '../data/australianLegalData';
import { EvidenceExhibit } from '../types/legal';

export type PaginatedExhibit = EvidenceExhibit & {
  startPage: number;
  endPage: number;
};

interface ChronologyTimelineProps {
  exhibits: PaginatedExhibit[];
  isFiltered: boolean;
  copiedId: string | null;
  buildQuickCitation: (exhibit: PaginatedExhibit) => string;
  onCopyCitation: (text: string, feedbackKey: string) => void;
  onOpenCitationBuilder?: (exhibitId: string) => void;
  onToggleVerified: (exhibitId: string) => void;
  onAddExhibitInGap: (suggestedDateIso: string) => void;
  affidavitParasByCode?: Map<string, number[]>;
  witnessStatementsByCode?: Map<string, string[]>;
  onNavigateToAffidavit?: () => void;
  onNavigateToWitnesses?: () => void;
}

const GAP_THRESHOLD_OPTIONS = [14, 30, 60, 90] as const;

function parseIsoDateUtc(isoDate: string): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  return Number.isNaN(utc) ? null : utc;
}

function formatMidpointIso(startUtc: number, endUtc: number): string {
  const mid = new Date(Math.round((startUtc + endUtc) / 2));
  const y = mid.getUTCFullYear();
  const m = String(mid.getUTCMonth() + 1).padStart(2, '0');
  const d = String(mid.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatElapsedDuration(days: number): string {
  if (days <= 0) return 'Same day';
  if (days === 1) return '1 day later';
  if (days < 60) return `${days} days`;
  const months = Math.floor(days / 30);
  const remDays = days % 30;
  if (remDays === 0) return `${days} days (~${months} mo)`;
  return `${days} days (~${months} mo ${remDays} d)`;
}

export function ChronologyTimeline({
  exhibits,
  isFiltered,
  copiedId,
  buildQuickCitation,
  onCopyCitation,
  onOpenCitationBuilder,
  onToggleVerified,
  onAddExhibitInGap,
  affidavitParasByCode,
  witnessStatementsByCode,
  onNavigateToAffidavit,
  onNavigateToWitnesses,
}: ChronologyTimelineProps) {
  const [gapThresholdDays, setGapThresholdDays] = useState<number>(30);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [focusedExhibitId, setFocusedExhibitId] = useState<string | null>(null);

  const { datedEvents, undatedEvents, totalSpanDays, gapSegments } = useMemo(() => {
    const dated: Array<{ exhibit: PaginatedExhibit; utc: number }> = [];
    const undated: PaginatedExhibit[] = [];

    for (const ex of exhibits) {
      const utc = parseIsoDateUtc(ex.date);
      if (utc === null) {
        undated.push(ex);
      } else {
        dated.push({ exhibit: ex, utc });
      }
    }

    // Always sort strictly ascending first to calculate chronological order & gaps accurately
    dated.sort((a, b) => {
      if (a.utc !== b.utc) return a.utc - b.utc;
      return a.exhibit.exhibitCode.localeCompare(b.exhibit.exhibitCode);
    });

    const firstUtc = dated.length > 0 ? dated[0].utc : 0;
    const lastUtc = dated.length > 0 ? dated[dated.length - 1].utc : 0;
    const spanMs = Math.max(0, lastUtc - firstUtc);
    const spanDays = Math.round(spanMs / 86_400_000);

    const gaps: Array<{
      indexAfter: number;
      fromDate: string;
      toDate: string;
      fromUtc: number;
      toUtc: number;
      days: number;
      startPct: number;
      widthPct: number;
    }> = [];

    for (let i = 0; i < dated.length - 1; i++) {
      const curr = dated[i];
      const next = dated[i + 1];
      const diffDays = Math.round((next.utc - curr.utc) / 86_400_000);
      if (diffDays >= gapThresholdDays) {
        const startPct = spanMs > 0 ? ((curr.utc - firstUtc) / spanMs) * 100 : 0;
        const endPct = spanMs > 0 ? ((next.utc - firstUtc) / spanMs) * 100 : 0;
        gaps.push({
          indexAfter: i,
          fromDate: curr.exhibit.date,
          toDate: next.exhibit.date,
          fromUtc: curr.utc,
          toUtc: next.utc,
          days: diffDays,
          startPct,
          widthPct: Math.max(1, endPct - startPct),
        });
      }
    }

    return {
      datedEvents: dated,
      undatedEvents: undated,
      totalSpanDays: spanDays,
      gapSegments: gaps,
    };
  }, [exhibits, gapThresholdDays]);

  // Build display sequence (either oldest -> newest or newest -> oldest) with gap metadata preserved between adjacent items
  const displaySequence = useMemo(() => {
    const items = datedEvents.map((entry, idx) => {
      const nextEntry = datedEvents[idx + 1];
      const gapAfterDays = nextEntry
        ? Math.round((nextEntry.utc - entry.utc) / 86_400_000)
        : null;
      return {
        seqNumber: idx + 1,
        exhibit: entry.exhibit,
        utc: entry.utc,
        gapAfterDays,
        nextUtc: nextEntry ? nextEntry.utc : null,
        nextDate: nextEntry ? nextEntry.exhibit.date : null,
      };
    });

    if (sortDirection === 'desc') {
      return [...items].reverse().map((item, revIdx, arr) => {
        const nextItemInDesc = arr[revIdx + 1];
        const gapBetween = nextItemInDesc
          ? Math.round((item.utc - nextItemInDesc.utc) / 86_400_000)
          : null;
        return {
          ...item,
          connectorDays: gapBetween,
          connectorEarlierUtc: nextItemInDesc ? nextItemInDesc.utc : null,
          connectorLaterUtc: item.utc,
          connectorEarlierDate: nextItemInDesc ? nextItemInDesc.exhibit.date : null,
          connectorLaterDate: item.exhibit.date,
        };
      });
    }

    return items.map((item) => ({
      ...item,
      connectorDays: item.gapAfterDays,
      connectorEarlierUtc: item.utc,
      connectorLaterUtc: item.nextUtc,
      connectorEarlierDate: item.exhibit.date,
      connectorLaterDate: item.nextDate,
    }));
  }, [datedEvents, sortDirection]);

  const firstUtc = datedEvents.length > 0 ? datedEvents[0].utc : 0;
  const lastUtc = datedEvents.length > 0 ? datedEvents[datedEvents.length - 1].utc : 0;
  const spanMs = Math.max(1, lastUtc - firstUtc);

  const handleJumpToNode = (exhibitId: string) => {
    setFocusedExhibitId(exhibitId);
    const el = document.getElementById(`exhibit-${exhibitId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => {
      setFocusedExhibitId((curr) => (curr === exhibitId ? null : curr));
    }, 2400);
  };

  return (
    <div className="space-y-6">
      {/* Timeline Controls & Narrative Coverage Summary */}
      <div className="bg-white border border-slate-200 rounded-md p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              Chronology Timeline &amp; Narrative Gap Check
            </h2>
            <p className="text-xs text-slate-500">
              Exhibits are ordered by document date so you can inspect the factual sequence and
              spot unexplained date gaps before drafting your affidavit or Court Book.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 no-print shrink-0">
            <div className="flex items-center gap-2">
              <label
                htmlFor="gap-threshold-select"
                className="text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                Flag gaps over:
              </label>
              <select
                id="gap-threshold-select"
                value={gapThresholdDays}
                onChange={(e) => setGapThresholdDays(Number(e.target.value))}
                className="px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 cursor-pointer"
              >
                {GAP_THRESHOLD_OPTIONS.map((days) => (
                  <option key={days} value={days}>
                    {days} days
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowDownUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{sortDirection === 'asc' ? 'Oldest first' : 'Newest first'}</span>
            </button>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs tabular-nums">
          <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 space-y-0.5">
            <p className="text-slate-500 font-medium">Chronological Span</p>
            {datedEvents.length >= 2 ? (
              <>
                <p className="font-mono text-sm font-semibold text-slate-900">
                  {formatAustralianDate(datedEvents[0].exhibit.date)} –{' '}
                  {formatAustralianDate(datedEvents[datedEvents.length - 1].exhibit.date)}
                </p>
                <p className="text-slate-500">
                  {totalSpanDays} total days across {datedEvents.length} dated exhibits
                </p>
              </>
            ) : datedEvents.length === 1 ? (
              <>
                <p className="font-mono text-sm font-semibold text-slate-900">
                  {formatAustralianDate(datedEvents[0].exhibit.date)}
                </p>
                <p className="text-slate-500">Add a second dated exhibit to measure span</p>
              </>
            ) : (
              <p className="font-mono text-sm font-semibold text-slate-500">No dated exhibits</p>
            )}
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 space-y-0.5">
            <p className="text-slate-500 font-medium">
              Narrative Gaps (&ge; {gapThresholdDays} days)
            </p>
            <p
              className={`font-mono text-sm font-semibold ${
                gapSegments.length > 0 ? 'text-amber-800' : 'text-emerald-800'
              }`}
            >
              {gapSegments.length === 0
                ? 'No major gaps flagged'
                : `${gapSegments.length} ${gapSegments.length === 1 ? 'gap' : 'gaps'} identified`}
            </p>
            <p className="text-slate-500">
              {gapSegments.length > 0
                ? `Longest stretch: ${Math.max(...gapSegments.map((g) => g.days))} days`
                : `All consecutive events within ${gapThresholdDays} days`}
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 space-y-0.5">
            <p className="text-slate-500 font-medium">Evidentiary Readiness</p>
            <p className="font-mono text-sm font-semibold text-slate-900">
              {exhibits.filter((e) => e.verified).length}/{exhibits.length} Verified
            </p>
            <p className="text-slate-500">
              {isFiltered
                ? 'Showing filtered subset of ledger'
                : 'Complete chronological case sequence'}
            </p>
          </div>
        </div>

        {/* Proportional Calendar Scale Bar (Macro Overview) */}
        {datedEvents.length >= 2 && (
          <div className="pt-1 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
              <span>{formatAustralianDate(datedEvents[0].exhibit.date)}</span>
              <span className="font-sans text-slate-500">
                Proportional timeline scale — select any numbered marker to jump to event
              </span>
              <span>
                {formatAustralianDate(datedEvents[datedEvents.length - 1].exhibit.date)}
              </span>
            </div>

            <div
              className="relative h-10 bg-slate-50 border border-slate-200 rounded-md px-4 flex items-center"
              aria-label="Proportional chronological sequence bar"
            >
              {/* Base horizontal track */}
              <div className="relative w-full h-1.5 bg-slate-200 rounded-xs">
                {/* Highlighted narrative gap stretches along the proportional scale */}
                {gapSegments.map((gap) => (
                  <div
                    key={`scale-gap-${gap.indexAfter}`}
                    style={{
                      left: `${gap.startPct}%`,
                      width: `${gap.widthPct}%`,
                    }}
                    title={`${gap.days}-day narrative gap (${formatAustralianDate(gap.fromDate)} to ${formatAustralianDate(gap.toDate)})`}
                    className="absolute top-0 bottom-0 bg-amber-300/90 border-y border-amber-500/70"
                  />
                ))}

                {/* Proportional numbered event markers */}
                {datedEvents.map((entry, idx) => {
                  const pct =
                    lastUtc === firstUtc
                      ? datedEvents.length === 1
                        ? 50
                        : (idx / (datedEvents.length - 1)) * 100
                      : ((entry.utc - firstUtc) / spanMs) * 100;
                  const isFocused = focusedExhibitId === entry.exhibit.id;

                  return (
                    <button
                      key={`marker-${entry.exhibit.id}`}
                      type="button"
                      onClick={() => handleJumpToNode(entry.exhibit.id)}
                      style={{ left: `${pct}%` }}
                      title={`${entry.exhibit.exhibitCode} · ${formatAustralianDate(entry.exhibit.date)} — ${entry.exhibit.title}`}
                      aria-label={`Jump to event ${idx + 1}: ${entry.exhibit.exhibitCode} on ${formatAustralianDate(entry.exhibit.date)}`}
                      className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-xs font-mono text-[10px] font-semibold flex items-center justify-center border transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 ${
                        isFocused
                          ? 'bg-blue-900 text-white border-blue-950 scale-110 z-20'
                          : entry.exhibit.admissibility === 'Needs Subpoena'
                            ? 'bg-amber-50 text-amber-900 border-amber-600 hover:bg-amber-100 z-10'
                            : 'bg-white text-blue-900 border-blue-900 hover:bg-blue-900 hover:text-white z-10'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block w-3 h-3 rounded-[2px] bg-white border border-blue-900"
                />
                Indexed exhibit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block w-4 h-1.5 bg-amber-300 border border-amber-500/70"
                />
                Narrative gap (&ge; {gapThresholdDays} days)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block w-3 h-3 rounded-[2px] bg-amber-50 border border-amber-600"
                />
                Needs subpoena
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Undated Exhibits Alert (if any) */}
      {undatedEvents.length > 0 && (
        <div
          role="status"
          className="bg-amber-50/70 border border-amber-200 rounded-md p-4 space-y-2"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {undatedEvents.length}{' '}
              {undatedEvents.length === 1 ? 'exhibit has' : 'exhibits have'} no valid document date
            </span>
          </div>
          <p className="text-xs text-amber-900/90 leading-relaxed">
            Undated documents cannot be sequenced in your Court Book chronology:{' '}
            {undatedEvents.map((u) => `${u.exhibitCode} (${u.title})`).join(', ')}.
          </p>
        </div>
      )}

      {/* Visual Vertical Chronological Sequence */}
      <ol
        aria-label="Chronological sequence of exhibits"
        className="relative space-y-0 print-chronology-list"
      >
        {displaySequence.map((item, idx) => {
          const { exhibit } = item;
          const quickCitation = buildQuickCitation(exhibit);
          const isChronCopied = copiedId === `chron-${exhibit.id}`;
          const isLast = idx === displaySequence.length - 1;
          const isFocused = focusedExhibitId === exhibit.id;
          const hasMajorGap =
            item.connectorDays !== null && item.connectorDays >= gapThresholdDays;

          return (
            <li
              key={exhibit.id}
              id={`exhibit-${exhibit.id}`}
              className="relative pl-10 sm:pl-12 pb-6 last:pb-0 scroll-mt-24 print-chronology-item"
            >
              {/* Continuous Vertical Timeline Rail */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[13px] sm:left-[15px] top-7 bottom-0 w-px ${
                    hasMajorGap ? 'border-l border-dashed border-amber-500' : 'bg-slate-300'
                  }`}
                />
              )}

              {/* Crisp Numbered Sequence Node */}
              <span
                aria-hidden="true"
                className={`absolute left-0 top-1 w-7 h-7 sm:w-8 sm:h-8 rounded-xs font-mono text-xs font-semibold tabular-nums flex items-center justify-center border ${
                  isFocused
                    ? 'bg-blue-900 text-white border-blue-950'
                    : exhibit.admissibility === 'Needs Subpoena'
                      ? 'bg-amber-50 text-amber-900 border-amber-500'
                      : 'bg-white text-blue-900 border-blue-900'
                }`}
              >
                {String(item.seqNumber).padStart(2, '0')}
              </span>

              {/* Event Card */}
              <article
                className={`bg-white border rounded-md p-4 sm:p-5 space-y-2.5 transition-colors ${
                  isFocused
                    ? 'border-blue-900 ring-2 ring-blue-900/15'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {formatAustralianDate(exhibit.date)}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-semibold text-blue-900">{exhibit.exhibitCode}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-500">
                        Court Book pp. {exhibit.startPage}–{exhibit.endPage}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 leading-snug">
                      {exhibit.title}
                    </h3>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 no-print">
                    <button
                      type="button"
                      onClick={() => onToggleVerified(exhibit.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                        exhibit.verified
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {exhibit.verified && <Check className="w-3 h-3" aria-hidden="true" />}
                      <span>{exhibit.verified ? 'Verified' : 'Verify'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onCopyCitation(quickCitation, `chron-${exhibit.id}`)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {isChronCopied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          <span>Cite</span>
                        </>
                      )}
                    </button>

                    {onOpenCitationBuilder && (
                      <button
                        type="button"
                        onClick={() => onOpenCitationBuilder(exhibit.id)}
                        title="Customize pinpoint citation"
                        aria-label={`Customize citation for ${exhibit.exhibitCode}`}
                        className="p-1.5 text-slate-500 hover:text-blue-900 rounded transition-colors cursor-pointer"
                      >
                        <Quote className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{exhibit.factProved}</p>

                <div className="pt-1 border-t border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                  <span>{exhibit.category}</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span
                    className={
                      exhibit.admissibility === 'Needs Subpoena'
                        ? 'font-medium text-amber-700'
                        : 'text-slate-600'
                    }
                  >
                    {exhibit.admissibility}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="tabular-nums">
                    {exhibit.pageCount} {exhibit.pageCount === 1 ? 'page' : 'pages'}
                  </span>

                  {affidavitParasByCode && (() => {
                    const codeKey = exhibit.exhibitCode.trim().toUpperCase();
                    const paraNums = affidavitParasByCode.get(codeKey) ?? [];
                    const linkedStatements = witnessStatementsByCode?.get(codeKey) ?? [];
                    return (
                      <>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        {paraNums.length > 0 ? (
                          onNavigateToAffidavit ? (
                            <button
                              type="button"
                              onClick={onNavigateToAffidavit}
                              className="font-medium text-blue-900 hover:text-blue-950 hover:underline underline-offset-4 cursor-pointer tabular-nums"
                            >
                              Affidavit {formatParagraphCitationList(paraNums)}
                            </button>
                          ) : (
                            <span className="font-medium text-blue-900 tabular-nums">
                              Affidavit {formatParagraphCitationList(paraNums)}
                            </span>
                          )
                        ) : onNavigateToAffidavit ? (
                          <button
                            type="button"
                            onClick={onNavigateToAffidavit}
                            className="font-medium text-amber-700 hover:text-amber-900 hover:underline underline-offset-4 cursor-pointer"
                          >
                            Not yet cited in Affidavit
                          </button>
                        ) : (
                          <span className="font-medium text-amber-700">
                            Not yet cited in Affidavit
                          </span>
                        )}

                        {linkedStatements.length > 0 && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            {onNavigateToWitnesses ? (
                              <button
                                type="button"
                                onClick={onNavigateToWitnesses}
                                title={linkedStatements.join(', ')}
                                className="text-slate-600 hover:text-slate-900 hover:underline underline-offset-4 cursor-pointer tabular-nums"
                              >
                                {linkedStatements.length}{' '}
                                {linkedStatements.length === 1
                                  ? 'witness statement'
                                  : 'witness statements'}
                              </button>
                            ) : (
                              <span
                                title={linkedStatements.join(', ')}
                                className="text-slate-600 tabular-nums"
                              >
                                {linkedStatements.length}{' '}
                                {linkedStatements.length === 1
                                  ? 'witness statement'
                                  : 'witness statements'}
                              </span>
                            )}
                          </>
                        )}
                      </>
                    );
                  })()}
                </div>
              </article>

              {/* Elapsed Time Connector / Narrative Gap Detector Between Events */}
              {!isLast && item.connectorDays !== null && (
                <div className="mt-3">
                  {hasMajorGap ? (
                    <div className="rounded-md border border-amber-300 bg-amber-50/75 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-amber-950 flex items-center gap-1.5 tabular-nums">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                          <span>
                            Narrative gap: {formatElapsedDuration(item.connectorDays)} between
                            exhibits
                          </span>
                        </p>
                        <p className="text-xs text-amber-900/85 leading-relaxed">
                          {item.connectorEarlierDate && item.connectorLaterDate
                            ? `No dated record logged between ${formatAustralianDate(
                                item.connectorEarlierDate
                              )} and ${formatAustralianDate(
                                item.connectorLaterDate
                              )}. Check emails, SMS, bank statements, or notices from this window.`
                            : 'Check whether supporting correspondence or records exist during this stretch.'}
                        </p>
                      </div>

                      {item.connectorEarlierUtc !== null && item.connectorLaterUtc !== null && (
                        <button
                          type="button"
                          onClick={() =>
                            onAddExhibitInGap(
                              formatMidpointIso(
                                item.connectorEarlierUtc as number,
                                item.connectorLaterUtc as number
                              )
                            )
                          }
                          className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-950 bg-white border border-amber-300 hover:bg-amber-100 rounded-md transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Log exhibit in gap</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] font-mono text-slate-400 tabular-nums pl-1">
                      ↓ {formatElapsedDuration(item.connectorDays)}
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
