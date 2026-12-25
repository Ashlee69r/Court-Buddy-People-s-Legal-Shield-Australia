import { FormEvent, useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  formatAustralianDate,
  getCourtTierJurisdictionInfo,
} from '../data/australianLegalData';
import {
  AUSTRALIAN_STATUTORY_INTEREST_PRESETS,
  STATUTORY_RATE_PACK_VERSION,
} from '../data/statutoryRates';
import {
  ClaimCalculationSettings,
  ClaimLineCategory,
  ClaimLineItem,
  EvidenceExhibit,
  JurisdictionCode,
} from '../types/legal';

interface ClaimCalculatorSectionProps {
  jurisdiction?: JurisdictionCode;
  courtTier?: string;
  items: ClaimLineItem[];
  settings: ClaimCalculationSettings;
  exhibits: EvidenceExhibit[];
  hearingDate: string;
  onAddItem: (item: Omit<ClaimLineItem, 'id'>) => void;
  onUpdateItem: (id: string, patch: Partial<Omit<ClaimLineItem, 'id'>>) => void;
  onDeleteItem: (id: string) => void;
  onUpdateSettings: (next: ClaimCalculationSettings) => void;
  onAppendToOrdersSought: (formattedSummary: string) => void;
}

const CLAIM_CATEGORIES: ClaimLineCategory[] = [
  'Rent Reduction / Refund',
  'Direct Financial Loss',
  'Repair / Rectification',
  'Unpaid Wages / Entitlements',
  'Filing & Service Fees',
  'Other Compensation',
];

function formatAud(amount: number): string {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function daysBetweenIso(fromIso: string | undefined, toIso: string | undefined): number {
  if (!fromIso || !toIso) return 0;
  const f = fromIso.split('-').map(Number);
  const t = toIso.split('-').map(Number);
  if (f.length !== 3 || t.length !== 3) return 0;
  const fUtc = Date.UTC(f[0], f[1] - 1, f[2]);
  const tUtc = Date.UTC(t[0], t[1] - 1, t[2]);
  if (Number.isNaN(fUtc) || Number.isNaN(tUtc) || tUtc <= fUtc) return 0;
  return Math.round((tUtc - fUtc) / 86_400_000);
}

export function ClaimCalculatorSection({
  jurisdiction = 'NSW',
  courtTier = '',
  items,
  settings,
  exhibits,
  hearingDate,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onUpdateSettings,
  onAppendToOrdersSought,
}: ClaimCalculatorSectionProps) {
  const [category, setCategory] = useState<ClaimLineCategory>('Direct Financial Loss');
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [linkedExhibitCode, setLinkedExhibitCode] = useState('');
  const [incurredDate, setIncurredDate] = useState(new Date().toISOString().slice(0, 10));
  const [includeInterest, setIncludeInterest] = useState(true);
  const [copiedSchedule, setCopiedSchedule] = useState(false);
  const [appendedNotice, setAppendedNotice] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    category: ClaimLineCategory;
    description: string;
    amount: string;
    incurredDate: string;
    linkedExhibitCode: string;
    includeInterest: boolean;
  } | null>(null);

  const forumInfo = useMemo(
    () => getCourtTierJurisdictionInfo(jurisdiction, courtTier),
    [jurisdiction, courtTier]
  );

  const startEditRow = (item: ClaimLineItem) => {
    setEditingId(item.id);
    setEditDraft({
      category: item.category,
      description: item.description,
      amount: String(item.amount),
      incurredDate: item.incurredDate || '',
      linkedExhibitCode: item.linkedExhibitCode || '',
      includeInterest: item.includeInterest,
    });
  };

  const saveEditRow = (id: string) => {
    if (!editDraft) return;
    const numeric = Number(editDraft.amount);
    if (!editDraft.description.trim() || Number.isNaN(numeric) || numeric <= 0) return;
    onUpdateItem(id, {
      category: editDraft.category,
      description: editDraft.description.trim(),
      amount: Math.round(numeric * 100) / 100,
      incurredDate: editDraft.incurredDate || undefined,
      linkedExhibitCode: editDraft.linkedExhibitCode || undefined,
      includeInterest:
        editDraft.category !== 'Filing & Service Fees' && editDraft.includeInterest,
    });
    setEditingId(null);
    setEditDraft(null);
  };

  const effectiveEndDate =
    settings.interestEndDate || hearingDate || new Date().toISOString().slice(0, 10);

  const computedRows = useMemo(() => {
    const rate = Math.max(0, Number(settings.annualInterestRate) || 0) / 100;
    return items.map((item) => {
      const days =
        settings.applyInterest && item.includeInterest
          ? daysBetweenIso(item.incurredDate, effectiveEndDate)
          : 0;
      const interest = days > 0 ? item.amount * rate * (days / 365) : 0;
      return {
        item,
        days,
        interest,
        rowTotal: item.amount + interest,
      };
    });
  }, [items, settings.applyInterest, settings.annualInterestRate, effectiveEndDate]);

  const totals = useMemo(() => {
    const principalTotal = computedRows.reduce((sum, r) => sum + r.item.amount, 0);
    const feesTotal = computedRows
      .filter((r) => r.item.category === 'Filing & Service Fees')
      .reduce((sum, r) => sum + r.item.amount, 0);
    const interestTotal = computedRows.reduce((sum, r) => sum + r.interest, 0);
    const grandTotal = principalTotal + interestTotal;
    const unsupportedCount = items.filter(
      (i) => i.category !== 'Filing & Service Fees' && !i.linkedExhibitCode
    ).length;
    return {
      principalTotal,
      feesTotal,
      interestTotal,
      grandTotal,
      unsupportedCount,
    };
  }, [computedRows, items]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountInput);
    if (!description.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) return;

    onAddItem({
      category,
      description: description.trim(),
      amount: Math.round(numericAmount * 100) / 100,
      linkedExhibitCode: linkedExhibitCode || undefined,
      incurredDate: incurredDate || undefined,
      includeInterest: category !== 'Filing & Service Fees' && includeInterest,
    });

    setDescription('');
    setAmountInput('');
    setLinkedExhibitCode('');
  };

  const buildScheduleText = () => {
    const lines = [
      'SCHEDULE OF CLAIMED AMOUNTS & COSTS (AUD)',
      ...computedRows.map((r, idx) => {
        const ref = r.item.linkedExhibitCode ? ` [Ref: ${r.item.linkedExhibitCode}]` : '';
        const intPart =
          r.interest > 0
            ? ` + ${formatAud(r.interest)} interest (${r.days} days @ ${settings.annualInterestRate}% p.a.)`
            : '';
        return `${idx + 1}. ${r.item.category}: ${r.item.description} — ${formatAud(
          r.item.amount
        )}${intPart}${ref}`;
      }),
      `Principal & Filing Fees Subtotal: ${formatAud(totals.principalTotal)}`,
      ...(settings.applyInterest
        ? [
            `Estimated Statutory Pre-Judgment Interest (to ${formatAustralianDate(
              effectiveEndDate
            )} @ ${settings.annualInterestRate}% p.a.): ${formatAud(totals.interestTotal)}`,
          ]
        : []),
      `TOTAL AMOUNT CLAIMED: ${formatAud(totals.grandTotal)}`,
    ];
    return lines.join('\n');
  };

  const handleCopySchedule = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(buildScheduleText()).catch(() => {});
    }
    setCopiedSchedule(true);
    window.setTimeout(() => setCopiedSchedule(false), 1800);
  };

  const handleAppend = () => {
    onAppendToOrdersSought(buildScheduleText());
    setAppendedNotice(true);
    window.setTimeout(() => setAppendedNotice(false), 2400);
  };

  return (
    <div className="space-y-6">
      {/* Header & Summary Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Court Costs, Damages &amp; Claim Calculator
          </h2>
          <p className="text-xs text-slate-500">
            Itemise every claimed dollar amount, anchor each head of damage to an Evidence Ledger
            exhibit, and optionally estimate statutory pre-judgment interest.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print shrink-0">
          <button
            type="button"
            onClick={handleCopySchedule}
            disabled={items.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-md cursor-pointer whitespace-nowrap"
          >
            {copiedSchedule ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied Schedule</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Schedule</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleAppend}
            disabled={items.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 disabled:opacity-40 rounded-md cursor-pointer whitespace-nowrap"
          >
            {appendedNotice ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Appended to Orders Sought</span>
              </>
            ) : (
              <span>Append to Orders Sought</span>
            )}
          </button>
        </div>
      </div>

      {/* 3-Column Financial Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs tabular-nums">
        <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 space-y-0.5">
          <p className="text-slate-500 font-medium">Principal Claim + Filing Fees</p>
          <p className="font-mono text-lg font-semibold text-slate-900">
            {formatAud(totals.principalTotal)}
          </p>
          <p className="text-slate-500">
            Includes {formatAud(totals.feesTotal)} in filing/service fees across {items.length}{' '}
            items
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 space-y-0.5">
          <p className="text-slate-500 font-medium">Pre-Judgment Interest (Indicative)</p>
          <p className="font-mono text-lg font-semibold text-slate-900">
            {settings.applyInterest ? formatAud(totals.interestTotal) : '$0.00'}
          </p>
          <p className="text-slate-500">
            {settings.applyInterest
              ? `${settings.annualInterestRate}% p.a. simple interest to ${formatAustralianDate(
                  effectiveEndDate
                )}`
              : 'Toggle statutory interest below if claiming in court'}
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 space-y-0.5">
          <p className="text-slate-500 font-medium">Total Claimed Amount (AUD)</p>
          <p className="font-mono text-lg font-semibold text-blue-900">
            {formatAud(totals.grandTotal)}
          </p>
          <p className={totals.unsupportedCount > 0 ? 'text-amber-800' : 'text-emerald-800'}>
            {totals.unsupportedCount === 0
              ? 'All non-fee items linked to exhibits'
              : `${totals.unsupportedCount} claim ${
                  totals.unsupportedCount === 1 ? 'item lacks' : 'items lack'
                } a linked exhibit`}
          </p>
        </div>
      </div>

      {/* Live Forum Monetary Cap & Statutory Interest Check */}
      {courtTier && (
        <div
          className={`border rounded-md px-4 py-3 text-xs flex flex-col md:flex-row md:items-center justify-between gap-3 ${
            forumInfo.capAud !== null && totals.grandTotal > forumInfo.capAud
              ? 'bg-red-50/80 border-red-200 text-red-950'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {forumInfo.capAud !== null && totals.grandTotal > forumInfo.capAud ? (
              <AlertTriangle
                className="w-4 h-4 text-red-700 mt-0.5 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0"
                aria-hidden="true"
              />
            )}
            <div className="space-y-0.5 min-w-0">
              <p className="font-semibold text-slate-900 tabular-nums">
                {courtTier.split('(')[0].trim()} ({jurisdiction}) · {forumInfo.capLabel}
                {forumInfo.capAud !== null && totals.grandTotal > forumInfo.capAud && (
                  <span className="ml-2 text-red-700">
                    — Exceeds cap by {formatAud(totals.grandTotal - forumInfo.capAud)}
                  </span>
                )}
              </p>
              <p className="text-slate-600 leading-relaxed">
                {forumInfo.forumNote} {forumInfo.interestRule}
              </p>
            </div>
          </div>

          {forumInfo.indicativeInterestRate !== null &&
            settings.applyInterest &&
            Math.abs(settings.annualInterestRate - forumInfo.indicativeInterestRate) > 0.001 && (
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    annualInterestRate: forumInfo.indicativeInterestRate as number,
                  })
                }
                className="no-print px-2.5 py-1.5 text-xs font-medium text-blue-900 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                Apply {jurisdiction} rate ({forumInfo.indicativeInterestRate.toFixed(2)}%)
              </button>
            )}
        </div>
      )}

      {/* Statutory Pre-Judgment Interest Controls */}
      <div className="bg-slate-50/70 border border-slate-200 rounded-md px-4 py-3 space-y-3 text-xs no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.applyInterest}
              onChange={(e) =>
                onUpdateSettings({ ...settings, applyInterest: e.target.checked })
              }
              className="h-4 w-4 rounded border-slate-300 text-blue-900 focus:ring-blue-900 cursor-pointer"
            />
            <span>Include statutory pre-judgment simple interest (Civil Procedure / Court Rules)</span>
          </label>

          {settings.applyInterest && (
            <div className="flex flex-wrap items-center gap-3 tabular-nums">
              <label className="inline-flex items-center gap-1.5 text-slate-600">
                <span>Rate (% p.a.):</span>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="25"
                  value={settings.annualInterestRate}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      annualInterestRate: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-20 px-2 py-1 font-mono bg-white border border-slate-300 rounded text-slate-900"
                />
              </label>

              <label className="inline-flex items-center gap-1.5 text-slate-600">
                <span>Calculate up to:</span>
                <input
                  type="date"
                  value={effectiveEndDate}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, interestEndDate: e.target.value })
                  }
                  className="px-2 py-1 font-mono bg-white border border-slate-300 rounded text-slate-900"
                />
              </label>
            </div>
          )}
        </div>

        {settings.applyInterest && (
          <div className="pt-2.5 border-t border-slate-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span className="font-medium text-slate-700">
                1-Click Statutory Rate Presets (Federal GPN-INT / NSW SC Gen 16 / State Rules)
              </span>
              <span className="font-mono text-slate-500">Rate Pack: {STATUTORY_RATE_PACK_VERSION}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {AUSTRALIAN_STATUTORY_INTEREST_PRESETS.map((preset) => {
                const isSelected = Math.abs(settings.annualInterestRate - preset.ratePercent) < 0.001;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={`${preset.effectivePeriod} — ${preset.authority}`}
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        annualInterestRate: preset.ratePercent,
                      })
                    }
                    className={`px-2.5 py-1 text-[11px] font-mono rounded border transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                      isSelected
                        ? 'bg-blue-900 text-white border-blue-900 font-semibold'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Itemised Claim Table */}
      <div className="border border-slate-200 rounded-md overflow-x-auto print-table-wrap">
        <table className="w-full text-left border-collapse min-w-[660px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-2.5 px-4">Category &amp; Description</th>
              <th className="py-2.5 px-4">Date Incurred</th>
              <th className="py-2.5 px-4">Supporting Exhibit</th>
              <th className="py-2.5 px-4 text-right">Amount (AUD)</th>
              {settings.applyInterest && (
                <th className="py-2.5 px-4 text-right">Est. Interest</th>
              )}
              <th className="py-2.5 px-4 text-right no-print">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {computedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={settings.applyInterest ? 6 : 5}
                  className="py-8 px-4 text-center text-slate-500"
                >
                  No claim line items recorded yet. Add your rent reduction, invoice, bond, or
                  filing fee items below.
                </td>
              </tr>
            ) : (
              computedRows.map(({ item, days, interest }) => {
                const isEditing = editingId === item.id && editDraft !== null;
                if (isEditing && editDraft) {
                  return (
                    <tr key={item.id} className="bg-blue-50/40">
                      <td className="py-3 px-4 space-y-1.5">
                        <input
                          type="text"
                          aria-label="Edit claim item description"
                          value={editDraft.description}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, description: e.target.value })
                          }
                          className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded text-slate-900"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label="Edit claim category"
                            value={editDraft.category}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                category: e.target.value as ClaimLineCategory,
                              })
                            }
                            className="px-2 py-1 text-[11px] bg-white border border-slate-300 rounded text-slate-800"
                          >
                            {CLAIM_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          {editDraft.category !== 'Filing & Service Fees' && (
                            <label className="inline-flex items-center gap-1 text-[11px] text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editDraft.includeInterest}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    includeInterest: e.target.checked,
                                  })
                                }
                                className="rounded border-slate-300 text-blue-900"
                              />
                              <span>Interest eligible</span>
                            </label>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="date"
                          aria-label="Edit incurred date"
                          value={editDraft.incurredDate}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, incurredDate: e.target.value })
                          }
                          className="px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded text-slate-900"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label="Edit supporting exhibit"
                          value={editDraft.linkedExhibitCode}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, linkedExhibitCode: e.target.value })
                          }
                          className="px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded text-slate-800 max-w-[160px]"
                        >
                          <option value="">None linked</option>
                          {exhibits.map((ex) => (
                            <option key={ex.id} value={ex.exhibitCode}>
                              {ex.exhibitCode} — {ex.title}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          aria-label="Edit claim amount"
                          value={editDraft.amount}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, amount: e.target.value })
                          }
                          className="w-24 px-2 py-1 text-right text-xs font-mono bg-white border border-slate-300 rounded text-slate-900"
                        />
                      </td>
                      {settings.applyInterest && (
                        <td className="py-3 px-4 text-right text-[11px] text-slate-400">
                          Auto
                        </td>
                      )}
                      <td className="py-3 px-4 text-right whitespace-nowrap no-print">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => saveEditRow(item.id)}
                            aria-label="Save claim item edits"
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditDraft(null);
                            }}
                            aria-label="Cancel claim item edits"
                            className="p-1.5 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{item.description}</p>
                      <p className="text-[11px] text-slate-500">{item.category}</p>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {item.incurredDate ? formatAustralianDate(item.incurredDate) : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Supporting exhibit for ${item.description}`}
                        value={item.linkedExhibitCode || ''}
                        onChange={(e) =>
                          onUpdateItem(item.id, {
                            linkedExhibitCode: e.target.value || undefined,
                          })
                        }
                        className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded text-slate-800 max-w-[160px]"
                      >
                        <option value="">None linked</option>
                        {exhibits.map((ex) => (
                          <option key={ex.id} value={ex.exhibitCode}>
                            {ex.exhibitCode} — {ex.title}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatAud(item.amount)}
                    </td>
                    {settings.applyInterest && (
                      <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {item.includeInterest && days > 0 ? (
                          <span>
                            {formatAud(interest)}
                            <span className="block text-[10px] text-slate-400">{days}d</span>
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    )}
                    <td className="py-3 px-4 text-right whitespace-nowrap no-print">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditRow(item)}
                          aria-label={`Edit claim item ${item.description}`}
                          className="p-1.5 text-slate-400 hover:text-blue-900 rounded cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label={`Remove claim item ${item.description}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {items.length > 0 && (
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-300 font-semibold text-xs">
                <td colSpan={3} className="py-3 px-4 text-slate-900">
                  Total Claimed Amount
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                  {formatAud(totals.principalTotal)}
                </td>
                {settings.applyInterest && (
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-blue-900">
                    +{formatAud(totals.interestTotal)}
                  </td>
                )}
                <td className="py-3 px-4 text-right font-mono tabular-nums text-blue-900 no-print">
                  {formatAud(totals.grandTotal)}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Add Claim Line Item Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50/70 border border-slate-200 rounded-md p-4 space-y-3 no-print"
      >
        <p className="text-xs font-semibold text-slate-800">Add Claim Line Item</p>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-3">
            <label htmlFor="clm-cat" className="block text-[11px] font-medium text-slate-600 mb-1">
              Category
            </label>
            <select
              id="clm-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as ClaimLineCategory)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            >
              {CLAIM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="clm-desc" className="block text-[11px] font-medium text-slate-600 mb-1">
              Item Description <span className="text-red-700">*</span>
            </label>
            <input
              id="clm-desc"
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Emergency locksmith invoice"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="clm-amt" className="block text-[11px] font-medium text-slate-600 mb-1">
              Amount ($ AUD) <span className="text-red-700">*</span>
            </label>
            <input
              id="clm-amt"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="0.00"
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="clm-ex" className="block text-[11px] font-medium text-slate-600 mb-1">
              Supporting Exhibit
            </label>
            <select
              id="clm-ex"
              value={linkedExhibitCode}
              onChange={(e) => setLinkedExhibitCode(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
            >
              <option value="">Optional exhibit</option>
              {exhibits.map((ex) => (
                <option key={ex.id} value={ex.exhibitCode}>
                  {ex.exhibitCode} — {ex.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              <span>Date incurred:</span>
              <input
                type="date"
                value={incurredDate}
                onChange={(e) => setIncurredDate(e.target.value)}
                className="px-2 py-1 font-mono bg-white border border-slate-300 rounded text-slate-900"
              />
            </label>

            {category !== 'Filing & Service Fees' && (
              <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeInterest}
                  onChange={(e) => setIncludeInterest(e.target.checked)}
                  className="rounded border-slate-300 text-blue-900 focus:ring-blue-900 cursor-pointer"
                />
                <span>Eligible for statutory interest</span>
              </label>
            )}
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Line Item</span>
          </button>
        </div>
      </form>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Note: Check your court or tribunal&apos;s jurisdictional monetary cap and whether pre-judgment
        interest is recoverable in your forum (many state tribunals limit or exclude interest on
        small civil claims).
      </p>
    </div>
  );
}
