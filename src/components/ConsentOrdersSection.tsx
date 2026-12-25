import { FormEvent, useMemo, useState } from 'react';
import { Check, Copy, FileText, Plus, Trash2 } from 'lucide-react';
import {
  computeClaimTotalsSummary,
  formatAudCurrency,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  CaseProfile,
  ClaimCalculationSettings,
  ClaimLineItem,
  ConsentOrdersDraft,
} from '../types/legal';
import { downloadConsentOrdersPdf } from '../utils/filingPdfs';

interface ConsentOrdersSectionProps {
  profile: CaseProfile;
  draft: ConsentOrdersDraft;
  claimItems: ClaimLineItem[];
  claimSettings: ClaimCalculationSettings;
  onUpdateDraft: (next: ConsentOrdersDraft) => void;
}

export function ConsentOrdersSection({
  profile,
  draft,
  claimItems,
  claimSettings,
  onUpdateDraft,
}: ConsentOrdersSectionProps) {
  const [newOrderText, setNewOrderText] = useState('');
  const [copied, setCopied] = useState(false);

  const jur = JURISDICTIONS[profile.jurisdiction];
  const claimSummary = useMemo(
    () => computeClaimTotalsSummary(claimItems, claimSettings, profile.hearingDate),
    [claimItems, claimSettings, profile.hearingDate]
  );

  const handleAddOrder = (e: FormEvent) => {
    e.preventDefault();
    if (!newOrderText.trim()) return;
    onUpdateDraft({
      ...draft,
      orders: [
        ...draft.orders,
        { id: `ord-${Date.now()}`, orderText: newOrderText.trim() },
      ],
    });
    setNewOrderText('');
  };

  const handleUpdateOrder = (id: string, text: string) => {
    onUpdateDraft({
      ...draft,
      orders: draft.orders.map((o) => (o.id === id ? { ...o, orderText: text } : o)),
    });
  };

  const handleDeleteOrder = (id: string) => {
    onUpdateDraft({
      ...draft,
      orders: draft.orders.filter((o) => o.id !== id),
    });
  };

  const insertPresetOrder = (
    kind: 'lumpsum' | 'bond' | 'dismissal' | 'repairs' | 'timetable'
  ) => {
    const opposing = profile.opposingParty || 'the Respondent';
    const selfName = profile.litigantName || 'the Applicant';
    const amt = claimSummary.grandTotal > 0 ? formatAudCurrency(claimSummary.grandTotal) : '$[Amount]';
    if (kind === 'timetable') {
      const now = Date.now();
      const timetableOrders = [
        {
          id: `ord-${now}-tt1`,
          orderText: `The Applicant (${selfName}) is to file and serve all Affidavits and an indexed, paginated Court Book of documents relied upon by 4:00 pm on [Insert Date, +14 days].`,
        },
        {
          id: `ord-${now}-tt2`,
          orderText: `The Respondent (${opposing}) is to file and serve all Affidavits and documents in response by 4:00 pm on [Insert Date, +28 days].`,
        },
        {
          id: `ord-${now}-tt3`,
          orderText: `The Applicant is to file and serve any Affidavit strictly in reply by 4:00 pm on [Insert Date, +35 days].`,
        },
        {
          id: `ord-${now}-tt4`,
          orderText: `The matter is listed for Final Hearing / Further Directions on a date to be fixed by the Registry, with liberty to either party to apply on three (3) business days' written notice.`,
        },
      ];
      onUpdateDraft({
        ...draft,
        orders: [...draft.orders, ...timetableOrders],
      });
      return;
    }
    const templates: Record<Exclude<typeof kind, 'timetable'>, string> = {
      lumpsum: `The Respondent (${opposing}) is to pay the Applicant (${selfName}) the sum of ${amt} in full and final settlement of the claim on or before [Insert Date, 14 days].`,
      bond: `The Rental Bond Authority is directed to release the full rental bond (Bond No. [Insert Bond No.]) immediately to ${selfName}.`,
      repairs: `The Respondent is to engage a licensed tradesperson to complete the rectification works specified in the Application within twenty-one (21) days of the date of these orders.`,
      dismissal: `Upon receipt of cleared funds in full compliance with Order 1, the proceedings are dismissed with no order as to costs.`,
    };
    onUpdateDraft({
      ...draft,
      orders: [
        ...draft.orders,
        { id: `ord-${Date.now()}-${kind}`, orderText: templates[kind] },
      ],
    });
  };

  const compiledText = useMemo(() => {
    const clauses = draft.orders.map((o) => o.orderText.trim()).filter(Boolean);
    if (draft.paymentScheduleNote.trim()) {
      clauses.push(`Payment Schedule: ${draft.paymentScheduleNote.trim()}`);
    }
    if (draft.includeDefaultClause) {
      clauses.push(
        'In the event of default in payment for more than seven (7) days, the whole unpaid balance becomes immediately due and payable, with liberty to apply for enforcement or re-listing.'
      );
    }
    if (draft.includeNoCostsClause) {
      clauses.push('Each party shall bear their own costs of and incidental to these proceedings.');
    }
    if (draft.includeConfidentialityClause) {
      clauses.push(
        'Save as required for enforcement, taxation, or legal advice, the parties agree to keep the terms of settlement confidential.'
      );
    }

    return [
      draft.documentTitle.toUpperCase(),
      `${profile.courtTier} (${jur.code}) | File No: ${profile.fileNumber || 'Pending'}`,
      `Matter: ${profile.caseTitle || 'Untitled Matter'}`,
      '--------------------------------------------------------------------------------',
      'BY CONSENT, THE COURT / TRIBUNAL ORDERS THAT:',
      '',
      ...(clauses.length > 0
        ? clauses.map((c, i) => `${i + 1}. ${c}`)
        : ['1. [Add numbered consent orders above.]']),
      '',
      `Signed (${profile.litigantRole}): ______________________  Date: ____/____/20____`,
      `Signed (Opposing Party):         ______________________  Date: ____/____/20____`,
    ].join('\n');
  }, [draft, profile, jur]);

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(compiledText).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Consent Orders &amp; Short Minutes of Order (SMO) Builder
          </h2>
          <p className="text-xs text-slate-500">
            Prepare clean, enforceable Short Minutes of Order ready to sign at conciliation,
            mediation, or outside the courtroom door and hand up to the Bench.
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
            onClick={() => downloadConsentOrdersPdf(profile, draft)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download A4 PDF</span>
          </button>
        </div>
      </div>

      {/* Document Heading & Quick Clause Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-md p-4">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-semibold text-slate-700">Heading:</label>
          <select
            value={draft.documentTitle}
            onChange={(e) =>
              onUpdateDraft({
                ...draft,
                documentTitle: e.target.value as ConsentOrdersDraft['documentTitle'],
              })
            }
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
          >
            <option value="Short Minutes of Order">Short Minutes of Order</option>
            <option value="Terms of Settlement & Consent Orders">
              Terms of Settlement &amp; Consent Orders
            </option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 no-print">
          <span className="text-[11px] font-medium text-slate-500 mr-1">Insert clause:</span>
          <button
            type="button"
            onClick={() => insertPresetOrder('lumpsum')}
            className="px-2.5 py-1 text-[11px] font-medium text-blue-900 bg-white border border-slate-300 hover:bg-blue-50 rounded cursor-pointer whitespace-nowrap"
          >
            + Payment Order
          </button>
          <button
            type="button"
            onClick={() => insertPresetOrder('bond')}
            className="px-2.5 py-1 text-[11px] font-medium text-blue-900 bg-white border border-slate-300 hover:bg-blue-50 rounded cursor-pointer whitespace-nowrap"
          >
            + Bond Release
          </button>
          <button
            type="button"
            onClick={() => insertPresetOrder('repairs')}
            className="px-2.5 py-1 text-[11px] font-medium text-blue-900 bg-white border border-slate-300 hover:bg-blue-50 rounded cursor-pointer whitespace-nowrap"
          >
            + Repair Works
          </button>
          <button
            type="button"
            onClick={() => insertPresetOrder('dismissal')}
            className="px-2.5 py-1 text-[11px] font-medium text-blue-900 bg-white border border-slate-300 hover:bg-blue-50 rounded cursor-pointer whitespace-nowrap"
          >
            + Dismissal on Payment
          </button>
          <button
            type="button"
            onClick={() => insertPresetOrder('timetable')}
            className="px-2.5 py-1 text-[11px] font-medium text-blue-900 bg-white border border-slate-300 hover:bg-blue-50 rounded cursor-pointer whitespace-nowrap"
          >
            + Directions Timetable
          </button>
        </div>
      </div>

      {/* Numbered Orders Editor */}
      <div className="space-y-2.5">
        {draft.orders.map((order, idx) => (
          <div
            key={order.id}
            className="flex items-start gap-2.5 bg-white border border-slate-200 rounded-md p-3"
          >
            <span className="font-mono text-xs font-semibold text-blue-900 pt-2 tabular-nums">
              {idx + 1}.
            </span>
            <textarea
              rows={2}
              aria-label={`Consent order ${idx + 1}`}
              value={order.orderText}
              onChange={(e) => handleUpdateOrder(order.id, e.target.value)}
              className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded text-slate-900 leading-relaxed"
            />
            <button
              type="button"
              onClick={() => handleDeleteOrder(order.id)}
              aria-label={`Remove order ${idx + 1}`}
              className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer no-print"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}

        <form onSubmit={handleAddOrder} className="flex flex-col sm:flex-row gap-2 no-print">
          <input
            type="text"
            value={newOrderText}
            onChange={(e) => setNewOrderText(e.target.value)}
            placeholder="Add another numbered consent order..."
            className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Order</span>
          </button>
        </form>
      </div>

      {/* Standard Boilerplate & Instalment Options */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/70 border border-slate-200 rounded-md p-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">
            Instalment / Payment Schedule Note (optional)
          </label>
          <input
            type="text"
            value={draft.paymentScheduleNote}
            onChange={(e) => onUpdateDraft({ ...draft, paymentScheduleNote: e.target.value })}
            placeholder="e.g., 4 fortnightly instalments of $500 commencing 1 June 2026 via EFT"
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
          />
        </div>

        <div className="space-y-2 text-xs text-slate-700 pt-1">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.includeDefaultClause}
              onChange={(e) => onUpdateDraft({ ...draft, includeDefaultClause: e.target.checked })}
              className="rounded border-slate-300 text-blue-900"
            />
            <span>Include 7-day Default Acceleration &amp; Liberty to Apply clause</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.includeNoCostsClause}
              onChange={(e) => onUpdateDraft({ ...draft, includeNoCostsClause: e.target.checked })}
              className="rounded border-slate-300 text-blue-900"
            />
            <span>Each party bears their own costs</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.includeConfidentialityClause}
              onChange={(e) =>
                onUpdateDraft({ ...draft, includeConfidentialityClause: e.target.checked })
              }
              className="rounded border-slate-300 text-blue-900"
            />
            <span>Include standard confidentiality clause (with enforcement carve-out)</span>
          </label>
        </div>
      </div>

      {/* Live Preview */}
      <pre className="bg-slate-50 border border-slate-200 rounded-md p-4 text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed">
        {compiledText}
      </pre>
    </div>
  );
}
