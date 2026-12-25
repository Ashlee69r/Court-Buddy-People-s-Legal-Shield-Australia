import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Home, Info, Scale } from 'lucide-react';
import {
  computeClaimTotalsSummary,
  formatAudCurrency,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  JURISDICTION_FORUM_LIMITS,
  STATE_TENANCY_REFORM_RULES,
} from '../data/australianLegalReference';
import {
  CaseProfile,
  ClaimCalculationSettings,
  ClaimLineItem,
} from '../types/legal';

interface ForumLimitCheckerSectionProps {
  profile: CaseProfile;
  claimItems: ClaimLineItem[];
  claimSettings: ClaimCalculationSettings;
}

export function ForumLimitCheckerSection({
  profile,
  claimItems,
  claimSettings,
}: ForumLimitCheckerSectionProps) {
  const jur = JURISDICTIONS[profile.jurisdiction];
  const rules = JURISDICTION_FORUM_LIMITS[profile.jurisdiction] ?? [];

  const totals = useMemo(
    () => computeClaimTotalsSummary(claimItems, claimSettings),
    [claimItems, claimSettings]
  );

  const claimTotal = totals.grandTotal;

  const evaluated = useMemo(() => {
    return rules.map((rule) => {
      const categoryMatches =
        rule.applicableCategories.includes(profile.matterCategory) ||
        rule.applicableCategories.length === 0;
      const exceedsCap =
        rule.monetaryCap !== null && claimTotal > rule.monetaryCap;
      const nearCap =
        rule.monetaryCap !== null &&
        !exceedsCap &&
        claimTotal >= rule.monetaryCap * 0.85;
      const excessAmount =
        rule.monetaryCap !== null ? Math.max(0, claimTotal - rule.monetaryCap) : 0;

      return {
        rule,
        categoryMatches,
        exceedsCap,
        nearCap,
        excessAmount,
      };
    });
  }, [rules, profile.matterCategory, claimTotal]);

  const anyExceedsMinor = evaluated.some((e) => e.exceedsCap && e.categoryMatches);

  return (
    <section
      aria-labelledby="forum-limit-heading"
      className="bg-white border border-slate-200 rounded-md p-6 space-y-6"
    >
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Jurisdictional Safeguard · {jur.name} ({jur.code})
          </p>
          <h2 id="forum-limit-heading" className="text-lg font-semibold text-slate-900">
            Monetary Limit &amp; Right-Forum Checker
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Filing in the wrong Australian tribunal or exceeding a statutory small-claims cap can cause dismissal, wasted filing fees, or unexpected adverse costs exposure. Review how your live Schedule of Claim fits {jur.code} forums below.
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <p className="text-[11px] font-medium text-slate-500">Live Schedule of Claim Total</p>
          <p className="text-xl font-mono font-semibold text-slate-900 tabular-nums">
            {formatAudCurrency(claimTotal)}
          </p>
          <p className="text-[11px] text-slate-500">
            Category: {profile.matterCategory}
          </p>
        </div>
      </div>

      {/* Live Status Summary Strip */}
      <div
        className={`border rounded-md p-4 flex items-start gap-3 text-xs ${
          claimTotal === 0
            ? 'bg-slate-50 border-slate-200 text-slate-700'
            : anyExceedsMinor
              ? 'bg-amber-50/70 border-amber-200 text-amber-950'
              : 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
        }`}
      >
        {claimTotal === 0 ? (
          <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
        ) : anyExceedsMinor ? (
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <div className="space-y-1 leading-relaxed">
          {claimTotal === 0 ? (
            <p>
              Add itemised figures in the <strong>Claim &amp; Interest</strong> tab to test your total automatically against {jur.code} statutory monetary thresholds.
            </p>
          ) : anyExceedsMinor ? (
            <p>
              <strong>Threshold Caution:</strong> Your current claim total ({formatAudCurrency(claimTotal)}) exceeds the statutory monetary ceiling for at least one {jur.code} small-claims or tribunal division below. Consider either formally <strong>abandoning the excess</strong> above the cap (to retain low-cost / no-lawyer protection) or filing in the higher civil division noted below.
            </p>
          ) : (
            <p>
              <strong>Within Threshold:</strong> Your current claim total ({formatAudCurrency(claimTotal)}) sits within the statutory monetary caps shown for {jur.code}. Always confirm subject-matter eligibility (and interstate <em>Burns v Corbett</em> limits for state tribunals) with the registry before paying filing fees.
            </p>
          )}
        </div>
      </div>

      {/* Jurisdiction Forum Matrix */}
      <div className="space-y-4">
        {evaluated.map(({ rule, categoryMatches, exceedsCap, nearCap, excessAmount }) => (
          <div
            key={rule.id}
            className={`border rounded-md p-5 space-y-3 ${
              exceedsCap
                ? 'border-amber-300 bg-amber-50/30'
                : categoryMatches
                  ? 'border-slate-200 bg-white'
                  : 'border-slate-200 bg-slate-50/60'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="space-y-0.5">
                <h3 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-2">
                  <Scale className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
                  <span>{rule.forumName}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {rule.division} · {rule.statuteRef}
                </p>
              </div>

              <div className="text-xs font-mono font-semibold tabular-nums shrink-0">
                {exceedsCap ? (
                  <span className="text-red-700">
                    Exceeds Cap by {formatAudCurrency(excessAmount)}
                  </span>
                ) : nearCap ? (
                  <span className="text-amber-800">Within 15% of Cap</span>
                ) : categoryMatches ? (
                  <span className="text-emerald-800">Eligible Monetary Range</span>
                ) : (
                  <span className="text-slate-500">Different Subject Category</span>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
              <div>
                <dt className="font-semibold text-slate-700">Statutory Monetary Limit</dt>
                <dd className="text-slate-600 mt-0.5 leading-relaxed">{rule.capSummary}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-700">Legal Representation Rule</dt>
                <dd className="text-slate-600 mt-0.5 leading-relaxed">{rule.legalRepRule}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-700">Costs Exposure Presumption</dt>
                <dd className="text-slate-600 mt-0.5 leading-relaxed">{rule.costsPresumption}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-700">Abandonment of Excess / Transfer</dt>
                <dd className="text-slate-600 mt-0.5 leading-relaxed">{rule.excessGuidance}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>

      {/* 2025–2026 Residential Tenancy Reform Quick-Check (shown for Tenancy matters) */}
      {profile.matterCategory === 'Tenancy & Residential' && (() => {
        const tenancyRule = STATE_TENANCY_REFORM_RULES[profile.jurisdiction];
        return (
          <div className="bg-blue-50/50 border border-blue-200 rounded-md p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200/70 pb-2.5">
              <h3 className="text-sm font-semibold text-blue-950 inline-flex items-center gap-2">
                <Home className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
                <span>2025–2026 Residential Tenancy Reform Check ({jur.code})</span>
              </h3>
              <span className="text-[11px] font-mono text-blue-900">{tenancyRule.statuteRef}</span>
            </div>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
              <div>
                <dt className="font-semibold text-slate-800">No-Grounds Eviction Rule</dt>
                <dd className="text-slate-700 mt-0.5 leading-relaxed">{tenancyRule.noGroundsStatus}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-800">Rent Increase Frequency Cap</dt>
                <dd className="text-slate-700 mt-0.5 leading-relaxed">{tenancyRule.rentIncreaseCap}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-800">Required Rent Increase Notice</dt>
                <dd className="text-slate-700 mt-0.5 leading-relaxed">{tenancyRule.rentIncreaseNotice}</dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-800">Key 2025–2026 Renter Protection</dt>
                <dd className="text-slate-700 mt-0.5 leading-relaxed">{tenancyRule.key2025_2026Highlight}</dd>
              </div>
            </dl>
          </div>
        );
      })()}

      {/* Interstate / Federal Jurisdiction Warning */}
      <div className="bg-slate-50 border border-slate-200 rounded-md p-4 text-xs text-slate-600 leading-relaxed">
        <strong className="text-slate-900">Constitutional Note (Interstate Residents — <em>Burns v Corbett</em>):</strong>{' '}
        State tribunals (NCAT, VCAT, QCAT, SACAT, etc.) generally cannot exercise federal judicial power between individual residents of different Australian states. If you and the opposing party live in different states, check whether your state provides a streamlined Magistrates / Local Court pathway instead of the tribunal.
      </div>
    </section>
  );
}
