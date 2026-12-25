import { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Eye, EyeOff, RotateCcw } from 'lucide-react';
import {
  buildExhibitPageRangeMap,
  computeClaimTotalsSummary,
  formatAudCurrency,
  getSpokenAddressForCourtTier,
} from '../data/australianLegalData';
import { BENCH_DRILL_SCENARIOS } from '../data/australianLegalReference';
import {
  CaseProfile,
  ClaimCalculationSettings,
  ClaimLineItem,
  EvidenceExhibit,
} from '../types/legal';

interface BenchDrillSectionProps {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  claimItems: ClaimLineItem[];
  claimSettings?: ClaimCalculationSettings;
}

export function BenchDrillSection({
  profile,
  exhibits,
  claimItems,
  claimSettings,
}: BenchDrillSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [userPracticeResponse, setUserPracticeResponse] = useState('');
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const { salutation, forumLabel } = useMemo(
    () => getSpokenAddressForCourtTier(profile.courtTier),
    [profile.courtTier]
  );

  const claimSummary = useMemo(
    () => computeClaimTotalsSummary(claimItems, claimSettings, profile.hearingDate),
    [claimItems, claimSettings, profile.hearingDate]
  );

  const topExhibitPhrase = useMemo(() => {
    if (exhibits.length === 0) return 'my indexed Court Book exhibits';
    const sorted = [...exhibits].sort((a, b) => a.date.localeCompare(b.date));
    const ranges = buildExhibitPageRangeMap(exhibits);
    const first = sorted[0];
    const r = ranges.get(first.exhibitCode.toUpperCase());
    return `Exhibit ${first.exhibitCode}${r ? ` (${r})` : ''} — ${first.title}`;
  }, [exhibits]);

  const scenario = BENCH_DRILL_SCENARIOS[activeIndex];

  const personalizedModelAnswer = useMemo(() => {
    const ordersBrief = profile.ordersSought.trim()
      ? profile.ordersSought.trim().replace(/\s+/g, ' ').slice(0, 180)
      : claimSummary.grandTotal > 0
        ? `payment of ${formatAudCurrency(claimSummary.grandTotal)} in accordance with my Claim Schedule`
        : 'the numbered orders set out in my application';
    const claimTotalStr =
      claimSummary.grandTotal > 0
        ? formatAudCurrency(claimSummary.grandTotal)
        : 'the amount set out in my application';

    return scenario.recommendedResponse
      .replace(/\{\{SALUTATION\}\}/g, salutation)
      .replace(/\{\{FORUM\}\}/g, forumLabel)
      .replace(/\{\{OATH\}\}/g, profile.oathType.toLowerCase())
      .replace(/\{\{ORDERS_BRIEF\}\}/g, ordersBrief)
      .replace(/\{\{TOP_EXHIBIT\}\}/g, topExhibitPhrase)
      .replace(/\{\{CLAIM_TOTAL\}\}/g, claimTotalStr);
  }, [scenario, salutation, forumLabel, profile.oathType, profile.ordersSought, topExhibitPhrase, claimSummary.grandTotal]);

  const goToIndex = (nextIdx: number) => {
    setActiveIndex((nextIdx + BENCH_DRILL_SCENARIOS.length) % BENCH_DRILL_SCENARIOS.length);
    setShowModelAnswer(false);
    setUserPracticeResponse('');
  };

  const toggleCompleted = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const isCompleted = completedIds.includes(scenario.id);

  return (
    <section
      id="bench-drill-section"
      aria-labelledby="bench-drill-heading"
      className="bg-white border border-slate-200 rounded-md p-6 space-y-5 print-section-break scroll-mt-24"
    >
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 id="bench-drill-heading" className="text-xl font-semibold text-slate-900">
            Interactive Bench Q&amp;A &amp; Objection Rehearsal Drill
          </h2>
          <p className="text-xs text-slate-500">
            Rehearse answering tough judicial questions and opposing objections (hearsay s 59,
            relevance s 55, late service, s 131 privilege) populated with your own case details.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600 shrink-0 no-print">
          <span>
            Drilled:{' '}
            <strong className="text-blue-900">
              {completedIds.length}/{BENCH_DRILL_SCENARIOS.length}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => {
              setCompletedIds([]);
              goToIndex(0);
            }}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Scenario Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goToIndex(activeIndex - 1)}
            aria-label="Previous drill scenario"
            className="p-1.5 text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="text-xs font-mono font-semibold text-slate-800 tabular-nums">
            Scenario {activeIndex + 1} of {BENCH_DRILL_SCENARIOS.length}
          </span>
          <button
            type="button"
            onClick={() => goToIndex(activeIndex + 1)}
            aria-label="Next drill scenario"
            className="p-1.5 text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-blue-900">
            {scenario.category} · {scenario.ruleCitation}
          </span>
        </div>
      </div>

      {/* Active Challenge Card */}
      <div className="bg-slate-50 border border-slate-200 rounded-md p-5 space-y-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {scenario.speaker} asks:
          </p>
          <p className="text-base font-medium text-slate-900 leading-relaxed">
            &ldquo;{scenario.prompt}&rdquo;
          </p>
        </div>

        <div className="space-y-1.5 no-print">
          <label
            htmlFor="bench-drill-input"
            className="block text-xs font-semibold text-slate-700"
          >
            Draft or Speak Your Response First (optional):
          </label>
          <textarea
            id="bench-drill-input"
            rows={2}
            value={userPracticeResponse}
            onChange={(e) => setUserPracticeResponse(e.target.value)}
            placeholder={`Practice starting calmly with "${salutation}, ..."`}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 leading-relaxed"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 no-print">
          <button
            type="button"
            onClick={() => setShowModelAnswer((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
          >
            {showModelAnswer ? (
              <>
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hide Model Response</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reveal Courtroom-Safe Response</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleCompleted(scenario.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer ${
              isCompleted
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isCompleted ? 'Practiced' : 'Mark Practiced'}</span>
          </button>
        </div>

        {showModelAnswer && (
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="bg-white border border-slate-200 rounded-md p-4 space-y-1">
              <p className="text-xs font-semibold text-blue-900">
                Recommended Spoken Response (Tailored to Your Case)
              </p>
              <p className="text-sm text-slate-900 leading-relaxed">
                &ldquo;{personalizedModelAnswer}&rdquo;
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-amber-50/70 border border-amber-200 rounded-md p-3 space-y-1">
                <p className="font-semibold text-amber-950">Common Trap to Avoid</p>
                <p className="text-amber-900 leading-relaxed">{scenario.trapToAvoid}</p>
              </div>
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-md p-3 space-y-1">
                <p className="font-semibold text-emerald-950">Key Procedural Takeaway</p>
                <p className="text-emerald-900 leading-relaxed">{scenario.keyTakeaway}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
