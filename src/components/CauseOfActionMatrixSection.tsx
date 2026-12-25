import { useMemo } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { PROOF_MATRIX_TEMPLATES } from '../data/australianLegalReference';
import {
  AffidavitParagraph,
  EvidenceExhibit,
  ProofMatrixState,
} from '../types/legal';

interface CauseOfActionMatrixSectionProps {
  state: ProofMatrixState;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  onUpdateState: (next: ProofMatrixState) => void;
}

export function CauseOfActionMatrixSection({
  state,
  exhibits,
  paragraphs,
  onUpdateState,
}: CauseOfActionMatrixSectionProps) {
  const activeTemplate = useMemo(
    () =>
      PROOF_MATRIX_TEMPLATES.find((t) => t.id === state.causeId) ?? PROOF_MATRIX_TEMPLATES[0],
    [state.causeId]
  );

  const coverageStats = useMemo(() => {
    let covered = 0;
    let partial = 0;
    let gaps = 0;
    for (const el of activeTemplate.elements) {
      const link = state.elementLinks[el.id];
      const hasEx = (link?.exhibitCodes.length ?? 0) > 0;
      const hasPara = (link?.paraNumbers.length ?? 0) > 0;
      if (hasEx && hasPara) covered += 1;
      else if (hasEx || hasPara) partial += 1;
      else gaps += 1;
    }
    const pct =
      activeTemplate.elements.length > 0
        ? Math.round(((covered + partial * 0.5) / activeTemplate.elements.length) * 100)
        : 0;
    return { covered, partial, gaps, pct };
  }, [activeTemplate, state.elementLinks]);

  const updateElement = (
    elementId: string,
    updater: (prev: { exhibitCodes: string[]; paraNumbers: number[]; notes: string }) => {
      exhibitCodes: string[];
      paraNumbers: number[];
      notes: string;
    }
  ) => {
    const current = state.elementLinks[elementId] ?? {
      exhibitCodes: [],
      paraNumbers: [],
      notes: '',
    };
    onUpdateState({
      ...state,
      elementLinks: {
        ...state.elementLinks,
        [elementId]: updater(current),
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Cause-of-Action Proof Matrix (Evidentiary Gap Finder)
          </h2>
          <p className="text-xs text-slate-500">
            Every legal claim requires proving specific elements. Map each required element against
            your sworn Affidavit paragraphs and Court Book exhibits to expose missing proof before
            hearing day.
          </p>
        </div>

        <div className="text-xs font-mono tabular-nums text-slate-700 shrink-0">
          Proof Coverage:{' '}
          <strong className={coverageStats.gaps > 0 ? 'text-amber-800' : 'text-emerald-800'}>
            {coverageStats.pct}%
          </strong>{' '}
          ({coverageStats.covered} complete · {coverageStats.partial} partial · {coverageStats.gaps}{' '}
          gaps)
        </div>
      </div>

      {/* Cause of Action Selector */}
      <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label
            htmlFor="proof-cause-select"
            className="text-xs font-semibold text-slate-700 whitespace-nowrap"
          >
            Claim / Dispute Type:
          </label>
          <select
            id="proof-cause-select"
            value={activeTemplate.id}
            onChange={(e) => onUpdateState({ ...state, causeId: e.target.value })}
            className="flex-1 px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-900"
          >
            {PROOF_MATRIX_TEMPLATES.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.title}
              </option>
            ))}
          </select>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">{activeTemplate.overview}</p>

        {activeTemplate.id !== 'family-property-2025' && (
          <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 no-print">
            <span>
              <strong className="text-slate-800">Family Law Property Matter?</strong> Check the{' '}
              <em>10 June 2025 Family Law Amendment Act 2024</em> matrix (statutory financial
              disclosure, s 4AB economic abuse &amp; companion animals).
            </span>
            <button
              type="button"
              onClick={() => onUpdateState({ ...state, causeId: 'family-property-2025' })}
              className="px-2.5 py-1 font-semibold text-blue-900 bg-white hover:bg-blue-50 border border-blue-200 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Load 2025 Family Property Matrix
            </button>
          </div>
        )}
      </div>

      {/* Elements Mapping List */}
      <div className="space-y-3">
        {activeTemplate.elements.map((el, idx) => {
          const link = state.elementLinks[el.id] ?? {
            exhibitCodes: [],
            paraNumbers: [],
            notes: '',
          };
          const hasEx = link.exhibitCodes.length > 0;
          const hasPara = link.paraNumbers.length > 0;
          const status =
            hasEx && hasPara ? 'Proved (Affidavit + Exhibit)' : hasEx || hasPara ? 'Partial Proof' : 'Evidentiary Gap';

          return (
            <div
              key={el.id}
              className="border border-slate-200 rounded-md p-4 bg-white space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-slate-900">
                    <span className="font-mono text-xs text-blue-900 mr-2 tabular-nums">
                      E{idx + 1}.
                    </span>
                    {el.label}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">
                    {el.statutoryRef} — {el.proofGuidance}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                    hasEx && hasPara
                      ? 'text-emerald-800'
                      : hasEx || hasPara
                        ? 'text-blue-900'
                        : 'text-amber-800'
                  }`}
                >
                  {hasEx && hasPara ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{status}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-4 space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-600">
                    Supporting Exhibits ({link.exhibitCodes.length})
                  </p>
                  {exhibits.length === 0 ? (
                    <p className="text-[11px] text-slate-400">No exhibits in ledger yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {exhibits.map((ex) => {
                        const active = link.exhibitCodes.includes(ex.exhibitCode);
                        return (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() =>
                              updateElement(el.id, (prev) => ({
                                ...prev,
                                exhibitCodes: active
                                  ? prev.exhibitCodes.filter((c) => c !== ex.exhibitCode)
                                  : [...prev.exhibitCodes, ex.exhibitCode],
                              }))
                            }
                            title={ex.title}
                            className={`px-2 py-1 text-[11px] font-mono rounded border cursor-pointer tabular-nums ${
                              active
                                ? 'bg-blue-900 text-white border-blue-900'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {ex.exhibitCode}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="md:col-span-4 space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-600">
                    Sworn Affidavit Paragraphs ({link.paraNumbers.length})
                  </p>
                  {paragraphs.length === 0 ? (
                    <p className="text-[11px] text-slate-400">No affidavit paragraphs drafted yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {paragraphs.map((p, pIdx) => {
                        const pNum = pIdx + 1;
                        const active = link.paraNumbers.includes(pNum);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() =>
                              updateElement(el.id, (prev) => ({
                                ...prev,
                                paraNumbers: active
                                  ? prev.paraNumbers.filter((n) => n !== pNum)
                                  : [...prev.paraNumbers, pNum].sort((a, b) => a - b),
                              }))
                            }
                            title={p.heading || `Paragraph ${pNum}`}
                            className={`px-2 py-1 text-[11px] font-mono rounded border cursor-pointer tabular-nums ${
                              active
                                ? 'bg-blue-900 text-white border-blue-900'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            ¶{pNum}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="md:col-span-4 space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600">
                    Gap Action / Proof Note
                  </label>
                  <input
                    type="text"
                    value={link.notes}
                    onChange={(e) =>
                      updateElement(el.id, (prev) => ({ ...prev, notes: e.target.value }))
                    }
                    placeholder="e.g., Request copy of entry report or add para 9"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
