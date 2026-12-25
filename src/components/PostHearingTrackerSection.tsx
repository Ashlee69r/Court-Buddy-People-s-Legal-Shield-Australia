import { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import { AlertTriangle, Check, Copy, Download, FileText } from 'lucide-react';
import {
  calculateDaysUntil,
  formatAudCurrency,
  formatAustralianDate,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  CaseProfile,
  EnforcementPathway,
  PostHearingOutcome,
  PostHearingRecord,
} from '../types/legal';
import { getAppealWindowForForum } from '../utils/australianDeadlines';

interface PostHearingTrackerSectionProps {
  profile: CaseProfile;
  record: PostHearingRecord;
  onUpdateRecord: (next: PostHearingRecord) => void;
}

const OUTCOMES: PostHearingOutcome[] = [
  'Pending Hearing',
  'Orders in My Favour',
  'Consent Orders / Settled',
  'Partial Success',
  'Dismissed / Adverse Orders',
  'Reserved Decision',
];

const ENFORCEMENT_STEPS: EnforcementPathway[] = [
  'Not Needed / Paid in Full',
  'Letter of Demand (Post-Judgment)',
  'Examination Notice / Financial Disclosure',
  'Instalment Order',
  'Garnishee Order (Wages / Bank)',
  'Writ for Levy of Property / Warrant',
];

function addDaysIso(isoDate: string, days: number): string | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  if (Number.isNaN(dt.getTime())) return null;
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

function sanitizePdf(value: string): string {
  return value
    .replace(/\u2014/g, '--')
    .replace(/\u2013/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ');
}

export function PostHearingTrackerSection({
  profile,
  record,
  onUpdateRecord,
}: PostHearingTrackerSectionProps) {
  const [copiedDemand, setCopiedDemand] = useState(false);
  const jur = JURISDICTIONS[profile.jurisdiction];

  const appealInfo = useMemo(
    () => getAppealWindowForForum(profile.jurisdiction, profile.courtTier),
    [profile.jurisdiction, profile.courtTier]
  );

  const appealDeadlineIso = useMemo(
    () => addDaysIso(record.judgmentDate, appealInfo.appealDays),
    [record.judgmentDate, appealInfo.appealDays]
  );
  const appealDaysRemaining = appealDeadlineIso ? calculateDaysUntil(appealDeadlineIso) : null;
  const paymentDaysRemaining = record.paymentDueDate
    ? calculateDaysUntil(record.paymentDueDate)
    : null;
  const balanceRemaining = Math.max(0, record.amountAwarded - record.amountReceived);
  const isTribunalForum = /(tribunal|ncat|vcat|qcat|sacat|tascat|acat|ntcat|\bsat\b)/i.test(
    profile.courtTier
  );
  const meetsBankruptcyThreshold = balanceRemaining >= 10000;

  const postJudgmentDemandText = useMemo(() => {
    const today = formatAustralianDate(new Date().toISOString().slice(0, 10));
    return [
      'NOTICE OF UNPAID COURT / TRIBUNAL ORDER — REQUEST FOR PAYMENT',
      '================================================================================',
      `Date:        ${today}`,
      `From:        ${profile.litigantName || '[Your Full Name]'} (${profile.litigantRole})`,
      `To:          ${profile.opposingParty || '[Paying Party]'}`,
      `Matter:      ${profile.caseTitle || 'Proceedings'} | File No: ${profile.fileNumber || '[File No.]'}`,
      `Forum:       ${appealInfo.forumLabel} (${jur.code})`,
      '',
      `Dear ${profile.opposingParty || 'Sir/Madam'},`,
      '',
      `On ${record.judgmentDate ? formatAustralianDate(record.judgmentDate) : '[Date of Order]'}, ${appealInfo.forumLabel} made orders requiring payment of ${formatAudCurrency(record.amountAwarded)}${
        record.paymentDueDate ? ` on or before ${formatAustralianDate(record.paymentDueDate)}` : ''
      }.`,
      '',
      `Total Ordered:      ${formatAudCurrency(record.amountAwarded)}`,
      `Amount Received:    ${formatAudCurrency(record.amountReceived)}`,
      `Balance Remaining:  ${formatAudCurrency(balanceRemaining)}`,
      '',
      record.ordersSummary.trim() ? `Order Summary: ${record.ordersSummary.trim()}\n` : '',
      'Please remit the outstanding balance within 7 calendar days to my nominated bank account below (quoting the File Number as reference):',
      '  Account Name: [Insert Account Name]',
      '  BSB:          [XXX-XXX]',
      '  Account No.:  [XXXXXXXX]',
      '',
      `If payment is not received within 7 days, I intend to register and enforce the order without further notice (which may include an Examination Notice, Garnishee Order, Writ for Levy of Property${
        meetsBankruptcyThreshold ? ', or an AFSA Bankruptcy Notice' : ''
      }, together with enforcement fees and post-judgment interest where applicable).`,
      '',
      'Yours faithfully,',
      profile.litigantName || '[Your Full Name]',
      '================================================================================',
    ]
      .filter((line) => line !== undefined)
      .join('\n');
  }, [
    profile,
    appealInfo.forumLabel,
    jur.code,
    record,
    balanceRemaining,
    meetsBankruptcyThreshold,
  ]);

  const handleCopyDemand = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(postJudgmentDemandText).catch(() => {});
    }
    setCopiedDemand(true);
    window.setTimeout(() => setCopiedDemand(false), 1800);
  };

  const handleDownloadDemand = () => {
    const blob = new Blob([postJudgmentDemandText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `post-judgment-payment-request-${(profile.fileNumber || 'matter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadDemandPdf = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const marginL = 22;
    const marginR = 20;
    const contentW = 210 - marginL - marginR;
    const today = formatAustralianDate(new Date().toISOString().slice(0, 10));
    let y = 22;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 58, 138);
    doc.text(
      sanitizePdf(`${jur.name.toUpperCase()}  |  ${appealInfo.forumLabel.toUpperCase()}`),
      marginL,
      y
    );
    y += 7;

    doc.setFont('times', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text('NOTICE OF UNPAID COURT / TRIBUNAL ORDER', marginL, y);
    y += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Formal Post-Judgment Request for Payment Prior to Enforcement', marginL, y);
    y += 4;
    doc.setDrawColor(30, 58, 138);
    doc.setLineWidth(0.5);
    doc.line(marginL, y, 210 - marginR, y);
    y += 8;

    // Metadata block
    const metaRows: Array<[string, string]> = [
      ['Date of Notice:', today],
      ['From (Creditor):', `${profile.litigantName || '[Your Full Name]'} (${profile.litigantRole})`],
      ['To (Debtor):', profile.opposingParty || '[Paying Party]'],
      ['Proceeding:', `${profile.caseTitle || 'Proceedings'} | File No: ${profile.fileNumber || '[File No.]'}`],
      ['Order Date:', record.judgmentDate ? formatAustralianDate(record.judgmentDate) : '[Date of Order]'],
    ];
    metaRows.forEach(([label, val]) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      doc.text(label, marginL, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      const wrapped = doc.splitTextToSize(sanitizePdf(val), contentW - 36);
      doc.text(wrapped, marginL + 36, y);
      y += Math.max(5.5, wrapped.length * 4.5);
    });

    y += 4;
    // Financial summary box
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.rect(marginL, y, contentW, 24, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('AMOUNT ORDERED', marginL + 5, y + 7);
    doc.text('RECEIVED TO DATE', marginL + 62, y + 7);
    doc.text('OUTSTANDING BALANCE', marginL + 118, y + 7);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(formatAudCurrency(record.amountAwarded), marginL + 5, y + 16);
    doc.text(formatAudCurrency(record.amountReceived), marginL + 62, y + 16);
    doc.setTextColor(30, 58, 138);
    doc.text(formatAudCurrency(balanceRemaining), marginL + 118, y + 16);
    y += 32;

    const writePara = (text: string, bold = false) => {
      doc.setFont('times', bold ? 'bold' : 'normal');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      const lines = doc.splitTextToSize(sanitizePdf(text), contentW);
      if (y + lines.length * 5.4 > 272) {
        doc.addPage();
        y = 24;
      }
      doc.text(lines, marginL, y);
      y += lines.length * 5.4 + 4;
    };

    writePara(`Dear ${profile.opposingParty || 'Sir/Madam'},`);
    writePara(
      `On ${record.judgmentDate ? formatAustralianDate(record.judgmentDate) : '[Date of Order]'}, ${appealInfo.forumLabel} made final orders requiring you to pay ${formatAudCurrency(record.amountAwarded)}${
        record.paymentDueDate ? ` on or before ${formatAustralianDate(record.paymentDueDate)}` : ''
      }. To date, ${formatAudCurrency(record.amountReceived)} has been received, leaving an unpaid balance of ${formatAudCurrency(balanceRemaining)}.`
    );

    if (record.ordersSummary.trim()) {
      writePara(`Summary of Orders Made: ${record.ordersSummary.trim()}`);
    }

    writePara(
      'Please remit the outstanding balance of ' +
        formatAudCurrency(balanceRemaining) +
        ' within 7 calendar days of the date of this notice by electronic funds transfer to the nominated account below, quoting the Court File Number as reference:'
    );

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(marginL, y, contentW, 24, 'FD');
    doc.setFont('courier', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Account Name:  [Insert Account Name]', marginL + 5, y + 7);
    doc.text('BSB:           [XXX-XXX]', marginL + 5, y + 13.5);
    doc.text(
      sanitizePdf(`Account No.:   [XXXXXXXX]   |   Reference: ${profile.fileNumber || '[File No.]'}`),
      marginL + 5,
      y + 20
    );
    y += 31;

    writePara(
      `If full payment is not received within 7 calendar days, I intend to proceed with formal enforcement without further notice. Enforcement steps available in ${jur.name} may include registering a certified order, issuing an Examination Notice, Garnishee Order (wages or bank account), Writ for Levy of Property${
        meetsBankruptcyThreshold
          ? ', or applying to AFSA for a Bankruptcy Notice (debt meets the $10,000 statutory threshold)'
          : ''
      }, together with recoverable enforcement fees and statutory post-judgment interest where applicable.`
    );

    writePara('Yours faithfully,');
    y += 6;
    writePara(profile.litigantName || '[Your Full Name]', true);

    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(203, 213, 225);
      doc.line(marginL, 281, 210 - marginR, 281);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        sanitizePdf(`Post-Judgment Payment Notice | ${profile.fileNumber || 'Matter'}`),
        marginL,
        286
      );
      doc.text(`Page ${i} of ${totalPages}`, 210 - marginR, 286, { align: 'right' });
    }

    const slug = (profile.fileNumber || profile.caseTitle || 'matter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40);
    doc.save(`post-judgment-payment-notice-${slug || 'matter'}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Post-Hearing Outcome, Appeal Window &amp; Enforcement Tracker
          </h2>
          <p className="text-xs text-slate-500">
            Track final orders, strict appeal or internal review deadlines for{' '}
            {appealInfo.forumLabel}, and Australian debt enforcement steps if an order goes unpaid.
          </p>
        </div>

        {balanceRemaining > 0 && (
          <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={handleCopyDemand}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
            >
              {copiedDemand ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Copied Notice</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Payment Notice</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadDemand}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Demand (.txt)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadDemandPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Demand (.pdf)</span>
            </button>
          </div>
        )}
      </div>

      {/* Live Appeal & Payment Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-md p-4 tabular-nums">
        <div className="space-y-0.5">
          <p className="text-xs text-slate-500">
            Indicative Appeal / Review Limit ({appealInfo.appealDays}d)
          </p>
          <p className="text-base font-semibold font-mono text-slate-900">
            {appealDeadlineIso ? formatAustralianDate(appealDeadlineIso) : 'Enter judgment date'}
          </p>
          <p
            className={`text-xs font-medium ${
              appealDaysRemaining !== null && appealDaysRemaining <= 7
                ? 'text-red-700'
                : 'text-slate-600'
            }`}
          >
            {appealDaysRemaining === null
              ? appealInfo.appealBody
              : appealDaysRemaining < 0
                ? `Expired ${Math.abs(appealDaysRemaining)} days ago`
                : `${appealDaysRemaining} days remaining · ${appealInfo.appealBody}`}
          </p>
        </div>

        <div className="space-y-0.5">
          <p className="text-xs text-slate-500">Payment Due Date</p>
          <p className="text-base font-semibold font-mono text-slate-900">
            {record.paymentDueDate ? formatAustralianDate(record.paymentDueDate) : 'Not set'}
          </p>
          <p
            className={`text-xs font-medium ${
              paymentDaysRemaining !== null && paymentDaysRemaining < 0 && balanceRemaining > 0
                ? 'text-red-700'
                : 'text-slate-600'
            }`}
          >
            {paymentDaysRemaining === null
              ? 'Record due date from sealed orders'
              : balanceRemaining === 0 && record.amountAwarded > 0
                ? 'Paid in full'
                : paymentDaysRemaining < 0
                  ? `Overdue by ${Math.abs(paymentDaysRemaining)} days`
                  : `Due in ${paymentDaysRemaining} days`}
          </p>
        </div>

        <div className="space-y-0.5">
          <p className="text-xs text-slate-500">Outstanding Order Balance</p>
          <p
            className={`text-lg font-semibold font-mono ${
              balanceRemaining > 0 ? 'text-blue-900' : 'text-emerald-800'
            }`}
          >
            {formatAudCurrency(balanceRemaining)}
          </p>
          <p className="text-xs text-slate-500">
            Awarded {formatAudCurrency(record.amountAwarded)} · Received{' '}
            {formatAudCurrency(record.amountReceived)}
          </p>
        </div>
      </div>

      {/* Inputs + Forum Enforcement Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="ph-outcome" className="block text-xs font-semibold text-slate-700">
                Hearing Outcome
              </label>
              <select
                id="ph-outcome"
                value={record.outcome}
                onChange={(e) =>
                  onUpdateRecord({ ...record, outcome: e.target.value as PostHearingOutcome })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
              >
                {OUTCOMES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ph-jdate" className="block text-xs font-semibold text-slate-700">
                Date of Judgment / Final Orders
              </label>
              <input
                id="ph-jdate"
                type="date"
                value={record.judgmentDate}
                onChange={(e) => onUpdateRecord({ ...record, judgmentDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ph-awarded" className="block text-xs font-semibold text-slate-700">
                Amount Awarded (AUD)
              </label>
              <input
                id="ph-awarded"
                type="number"
                min={0}
                step="0.01"
                value={record.amountAwarded}
                onChange={(e) =>
                  onUpdateRecord({
                    ...record,
                    amountAwarded: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ph-received" className="block text-xs font-semibold text-slate-700">
                Amount Paid / Received (AUD)
              </label>
              <input
                id="ph-received"
                type="number"
                min={0}
                step="0.01"
                value={record.amountReceived}
                onChange={(e) =>
                  onUpdateRecord({
                    ...record,
                    amountReceived: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ph-due" className="block text-xs font-semibold text-slate-700">
                Order Payment Due Date
              </label>
              <input
                id="ph-due"
                type="date"
                value={record.paymentDueDate}
                onChange={(e) => onUpdateRecord({ ...record, paymentDueDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ph-enf" className="block text-xs font-semibold text-slate-700">
                Active Enforcement Step
              </label>
              <select
                id="ph-enf"
                value={record.enforcementStep}
                onChange={(e) =>
                  onUpdateRecord({
                    ...record,
                    enforcementStep: e.target.value as EnforcementPathway,
                  })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
              >
                {ENFORCEMENT_STEPS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ph-orders" className="block text-xs font-semibold text-slate-700">
              Exact Wording of Final Orders Made
            </label>
            <textarea
              id="ph-orders"
              rows={2}
              value={record.ordersSummary}
              onChange={(e) => onUpdateRecord({ ...record, ordersSummary: e.target.value })}
              placeholder="Paste or summarise the sealed orders made by the Magistrate / Tribunal Member..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ph-appeal" className="block text-xs font-semibold text-slate-700">
              Written Reasons / Appeal Grounds Notes
            </label>
            <textarea
              id="ph-appeal"
              rows={2}
              value={record.appealNotes}
              onChange={(e) => onUpdateRecord({ ...record, appealNotes: e.target.value })}
              placeholder="Note date written reasons were requested, any alleged error of law, or advice from Legal Aid..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
        </div>

        {/* Forum-Specific Appeal & Enforcement Guide */}
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-md p-5 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
              <h3 className="text-xs font-semibold text-slate-900">
                Appeal &amp; Review Rules — {appealInfo.forumLabel}
              </h3>
            </div>
            <p className="text-[11px] font-mono text-slate-600">{appealInfo.statuteRef}</p>
            <p className="text-xs text-slate-600 leading-relaxed">{appealInfo.leaveNote}</p>
            <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-2.5 py-2 leading-relaxed">
              <strong>No Automatic Stay on Appeal:</strong> Filing a Notice of Appeal or Internal
              Review does <strong>not</strong> pause debt enforcement. If appealing an adverse money
              order, apply urgently for a formal <strong>Stay of Execution</strong>.
            </p>
          </div>

          <div className="border-t border-slate-200 pt-3.5 space-y-2">
            <h3 className="text-xs font-semibold text-slate-900">
              Enforcing an Unpaid Money Order ({jur.code})
            </h3>
            {isTribunalForum && (
              <p className="text-[11px] text-slate-700 bg-white border border-slate-200 rounded px-2.5 py-2 leading-relaxed">
                <strong>Tribunal Registration Step:</strong> Tribunals do not directly issue
                Garnishee Orders or Writs. Request a <strong>Certified Money Order</strong> from the
                Tribunal Registry and register it in the Local/Magistrates Court to enforce.
              </p>
            )}
            <ol className="text-xs text-slate-600 space-y-1.5 list-decimal pl-4 leading-relaxed">
              {appealInfo.enforcementOptions.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          <div
            className={`border-t border-slate-200 pt-3.5 space-y-1 ${
              meetsBankruptcyThreshold ? 'text-blue-950' : 'text-slate-600'
            }`}
          >
            <h3 className="text-xs font-semibold text-slate-900">
              AFSA Bankruptcy Notice Threshold ($10,000)
            </h3>
            <p
              className={`text-[11px] leading-relaxed ${
                meetsBankruptcyThreshold
                  ? 'bg-blue-50 border border-blue-200 rounded px-2.5 py-2 text-blue-950'
                  : 'text-slate-600'
              }`}
            >
              {meetsBankruptcyThreshold ? (
                <>
                  <strong>Threshold Met ({formatAudCurrency(balanceRemaining)}):</strong> An
                  unstayed final judgment debt of <strong>$10,000 or more</strong> against an
                  individual currently qualifies for an AFSA Bankruptcy Notice (21-day compliance
                  window under the <em>Bankruptcy Act 1966 (Cth)</em>). Confirm current statutory
                  thresholds with AFSA before filing (federal reforms proposing $20,000 / 28 days
                  are slated for 1 July 2027).
                </>
              ) : (
                <>
                  Under the <em>Bankruptcy Act 1966 (Cth)</em>, an AFSA Bankruptcy Notice currently
                  requires an unstayed final judgment debt of at least <strong>$10,000</strong>{' '}
                  (21-day window; proposed federal reform to $20,000 / 28 days slated for 1 July
                  2027). For smaller debts, use Examination Notices, Garnishee Orders, or Writs.
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
