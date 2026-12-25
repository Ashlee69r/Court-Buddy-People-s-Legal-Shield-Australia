import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileText } from 'lucide-react';
import {
  computeClaimTotalsSummary,
  formatAudCurrency,
  formatAustralianDate,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  CaseProfile,
  ClaimCalculationSettings,
  ClaimLineItem,
  EvidenceExhibit,
  PreActionNoticeDraft,
  PreActionNoticeKind,
} from '../types/legal';
import { downloadPreActionNoticePdf } from '../utils/filingPdfs';

interface PreActionNoticeSectionProps {
  profile: CaseProfile;
  draft: PreActionNoticeDraft;
  claimItems: ClaimLineItem[];
  claimSettings: ClaimCalculationSettings;
  exhibits: EvidenceExhibit[];
  onUpdateDraft: (next: PreActionNoticeDraft) => void;
}

const NOTICE_KINDS: PreActionNoticeKind[] = [
  'Formal Letter of Demand',
  'Pre-Action Genuine Steps Notice',
  'Notice of Breach & Rectification Demand',
];

function getPreActionFramework(profile: CaseProfile): {
  statute: string;
  obligationNote: string;
} {
  if (profile.matterCategory === 'Family & Parenting') {
    return {
      statute: 'FCFCOA (Family Law) Rules 2021 — Schedule 1 Pre-Action Procedures & s 60I FDR',
      obligationNote:
        'Before filing parenting or financial applications in the FCFCOA, parties must exchange written notice of issues, complete full financial disclosure (property) or attend Family Dispute Resolution for a s 60I certificate (parenting), and file a Genuine Steps Certificate—unless a family violence, child safety, or urgency exemption applies.',
    };
  }
  switch (profile.jurisdiction) {
    case 'FED':
      return {
        statute: 'Civil Dispute Resolution Act 2011 (Cth) ss 4–6 (Genuine Steps Statement)',
        obligationNote:
          'Applicants in Federal Court and Division 2 general federal law matters must file a Genuine Steps Statement detailing pre-filing notice, document exchange, and ADR attempts (or explaining urgency/safety reasons why steps were not taken). Non-compliance may trigger adverse costs.',
      };
    case 'VIC':
      return {
        statute: 'Civil Procedure Act 2010 (Vic) ss 16–26 (Overarching Obligations)',
        obligationNote:
          'All litigants in Victorian courts owe a paramount duty to the Court and overarching obligations (proper basis, reasonable endeavours to resolve, proportionate costs, and early disclosure of critical documents). A signed Overarching Obligations Certification is filed with your first substantive document.',
      };
    case 'SA':
      return {
        statute: 'Uniform Civil Rules 2020 (SA) r 61.7 (Pre-Action Claim & Meeting)',
        obligationNote:
          'South Australian civil rules generally require serving a formal Pre-Action Claim with key documents and inviting a pre-action meeting before issuing proceedings, or risk costs sanctions.',
      };
    case 'NSW':
      return {
        statute: 'Civil Procedure Act 2005 (NSW) s 56 (Just, Quick & Cheap Resolution)',
        obligationNote:
          'Demonstrating clear pre-filing written notice, itemised loss breakdown, and a reasonable response window supports early resolution and protects your position on filing fees, interest, and costs.',
      };
    default:
      return {
        statute: `${JURISDICTIONS[profile.jurisdiction].proceduralRules}`,
        obligationNote:
          'Sending a clear, open written notice setting out the factual breach, itemised claim, and a reasonable 14-day response period demonstrates good-faith pre-action conduct to the Court or Tribunal.',
      };
  }
}

export function PreActionNoticeSection({
  profile,
  draft,
  claimItems,
  claimSettings,
  exhibits,
  onUpdateDraft,
}: PreActionNoticeSectionProps) {
  const [copied, setCopied] = useState(false);
  const jur = JURISDICTIONS[profile.jurisdiction];
  const preActionFramework = getPreActionFramework(profile);
  const claimSummary = useMemo(
    () => computeClaimTotalsSummary(claimItems, claimSettings, profile.hearingDate),
    [claimItems, claimSettings, profile.hearingDate]
  );

  const responseDueDate = useMemo(() => {
    const base = draft.noticeDate ? new Date(`${draft.noticeDate}T00:00:00`) : new Date();
    if (Number.isNaN(base.getTime())) return '';
    base.setDate(base.getDate() + Math.max(7, draft.responseDays));
    return base.toISOString().slice(0, 10);
  }, [draft.noticeDate, draft.responseDays]);

  const compiledText = useMemo(() => {
    const lines: string[] = [
      '================================================================================',
      draft.noticeKind.toUpperCase(),
      '================================================================================',
      `Date:   ${formatAustralianDate(draft.noticeDate)}`,
      `To:     ${profile.opposingParty || '[Opposing Party Name & Address]'}`,
      `From:   ${profile.litigantName || '[Your Full Name]'}${profile.litigantAddress ? `, ${profile.litigantAddress}` : ''}`,
      `Matter: ${profile.caseTitle || profile.matterCategory} (${jur.code})`,
      '',
      `Dear ${profile.opposingParty || 'Sir/Madam'},`,
      '',
      `I write formally to place you on notice of my claim and to provide a genuine opportunity to resolve this dispute without commencing or continuing proceedings in ${profile.courtTier.split('(')[0].trim()} (${jur.name}).`,
      '',
      '1. SUMMARY OF FACTS & BREACH',
      draft.breachSummary.trim() ||
        `This notice concerns my ${profile.matterCategory.toLowerCase()} dispute. Key supporting records include ${
          exhibits
            .slice(0, 5)
            .map((e) => `${e.exhibitCode} (${e.title}, ${formatAustralianDate(e.date)})`)
            .join('; ') || 'indexed correspondence and financial records'
        }.`,
      '',
    ];

    if (draft.includeClaimBreakdown && claimItems.length > 0) {
      lines.push('2. ITEMISED AMOUNT DEMANDED');
      claimItems.forEach((item) => {
        lines.push(`   - ${item.category}: ${item.description} — ${formatAudCurrency(item.amount)}`);
      });
      if (claimSummary.interestTotal > 0) {
        lines.push(`   - Accrued Pre-Judgment Interest — ${formatAudCurrency(claimSummary.interestTotal)}`);
      }
      lines.push(`   TOTAL DEMANDED: ${formatAudCurrency(claimSummary.grandTotal)}`, '');
    }

    lines.push(
      '3. ACTION REQUIRED & DEADLINE',
      draft.remedyRequested.trim() ||
        profile.ordersSought.trim() ||
        'Payment in full of the amount claimed and written confirmation of compliance.',
      '',
      `Please respond in writing or make payment within ${draft.responseDays} days (by ${
        responseDueDate ? formatAustralianDate(responseDueDate) : `${draft.responseDays} days from date`
      }).`,
      ...(draft.paymentDetails.trim()
        ? ['', `Payment / Response Instructions: ${draft.paymentDetails.trim()}`]
        : []),
      ''
    );

    if (draft.includeGenuineStepsClause) {
      lines.push(
        '4. GENUINE STEPS & COSTS NOTICE',
        `This notice is sent in good faith as a genuine step to resolve this dispute under ${preActionFramework.statute}. If no satisfactory response is received by the deadline above, I reserve the right to file proceedings without further notice and to tender this open correspondence on compliance with pre-action obligations, filing fees, and statutory interest.`,
        ''
      );
    }

    lines.push('Yours faithfully,', '', profile.litigantName || '[Your Full Legal Name]');
    return lines.join('\n');
  }, [draft, profile, jur, preActionFramework.statute, exhibits, claimItems, claimSummary, responseDueDate]);

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(compiledText).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([compiledText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pre-action-notice-${(profile.fileNumber || 'matter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAutoPopulate = () => {
    const topExhibits = [...exhibits]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4)
      .map((e) => `${e.exhibitCode} (${e.title}, dated ${formatAustralianDate(e.date)})`)
      .join('; ');
    onUpdateDraft({
      ...draft,
      breachSummary:
        draft.breachSummary.trim() ||
        `Despite prior written notice, the matters giving rise to this ${profile.matterCategory.toLowerCase()} dispute remain unresolved. My claim is corroborated by ${
          topExhibits || 'dated correspondence and financial records'
        }.`,
      remedyRequested:
        draft.remedyRequested.trim() ||
        profile.ordersSought.trim() ||
        (claimSummary.grandTotal > 0
          ? `Payment of ${formatAudCurrency(claimSummary.grandTotal)} in full settlement of the itemised claim above.`
          : 'Written confirmation of rectification and payment of all quantified losses.'),
    });
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Pre-Action Letter of Demand &amp; Genuine Steps Notice
          </h2>
          <p className="text-xs text-slate-500">
            Generate a formal Australian open letter of demand before filing—auto-populated from your
            Claim Schedule ({formatAudCurrency(claimSummary.grandTotal)}) and indexed exhibits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={handleAutoPopulate}
            className="px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md whitespace-nowrap cursor-pointer"
          >
            Auto-Fill from Case
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Text</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download (.txt)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadPreActionNoticePdf(profile, draft, claimItems, claimSettings, exhibits)
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download A4 PDF</span>
          </button>
        </div>
      </div>

      {/* Jurisdiction Pre-Action Statutory Framework Callout */}
      <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-1">
        <p className="text-xs font-semibold text-slate-800">
          Applicable Pre-Action Framework · {preActionFramework.statute}
        </p>
        <p className="text-xs text-slate-600 leading-relaxed">
          {preActionFramework.obligationNote}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Notice Format
              </label>
              <select
                value={draft.noticeKind}
                onChange={(e) =>
                  onUpdateDraft({ ...draft, noticeKind: e.target.value as PreActionNoticeKind })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
              >
                {NOTICE_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Letter Date
              </label>
              <input
                type="date"
                value={draft.noticeDate}
                onChange={(e) => onUpdateDraft({ ...draft, noticeDate: e.target.value })}
                className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Response Window (Days)
              </label>
              <input
                type="number"
                min={7}
                max={60}
                value={draft.responseDays}
                onChange={(e) =>
                  onUpdateDraft({
                    ...draft,
                    responseDays: Math.max(7, Number(e.target.value) || 14),
                  })
                }
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1">
                Due Date
              </span>
              <div className="px-2.5 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md text-slate-800">
                {responseDueDate ? formatAustralianDate(responseDueDate) : '—'}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Summary of Facts &amp; Breach
            </label>
            <textarea
              rows={4}
              value={draft.breachSummary}
              onChange={(e) => onUpdateDraft({ ...draft, breachSummary: e.target.value })}
              placeholder="Set out concise dated facts of the breach, non-payment, or defect and reference key documents..."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Remedy / Payment Required
            </label>
            <textarea
              rows={3}
              value={draft.remedyRequested}
              onChange={(e) => onUpdateDraft({ ...draft, remedyRequested: e.target.value })}
              placeholder="State the exact payment, bond release, refund, or repairs required to avoid filing..."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Payment / Reply Instructions (optional)
            </label>
            <input
              type="text"
              value={draft.paymentDetails}
              onChange={(e) => onUpdateDraft({ ...draft, paymentDetails: e.target.value })}
              placeholder="e.g., Written reply to my email or EFT payment (provide BSB/Account separately upon confirmation)"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div className="flex flex-col gap-2 pt-1 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.includeClaimBreakdown}
                onChange={(e) =>
                  onUpdateDraft({ ...draft, includeClaimBreakdown: e.target.checked })
                }
                className="rounded border-slate-300 text-blue-900"
              />
              <span>Include itemised Claim Schedule breakdown ({claimItems.length} items)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.includeGenuineStepsClause}
                onChange={(e) =>
                  onUpdateDraft({ ...draft, includeGenuineStepsClause: e.target.checked })
                }
                className="rounded border-slate-300 text-blue-900"
              />
              <span>Include Genuine Steps &amp; Open Costs Notice clause ({jur.code})</span>
            </label>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-700">Live Pre-Action Notice Preview</p>
            <span className="text-[11px] font-mono text-slate-500">Open Correspondence</span>
          </div>
          <pre className="bg-slate-50 border border-slate-200 rounded-md p-4 text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed max-h-[460px] overflow-y-auto">
            {compiledText}
          </pre>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Tip: Unlike a &ldquo;Without Prejudice&rdquo; settlement offer, a Letter of Demand /
            Pre-Action Notice is <strong>open correspondence</strong> that can be annexed to your
            Affidavit to show you gave fair notice before commencing proceedings.
          </p>
        </div>
      </div>
    </div>
  );
}
