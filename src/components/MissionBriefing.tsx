import { AlertTriangle, ArrowRight, Briefcase, CheckCircle2, Compass } from 'lucide-react';
import {
  analyzeAffidavitParagraph,
  calculateDaysUntil,
  computeClaimTotalsSummary,
  extractExhibitReferences,
  formatAudCurrency,
  formatAustralianDate,
  getCourtTierJurisdictionInfo,
  getParagraphLinkedExhibits,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  AffidavitParagraph,
  CaseIntakeOpsTab,
  CaseProfile,
  ChecklistItem,
  ClaimCalculationSettings,
  ClaimLineItem,
  CourtDirectionEntry,
  CourtPackingState,
  EvidenceExhibit,
  LimitationCheckState,
  OralOutline,
  PostHearingRecord,
  ServiceFilingEntry,
  SubpoenaRecord,
  WitnessRecord,
  WitnessStatement,
  WorkspaceTab,
} from '../types/legal';
import {
  calculateLimitationDeadline,
  getAppealWindowForForum,
  getLimitationRulesForJurisdiction,
} from '../utils/australianDeadlines';
import { scanWorkspaceForPrivacyRisks } from '../utils/privacyScanner';
import { HearingCountdownBanner } from './HearingCountdownBanner';
import { HearingCountdownWidget } from './HearingCountdownWidget';
import { ResilientImage } from './ResilientImage';

interface MissionBriefingProps {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  checklist: ChecklistItem[];
  witnesses: WitnessRecord[];
  witnessStatements?: WitnessStatement[];
  oralOutline?: OralOutline;
  claimItems: ClaimLineItem[];
  claimSettings?: ClaimCalculationSettings;
  serviceLog: ServiceFilingEntry[];
  subpoenas: SubpoenaRecord[];
  packingState: CourtPackingState;
  limitationState?: LimitationCheckState;
  postHearing?: PostHearingRecord;
  courtDirections?: CourtDirectionEntry[];
  onNavigate: (tab: WorkspaceTab, opsTab?: CaseIntakeOpsTab) => void;
  onUpdateHearingDate: (nextIsoDate: string) => void;
  onToggleChecklist: (id: string) => void;
  onStartBlank: () => void;
  onLoadSample: () => void;
  onOpenTriageWizard?: () => void;
  onDownloadLawyerBrief?: () => void;
  onOpenDutyLawyerCard?: () => void;
  isBlankCase: boolean;
}

interface ReadinessAuditItem {
  id: string;
  area: string;
  clear: boolean;
  summary: string;
  actionLabel: string;
  targetTab: WorkspaceTab;
  targetOpsTab?: CaseIntakeOpsTab;
}

export function MissionBriefing({
  profile,
  exhibits,
  paragraphs,
  checklist,
  witnesses,
  witnessStatements = [],
  oralOutline = {
    openingStatement: '',
    keyIssues: '',
    evidenceSummary: '',
    closingOrders: '',
  },
  claimItems,
  claimSettings,
  serviceLog,
  subpoenas,
  packingState,
  limitationState,
  postHearing,
  courtDirections = [],
  onNavigate,
  onUpdateHearingDate,
  onToggleChecklist,
  onStartBlank,
  onLoadSample,
  onOpenTriageWizard,
  onDownloadLawyerBrief,
  onOpenDutyLawyerCard,
  isBlankCase,
}: MissionBriefingProps) {
  const jur = JURISDICTIONS[profile.jurisdiction];
  const daysUntilHearing = calculateDaysUntil(profile.hearingDate);
  const verifiedExhibits = exhibits.filter((e) => e.verified).length;
  const totalPages = exhibits.reduce((sum, e) => sum + e.pageCount, 0);
  const completedChecklist = checklist.filter((c) => c.completed).length;

  // Live Cross-Workspace Pre-Hearing Readiness Audit
  const citedExhibitCodes = new Set<string>();
  for (const para of paragraphs) {
    for (const code of getParagraphLinkedExhibits(para)) {
      citedExhibitCodes.add(code.toUpperCase());
    }
    for (const code of extractExhibitReferences(para.body)) {
      citedExhibitCodes.add(code.toUpperCase());
    }
  }

  const uncitedExhibitCount = exhibits.filter(
    (ex) => !citedExhibitCodes.has(ex.exhibitCode.toUpperCase())
  ).length;
  const unverifiedExhibitCount = exhibits.length - verifiedExhibits;

  const nonFeeClaimItems = claimItems.filter(
    (item) => item.category !== 'Filing & Service Fees'
  );
  const unlinkedClaimCount = nonFeeClaimItems.filter((item) => !item.linkedExhibitCode).length;

  const missingServiceProofCount = serviceLog.filter((entry) => !entry.proofHeld).length;

  const trackedExhibitSubpoenaIds = new Set(
    subpoenas.filter((s) => s.sourceType === 'exhibit' && s.sourceId).map((s) => s.sourceId)
  );
  const trackedWitnessSubpoenaIds = new Set(
    subpoenas.filter((s) => s.sourceType === 'witness' && s.sourceId).map((s) => s.sourceId)
  );
  const untrackedSubpoenaCount =
    exhibits.filter(
      (ex) => ex.admissibility === 'Needs Subpoena' && !trackedExhibitSubpoenaIds.has(ex.id)
    ).length +
    witnesses.filter(
      (w) =>
        w.attendanceStatus === 'Subpoena / Summons Required' &&
        !trackedWitnessSubpoenaIds.has(w.id)
    ).length;
  const unpaidConductMoneyCount = subpoenas.filter(
    (s) => s.conductMoneyAmount > 0 && !s.conductMoneyPaid && s.status !== 'Produced / Complied'
  ).length;

  const validExhibitIds = new Set(exhibits.map((ex) => ex.id));
  const selectedFolderIds = [
    ...packingState.selectedDocIds,
    ...packingState.selectedExhibitIds
      .filter((id) => validExhibitIds.has(id))
      .map((id) => `ex-${id}`),
    ...packingState.customItems.map((c) => c.id),
  ];
  const packedIdSet = new Set(packingState.packedItemIds);
  const packedFolderCount = selectedFolderIds.filter((id) => packedIdSet.has(id)).length;
  const remainingFolderCount = selectedFolderIds.length - packedFolderCount;

  const subpoenaIssues: string[] = [];
  if (untrackedSubpoenaCount > 0) {
    subpoenaIssues.push(
      `${untrackedSubpoenaCount} subpoena candidate${untrackedSubpoenaCount === 1 ? '' : 's'} not yet tracked`
    );
  }
  if (unpaidConductMoneyCount > 0) {
    subpoenaIssues.push(
      `${unpaidConductMoneyCount} subpoena${unpaidConductMoneyCount === 1 ? '' : 's'} with unpaid conduct money`
    );
  }

  const availableExhibitCodes = exhibits.map((ex) => ex.exhibitCode);
  let hygieneCautionParagraphCount = 0;
  let hygieneCautionTotal = 0;
  for (const para of paragraphs) {
    const cautions = analyzeAffidavitParagraph(para.body, availableExhibitCodes).filter(
      (f) => f.severity === 'caution'
    );
    if (cautions.length > 0) {
      hygieneCautionParagraphCount += 1;
      hygieneCautionTotal += cautions.length;
    }
  }

  const forumCapInfo = getCourtTierJurisdictionInfo(profile.jurisdiction, profile.courtTier);
  const claimTotals = computeClaimTotalsSummary(claimItems, claimSettings, profile.hearingDate);
  const exceedsForumCap =
    forumCapInfo.capAud !== null &&
    claimItems.length > 0 &&
    claimTotals.grandTotal > forumCapInfo.capAud;

  const readinessAudit: ReadinessAuditItem[] = [
    {
      id: 'audit-hygiene',
      area: 'Affidavit Evidence Act Hygiene',
      clear: paragraphs.length > 0 && hygieneCautionParagraphCount === 0,
      summary:
        paragraphs.length === 0
          ? 'No affidavit paragraphs drafted yet.'
          : hygieneCautionParagraphCount > 0
            ? `${hygieneCautionTotal} Evidence Act caution ${hygieneCautionTotal === 1 ? 'flag' : 'flags'} across ${hygieneCautionParagraphCount} affidavit ${hygieneCautionParagraphCount === 1 ? 'paragraph' : 'paragraphs'} (hearsay s 59, opinion s 76, settlement privilege s 131, or unindexed exhibit).`
            : `All ${paragraphs.length} drafted affidavit paragraphs clear of Evidence Act caution flags.`,
      actionLabel: 'Open Affidavit Builder',
      targetTab: 'affidavit',
    },
    {
      id: 'audit-citations',
      area: 'Affidavit Citations',
      clear: exhibits.length > 0 && uncitedExhibitCount === 0,
      summary:
        exhibits.length === 0
          ? 'No exhibits indexed yet in the Evidence Ledger.'
          : uncitedExhibitCount > 0
            ? `${uncitedExhibitCount} of ${exhibits.length} exhibits not yet cited or linked in the Affidavit.`
            : `All ${exhibits.length} indexed exhibits are cited in your Affidavit.`,
      actionLabel: exhibits.length === 0 ? 'Add Exhibits' : 'Review Chronology',
      targetTab: exhibits.length === 0 ? 'evidence' : 'chronology',
    },
    {
      id: 'audit-verification',
      area: 'Evidence Verification',
      clear: exhibits.length > 0 && unverifiedExhibitCount === 0,
      summary:
        exhibits.length === 0
          ? 'Index and verify primary documents against originals or certified copies.'
          : unverifiedExhibitCount > 0
            ? `${unverifiedExhibitCount} exhibit${unverifiedExhibitCount === 1 ? '' : 's'} still marked unverified in the Evidence Ledger.`
            : `All ${exhibits.length} exhibits verified against source records.`,
      actionLabel: 'Open Evidence Ledger',
      targetTab: 'evidence',
    },
    {
      id: 'audit-cap',
      area: 'Forum Jurisdictional Cap',
      clear: !exceedsForumCap,
      summary:
        exceedsForumCap && forumCapInfo.capAud !== null
          ? `Claimed total (${formatAudCurrency(claimTotals.grandTotal)}) exceeds indicative ${profile.courtTier.split('(')[0].trim()} limit (${formatAudCurrency(forumCapInfo.capAud)}). Consider abandoning excess or filing in a higher tier.`
          : claimItems.length > 0
            ? `Claimed total (${formatAudCurrency(claimTotals.grandTotal)}) is within ${profile.courtTier.split('(')[0].trim()} limit (${forumCapInfo.capLabel}).`
            : `${profile.courtTier.split('(')[0].trim()} indicative limit: ${forumCapInfo.capLabel}.`,
      actionLabel: 'Review Claim & Cap',
      targetTab: 'intake',
      targetOpsTab: 'claims',
    },
    {
      id: 'audit-claims',
      area: 'Claim Evidentiary Backing',
      clear: claimItems.length > 0 && unlinkedClaimCount === 0,
      summary:
        claimItems.length === 0
          ? 'No monetary orders or filing fees itemised yet.'
          : unlinkedClaimCount > 0
            ? `${unlinkedClaimCount} monetary claim item${unlinkedClaimCount === 1 ? '' : 's'} without a linked supporting exhibit.`
            : `All ${claimItems.length} itemised claim entries linked to evidence or court fees.`,
      actionLabel: 'Review Claim & Costs',
      targetTab: 'intake',
      targetOpsTab: 'claims',
    },
    {
      id: 'audit-service',
      area: 'Proof of Service & Filing',
      clear: serviceLog.length > 0 && missingServiceProofCount === 0,
      summary:
        serviceLog.length === 0
          ? 'No registry filings or service events recorded yet.'
          : missingServiceProofCount > 0
            ? `${missingServiceProofCount} logged filing/service ${missingServiceProofCount === 1 ? 'entry is' : 'entries are'} missing a saved receipt or proof of service.`
            : `Proof held for all ${serviceLog.length} logged filing and service events.`,
      actionLabel: 'Open Service Log',
      targetTab: 'intake',
      targetOpsTab: 'service',
    },
    {
      id: 'audit-subpoenas',
      area: 'Subpoenas & Conduct Money',
      clear: subpoenaIssues.length === 0,
      summary:
        subpoenaIssues.length > 0
          ? `${subpoenaIssues.join(' · ')}.`
          : subpoenas.length > 0
            ? `All ${subpoenas.length} tracked subpoena${subpoenas.length === 1 ? '' : 's'} accounted for with conduct money in order.`
            : 'No outstanding subpoena actions or unpaid conduct money flagged.',
      actionLabel: 'Open Subpoena Tracker',
      targetTab: 'intake',
      targetOpsTab: 'subpoenas',
    },
    {
      id: 'audit-packing',
      area: 'Court Day Physical Folder',
      clear: selectedFolderIds.length > 0 && remainingFolderCount === 0,
      summary:
        selectedFolderIds.length === 0
          ? 'No documents or exhibits selected for your physical hearing binder.'
          : remainingFolderCount > 0
            ? `${packedFolderCount} of ${selectedFolderIds.length} selected items packed (${remainingFolderCount} remaining · ${packingState.copySets}× sets).`
            : `All ${selectedFolderIds.length} physical binder items packed (${packingState.copySets}× sets).`,
      actionLabel: 'Open Packing Checklist',
      targetTab: 'protocol',
    },
    (() => {
      const privacyFindings = scanWorkspaceForPrivacyRisks({
        profile,
        paragraphs,
        exhibits,
        witnessStatements,
        claimItems,
        oralOutline,
      });
      const highRiskPrivacy = privacyFindings.filter((f) => f.severity === 'high').length;
      return {
        id: 'audit-privacy',
        area: 'Privacy & Redaction Pre-Flight',
        clear: highRiskPrivacy === 0,
        summary:
          highRiskPrivacy > 0
            ? `${highRiskPrivacy} high-risk sensitive identifier${highRiskPrivacy === 1 ? '' : 's'} detected (TFN, Medicare, bank BSB/account, card digits, or safety address). Redact before filing.`
            : privacyFindings.length > 0
              ? `No high-risk IDs detected (${privacyFindings.length} contact detail review note${privacyFindings.length === 1 ? '' : 's'}).`
              : 'No unredacted TFNs, Medicare, bank account numbers, or safety address exposures found.',
        actionLabel: 'Review Privacy Scan',
        targetTab: 'affidavit' as WorkspaceTab,
      };
    })(),
  ];

  if (courtDirections.length > 0) {
    const overdueDirections = courtDirections.filter((d) => {
      if (d.status === 'Completed') return false;
      if (d.status === 'Overdue / Breach') return true;
      const days = calculateDaysUntil(d.dueDate);
      return days !== null && days < 0;
    });
    const pendingDirections = courtDirections.filter((d) => d.status !== 'Completed');
    readinessAudit.push({
      id: 'audit-directions',
      area: 'Court Directions & Timetable',
      clear: overdueDirections.length === 0 && pendingDirections.length === 0,
      summary:
        overdueDirections.length > 0
          ? `${overdueDirections.length} overdue court timetable direction${overdueDirections.length === 1 ? '' : 's'} require immediate compliance or an Extension of Time application.`
          : pendingDirections.length > 0
            ? `${pendingDirections.length} pending Magistrate / Member timetable direction${pendingDirections.length === 1 ? '' : 's'} remaining.`
            : `All ${courtDirections.length} recorded court timetable directions marked completed.`,
      actionLabel: 'Open Directions Timetable',
      targetTab: 'intake',
      targetOpsTab: 'directions',
    });
  }

  if (limitationState?.incidentDate) {
    const rules = getLimitationRulesForJurisdiction(profile.jurisdiction);
    const activeRule = rules.find((r) => r.id === limitationState.causeId) ?? rules[0];
    const calc = activeRule
      ? calculateLimitationDeadline(limitationState.incidentDate, activeRule)
      : null;
    if (calc && activeRule) {
      const isUrgent = calc.daysRemaining <= 30;
      readinessAudit.push({
        id: 'audit-limitation',
        area: 'Statutory Limitation Period',
        clear: !isUrgent,
        summary:
          calc.daysRemaining < 0
            ? `Indicative limitation period (${activeRule.label.split('(')[0].trim()}) expired ${Math.abs(calc.daysRemaining)} days ago on ${formatAustralianDate(calc.deadlineIso)}. Seek urgent legal advice on extension rules.`
            : calc.daysRemaining <= 30
              ? `Only ${calc.daysRemaining} ${calc.daysRemaining === 1 ? 'day' : 'days'} remaining before indicative expiry on ${formatAustralianDate(calc.deadlineIso)} (${activeRule.statuteRef}).`
              : `Indicative filing limit runs to ${formatAustralianDate(calc.deadlineIso)} (${calc.daysRemaining} days remaining · ${activeRule.statuteRef}).`,
        actionLabel: 'Check Deadlines',
        targetTab: 'intake',
        targetOpsTab: 'deadlines',
      });
    }
  }

  const postBalanceDue = Math.max(
    0,
    (postHearing?.amountAwarded ?? 0) - (postHearing?.amountReceived ?? 0)
  );
  if (postHearing && (postHearing.judgmentDate || postBalanceDue > 0)) {
    const appealInfo = getAppealWindowForForum(profile.jurisdiction, profile.courtTier);
    let appealDaysLeft: number | null = null;
    let appealIso = '';
    if (postHearing.judgmentDate) {
      const [y, m, d] = postHearing.judgmentDate.split('-').map(Number);
      if (y && m && d) {
        const dt = new Date(Date.UTC(y, m - 1, d + appealInfo.appealDays));
        appealIso = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(
          2,
          '0'
        )}-${String(dt.getUTCDate()).padStart(2, '0')}`;
        appealDaysLeft = calculateDaysUntil(appealIso);
      }
    }
    const paymentDaysLeft = postHearing.paymentDueDate
      ? calculateDaysUntil(postHearing.paymentDueDate)
      : null;
    const appealUrgent = appealDaysLeft !== null && appealDaysLeft >= 0 && appealDaysLeft <= 14;
    const paymentOverdue = postBalanceDue > 0 && paymentDaysLeft !== null && paymentDaysLeft < 0;

    const parts: string[] = [];
    if (appealIso && appealDaysLeft !== null) {
      parts.push(
        appealDaysLeft < 0
          ? `${appealInfo.appealDays}-day appeal window closed ${formatAustralianDate(appealIso)}`
          : `${appealDaysLeft}d left in ${appealInfo.appealDays}-day appeal window (closes ${formatAustralianDate(appealIso)})`
      );
    }
    if (postBalanceDue > 0) {
      parts.push(
        `${formatAudCurrency(postBalanceDue)} order balance unpaid${
          postHearing.paymentDueDate ? ` (due ${formatAustralianDate(postHearing.paymentDueDate)})` : ''
        }`
      );
    }

    readinessAudit.push({
      id: 'audit-posthearing',
      area: 'Post-Hearing Appeal & Payment',
      clear: !appealUrgent && !paymentOverdue,
      summary: parts.join(' · ') || `Outcome logged: ${postHearing.outcome}.`,
      actionLabel: 'Open Post-Hearing',
      targetTab: 'intake',
      targetOpsTab: 'posthearing',
    });
  }

  const auditClearCount = readinessAudit.filter((item) => item.clear).length;

  const hearingUrgency =
    daysUntilHearing === null
      ? { label: 'Date not scheduled', tone: 'text-slate-600' }
      : daysUntilHearing < 0
      ? { label: `${Math.abs(daysUntilHearing)} days elapsed`, tone: 'text-slate-600' }
      : daysUntilHearing <= 7
      ? { label: `${daysUntilHearing} days remaining · Urgent`, tone: 'text-red-700' }
      : daysUntilHearing <= 21
      ? { label: `${daysUntilHearing} days remaining · Approaching`, tone: 'text-amber-700' }
      : { label: `${daysUntilHearing} days remaining · Scheduled`, tone: 'text-emerald-700' };

  const roadmapStages: {
    index: string;
    title: string;
    tab: WorkspaceTab;
    summary: string;
    metric: string;
    actionLabel: string;
  }[] = [
    {
      index: '01.',
      title: 'Jurisdiction & Case Intake',
      tab: 'intake',
      summary:
        'Map your Australian State, Territory, or Federal court tier, record statutory deadlines, and review governing procedural rules and fee waiver pathways.',
      metric: `${jur.code} · ${completedChecklist}/${checklist.length} readiness steps complete`,
      actionLabel: 'Open Case Intake',
    },
    {
      index: '02.',
      title: 'Chronology & Evidence Ledger',
      tab: 'evidence',
      summary:
        'Index every lease, email, invoice, and statutory notice with consecutive exhibit numbers, page counts, and admissibility checks for your Court Book.',
      metric: `${exhibits.length} exhibits indexed · ${totalPages} total pages`,
      actionLabel: 'Open Evidence Ledger',
    },
    {
      index: '03.',
      title: 'Affidavit & Statement Builder',
      tab: 'affidavit',
      summary:
        'Draft first-person numbered paragraphs with live Evidence Act hygiene checks for hearsay (s 59), opinion phrasing (s 76), and annexure matching.',
      metric: `${paragraphs.length} numbered paragraphs · ${profile.oathType}`,
      actionLabel: 'Open Affidavit Builder',
    },
    {
      index: '04.',
      title: 'Courtroom Protocol & Oral Rehearsal',
      tab: 'protocol',
      summary:
        'Confirm exact forms of address for Magistrates, Judges, and Tribunal Members, prepare your 3-minute mention outline, and time your oral delivery.',
      metric: `Legal Aid: ${jur.legalAidPhone}`,
      actionLabel: 'Open Protocol Guide',
    },
  ];

  return (
    <div className="space-y-12">
      {/* Prominent Live Hearing Countdown Banner */}
      <HearingCountdownBanner
        profile={profile}
        onUpdateHearingDate={onUpdateHearingDate}
        onNavigate={onNavigate}
        onOpenDutyLawyerCard={onOpenDutyLawyerCard}
      />

      {/* Hero 2-Column Split */}
      <section aria-labelledby="mission-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6 py-1">
          <div className="space-y-5">
            <p className="text-xs font-medium tracking-wide text-slate-600">
              People&apos;s Legal Shield Australia · Self-Represented Litigant Preparation Workspace
            </p>

            <h1
              id="mission-heading"
              className="text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.12] font-semibold text-slate-900 tracking-tight"
            >
              Prepare your Australian court matter with clarity and procedural discipline
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Court Buddy organises self-represented civil, tenancy, workplace, and tribunal
              matters across every Australian jurisdiction. Build an admissible chronology, draft
              compliant affidavit paragraphs, and rehearse courtroom protocol in one structured
              local file.
            </p>
          </div>

          <div className="space-y-5 pt-2">
            <div className="flex flex-wrap items-center gap-3 no-print">
              <button
                type="button"
                onClick={() => onNavigate('intake')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isBlankCase ? 'Initialize Case File' : 'Configure Case Intake'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              {onOpenTriageWizard && (
                <button
                  type="button"
                  onClick={onOpenTriageWizard}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  <span>60-Second Triage Wizard</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('evidence')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Evidence Ledger</span>
              </button>

              {onDownloadLawyerBrief && !isBlankCase && (
                <button
                  type="button"
                  onClick={onDownloadLawyerBrief}
                  title="Generate a 2-3 page Executive Handover Brief PDF for a Duty Lawyer, CLC, or Unbundled Solicitor"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Briefcase className="w-4 h-4 text-blue-900" aria-hidden="true" />
                  <span>Lawyer Handover Brief (PDF)</span>
                </button>
              )}

              {isBlankCase ? (
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="px-3 py-2 text-sm font-medium text-blue-900 hover:text-blue-950 underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Load sample NSW matter
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStartBlank}
                  className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Start blank file
                </button>
              )}
            </div>

            <p className="text-xs text-slate-500 leading-relaxed border-t border-slate-200 pt-4">
              Information &amp; Preparation Notice: Court Buddy provides structured Australian
              procedural information and document organisation stored locally in your browser. It
              does not provide legal advice or replace a qualified Australian legal practitioner.
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col">
          <ResilientImage
            src="/src/assets/images/hero_australian_courtroom_1795150478146.jpg"
            alt="Modern Australian courtroom interior with eucalyptus timber paneling and natural clerestory daylight"
            caption="Fig. 1 — Contemporary Australian hearing room architecture emphasizing open justice and clear procedural order."
            aspectClassName="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[280px]"
          />
        </div>
      </section>

      {/* Full-Width 4-Column Live Workspace Status Strip */}
      <section
        aria-label="Active matter summary"
        className="bg-white border border-slate-200 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Active Jurisdiction &amp; Forum</p>
          <p className="text-base font-semibold text-slate-900 truncate" title={profile.courtTier}>
            {jur.code} · {profile.courtTier.split('(')[0].trim()}
          </p>
          <p className="text-xs text-slate-500 truncate">
            {profile.fileNumber ? `File ${profile.fileNumber}` : 'No file number recorded'}
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Evidence Exhibits Indexed</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {exhibits.length}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {verifiedExhibits} verified · {totalPages} Court Book pages
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Affidavit Paragraphs</p>
          <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {paragraphs.length}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {completedChecklist} of {checklist.length} procedural tasks complete
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">Next Hearing / Mention</p>
          <p className="text-base font-semibold text-slate-900 font-mono tabular-nums">
            {formatAustralianDate(profile.hearingDate)}
          </p>
          <p className={`text-xs font-medium tabular-nums ${hearingUrgency.tone}`}>
            {hearingUrgency.label}
          </p>
        </div>
      </section>

      {/* Countdown to Hearing & Dynamic Checklist Priority Widget */}
      <HearingCountdownWidget
        profile={profile}
        checklist={checklist}
        subpoenas={subpoenas}
        limitationState={limitationState}
        postHearing={postHearing}
        onUpdateHearingDate={onUpdateHearingDate}
        onToggleChecklist={onToggleChecklist}
        onNavigate={(tab) => onNavigate(tab)}
      />

      {/* Live Cross-Workspace Pre-Hearing Readiness Audit */}
      <section
        aria-labelledby="readiness-audit-heading"
        className="bg-white border border-slate-200 rounded-md overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 id="readiness-audit-heading" className="text-lg font-semibold text-slate-900">
              Live Pre-Hearing Readiness Audit
            </h2>
            <p className="text-xs text-slate-500">
              Automatic cross-checks across your Evidence Ledger, Affidavit, Claims, Service Log, Subpoenas, and Court Folder.
            </p>
          </div>
          <p
            className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
              auditClearCount === readinessAudit.length ? 'text-emerald-700' : 'text-amber-800'
            }`}
          >
            {auditClearCount}/{readinessAudit.length} checks clear
          </p>
        </div>

        <ul className="divide-y divide-slate-200">
          {readinessAudit.map((check) => (
            <li
              key={check.id}
              className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                {check.clear ? (
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className="w-4 h-4 text-amber-700 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {check.area}{' '}
                    <span
                      className={`text-xs font-mono font-medium ml-1.5 ${
                        check.clear ? 'text-emerald-700' : 'text-amber-800'
                      }`}
                    >
                      · {check.clear ? 'Clear' : 'Action needed'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed tabular-nums">
                    {check.summary}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(check.targetTab, check.targetOpsTab)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:text-blue-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 rounded px-1 py-0.5 whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer no-print"
              >
                <span>{check.actionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Four-Stage Preparation Architecture */}
      <section aria-labelledby="roadmap-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <h2 id="roadmap-heading" className="text-2xl sm:text-3xl font-semibold text-slate-900">
              Four-Stage Court Preparation Sequence
            </h2>
            <p className="text-sm text-slate-600">
              Complete each stage in order to assemble a paginated, registry-ready case brief.
            </p>
          </div>
          <p className="text-xs text-slate-500 font-mono tabular-nums shrink-0">
            Active Matter: {profile.caseTitle || 'Unassigned New File'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {roadmapStages.map((stage) => (
            <div
              key={stage.tab}
              className="bg-white border border-slate-200 rounded-md p-6 flex flex-col justify-between gap-5 hover:border-slate-300 transition-colors print-avoid-break"
            >
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-lg font-semibold text-slate-900">
                    <span className="font-mono text-sm font-medium text-blue-900 mr-2 tabular-nums">
                      {stage.index}
                    </span>
                    {stage.title}
                  </h3>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{stage.summary}</p>
              </div>

              <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100">
                <span className="text-xs text-slate-500 tabular-nums truncate">{stage.metric}</span>
                <button
                  type="button"
                  onClick={() => onNavigate(stage.tab)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-900 hover:text-blue-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 rounded px-1 py-0.5 whitespace-nowrap shrink-0 cursor-pointer no-print"
                >
                  <span>{stage.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Civic Mandate & Institutional Visual Rest */}
      <section
        aria-labelledby="mandate-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pt-4 border-t border-slate-200"
      >
        <div className="lg:col-span-5 space-y-5">
          <h2 id="mandate-heading" className="text-2xl font-semibold text-slate-900">
            Foundational Principles for Self-Represented Litigants
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Australian courts and tribunals uphold procedural fairness for unrepresented parties,
            while expecting every litigant to observe the same rules of evidence, candour, and
            proportionality as legal practitioners.
          </p>

          <dl className="divide-y divide-slate-200 border-t border-b border-slate-200">
            <div className="py-3.5 space-y-1">
              <dt className="text-sm font-semibold text-slate-900">1. Duty of Candour</dt>
              <dd className="text-sm text-slate-600 leading-relaxed">
                Present complete, accurate dates and documents. Never alter screenshots or omit
                material pages from a contract or correspondence chain.
              </dd>
            </div>
            <div className="py-3.5 space-y-1">
              <dt className="text-sm font-semibold text-slate-900">2. Facts Over Commentary</dt>
              <dd className="text-sm text-slate-600 leading-relaxed">
                Magistrates and Tribunal Members rely on dated primary observations and
                contemporaneous records rather than emotive characterisations.
              </dd>
            </div>
            <div className="py-3.5 space-y-1">
              <dt className="text-sm font-semibold text-slate-900">3. Service &amp; Notice</dt>
              <dd className="text-sm text-slate-600 leading-relaxed">
                The opposing party has a right to see every document you intend to hand up to the
                Bench. Always carry three identical paginated sets on hearing day.
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
          <ResilientImage
            src="/src/assets/images/briefing_legal_desk_1795150477350.jpg"
            alt="Organized Australian court book preparation binder, chronology sheet, and pen on a pale oak desk"
            caption="Fig. 2 — Indexed court book preparation with consecutive pagination and divider tabs."
            aspectClassName="aspect-[4/3]"
          />
          <ResilientImage
            src="/src/assets/images/chambers_courthouse_facade_1795150478187.jpg"
            alt="Contemporary Australian sandstone and glass law courts colonnade in morning light"
            caption="Fig. 3 — Access to justice across State, Territory, and Federal Australian registries."
            aspectClassName="aspect-[4/3]"
          />
        </div>
      </section>
    </div>
  );
}
