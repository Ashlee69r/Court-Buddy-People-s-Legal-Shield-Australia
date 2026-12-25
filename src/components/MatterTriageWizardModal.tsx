import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  formatAudCurrency,
  formatAustralianDate,
  JURISDICTIONS,
} from '../data/australianLegalData';
import { JURISDICTION_FORUM_LIMITS } from '../data/australianLegalReference';
import {
  CaseIntakeOpsTab,
  CaseProfile,
  JurisdictionCode,
  LitigantRole,
  MatterCategory,
  WorkspaceTab,
} from '../types/legal';
import {
  calculateLimitationDeadline,
  getLimitationRulesForJurisdiction,
} from '../utils/australianDeadlines';

export interface TriageWizardResult {
  jurisdiction: JurisdictionCode;
  courtTier: string;
  matterCategory: MatterCategory;
  litigantRole: LitigantRole;
  litigantName: string;
  opposingParty: string;
  caseTitle: string;
  caseSummary: string;
  limitationCauseId: string;
  incidentDate: string;
  proofCauseId: string;
  estimatedClaimAud: number;
  jumpTab: WorkspaceTab;
  jumpOpsTab?: CaseIntakeOpsTab;
}

interface MatterTriageWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: CaseProfile;
  onApplyTriage: (result: TriageWizardResult) => void;
}

interface TriageScenario {
  id: string;
  label: string;
  plainDescription: string;
  matterCategory: MatterCategory;
  limitationCauseId: string;
  proofCauseId: string;
  defaultRole: LitigantRole;
  preferTribunal: boolean;
  preferFederal?: boolean;
  recommendedNextTab: { tab: WorkspaceTab; opsTab?: CaseIntakeOpsTab; label: string };
}

const TRIAGE_SCENARIOS: TriageScenario[] = [
  {
    id: 'tenancy',
    label: 'Renting, Bond, Repairs or Mould',
    plainDescription:
      'Rental bond withheld, urgent repairs ignored, excessive rent increase, or termination notice dispute.',
    matterCategory: 'Tenancy & Residential',
    limitationCauseId: 'tenancy-breach',
    proofCauseId: 'tenancy-repairs-rent-reduction',
    defaultRole: 'Applicant / Plaintiff',
    preferTribunal: true,
    recommendedNextTab: { tab: 'intake', opsTab: 'claims', label: 'Claim & Compensation Schedule' },
  },
  {
    id: 'consumer',
    label: 'Faulty Goods, Dodgy Builder or Refund',
    plainDescription:
      'Australian Consumer Law refund/replacement, defective tradesman work, car defect, or service failure.',
    matterCategory: 'Consumer & Tribunal',
    limitationCauseId: 'acl-consumer',
    proofCauseId: 'acl-major-failure',
    defaultRole: 'Applicant / Plaintiff',
    preferTribunal: true,
    recommendedNextTab: { tab: 'intake', opsTab: 'preaction', label: 'Formal Letter of Demand' },
  },
  {
    id: 'debt',
    label: 'Unpaid Invoice, Loan or Contract Debt',
    plainDescription:
      'Money owed under a written or verbal agreement, unpaid contractor invoice, or defending a debt claim.',
    matterCategory: 'Civil Debt & Contract',
    limitationCauseId: 'contract-debt',
    proofCauseId: 'contract-unpaid-debt',
    defaultRole: 'Applicant / Plaintiff',
    preferTribunal: false,
    recommendedNextTab: { tab: 'intake', opsTab: 'claims', label: 'Claim & Interest Calculator' },
  },
  {
    id: 'workplace',
    label: 'Unfair Dismissal, Unpaid Wages or Bullying',
    plainDescription:
      'Dismissal within 21 days (strict Fair Work deadline!), general protections, or unpaid entitlements.',
    matterCategory: 'Employment & Workplace',
    limitationCauseId: 'fair-work-dismissal',
    proofCauseId: 'contract-unpaid-debt',
    defaultRole: 'Applicant / Plaintiff',
    preferTribunal: false,
    preferFederal: true,
    recommendedNextTab: { tab: 'intake', opsTab: 'deadlines', label: 'Limitation Deadline Checker' },
  },
  {
    id: 'family',
    label: 'Parenting, Property Settlement or Orders',
    plainDescription:
      'Federal Circuit & Family Court parenting/property orders or related family law proceedings.',
    matterCategory: 'Family & Parenting',
    limitationCauseId: 'family-property-divorce',
    proofCauseId: 'contract-unpaid-debt',
    defaultRole: 'Applicant / Plaintiff',
    preferTribunal: false,
    preferFederal: true,
    recommendedNextTab: { tab: 'evidence', label: 'Evidence & Chronology Ledger' },
  },
  {
    id: 'safety',
    label: 'Intervention Order / AVO / Personal Safety',
    plainDescription:
      'Applying for or responding to a Domestic Violence Order (DVO), AVO, or Personal Safety Intervention Order.',
    matterCategory: 'Personal Safety / Intervention',
    limitationCauseId: 'tort-property',
    proofCauseId: 'negligence-property-damage',
    defaultRole: 'Applicant / Plaintiff',
    preferTribunal: false,
    recommendedNextTab: { tab: 'evidence', label: 'Chronology & Evidence Ledger' },
  },
];

function pickRecommendedCourtTier(
  jurCode: JurisdictionCode,
  scenario: TriageScenario,
  claimAmount: number
): { tier: string; capLabel: string; rationale: string } {
  const jur = JURISDICTIONS[jurCode];
  const rules = JURISDICTION_FORUM_LIMITS[jurCode] || [];

  // Filter rules that fit the claim amount (or unlimited)
  const fitting = rules.filter((r) => r.monetaryCap === null || claimAmount <= r.monetaryCap);

  if (scenario.preferTribunal) {
    const tribunalMatch = fitting.find((r) =>
      /tribunal|ncat|vcat|qcat|sat|sacat|tascat|acat|ntcat|small claims/i.test(r.forumName)
    );
    if (tribunalMatch) {
      const matchedTier =
        jur.courtTiers.find((t) =>
          t.toLowerCase().includes(tribunalMatch.forumName.split('—')[0].trim().toLowerCase().slice(0, 6))
        ) || jur.courtTiers[0];
      return {
        tier: matchedTier,
        capLabel: tribunalMatch.capSummary,
        rationale: `${tribunalMatch.forumName} is the primary low-cost forum for ${scenario.matterCategory.toLowerCase()} matters (${tribunalMatch.capSummary}).`,
      };
    }
  }

  // Pick lowest monetary cap tier that still accommodates the claim
  const sortedNumeric = fitting
    .filter((r) => r.monetaryCap !== null)
    .sort((a, b) => (a.monetaryCap ?? Infinity) - (b.monetaryCap ?? Infinity));

  const chosenRule = sortedNumeric[0] || fitting[0] || rules[rules.length - 1];
  if (chosenRule) {
    const keyword = chosenRule.forumName.split('—')[0].trim().toLowerCase().slice(0, 10);
    const matchedTier =
      jur.courtTiers.find((t) => t.toLowerCase().includes(keyword)) ||
      (claimAmount > 100000 && jur.courtTiers.length > 2
        ? jur.courtTiers[2]
        : jur.courtTiers[1] || jur.courtTiers[0]);
    return {
      tier: matchedTier,
      capLabel: chosenRule.capSummary,
      rationale:
        claimAmount > 0
          ? `Recommended for a ${formatAudCurrency(claimAmount)} claim (jurisdictional cap: ${chosenRule.capSummary}). ${chosenRule.costsPresumption}`
          : `Default forum for ${scenario.matterCategory} in ${jur.name} (${chosenRule.capSummary}).`,
    };
  }

  return {
    tier: jur.courtTiers[0],
    capLabel: 'Verify registry monetary cap',
    rationale: `Primary entry forum in ${jur.name}.`,
  };
}

export function MatterTriageWizardModal({
  isOpen,
  onClose,
  currentProfile,
  onApplyTriage,
}: MatterTriageWizardModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [scenarioId, setScenarioId] = useState<string>('tenancy');
  const [jurisdiction, setJurisdiction] = useState<JurisdictionCode>(currentProfile.jurisdiction);
  const [estimatedAmountStr, setEstimatedAmountStr] = useState<string>('');
  const [incidentDate, setIncidentDate] = useState<string>('');
  const [role, setRole] = useState<LitigantRole>(
    currentProfile.litigantRole || 'Applicant / Plaintiff'
  );
  const [litigantName, setLitigantName] = useState<string>(currentProfile.litigantName || '');
  const [opposingParty, setOpposingParty] = useState<string>(currentProfile.opposingParty || '');
  const [shortSummary, setShortSummary] = useState<string>('');

  const scenario = useMemo(
    () => TRIAGE_SCENARIOS.find((s) => s.id === scenarioId) ?? TRIAGE_SCENARIOS[0],
    [scenarioId]
  );

  const effectiveJurisdiction: JurisdictionCode =
    scenario.preferFederal && jurisdiction !== 'FED' ? 'FED' : jurisdiction;

  const estimatedClaimAud = Math.max(0, Number(estimatedAmountStr.replace(/[^0-9.]/g, '')) || 0);

  const recommendation = useMemo(
    () => pickRecommendedCourtTier(effectiveJurisdiction, scenario, estimatedClaimAud),
    [effectiveJurisdiction, scenario, estimatedClaimAud]
  );

  const limitationPreview = useMemo(() => {
    const rules = getLimitationRulesForJurisdiction(effectiveJurisdiction);
    const matchedRule =
      rules.find((r) => r.id === scenario.limitationCauseId) ||
      rules.find((r) => r.id.includes(scenario.limitationCauseId.split('-')[0])) ||
      rules[0];
    if (!matchedRule) return null;
    const calc = incidentDate ? calculateLimitationDeadline(incidentDate, matchedRule) : null;
    return { rule: matchedRule, calc };
  }, [effectiveJurisdiction, scenario.limitationCauseId, incidentDate]);

  if (!isOpen) return null;

  const jur = JURISDICTIONS[effectiveJurisdiction];

  const handleSelectScenario = (next: TriageScenario) => {
    setScenarioId(next.id);
    setRole(next.defaultRole);
    if (next.preferFederal) {
      setJurisdiction('FED');
    }
  };

  const handleFinish = () => {
    const cleanLitigant = litigantName.trim() || currentProfile.litigantName;
    const cleanOpposing = opposingParty.trim() || currentProfile.opposingParty;
    const defaultTitle =
      cleanLitigant && cleanOpposing
        ? `${cleanLitigant} v ${cleanOpposing}`
        : `${scenario.label} (${jur.code})`;

    onApplyTriage({
      jurisdiction: effectiveJurisdiction,
      courtTier: recommendation.tier,
      matterCategory: scenario.matterCategory,
      litigantRole: role,
      litigantName: cleanLitigant,
      opposingParty: cleanOpposing,
      caseTitle: defaultTitle,
      caseSummary: shortSummary.trim() || scenario.plainDescription,
      limitationCauseId: limitationPreview?.rule.id || scenario.limitationCauseId,
      incidentDate,
      proofCauseId: scenario.proofCauseId,
      estimatedClaimAud,
      jumpTab: scenario.recommendedNextTab.tab,
      jumpOpsTab: scenario.recommendedNextTab.opsTab,
    });
    setStep(1);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="triage-wizard-title"
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4 no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-md w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-blue-900" aria-hidden="true" />
              <h2 id="triage-wizard-title" className="text-base font-semibold text-slate-900">
                60-Second Australian Matter Triage Wizard
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Answer 3 plain-English steps to auto-select your Australian court tier, check
              statutory limitation dates, and configure your workspace locally.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close triage wizard"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* 3-Step Indicator Bar */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-4 text-xs">
          {[
            { num: 1 as const, label: '1. Dispute & State' },
            { num: 2 as const, label: '2. Value, Date & Parties' },
            { num: 3 as const, label: '3. Recommended Forum & Plan' },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`font-medium transition-colors cursor-pointer whitespace-nowrap ${
                step === s.num
                  ? 'text-blue-900 font-semibold underline underline-offset-4'
                  : step > s.num
                    ? 'text-emerald-800'
                    : 'text-slate-500'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Step Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {step === 1 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                  What best describes your dispute?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TRIAGE_SCENARIOS.map((item) => {
                    const selected = item.id === scenarioId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectScenario(item)}
                        className={`text-left p-3.5 rounded-md border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-blue-50/70 border-blue-900 ring-1 ring-blue-900'
                            : 'bg-white border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {item.plainDescription}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-200">
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                  Which Australian State, Territory or Federal jurisdiction applies?
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {(Object.keys(JURISDICTIONS) as JurisdictionCode[]).map((code) => {
                    const active = effectiveJurisdiction === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setJurisdiction(code)}
                        className={`px-3 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-900 text-white border-blue-900'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {code}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-500">
                  Selected: <strong className="text-slate-800">{jur.name}</strong> ·{' '}
                  {jur.evidenceAct}
                </p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Estimated Claim Value (AUD, optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={estimatedAmountStr}
                    onChange={(e) => setEstimatedAmountStr(e.target.value)}
                    placeholder="e.g. 4500 (leave blank if non-monetary)"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 tabular-nums"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Used to match the lowest-cost court or tribunal cap in {jur.code}.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date Incident / Breach / Dismissal Occurred
                  </label>
                  <input
                    type="date"
                    value={incidentDate}
                    onChange={(e) => setIncidentDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Checks statutory limitation expiry (
                    {limitationPreview
                      ? `${limitationPreview.rule.durationValue} ${limitationPreview.rule.durationType}`
                      : 'verify statute'}
                    ).
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Your Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as LitigantRole)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                  >
                    <option value="Applicant / Plaintiff">
                      Applicant / Plaintiff (Bringing Claim)
                    </option>
                    <option value="Respondent / Defendant">
                      Respondent / Defendant (Defending Claim)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Your Full Name
                  </label>
                  <input
                    type="text"
                    value={litigantName}
                    onChange={(e) => setLitigantName(e.target.value)}
                    placeholder="e.g. Jordan Smith"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Opposing Party (Person, Landlord, Agent, or Company Name)
                  </label>
                  <input
                    type="text"
                    value={opposingParty}
                    onChange={(e) => setOpposingParty(e.target.value)}
                    placeholder="e.g. Harbour Realty Pty Ltd"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    One-Sentence Summary of What Happened (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={shortSummary}
                    onChange={(e) => setShortSummary(e.target.value)}
                    placeholder="e.g. Landlord failed to repair bedroom roof leak despite written notices on 14 Jan 2026 and withheld $2,400 rental bond."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                  />
                </div>
              </div>

              {limitationPreview?.calc && (
                <div
                  className={`p-3.5 rounded-md border text-xs flex items-start gap-2.5 ${
                    limitationPreview.calc.daysRemaining <= 30
                      ? 'bg-red-50 border-red-200 text-red-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
                >
                  {limitationPreview.calc.daysRemaining <= 30 ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div>
                    <p className="font-semibold">
                      Indicative Limitation Deadline ({limitationPreview.rule.label}):{' '}
                      {formatAustralianDate(limitationPreview.calc.deadlineIso)}{' '}
                      ({limitationPreview.calc.daysRemaining < 0
                        ? `Expired ${Math.abs(limitationPreview.calc.daysRemaining)} days ago`
                        : `${limitationPreview.calc.daysRemaining} days remaining`})
                    </p>
                    <p className="mt-0.5">
                      {limitationPreview.rule.statuteRef} — verify with a solicitor if close to
                      expiry.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="bg-blue-50/70 border border-blue-200 rounded-md p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-blue-900">
                  <Scale className="w-4 h-4" aria-hidden="true" />
                  <span className="text-xs font-mono font-semibold uppercase">
                    Recommended Australian Forum ({jur.code})
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{recommendation.tier}</h3>
                <p className="text-xs text-slate-700 leading-relaxed">{recommendation.rationale}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-1">
                  <p className="font-mono text-[11px] text-slate-500 uppercase">Governing Law</p>
                  <p className="font-semibold text-slate-900">{jur.evidenceAct}</p>
                  <p className="text-slate-600">{jur.proceduralRules}</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-1">
                  <p className="font-mono text-[11px] text-slate-500 uppercase">
                    Free State Help Line
                  </p>
                  <p className="font-semibold text-blue-900">
                    {jur.legalAidName} · <span className="font-mono">{jur.legalAidPhone}</span>
                  </p>
                  <p className="text-slate-600">{jur.feeWaiverNote}</p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2">
                <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>What Court Buddy will configure automatically on your device:</span>
                </p>
                <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                  <li>
                    Set Jurisdiction to <strong>{jur.name}</strong> and Court Tier to{' '}
                    <strong>{recommendation.tier}</strong>.
                  </li>
                  <li>
                    Configure Matter Category (<strong>{scenario.matterCategory}</strong>), Legal
                    Elements Proof Matrix, and Statutory Limitation Rule.
                  </li>
                  {estimatedClaimAud > 0 && (
                    <li>
                      Seed your Claim Schedule with your initial{' '}
                      <strong className="font-mono">{formatAudCurrency(estimatedClaimAud)}</strong>{' '}
                      estimate (if no claim items exist yet).
                    </li>
                  )}
                  <li>
                    Open your recommended first tool:{' '}
                    <strong>{scenario.recommendedNextTab.label}</strong>.
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div>
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>
            ) : (
              <p className="text-[11px] text-slate-500">
                Procedural guidance only — does not constitute legal advice.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap"
              >
                <span>Next Step</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Apply to Case File &amp; Continue</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
