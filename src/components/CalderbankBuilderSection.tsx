import { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import { AlertTriangle, Check, Copy, Download, FileText, ShieldAlert } from 'lucide-react';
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
  SettlementOfferDraft,
  SettlementOfferKind,
} from '../types/legal';

const OFFER_OF_COMPROMISE_RULES: Record<
  CaseProfile['jurisdiction'],
  { ruleCitation: string; minOpenDays: number; note: string }
> = {
  NSW: {
    ruleCitation: 'Uniform Civil Procedure Rules 2005 (NSW) r 20.26',
    minOpenDays: 28,
    note: 'Must state it is made under UCPR r 20.26, remain open >= 28 days (if >= 2 months before trial), and generally be exclusive of costs.',
  },
  VIC: {
    ruleCitation: 'Supreme Court (General Civil Procedure) Rules 2015 (VIC) Order 26',
    minOpenDays: 14,
    note: 'Formal Offer of Compromise under Order 26 (or Magistrates’ Court General Civil Procedure Rules Order 26); open for at least 14 days.',
  },
  QLD: {
    ruleCitation: 'Uniform Civil Procedure Rules 1999 (QLD) Chapter 9 Part 5 (r 353)',
    minOpenDays: 14,
    note: 'Formal Offer to Settle under UCPR r 353; must remain open for at least 14 days and state whether it is exclusive of costs.',
  },
  WA: {
    ruleCitation: 'Rules of the Supreme Court 1971 (WA) Order 24A',
    minOpenDays: 28,
    note: 'Formal Offer of Compromise under Order 24A; generally open for 28 days unless served within 28 days of trial.',
  },
  SA: {
    ruleCitation: 'Uniform Civil Rules 2020 (SA) r 132.4',
    minOpenDays: 14,
    note: 'Formal Offer under UCR r 132.4 must be served in the prescribed form and remain open for at least 14 days.',
  },
  TAS: {
    ruleCitation: 'Supreme Court Rules 2000 (TAS) r 280',
    minOpenDays: 14,
    note: 'Formal Offer of Compromise under SCR r 280; must specify a closing date at least 14 days after service.',
  },
  ACT: {
    ruleCitation: 'Court Procedures Rules 2006 (ACT) r 1002',
    minOpenDays: 28,
    note: 'Offer of Compromise under CPR r 1002 must remain open for at least 28 days if made >= 2 months before hearing.',
  },
  NT: {
    ruleCitation: 'Supreme Court Rules 1987 (NT) Order 26',
    minOpenDays: 14,
    note: 'Offer of Compromise under Order 26 must remain open for at least 14 days after service.',
  },
  FED: {
    ruleCitation: 'Federal Court Rules 2011 (Cth) r 25.01',
    minOpenDays: 14,
    note: 'Notice of Offer to Compromise (Form 45) under FCR r 25.01 must remain open for at least 14 days and be exclusive of costs.',
  },
};

function sanitizePdfText(input: string): string {
  return (input || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '');
}

interface CalderbankBuilderSectionProps {
  profile: CaseProfile;
  claimItems: ClaimLineItem[];
  claimSettings: ClaimCalculationSettings;
  draft: SettlementOfferDraft;
  onUpdateDraft: (next: SettlementOfferDraft) => void;
}

function addDaysToIso(isoDate: string, days: number): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  if (Number.isNaN(dt.getTime())) return '';
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

export function CalderbankBuilderSection({
  profile,
  claimItems,
  claimSettings,
  draft,
  onUpdateDraft,
}: CalderbankBuilderSectionProps) {
  const [copied, setCopied] = useState(false);

  const jur = JURISDICTIONS[profile.jurisdiction];
  const formalRule = OFFER_OF_COMPROMISE_RULES[profile.jurisdiction];
  const isFormalCompromise = draft.offerKind.startsWith('Formal Statutory');
  const claimSummary = useMemo(
    () => computeClaimTotalsSummary(claimItems, claimSettings, profile.hearingDate),
    [claimItems, claimSettings, profile.hearingDate]
  );

  const claimedTotal = claimSummary.grandTotal;
  const offerAmount = Math.max(0, draft.proposedAmount);
  const compromiseDiff = claimedTotal > 0 ? claimedTotal - offerAmount : 0;
  const compromisePct =
    claimedTotal > 0 ? Math.round(((claimedTotal - offerAmount) / claimedTotal) * 100) : 0;

  const expiryIso = addDaysToIso(draft.offerDate, Math.max(1, draft.openDays));

  const generatedLetter = useMemo(() => {
    const isCalderbank = draft.offerKind.startsWith('Calderbank');
    const isFormal = draft.offerKind.startsWith('Formal Statutory');
    const heading = isFormal
      ? `OFFER OF COMPROMISE (${formalRule.ruleCitation.toUpperCase()}) — WITHOUT PREJUDICE SAVE AS TO COSTS`
      : isCalderbank
        ? 'WITHOUT PREJUDICE SAVE AS TO COSTS'
        : 'WITHOUT PREJUDICE — SETTLEMENT PROPOSAL';
    const sender = profile.litigantName.trim() || '[Your Full Name]';
    const senderAddr = profile.litigantAddress.trim() || '[Your Postal / Email Address]';
    const recipient = profile.opposingParty.trim() || '[Opposing Party Name]';
    const fileRef = profile.fileNumber.trim() || '[File Number Pending]';
    const forum = `${profile.courtTier.split('(')[0].trim()} (${jur.name})`;
    const offerDateFormatted = draft.offerDate
      ? formatAustralianDate(draft.offerDate)
      : formatAustralianDate(new Date().toISOString().slice(0, 10));
    const expiryFormatted = expiryIso
      ? `${formatAustralianDate(expiryIso)} at 4:00 pm`
      : `${draft.openDays} calendar days from the date of this letter`;

    const lines: string[] = [
      heading,
      '================================================================================',
      '',
      `Date:   ${offerDateFormatted}`,
      `From:   ${sender} (${profile.litigantRole})`,
      `        ${senderAddr}`,
      `To:     ${recipient}`,
      `Matter: ${profile.caseTitle || 'Civil / Tribunal Proceedings'}`,
      `Forum:  ${forum} | File No: ${fileRef}`,
      '',
      `Dear ${recipient},`,
      '',
      '1. PURPOSE OF THIS OFFER',
      isFormal
        ? `Take notice that this Offer of Compromise is made in accordance with ${formalRule.ruleCitation} to resolve these proceedings in full without the further time and expense of a contested hearing${
            profile.hearingDate ? ` listed on ${formatAustralianDate(profile.hearingDate)}` : ''
          }.`
        : `I write to make a genuine commercial offer to resolve these proceedings in full without the further time, stress, and expense of a contested hearing${
            profile.hearingDate ? ` listed on ${formatAustralianDate(profile.hearingDate)}` : ''
          }.`,
      '',
      '2. TERMS OF SETTLEMENT OFFER',
      `I offer to resolve all claims in matter ${fileRef} on the following terms:`,
      isFormal
        ? `   (a) Judgment / payment in the sum of ${formatAudCurrency(offerAmount)} (AUD), EXCLUSIVE OF COSTS, payable in cleared funds within ${draft.paymentDays} calendar days of acceptance;`
        : `   (a) Payment of ${formatAudCurrency(offerAmount)} (AUD) in cleared funds within ${draft.paymentDays} calendar days of acceptance;`,
    ];

    if (isFormal) {
      lines.push(
        '   (b) Costs and recoverable disbursements (including statutory filing fees) to be agreed or assessed in accordance with the applicable court rules upon acceptance;'
      );
    } else if (draft.eachPartyOwnCosts) {
      lines.push(
        '   (b) Each party to bear their own costs and disbursements of the proceedings to date;'
      );
    } else {
      lines.push(
        '   (b) Reimbursement of statutory court/tribunal filing fees in addition to the settlement sum;'
      );
    }

    if (draft.includeMutualRelease) {
      lines.push(
        '   (c) Upon cleared receipt of payment, the parties will sign short Consent Orders / Notice of Discontinuance with mutual releases in respect of the matters raised in these proceedings.'
      );
    } else {
      lines.push(
        '   (c) Upon cleared receipt of payment, I will file a Notice of Discontinuance / inform the Registry that the matter has resolved.'
      );
    }

    if (draft.nonMonetaryTerms.trim()) {
      lines.push(`   (d) Additional term: ${draft.nonMonetaryTerms.trim()}`);
    }

    lines.push(
      '',
      '3. WHY THIS OFFER REPRESENTS A GENUINE COMPROMISE',
      claimedTotal > 0
        ? `My itemised Claim & Costs Schedule currently totals ${formatAudCurrency(
            claimedTotal
          )} (principal, filing fees, and applicable interest). This offer of ${formatAudCurrency(
            offerAmount
          )} represents a real compromise of ${formatAudCurrency(
            Math.max(0, compromiseDiff)
          )}${compromisePct > 0 ? ` (${compromisePct}% reduction)` : ''} to achieve certainty and avoid hearing-day costs.`
        : 'This offer represents a genuine commercial compromise designed to avoid the cost and uncertainty of a contested hearing.'
    );

    if (draft.keyReasons.trim()) {
      lines.push('', draft.keyReasons.trim());
    }

    lines.push(
      '',
      '4. TIME FOR ACCEPTANCE',
      `This offer remains open for written acceptance until ${expiryFormatted}, after which it automatically lapses.`
    );

    if (isFormal) {
      lines.push(
        '',
        '5. STATUTORY COSTS NOTICE (OFFER OF COMPROMISE & ALTERNATIVE CALDERBANK RELIANCE)',
        `This offer is made under ${formalRule.ruleCitation}. If you do not accept this offer and fail to achieve a more favourable result at trial, I will rely on the statutory costs consequences provided by those rules (and, in the alternative, rely on this letter under Calderbank v Calderbank [1975] 3 All ER 333) to seek recoverable disbursements and protection against adverse costs.`
      );
    } else if (isCalderbank) {
      lines.push(
        '',
        '5. CALDERBANK NOTICE (COSTS PROTECTION)',
        'This offer is made in accordance with the principles in Calderbank v Calderbank [1975] 3 All ER 333 and applicable Australian court/tribunal costs provisions. If you do not accept this offer and fail to achieve a more favourable outcome at the final hearing, I reserve the right to tender this letter on the question of costs (including recoverable disbursements and protection against adverse costs orders).'
      );
    }

    lines.push(
      '',
      'Yours faithfully,',
      '',
      sender,
      `${profile.litigantRole} (Self-Represented)`,
      '================================================================================'
    );

    return lines.join('\n');
  }, [
    draft,
    profile,
    jur.name,
    formalRule.ruleCitation,
    expiryIso,
    offerAmount,
    claimedTotal,
    compromiseDiff,
    compromisePct,
  ]);

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(generatedLetter).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([generatedLetter], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeFile = (profile.fileNumber || profile.caseTitle || 'settlement-offer')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    link.href = url;
    link.download = `without-prejudice-offer-${safeFile}.txt`;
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
    doc.rect(marginL, y, contentW, 13, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text(
      sanitizePdfText(
        isFormalCompromise
          ? `FORMAL OFFER OF COMPROMISE (${formalRule.ruleCitation.toUpperCase()})`
          : 'WITHOUT PREJUDICE SAVE AS TO COSTS — EVIDENCE ACT s 131 PRIVILEGED'
      ).slice(0, 96),
      marginL + 3.5,
      y + 5.5
    );
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(203, 213, 225);
    doc.text(
      'DO NOT FILE IN COURT BOOK OR MAIN AFFIDAVIT — HAND UP ON COSTS ONLY AFTER JUDGMENT',
      marginL + 3.5,
      y + 10.2
    );
    y += 19;

    doc.setFont('times', 'normal');
    doc.setFontSize(10.2);
    doc.setTextColor(15, 23, 42);
    const bodyLines = generatedLetter.split('\n');
    for (const rawLine of bodyLines) {
      if (rawLine.startsWith('====')) continue;
      if (!rawLine.trim()) {
        y += 3.2;
        continue;
      }
      const wrapped = doc.splitTextToSize(sanitizePdfText(rawLine), contentW) as string[];
      if (y + wrapped.length * 4.8 > 276) {
        doc.addPage();
        y = 20;
      }
      doc.text(wrapped, marginL, y, { lineHeightFactor: 1.35 });
      y += wrapped.length * 4.6;
    }

    doc.setDrawColor(203, 213, 225);
    doc.line(marginL, 283, marginL + contentW, 283);
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'PRIVILEGED SETTLEMENT COMMUNICATION (EVIDENCE ACT s 131)  |  GENERATED LOCALLY IN COURT BUDDY',
      marginL,
      287.5
    );

    const safeFile = (profile.fileNumber || profile.caseTitle || 'settlement-offer')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    doc.save(`without-prejudice-offer-${safeFile || 'matter'}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Calderbank &amp; Formal Offer of Compromise Builder
          </h2>
          <p className="text-xs text-slate-500">
            Draft a structured Australian settlement letter or formal Offer of Compromise ({formalRule.ruleCitation}) pre-filled from your Claim Schedule to protect your position on costs.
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
                <span>Copied Letter</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Letter</span>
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

      {/* Strict s 131 Quarantine Reminder */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-md p-4 flex items-start gap-3">
        <ShieldAlert className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" aria-hidden="true" />
        <div className="text-xs text-amber-950 leading-relaxed space-y-1">
          <p className="font-semibold">
            Evidence Act s 131 Confidentiality Quarantine — Do NOT Attach to Your Main Affidavit
          </p>
          <p>
            Settlement offers marked &ldquo;Without Prejudice&rdquo; are strictly privileged during
            the substantive hearing. Keep this letter separate from your Court Book and only hand it
            up <strong>after</strong> judgment is delivered if the Bench considers costs. Under{' '}
            <strong>Cachia v Hanes (1994) 179 CLR 403</strong>, lay self-represented litigants
            recover out-of-pocket <strong>disbursements</strong> (not lawyer fees), but a valid
            offer still provides decisive protection against paying the opposing party&apos;s
            indemnity costs.
          </p>
        </div>
      </div>

      {/* Claim vs Settlement Comparison Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-md p-4 tabular-nums">
        <div>
          <p className="text-xs text-slate-500">Current Schedule of Claim</p>
          <p className="text-lg font-semibold font-mono text-slate-900">
            {formatAudCurrency(claimedTotal)}
          </p>
          <p className="text-[11px] text-slate-500">
            {claimItems.length} itemised {claimItems.length === 1 ? 'entry' : 'entries'}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Proposed Settlement Sum</p>
          <p className="text-lg font-semibold font-mono text-blue-900">
            {formatAudCurrency(offerAmount)}
          </p>
          {claimedTotal > 0 && (
            <div className="flex items-center gap-2 pt-0.5 no-print">
              {[0.75, 0.85, 0.9].map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() =>
                    onUpdateDraft({
                      ...draft,
                      proposedAmount: Math.round(claimedTotal * ratio),
                    })
                  }
                  className="text-[11px] font-medium text-blue-900 hover:underline underline-offset-2 cursor-pointer"
                >
                  {Math.round(ratio * 100)}%
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className="text-xs text-slate-500">Compromise Margin</p>
          <p
            className={`text-lg font-semibold font-mono ${
              compromiseDiff > 0 ? 'text-emerald-800' : 'text-amber-800'
            }`}
          >
            {claimedTotal > 0
              ? `${formatAudCurrency(compromiseDiff)} (${compromisePct}%)`
              : 'Set claim items'}
          </p>
          <p className="text-[11px] text-slate-500">
            {compromiseDiff <= 0 && claimedTotal > 0
              ? 'Note: Calderbank requires a genuine compromise'
              : 'Genuine compromise supports costs protection'}
          </p>
        </div>
      </div>

      {/* Editor + Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="cb-kind" className="block text-xs font-semibold text-slate-700">
              Offer Format
            </label>
            <select
              id="cb-kind"
              value={draft.offerKind}
              onChange={(e) =>
                onUpdateDraft({
                  ...draft,
                  offerKind: e.target.value as SettlementOfferKind,
                })
              }
              className="w-full px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            >
              <option value="Calderbank Offer (Without Prejudice Save as to Costs)">
                Calderbank Offer (Without Prejudice Save as to Costs)
              </option>
              <option value="Formal Statutory Offer of Compromise (Court Rules)">
                Formal Offer of Compromise ({formalRule.ruleCitation})
              </option>
              <option value="Informal Without-Prejudice Settlement Proposal">
                Informal Without-Prejudice Settlement Proposal
              </option>
            </select>
            {isFormalCompromise && (
              <p className="text-[11px] text-slate-600 leading-relaxed pt-1">
                {formalRule.note}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="cb-amount" className="block text-xs font-semibold text-slate-700">
                Settlement Sum (AUD)
              </label>
              <input
                id="cb-amount"
                type="number"
                min={0}
                step="0.01"
                value={draft.proposedAmount}
                onChange={(e) =>
                  onUpdateDraft({
                    ...draft,
                    proposedAmount: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cb-date" className="block text-xs font-semibold text-slate-700">
                Letter Date
              </label>
              <input
                id="cb-date"
                type="date"
                value={draft.offerDate}
                onChange={(e) => onUpdateDraft({ ...draft, offerDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="cb-open" className="block text-xs font-semibold text-slate-700">
                Open Window (Days)
              </label>
              <input
                id="cb-open"
                type="number"
                min={1}
                max={60}
                value={draft.openDays}
                onChange={(e) =>
                  onUpdateDraft({ ...draft, openDays: Math.max(1, Number(e.target.value) || 14) })
                }
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
              {isFormalCompromise && draft.openDays < formalRule.minOpenDays ? (
                <div className="text-[11px] text-amber-800 space-y-1">
                  <p className="inline-flex items-start gap-1">
                    <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      {formalRule.ruleCitation} generally requires at least{' '}
                      <strong>{formalRule.minOpenDays} days</strong> open.
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDraft({ ...draft, openDays: formalRule.minOpenDays })
                    }
                    className="text-[11px] font-semibold text-blue-900 hover:underline underline-offset-2 cursor-pointer"
                  >
                    Set to {formalRule.minOpenDays} days
                  </button>
                </div>
              ) : draft.openDays < 14 && draft.offerKind.startsWith('Calderbank') ? (
                <p className="text-[11px] text-amber-800 inline-flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Courts usually expect 14+ days for Calderbank offers.</span>
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cb-pay" className="block text-xs font-semibold text-slate-700">
                Payment Terms (Days)
              </label>
              <input
                id="cb-pay"
                type="number"
                min={1}
                max={90}
                value={draft.paymentDays}
                onChange={(e) =>
                  onUpdateDraft({
                    ...draft,
                    paymentDays: Math.max(1, Number(e.target.value) || 14),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.eachPartyOwnCosts}
                onChange={(e) =>
                  onUpdateDraft({ ...draft, eachPartyOwnCosts: e.target.checked })
                }
                className="rounded border-slate-300 text-blue-900 focus:ring-blue-900"
              />
              <span>Each party bears their own costs</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.includeMutualRelease}
                onChange={(e) =>
                  onUpdateDraft({ ...draft, includeMutualRelease: e.target.checked })
                }
                className="rounded border-slate-300 text-blue-900 focus:ring-blue-900"
              />
              <span>Include mutual release &amp; consent discontinuance</span>
            </label>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cb-reasons" className="block text-xs font-semibold text-slate-700">
              Key Evidentiary Reasons Why Rejection Would Be Unreasonable
            </label>
            <textarea
              id="cb-reasons"
              rows={3}
              value={draft.keyReasons}
              onChange={(e) => onUpdateDraft({ ...draft, keyReasons: e.target.value })}
              placeholder="e.g., Written notice of the water leak was provided on 14 January 2026 (EX-02) and verified by an independent inspection report (EX-04)..."
              className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-md leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cb-extra" className="block text-xs font-semibold text-slate-700">
              Optional Non-Monetary Terms (e.g., Reference, Bond Release, Repair)
            </label>
            <input
              id="cb-extra"
              type="text"
              value={draft.nonMonetaryTerms}
              onChange={(e) => onUpdateDraft({ ...draft, nonMonetaryTerms: e.target.value })}
              placeholder="e.g., Unconditional release of rental bond #123456 in full to Applicant"
              className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>
        </div>

        {/* Live Formatted Letter Preview */}
        <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-md p-5 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <p className="text-xs font-semibold text-slate-700">
              Draft Letter Preview (Ready to Copy or Download)
            </p>
            <span className="text-[11px] font-mono text-slate-500">
              Expires {expiryIso ? formatAustralianDate(expiryIso) : `${draft.openDays}d`}
            </span>
          </div>
          <pre className="text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed max-h-[480px] overflow-y-auto">
            {generatedLetter}
          </pre>
        </div>
      </div>
    </div>
  );
}
