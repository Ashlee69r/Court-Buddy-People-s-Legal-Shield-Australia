import { jsPDF } from 'jspdf';
import {
  computeClaimTotalsSummary,
  formatAustralianDate,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  AffidavitParagraph,
  CaseProfile,
  ChecklistItem,
  ClaimCalculationSettings,
  ClaimLineItem,
  CourtDirectionEntry,
  DisbursementEntry,
  EvidenceExhibit,
  LimitationCheckState,
  OpposingContradiction,
  OpposingObjectionEntry,
  OralOutline,
  ServiceFilingEntry,
  SubpoenaRecord,
  WitnessRecord,
} from '../types/legal';
import {
  calculateLimitationDeadline,
  getLimitationRulesForJurisdiction,
} from './australianDeadlines';

export interface ClcIntakeBridgeInput {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  checklist: ChecklistItem[];
  oralOutline: OralOutline;
  claimItems?: ClaimLineItem[];
  claimSettings?: ClaimCalculationSettings;
  witnesses?: WitnessRecord[];
  serviceLog?: ServiceFilingEntry[];
  subpoenas?: SubpoenaRecord[];
  courtDirections?: CourtDirectionEntry[];
  contradictions?: OpposingContradiction[];
  objections?: OpposingObjectionEntry[];
  disbursements?: DisbursementEntry[];
  limitationState?: LimitationCheckState;
  centreName?: string;
  referralNotes?: string;
}

export interface ClassIntakePayload {
  schemaVersion: 'court-buddy-au-clc-intake-v1';
  compatibleSystems: ['CLASS (CLCs Australia)', 'Actionstep', 'Clio', 'LEAP'];
  exportedAtIso: string;
  receivingOrganisation: string;
  conflictCheck: {
    clientFullName: string;
    clientRole: string;
    opposingPartyFullName: string;
    witnessNames: string[];
    courtFileNumber: string;
  };
  matterSummary: {
    caseTitle: string;
    jurisdictionCode: string;
    jurisdictionName: string;
    courtTier: string;
    registryLocation: string;
    matterCategory: string;
    hearingDateIso: string;
    filingDeadlineIso: string;
    ordersSought: string;
  };
  urgencyAndRiskFlags: {
    limitationStatus: string;
    limitationDeadlineIso: string | null;
    daysUntilHearing: number | null;
    overdueDirectionsCount: number;
    familyLawOrSafetyIndicator: boolean;
    s102naCrossExamCheckRequired: boolean;
    needsSubpoenaExhibitsCount: number;
  };
  quantumAud: {
    principalTotal: number;
    interestTotal: number;
    grandTotal: number;
    disbursementsTotal: number;
  };
  evidenceAndReadiness: {
    exhibitCount: number;
    verifiedExhibitCount: number;
    affidavitParagraphCount: number;
    checklistCompleted: number;
    checklistTotal: number;
    serviceLogCount: number;
    subpoenaCount: number;
    objectionCount: number;
    contradictionCount: number;
    keyExhibits: Array<{
      code: string;
      date: string;
      title: string;
      category: string;
      admissibility: string;
      verified: boolean;
    }>;
  };
  intakeNotes: string;
}

function asciiSafe(text: string): string {
  return (text || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function computeDaysUntil(isoDate: string): number | null {
  if (!isoDate) return null;
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function csvEscape(val: string | number | boolean | null | undefined): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Builds a structured CLASS / Actionstep / Clio compatible JSON payload for Australian
 * Community Legal Centres (CLCs), Legal Aid Commissions, and unbundled law firms.
 */
export function buildClassIntakePayload(input: ClcIntakeBridgeInput): ClassIntakePayload {
  const {
    profile,
    exhibits,
    paragraphs,
    checklist,
    claimItems = [],
    claimSettings = { annualInterestRate: 8.35, interestEndDate: '', applyInterest: false },
    witnesses = [],
    serviceLog = [],
    subpoenas = [],
    courtDirections = [],
    contradictions = [],
    objections = [],
    disbursements = [],
    limitationState,
    centreName = 'Community Legal Centre / Legal Aid Intake',
    referralNotes = '',
  } = input;

  const jur = JURISDICTIONS[profile.jurisdiction];
  const claimTotals = computeClaimTotalsSummary(claimItems, claimSettings);
  const disbursementsTotal = disbursements.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);

  let limitationStatus = 'Not Checked';
  let limitationDeadlineIso: string | null = null;
  if (limitationState?.causeId && limitationState?.incidentDate) {
    const rule = getLimitationRulesForJurisdiction(profile.jurisdiction).find(
      (r) => r.id === limitationState.causeId
    );
    const evaluated = rule
      ? calculateLimitationDeadline(limitationState.incidentDate, rule)
      : null;
    if (evaluated) {
      const urgency =
        evaluated.daysRemaining < 0
          ? 'EXPIRED'
          : evaluated.daysRemaining <= 30
            ? 'CRITICAL'
            : evaluated.daysRemaining <= 90
              ? 'UPCOMING'
              : 'WITHIN WINDOW';
      limitationStatus = `${urgency} (${evaluated.daysRemaining}d remaining)`;
      limitationDeadlineIso = evaluated.isWeekendDeadline
        ? evaluated.nextBusinessDayIso
        : evaluated.deadlineIso;
    }
  }

  const overdueDirectionsCount = courtDirections.filter(
    (d) => d.status === 'Overdue / Breach'
  ).length;
  const familyLawOrSafetyIndicator =
    profile.matterCategory === 'Family & Parenting' ||
    profile.matterCategory === 'Personal Safety / Intervention';

  return {
    schemaVersion: 'court-buddy-au-clc-intake-v1',
    compatibleSystems: ['CLASS (CLCs Australia)', 'Actionstep', 'Clio', 'LEAP'],
    exportedAtIso: new Date().toISOString(),
    receivingOrganisation: centreName.trim() || 'Community Legal Centre / Legal Aid Intake',
    conflictCheck: {
      clientFullName: profile.litigantName || '',
      clientRole: profile.litigantRole,
      opposingPartyFullName: profile.opposingParty || '',
      witnessNames: witnesses.map((w) => w.fullName).filter(Boolean),
      courtFileNumber: profile.fileNumber || '',
    },
    matterSummary: {
      caseTitle: profile.caseTitle || '',
      jurisdictionCode: jur.code,
      jurisdictionName: jur.name,
      courtTier: profile.courtTier,
      registryLocation: profile.registryLocation || jur.name,
      matterCategory: profile.matterCategory,
      hearingDateIso: profile.hearingDate || '',
      filingDeadlineIso: profile.filingDeadline || '',
      ordersSought: profile.ordersSought || '',
    },
    urgencyAndRiskFlags: {
      limitationStatus,
      limitationDeadlineIso,
      daysUntilHearing: computeDaysUntil(profile.hearingDate),
      overdueDirectionsCount,
      familyLawOrSafetyIndicator,
      s102naCrossExamCheckRequired: familyLawOrSafetyIndicator,
      needsSubpoenaExhibitsCount: exhibits.filter((e) => e.admissibility === 'Needs Subpoena').length,
    },
    quantumAud: {
      principalTotal: Number(claimTotals.principalTotal.toFixed(2)),
      interestTotal: Number(claimTotals.interestTotal.toFixed(2)),
      grandTotal: Number(claimTotals.grandTotal.toFixed(2)),
      disbursementsTotal: Number(disbursementsTotal.toFixed(2)),
    },
    evidenceAndReadiness: {
      exhibitCount: exhibits.length,
      verifiedExhibitCount: exhibits.filter((e) => e.verified).length,
      affidavitParagraphCount: paragraphs.length,
      checklistCompleted: checklist.filter((c) => c.completed).length,
      checklistTotal: checklist.length,
      serviceLogCount: serviceLog.length,
      subpoenaCount: subpoenas.length,
      objectionCount: objections.length,
      contradictionCount: contradictions.length,
      keyExhibits: exhibits.slice(0, 15).map((ex) => ({
        code: ex.exhibitCode,
        date: ex.date,
        title: ex.title,
        category: ex.category,
        admissibility: ex.admissibility,
        verified: ex.verified,
      })),
    },
    intakeNotes: referralNotes.trim(),
  };
}

/**
 * Generates an RFC 4180 CSV row export ready for Actionstep / Clio / spreadsheet
 * legal practice management intake pipelines.
 */
export function buildPracticeManagementCsv(payload: ClassIntakePayload): string {
  const headers = [
    'Client_Full_Name',
    'Client_Role',
    'Opposing_Party_Conflict_Check',
    'Case_Title',
    'Court_File_Number',
    'Jurisdiction',
    'Court_Tribunal',
    'Registry_Location',
    'Matter_Category',
    'Hearing_Date_ISO',
    'Days_Until_Hearing',
    'Filing_Deadline_ISO',
    'Limitation_Status',
    'Family_Safety_s102NA_Flag',
    'Claim_Total_AUD',
    'Disbursements_AUD',
    'Exhibits_Count',
    'Affidavit_Paragraphs',
    'Subpoenas_Count',
    'Orders_Sought',
    'Receiving_Centre',
    'Intake_Notes',
  ];

  const row = [
    payload.conflictCheck.clientFullName,
    payload.conflictCheck.clientRole,
    payload.conflictCheck.opposingPartyFullName,
    payload.matterSummary.caseTitle,
    payload.conflictCheck.courtFileNumber,
    payload.matterSummary.jurisdictionCode,
    payload.matterSummary.courtTier,
    payload.matterSummary.registryLocation,
    payload.matterSummary.matterCategory,
    payload.matterSummary.hearingDateIso,
    payload.urgencyAndRiskFlags.daysUntilHearing ?? '',
    payload.matterSummary.filingDeadlineIso,
    payload.urgencyAndRiskFlags.limitationStatus,
    payload.urgencyAndRiskFlags.s102naCrossExamCheckRequired ? 'YES' : 'NO',
    payload.quantumAud.grandTotal.toFixed(2),
    payload.quantumAud.disbursementsTotal.toFixed(2),
    payload.evidenceAndReadiness.exhibitCount,
    payload.evidenceAndReadiness.affidavitParagraphCount,
    payload.evidenceAndReadiness.subpoenaCount,
    payload.matterSummary.ordersSought,
    payload.receivingOrganisation,
    payload.intakeNotes,
  ];

  return `${headers.map(csvEscape).join(',')}\r\n${row.map(csvEscape).join(',')}\r\n`;
}

/**
 * Generates a structured 1-to-2 page A4 CLC / Legal Aid Triage Intake Dossier PDF
 * featuring Conflict Check, Urgency Flags, Quantum, and Key Exhibit Manifest.
 */
export function buildClcIntakeDossierPdf(input: ClcIntakeBridgeInput): {
  doc: jsPDF;
  fileName: string;
} {
  const payload = buildClassIntakePayload(input);
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const maxWidth = pageWidth - margin * 2;

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 68, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('CLC / LEGAL AID STRUCTURED INTAKE & CONFLICT-CHECK DOSSIER', margin, 30);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    asciiSafe(
      `Prepared For: ${payload.receivingOrganisation}  |  Jurisdiction: ${payload.matterSummary.jurisdictionCode}  |  Exported: ${formatAustralianDate(payload.exportedAtIso.slice(0, 10))}`
    ),
    margin,
    49
  );

  let y = 86;
  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  // Section 1: Conflict Check Box
  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(217, 119, 6);
  doc.rect(margin, y, maxWidth, 72, 'FD');
  doc.setTextColor(120, 53, 15);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('1. IMMEDIATE CONFLICT-OF-INTEREST SCREENING (CLASS / ACTIONSTEP)', margin + 10, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    asciiSafe(`Client / Seeking Assistance: ${payload.conflictCheck.clientFullName || '[Not Entered]'} (${payload.conflictCheck.clientRole})`),
    margin + 10,
    y + 32
  );
  doc.text(
    asciiSafe(`Opposing Party (Other Side): ${payload.conflictCheck.opposingPartyFullName || '[Not Entered]'}`),
    margin + 10,
    y + 46
  );
  doc.text(
    asciiSafe(
      `Named Witnesses: ${payload.conflictCheck.witnessNames.length > 0 ? payload.conflictCheck.witnessNames.join(', ') : 'None listed'}  |  File No: ${payload.conflictCheck.courtFileNumber || 'TBA'}`
    ),
    margin + 10,
    y + 60
  );

  y += 88;

  // Section 2: Matter Posture & Triage Urgency
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text('2. MATTER POSTURE, TIMELINE & URGENCY TRIAGE', margin, y);
  y += 14;

  const postureRows = [
    `Case Title: ${asciiSafe(payload.matterSummary.caseTitle || 'Untitled Matter')}`,
    `Forum & Registry: ${asciiSafe(payload.matterSummary.courtTier)} — ${asciiSafe(payload.matterSummary.registryLocation)} (${payload.matterSummary.matterCategory})`,
    `Hearing Date: ${payload.matterSummary.hearingDateIso ? formatAustralianDate(payload.matterSummary.hearingDateIso) : 'Not listed'}${payload.urgencyAndRiskFlags.daysUntilHearing !== null ? ` (${payload.urgencyAndRiskFlags.daysUntilHearing} days)` : ''}   |   Filing Deadline: ${payload.matterSummary.filingDeadlineIso ? formatAustralianDate(payload.matterSummary.filingDeadlineIso) : 'Not set'}`,
    `Limitation Check: ${asciiSafe(payload.urgencyAndRiskFlags.limitationStatus)}${payload.urgencyAndRiskFlags.limitationDeadlineIso ? ` (Expires ${formatAustralianDate(payload.urgencyAndRiskFlags.limitationDeadlineIso)})` : ''}`,
    `Safety / FLA s 102NA Cross-Exam Flag: ${payload.urgencyAndRiskFlags.s102naCrossExamCheckRequired ? 'YES — Screen for FASS / s 102NA personal cross-exam ban' : 'Standard civil/tribunal stream'}`,
    `Quantum Summary (AUD): Principal $${payload.quantumAud.principalTotal.toFixed(2)}  |  Interest $${payload.quantumAud.interestTotal.toFixed(2)}  |  Total $${payload.quantumAud.grandTotal.toFixed(2)}  |  Disbursements $${payload.quantumAud.disbursementsTotal.toFixed(2)}`,
    `File Readiness: ${payload.evidenceAndReadiness.exhibitCount} exhibits (${payload.evidenceAndReadiness.verifiedExhibitCount} verified) · ${payload.evidenceAndReadiness.affidavitParagraphCount} affidavit paras · ${payload.evidenceAndReadiness.subpoenaCount} subpoenas · ${payload.evidenceAndReadiness.checklistCompleted}/${payload.evidenceAndReadiness.checklistTotal} tasks done`,
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  for (const line of postureRows) {
    const wrapped = doc.splitTextToSize(line, maxWidth);
    ensureSpace(wrapped.length * 12 + 4);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 12 + 2;
  }

  y += 8;

  // Section 3: Orders Sought & Client Referral Notes
  ensureSpace(64);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text('3. ORDERS SOUGHT & SPECIFIC SOLICITOR TRIAGE QUESTIONS', margin, y);
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  const ordersText = doc.splitTextToSize(
    `Orders Sought: ${asciiSafe(payload.matterSummary.ordersSought || 'Not specified')}`,
    maxWidth
  );
  doc.text(ordersText, margin, y);
  y += ordersText.length * 12 + 6;

  if (payload.intakeNotes) {
    const noteLines = doc.splitTextToSize(`Client / Intake Notes: ${asciiSafe(payload.intakeNotes)}`, maxWidth);
    ensureSpace(noteLines.length * 12 + 8);
    doc.text(noteLines, margin, y);
    y += noteLines.length * 12 + 8;
  }

  // Section 4: Key Exhibits Table
  ensureSpace(44);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text('4. INDEXED KEY EXHIBITS (EVIDENCE LEDGER SNAPSHOT)', margin, y);
  y += 14;

  if (payload.evidenceAndReadiness.keyExhibits.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('No exhibits logged in Evidence Ledger yet.', margin, y);
  } else {
    for (const ex of payload.evidenceAndReadiness.keyExhibits) {
      const line = `[${ex.code}] ${ex.date || 'Undated'} — ${asciiSafe(ex.title)} (${ex.category} · ${ex.admissibility}${ex.verified ? ' · Verified' : ''})`;
      const wrapped = doc.splitTextToSize(line, maxWidth - 10);
      ensureSpace(wrapped.length * 11 + 6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text(wrapped, margin + 6, y);
      y += wrapped.length * 11 + 3;
    }
  }

  // Footers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 34, pageWidth - margin, pageHeight - 34);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Court Buddy Australia (100% Local / Zero AI) — CLC & Legal Aid Intake Bridge Dossier (CLASS/Actionstep/Clio Ready)',
      margin,
      pageHeight - 20
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 20, { align: 'right' });
  }

  const slug = (payload.matterSummary.caseTitle || 'intake')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);

  return {
    doc,
    fileName: `clc-intake-dossier-${slug || 'matter'}.pdf`,
  };
}

export function downloadClcIntakeDossierPdf(input: ClcIntakeBridgeInput) {
  const { doc, fileName } = buildClcIntakeDossierPdf(input);
  doc.save(fileName);
}
