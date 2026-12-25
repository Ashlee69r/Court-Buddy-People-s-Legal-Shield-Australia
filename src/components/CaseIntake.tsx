import { FormEvent, useEffect, useState } from 'react';
import { Check, Compass, Plus, Trash2 } from 'lucide-react';
import {
  CATEGORY_STATUTE_GUIDANCE,
  JURISDICTIONS,
  MATTER_CATEGORIES,
} from '../data/australianLegalData';
import {
  AffidavitParagraph,
  CaseIntakeOpsTab,
  CaseProfile,
  ChecklistItem,
  ClaimCalculationSettings,
  ClaimLineItem,
  ConsentOrdersDraft,
  CourtDirectionEntry,
  CustomScottIssue,
  DisbursementEntry,
  DiscoveryDocumentEntry,
  EvidenceExhibit,
  FeeWaiverProfile,
  InterlocutoryDraft,
  JurisdictionCode,
  LimitationCheckState,
  LitigantRole,
  MatterCategory,
  NoticeToProduceRequest,
  OpposingContradiction,
  OpposingObjectionEntry,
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
} from '../types/legal';
import {
  computeChecklistPriorities,
  getPriorityTextClass,
} from '../utils/hearingPriority';
import { CalderbankBuilderSection } from './CalderbankBuilderSection';
import { CauseOfActionMatrixSection } from './CauseOfActionMatrixSection';
import { ClaimCalculatorSection } from './ClaimCalculatorSection';
import { ConsentOrdersSection } from './ConsentOrdersSection';
import { ContradictionMatrixSection } from './ContradictionMatrixSection';
import { CourtDirectionsSection } from './CourtDirectionsSection';
import { DisbursementsScheduleSection } from './DisbursementsScheduleSection';
import { DiscoveryNoticeSection } from './DiscoveryNoticeSection';
import { EFilingGuideSection } from './EFilingGuideSection';
import { EvidentiaryObjectionsSection } from './EvidentiaryObjectionsSection';
import { FeeWaiverHelperSection } from './FeeWaiverHelperSection';
import { ForumLimitCheckerSection } from './ForumLimitCheckerSection';
import { InterlocutoryBuilderSection } from './InterlocutoryBuilderSection';
import { LimitationCalculatorSection } from './LimitationCalculatorSection';
import { OfficialFormsSection } from './OfficialFormsSection';
import { PostHearingTrackerSection } from './PostHearingTrackerSection';
import { PreActionNoticeSection } from './PreActionNoticeSection';
import { RecordingExcerptLogSection } from './RecordingExcerptLogSection';
import { ScottScheduleSection } from './ScottScheduleSection';
import { ServiceFilingLogSection } from './ServiceFilingLogSection';
import { SubpoenaTrackerSection } from './SubpoenaTrackerSection';
import { WitnessManagement } from './WitnessManagement';
import { WrittenSubmissionsSection } from './WrittenSubmissionsSection';

interface CaseIntakeProps {
  profile: CaseProfile;
  checklist: ChecklistItem[];
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  witnesses: WitnessRecord[];
  witnessStatements: WitnessStatement[];
  witnessQuestions: WitnessQuestion[];
  claimItems: ClaimLineItem[];
  claimSettings: ClaimCalculationSettings;
  serviceLog: ServiceFilingEntry[];
  subpoenas: SubpoenaRecord[];
  onUpdateProfile: (next: CaseProfile) => void;
  onToggleChecklist: (id: string) => void;
  onAddChecklistItem: (stage: ChecklistItem['stage'], label: string, detail: string) => void;
  onDeleteChecklistItem: (id: string) => void;
  onAddWitness: (witness: Omit<WitnessRecord, 'id'>) => void;
  onUpdateWitness: (id: string, patch: Partial<Omit<WitnessRecord, 'id'>>) => void;
  onDeleteWitness: (id: string) => void;
  onAddWitnessStatement: (
    statement: Omit<WitnessStatement, 'id' | 'updatedAt'>
  ) => void;
  onUpdateWitnessStatement: (
    id: string,
    patch: Partial<Omit<WitnessStatement, 'id'>>
  ) => void;
  onDeleteWitnessStatement: (id: string) => void;
  onAddWitnessQuestion: (question: Omit<WitnessQuestion, 'id'>) => void;
  onUpdateWitnessQuestion: (
    id: string,
    patch: Partial<Omit<WitnessQuestion, 'id'>>
  ) => void;
  onDeleteWitnessQuestion: (id: string) => void;
  onMoveWitnessQuestion: (id: string, direction: -1 | 1) => void;
  onAddClaimItem: (item: Omit<ClaimLineItem, 'id'>) => void;
  onUpdateClaimItem: (id: string, patch: Partial<Omit<ClaimLineItem, 'id'>>) => void;
  onDeleteClaimItem: (id: string) => void;
  onUpdateClaimSettings: (next: ClaimCalculationSettings) => void;
  onAddServiceEntry: (entry: Omit<ServiceFilingEntry, 'id'>) => void;
  onUpdateServiceEntry: (id: string, patch: Partial<Omit<ServiceFilingEntry, 'id'>>) => void;
  onDeleteServiceEntry: (id: string) => void;
  onAddSubpoena: (record: Omit<SubpoenaRecord, 'id'>) => void;
  onUpdateSubpoena: (id: string, patch: Partial<Omit<SubpoenaRecord, 'id'>>) => void;
  onDeleteSubpoena: (id: string) => void;
  scottResponses: Record<string, ScottScheduleResponse>;
  customScottIssues: CustomScottIssue[];
  onUpdateScottResponse: (claimItemId: string, next: ScottScheduleResponse) => void;
  onAddCustomScottIssue: (issue: Omit<CustomScottIssue, 'id'>) => void;
  onUpdateCustomScottIssue: (id: string, patch: Partial<Omit<CustomScottIssue, 'id'>>) => void;
  onDeleteCustomScottIssue: (id: string) => void;
  settlementDraft: SettlementOfferDraft;
  onUpdateSettlementDraft: (next: SettlementOfferDraft) => void;
  preActionDraft: PreActionNoticeDraft;
  onUpdatePreActionDraft: (next: PreActionNoticeDraft) => void;
  submissionPoints: SubmissionPoint[];
  onAddSubmissionPoint: (pt: Omit<SubmissionPoint, 'id'>) => void;
  onUpdateSubmissionPoint: (id: string, patch: Partial<Omit<SubmissionPoint, 'id'>>) => void;
  onDeleteSubmissionPoint: (id: string) => void;
  consentOrdersDraft: ConsentOrdersDraft;
  onUpdateConsentOrdersDraft: (next: ConsentOrdersDraft) => void;
  proofMatrix: ProofMatrixState;
  onUpdateProofMatrix: (next: ProofMatrixState) => void;
  recordingExcerpts: RecordingExcerptEntry[];
  onAddRecordingExcerpt: (entry: Omit<RecordingExcerptEntry, 'id'>) => void;
  onDeleteRecordingExcerpt: (id: string) => void;
  limitationState: LimitationCheckState;
  onUpdateLimitationState: (next: LimitationCheckState) => void;
  feeWaiver: FeeWaiverProfile;
  onUpdateFeeWaiver: (next: FeeWaiverProfile) => void;
  postHearing: PostHearingRecord;
  onUpdatePostHearing: (next: PostHearingRecord) => void;
  contradictions: OpposingContradiction[];
  onAddContradiction: (item: Omit<OpposingContradiction, 'id'>) => void;
  onDeleteContradiction: (id: string) => void;
  discoveryEntries: DiscoveryDocumentEntry[];
  onAddDiscoveryEntry: (entry: Omit<DiscoveryDocumentEntry, 'id'>) => void;
  onDeleteDiscoveryEntry: (id: string) => void;
  noticeRequests: NoticeToProduceRequest[];
  onAddNoticeRequest: (req: Omit<NoticeToProduceRequest, 'id'>) => void;
  onDeleteNoticeRequest: (id: string) => void;
  interlocutoryDraft: InterlocutoryDraft;
  onUpdateInterlocutoryDraft: (next: InterlocutoryDraft) => void;
  disbursements: DisbursementEntry[];
  onAddDisbursement: (entry: Omit<DisbursementEntry, 'id'>) => void;
  onToggleDisbursementReceipt: (id: string) => void;
  onDeleteDisbursement: (id: string) => void;
  courtDirections: CourtDirectionEntry[];
  onAddCourtDirection: (entry: Omit<CourtDirectionEntry, 'id'>) => void;
  onUpdateCourtDirection: (id: string, patch: Partial<Omit<CourtDirectionEntry, 'id'>>) => void;
  onDeleteCourtDirection: (id: string) => void;
  objections: OpposingObjectionEntry[];
  onAddObjection: (entry: Omit<OpposingObjectionEntry, 'id'>) => void;
  onUpdateObjection: (id: string, patch: Partial<Omit<OpposingObjectionEntry, 'id'>>) => void;
  onDeleteObjection: (id: string) => void;
  onOpenTriageWizard?: () => void;
  opsTabRequest?: { tab: CaseIntakeOpsTab; nonce: number } | null;
}

type OpsStageId = 'strategy' | 'preaction' | 'evidence' | 'advocacy' | 'filing';

const OPS_STAGE_MAP: Record<CaseIntakeOpsTab, OpsStageId> = {
  forum: 'strategy',
  deadlines: 'strategy',
  proofmatrix: 'strategy',
  claims: 'strategy',
  scott: 'strategy',
  preaction: 'preaction',
  settlement: 'preaction',
  consent: 'preaction',
  feewaiver: 'preaction',
  objections: 'evidence',
  contradictions: 'evidence',
  discovery: 'evidence',
  subpoenas: 'evidence',
  recordings: 'evidence',
  witnesses: 'advocacy',
  submissions: 'advocacy',
  interlocutory: 'advocacy',
  directions: 'advocacy',
  efiling: 'filing',
  forms: 'filing',
  service: 'filing',
  disbursements: 'filing',
  posthearing: 'filing',
};

const CHECKLIST_STAGES: ChecklistItem['stage'][] = [
  'Filing & Service',
  'Evidence & Subpoena',
  'Court Book',
  'Hearing Day',
];

export function CaseIntake({
  profile,
  checklist,
  exhibits,
  paragraphs,
  witnesses,
  witnessStatements,
  witnessQuestions,
  claimItems,
  claimSettings,
  serviceLog,
  subpoenas,
  onUpdateProfile,
  onToggleChecklist,
  onAddChecklistItem,
  onDeleteChecklistItem,
  onAddWitness,
  onUpdateWitness,
  onDeleteWitness,
  onAddWitnessStatement,
  onUpdateWitnessStatement,
  onDeleteWitnessStatement,
  onAddWitnessQuestion,
  onUpdateWitnessQuestion,
  onDeleteWitnessQuestion,
  onMoveWitnessQuestion,
  onAddClaimItem,
  onUpdateClaimItem,
  onDeleteClaimItem,
  onUpdateClaimSettings,
  onAddServiceEntry,
  onUpdateServiceEntry,
  onDeleteServiceEntry,
  onAddSubpoena,
  onUpdateSubpoena,
  onDeleteSubpoena,
  scottResponses,
  customScottIssues,
  onUpdateScottResponse,
  onAddCustomScottIssue,
  onUpdateCustomScottIssue,
  onDeleteCustomScottIssue,
  settlementDraft,
  onUpdateSettlementDraft,
  preActionDraft,
  onUpdatePreActionDraft,
  submissionPoints,
  onAddSubmissionPoint,
  onUpdateSubmissionPoint,
  onDeleteSubmissionPoint,
  consentOrdersDraft,
  onUpdateConsentOrdersDraft,
  proofMatrix,
  onUpdateProofMatrix,
  recordingExcerpts,
  onAddRecordingExcerpt,
  onDeleteRecordingExcerpt,
  limitationState,
  onUpdateLimitationState,
  feeWaiver,
  onUpdateFeeWaiver,
  postHearing,
  onUpdatePostHearing,
  contradictions,
  onAddContradiction,
  onDeleteContradiction,
  discoveryEntries,
  onAddDiscoveryEntry,
  onDeleteDiscoveryEntry,
  noticeRequests,
  onAddNoticeRequest,
  onDeleteNoticeRequest,
  interlocutoryDraft,
  onUpdateInterlocutoryDraft,
  disbursements,
  onAddDisbursement,
  onToggleDisbursementReceipt,
  onDeleteDisbursement,
  courtDirections,
  onAddCourtDirection,
  onUpdateCourtDirection,
  onDeleteCourtDirection,
  objections,
  onAddObjection,
  onUpdateObjection,
  onDeleteObjection,
  onOpenTriageWizard,
  opsTabRequest,
}: CaseIntakeProps) {
  const initialOpsTab: CaseIntakeOpsTab = opsTabRequest?.tab ?? 'claims';
  const [opsTab, setOpsTab] = useState<CaseIntakeOpsTab>(initialOpsTab);
  const [activeStage, setActiveStage] = useState<OpsStageId>(OPS_STAGE_MAP[initialOpsTab]);
  const [stageFilter, setStageFilter] = useState<'All' | ChecklistItem['stage']>('All');
  const [newTaskLabel, setNewTaskLabel] = useState('');
  const [newTaskDetail, setNewTaskDetail] = useState('');
  const [newTaskStage, setNewTaskStage] = useState<ChecklistItem['stage']>('Filing & Service');

  useEffect(() => {
    if (opsTabRequest) {
      setOpsTab(opsTabRequest.tab);
      setActiveStage(OPS_STAGE_MAP[opsTabRequest.tab]);
    }
  }, [opsTabRequest]);

  const claimTotal = claimItems.reduce((sum, item) => sum + item.amount, 0);
  const trackedExIds = new Set(
    subpoenas.filter((s) => s.sourceType === 'exhibit' && s.sourceId).map((s) => s.sourceId)
  );
  const trackedWitIds = new Set(
    subpoenas.filter((s) => s.sourceType === 'witness' && s.sourceId).map((s) => s.sourceId)
  );
  const untrackedSubpoenaCount =
    exhibits.filter((e) => e.admissibility === 'Needs Subpoena' && !trackedExIds.has(e.id)).length +
    witnesses.filter(
      (w) => w.attendanceStatus === 'Subpoena / Summons Required' && !trackedWitIds.has(w.id)
    ).length;

  const handleAppendClaimToOrders = (formattedSummary: string) => {
    const existing = profile.ordersSought.trim();
    const nextOrders = existing ? `${existing}\n\n${formattedSummary}` : formattedSummary;
    onUpdateProfile({ ...profile, ordersSought: nextOrders });
  };

  const jur = JURISDICTIONS[profile.jurisdiction];
  const categoryInfo = CATEGORY_STATUTE_GUIDANCE[profile.matterCategory];

  const handleJurisdictionChange = (code: JurisdictionCode) => {
    const nextJur = JURISDICTIONS[code];
    onUpdateProfile({
      ...profile,
      jurisdiction: code,
      courtTier: nextJur.courtTiers[0],
    });
  };

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    if (!newTaskLabel.trim()) return;
    onAddChecklistItem(newTaskStage, newTaskLabel.trim(), newTaskDetail.trim());
    setNewTaskLabel('');
    setNewTaskDetail('');
  };

  const prioritySummary = computeChecklistPriorities(checklist, profile.hearingDate);
  const filteredChecklist =
    stageFilter === 'All'
      ? prioritySummary.items
      : prioritySummary.items.filter((entry) => entry.item.stage === stageFilter);

  const completedCount = prioritySummary.completedCount;

  return (
    <div className="space-y-10">
      {/* Page Title */}
      <div className="border-b border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Stage 01 · Matter Configuration &amp; Statutory Framework
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900">
            Case Intake &amp; Jurisdiction Mapper
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 no-print">
          {onOpenTriageWizard && (
            <button
              type="button"
              onClick={onOpenTriageWizard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>60-Second Triage Wizard</span>
            </button>
          )}
          <p className="text-xs text-slate-500">
            Changes save automatically to this browser
          </p>
        </div>
      </div>

      {/* Main Split: Intake Form (Left 7 cols) + Statutory Framework Panel (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start print-stack print-section-break">
        <section
          aria-labelledby="intake-form-heading"
          className="lg:col-span-7 bg-white border border-slate-200 rounded-md p-6 space-y-6"
        >
          <h2 id="intake-form-heading" className="text-lg font-semibold text-slate-900">
            Matter Particulars
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label htmlFor="case-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Case Title (Parties)
              </label>
              <input
                id="case-title"
                type="text"
                value={profile.caseTitle}
                onChange={(e) => onUpdateProfile({ ...profile, caseTitle: e.target.value })}
                placeholder="e.g. Smith v. Apex Strata Management Pty Ltd"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div>
              <label htmlFor="jurisdiction" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Australian Jurisdiction
              </label>
              <select
                id="jurisdiction"
                value={profile.jurisdiction}
                onChange={(e) => handleJurisdictionChange(e.target.value as JurisdictionCode)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              >
                {Object.values(JURISDICTIONS).map((j) => (
                  <option key={j.code} value={j.code}>
                    {j.code} — {j.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="court-tier" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Court or Tribunal Forum
              </label>
              <select
                id="court-tier"
                value={profile.courtTier}
                onChange={(e) => onUpdateProfile({ ...profile, courtTier: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              >
                {jur.courtTiers.map((tier) => (
                  <option key={tier} value={tier}>
                    {tier}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="matter-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Matter Category
              </label>
              <select
                id="matter-category"
                value={profile.matterCategory}
                onChange={(e) =>
                  onUpdateProfile({ ...profile, matterCategory: e.target.value as MatterCategory })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              >
                {MATTER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="litigant-role" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Your Procedural Role
              </label>
              <select
                id="litigant-role"
                value={profile.litigantRole}
                onChange={(e) =>
                  onUpdateProfile({ ...profile, litigantRole: e.target.value as LitigantRole })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              >
                <option value="Applicant / Plaintiff">Applicant / Plaintiff</option>
                <option value="Respondent / Defendant">Respondent / Defendant</option>
              </select>
            </div>

            <div>
              <label htmlFor="file-number" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Court / Tribunal File Number
              </label>
              <input
                id="file-number"
                type="text"
                value={profile.fileNumber}
                onChange={(e) => onUpdateProfile({ ...profile, fileNumber: e.target.value })}
                placeholder="e.g. RT 2026/048192"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div>
              <label htmlFor="registry-location" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Registry Location
              </label>
              <input
                id="registry-location"
                type="text"
                value={profile.registryLocation}
                onChange={(e) => onUpdateProfile({ ...profile, registryLocation: e.target.value })}
                placeholder="e.g. Melbourne Registry, 55 King St"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div>
              <label htmlFor="litigant-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Your Full Legal Name
              </label>
              <input
                id="litigant-name"
                type="text"
                value={profile.litigantName}
                onChange={(e) => onUpdateProfile({ ...profile, litigantName: e.target.value })}
                placeholder="Full legal name for filings"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div>
              <label htmlFor="opposing-party" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Opposing Party
              </label>
              <input
                id="opposing-party"
                type="text"
                value={profile.opposingParty}
                onChange={(e) => onUpdateProfile({ ...profile, opposingParty: e.target.value })}
                placeholder="Individual or company name (with ACN if known)"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div>
              <label htmlFor="filing-deadline" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Evidence Filing &amp; Service Deadline
              </label>
              <input
                id="filing-deadline"
                type="date"
                value={profile.filingDeadline}
                onChange={(e) => onUpdateProfile({ ...profile, filingDeadline: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div>
              <label htmlFor="hearing-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Next Mention / Hearing Date
              </label>
              <input
                id="hearing-date"
                type="date"
                value={profile.hearingDate}
                onChange={(e) => onUpdateProfile({ ...profile, hearingDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="orders-sought" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Specific Orders Sought from the Court or Tribunal
              </label>
              <textarea
                id="orders-sought"
                rows={4}
                value={profile.ordersSought}
                onChange={(e) => onUpdateProfile({ ...profile, ordersSought: e.target.value })}
                placeholder="Number each order clearly with exact dollar amounts and statutory sections relied upon."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>
          </div>
        </section>

        {/* Right Column: Live Statutory & Jurisdiction Briefing */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-md p-6 space-y-6">
          <div className="space-y-1 border-b border-slate-200 pb-4">
            <p className="text-xs font-medium text-slate-500">
              {jur.name} · {profile.matterCategory}
            </p>
            <h2 className="text-lg font-semibold text-slate-900">
              Applicable Procedural Framework
            </h2>
          </div>

          <dl className="divide-y divide-slate-200 text-sm">
            <div className="py-3 space-y-1">
              <dt className="text-xs font-semibold text-slate-500">Governing Court Rules</dt>
              <dd className="text-slate-900 font-medium">{jur.proceduralRules}</dd>
            </div>

            <div className="py-3 space-y-1">
              <dt className="text-xs font-semibold text-slate-500">Evidence Legislation</dt>
              <dd className="text-slate-900 font-mono text-xs">{jur.evidenceAct}</dd>
            </div>

            <div className="py-3 space-y-1">
              <dt className="text-xs font-semibold text-slate-500">Primary Matter Statute</dt>
              <dd className="text-slate-900">{categoryInfo.primaryAct}</dd>
            </div>

            <div className="py-3 space-y-1">
              <dt className="text-xs font-semibold text-slate-500">Key Evidentiary Focus</dt>
              <dd className="text-slate-600 leading-relaxed">{categoryInfo.keyFocus}</dd>
            </div>

            <div className="py-3 space-y-1">
              <dt className="text-xs font-semibold text-amber-800">Statutory Time &amp; Limit Caution</dt>
              <dd className="text-slate-700 leading-relaxed">{categoryInfo.statutoryCaution}</dd>
            </div>

            <div className="py-3 space-y-1">
              <dt className="text-xs font-semibold text-slate-500">Filing Fee Waiver / Hardship</dt>
              <dd className="text-slate-600 leading-relaxed">{jur.feeWaiverNote}</dd>
            </div>

            <div className="py-3 space-y-1">
              <dt className="text-xs font-semibold text-slate-500">Duty Lawyer &amp; Local Practice</dt>
              <dd className="text-slate-600 leading-relaxed">{jur.dutyLawyerNote}</dd>
            </div>
          </dl>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-1">
            <p className="text-xs font-semibold text-slate-700">Free State Legal Information Line</p>
            <p className="text-base font-semibold text-blue-900">
              {jur.legalAidName} · <span className="font-mono tabular-nums">{jur.legalAidPhone}</span>
            </p>
            <p className="text-xs text-slate-500">{jur.legalAidHours}</p>
          </div>
        </aside>
      </div>

      {/* Case Preparation Operations Hub — 5 Procedural Stages */}
      <div id="case-ops-hub" className="space-y-4 scroll-mt-24">
        {(() => {
          const pendingDirectionsCount = courtDirections.filter((d) => d.status !== 'Completed').length;
          const stageGroups: Array<{
            id: OpsStageId;
            code: string;
            label: string;
            tabs: Array<{ id: CaseIntakeOpsTab; label: string }>;
          }> = [
            {
              id: 'strategy',
              code: '01',
              label: 'Strategy, Caps & Claims',
              tabs: [
                {
                  id: 'claims',
                  label: `Claim & Costs ($${Math.round(claimTotal).toLocaleString('en-AU')})`,
                },
                { id: 'forum', label: 'Forum Caps' },
                { id: 'deadlines', label: 'Limitation Calc' },
                { id: 'proofmatrix', label: 'Proof Matrix' },
                {
                  id: 'scott',
                  label: `Scott Schedule (${claimItems.length + customScottIssues.length})`,
                },
              ],
            },
            {
              id: 'preaction',
              code: '02',
              label: 'Pre-Action & Settlement',
              tabs: [
                { id: 'preaction', label: 'Letter of Demand' },
                { id: 'settlement', label: 'Calderbank Offer' },
                { id: 'consent', label: 'Consent Orders' },
                { id: 'feewaiver', label: 'Fee Waiver' },
              ],
            },
            {
              id: 'evidence',
              code: '03',
              label: 'Evidence & Objections',
              tabs: [
                { id: 'objections', label: `Objections (${objections.length})` },
                { id: 'contradictions', label: `Contradictions (${contradictions.length})` },
                {
                  id: 'discovery',
                  label: `Discovery & NTP (${discoveryEntries.length + noticeRequests.length})`,
                },
                {
                  id: 'subpoenas',
                  label: `Subpoenas (${subpoenas.length}${
                    untrackedSubpoenaCount > 0 ? ` · ${untrackedSubpoenaCount} pending` : ''
                  })`,
                },
                { id: 'recordings', label: `Recordings (${recordingExcerpts.length})` },
              ],
            },
            {
              id: 'advocacy',
              code: '04',
              label: 'Advocacy & Hearing',
              tabs: [
                {
                  id: 'witnesses',
                  label: `Witnesses & Qs (${witnesses.length} · ${witnessQuestions.length}Q)`,
                },
                { id: 'submissions', label: `Submissions (${submissionPoints.length})` },
                { id: 'interlocutory', label: 'Interlocutory' },
                { id: 'directions', label: `Directions (${pendingDirectionsCount})` },
              ],
            },
            {
              id: 'filing',
              code: '05',
              label: 'Filing, Costs & Orders',
              tabs: [
                { id: 'forms', label: 'Court Forms Auto-Fill' },
                { id: 'efiling', label: 'E-Filing Guide' },
                { id: 'service', label: `Service Log (${serviceLog.length})` },
                { id: 'disbursements', label: `Disbursements (${disbursements.length})` },
                { id: 'posthearing', label: 'Post-Hearing' },
              ],
            },
          ];

          const currentGroup = stageGroups.find((g) => g.id === activeStage) ?? stageGroups[0];

          return (
            <div className="no-print bg-white border border-slate-200 rounded-md overflow-hidden">
              {/* Tier 1: 5 Procedural Stage Selectors */}
              <div
                role="tablist"
                aria-label="Case preparation procedural stages"
                className="grid grid-cols-2 sm:grid-cols-5 border-b border-slate-200 bg-slate-50"
              >
                {stageGroups.map((group) => {
                  const isActive = group.id === activeStage;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setActiveStage(group.id);
                        if (!group.tabs.some((t) => t.id === opsTab)) {
                          setOpsTab(group.tabs[0].id);
                        }
                      }}
                      className={`px-3.5 py-3 text-left border-b-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-white border-blue-900 text-blue-950'
                          : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                      }`}
                    >
                      <span className="block font-mono text-[10px] font-semibold text-slate-400">
                        STAGE {group.code}
                      </span>
                      <span className="block text-xs font-semibold truncate mt-0.5">
                        {group.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Tier 2: Focused Tool Tabs within Active Stage */}
              <div
                role="tablist"
                aria-label={`${currentGroup.label} tools`}
                className="flex flex-wrap items-center gap-1.5 p-2.5 bg-white"
              >
                {currentGroup.tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={opsTab === tab.id}
                    onClick={() => setOpsTab(tab.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      opsTab === tab.id
                        ? 'bg-blue-900 text-white border-blue-900 font-semibold'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {opsTab === 'witnesses' && (
          <WitnessManagement
            profile={profile}
            opposingPartyName={profile.opposingParty}
            witnesses={witnesses}
            exhibits={exhibits}
            statements={witnessStatements}
            questions={witnessQuestions}
            paragraphs={paragraphs}
            claimItems={claimItems}
            scottResponses={scottResponses}
            contradictions={contradictions}
            onAddWitness={onAddWitness}
            onUpdateWitness={onUpdateWitness}
            onDeleteWitness={onDeleteWitness}
            onAddStatement={onAddWitnessStatement}
            onUpdateStatement={onUpdateWitnessStatement}
            onDeleteStatement={onDeleteWitnessStatement}
            onAddQuestion={onAddWitnessQuestion}
            onUpdateQuestion={onUpdateWitnessQuestion}
            onDeleteQuestion={onDeleteWitnessQuestion}
            onMoveQuestion={onMoveWitnessQuestion}
          />
        )}

        {opsTab === 'claims' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <ClaimCalculatorSection
              items={claimItems}
              settings={claimSettings}
              exhibits={exhibits}
              hearingDate={profile.hearingDate}
              jurisdiction={profile.jurisdiction}
              courtTier={profile.courtTier}
              onAddItem={onAddClaimItem}
              onUpdateItem={onUpdateClaimItem}
              onDeleteItem={onDeleteClaimItem}
              onUpdateSettings={onUpdateClaimSettings}
              onAppendToOrdersSought={handleAppendClaimToOrders}
            />
          </section>
        )}

        {opsTab === 'scott' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <ScottScheduleSection
              profile={profile}
              claimItems={claimItems}
              exhibits={exhibits}
              scottResponses={scottResponses}
              customIssues={customScottIssues}
              onUpdateResponse={onUpdateScottResponse}
              onAddCustomIssue={onAddCustomScottIssue}
              onUpdateCustomIssue={onUpdateCustomScottIssue}
              onDeleteCustomIssue={onDeleteCustomScottIssue}
            />
          </section>
        )}

        {opsTab === 'proofmatrix' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <CauseOfActionMatrixSection
              state={proofMatrix}
              exhibits={exhibits}
              paragraphs={paragraphs}
              onUpdateState={onUpdateProofMatrix}
            />
          </section>
        )}

        {opsTab === 'preaction' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <PreActionNoticeSection
              profile={profile}
              draft={preActionDraft}
              claimItems={claimItems}
              claimSettings={claimSettings}
              exhibits={exhibits}
              onUpdateDraft={onUpdatePreActionDraft}
            />
          </section>
        )}

        {opsTab === 'settlement' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <CalderbankBuilderSection
              profile={profile}
              claimItems={claimItems}
              claimSettings={claimSettings}
              draft={settlementDraft}
              onUpdateDraft={onUpdateSettlementDraft}
            />
          </section>
        )}

        {opsTab === 'submissions' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <WrittenSubmissionsSection
              profile={profile}
              points={submissionPoints}
              exhibits={exhibits}
              paragraphs={paragraphs}
              onAddPoint={onAddSubmissionPoint}
              onUpdatePoint={onUpdateSubmissionPoint}
              onDeletePoint={onDeleteSubmissionPoint}
            />
          </section>
        )}

        {opsTab === 'consent' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <ConsentOrdersSection
              profile={profile}
              draft={consentOrdersDraft}
              claimItems={claimItems}
              claimSettings={claimSettings}
              onUpdateDraft={onUpdateConsentOrdersDraft}
            />
          </section>
        )}

        {opsTab === 'recordings' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <RecordingExcerptLogSection
              profile={profile}
              exhibits={exhibits}
              entries={recordingExcerpts}
              onAddEntry={onAddRecordingExcerpt}
              onDeleteEntry={onDeleteRecordingExcerpt}
            />
          </section>
        )}

        {opsTab === 'deadlines' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <LimitationCalculatorSection
              profile={profile}
              limitationState={limitationState}
              onUpdateLimitationState={onUpdateLimitationState}
            />
          </section>
        )}

        {opsTab === 'feewaiver' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <FeeWaiverHelperSection
              profile={profile}
              feeWaiver={feeWaiver}
              onUpdateFeeWaiver={onUpdateFeeWaiver}
            />
          </section>
        )}

        {opsTab === 'forms' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <OfficialFormsSection
              profile={profile}
              claimItems={claimItems}
              claimSettings={claimSettings}
              exhibits={exhibits}
            />
          </section>
        )}

        {opsTab === 'efiling' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <EFilingGuideSection profile={profile} />
          </section>
        )}

        {opsTab === 'service' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <ServiceFilingLogSection
              profile={profile}
              entries={serviceLog}
              onAddEntry={onAddServiceEntry}
              onUpdateEntry={onUpdateServiceEntry}
              onDeleteEntry={onDeleteServiceEntry}
            />
          </section>
        )}

        {opsTab === 'subpoenas' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <SubpoenaTrackerSection
              profile={profile}
              exhibits={exhibits}
              witnesses={witnesses}
              subpoenas={subpoenas}
              onAddSubpoena={onAddSubpoena}
              onUpdateSubpoena={onUpdateSubpoena}
              onDeleteSubpoena={onDeleteSubpoena}
              onLogServiceEvent={onAddServiceEntry}
            />
          </section>
        )}

        {opsTab === 'forum' && (
          <ForumLimitCheckerSection
            profile={profile}
            claimItems={claimItems}
            claimSettings={claimSettings}
          />
        )}

        {opsTab === 'objections' && (
          <EvidentiaryObjectionsSection
            profile={profile}
            objections={objections}
            onAddObjection={onAddObjection}
            onUpdateObjection={onUpdateObjection}
            onDeleteObjection={onDeleteObjection}
          />
        )}

        {opsTab === 'contradictions' && (
          <ContradictionMatrixSection
            opposingPartyName={profile.opposingParty}
            exhibits={exhibits}
            paragraphs={paragraphs}
            contradictions={contradictions}
            onAddContradiction={onAddContradiction}
            onDeleteContradiction={onDeleteContradiction}
            onSendToCrossExam={onAddWitnessQuestion}
          />
        )}

        {opsTab === 'discovery' && (
          <DiscoveryNoticeSection
            profile={profile}
            exhibits={exhibits}
            discoveryEntries={discoveryEntries}
            noticeRequests={noticeRequests}
            onAddDiscoveryEntry={onAddDiscoveryEntry}
            onDeleteDiscoveryEntry={onDeleteDiscoveryEntry}
            onAddNoticeRequest={onAddNoticeRequest}
            onDeleteNoticeRequest={onDeleteNoticeRequest}
          />
        )}

        {opsTab === 'interlocutory' && (
          <InterlocutoryBuilderSection
            profile={profile}
            exhibits={exhibits}
            draft={interlocutoryDraft}
            onUpdateDraft={onUpdateInterlocutoryDraft}
          />
        )}

        {opsTab === 'disbursements' && (
          <DisbursementsScheduleSection
            profile={profile}
            subpoenas={subpoenas}
            disbursements={disbursements}
            onAddDisbursement={onAddDisbursement}
            onToggleReceiptHeld={onToggleDisbursementReceipt}
            onDeleteDisbursement={onDeleteDisbursement}
          />
        )}

        {opsTab === 'directions' && (
          <CourtDirectionsSection
            profile={profile}
            subpoenas={subpoenas}
            limitationState={limitationState}
            postHearing={postHearing}
            directions={courtDirections}
            onAddDirection={onAddCourtDirection}
            onUpdateDirection={onUpdateCourtDirection}
            onDeleteDirection={onDeleteCourtDirection}
          />
        )}

        {opsTab === 'posthearing' && (
          <section className="bg-white border border-slate-200 rounded-md p-6 print-section-break">
            <PostHearingTrackerSection
              profile={profile}
              record={postHearing}
              onUpdateRecord={onUpdatePostHearing}
            />
          </section>
        )}
      </div>

      {/* Procedural Readiness Checklist */}
      <section
        aria-labelledby="checklist-heading"
        className="bg-white border border-slate-200 rounded-md p-6 space-y-6 print-section-break"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <h2 id="checklist-heading" className="text-lg font-semibold text-slate-900">
              Pre-Hearing Procedural Readiness Checklist
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {completedCount} of {checklist.length} procedural steps completed ·{' '}
              <span className="text-slate-700 font-medium">{prioritySummary.phaseLabel}</span>
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter checklist by stage"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md no-print"
          >
            {(['All', ...CHECKLIST_STAGES] as const).map((stage) => (
              <button
                key={stage}
                type="button"
                onClick={() => setStageFilter(stage)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  stageFilter === stage
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {stage}
              </button>
            ))}
          </div>
        </div>

        <ul className="divide-y divide-slate-200">
          {filteredChecklist.map(({ item, priority, rationale }) => (
            <li key={item.id} className="py-3.5 flex items-start justify-between gap-4">
              <button
                type="button"
                onClick={() => onToggleChecklist(item.id)}
                className="flex items-start gap-3.5 text-left flex-1 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 rounded"
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                    item.completed
                      ? 'bg-blue-900 border-blue-900 text-white'
                      : 'bg-white border-slate-300 group-hover:border-slate-500'
                  }`}
                >
                  {item.completed && <Check className="w-3.5 h-3.5" />}
                </span>
                <span className="space-y-0.5">
                  <span
                    className={`block text-sm font-medium ${
                      item.completed ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {item.label}
                  </span>
                  <span className="block text-xs text-slate-500">
                    <span className={`font-mono uppercase mr-1.5 ${getPriorityTextClass(priority)}`}>
                      {priority}
                    </span>
                    · {item.stage}
                    {!item.completed ? ` · ${rationale}` : ''}
                    {item.detail ? ` — ${item.detail}` : ''}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => onDeleteChecklistItem(item.id)}
                aria-label={`Remove task: ${item.label}`}
                className="p-2 text-slate-400 hover:text-red-700 transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 cursor-pointer shrink-0 no-print"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>

        {/* Add Custom Procedural Step */}
        <form
          onSubmit={handleAddTask}
          className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-end no-print"
        >
          <div className="md:col-span-3">
            <label htmlFor="task-stage" className="block text-xs font-medium text-slate-600 mb-1">
              Stage
            </label>
            <select
              id="task-stage"
              value={newTaskStage}
              onChange={(e) => setNewTaskStage(e.target.value as ChecklistItem['stage'])}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            >
              {CHECKLIST_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-4">
            <label htmlFor="task-label" className="block text-xs font-medium text-slate-600 mb-1">
              Custom Procedural Task
            </label>
            <input
              id="task-label"
              type="text"
              value={newTaskLabel}
              onChange={(e) => setNewTaskLabel(e.target.value)}
              placeholder="e.g. File Form 27 Subpoena to Produce"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="task-detail" className="block text-xs font-medium text-slate-600 mb-1">
              Note (optional)
            </label>
            <input
              id="task-detail"
              type="text"
              value={newTaskDetail}
              onChange={(e) => setNewTaskDetail(e.target.value)}
              placeholder="Registry or service detail"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Task</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
