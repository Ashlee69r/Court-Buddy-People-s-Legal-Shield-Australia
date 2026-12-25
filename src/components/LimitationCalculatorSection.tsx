import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { formatAustralianDate, JURISDICTIONS } from '../data/australianLegalData';
import { CaseProfile, LimitationCheckState } from '../types/legal';
import {
  calculateLimitationDeadline,
  getLimitationRulesForJurisdiction,
} from '../utils/australianDeadlines';

interface LimitationCalculatorSectionProps {
  profile: CaseProfile;
  limitationState: LimitationCheckState;
  onUpdateLimitationState: (next: LimitationCheckState) => void;
}

export function LimitationCalculatorSection({
  profile,
  limitationState,
  onUpdateLimitationState,
}: LimitationCalculatorSectionProps) {
  const jur = JURISDICTIONS[profile.jurisdiction];
  const rules = useMemo(
    () => getLimitationRulesForJurisdiction(profile.jurisdiction),
    [profile.jurisdiction]
  );

  const selectedRule =
    rules.find((r) => r.id === limitationState.causeId) ??
    rules.find((r) => r.category === profile.matterCategory) ??
    rules[0];

  const calculation = useMemo(
    () =>
      selectedRule
        ? calculateLimitationDeadline(limitationState.incidentDate, selectedRule)
        : null,
    [limitationState.incidentDate, selectedRule]
  );

  const statusTone = useMemo(() => {
    if (!calculation) {
      return {
        label: 'Enter key event date to calculate',
        textClass: 'text-slate-600',
        boxClass: 'bg-slate-50 border-slate-200',
        urgent: false,
      };
    }
    if (calculation.daysRemaining < 0) {
      return {
        label: `Expired ${Math.abs(calculation.daysRemaining)} days ago — Statutory bar risk`,
        textClass: 'text-red-800',
        boxClass: 'bg-red-50/80 border-red-200',
        urgent: true,
      };
    }
    if (calculation.daysRemaining <= 21) {
      return {
        label: `${calculation.daysRemaining} ${
          calculation.daysRemaining === 1 ? 'day' : 'days'
        } remaining — Critical filing window`,
        textClass: 'text-red-800',
        boxClass: 'bg-red-50/80 border-red-200',
        urgent: true,
      };
    }
    if (calculation.daysRemaining <= 90) {
      return {
        label: `${calculation.daysRemaining} days remaining — Approaching limit`,
        textClass: 'text-amber-800',
        boxClass: 'bg-amber-50/80 border-amber-200',
        urgent: true,
      };
    }
    return {
      label: `${calculation.daysRemaining.toLocaleString('en-AU')} days remaining — Within indicative window`,
      textClass: 'text-emerald-800',
      boxClass: 'bg-emerald-50/60 border-emerald-200',
      urgent: false,
    };
  }, [calculation]);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Australian Limitation Period &amp; Statutory Filing Calculator
          </h2>
          <p className="text-xs text-slate-500">
            Indicative statutory time bars for {jur.name} ({jur.code}). Missing a limitation period
            can permanently extinguish a claim or require formal leave of the court.
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
          Active Jurisdiction: {jur.code}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Calculator Inputs */}
        <div className="lg:col-span-6 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="lim-cause"
              className="block text-xs font-semibold text-slate-700"
            >
              Claim Type / Procedural Time Limit
            </label>
            <select
              id="lim-cause"
              value={selectedRule?.id ?? ''}
              onChange={(e) =>
                onUpdateLimitationState({
                  ...limitationState,
                  causeId: e.target.value,
                })
              }
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 cursor-pointer"
            >
              {rules.map((rule) => (
                <option key={rule.id} value={rule.id}>
                  {rule.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="lim-incident-date"
              className="block text-xs font-semibold text-slate-700"
            >
              Date of Breach, Dismissal, Notice, or Service
            </label>
            <input
              id="lim-incident-date"
              type="date"
              value={limitationState.incidentDate}
              onChange={(e) =>
                onUpdateLimitationState({
                  ...limitationState,
                  incidentDate: e.target.value,
                })
              }
              className="w-full px-3 py-2 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="lim-notes"
              className="block text-xs font-semibold text-slate-700"
            >
              Accrual / Extension Notes (Optional)
            </label>
            <textarea
              id="lim-notes"
              rows={2}
              value={limitationState.notes}
              onChange={(e) =>
                onUpdateLimitationState({
                  ...limitationState,
                  notes: e.target.value,
                })
              }
              placeholder="e.g., Written acknowledgment of debt on 14 Mar 2026, or RTA dispute certificate date..."
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>
        </div>

        {/* Live Calculation Readout */}
        <div className={`lg:col-span-6 border rounded-md p-5 space-y-3 ${statusTone.boxClass}`}>
          <div className="flex items-start gap-2.5">
            {calculation ? (
              statusTone.urgent ? (
                <AlertTriangle
                  className={`w-4 h-4 mt-0.5 shrink-0 ${statusTone.textClass}`}
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
              )
            ) : (
              <Clock className="w-4 h-4 mt-0.5 shrink-0 text-slate-500" aria-hidden="true" />
            )}
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-semibold text-slate-700">
                Indicative Statutory Expiry Date
              </p>
              <p className="text-xl font-semibold font-mono tabular-nums text-slate-900">
                {calculation ? formatAustralianDate(calculation.deadlineIso) : '—'}
              </p>
              <p className={`text-xs font-semibold tabular-nums ${statusTone.textClass}`}>
                {statusTone.label}
              </p>
              {calculation?.isWeekendDeadline && (
                <p className="text-[11px] text-slate-700 bg-white/80 border border-slate-200 rounded px-2 py-1 mt-1 leading-relaxed">
                  <strong>Weekend Rollover Note:</strong> This date falls on a weekend. Under{' '}
                  <em>Acts Interpretation Act s 36(2)</em> (and state equivalents), filing periods
                  expiring on a weekend generally roll over to the next business day (
                  <span className="font-mono font-semibold">
                    {formatAustralianDate(calculation.nextBusinessDayIso)}
                  </span>
                  )—always lodge earlier where possible.
                </p>
              )}
            </div>
          </div>

          {selectedRule && (
            <div className="pt-3 border-t border-slate-200/80 space-y-1.5 text-xs text-slate-700">
              <p className="font-mono text-[11px] text-slate-600">{selectedRule.statuteRef}</p>
              <p className="leading-relaxed">{selectedRule.summary}</p>
            </div>
          )}

          <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
            General procedural guide only. Public holidays, discoverability rules, disability
            suspensions, or mandatory pre-litigation mediation steps can alter exact filing dates.
            Verify urgent limits with {jur.legalAidName} ({jur.legalAidPhone}).
          </p>
        </div>
      </div>

      {/* Jurisdiction Quick Reference Table */}
      <div className="space-y-2.5 pt-2">
        <h3 className="text-xs font-semibold text-slate-700">
          {jur.code} Quick Reference — Common Australian Limitation Periods
        </h3>
        <div className="border border-slate-200 rounded-md overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-3.5">Cause / Action</th>
                <th className="py-2.5 px-3.5 whitespace-nowrap">Limit</th>
                <th className="py-2.5 px-3.5">Statutory Authority</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {rules.map((r) => {
                const isSelected = r.id === selectedRule?.id;
                return (
                  <tr
                    key={r.id}
                    onClick={() =>
                      onUpdateLimitationState({ ...limitationState, causeId: r.id })
                    }
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-3.5 font-medium text-slate-900">
                      {r.label.split('(')[0].trim()}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono tabular-nums whitespace-nowrap text-blue-900 font-semibold">
                      {r.durationValue} {r.durationType}
                    </td>
                    <td className="py-2.5 px-3.5 text-slate-600">{r.statuteRef}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
