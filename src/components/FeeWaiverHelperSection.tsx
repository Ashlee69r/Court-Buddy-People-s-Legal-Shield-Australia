import { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Check, Copy, Download, FileText } from 'lucide-react';
import { formatAudCurrency, JURISDICTIONS } from '../data/australianLegalData';
import {
  FILING_FEE_SCHEDULE_VERSION,
  getFilingFeeScheduleForJurisdiction,
} from '../data/statutoryRates';
import { CaseProfile, FeeWaiverPathway, FeeWaiverProfile } from '../types/legal';

function sanitizePdfText(input: string): string {
  return (input || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '');
}

interface FeeWaiverHelperSectionProps {
  profile: CaseProfile;
  feeWaiver: FeeWaiverProfile;
  onUpdateFeeWaiver: (next: FeeWaiverProfile) => void;
}

const CONCESSION_CARDS = [
  'Centrelink Health Care Card',
  'Pensioner Concession Card',
  'Commonwealth Seniors Health Card',
  'DVA Gold / White Repatriation Health Card',
  'Full-Time Student / Youth Allowance / Austudy Card',
];

export function FeeWaiverHelperSection({
  profile,
  feeWaiver,
  onUpdateFeeWaiver,
}: FeeWaiverHelperSectionProps) {
  const [copied, setCopied] = useState(false);
  const jur = JURISDICTIONS[profile.jurisdiction];

  const totalOutgoings = feeWaiver.fortnightlyHousingCost + feeWaiver.fortnightlyLivingExpenses;
  const netFortnightly = feeWaiver.fortnightlyNetIncome - totalOutgoings;

  const eligibilityIndicator = useMemo(() => {
    if (feeWaiver.pathway === 'concession') {
      return {
        label: 'Strong Concession Pathway — Automatic Reduced / Exempt Fee Tier in Most Registries',
        tone: 'text-emerald-800',
        note: 'Attach a clear front-and-back copy of your current Centrelink/DVA concession card with the Registry fee reduction form.',
      };
    }
    if (feeWaiver.pathway === 'legalaid') {
      return {
        label: 'Legal Aid / CLC Assisted Pathway — Standard Fee Exemption Eligible',
        tone: 'text-emerald-800',
        note: 'Attach your Legal Aid grant letter or Community Legal Centre referral letter confirming representation or financial eligibility.',
      };
    }
    if (netFortnightly <= 150 || feeWaiver.liquidSavings <= 1500) {
      return {
        label: 'Likely Financial Hardship Eligibility — Low Surplus / Savings Profile',
        tone: 'text-emerald-800',
        note: 'Registrars assess whether paying the full filing/hearing fee would cause undue financial hardship given your net surplus and liquid cash.',
      };
    }
    return {
      label: 'Discretionary Hardship Assessment — Provide Clear Supporting Proof',
      tone: 'text-amber-800',
      note: 'Include 2–3 months of bank statements, payslips/Centrelink income statements, and rent/mortgage notices explaining why paying the fee causes hardship.',
    };
  }, [feeWaiver.pathway, feeWaiver.liquidSavings, netFortnightly]);

  const summaryText = useMemo(() => {
    const lines = [
      '================================================================================',
      `FEE WAIVER / REDUCTION FINANCIAL SUMMARY (${jur.code})`,
      '================================================================================',
      `Court / Tribunal:   ${profile.courtTier}`,
      `Matter / File No.:  ${profile.caseTitle || 'New Application'} (${profile.fileNumber || 'Pending'})`,
      `Applicant Name:     ${profile.litigantName || '[Your Full Name]'}`,
      `Waiver Basis:       ${
        feeWaiver.pathway === 'concession'
          ? `Concession Card (${feeWaiver.concessionCardType})`
          : feeWaiver.pathway === 'legalaid'
            ? 'Legal Aid Grant / Community Legal Centre Assisted'
            : 'Financial Hardship Application'
      }`,
      '',
      'FORTNIGHTLY INCOME & ESSENTIAL EXPENDITURE (AUD)',
      '--------------------------------------------------------------------------------',
      `Net Fortnightly Income (after tax):   ${formatAudCurrency(feeWaiver.fortnightlyNetIncome)}`,
      `Housing (Rent / Mortgage / Rates):    ${formatAudCurrency(feeWaiver.fortnightlyHousingCost)}`,
      `Essential Living & Utilities:         ${formatAudCurrency(feeWaiver.fortnightlyLivingExpenses)}`,
      `Total Essential Outgoings:            ${formatAudCurrency(totalOutgoings)}`,
      `Net Fortnightly Surplus / (Deficit):  ${formatAudCurrency(netFortnightly)}`,
      `Total Liquid Cash / Bank Savings:     ${formatAudCurrency(feeWaiver.liquidSavings)}`,
      `Number of Dependants:                 ${feeWaiver.dependantsCount}`,
      '',
      'HARDSHIP STATEMENT',
      '--------------------------------------------------------------------------------',
      feeWaiver.hardshipNotes.trim() ||
        'Paying the standard registry filing or hearing fee would cause undue financial hardship and impair my ability to meet essential household expenses.',
      '',
      `Governing Pathway Note (${jur.code}): ${jur.feeWaiverNote}`,
      '================================================================================',
    ];
    return lines.join('\n');
  }, [jur, profile, feeWaiver, totalOutgoings, netFortnightly]);

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(summaryText).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fee-waiver-prep-${jur.code.toLowerCase()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    const marginL = 18;
    const contentW = 210 - marginL * 2;
    let y = 18;

    doc.setFillColor(15, 23, 42);
    doc.rect(marginL, y, contentW, 15, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(255, 255, 255);
    doc.text(
      sanitizePdfText(`FEE WAIVER & FINANCIAL HARDSHIP WORKSHEET (${jur.code})`),
      marginL + 4,
      y + 6.5
    );
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(203, 213, 225);
    doc.text(
      sanitizePdfText(
        `FORUM: ${profile.courtTier.split('(')[0].trim()}  |  FILE: ${profile.fileNumber || 'PENDING'}  |  CONFIDENTIAL REGISTRY WORKSHEET`
      ).slice(0, 102),
      marginL + 4,
      y + 12
    );
    y += 21;

    doc.setFont('courier', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    for (const rawLine of summaryText.split('\n')) {
      if (rawLine.startsWith('====')) continue;
      if (!rawLine.trim()) {
        y += 3;
        continue;
      }
      const wrapped = doc.splitTextToSize(sanitizePdfText(rawLine), contentW) as string[];
      if (y + wrapped.length * 4.5 > 276) {
        doc.addPage();
        y = 20;
      }
      doc.text(wrapped, marginL, y);
      y += wrapped.length * 4.4;
    }

    doc.setDrawColor(203, 213, 225);
    doc.line(marginL, 283, marginL + contentW, 283);
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'COURT BUDDY AUSTRALIA  |  ATTACH TO OFFICIAL REGISTRY FEE EXEMPTION / REDUCTION FORM',
      marginL,
      287.5
    );
    doc.save(`fee-waiver-hardship-${jur.code.toLowerCase()}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Fee Waiver &amp; Financial Hardship Prep Sheet
          </h2>
          <p className="text-xs text-slate-500">
            Prepare the exact figures and supporting attachments required for a {jur.name} (
            {jur.code}) court or tribunal fee reduction or waiver request.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied Summary</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Summary</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download (.txt)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {/* Jurisdiction Fee Waiver Rule */}
      <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-1.5">
        <p className="text-xs font-semibold text-slate-800">
          {jur.name} ({jur.code}) Fee Waiver Pathway
        </p>
        <p className="text-xs text-slate-600 leading-relaxed">{jur.feeWaiverNote}</p>
        {(profile.jurisdiction === 'FED' || profile.matterCategory === 'Family & Parenting') && (
          <p className="text-xs text-blue-900 leading-relaxed pt-1">
            <strong>Federal Court &amp; FCFCOA Regulations 2022 Note:</strong> Concession card
            holders, Legal Aid recipients, and financial hardship applicants qualify for general
            exemption on most filing/hearing fees, except <strong>Divorce / Nullity</strong>{' '}
            applications which attract a statutory <em>reduced fee</em> rather than a 100%
            exemption.
          </p>
        )}
      </div>

      {/* Pathway Selector */}
      <div
        role="group"
        aria-label="Select fee waiver eligibility pathway"
        className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md w-fit"
      >
        {(
          [
            { id: 'concession', label: 'Concession Card' },
            { id: 'legalaid', label: 'Legal Aid / CLC' },
            { id: 'hardship', label: 'Financial Hardship' },
          ] as { id: FeeWaiverPathway; label: string }[]
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onUpdateFeeWaiver({ ...feeWaiver, pathway: opt.id })}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              feeWaiver.pathway === opt.id
                ? 'bg-white text-blue-900 font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          {feeWaiver.pathway === 'concession' && (
            <div className="space-y-1.5">
              <label htmlFor="fw-card" className="block text-xs font-semibold text-slate-700">
                Concession Card Type
              </label>
              <select
                id="fw-card"
                value={feeWaiver.concessionCardType}
                onChange={(e) =>
                  onUpdateFeeWaiver({ ...feeWaiver, concessionCardType: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
              >
                {CONCESSION_CARDS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="fw-income" className="block text-xs font-semibold text-slate-700">
                Net Fortnightly Income (AUD)
              </label>
              <input
                id="fw-income"
                type="number"
                min={0}
                value={feeWaiver.fortnightlyNetIncome}
                onChange={(e) =>
                  onUpdateFeeWaiver({
                    ...feeWaiver,
                    fortnightlyNetIncome: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fw-housing" className="block text-xs font-semibold text-slate-700">
                Fortnightly Rent / Mortgage (AUD)
              </label>
              <input
                id="fw-housing"
                type="number"
                min={0}
                value={feeWaiver.fortnightlyHousingCost}
                onChange={(e) =>
                  onUpdateFeeWaiver({
                    ...feeWaiver,
                    fortnightlyHousingCost: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fw-living" className="block text-xs font-semibold text-slate-700">
                Fortnightly Food, Bills &amp; Transport (AUD)
              </label>
              <input
                id="fw-living"
                type="number"
                min={0}
                value={feeWaiver.fortnightlyLivingExpenses}
                onChange={(e) =>
                  onUpdateFeeWaiver({
                    ...feeWaiver,
                    fortnightlyLivingExpenses: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fw-savings" className="block text-xs font-semibold text-slate-700">
                Available Liquid Cash / Bank Balance (AUD)
              </label>
              <input
                id="fw-savings"
                type="number"
                min={0}
                value={feeWaiver.liquidSavings}
                onChange={(e) =>
                  onUpdateFeeWaiver({
                    ...feeWaiver,
                    liquidSavings: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="fw-deps" className="block text-xs font-semibold text-slate-700">
                Dependants
              </label>
              <input
                id="fw-deps"
                type="number"
                min={0}
                max={15}
                value={feeWaiver.dependantsCount}
                onChange={(e) =>
                  onUpdateFeeWaiver({
                    ...feeWaiver,
                    dependantsCount: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="fw-notes" className="block text-xs font-semibold text-slate-700">
                Brief Hardship Explanation for Registrar
              </label>
              <input
                id="fw-notes"
                type="text"
                value={feeWaiver.hardshipNotes}
                onChange={(e) =>
                  onUpdateFeeWaiver({ ...feeWaiver, hardshipNotes: e.target.value })
                }
                placeholder="e.g., Currently receiving JobSeeker / single parent covering medical expenses..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Readout & Supporting Documents Checklist */}
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-md p-5 space-y-4 tabular-nums">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-700">
              Fortnightly Net Surplus / (Deficit)
            </p>
            <p
              className={`text-2xl font-semibold font-mono ${
                netFortnightly <= 150 ? 'text-emerald-800' : 'text-slate-900'
              }`}
            >
              {formatAudCurrency(netFortnightly)}
            </p>
            <p className={`text-xs font-semibold ${eligibilityIndicator.tone}`}>
              {eligibilityIndicator.label}
            </p>
            <p className="text-xs text-slate-600 leading-relaxed pt-1">
              {eligibilityIndicator.note}
            </p>
          </div>

          <div className="border-t border-slate-200 pt-3 space-y-1.5">
            <p className="text-xs font-semibold text-slate-700">
              Standard Documents to Attach at Registry
            </p>
            <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
              <li>Completed {jur.code} Court / Tribunal Fee Waiver or Reduction Application Form</li>
              <li>Front &amp; back copy of Centrelink / DVA card (if Concession pathway)</li>
              <li>Last 2 payslips or Centrelink Income Statement (if Financial Hardship)</li>
              <li>Last 2–3 months of bank account summaries showing closing balances</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Jurisdiction Indicative Filing Fee & Concession Savings Schedule */}
      {(() => {
        const feeRows = getFilingFeeScheduleForJurisdiction(profile.jurisdiction);
        return (
          <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h3 className="text-xs font-semibold text-slate-900">
                  {jur.name} ({jur.code}) Indicative Court &amp; Tribunal Filing Fees
                </h3>
                <p className="text-[11px] text-slate-500">
                  {FILING_FEE_SCHEDULE_VERSION} · Indicative individual rates — confirm exact fee at
                  lodgement after 1 July annual CPI indexation.
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-600">
                {feeRows.length} {feeRows.length === 1 ? 'forum tier' : 'forum tiers'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-600 bg-white">
                    <th className="py-2.5 px-4">Forum &amp; Application</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Standard Fee</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Concession / Reduced</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Potential Saving</th>
                    <th className="py-2.5 px-4">Waiver Rule &amp; Statutory Authority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {feeRows.map((row) => {
                    const saving = Math.max(0, row.standardFeeAud - row.concessionFeeAud);
                    return (
                      <tr key={`${row.forumName}-${row.applicationType}`} className="align-top">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{row.forumName}</p>
                          <p className="text-[11px] text-slate-600 mt-0.5">{row.applicationType}</p>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-800 whitespace-nowrap">
                          {formatAudCurrency(row.standardFeeAud)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-emerald-800 whitespace-nowrap">
                          {row.concessionFeeAud === 0
                            ? '$0.00 (Exempt)'
                            : formatAudCurrency(row.concessionFeeAud)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-blue-900 whitespace-nowrap">
                          {saving > 0 ? `Save ${formatAudCurrency(saving)}` : '—'}
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-[11px] text-slate-700 leading-relaxed">{row.notes}</p>
                          <p className="text-[11px] font-mono text-slate-500 mt-1">
                            {row.authority}
                          </p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
