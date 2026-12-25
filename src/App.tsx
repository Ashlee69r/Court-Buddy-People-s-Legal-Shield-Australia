/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AffidavitBuilder } from './components/AffidavitBuilder';
import { CaseIntake } from './components/CaseIntake';
import { ChronologyView } from './components/ChronologyView';
import { CourtroomProtocol } from './components/CourtroomProtocol';
import { EvidenceLedger } from './components/EvidenceLedger';
import { ExportPackModal } from './components/ExportPackModal';
import { GlobalCaseSearch, SearchJumpTarget } from './components/GlobalCaseSearch';
import { HearingRoomConsoleModal } from './components/HearingRoomConsoleModal';
import { MatterSwitcherBar } from './components/MatterSwitcherBar';
import { MatterTriageWizardModal, TriageWizardResult } from './components/MatterTriageWizardModal';
import { MissionBriefing } from './components/MissionBriefing';
import { OfflineIndicator } from './components/OfflineIndicator';
import { CORE_CASE_DOCUMENT_IDS } from './components/PackingChecklistSection';
import { PrivacyLockOverlay } from './components/PrivacyLockOverlay';
import {
  BLANK_CASE_PROFILE,
  JURISDICTIONS,
  SAMPLE_AFFIDAVIT_PARAGRAPHS,
  SAMPLE_CASE_PROFILE,
  SAMPLE_CHECKLIST,
  SAMPLE_CLAIM_ITEMS,
  SAMPLE_CLAIM_SETTINGS,
  SAMPLE_EXHIBITS,
  SAMPLE_ORAL_OUTLINE,
  SAMPLE_SERVICE_LOG,
  SAMPLE_SUBPOENAS,
  SAMPLE_WITNESS_QUESTIONS,
  SAMPLE_WITNESS_STATEMENTS,
  SAMPLE_WITNESSES,
} from './data/australianLegalData';
import { INTERLOCUTORY_TEMPLATES } from './data/australianLegalReference';
import { deleteExhibitFile } from './utils/evidenceFileVault';
import {
  AffidavitParagraph,
  AffidavitSnapshot,
  CaseIntakeOpsTab,
  CaseProfile,
  ChecklistItem,
  ClaimCalculationSettings,
  ClaimLineItem,
  ConsentOrdersDraft,
  CourtDirectionEntry,
  CourtPackingState,
  CustomScottIssue,
  DisbursementEntry,
  DiscoveryDocumentEntry,
  EvidenceExhibit,
  FeeWaiverProfile,
  HearingDayNote,
  InterlocutoryDraft,
  LimitationCheckState,
  NoticeToProduceRequest,
  OpposingContradiction,
  OpposingObjectionEntry,
  OralOutline,
  PostHearingRecord,
  PreActionNoticeDraft,
  ProofMatrixState,
  RecordingExcerptEntry,
  ScottScheduleResponse,
  ServiceFilingEntry,
  SettlementOfferDraft,
  SubmissionPoint,
  SubpoenaRecord,
  WitnessQuestion,
  WitnessRecord,
  WitnessStatement,
  WorkspaceTab,
} from './types/legal';
import { useWorkspaceAutoSave } from './hooks/useWorkspaceAutoSave';
import { downloadLawyerHandoverBriefPdf } from './utils/filingPdfs';
import {
  createMatterId,
  loadInitialMattersVault,
  MATTERS_VAULT_BACKUP_KEY,
  MATTERS_VAULT_KEY,
  MattersVault,
} from './utils/matterVault';

interface StoredWorkspace {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  affidavitHistory: AffidavitSnapshot[];
  checklist: ChecklistItem[];
  oralOutline: OralOutline;
  witnesses: WitnessRecord[];
  witnessStatements: WitnessStatement[];
  witnessQuestions: WitnessQuestion[];
  claimItems: ClaimLineItem[];
  claimSettings: ClaimCalculationSettings;
  serviceLog: ServiceFilingEntry[];
  subpoenas: SubpoenaRecord[];
  carryChecklistIds: string[];
  packingState: CourtPackingState;
  scottResponses: Record<string, ScottScheduleResponse>;
  customScottIssues: CustomScottIssue[];
  settlementDraft: SettlementOfferDraft;
  limitationState: LimitationCheckState;
  feeWaiver: FeeWaiverProfile;
  hearingNotes: HearingDayNote[];
  postHearing: PostHearingRecord;
  preActionDraft: PreActionNoticeDraft;
  submissionPoints: SubmissionPoint[];
  consentOrdersDraft: ConsentOrdersDraft;
  proofMatrix: ProofMatrixState;
  recordingExcerpts: RecordingExcerptEntry[];
  contradictions: OpposingContradiction[];
  discoveryEntries: DiscoveryDocumentEntry[];
  noticeRequests: NoticeToProduceRequest[];
  interlocutoryDraft: InterlocutoryDraft;
  disbursements: DisbursementEntry[];
  courtDirections: CourtDirectionEntry[];
  objections: OpposingObjectionEntry[];
}

function buildDefaultPackingState(
  exhibits: EvidenceExhibit[],
  witnessStatements: WitnessStatement[]
): CourtPackingState {
  return {
    selectedDocIds: [
      ...CORE_CASE_DOCUMENT_IDS,
      ...witnessStatements.map((s) => `doc-wstmt-${s.id}`),
    ],
    selectedExhibitIds: exhibits.map((ex) => ex.id),
    packedItemIds: [],
    copySets: 3,
    customItems: [],
  };
}

function buildDefaultSettlementDraft(proposedAmount = 0): SettlementOfferDraft {
  return {
    offerKind: 'Calderbank Offer (Without Prejudice Save as to Costs)',
    offerDate: new Date().toISOString().slice(0, 10),
    proposedAmount,
    openDays: 14,
    paymentDays: 14,
    includeMutualRelease: true,
    eachPartyOwnCosts: true,
    keyReasons: '',
    nonMonetaryTerms: '',
  };
}

const DEFAULT_FEE_WAIVER: FeeWaiverProfile = {
  pathway: 'concession',
  concessionCardType: 'Centrelink Health Care Card',
  fortnightlyNetIncome: 0,
  fortnightlyHousingCost: 0,
  fortnightlyLivingExpenses: 0,
  liquidSavings: 0,
  dependantsCount: 0,
  hardshipNotes: '',
};

const DEFAULT_POST_HEARING: PostHearingRecord = {
  outcome: 'Pending Hearing',
  judgmentDate: '',
  amountAwarded: 0,
  paymentDueDate: '',
  amountReceived: 0,
  enforcementStep: 'Not Needed / Paid in Full',
  ordersSummary: '',
  appealNotes: '',
};

const DEFAULT_LIMITATION_STATE: LimitationCheckState = {
  causeId: 'tenancy-breach',
  incidentDate: '',
  notes: '',
};

function buildDefaultPreActionDraft(): PreActionNoticeDraft {
  return {
    noticeKind: 'Formal Letter of Demand',
    noticeDate: new Date().toISOString().slice(0, 10),
    responseDays: 14,
    breachSummary: '',
    remedyRequested: '',
    includeClaimBreakdown: true,
    includeGenuineStepsClause: true,
    paymentDetails: '',
  };
}

function buildDefaultConsentOrdersDraft(): ConsentOrdersDraft {
  return {
    documentTitle: 'Short Minutes of Order',
    paymentScheduleNote: '',
    includeDefaultClause: true,
    includeNoCostsClause: true,
    includeConfidentialityClause: false,
    orders: [
      {
        id: 'ord-1',
        orderText: 'The Respondent is to pay the Applicant the agreed sum within 14 days of these Orders.',
      },
    ],
  };
}

function buildDefaultProofMatrix(causeId = 'contract-unpaid-debt'): ProofMatrixState {
  return {
    causeId,
    elementLinks: {},
  };
}

function buildDefaultInterlocutoryDraft(): InterlocutoryDraft {
  const starter = INTERLOCUTORY_TEMPLATES[0];
  return {
    kind: 'Adjournment of Hearing',
    applicationDate: new Date().toISOString().slice(0, 10),
    targetDateOrDeadline: '',
    requestedNewDate: '',
    consentSought: false,
    opposingConsentStatus: 'Not Yet Asked',
    factualGrounds: starter?.starterGrounds ?? '',
    prejudiceAndFairness: starter?.starterPrejudice ?? '',
    arguableDefenceSummary: '',
    supportingExhibitCodes: [],
  };
}

function createBlankWorkspace(): StoredWorkspace {
  return {
    profile: BLANK_CASE_PROFILE,
    exhibits: [],
    paragraphs: [],
    affidavitHistory: [],
    checklist: SAMPLE_CHECKLIST.map((item) => ({ ...item, completed: false })),
    oralOutline: {
      openingStatement: '',
      keyIssues: '',
      evidenceSummary: '',
      closingOrders: '',
    },
    witnesses: [],
    witnessStatements: [],
    witnessQuestions: [],
    claimItems: [],
    claimSettings: {
      annualInterestRate: 8.35,
      interestEndDate: '',
      applyInterest: false,
    },
    serviceLog: [],
    subpoenas: [],
    carryChecklistIds: [],
    packingState: {
      selectedDocIds: [...CORE_CASE_DOCUMENT_IDS],
      selectedExhibitIds: [],
      packedItemIds: [],
      copySets: 3,
      customItems: [],
    },
    scottResponses: {},
    customScottIssues: [],
    settlementDraft: buildDefaultSettlementDraft(0),
    limitationState: { ...DEFAULT_LIMITATION_STATE, causeId: 'contract-debt' },
    feeWaiver: { ...DEFAULT_FEE_WAIVER },
    hearingNotes: [],
    postHearing: { ...DEFAULT_POST_HEARING },
    preActionDraft: buildDefaultPreActionDraft(),
    submissionPoints: [],
    consentOrdersDraft: buildDefaultConsentOrdersDraft(),
    proofMatrix: buildDefaultProofMatrix('contract-unpaid-debt'),
    recordingExcerpts: [],
    contradictions: [],
    discoveryEntries: [],
    noticeRequests: [],
    interlocutoryDraft: buildDefaultInterlocutoryDraft(),
    disbursements: [],
    courtDirections: [],
    objections: [],
  };
}

const DEFAULT_SAMPLE_WORKSPACE: StoredWorkspace = {
  profile: SAMPLE_CASE_PROFILE,
  exhibits: SAMPLE_EXHIBITS,
  paragraphs: SAMPLE_AFFIDAVIT_PARAGRAPHS,
  affidavitHistory: [],
  checklist: SAMPLE_CHECKLIST,
  oralOutline: SAMPLE_ORAL_OUTLINE,
  witnesses: SAMPLE_WITNESSES,
  witnessStatements: SAMPLE_WITNESS_STATEMENTS,
  witnessQuestions: SAMPLE_WITNESS_QUESTIONS,
  claimItems: SAMPLE_CLAIM_ITEMS,
  claimSettings: SAMPLE_CLAIM_SETTINGS,
  serviceLog: SAMPLE_SERVICE_LOG,
  subpoenas: SAMPLE_SUBPOENAS,
  carryChecklistIds: [],
  packingState: buildDefaultPackingState(SAMPLE_EXHIBITS, SAMPLE_WITNESS_STATEMENTS),
  scottResponses: {
    'clm-1': {
      claimItemId: 'clm-1',
      opposingPosition: 'Respondent asserts minor condensation only and denies amenity loss.',
      opposingAmount: 400,
      rebuttalNote: 'Disproved by independent moisture reading report EX-04 and dated photos EX-03.',
      status: 'In Dispute',
    },
  },
  customScottIssues: [],
  settlementDraft: {
    ...buildDefaultSettlementDraft(2200),
    keyReasons:
      'Written notice of the leak was delivered on 14 January 2026 (EX-02) and confirmed by an independent plumber inspection (EX-04). Accepting this reduced sum avoids a full hearing.',
    nonMonetaryTerms: 'Unconditional release of rental bond in full to Applicant.',
  },
  limitationState: {
    causeId: 'tenancy-breach',
    incidentDate: '2026-01-14',
    notes: 'First written breach notice sent to Property Manager on 14 Jan 2026 (EX-02).',
  },
  feeWaiver: { ...DEFAULT_FEE_WAIVER },
  hearingNotes: [],
  postHearing: { ...DEFAULT_POST_HEARING },
  preActionDraft: {
    ...buildDefaultPreActionDraft(),
    noticeKind: 'Notice of Breach & Rectification Demand',
    breachSummary:
      'Persistent roof water ingress into the main bedroom since 14 January 2026, notified in writing on 14 January 2026 (EX-02) and verified by licensed plumber moisture readings (EX-04), remaining unrectified despite reasonable access being offered.',
    remedyRequested:
      'Urgent completion of permanent roof flashing repairs by a licensed tradesperson and payment of rent abatement and damaged goods compensation set out in the Schedule of Claim.',
    paymentDetails: 'Electronic funds transfer to nominated Australian bank account upon written confirmation.',
  },
  submissionPoints: [
    {
      id: 'subm-1',
      issueTitle: 'Breach of Landlord Statutory Duty to Maintain Premises in Reasonable Repair',
      statutoryBasis: 'Residential Tenancies Act 2010 (NSW), ss 63 & 65',
      argumentBody:
        'The Applicant gave prompt written notice of active roof ingress on 14 January 2026. The independent licensed plumber inspection confirms structural flashing failure and elevated dampness rendering the main bedroom unusable for a sustained period.',
      linkedParagraphNumbers: [1, 2, 3],
      linkedExhibitCodes: ['EX-01', 'EX-02', 'EX-04'],
    },
    {
      id: 'subm-2',
      issueTitle: 'Proportional Rent Reduction & Quantified Loss of Amenity',
      statutoryBasis: 'Residential Tenancies Act 2010 (NSW), ss 44(1)(b) & 187',
      argumentBody:
        'Because the main bedroom constitutes approximately 25% of habitable floor area and photographic evidence documents water damage and mould growth, a proportional rent abatement plus out-of-pocket replacement costs is fair and substantiated.',
      linkedParagraphNumbers: [3, 4],
      linkedExhibitCodes: ['EX-03', 'EX-04'],
    },
  ],
  consentOrdersDraft: {
    documentTitle: 'Short Minutes of Order',
    paymentScheduleNote: 'Lump sum payable within 14 days by EFT to the Applicant.',
    includeDefaultClause: true,
    includeNoCostsClause: true,
    includeConfidentialityClause: false,
    orders: [
      {
        id: 'ord-1',
        orderText:
          'By consent, the Respondent is to pay the Applicant the sum of $2,200.00 in full and final settlement of the rent abatement and compensation claim within 14 days.',
      },
      {
        id: 'ord-2',
        orderText:
          'By consent, the Respondent is to complete licensed roof flashing rectification works within 21 days.',
      },
    ],
  },
  proofMatrix: {
    causeId: 'tenancy-repairs-rent-reduction',
    elementLinks: {
      'ten-lease': {
        exhibitCodes: ['EX-01'],
        paraNumbers: [1],
        notes: 'Signed residential tenancy agreement establishing weekly rent and landlord obligations.',
      },
      'ten-notice': {
        exhibitCodes: ['EX-02'],
        paraNumbers: [2],
        notes: 'Written repair notice emailed to managing agent on 14 Jan 2026.',
      },
      'ten-defect': {
        exhibitCodes: ['EX-03', 'EX-04'],
        paraNumbers: [3],
        notes: 'Dated photographs and independent licensed plumber moisture report.',
      },
    },
  },
  recordingExcerpts: [],
  contradictions: [
    {
      id: 'contra-1',
      sourceDoc: 'Respondent Statement of Reply (para 6)',
      opposingClaim: 'Respondent asserts the tenant never reported roof water ingress prior to March 2026.',
      rebuttalFact: 'Written repair notice was emailed directly to the managing agent on 14 January 2026 with timestamped delivery confirmation.',
      linkedExhibitCode: 'EX-02',
      linkedParagraphNumber: 2,
      crossExamPrompt:
        'I put it to you that you received my written email reporting active roof leaks on 14 January 2026, shown at Exhibit EX-02, nearly two months before March 2026?',
      severity: 'Critical',
    },
  ],
  discoveryEntries: [],
  noticeRequests: [
    {
      id: 'ntp-1',
      itemNumber: 1,
      description: 'All roof plumber inspection invoices, quotes, and maintenance work orders for the premises',
      dateRange: '1 January 2025 to date of hearing',
      relevanceReason: 'Directly proves notice of pre-existing roof flashing defects and landlord delay in commissioning repairs.',
      referencedInOpposingDoc: 'Respondent Statement of Reply (para 8)',
    },
  ],
  interlocutoryDraft: buildDefaultInterlocutoryDraft(),
  disbursements: [
    {
      id: 'disb-1',
      date: '2026-03-04',
      category: 'Court / Registry Filing Fee',
      description: 'NCAT Consumer & Commercial Division — Tenancy Application Filing Fee',
      supplierOrRegistry: 'NSW Civil & Administrative Tribunal (NCAT)',
      amount: 60,
      receiptRef: 'NCAT-RCP-2026-8841',
      receiptHeld: true,
    },
  ],
  courtDirections: [
    {
      id: 'dir-1',
      orderNumber: 'Order 1',
      madeDate: '2026-03-18',
      dueDate: SAMPLE_CASE_PROFILE.filingDeadline,
      dueTime: '4:00 PM',
      party: 'Applicant',
      orderText: 'Applicant to file and serve paginated Court Book, Affidavit, and Schedule of Claim.',
      status: 'Pending',
      complianceNote: 'Serve via email per consent and lodge 1 indexed hard copy at NCAT Sydney Registry.',
    },
    {
      id: 'dir-2',
      orderNumber: 'Order 2',
      madeDate: '2026-03-18',
      dueDate: SAMPLE_CASE_PROFILE.hearingDate,
      dueTime: '9:30 AM',
      party: 'Joint',
      orderText: 'Parties to attend Final Hearing in person with 3 paginated copies of all relied-upon documents.',
      status: 'Pending',
      complianceNote: 'Check daily hearing list at Sydney Registry foyer 30 minutes prior.',
    },
  ],
  objections: [
    {
      id: 'obj-1',
      opposingDocument: 'Respondent Statement of Reply (Sam Jordan)',
      paragraphRef: 'Para 9, lines 2–4',
      quotedPassage:
        'A neighbour told me the tenant left the bedroom window open during storms which caused the water damage.',
      ground: 's 59 Hearsay',
      basisAndRulingSought:
        'Inadmissible second-hand hearsay from an unnamed neighbour not called as a witness (Evidence Act s 59); seek exclusion or zero weight.',
      status: 'Pending Ruling',
    },
  ],
};

function normalizeStoredWorkspace(raw: unknown): StoredWorkspace | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<StoredWorkspace>;
  if (!parsed.profile || !Array.isArray(parsed.exhibits) || !Array.isArray(parsed.paragraphs)) {
    return null;
  }
  const normalizedWitnesses = Array.isArray(parsed.witnesses)
    ? parsed.witnesses.map((w) => ({
        ...w,
        contactLog: Array.isArray(w.contactLog) ? w.contactLog : [],
      }))
    : SAMPLE_WITNESSES;
  const defaultStatementsForExisting =
    normalizedWitnesses.length > 0 &&
    normalizedWitnesses.some((w) => w.id === 'wit-1')
      ? SAMPLE_WITNESS_STATEMENTS
      : [];
  const normalizedWitnessStatements = Array.isArray(parsed.witnessStatements)
    ? parsed.witnessStatements
    : defaultStatementsForExisting;
  const rawPacking = parsed.packingState;
  const normalizedPackingState: CourtPackingState =
    rawPacking && typeof rawPacking === 'object'
      ? {
          selectedDocIds: Array.isArray(rawPacking.selectedDocIds)
            ? rawPacking.selectedDocIds
            : [...CORE_CASE_DOCUMENT_IDS],
          selectedExhibitIds: Array.isArray(rawPacking.selectedExhibitIds)
            ? rawPacking.selectedExhibitIds
            : parsed.exhibits.map((ex) => ex.id),
          packedItemIds: Array.isArray(rawPacking.packedItemIds)
            ? rawPacking.packedItemIds
            : [],
          copySets: rawPacking.copySets === 1 ? 1 : 3,
          customItems: Array.isArray(rawPacking.customItems)
            ? rawPacking.customItems
            : [],
        }
      : buildDefaultPackingState(parsed.exhibits, normalizedWitnessStatements);
  return {
    profile: { ...SAMPLE_CASE_PROFILE, ...parsed.profile },
    exhibits: parsed.exhibits,
    paragraphs: parsed.paragraphs.map((p) => {
      const codes = Array.isArray(p.linkedExhibitCodes)
        ? p.linkedExhibitCodes
        : p.linkedExhibitCode
          ? [p.linkedExhibitCode]
          : [];
      return {
        ...p,
        linkedExhibitCodes: codes,
      };
    }),
    affidavitHistory: Array.isArray(parsed.affidavitHistory)
      ? parsed.affidavitHistory
      : [],
    checklist: Array.isArray(parsed.checklist) ? parsed.checklist : SAMPLE_CHECKLIST,
    oralOutline: parsed.oralOutline
      ? { ...SAMPLE_ORAL_OUTLINE, ...parsed.oralOutline }
      : SAMPLE_ORAL_OUTLINE,
    witnesses: normalizedWitnesses,
    witnessStatements: normalizedWitnessStatements,
    witnessQuestions: Array.isArray(parsed.witnessQuestions)
      ? parsed.witnessQuestions
      : normalizedWitnesses.some((w) => w.id === 'wit-1')
        ? SAMPLE_WITNESS_QUESTIONS
        : [],
    claimItems: Array.isArray(parsed.claimItems)
      ? parsed.claimItems
      : parsed.profile.fileNumber === SAMPLE_CASE_PROFILE.fileNumber
        ? SAMPLE_CLAIM_ITEMS
        : [],
    claimSettings:
      parsed.claimSettings && typeof parsed.claimSettings === 'object'
        ? { ...SAMPLE_CLAIM_SETTINGS, ...parsed.claimSettings }
        : SAMPLE_CLAIM_SETTINGS,
    serviceLog: Array.isArray(parsed.serviceLog)
      ? parsed.serviceLog
      : parsed.profile.fileNumber === SAMPLE_CASE_PROFILE.fileNumber
        ? SAMPLE_SERVICE_LOG
        : [],
    subpoenas: Array.isArray(parsed.subpoenas)
      ? parsed.subpoenas
      : parsed.profile.fileNumber === SAMPLE_CASE_PROFILE.fileNumber
        ? SAMPLE_SUBPOENAS
        : [],
    carryChecklistIds: Array.isArray(parsed.carryChecklistIds)
      ? parsed.carryChecklistIds
      : [],
    packingState: normalizedPackingState,
    scottResponses:
      parsed.scottResponses && typeof parsed.scottResponses === 'object'
        ? parsed.scottResponses
        : {},
    customScottIssues: Array.isArray(parsed.customScottIssues)
      ? parsed.customScottIssues
      : [],
    settlementDraft:
      parsed.settlementDraft && typeof parsed.settlementDraft === 'object'
        ? { ...buildDefaultSettlementDraft(0), ...parsed.settlementDraft }
        : buildDefaultSettlementDraft(0),
    limitationState:
      parsed.limitationState && typeof parsed.limitationState === 'object'
        ? { ...DEFAULT_LIMITATION_STATE, ...parsed.limitationState }
        : { ...DEFAULT_LIMITATION_STATE },
    feeWaiver:
      parsed.feeWaiver && typeof parsed.feeWaiver === 'object'
        ? { ...DEFAULT_FEE_WAIVER, ...parsed.feeWaiver }
        : { ...DEFAULT_FEE_WAIVER },
    hearingNotes: Array.isArray(parsed.hearingNotes) ? parsed.hearingNotes : [],
    postHearing:
      parsed.postHearing && typeof parsed.postHearing === 'object'
        ? { ...DEFAULT_POST_HEARING, ...parsed.postHearing }
        : { ...DEFAULT_POST_HEARING },
    preActionDraft:
      parsed.preActionDraft && typeof parsed.preActionDraft === 'object'
        ? { ...buildDefaultPreActionDraft(), ...parsed.preActionDraft }
        : buildDefaultPreActionDraft(),
    submissionPoints: Array.isArray(parsed.submissionPoints)
      ? parsed.submissionPoints
      : [],
    consentOrdersDraft:
      parsed.consentOrdersDraft && typeof parsed.consentOrdersDraft === 'object'
        ? {
            ...buildDefaultConsentOrdersDraft(),
            ...parsed.consentOrdersDraft,
            orders: Array.isArray(parsed.consentOrdersDraft.orders)
              ? parsed.consentOrdersDraft.orders
              : buildDefaultConsentOrdersDraft().orders,
          }
        : buildDefaultConsentOrdersDraft(),
    proofMatrix:
      parsed.proofMatrix && typeof parsed.proofMatrix === 'object'
        ? {
            causeId:
              typeof parsed.proofMatrix.causeId === 'string'
                ? parsed.proofMatrix.causeId
                : 'tenancy-repairs-rent-reduction',
            elementLinks:
              parsed.proofMatrix.elementLinks &&
              typeof parsed.proofMatrix.elementLinks === 'object'
                ? parsed.proofMatrix.elementLinks
                : {},
          }
        : buildDefaultProofMatrix('tenancy-repairs-rent-reduction'),
    recordingExcerpts: Array.isArray(parsed.recordingExcerpts)
      ? parsed.recordingExcerpts
      : [],
    contradictions: Array.isArray(parsed.contradictions) ? parsed.contradictions : [],
    discoveryEntries: Array.isArray(parsed.discoveryEntries) ? parsed.discoveryEntries : [],
    noticeRequests: Array.isArray(parsed.noticeRequests) ? parsed.noticeRequests : [],
    interlocutoryDraft:
      parsed.interlocutoryDraft && typeof parsed.interlocutoryDraft === 'object'
        ? {
            ...buildDefaultInterlocutoryDraft(),
            ...parsed.interlocutoryDraft,
            supportingExhibitCodes: Array.isArray(
              parsed.interlocutoryDraft.supportingExhibitCodes
            )
              ? parsed.interlocutoryDraft.supportingExhibitCodes
              : [],
          }
        : buildDefaultInterlocutoryDraft(),
    disbursements: Array.isArray(parsed.disbursements) ? parsed.disbursements : [],
    courtDirections: Array.isArray(parsed.courtDirections) ? parsed.courtDirections : [],
    objections: Array.isArray(parsed.objections) ? parsed.objections : [],
  };
}

function formatSavedTime(date: Date): string {
  return date.toLocaleTimeString('en-AU', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function remapExhibitCodesInText(text: string, renameMap: Map<string, string>): string {
  if (!text || renameMap.size === 0) return text;
  const oldCodes = Array.from(renameMap.keys()).sort((a, b) => b.length - a.length);
  if (oldCodes.length === 0) return text;
  const regex = new RegExp(`\\b(${oldCodes.map(escapeRegExp).join('|')})\\b`, 'gi');
  return text.replace(regex, (matched) => renameMap.get(matched.toUpperCase()) ?? matched);
}

function applyExhibitCodeRenames(
  prev: StoredWorkspace,
  nextExhibits: EvidenceExhibit[],
  renameMap: Map<string, string>
): StoredWorkspace {
  if (renameMap.size === 0) {
    return { ...prev, exhibits: nextExhibits };
  }
  const remapCode = (code?: string): string | undefined => {
    if (!code) return code;
    return renameMap.get(code.trim().toUpperCase()) ?? code;
  };

  return {
    ...prev,
    exhibits: nextExhibits,
    paragraphs: prev.paragraphs.map((p) => ({
      ...p,
      body: remapExhibitCodesInText(p.body, renameMap),
      linkedExhibitCode: remapCode(p.linkedExhibitCode),
      linkedExhibitCodes: p.linkedExhibitCodes
        ? Array.from(
            new Set(p.linkedExhibitCodes.map((c) => renameMap.get(c.trim().toUpperCase()) ?? c))
          )
        : p.linkedExhibitCodes,
    })),
    witnessStatements: prev.witnessStatements.map((s) => ({
      ...s,
      linkedExhibitCodes: Array.from(
        new Set(s.linkedExhibitCodes.map((c) => renameMap.get(c.trim().toUpperCase()) ?? c))
      ),
    })),
    witnessQuestions: prev.witnessQuestions.map((q) => ({
      ...q,
      linkedExhibitCode: remapCode(q.linkedExhibitCode),
    })),
    claimItems: prev.claimItems.map((item) => ({
      ...item,
      linkedExhibitCode: remapCode(item.linkedExhibitCode),
    })),
    customScottIssues: prev.customScottIssues.map((issue) => ({
      ...issue,
      linkedExhibitCode: remapCode(issue.linkedExhibitCode),
    })),
    hearingNotes: prev.hearingNotes.map((note) => ({
      ...note,
      linkedExhibitCode: remapCode(note.linkedExhibitCode),
    })),
    submissionPoints: prev.submissionPoints.map((pt) => ({
      ...pt,
      argumentBody: remapExhibitCodesInText(pt.argumentBody, renameMap),
      linkedExhibitCodes: Array.from(
        new Set(pt.linkedExhibitCodes.map((c) => renameMap.get(c.trim().toUpperCase()) ?? c))
      ),
    })),
    proofMatrix: {
      ...prev.proofMatrix,
      elementLinks: Object.fromEntries(
        Object.entries(prev.proofMatrix.elementLinks).map(([elId, link]) => [
          elId,
          {
            ...link,
            exhibitCodes: Array.from(
              new Set(link.exhibitCodes.map((c) => renameMap.get(c.trim().toUpperCase()) ?? c))
            ),
          },
        ])
      ),
    },
    recordingExcerpts: prev.recordingExcerpts.map((rec) => ({
      ...rec,
      linkedExhibitCode: remapCode(rec.linkedExhibitCode),
    })),
    contradictions: prev.contradictions.map((c) => ({
      ...c,
      linkedExhibitCode: remapCode(c.linkedExhibitCode),
      rebuttalFact: remapExhibitCodesInText(c.rebuttalFact, renameMap),
      crossExamPrompt: remapExhibitCodesInText(c.crossExamPrompt, renameMap),
    })),
    discoveryEntries: prev.discoveryEntries.map((d) => ({
      ...d,
      linkedExhibitCode: remapCode(d.linkedExhibitCode),
    })),
    interlocutoryDraft: {
      ...prev.interlocutoryDraft,
      supportingExhibitCodes: Array.from(
        new Set(
          prev.interlocutoryDraft.supportingExhibitCodes.map(
            (c) => renameMap.get(c.trim().toUpperCase()) ?? c
          )
        )
      ),
    },
    disbursements: prev.disbursements.map((item) => ({
      ...item,
      linkedExhibitCode: remapCode(item.linkedExhibitCode),
    })),
  };
}

const NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'intake', label: 'Case Intake' },
  { id: 'evidence', label: 'Evidence Ledger' },
  { id: 'chronology', label: 'Chronology' },
  { id: 'affidavit', label: 'Affidavit' },
  { id: 'protocol', label: 'Protocol' },
];

export default function App() {
  const [initialVaultLoad] = useState(() =>
    loadInitialMattersVault(normalizeStoredWorkspace, DEFAULT_SAMPLE_WORKSPACE)
  );
  const [vault, setVault] = useState<MattersVault<StoredWorkspace>>(initialVaultLoad.vault);
  const [showBackupNotice, setShowBackupNotice] = useState(initialVaultLoad.recoveredFromBackup);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('briefing');
  const [caseIntakeOpsRequest, setCaseIntakeOpsRequest] = useState<{
    tab: CaseIntakeOpsTab;
    nonce: number;
  } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportInitialMode, setExportInitialMode] = useState<'text' | 'pdf' | 'duty' | 'backup'>('text');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hearingConsoleOpen, setHearingConsoleOpen] = useState(false);
  const [triageWizardOpen, setTriageWizardOpen] = useState(false);
  const [privacyLocked, setPrivacyLocked] = useState(false);
  const [privacyPin, setPrivacyPin] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setPrivacyLocked((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeMatter =
    vault.matters.find((m) => m.id === vault.activeMatterId) ?? vault.matters[0];
  const workspace = activeMatter.workspace;

  const setWorkspace = (
    updater: StoredWorkspace | ((prev: StoredWorkspace) => StoredWorkspace)
  ) => {
    setVault((prevVault) => {
      const targetId = prevVault.matters.some((m) => m.id === prevVault.activeMatterId)
        ? prevVault.activeMatterId
        : prevVault.matters[0].id;
      const nowIso = new Date().toISOString();
      return {
        ...prevVault,
        matters: prevVault.matters.map((m) => {
          if (m.id !== targetId) return m;
          const nextWorkspace =
            typeof updater === 'function'
              ? (updater as (prev: StoredWorkspace) => StoredWorkspace)(m.workspace)
              : updater;
          return {
            ...m,
            updatedAt: nowIso,
            workspace: nextWorkspace,
          };
        }),
      };
    });
  };

  const handleSelectMatter = (id: string) => {
    setVault((prev) =>
      prev.matters.some((m) => m.id === id) ? { ...prev, activeMatterId: id } : prev
    );
  };

  const handleCreateBlankMatter = () => {
    const id = createMatterId();
    const nowIso = new Date().toISOString();
    const blank = createBlankWorkspace();
    setVault((prev) => ({
      ...prev,
      activeMatterId: id,
      matters: [...prev.matters, { id, createdAt: nowIso, updatedAt: nowIso, workspace: blank }],
    }));
    setActiveTab('intake');
  };

  const handleDuplicateActiveMatter = () => {
    const id = createMatterId();
    const nowIso = new Date().toISOString();
    const cloned = JSON.parse(JSON.stringify(workspace)) as StoredWorkspace;
    cloned.profile.caseTitle = cloned.profile.caseTitle.trim()
      ? `${cloned.profile.caseTitle.trim()} (Copy)`
      : 'Copied Matter';
    setVault((prev) => ({
      ...prev,
      activeMatterId: id,
      matters: [...prev.matters, { id, createdAt: nowIso, updatedAt: nowIso, workspace: cloned }],
    }));
  };

  const cleanupUnreferencedExhibitFiles = (
    candidateIds: string[],
    remainingMatters: Array<{ workspace: { exhibits: Array<{ id: string }> } }>
  ) => {
    if (candidateIds.length === 0) return;
    const stillReferenced = new Set<string>();
    for (const matter of remainingMatters) {
      for (const ex of matter.workspace.exhibits) {
        stillReferenced.add(ex.id);
      }
    }
    for (const id of candidateIds) {
      if (!stillReferenced.has(id)) {
        void deleteExhibitFile(id).catch(() => {});
      }
    }
  };

  const handleDeleteActiveMatter = () => {
    const activeMatter = vault.matters.find((m) => m.id === vault.activeMatterId);
    const remaining = vault.matters.filter((m) => m.id !== vault.activeMatterId);
    if (vault.matters.length <= 1 || !activeMatter) return;

    cleanupUnreferencedExhibitFiles(
      activeMatter.workspace.exhibits.map((ex) => ex.id),
      remaining
    );

    setVault((prev) => {
      if (prev.matters.length <= 1) return prev;
      const nextRemaining = prev.matters.filter((m) => m.id !== prev.activeMatterId);
      return {
        ...prev,
        activeMatterId: nextRemaining[0].id,
        matters: nextRemaining,
      };
    });
  };

  const openExportModal = (mode: 'text' | 'pdf' | 'duty' | 'backup' = 'text') => {
    setExportInitialMode(mode);
    setExportOpen(true);
  };

  const autoSave = useWorkspaceAutoSave(vault, {
    storageKey: MATTERS_VAULT_KEY,
    backupKey: MATTERS_VAULT_BACKUP_KEY,
    debounceMs: 1500,
    intervalMs: 30000,
    initialSavedAt: initialVaultLoad.lastSavedAt,
  });

  const scrollToElementById = (elementId: string) => {
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const el = document.getElementById(elementId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (
            el instanceof HTMLInputElement ||
            el instanceof HTMLTextAreaElement ||
            el instanceof HTMLSelectElement
          ) {
            el.focus();
          }
        }
      }, 70);
    });
  };

  const handleNavigate = (tab: WorkspaceTab, opsTab?: CaseIntakeOpsTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    if (tab === 'intake' && opsTab) {
      setCaseIntakeOpsRequest({ tab: opsTab, nonce: Date.now() });
      scrollToElementById('case-ops-hub');
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSelect = (target: SearchJumpTarget) => {
    setActiveTab(target.tab);
    setMobileMenuOpen(false);
    if (target.tab === 'intake' && target.opsTab) {
      setCaseIntakeOpsRequest({ tab: target.opsTab, nonce: Date.now() });
    }
    if (!target.elementId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    scrollToElementById(target.elementId);
  };

  const handleUpdateProfile = (nextProfile: CaseProfile) => {
    setWorkspace((prev) => ({ ...prev, profile: nextProfile }));
  };

  const handleStartBlank = () => {
    const otherMatters = vault.matters.filter((m) => m.id !== vault.activeMatterId);
    cleanupUnreferencedExhibitFiles(
      workspace.exhibits.map((ex) => ex.id),
      otherMatters
    );
    setWorkspace(createBlankWorkspace());
    setActiveTab('intake');
  };

  const handleLoadSample = () => {
    setWorkspace(JSON.parse(JSON.stringify(DEFAULT_SAMPLE_WORKSPACE)) as StoredWorkspace);
  };

  const handleToggleChecklist = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      ),
    }));
  };

  const handleAddChecklistItem = (
    stage: ChecklistItem['stage'],
    label: string,
    detail: string
  ) => {
    const newItem: ChecklistItem = {
      id: `chk-${Date.now()}`,
      stage,
      label,
      detail,
      completed: false,
    };
    setWorkspace((prev) => ({
      ...prev,
      checklist: [...prev.checklist, newItem],
    }));
  };

  const handleDeleteChecklistItem = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      checklist: prev.checklist.filter((item) => item.id !== id),
    }));
  };

  const handleAddExhibit = (exhibit: Omit<EvidenceExhibit, 'id'>): string => {
    const id = `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const created: EvidenceExhibit = {
      ...exhibit,
      id,
    };
    setWorkspace((prev) => ({
      ...prev,
      exhibits: [...prev.exhibits, created],
    }));
    return id;
  };

  const handleToggleExhibitVerified = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      exhibits: prev.exhibits.map((ex) =>
        ex.id === id ? { ...ex, verified: !ex.verified } : ex
      ),
    }));
  };

  const handleUpdateExhibit = (
    id: string,
    patch: Partial<Omit<EvidenceExhibit, 'id'>>
  ) => {
    setWorkspace((prev) => {
      const existing = prev.exhibits.find((ex) => ex.id === id);
      if (!existing) return prev;
      const nextCode = patch.exhibitCode?.trim() || existing.exhibitCode;
      const nextExhibits = prev.exhibits.map((ex) =>
        ex.id === id ? { ...ex, ...patch, exhibitCode: nextCode } : ex
      );
      const renameMap = new Map<string, string>();
      if (existing.exhibitCode.trim().toUpperCase() !== nextCode.toUpperCase()) {
        renameMap.set(existing.exhibitCode.trim().toUpperCase(), nextCode);
      }
      return applyExhibitCodeRenames(prev, nextExhibits, renameMap);
    });
  };

  const handleRenumberExhibitsChronologically = () => {
    setWorkspace((prev) => {
      const sorted = [...prev.exhibits].sort((a, b) => {
        const dateCmp = (a.date || '9999-99-99').localeCompare(b.date || '9999-99-99');
        return dateCmp !== 0 ? dateCmp : a.exhibitCode.localeCompare(b.exhibitCode);
      });
      const renameMap = new Map<string, string>();
      const renumbered = sorted.map((ex, idx) => {
        const newCode = `EX-${String(idx + 1).padStart(2, '0')}`;
        const oldKey = ex.exhibitCode.trim().toUpperCase();
        if (oldKey !== newCode) {
          renameMap.set(oldKey, newCode);
        }
        return { ...ex, exhibitCode: newCode };
      });
      return applyExhibitCodeRenames(prev, renumbered, renameMap);
    });
  };

  const handleDeleteExhibit = (id: string) => {
    const otherMatters = vault.matters.filter((m) => m.id !== vault.activeMatterId);
    cleanupUnreferencedExhibitFiles([id], otherMatters);
    setWorkspace((prev) => ({
      ...prev,
      exhibits: prev.exhibits.filter((ex) => ex.id !== id),
      packingState: {
        ...prev.packingState,
        selectedExhibitIds: prev.packingState.selectedExhibitIds.filter((exId) => exId !== id),
        packedItemIds: prev.packingState.packedItemIds.filter((packId) => packId !== `ex-${id}`),
      },
    }));
  };

  const handleAddParagraph = (initial?: {
    heading: string;
    body: string;
    linkedExhibitCodes?: string[];
  }) => {
    const codes = initial?.linkedExhibitCodes ?? [];
    const created: AffidavitParagraph = {
      id: `p-${Date.now()}`,
      heading: initial?.heading ?? '',
      body: initial?.body ?? '',
      linkedExhibitCode: codes[0],
      linkedExhibitCodes: codes,
    };
    setWorkspace((prev) => ({
      ...prev,
      paragraphs: [...prev.paragraphs, created],
    }));
  };

  const handleAddParagraphsBatch = (
    items: Array<{ heading: string; body: string; linkedExhibitCodes?: string[] }>
  ) => {
    if (items.length === 0) return;
    const baseTime = Date.now();
    const created: AffidavitParagraph[] = items.map((item, idx) => {
      const codes = item.linkedExhibitCodes ?? [];
      return {
        id: `p-${baseTime}-${idx}`,
        heading: item.heading,
        body: item.body,
        linkedExhibitCode: codes[0],
        linkedExhibitCodes: codes,
      };
    });
    setWorkspace((prev) => ({
      ...prev,
      paragraphs: [...prev.paragraphs, ...created],
    }));
  };

  const handleUpdateParagraph = (id: string, patch: Partial<AffidavitParagraph>) => {
    setWorkspace((prev) => ({
      ...prev,
      paragraphs: prev.paragraphs.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const handleDeleteParagraph = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      paragraphs: prev.paragraphs.filter((p) => p.id !== id),
    }));
  };

  const handleMoveParagraph = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    setWorkspace((prev) => {
      if (target < 0 || target >= prev.paragraphs.length) return prev;
      const copy = [...prev.paragraphs];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return { ...prev, paragraphs: copy };
    });
  };

  const handleSaveAffidavitSnapshot = (label: string) => {
    setWorkspace((prev) => {
      const nextVersionNum = prev.affidavitHistory.length + 1;
      const snapshot: AffidavitSnapshot = {
        id: `snap-${Date.now()}`,
        label: label.trim() || `Draft v${nextVersionNum}`,
        createdAt: new Date().toISOString(),
        paragraphs: prev.paragraphs.map((p) => ({
          ...p,
          linkedExhibitCodes: p.linkedExhibitCodes ? [...p.linkedExhibitCodes] : undefined,
        })),
      };
      return {
        ...prev,
        affidavitHistory: [snapshot, ...prev.affidavitHistory],
      };
    });
  };

  const handleRestoreAffidavitSnapshot = (snapshotId: string) => {
    setWorkspace((prev) => {
      const target = prev.affidavitHistory.find((s) => s.id === snapshotId);
      if (!target) return prev;

      // Auto-capture current draft before reverting if it differs from the most recent snapshot
      const latest = prev.affidavitHistory[0];
      const currentSerialized = JSON.stringify(prev.paragraphs);
      const latestSerialized = latest ? JSON.stringify(latest.paragraphs) : null;
      const targetSerialized = JSON.stringify(target.paragraphs);

      let nextHistory = prev.affidavitHistory;
      if (
        prev.paragraphs.length > 0 &&
        currentSerialized !== targetSerialized &&
        currentSerialized !== latestSerialized
      ) {
        const autoBackup: AffidavitSnapshot = {
          id: `snap-${Date.now()}`,
          label: `Auto-backup before reverting to "${target.label}"`,
          createdAt: new Date().toISOString(),
          paragraphs: prev.paragraphs.map((p) => ({
            ...p,
            linkedExhibitCodes: p.linkedExhibitCodes ? [...p.linkedExhibitCodes] : undefined,
          })),
        };
        nextHistory = [autoBackup, ...prev.affidavitHistory];
      }

      return {
        ...prev,
        paragraphs: target.paragraphs.map((p) => ({
          ...p,
          linkedExhibitCodes: p.linkedExhibitCodes ? [...p.linkedExhibitCodes] : undefined,
        })),
        affidavitHistory: nextHistory,
      };
    });
  };

  const handleDeleteAffidavitSnapshot = (snapshotId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      affidavitHistory: prev.affidavitHistory.filter((s) => s.id !== snapshotId),
    }));
  };

  const handleUpdateOralOutline = (next: OralOutline) => {
    setWorkspace((prev) => ({ ...prev, oralOutline: next }));
  };

  const handleAddWitness = (witness: Omit<WitnessRecord, 'id'>) => {
    const created: WitnessRecord = {
      ...witness,
      id: `wit-${Date.now()}`,
    };
    setWorkspace((prev) => ({
      ...prev,
      witnesses: [...prev.witnesses, created],
    }));
  };

  const handleUpdateWitness = (
    id: string,
    patch: Partial<Omit<WitnessRecord, 'id'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      witnesses: prev.witnesses.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  };

  const handleDeleteWitness = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      witnesses: prev.witnesses.filter((w) => w.id !== id),
    }));
  };

  const handleAddWitnessStatement = (
    statement: Omit<WitnessStatement, 'id' | 'updatedAt'>
  ) => {
    const created: WitnessStatement = {
      ...statement,
      id: `wstmt-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setWorkspace((prev) => ({
      ...prev,
      witnessStatements: [created, ...prev.witnessStatements],
    }));
  };

  const handleUpdateWitnessStatement = (
    id: string,
    patch: Partial<Omit<WitnessStatement, 'id'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      witnessStatements: prev.witnessStatements.map((s) =>
        s.id === id ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s
      ),
    }));
  };

  const handleDeleteWitnessStatement = (id: string) => {
    const docKey = `doc-wstmt-${id}`;
    setWorkspace((prev) => ({
      ...prev,
      witnessStatements: prev.witnessStatements.filter((s) => s.id !== id),
      packingState: {
        ...prev.packingState,
        selectedDocIds: prev.packingState.selectedDocIds.filter((dId) => dId !== docKey),
        packedItemIds: prev.packingState.packedItemIds.filter((packId) => packId !== docKey),
      },
    }));
  };

  const handleToggleCarryItem = (id: string) => {
    setWorkspace((prev) => {
      const exists = prev.carryChecklistIds.includes(id);
      return {
        ...prev,
        carryChecklistIds: exists
          ? prev.carryChecklistIds.filter((item) => item !== id)
          : [...prev.carryChecklistIds, id],
      };
    });
  };

  const handleResetCarryChecklist = () => {
    setWorkspace((prev) => ({ ...prev, carryChecklistIds: [] }));
  };

  const handleUpdatePackingState = (next: CourtPackingState) => {
    setWorkspace((prev) => ({ ...prev, packingState: next }));
  };

  const handleAddWitnessQuestion = (question: Omit<WitnessQuestion, 'id'>) => {
    const created: WitnessQuestion = {
      ...question,
      id: `wq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setWorkspace((prev) => ({
      ...prev,
      witnessQuestions: [...prev.witnessQuestions, created],
    }));
  };

  const handleUpdateWitnessQuestion = (
    id: string,
    patch: Partial<Omit<WitnessQuestion, 'id'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      witnessQuestions: prev.witnessQuestions.map((q) =>
        q.id === id ? { ...q, ...patch } : q
      ),
    }));
  };

  const handleDeleteWitnessQuestion = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      witnessQuestions: prev.witnessQuestions.filter((q) => q.id !== id),
    }));
  };

  const handleMoveWitnessQuestion = (id: string, direction: -1 | 1) => {
    setWorkspace((prev) => {
      const idx = prev.witnessQuestions.findIndex((q) => q.id === id);
      const target = idx + direction;
      if (idx < 0 || target < 0 || target >= prev.witnessQuestions.length) return prev;
      const copy = [...prev.witnessQuestions];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return { ...prev, witnessQuestions: copy };
    });
  };

  const handleAddClaimItem = (item: Omit<ClaimLineItem, 'id'>) => {
    const created: ClaimLineItem = { ...item, id: `clm-${Date.now()}` };
    setWorkspace((prev) => ({
      ...prev,
      claimItems: [...prev.claimItems, created],
    }));
  };

  const handleUpdateClaimItem = (
    id: string,
    patch: Partial<Omit<ClaimLineItem, 'id'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      claimItems: prev.claimItems.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const handleDeleteClaimItem = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      claimItems: prev.claimItems.filter((c) => c.id !== id),
    }));
  };

  const handleUpdateClaimSettings = (next: ClaimCalculationSettings) => {
    setWorkspace((prev) => ({ ...prev, claimSettings: next }));
  };

  const handleAddServiceEntry = (entry: Omit<ServiceFilingEntry, 'id'>) => {
    const created: ServiceFilingEntry = { ...entry, id: `srv-${Date.now()}` };
    setWorkspace((prev) => ({
      ...prev,
      serviceLog: [created, ...prev.serviceLog],
    }));
  };

  const handleUpdateServiceEntry = (
    id: string,
    patch: Partial<Omit<ServiceFilingEntry, 'id'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      serviceLog: prev.serviceLog.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const handleDeleteServiceEntry = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      serviceLog: prev.serviceLog.filter((s) => s.id !== id),
    }));
  };

  const handleAddSubpoena = (record: Omit<SubpoenaRecord, 'id'>) => {
    const created: SubpoenaRecord = { ...record, id: `sub-${Date.now()}` };
    setWorkspace((prev) => ({
      ...prev,
      subpoenas: [created, ...prev.subpoenas],
    }));
  };

  const handleUpdateSubpoena = (
    id: string,
    patch: Partial<Omit<SubpoenaRecord, 'id'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      subpoenas: prev.subpoenas.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const handleDeleteSubpoena = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      subpoenas: prev.subpoenas.filter((s) => s.id !== id),
    }));
  };

  const handleUpdateScottResponse = (claimItemId: string, next: ScottScheduleResponse) => {
    setWorkspace((prev) => ({
      ...prev,
      scottResponses: {
        ...prev.scottResponses,
        [claimItemId]: next,
      },
    }));
  };

  const handleAddCustomScottIssue = (issue: Omit<CustomScottIssue, 'id'>) => {
    const created: CustomScottIssue = { ...issue, id: `sct-${Date.now()}` };
    setWorkspace((prev) => ({
      ...prev,
      customScottIssues: [...prev.customScottIssues, created],
    }));
  };

  const handleUpdateCustomScottIssue = (
    id: string,
    patch: Partial<Omit<CustomScottIssue, 'id'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      customScottIssues: prev.customScottIssues.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    }));
  };

  const handleDeleteCustomScottIssue = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      customScottIssues: prev.customScottIssues.filter((c) => c.id !== id),
    }));
  };

  const handleUpdateSettlementDraft = (next: SettlementOfferDraft) => {
    setWorkspace((prev) => ({ ...prev, settlementDraft: next }));
  };

  const handleUpdateLimitationState = (next: LimitationCheckState) => {
    setWorkspace((prev) => ({ ...prev, limitationState: next }));
  };

  const handleUpdateFeeWaiver = (next: FeeWaiverProfile) => {
    setWorkspace((prev) => ({ ...prev, feeWaiver: next }));
  };

  const handleUpdatePostHearing = (next: PostHearingRecord) => {
    setWorkspace((prev) => ({ ...prev, postHearing: next }));
  };

  const handleUpdatePreActionDraft = (next: PreActionNoticeDraft) => {
    setWorkspace((prev) => ({ ...prev, preActionDraft: next }));
  };

  const handleAddSubmissionPoint = (pt: Omit<SubmissionPoint, 'id'>) => {
    const created: SubmissionPoint = { ...pt, id: `subm-${Date.now()}` };
    setWorkspace((prev) => ({
      ...prev,
      submissionPoints: [...prev.submissionPoints, created],
    }));
  };

  const handleUpdateSubmissionPoint = (
    id: string,
    patch: Partial<Omit<SubmissionPoint, 'id'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      submissionPoints: prev.submissionPoints.map((pt) =>
        pt.id === id ? { ...pt, ...patch } : pt
      ),
    }));
  };

  const handleDeleteSubmissionPoint = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      submissionPoints: prev.submissionPoints.filter((pt) => pt.id !== id),
    }));
  };

  const handleUpdateConsentOrdersDraft = (next: ConsentOrdersDraft) => {
    setWorkspace((prev) => ({ ...prev, consentOrdersDraft: next }));
  };

  const handleUpdateProofMatrix = (next: ProofMatrixState) => {
    setWorkspace((prev) => ({ ...prev, proofMatrix: next }));
  };

  const handleAddRecordingExcerpt = (entry: Omit<RecordingExcerptEntry, 'id'>) => {
    const created: RecordingExcerptEntry = { ...entry, id: `rec-${Date.now()}` };
    setWorkspace((prev) => ({
      ...prev,
      recordingExcerpts: [created, ...prev.recordingExcerpts],
    }));
  };

  const handleDeleteRecordingExcerpt = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      recordingExcerpts: prev.recordingExcerpts.filter((r) => r.id !== id),
    }));
  };

  const handleAddContradiction = (item: Omit<OpposingContradiction, 'id'>) => {
    const created: OpposingContradiction = {
      ...item,
      id: `contra-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setWorkspace((prev) => ({
      ...prev,
      contradictions: [created, ...prev.contradictions],
    }));
  };

  const handleDeleteContradiction = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      contradictions: prev.contradictions.filter((c) => c.id !== id),
    }));
  };

  const handleAddObjection = (entry: Omit<OpposingObjectionEntry, 'id'>) => {
    const created: OpposingObjectionEntry = {
      ...entry,
      id: `obj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setWorkspace((prev) => ({
      ...prev,
      objections: [created, ...prev.objections],
    }));
  };

  const handleUpdateObjection = (
    id: string,
    patch: Partial<Omit<OpposingObjectionEntry, 'id'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      objections: prev.objections.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    }));
  };

  const handleDeleteObjection = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      objections: prev.objections.filter((o) => o.id !== id),
    }));
  };

  const handleApplyTriageWizard = (result: TriageWizardResult) => {
    setWorkspace((prev) => {
      const seededCategory: ClaimLineItem['category'] =
        result.matterCategory === 'Tenancy & Residential'
          ? 'Rent Reduction / Refund'
          : result.matterCategory === 'Employment & Workplace'
            ? 'Unpaid Wages / Entitlements'
            : 'Direct Financial Loss';
      const nextClaimItems: ClaimLineItem[] =
        result.estimatedClaimAud > 0 && prev.claimItems.length === 0
          ? [
              {
                id: `clm-${Date.now()}`,
                category: seededCategory,
                description: `Initial estimated ${result.matterCategory.toLowerCase()} claim`,
                amount: result.estimatedClaimAud,
                incurredDate: result.incidentDate || undefined,
                includeInterest: false,
              },
            ]
          : prev.claimItems;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          jurisdiction: result.jurisdiction,
          courtTier: result.courtTier,
          matterCategory: result.matterCategory,
          litigantRole: result.litigantRole,
          litigantName: result.litigantName,
          opposingParty: result.opposingParty,
          caseTitle: result.caseTitle,
          ordersSought:
            prev.profile.ordersSought.trim() ||
            (result.estimatedClaimAud > 0
              ? `1. Payment of $${result.estimatedClaimAud.toLocaleString('en-AU')} compensation / debt.\n2. ${result.caseSummary}`
              : result.caseSummary),
        },
        limitationState: {
          ...prev.limitationState,
          causeId: result.limitationCauseId,
          incidentDate: result.incidentDate || prev.limitationState.incidentDate,
        },
        proofMatrix: {
          ...prev.proofMatrix,
          causeId: result.proofCauseId,
        },
        claimItems: nextClaimItems,
      };
    });
    handleNavigate(result.jumpTab, result.jumpOpsTab);
  };

  const handleDownloadLawyerBrief = () => {
    downloadLawyerHandoverBriefPdf({
      profile: workspace.profile,
      exhibits: workspace.exhibits,
      paragraphs: workspace.paragraphs,
      claimItems: workspace.claimItems,
      claimSettings: workspace.claimSettings,
      contradictions: workspace.contradictions,
      objections: workspace.objections,
      submissionPoints: workspace.submissionPoints,
      limitationState: workspace.limitationState,
    });
  };

  const handleAddDiscoveryEntry = (entry: Omit<DiscoveryDocumentEntry, 'id'>) => {
    const created: DiscoveryDocumentEntry = {
      ...entry,
      id: `disc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setWorkspace((prev) => ({
      ...prev,
      discoveryEntries: [...prev.discoveryEntries, created],
    }));
  };

  const handleDeleteDiscoveryEntry = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      discoveryEntries: prev.discoveryEntries.filter((d) => d.id !== id),
    }));
  };

  const handleAddNoticeRequest = (req: Omit<NoticeToProduceRequest, 'id'>) => {
    const created: NoticeToProduceRequest = {
      ...req,
      id: `ntp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setWorkspace((prev) => ({
      ...prev,
      noticeRequests: [...prev.noticeRequests, created],
    }));
  };

  const handleDeleteNoticeRequest = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      noticeRequests: prev.noticeRequests.filter((r) => r.id !== id),
    }));
  };

  const handleUpdateInterlocutoryDraft = (next: InterlocutoryDraft) => {
    setWorkspace((prev) => ({ ...prev, interlocutoryDraft: next }));
  };

  const handleAddDisbursement = (entry: Omit<DisbursementEntry, 'id'>) => {
    const created: DisbursementEntry = {
      ...entry,
      id: `disb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setWorkspace((prev) => ({
      ...prev,
      disbursements: [created, ...prev.disbursements],
    }));
  };

  const handleToggleDisbursementReceipt = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      disbursements: prev.disbursements.map((d) =>
        d.id === id ? { ...d, receiptHeld: !d.receiptHeld } : d
      ),
    }));
  };

  const handleDeleteDisbursement = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      disbursements: prev.disbursements.filter((d) => d.id !== id),
    }));
  };

  const handleAddCourtDirection = (entry: Omit<CourtDirectionEntry, 'id'>) => {
    const created: CourtDirectionEntry = {
      ...entry,
      id: `dir-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setWorkspace((prev) => ({
      ...prev,
      courtDirections: [...prev.courtDirections, created],
    }));
  };

  const handleUpdateCourtDirection = (
    id: string,
    patch: Partial<Omit<CourtDirectionEntry, 'id'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      courtDirections: prev.courtDirections.map((d) =>
        d.id === id ? { ...d, ...patch } : d
      ),
    }));
  };

  const handleDeleteCourtDirection = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      courtDirections: prev.courtDirections.filter((d) => d.id !== id),
    }));
  };

  const handleAddHearingNote = (note: Omit<HearingDayNote, 'id'>) => {
    const created: HearingDayNote = { ...note, id: `hn-${Date.now()}` };
    setWorkspace((prev) => ({
      ...prev,
      hearingNotes: [created, ...prev.hearingNotes],
    }));
  };

  const handleUpdateHearingNote = (
    id: string,
    patch: Partial<Omit<HearingDayNote, 'id'>>
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      hearingNotes: prev.hearingNotes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    }));
  };

  const handleDeleteHearingNote = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      hearingNotes: prev.hearingNotes.filter((n) => n.id !== id),
    }));
  };

  const handleConvertHearingNoteToChecklist = (
    note: HearingDayNote,
    stage: ChecklistItem['stage']
  ) => {
    handleAddChecklistItem(
      stage,
      `${note.kind}: ${note.text.slice(0, 72)}`,
      `Logged at ${note.timestamp} during hearing: ${note.text}`
    );
  };

  const handleRestoreWorkspaceFromBackup = (rawWorkspace: unknown): boolean => {
    const normalized = normalizeStoredWorkspace(rawWorkspace);
    if (!normalized) return false;
    setWorkspace(normalized);
    return true;
  };

  const handleImportAsNewMatter = (rawWorkspace: unknown): boolean => {
    const normalized = normalizeStoredWorkspace(rawWorkspace);
    if (!normalized) return false;
    const id = createMatterId();
    const nowIso = new Date().toISOString();
    setVault((prev) => ({
      ...prev,
      activeMatterId: id,
      matters: [
        ...prev.matters,
        { id, createdAt: nowIso, updatedAt: nowIso, workspace: normalized },
      ],
    }));
    return true;
  };

  const handleRestoreFullVault = (rawVault: unknown): { imported: number } | null => {
    if (!rawVault || typeof rawVault !== 'object') return null;
    const rawMatters = (rawVault as { matters?: unknown }).matters;
    if (!Array.isArray(rawMatters)) return null;
    const nowIso = new Date().toISOString();
    const validRecords: Array<{
      id: string;
      createdAt: string;
      updatedAt: string;
      workspace: StoredWorkspace;
    }> = [];
    for (const entry of rawMatters) {
      if (!entry || typeof entry !== 'object') continue;
      const ws = normalizeStoredWorkspace((entry as { workspace?: unknown }).workspace);
      if (!ws) continue;
      validRecords.push({
        id: createMatterId(),
        createdAt:
          typeof (entry as { createdAt?: unknown }).createdAt === 'string'
            ? String((entry as { createdAt: string }).createdAt)
            : nowIso,
        updatedAt: nowIso,
        workspace: ws,
      });
    }
    if (validRecords.length === 0) return null;
    setVault((prev) => ({
      ...prev,
      activeMatterId: validRecords[0].id,
      matters: [...prev.matters, ...validRecords],
    }));
    return { imported: validRecords.length };
  };

  const isBlankCase =
    !workspace.profile.caseTitle.trim() &&
    workspace.exhibits.length === 0 &&
    workspace.paragraphs.length === 0;

  const activeJur = JURISDICTIONS[workspace.profile.jurisdiction];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('briefing')}
            className="font-editorial text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 rounded"
          >
            Court Buddy
          </button>

          {/* Zone 2: 6 clean single-line navigation links */}
          <nav
            aria-label="Primary workspace navigation"
            className="hidden lg:flex items-center gap-5 xl:gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 ${
                    isActive
                      ? 'text-blue-900 border-blue-900'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (plus mobile menu toggle on narrow viewports) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openExportModal('text')}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2"
            >
              Export Case Pack
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 text-slate-700 hover:text-slate-900 rounded-md border border-slate-200 cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile workspace navigation"
            className="lg:hidden bg-white border-t border-slate-200 px-4 py-3 space-y-1"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-slate-100 text-blue-900 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {showBackupNotice && (
          <div
            role="status"
            className="no-print mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950"
          >
            <p className="leading-relaxed">
              <strong className="font-semibold">Workspace restored from local backup.</strong> Your
              primary browser draft could not be read, so Court Buddy automatically loaded your
              previous auto-saved checkpoint.
            </p>
            <button
              type="button"
              onClick={() => setShowBackupNotice(false)}
              className="self-start sm:self-auto shrink-0 font-medium text-amber-900 underline underline-offset-4 hover:text-amber-950 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {autoSave.status === 'error' && autoSave.errorMessage && (
          <div
            role="alert"
            className="no-print mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50/80 px-4 py-3 text-xs text-red-900"
          >
            <p className="leading-relaxed">
              <strong className="font-semibold">Auto-save paused:</strong> {autoSave.errorMessage}
            </p>
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => autoSave.saveNow()}
                className="font-medium underline underline-offset-4 hover:text-red-950 cursor-pointer"
              >
                Retry save
              </button>
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="font-semibold text-red-950 underline underline-offset-4 hover:text-black cursor-pointer"
              >
                Export Case Pack
              </button>
            </div>
          </div>
        )}

        <OfflineIndicator />

        <MatterSwitcherBar
          matters={vault.matters.map((m) => ({
            id: m.id,
            profile: m.workspace.profile,
            exhibitCount: m.workspace.exhibits.length,
            paragraphCount: m.workspace.paragraphs.length,
            updatedAt: m.updatedAt,
          }))}
          activeMatterId={activeMatter.id}
          onSelectMatter={handleSelectMatter}
          onCreateBlankMatter={handleCreateBlankMatter}
          onDuplicateActiveMatter={handleDuplicateActiveMatter}
          onDeleteActiveMatter={handleDeleteActiveMatter}
          onLockPrivacy={() => setPrivacyLocked(true)}
        />

        <GlobalCaseSearch
          profile={workspace.profile}
          exhibits={workspace.exhibits}
          paragraphs={workspace.paragraphs}
          oralOutline={workspace.oralOutline}
          witnesses={workspace.witnesses}
          witnessStatements={workspace.witnessStatements}
          witnessQuestions={workspace.witnessQuestions}
          claimItems={workspace.claimItems}
          serviceLog={workspace.serviceLog}
          subpoenas={workspace.subpoenas}
          scottResponses={workspace.scottResponses}
          customScottIssues={workspace.customScottIssues}
          hearingNotes={workspace.hearingNotes}
          submissionPoints={workspace.submissionPoints}
          recordingExcerpts={workspace.recordingExcerpts}
          contradictions={workspace.contradictions}
          objections={workspace.objections}
          courtDirections={workspace.courtDirections}
          disbursements={workspace.disbursements}
          onSelectResult={handleSearchSelect}
        />

        {activeTab === 'briefing' && (
          <MissionBriefing
            profile={workspace.profile}
            exhibits={workspace.exhibits}
            paragraphs={workspace.paragraphs}
            checklist={workspace.checklist}
            witnesses={workspace.witnesses}
            witnessStatements={workspace.witnessStatements}
            oralOutline={workspace.oralOutline}
            claimItems={workspace.claimItems}
            claimSettings={workspace.claimSettings}
            serviceLog={workspace.serviceLog}
            subpoenas={workspace.subpoenas}
            packingState={workspace.packingState}
            limitationState={workspace.limitationState}
            postHearing={workspace.postHearing}
            courtDirections={workspace.courtDirections}
            onNavigate={handleNavigate}
            onUpdateHearingDate={(nextHearingDate) =>
              handleUpdateProfile({ ...workspace.profile, hearingDate: nextHearingDate })
            }
            onToggleChecklist={handleToggleChecklist}
            onStartBlank={handleStartBlank}
            onLoadSample={handleLoadSample}
            onOpenTriageWizard={() => setTriageWizardOpen(true)}
            onDownloadLawyerBrief={handleDownloadLawyerBrief}
            onOpenDutyLawyerCard={() => openExportModal('duty')}
            isBlankCase={isBlankCase}
          />
        )}

        {activeTab === 'intake' && (
          <CaseIntake
            profile={workspace.profile}
            checklist={workspace.checklist}
            exhibits={workspace.exhibits}
            paragraphs={workspace.paragraphs}
            witnesses={workspace.witnesses}
            witnessStatements={workspace.witnessStatements}
            witnessQuestions={workspace.witnessQuestions}
            claimItems={workspace.claimItems}
            claimSettings={workspace.claimSettings}
            serviceLog={workspace.serviceLog}
            subpoenas={workspace.subpoenas}
            scottResponses={workspace.scottResponses}
            customScottIssues={workspace.customScottIssues}
            settlementDraft={workspace.settlementDraft}
            preActionDraft={workspace.preActionDraft}
            submissionPoints={workspace.submissionPoints}
            consentOrdersDraft={workspace.consentOrdersDraft}
            proofMatrix={workspace.proofMatrix}
            recordingExcerpts={workspace.recordingExcerpts}
            limitationState={workspace.limitationState}
            feeWaiver={workspace.feeWaiver}
            postHearing={workspace.postHearing}
            contradictions={workspace.contradictions}
            discoveryEntries={workspace.discoveryEntries}
            noticeRequests={workspace.noticeRequests}
            interlocutoryDraft={workspace.interlocutoryDraft}
            disbursements={workspace.disbursements}
            courtDirections={workspace.courtDirections}
            objections={workspace.objections}
            opsTabRequest={caseIntakeOpsRequest}
            onOpenTriageWizard={() => setTriageWizardOpen(true)}
            onUpdateProfile={handleUpdateProfile}
            onToggleChecklist={handleToggleChecklist}
            onAddChecklistItem={handleAddChecklistItem}
            onDeleteChecklistItem={handleDeleteChecklistItem}
            onAddWitness={handleAddWitness}
            onUpdateWitness={handleUpdateWitness}
            onDeleteWitness={handleDeleteWitness}
            onAddWitnessStatement={handleAddWitnessStatement}
            onUpdateWitnessStatement={handleUpdateWitnessStatement}
            onDeleteWitnessStatement={handleDeleteWitnessStatement}
            onAddWitnessQuestion={handleAddWitnessQuestion}
            onUpdateWitnessQuestion={handleUpdateWitnessQuestion}
            onDeleteWitnessQuestion={handleDeleteWitnessQuestion}
            onMoveWitnessQuestion={handleMoveWitnessQuestion}
            onAddClaimItem={handleAddClaimItem}
            onUpdateClaimItem={handleUpdateClaimItem}
            onDeleteClaimItem={handleDeleteClaimItem}
            onUpdateClaimSettings={handleUpdateClaimSettings}
            onAddServiceEntry={handleAddServiceEntry}
            onUpdateServiceEntry={handleUpdateServiceEntry}
            onDeleteServiceEntry={handleDeleteServiceEntry}
            onAddSubpoena={handleAddSubpoena}
            onUpdateSubpoena={handleUpdateSubpoena}
            onDeleteSubpoena={handleDeleteSubpoena}
            onUpdateScottResponse={handleUpdateScottResponse}
            onAddCustomScottIssue={handleAddCustomScottIssue}
            onUpdateCustomScottIssue={handleUpdateCustomScottIssue}
            onDeleteCustomScottIssue={handleDeleteCustomScottIssue}
            onUpdateSettlementDraft={handleUpdateSettlementDraft}
            onUpdatePreActionDraft={handleUpdatePreActionDraft}
            onAddSubmissionPoint={handleAddSubmissionPoint}
            onUpdateSubmissionPoint={handleUpdateSubmissionPoint}
            onDeleteSubmissionPoint={handleDeleteSubmissionPoint}
            onUpdateConsentOrdersDraft={handleUpdateConsentOrdersDraft}
            onUpdateProofMatrix={handleUpdateProofMatrix}
            onAddRecordingExcerpt={handleAddRecordingExcerpt}
            onDeleteRecordingExcerpt={handleDeleteRecordingExcerpt}
            onUpdateLimitationState={handleUpdateLimitationState}
            onUpdateFeeWaiver={handleUpdateFeeWaiver}
            onUpdatePostHearing={handleUpdatePostHearing}
            onAddContradiction={handleAddContradiction}
            onDeleteContradiction={handleDeleteContradiction}
            onAddDiscoveryEntry={handleAddDiscoveryEntry}
            onDeleteDiscoveryEntry={handleDeleteDiscoveryEntry}
            onAddNoticeRequest={handleAddNoticeRequest}
            onDeleteNoticeRequest={handleDeleteNoticeRequest}
            onUpdateInterlocutoryDraft={handleUpdateInterlocutoryDraft}
            onAddDisbursement={handleAddDisbursement}
            onToggleDisbursementReceipt={handleToggleDisbursementReceipt}
            onDeleteDisbursement={handleDeleteDisbursement}
            onAddCourtDirection={handleAddCourtDirection}
            onUpdateCourtDirection={handleUpdateCourtDirection}
            onDeleteCourtDirection={handleDeleteCourtDirection}
            onAddObjection={handleAddObjection}
            onUpdateObjection={handleUpdateObjection}
            onDeleteObjection={handleDeleteObjection}
          />
        )}

        {activeTab === 'evidence' && (
          <EvidenceLedger
            profile={workspace.profile}
            exhibits={workspace.exhibits}
            onAddExhibit={handleAddExhibit}
            onUpdateExhibit={handleUpdateExhibit}
            onRenumberExhibitsChronologically={handleRenumberExhibitsChronologically}
            onToggleVerified={handleToggleExhibitVerified}
            onDeleteExhibit={handleDeleteExhibit}
          />
        )}

        {activeTab === 'chronology' && (
          <ChronologyView
            profile={workspace.profile}
            exhibits={workspace.exhibits}
            paragraphs={workspace.paragraphs}
            witnessStatements={workspace.witnessStatements}
            serviceLog={workspace.serviceLog}
            subpoenas={workspace.subpoenas}
            limitationState={workspace.limitationState}
            postHearing={workspace.postHearing}
            courtDirections={workspace.courtDirections}
            onAddExhibit={handleAddExhibit}
            onAddCourtDirection={handleAddCourtDirection}
            onToggleVerified={handleToggleExhibitVerified}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'affidavit' && (
          <AffidavitBuilder
            profile={workspace.profile}
            exhibits={workspace.exhibits}
            paragraphs={workspace.paragraphs}
            snapshots={workspace.affidavitHistory}
            witnessStatements={workspace.witnessStatements}
            claimItems={workspace.claimItems}
            oralOutline={workspace.oralOutline}
            onUpdateProfile={handleUpdateProfile}
            onAddParagraph={handleAddParagraph}
            onAddParagraphsBatch={handleAddParagraphsBatch}
            onUpdateParagraph={handleUpdateParagraph}
            onDeleteParagraph={handleDeleteParagraph}
            onMoveParagraph={handleMoveParagraph}
            onSaveSnapshot={handleSaveAffidavitSnapshot}
            onRestoreSnapshot={handleRestoreAffidavitSnapshot}
            onDeleteSnapshot={handleDeleteAffidavitSnapshot}
          />
        )}

        {activeTab === 'protocol' && (
          <CourtroomProtocol
            profile={workspace.profile}
            exhibits={workspace.exhibits}
            paragraphs={workspace.paragraphs}
            oralOutline={workspace.oralOutline}
            witnesses={workspace.witnesses}
            witnessStatements={workspace.witnessStatements}
            witnessQuestions={workspace.witnessQuestions}
            claimItems={workspace.claimItems}
            claimSettings={workspace.claimSettings}
            serviceLog={workspace.serviceLog}
            subpoenas={workspace.subpoenas}
            scottResponses={workspace.scottResponses}
            customScottIssues={workspace.customScottIssues}
            feeWaiver={workspace.feeWaiver}
            hearingNotes={workspace.hearingNotes}
            onAddHearingNote={handleAddHearingNote}
            onUpdateHearingNote={handleUpdateHearingNote}
            onDeleteHearingNote={handleDeleteHearingNote}
            onConvertHearingNoteToChecklist={handleConvertHearingNoteToChecklist}
            onUpdateOralOutline={handleUpdateOralOutline}
            carryCheckedIds={workspace.carryChecklistIds}
            onToggleCarryItem={handleToggleCarryItem}
            onResetCarryChecklist={handleResetCarryChecklist}
            packingState={workspace.packingState}
            onUpdatePackingState={handleUpdatePackingState}
            onOpenHearingConsole={() => setHearingConsoleOpen(true)}
            onOpenDutyLawyerCard={() => openExportModal('duty')}
          />
        )}
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1 max-w-2xl">
            <p className="font-semibold text-slate-800">
              Court Buddy — People&apos;s Legal Shield Australia
            </p>
            <p className="leading-relaxed">
              General Australian procedural information and self-represented document workspace.
              Not legal advice. All case data remains stored locally in your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 shrink-0">
            <span className="tabular-nums text-slate-600" aria-live="polite">
              {autoSave.status === 'error'
                ? 'Local storage unavailable'
                : autoSave.status === 'saving'
                  ? 'Saving draft…'
                  : autoSave.status === 'pending'
                    ? 'Unsaved edits'
                    : autoSave.lastSavedAt
                      ? `Auto-saved ${formatSavedTime(autoSave.lastSavedAt)}`
                      : 'Auto-save every 30s'}
            </span>
            <button
              type="button"
              onClick={() => autoSave.saveNow()}
              className="text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
            >
              Save now
            </button>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => openExportModal('backup')}
              className="text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
            >
              Backup / Restore (.json)
            </button>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="tabular-nums">
              {activeJur.legalAidName}:{' '}
              <strong className="font-mono text-slate-800">{activeJur.legalAidPhone}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <button
              type="button"
              onClick={isBlankCase ? handleLoadSample : handleStartBlank}
              className="text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
            >
              {isBlankCase ? 'Load Sample Matter' : 'Reset Workspace'}
            </button>
          </div>
        </div>
      </footer>

      {/* Compiled Case Brief Export & JSON Backup Modal */}
      <ExportPackModal
        isOpen={exportOpen}
        initialMode={exportInitialMode}
        onClose={() => setExportOpen(false)}
        profile={workspace.profile}
        exhibits={workspace.exhibits}
        paragraphs={workspace.paragraphs}
        checklist={workspace.checklist}
        oralOutline={workspace.oralOutline}
        claimItems={workspace.claimItems}
        claimSettings={workspace.claimSettings}
        witnesses={workspace.witnesses}
        witnessQuestions={workspace.witnessQuestions}
        serviceLog={workspace.serviceLog}
        subpoenas={workspace.subpoenas}
        scottResponses={workspace.scottResponses}
        customScottIssues={workspace.customScottIssues}
        hearingNotes={workspace.hearingNotes}
        submissionPoints={workspace.submissionPoints}
        recordingExcerpts={workspace.recordingExcerpts}
        contradictions={workspace.contradictions}
        objections={workspace.objections}
        courtDirections={workspace.courtDirections}
        disbursements={workspace.disbursements}
        limitationState={workspace.limitationState}
        workspaceSnapshot={workspace}
        allMattersVault={vault}
        matterCount={vault.matters.length}
        onRestoreWorkspace={handleRestoreWorkspaceFromBackup}
        onImportAsNewMatter={handleImportAsNewMatter}
        onRestoreFullVault={handleRestoreFullVault}
      />

      {/* Distraction-Free Hearing Room Console */}
      <HearingRoomConsoleModal
        isOpen={hearingConsoleOpen}
        onClose={() => setHearingConsoleOpen(false)}
        profile={workspace.profile}
        exhibits={workspace.exhibits}
        oralOutline={workspace.oralOutline}
        witnesses={workspace.witnesses}
        witnessQuestions={workspace.witnessQuestions}
        contradictions={workspace.contradictions}
        submissionPoints={workspace.submissionPoints}
        objections={workspace.objections}
        hearingNotes={workspace.hearingNotes}
        onAddHearingNote={handleAddHearingNote}
        onToggleQuestionAsked={(id, asked) => handleUpdateWitnessQuestion(id, { asked })}
        onOpenDutyLawyerCard={() => {
          setHearingConsoleOpen(false);
          openExportModal('duty');
        }}
      />

      {/* 60-Second Australian Matter Triage Wizard */}
      <MatterTriageWizardModal
        isOpen={triageWizardOpen}
        onClose={() => setTriageWizardOpen(false)}
        currentProfile={workspace.profile}
        onApplyTriage={handleApplyTriageWizard}
      />

      {/* Quick-Lock Privacy Cover Screen (Ctrl+Shift+L) */}
      <PrivacyLockOverlay
        isLocked={privacyLocked}
        sessionPin={privacyPin}
        onUnlock={() => setPrivacyLocked(false)}
        onSetSessionPin={setPrivacyPin}
      />
    </div>
  );
}
