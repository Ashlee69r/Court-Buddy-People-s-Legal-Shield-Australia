import { jsPDF } from 'jspdf';
import {
  calculateDaysUntil,
  computeClaimTotalsSummary,
  computeCourtBookPageRanges,
  formatAudCurrency,
  formatAustralianDate,
  getCourtTierJurisdictionInfo,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  AffidavitParagraph,
  CaseProfile,
  ClaimCalculationSettings,
  ClaimLineItem,
  CourtDirectionEntry,
  EvidenceExhibit,
  LimitationCheckState,
  OpposingContradiction,
  OpposingObjectionEntry,
  OralOutline,
  ServiceFilingEntry,
  SubmissionPoint,
  SubpoenaRecord,
} from '../types/legal';
import {
  calculateLimitationDeadline,
  getLimitationRulesForJurisdiction,
} from './australianDeadlines';
import {
  formatCoBrandingMastheadLine,
  InstitutionalBrandingProfile,
  loadInstitutionalBranding,
} from './clcBranding';

export interface DutyMentionAnchorExhibit {
  code: string;
  dateFormatted: string;
  title: string;
  pageRange: string;
  admissibility: string;
  verified: boolean;
}

export interface DutyMentionRiskFlag {
  severity: 'urgent' | 'caution';
  label: string;
  detail: string;
}

export interface DutyMentionCardData {
  generatedDateLabel: string;
  jurisdictionCode: string;
  jurisdictionName: string;
  forumShort: string;
  forumFull: string;
  registry: string;
  fileNumber: string;
  caseTitle: string;
  matterCategory: string;
  litigantName: string;
  litigantRole: string;
  opposingParty: string;
  hearingDateLabel: string;
  sittingTimeLabel: string;
  daysUntilHearing: number | null;
  filingDeadlineLabel: string;
  legalAidPhone: string;
  evidenceAct: string;
  proceduralRules: string;
  claimTotalFormatted: string;
  claimPrincipalFormatted: string;
  claimInterestFormatted: string;
  hasMonetaryClaim: boolean;
  forumCapLabel: string;
  exceedsForumCap: boolean;
  exhibitCount: number;
  verifiedExhibitCount: number;
  totalCourtBookPages: number;
  paragraphCount: number;
  objectionCount: number;
  contradictionCount: number;
  submissionCount: number;
  pendingDirectionCount: number;
  overdueDirectionCount: number;
  ninetySecondSummary: string;
  ordersSoughtToday: string;
  anchorExhibits: DutyMentionAnchorExhibit[];
  riskFlags: DutyMentionRiskFlag[];
  dutyCounselQuestions: string[];
  coBrandingLine: string | null;
}

function sanitizePdfText(input: string): string {
  return (input || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, '|')
    .replace(/\u2022/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '');
}

export function buildDutyMentionCardData(params: {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  oralOutline: OralOutline;
  claimItems?: ClaimLineItem[];
  claimSettings?: ClaimCalculationSettings;
  serviceLog?: ServiceFilingEntry[];
  subpoenas?: SubpoenaRecord[];
  contradictions?: OpposingContradiction[];
  objections?: OpposingObjectionEntry[];
  submissionPoints?: SubmissionPoint[];
  courtDirections?: CourtDirectionEntry[];
  limitationState?: LimitationCheckState;
  mentionObjectiveNote?: string;
  sittingTimeLabel?: string;
  institutionalBranding?: InstitutionalBrandingProfile | null;
}): DutyMentionCardData {
  const {
    profile,
    exhibits,
    paragraphs,
    oralOutline,
    claimItems = [],
    claimSettings,
    serviceLog = [],
    subpoenas = [],
    contradictions = [],
    objections = [],
    submissionPoints = [],
    courtDirections = [],
    limitationState,
    mentionObjectiveNote = '',
    sittingTimeLabel = '09:30 AM',
    institutionalBranding,
  } = params;

  const coBrandingLine = formatCoBrandingMastheadLine(
    institutionalBranding !== undefined ? institutionalBranding : loadInstitutionalBranding()
  );

  const jur = JURISDICTIONS[profile.jurisdiction];
  const forumShort = profile.courtTier.split('(')[0].trim();
  const forumInfo = getCourtTierJurisdictionInfo(profile.jurisdiction, profile.courtTier);
  const claimTotals = computeClaimTotalsSummary(claimItems, claimSettings, profile.hearingDate);
  const pageRangeMap = computeCourtBookPageRanges(exhibits);
  const daysUntilHearing = calculateDaysUntil(profile.hearingDate);

  const hasMonetaryClaim = claimItems.length > 0 && claimTotals.grandTotal > 0;
  const exceedsForumCap =
    forumInfo.capAud !== null && hasMonetaryClaim && claimTotals.grandTotal > forumInfo.capAud;

  const totalCourtBookPages = exhibits.reduce((sum, ex) => sum + ex.pageCount, 0);
  const verifiedExhibitCount = exhibits.filter((ex) => ex.verified).length;

  const overdueDirections = courtDirections.filter((d) => {
    if (d.status === 'Completed') return false;
    if (d.status === 'Overdue / Breach') return true;
    const days = calculateDaysUntil(d.dueDate);
    return days !== null && days < 0;
  });
  const pendingDirections = courtDirections.filter((d) => d.status !== 'Completed');

  const sortedExhibits = [...exhibits].sort((a, b) => a.date.localeCompare(b.date));
  const anchorExhibits: DutyMentionAnchorExhibit[] = sortedExhibits.slice(0, 6).map((ex) => ({
    code: ex.exhibitCode,
    dateFormatted: formatAustralianDate(ex.date),
    title: ex.title,
    pageRange: pageRangeMap.get(ex.exhibitCode.toUpperCase()) || `${ex.pageCount}p`,
    admissibility: ex.admissibility,
    verified: ex.verified,
  }));

  // Build crisp 90-second factual posture summary
  const summarySource =
    (oralOutline?.openingStatement || '').trim() ||
    (oralOutline?.keyIssues || '').trim() ||
    paragraphs
      .slice(0, 2)
      .map((p) => (p.heading ? `${p.heading}: ${p.body}` : p.body))
      .join(' ')
      .trim() ||
    `${profile.matterCategory} proceeding between ${profile.litigantName || profile.litigantRole} and ${
      profile.opposingParty || 'Opposing Party'
    } in ${forumShort} (${jur.code}).`;

  const ninetySecondSummary =
    summarySource.length > 360 ? `${summarySource.slice(0, 357).trimEnd()}...` : summarySource;

  const baseOrders =
    (oralOutline?.closingOrders || '').trim() ||
    (profile.ordersSought || '').trim() ||
    'Directions timetable / leave to rely on indexed affidavit and paginated Court Book.';
  const trimmedObjective = mentionObjectiveNote.trim();
  const ordersSoughtToday = trimmedObjective
    ? `Morning Mention Priority: ${trimmedObjective}. ${baseOrders}`
    : baseOrders;

  // Build live risk flags for rapid morning-mention triage
  const riskFlags: DutyMentionRiskFlag[] = [];

  if (exceedsForumCap && forumInfo.capAud !== null) {
    riskFlags.push({
      severity: 'urgent',
      label: 'Forum Monetary Cap Exceeded',
      detail: `Claim (${formatAudCurrency(claimTotals.grandTotal)}) exceeds indicative ${forumShort} cap (${formatAudCurrency(
        forumInfo.capAud
      )}). Confirm abandonment of excess or transfer.`,
    });
  }

  if (overdueDirections.length > 0) {
    riskFlags.push({
      severity: 'urgent',
      label: `${overdueDirections.length} Overdue Court Direction${overdueDirections.length === 1 ? '' : 's'}`,
      detail: `Overdue order(s) require explanation and oral application for short extension at mention.`,
    });
  }

  if (limitationState?.incidentDate) {
    const rules = getLimitationRulesForJurisdiction(profile.jurisdiction);
    const activeRule = rules.find((r) => r.id === limitationState.causeId) ?? rules[0];
    const calc = activeRule ? calculateLimitationDeadline(limitationState.incidentDate, activeRule) : null;
    if (calc && calc.daysRemaining <= 30) {
      riskFlags.push({
        severity: 'urgent',
        label: calc.daysRemaining < 0 ? 'Limitation Period Potentially Expired' : 'Imminent Statutory Limitation',
        detail:
          calc.daysRemaining < 0
            ? `Indicative deadline passed ${Math.abs(calc.daysRemaining)} days ago (${formatAustralianDate(calc.deadlineIso)}).`
            : `${calc.daysRemaining} days until indicative expiry (${formatAustralianDate(calc.deadlineIso)}).`,
      });
    }
  }

  if (profile.matterCategory === 'Family & Parenting') {
    riskFlags.push({
      severity: 'urgent',
      label: 'Family Law Act Part XIVB / s 114Q',
      detail: 'Strict statutory non-publication applies to all identifying details of parties and children.',
    });
  }

  const missingServiceProof = serviceLog.filter((s) => !s.proofHeld).length;
  if (missingServiceProof > 0) {
    riskFlags.push({
      severity: 'caution',
      label: 'Proof of Service Gap',
      detail: `${missingServiceProof} logged filing/service event${missingServiceProof === 1 ? '' : 's'} missing saved receipt or affidavit of service.`,
    });
  }

  const unverifiedCount = exhibits.length - verifiedExhibitCount;
  if (unverifiedCount > 0) {
    riskFlags.push({
      severity: 'caution',
      label: 'Unverified Exhibits',
      detail: `${unverifiedCount} of ${exhibits.length} exhibits still require verification against originals or certified copies.`,
    });
  }

  const pendingSubpoenas = subpoenas.filter((s) => s.status !== 'Produced / Complied').length;
  if (pendingSubpoenas > 0) {
    riskFlags.push({
      severity: 'caution',
      label: 'Outstanding Subpoenas',
      detail: `${pendingSubpoenas} subpoena${pendingSubpoenas === 1 ? '' : 's'} awaiting return/production before final hearing.`,
    });
  }

  const hasCompulsoryProcessDocs =
    subpoenas.length > 0 || exhibits.some((ex) => ex.admissibility === 'Needs Subpoena');
  if (hasCompulsoryProcessDocs) {
    riskFlags.push({
      severity: 'caution',
      label: 'Harman Implied Undertaking (Hearne v Street)',
      detail:
        'Subpoenaed or discovered documents may ONLY be used for this proceeding. Collateral disclosure without Court leave is contempt of court.',
    });
  }

  // Auto-tailor 3 crisp morning-mention questions for the Duty Lawyer / Legal Aid Barrister
  const dutyCounselQuestions: string[] = [];
  if (profile.matterCategory === 'Family & Parenting') {
    dutyCounselQuestions.push(
      'Is Family Advocacy & Support Service (FASS) duty assistance available today, and is my s 60I FDR certificate or urgency exemption in order?'
    );
  }
  if (exceedsForumCap) {
    dutyCounselQuestions.push(
      `Should I formally abandon excess above ${formatAudCurrency(forumInfo.capAud ?? 0)} to stay in ${forumShort}, or seek transfer to a higher court tier?`
    );
  }
  if (overdueDirections.length > 0 || pendingDirections.length > 0) {
    dutyCounselQuestions.push(
      `What short-form consent timetable or extension order should I propose at today's mention to regularise compliance without adverse costs?`
    );
  }
  if (objections.length > 0) {
    dutyCounselQuestions.push(
      `Should I hand up my ${objections.length}-item Evidentiary Objections Schedule now or press these ${jur.evidenceAct} objections at the contested hearing?`
    );
  }
  if (dutyCounselQuestions.length < 3) {
    dutyCounselQuestions.push(
      `Are the orders sought today properly framed within ${forumShort}'s statutory jurisdiction and costs regime?`
    );
  }
  if (dutyCounselQuestions.length < 3) {
    dutyCounselQuestions.push(
      `Is any missing documentary foundation, subpoena return, or proof of service likely to risk an adjournment or adverse costs order?`
    );
  }
  if (dutyCounselQuestions.length < 3) {
    dutyCounselQuestions.push(
      `Would a without-prejudice settlement discussion or formal Calderbank offer improve my costs protection before final hearing?`
    );
  }

  return {
    generatedDateLabel: formatAustralianDate(new Date().toISOString().slice(0, 10)),
    jurisdictionCode: jur.code,
    jurisdictionName: jur.name,
    forumShort,
    forumFull: profile.courtTier,
    registry: profile.registryLocation || jur.name,
    fileNumber: profile.fileNumber || 'Pending / Not Assigned',
    caseTitle: profile.caseTitle || 'Untitled Matter',
    matterCategory: profile.matterCategory,
    litigantName: profile.litigantName || '[Self-Represented Litigant]',
    litigantRole: profile.litigantRole,
    opposingParty: profile.opposingParty || '[Opposing Party]',
    hearingDateLabel: profile.hearingDate ? formatAustralianDate(profile.hearingDate) : 'Not Scheduled',
    sittingTimeLabel: sittingTimeLabel.trim() || '09:30 AM',
    daysUntilHearing,
    filingDeadlineLabel: profile.filingDeadline
      ? formatAustralianDate(profile.filingDeadline)
      : 'Not Recorded',
    legalAidPhone: jur.legalAidPhone,
    evidenceAct: jur.evidenceAct,
    proceduralRules: jur.proceduralRules,
    claimTotalFormatted: hasMonetaryClaim ? formatAudCurrency(claimTotals.grandTotal) : 'Non-monetary / TBD',
    claimPrincipalFormatted: formatAudCurrency(claimTotals.principalTotal),
    claimInterestFormatted: formatAudCurrency(claimTotals.interestTotal),
    hasMonetaryClaim,
    forumCapLabel: forumInfo.capLabel,
    exceedsForumCap,
    exhibitCount: exhibits.length,
    verifiedExhibitCount,
    totalCourtBookPages,
    paragraphCount: paragraphs.length,
    objectionCount: objections.length,
    contradictionCount: contradictions.length,
    submissionCount: submissionPoints.length,
    pendingDirectionCount: pendingDirections.length,
    overdueDirectionCount: overdueDirections.length,
    ninetySecondSummary,
    ordersSoughtToday,
    anchorExhibits,
    riskFlags,
    dutyCounselQuestions: dutyCounselQuestions.slice(0, 3),
    coBrandingLine,
  };
}

export function formatDutyMentionPlainText(data: DutyMentionCardData): string {
  const lines: string[] = [
    '================================================================================',
    'MORNING MENTION — DUTY LAWYER & LEGAL AID BARRISTER EXECUTIVE SUMMARY CARD',
    ...(data.coBrandingLine ? [`HOST SERVICE         : ${data.coBrandingLine}`] : []),
    '================================================================================',
    `Jurisdiction / Forum : ${data.jurisdictionCode} — ${data.forumShort} (${data.registry})`,
    `File Number          : ${data.fileNumber}`,
    `Matter               : ${data.caseTitle}`,
    `Category             : ${data.matterCategory}`,
    `Self-Rep Party       : ${data.litigantName} (${data.litigantRole})`,
    `Opposing Party       : ${data.opposingParty} [Duty Lawyer conflict check]`,
    `Scheduled Sitting    : ${data.hearingDateLabel} at ${data.sittingTimeLabel}${
      data.daysUntilHearing !== null ? ` (${data.daysUntilHearing >= 0 ? `${data.daysUntilHearing}d remaining` : `${Math.abs(data.daysUntilHearing)}d elapsed`})` : ''
    }`,
    `Filing Deadline      : ${data.filingDeadlineLabel}`,
    `Quantified Claim     : ${data.claimTotalFormatted}${
      data.hasMonetaryClaim ? ` (Principal ${data.claimPrincipalFormatted} + Interest ${data.claimInterestFormatted})` : ''
    }`,
    `File Readiness       : ${data.exhibitCount} Exhibits (${data.totalCourtBookPages}p) | ${data.paragraphCount} Affidavit Paras | ${data.objectionCount} Objections | ${data.contradictionCount} Contradictions`,
    `Governing Law        : ${data.evidenceAct} | ${data.proceduralRules}`,
    '',
    '1. 90-SECOND CASE POSTURE',
    data.ninetySecondSummary,
    '',
    '2. ORDERS SOUGHT AT THIS MENTION',
    data.ordersSoughtToday,
    '',
    '3. IMMEDIATE RISK & PROCEDURAL FLAGS',
    ...(data.riskFlags.length === 0
      ? ['  - No urgent cap, limitation, or overdue direction flags detected.']
      : data.riskFlags.map((f) => `  - [${f.severity.toUpperCase()}] ${f.label}: ${f.detail}`)),
    '',
    '4. KEY ANCHOR EXHIBITS (COURT BOOK PINPOINTS)',
    ...(data.anchorExhibits.length === 0
      ? ['  - No exhibits indexed yet.']
      : data.anchorExhibits.map(
          (ex) => `  - ${ex.code} (${ex.pageRange}) | ${ex.dateFormatted} | ${ex.title} [${ex.admissibility}]`
        )),
    '',
    '5. TARGETED QUESTIONS FOR DUTY COUNSEL',
    ...data.dutyCounselQuestions.map((q, idx) => `  ${idx + 1}. ${q}`),
    '',
    `Legal Aid Helpline (${data.jurisdictionCode}): ${data.legalAidPhone} | Generated locally: ${data.generatedDateLabel}`,
  ];
  return lines.join('\n');
}

export function downloadDutyMentionCardPdf(data: DutyMentionCardData): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const marginL = 16;
  const contentW = 210 - marginL * 2; // 178mm
  let y = 14;

  // Institutional Masthead Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(marginL, y, contentW, 21, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    sanitizePdfText(
      data.coBrandingLine
        ? `${data.coBrandingLine.toUpperCase()}  |  ${data.jurisdictionCode}`
        : `MORNING MENTION EXECUTIVE SUMMARY CARD  |  ${data.jurisdictionName.toUpperCase()} (${data.jurisdictionCode})`
    ).slice(0, 102),
    marginL + 4,
    y + 6
  );

  doc.setFont('times', 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(255, 255, 255);
  doc.text('DUTY LAWYER & LEGAL AID BARRISTER BRIEF', marginL + 4, y + 13);

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(203, 213, 225);
  doc.text(
    sanitizePdfText(
      `FILE: ${data.fileNumber}  |  FORUM: ${data.forumShort}  |  SITTING: ${data.hearingDateLabel} ${data.sittingTimeLabel}  |  LEGAL AID: ${data.legalAidPhone}`
    ).slice(0, 108),
    marginL + 4,
    y + 18.2
  );
  y += 24;

  // 4-Column Snapshot KPI Strip
  const kpiW = contentW / 4;
  const kpis: Array<{ label: string; value: string; sub: string }> = [
    {
      label: 'QUANTIFIED CLAIM',
      value: data.claimTotalFormatted,
      sub: data.exceedsForumCap ? 'EXCEEDS FORUM CAP' : 'Within forum tier',
    },
    {
      label: 'COURT BOOK',
      value: `${data.exhibitCount} Exhibits`,
      sub: `${data.totalCourtBookPages} pages (${data.verifiedExhibitCount} verified)`,
    },
    {
      label: 'SWORN EVIDENCE',
      value: `${data.paragraphCount} Paras`,
      sub: `${data.objectionCount} obj | ${data.contradictionCount} contr.`,
    },
    {
      label: 'RISK FLAGS',
      value: `${data.riskFlags.length} Active`,
      sub:
        data.overdueDirectionCount > 0
          ? `${data.overdueDirectionCount} overdue order(s)`
          : `${data.pendingDirectionCount} pending order(s)`,
    },
  ];

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.rect(marginL, y, contentW, 15.5, 'FD');
  kpis.forEach((kpi, idx) => {
    const x = marginL + idx * kpiW;
    if (idx > 0) doc.line(x, y, x, y + 15.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(kpi.label), x + 2.5, y + 4.2);

    doc.setFont('courier', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(kpi.value).slice(0, 20), x + 2.5, y + 9.4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(71, 85, 105);
    doc.text(sanitizePdfText(kpi.sub).slice(0, 26), x + 2.5, y + 13.4);
  });
  y += 19.5;

  // Matter Docket 2-Column Table
  const colMid = marginL + contentW / 2;
  const docketLeft: Array<[string, string]> = [
    ['Matter Title', data.caseTitle],
    ['Instructing SRL', `${data.litigantName} (${data.litigantRole})`],
    ['Opposing Party', data.opposingParty],
  ];
  const docketRight: Array<[string, string]> = [
    ['Registry / Category', `${data.registry} | ${data.matterCategory}`],
    ['Filing Deadline', data.filingDeadlineLabel],
    ['Governing Statute', data.evidenceAct],
  ];

  doc.setDrawColor(226, 232, 240);
  doc.rect(marginL, y, contentW, 19);
  doc.line(colMid, y, colMid, y + 19);

  docketLeft.forEach(([k, v], i) => {
    const rowY = y + 4.8 + i * 5.6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${k}:`, marginL + 2.5, rowY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(v).slice(0, 36), marginL + 26, rowY);
  });

  docketRight.forEach(([k, v], i) => {
    const rowY = y + 4.8 + i * 5.6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${k}:`, colMid + 2.5, rowY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(v).slice(0, 34), colMid + 29, rowY);
  });
  y += 23;

  const drawHeading = (label: string) => {
    doc.setFillColor(241, 245, 249);
    doc.rect(marginL, y, contentW, 5.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 58, 138);
    doc.text(sanitizePdfText(label), marginL + 2.5, y + 4.1);
    y += 8.2;
  };

  // 1. 90-Second Case Posture
  drawHeading('1. 90-SECOND CASE POSTURE & FACTUAL SUMMARY');
  doc.setFont('times', 'normal');
  doc.setFontSize(9.8);
  doc.setTextColor(15, 23, 42);
  const postureLines = doc.splitTextToSize(sanitizePdfText(data.ninetySecondSummary), contentW) as string[];
  doc.text(postureLines.slice(0, 5), marginL, y, { lineHeightFactor: 1.35 });
  y += Math.min(postureLines.length, 5) * 4.5 + 3.5;

  // 2. Orders Sought at Today's Mention
  drawHeading('2. ORDERS SOUGHT AT THIS MENTION');
  doc.setFont('times', 'normal');
  doc.setFontSize(9.8);
  doc.setTextColor(15, 23, 42);
  const orderLines = doc.splitTextToSize(sanitizePdfText(data.ordersSoughtToday), contentW) as string[];
  doc.text(orderLines.slice(0, 4), marginL, y, { lineHeightFactor: 1.35 });
  y += Math.min(orderLines.length, 4) * 4.5 + 3.5;

  // 3. Immediate Risk & Procedural Flags
  drawHeading('3. IMMEDIATE PROCEDURAL & STATUTORY RISK FLAGS');
  if (data.riskFlags.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(21, 128, 61);
    doc.text('No urgent monetary cap, limitation, or overdue timetable flags detected.', marginL + 1, y);
    y += 6;
  } else {
    data.riskFlags.slice(0, 4).forEach((flag) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(flag.severity === 'urgent' ? 185 : 146, flag.severity === 'urgent' ? 28 : 64, flag.severity === 'urgent' ? 28 : 14);
      const line = sanitizePdfText(`[${flag.severity.toUpperCase()}] ${flag.label}: ${flag.detail}`);
      const wrapped = doc.splitTextToSize(line, contentW - 2) as string[];
      doc.text(wrapped.slice(0, 2), marginL + 1, y);
      y += Math.min(wrapped.length, 2) * 4 + 1.5;
    });
    y += 2;
  }

  // 4. Key Anchor Exhibits (Court Book Pinpoints)
  drawHeading(`4. KEY ANCHOR EXHIBITS (TOP ${Math.min(data.anchorExhibits.length, 6)} OF ${data.exhibitCount} IN COURT BOOK)`);
  if (data.anchorExhibits.length === 0) {
    doc.setFont('times', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('No exhibits indexed yet.', marginL + 1, y);
    y += 6;
  } else {
    data.anchorExhibits.slice(0, 6).forEach((ex) => {
      doc.setFont('courier', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 58, 138);
      doc.text(sanitizePdfText(`${ex.code} (${ex.pageRange})`).slice(0, 20), marginL + 1, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(sanitizePdfText(ex.dateFormatted), marginL + 36, y);

      doc.setTextColor(15, 23, 42);
      doc.text(sanitizePdfText(ex.title).slice(0, 54), marginL + 58, y);

      doc.setFont('courier', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(100, 116, 139);
      doc.text(sanitizePdfText(ex.verified ? 'Verified' : 'Unverified'), marginL + contentW, y, {
        align: 'right',
      });
      y += 4.6;
    });
    y += 2.5;
  }

  // 5. Targeted Questions for Duty Lawyer / Legal Aid Barrister
  drawHeading('5. PRIORITY QUESTIONS FOR DUTY LAWYER / LEGAL AID BARRISTER');
  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  data.dutyCounselQuestions.forEach((q, idx) => {
    const qLines = doc.splitTextToSize(sanitizePdfText(`${idx + 1}. ${q}`), contentW - 2) as string[];
    doc.text(qLines.slice(0, 2), marginL + 1, y, { lineHeightFactor: 1.3 });
    y += Math.min(qLines.length, 2) * 4.2 + 1.8;
  });

  // Bottom Footer Line
  doc.setDrawColor(203, 213, 225);
  doc.line(marginL, 283, marginL + contentW, 283);
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(
    sanitizePdfText(
      `COURT BUDDY AUSTRALIA  |  1-PAGE MORNING MENTION DUTY CARD  |  PREPARED ${data.generatedDateLabel}  |  CONFIDENTIAL FOR LEGAL ADVICE`
    ),
    marginL,
    287.5
  );

  const slug = (data.fileNumber || data.caseTitle || 'mention')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40);
  doc.save(`morning-mention-duty-card-${slug || 'matter'}.pdf`);
}
