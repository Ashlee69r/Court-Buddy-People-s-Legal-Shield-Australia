export type JurisdictionCode =
  | 'NSW'
  | 'VIC'
  | 'QLD'
  | 'WA'
  | 'SA'
  | 'TAS'
  | 'ACT'
  | 'NT'
  | 'FED';

export type MatterCategory =
  | 'Tenancy & Residential'
  | 'Civil Debt & Contract'
  | 'Consumer & Tribunal'
  | 'Employment & Workplace'
  | 'Family & Parenting'
  | 'Personal Safety / Intervention';

export type LitigantRole = 'Applicant / Plaintiff' | 'Respondent / Defendant';

export type EvidenceCategory =
  | 'Correspondence'
  | 'Financial Record'
  | 'Statutory Notice'
  | 'Photograph / Media'
  | 'Witness Record'
  | 'Contract / Lease';

export type AdmissibilityStatus =
  | 'Original Held'
  | 'Certified Copy'
  | 'Electronic Record'
  | 'Needs Subpoena';

export interface CaseProfile {
  caseTitle: string;
  fileNumber: string;
  jurisdiction: JurisdictionCode;
  courtTier: string;
  registryLocation: string;
  matterCategory: MatterCategory;
  litigantRole: LitigantRole;
  litigantName: string;
  litigantOccupation: string;
  litigantAddress: string;
  opposingParty: string;
  hearingDate: string;
  filingDeadline: string;
  ordersSought: string;
  oathType: 'Affirmed' | 'Sworn';
}

export interface EvidenceExhibit {
  id: string;
  exhibitCode: string;
  date: string;
  title: string;
  category: EvidenceCategory;
  factProved: string;
  admissibility: AdmissibilityStatus;
  pageCount: number;
  verified: boolean;
}

export interface AffidavitParagraph {
  id: string;
  heading: string;
  body: string;
  linkedExhibitCode?: string;
  linkedExhibitCodes?: string[];
}

export interface AffidavitSnapshot {
  id: string;
  label: string;
  createdAt: string;
  paragraphs: AffidavitParagraph[];
}

export interface HygieneFinding {
  severity: 'caution' | 'review';
  ruleRef: string;
  message: string;
  suggestion: string;
}

export interface ChecklistItem {
  id: string;
  stage: 'Filing & Service' | 'Evidence & Subpoena' | 'Court Book' | 'Hearing Day';
  label: string;
  detail: string;
  completed: boolean;
}

export interface OralOutline {
  openingStatement: string;
  keyIssues: string;
  evidenceSummary: string;
  closingOrders: string;
}

export type WitnessCategory =
  | 'Fact / Eyewitness'
  | 'Expert / Trade Specialist'
  | 'Official / Records Custodian'
  | 'Character / Support';

export type WitnessAttendanceStatus =
  | 'Confirmed Available'
  | 'Statement / Affidavit Only'
  | 'Pending Confirmation'
  | 'Subpoena / Summons Required';

export type WitnessContactMethod =
  | 'Phone Call'
  | 'Email'
  | 'SMS / Text'
  | 'Registered Post'
  | 'In Person'
  | 'Subpoena / Summons Served';

export interface WitnessContactLogEntry {
  id: string;
  date: string;
  method: WitnessContactMethod;
  summary: string;
}

export interface WitnessRecord {
  id: string;
  fullName: string;
  relationshipOrRole: string;
  category: WitnessCategory;
  phone: string;
  email: string;
  addressOrOrg: string;
  attendanceStatus: WitnessAttendanceStatus;
  statementObtained: boolean;
  testimonyRelevance: string;
  contactLog?: WitnessContactLogEntry[];
}

export type WitnessStatementStatus =
  | 'Draft'
  | 'Ready for Signature'
  | 'Signed / Witnessed';

export interface WitnessStatementAttachment {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface WitnessStatement {
  id: string;
  witnessId: string;
  title: string;
  dateTaken: string;
  status: WitnessStatementStatus;
  summaryBody: string;
  linkedExhibitCodes: string[];
  attachment?: WitnessStatementAttachment;
  updatedAt: string;
}

export interface JurisdictionSpec {
  code: JurisdictionCode;
  name: string;
  courtTiers: string[];
  proceduralRules: string;
  evidenceAct: string;
  feeWaiverNote: string;
  legalAidName: string;
  legalAidPhone: string;
  legalAidHours: string;
  dutyLawyerNote: string;
}

export interface CustomPackingItem {
  id: string;
  label: string;
  detail: string;
  pages: number;
}

export interface CourtPackingState {
  selectedDocIds: string[];
  selectedExhibitIds: string[];
  packedItemIds: string[];
  copySets: 1 | 3;
  customItems: CustomPackingItem[];
}

export type QuestionMode = 'Cross-Examination' | 'Examination-in-Chief';

export interface WitnessQuestion {
  id: string;
  witnessId: string;
  mode: QuestionMode;
  topic: string;
  questionText: string;
  targetFact: string;
  linkedExhibitCode?: string;
  asked: boolean;
  witnessAnswer?: string;
}

export type ClaimLineCategory =
  | 'Rent Reduction / Refund'
  | 'Direct Financial Loss'
  | 'Repair / Rectification'
  | 'Unpaid Wages / Entitlements'
  | 'Filing & Service Fees'
  | 'Other Compensation';

export interface ClaimLineItem {
  id: string;
  category: ClaimLineCategory;
  description: string;
  amount: number;
  linkedExhibitCode?: string;
  incurredDate?: string;
  includeInterest: boolean;
}

export interface ClaimCalculationSettings {
  annualInterestRate: number;
  interestEndDate: string;
  applyInterest: boolean;
}

export type FilingServiceAction =
  | 'Filed at Registry'
  | 'Served on Opposing Party'
  | 'Filed & Served';

export type ServiceMethod =
  | 'Court Online Portal'
  | 'Email Service'
  | 'Registered / Express Post'
  | 'Personal Service'
  | 'In-Person Registry Counter';

export interface ServiceFilingEntry {
  id: string;
  documentName: string;
  action: FilingServiceAction;
  date: string;
  method: ServiceMethod;
  recipientOrRegistry: string;
  receiptOrRef: string;
  proofHeld: boolean;
  notes: string;
}

export type SubpoenaKind =
  | 'Subpoena to Produce'
  | 'Subpoena to Attend & Give Evidence'
  | 'Subpoena to Attend & Produce';

export type SubpoenaStatus =
  | 'Preparation'
  | 'Issued by Registry'
  | 'Served'
  | 'Produced / Complied';

export interface SubpoenaRecord {
  id: string;
  sourceType: 'exhibit' | 'witness' | 'custom';
  sourceId?: string;
  kind: SubpoenaKind;
  addressee: string;
  scheduleSummary: string;
  issueDate: string;
  lastServiceDate: string;
  returnDate: string;
  conductMoneyAmount: number;
  conductMoneyPaid: boolean;
  status: SubpoenaStatus;
  notes: string;
}

export type WorkspaceTab =
  | 'briefing'
  | 'intake'
  | 'evidence'
  | 'chronology'
  | 'affidavit'
  | 'protocol';

export type CaseIntakeOpsTab =
  | 'witnesses'
  | 'claims'
  | 'forum'
  | 'scott'
  | 'preaction'
  | 'settlement'
  | 'submissions'
  | 'consent'
  | 'proofmatrix'
  | 'contradictions'
  | 'objections'
  | 'discovery'
  | 'interlocutory'
  | 'disbursements'
  | 'directions'
  | 'recordings'
  | 'deadlines'
  | 'feewaiver'
  | 'efiling'
  | 'forms'
  | 'service'
  | 'subpoenas'
  | 'posthearing';

export type ScottItemStatus = 'In Dispute' | 'Partly Agreed' | 'Agreed';

export interface ScottScheduleResponse {
  claimItemId: string;
  opposingPosition: string;
  opposingAmount: number;
  rebuttalNote: string;
  status: ScottItemStatus;
}

export interface CustomScottIssue {
  id: string;
  issueTitle: string;
  applicantPosition: string;
  applicantAmount: number;
  opposingPosition: string;
  opposingAmount: number;
  linkedExhibitCode?: string;
  rebuttalNote: string;
  status: ScottItemStatus;
}

export type SettlementOfferKind =
  | 'Calderbank Offer (Without Prejudice Save as to Costs)'
  | 'Formal Statutory Offer of Compromise (Court Rules)'
  | 'Informal Without-Prejudice Settlement Proposal';

export interface SettlementOfferDraft {
  offerKind: SettlementOfferKind;
  offerDate: string;
  proposedAmount: number;
  openDays: number;
  paymentDays: number;
  includeMutualRelease: boolean;
  eachPartyOwnCosts: boolean;
  keyReasons: string;
  nonMonetaryTerms: string;
}

export type PreActionNoticeKind =
  | 'Formal Letter of Demand'
  | 'Pre-Action Genuine Steps Notice'
  | 'Notice of Breach & Rectification Demand';

export interface PreActionNoticeDraft {
  noticeKind: PreActionNoticeKind;
  noticeDate: string;
  responseDays: number;
  breachSummary: string;
  remedyRequested: string;
  includeClaimBreakdown: boolean;
  includeGenuineStepsClause: boolean;
  paymentDetails: string;
}

export interface SubmissionPoint {
  id: string;
  issueTitle: string;
  statutoryBasis: string;
  argumentBody: string;
  linkedParagraphNumbers: number[];
  linkedExhibitCodes: string[];
}

export interface ConsentOrderItem {
  id: string;
  orderText: string;
}

export interface ConsentOrdersDraft {
  documentTitle: 'Short Minutes of Order' | 'Terms of Settlement & Consent Orders';
  paymentScheduleNote: string;
  includeDefaultClause: boolean;
  includeNoCostsClause: boolean;
  includeConfidentialityClause: boolean;
  orders: ConsentOrderItem[];
}

export interface ProofElementLink {
  exhibitCodes: string[];
  paraNumbers: number[];
  notes: string;
}

export interface ProofMatrixState {
  causeId: string;
  elementLinks: Record<string, ProofElementLink>;
}

export interface RecordingExcerptEntry {
  id: string;
  sourceTitle: string;
  recordedDate: string;
  timestampRange: string;
  speaker: string;
  transcriptQuote: string;
  linkedExhibitCode?: string;
  allPartiesConsented: boolean;
  notes: string;
}

export type FeeWaiverPathway = 'concession' | 'legalaid' | 'hardship';

export interface FeeWaiverProfile {
  pathway: FeeWaiverPathway;
  concessionCardType: string;
  fortnightlyNetIncome: number;
  fortnightlyHousingCost: number;
  fortnightlyLivingExpenses: number;
  liquidSavings: number;
  dependantsCount: number;
  hardshipNotes: string;
}

export type HearingNoteKind =
  | 'Bench Direction'
  | 'Opposing Admission'
  | 'Ruling / Order'
  | 'Exhibit Tendered'
  | 'General Note';

export type ExhibitTenderStatus =
  | 'Admitted'
  | 'Marked for Identification (MFI)'
  | 'Objected / Deferred'
  | 'Not Yet Tendered';

export interface HearingDayNote {
  id: string;
  timestamp: string;
  kind: HearingNoteKind;
  text: string;
  linkedExhibitCode?: string;
  courtMarking?: string;
  tenderStatus?: ExhibitTenderStatus;
  convertedToChecklist?: boolean;
}

export type PostHearingOutcome =
  | 'Pending Hearing'
  | 'Orders in My Favour'
  | 'Consent Orders / Settled'
  | 'Partial Success'
  | 'Dismissed / Adverse Orders'
  | 'Reserved Decision';

export type EnforcementPathway =
  | 'Not Needed / Paid in Full'
  | 'Letter of Demand (Post-Judgment)'
  | 'Examination Notice / Financial Disclosure'
  | 'Instalment Order'
  | 'Garnishee Order (Wages / Bank)'
  | 'Writ for Levy of Property / Warrant';

export interface PostHearingRecord {
  outcome: PostHearingOutcome;
  judgmentDate: string;
  amountAwarded: number;
  paymentDueDate: string;
  amountReceived: number;
  enforcementStep: EnforcementPathway;
  ordersSummary: string;
  appealNotes: string;
}

export interface LimitationCheckState {
  causeId: string;
  incidentDate: string;
  notes: string;
}

export interface OpposingContradiction {
  id: string;
  sourceDoc: string;
  opposingClaim: string;
  rebuttalFact: string;
  linkedExhibitCode?: string;
  linkedParagraphNumber?: number;
  crossExamPrompt: string;
  severity: 'Critical' | 'Moderate' | 'Minor';
}

export type DiscoveryPrivilegePart =
  | 'Part 1 — Produced'
  | 'Part 2 — Privileged / Objected'
  | 'Part 3 — Formerly Held';

export interface DiscoveryDocumentEntry {
  id: string;
  docRef: string;
  date: string;
  description: string;
  part: DiscoveryPrivilegePart;
  privilegeGround?: string;
  linkedExhibitCode?: string;
}

export interface NoticeToProduceRequest {
  id: string;
  itemNumber: number;
  description: string;
  dateRange: string;
  relevanceReason: string;
  referencedInOpposingDoc: string;
}

export type InterlocutoryKind =
  | 'Adjournment of Hearing'
  | 'Extension of Filing Time'
  | 'Audio-Visual Link (AVL / Phone) Attendance'
  | 'Set Aside Default Judgment'
  | 'Substituted Service'
  | 'Stay of Execution (Pending Appeal / Set-Aside)';

export interface InterlocutoryDraft {
  kind: InterlocutoryKind;
  applicationDate: string;
  targetDateOrDeadline: string;
  requestedNewDate: string;
  consentSought: boolean;
  opposingConsentStatus: 'Not Yet Asked' | 'Consented' | 'Refused' | 'No Response';
  factualGrounds: string;
  prejudiceAndFairness: string;
  arguableDefenceSummary: string;
  supportingExhibitCodes: string[];
}

export type DisbursementCategory =
  | 'Court / Registry Filing Fee'
  | 'Process Server / Service Fee'
  | 'Subpoena Conduct Money'
  | 'Expert Witness / Report Fee'
  | 'Transcript / Audio Copy'
  | 'Printing & Court Book Binding'
  | 'Litigation Travel / Parking'
  | 'Personal Time / Lost Wages (Caution)';

export interface DisbursementEntry {
  id: string;
  date: string;
  category: DisbursementCategory;
  description: string;
  supplierOrRegistry: string;
  amount: number;
  receiptRef: string;
  receiptHeld: boolean;
  linkedExhibitCode?: string;
}

export type CourtDirectionParty = 'Applicant' | 'Respondent' | 'Joint' | 'Third Party';
export type CourtDirectionStatus = 'Pending' | 'Completed' | 'Overdue / Breach';

export interface CourtDirectionEntry {
  id: string;
  orderNumber: string;
  madeDate: string;
  dueDate: string;
  dueTime: string;
  party: CourtDirectionParty;
  orderText: string;
  status: CourtDirectionStatus;
  complianceNote: string;
}

export type EvidenceObjectionGround =
  | 's 55–56 Irrelevance'
  | 's 59 Hearsay'
  | 's 76 Opinion / Legal Conclusion'
  | 's 131 Settlement / Mediation Privilege'
  | 's 135 Unfairly Prejudicial / Misleading'
  | 's 48 Unauthenticated / Incomplete Copy'
  | 's 118–119 Client Legal Privilege'
  | 'Form / Argumentative / Speculation';

export type ObjectionRulingStatus =
  | 'Pending Ruling'
  | 'Upheld (Struck Out)'
  | 'Admitted (Limited Weight)'
  | 'Withdrawn';

export interface OpposingObjectionEntry {
  id: string;
  opposingDocument: string;
  paragraphRef: string;
  quotedPassage: string;
  ground: EvidenceObjectionGround;
  basisAndRulingSought: string;
  status: ObjectionRulingStatus;
}

export interface CasePackExtras {
  claimItems?: ClaimLineItem[];
  claimSettings?: ClaimCalculationSettings;
  witnesses?: WitnessRecord[];
  witnessQuestions?: WitnessQuestion[];
  serviceLog?: ServiceFilingEntry[];
  subpoenas?: SubpoenaRecord[];
  scottResponses?: Record<string, ScottScheduleResponse>;
  customScottIssues?: CustomScottIssue[];
  hearingNotes?: HearingDayNote[];
  submissionPoints?: SubmissionPoint[];
  recordingExcerpts?: RecordingExcerptEntry[];
  contradictions?: OpposingContradiction[];
  objections?: OpposingObjectionEntry[];
  courtDirections?: CourtDirectionEntry[];
  disbursements?: DisbursementEntry[];
}



