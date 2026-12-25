import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Clock, Search, X } from 'lucide-react';
import {
  formatAudCurrency,
  formatAustralianDate,
  JURISDICTIONS,
  LEGAL_TERMINOLOGY_GLOSSARY,
} from '../data/australianLegalData';
import {
  AffidavitParagraph,
  CaseIntakeOpsTab,
  CaseProfile,
  ClaimLineItem,
  CourtDirectionEntry,
  CustomScottIssue,
  DisbursementEntry,
  EvidenceExhibit,
  HearingDayNote,
  OpposingContradiction,
  OpposingObjectionEntry,
  OralOutline,
  RecordingExcerptEntry,
  ScottScheduleResponse,
  ServiceFilingEntry,
  SubmissionPoint,
  SubpoenaRecord,
  WitnessQuestion,
  WitnessRecord,
  WitnessStatement,
  WorkspaceTab,
} from '../types/legal';

export type SearchScope =
  | 'all'
  | 'evidence'
  | 'affidavit'
  | 'profile'
  | 'operations'
  | 'protocol';

export interface SearchJumpTarget {
  tab: WorkspaceTab;
  elementId?: string;
  opsTab?: CaseIntakeOpsTab;
}

interface SearchHit {
  id: string;
  scope: Exclude<SearchScope, 'all'>;
  scopeLabel: string;
  title: string;
  meta: string;
  snippet: string;
  target: SearchJumpTarget;
}

interface RecentNavigationItem {
  id: string;
  scopeLabel: string;
  title: string;
  meta: string;
  queryUsed: string;
  target: SearchJumpTarget;
  visitedAt: number;
}

const RECENT_SEARCHES_STORAGE_KEY = 'court_buddy_recent_searches_v1';
const MAX_RECENT_SEARCHES = 5;

function loadRecentSearches(): RecentNavigationItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry): entry is RecentNavigationItem => {
        if (!entry || typeof entry !== 'object') return false;
        const candidate = entry as Partial<RecentNavigationItem>;
        return (
          typeof candidate.id === 'string' &&
          typeof candidate.scopeLabel === 'string' &&
          typeof candidate.title === 'string' &&
          typeof candidate.meta === 'string' &&
          typeof candidate.queryUsed === 'string' &&
          typeof candidate.visitedAt === 'number' &&
          Boolean(candidate.target && typeof candidate.target.tab === 'string')
        );
      })
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

function saveRecentSearches(items: RecentNavigationItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      RECENT_SEARCHES_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_RECENT_SEARCHES))
    );
  } catch {
    // Ignore storage quota / private mode failures
  }
}

interface GlobalCaseSearchProps {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  oralOutline?: OralOutline;
  witnesses?: WitnessRecord[];
  witnessStatements?: WitnessStatement[];
  witnessQuestions?: WitnessQuestion[];
  claimItems?: ClaimLineItem[];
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
  onSelectResult: (target: SearchJumpTarget) => void;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildContextualSnippet(text: string, query: string, maxLength = 150): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const idx = clean.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return `${clean.slice(0, maxLength)}…`;
  const start = Math.max(0, idx - 48);
  const end = Math.min(clean.length, idx + query.length + 80);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < clean.length ? '…' : '';
  return `${prefix}${clean.slice(start, end)}${suffix}`;
}

function renderHighlightedText(text: string, query: string): ReactNode {
  if (!query.trim()) return text;
  const regex = new RegExp(`(${escapeRegExp(query.trim())})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, index) =>
    part.toLowerCase() === query.trim().toLowerCase() ? (
      <mark key={index} className="bg-blue-100 text-blue-950 rounded-xs px-0.5 font-medium">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export function GlobalCaseSearch({
  profile,
  exhibits,
  paragraphs,
  oralOutline,
  witnesses = [],
  witnessStatements = [],
  witnessQuestions = [],
  claimItems = [],
  serviceLog = [],
  subpoenas = [],
  scottResponses = {},
  customScottIssues = [],
  hearingNotes = [],
  submissionPoints = [],
  recordingExcerpts = [],
  contradictions = [],
  objections = [],
  courtDirections = [],
  disbursements = [],
  onSelectResult,
}: GlobalCaseSearchProps) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentItems, setRecentItems] = useState<RecentNavigationItem[]>(() =>
    loadRecentSearches()
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Global Cmd+K / Ctrl+K shortcut to focus search
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  // Click-outside dismissal
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const allHits = useMemo<SearchHit[]>(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    const q = trimmed.toLowerCase();
    const hits: SearchHit[] = [];

    // 1. Evidence Ledger matches
    for (const ex of exhibits) {
      const dateStr = formatAustralianDate(ex.date);
      const searchable = [
        ex.exhibitCode,
        ex.title,
        ex.factProved,
        ex.category,
        ex.admissibility,
        dateStr,
        ex.date,
      ]
        .join(' ')
        .toLowerCase();

      if (searchable.includes(q)) {
        const snippetSource = ex.factProved.toLowerCase().includes(q)
          ? ex.factProved
          : ex.title;
        hits.push({
          id: `hit-ex-${ex.id}`,
          scope: 'evidence',
          scopeLabel: 'Evidence Ledger',
          title: `${ex.exhibitCode} — ${ex.title}`,
          meta: `${dateStr} · ${ex.category} · ${ex.admissibility}`,
          snippet: buildContextualSnippet(snippetSource, trimmed),
          target: { tab: 'evidence', elementId: `exhibit-${ex.id}` },
        });
      }
    }

    // 2. Affidavit Paragraph matches
    paragraphs.forEach((para, idx) => {
      const paraLabel = `Paragraph ${idx + 1}`;
      const linkedCodes = Array.from(
        new Set([
          ...(para.linkedExhibitCodes ?? []),
          ...(para.linkedExhibitCode ? [para.linkedExhibitCode] : []),
        ])
      );
      const searchable = [
        paraLabel,
        `para ${idx + 1}`,
        para.heading,
        para.body,
        linkedCodes.join(' '),
      ]
        .join(' ')
        .toLowerCase();

      if (searchable.includes(q)) {
        hits.push({
          id: `hit-para-${para.id}`,
          scope: 'affidavit',
          scopeLabel: 'Affidavit',
          title: para.heading ? `${paraLabel} — ${para.heading}` : paraLabel,
          meta:
            linkedCodes.length > 0
              ? `Linked ${linkedCodes.join(', ')} · ${profile.oathType} draft`
              : `${profile.oathType} draft`,
          snippet: buildContextualSnippet(para.body || 'Empty paragraph', trimmed),
          target: { tab: 'affidavit', elementId: `affidavit-para-${para.id}` },
        });
      }
    });

    // 3. Case Profile matches
    const jur = JURISDICTIONS[profile.jurisdiction];
    const profileFields: {
      key: string;
      label: string;
      value: string;
      elementId: string;
    }[] = [
      { key: 'caseTitle', label: 'Case Title', value: profile.caseTitle, elementId: 'case-title' },
      { key: 'fileNumber', label: 'Court File Number', value: profile.fileNumber, elementId: 'file-number' },
      {
        key: 'jurisdiction',
        label: 'Jurisdiction & Forum',
        value: `${jur.code} ${jur.name} — ${profile.courtTier}`,
        elementId: 'jurisdiction',
      },
      {
        key: 'registryLocation',
        label: 'Registry Location',
        value: profile.registryLocation,
        elementId: 'registry-location',
      },
      {
        key: 'matterCategory',
        label: 'Matter Category',
        value: profile.matterCategory,
        elementId: 'matter-category',
      },
      {
        key: 'litigantName',
        label: 'Self-Represented Litigant',
        value: `${profile.litigantName} (${profile.litigantRole})${
          profile.litigantOccupation ? `, ${profile.litigantOccupation}` : ''
        }`,
        elementId: 'litigant-name',
      },
      {
        key: 'litigantAddress',
        label: 'Address for Service',
        value: profile.litigantAddress,
        elementId: 'litigant-name',
      },
      {
        key: 'opposingParty',
        label: 'Opposing Party',
        value: profile.opposingParty,
        elementId: 'opposing-party',
      },
      {
        key: 'filingDeadline',
        label: 'Filing Deadline',
        value: profile.filingDeadline ? formatAustralianDate(profile.filingDeadline) : '',
        elementId: 'filing-deadline',
      },
      {
        key: 'hearingDate',
        label: 'Next Hearing Date',
        value: profile.hearingDate ? formatAustralianDate(profile.hearingDate) : '',
        elementId: 'hearing-date',
      },
      {
        key: 'ordersSought',
        label: 'Orders Sought',
        value: profile.ordersSought,
        elementId: 'orders-sought',
      },
    ];

    for (const field of profileFields) {
      if (!field.value.trim()) continue;
      if (
        field.value.toLowerCase().includes(q) ||
        field.label.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `hit-profile-${field.key}`,
          scope: 'profile',
          scopeLabel: 'Case Profile',
          title: field.label,
          meta: `${jur.code} · Case Intake`,
          snippet: buildContextualSnippet(field.value, trimmed),
          target: { tab: 'intake', elementId: field.elementId },
        });
      }
    }

    // 4. Witness Roster matches (under Case Intake / Profile scope)
    for (const witness of witnesses) {
      const searchable = [
        witness.fullName,
        witness.relationshipOrRole,
        witness.category,
        witness.phone,
        witness.email,
        witness.addressOrOrg,
        witness.attendanceStatus,
        witness.testimonyRelevance,
        ...(witness.contactLog ?? []).map((entry) => `${entry.date} ${entry.method} ${entry.summary}`),
      ]
        .join(' ')
        .toLowerCase();

      if (searchable.includes(q)) {
        const snippetSource = witness.testimonyRelevance.toLowerCase().includes(q)
          ? witness.testimonyRelevance
          : witness.addressOrOrg.toLowerCase().includes(q)
            ? witness.addressOrOrg
            : witness.testimonyRelevance || witness.relationshipOrRole;
        hits.push({
          id: `hit-witness-${witness.id}`,
          scope: 'profile',
          scopeLabel: 'Witness Roster',
          title: `${witness.fullName} — ${witness.relationshipOrRole}`,
          meta: `${witness.category} · ${witness.attendanceStatus}`,
          snippet: buildContextualSnippet(snippetSource, trimmed),
          target: { tab: 'intake', opsTab: 'witnesses', elementId: `witness-${witness.id}` },
        });
      }
    }

    // 5. Witness Statements matches
    const witnessLookup = new Map(witnesses.map((w) => [w.id, w]));
    for (const stmt of witnessStatements) {
      const witness = witnessLookup.get(stmt.witnessId);
      const searchable = [
        stmt.title,
        stmt.summaryBody,
        stmt.status,
        stmt.dateTaken,
        formatAustralianDate(stmt.dateTaken),
        stmt.attachment?.fileName ?? '',
        stmt.linkedExhibitCodes.join(' '),
        witness?.fullName ?? '',
        witness?.relationshipOrRole ?? '',
      ]
        .join(' ')
        .toLowerCase();

      if (searchable.includes(q)) {
        const snippetSource = stmt.summaryBody.toLowerCase().includes(q)
          ? stmt.summaryBody
          : stmt.attachment?.fileName.toLowerCase().includes(q)
            ? `Attached file: ${stmt.attachment.fileName}`
            : stmt.summaryBody || stmt.title;
        hits.push({
          id: `hit-wstmt-${stmt.id}`,
          scope: 'profile',
          scopeLabel: 'Witness Statement',
          title: stmt.title,
          meta: `${witness ? witness.fullName : 'Witness'} · ${stmt.status}${
            stmt.linkedExhibitCodes.length > 0
              ? ` · ${stmt.linkedExhibitCodes.join(', ')}`
              : ''
          }`,
          snippet: buildContextualSnippet(snippetSource, trimmed),
          target: { tab: 'intake', opsTab: 'witnesses', elementId: 'witness-management-heading' },
        });
      }
    }

    // 6. Witness Questioning / Cross-Examination Script matches
    for (const wq of witnessQuestions) {
      const witnessName =
        wq.witnessId === 'opposing-party'
          ? profile.opposingParty || 'Opposing Party'
          : witnessLookup.get(wq.witnessId)?.fullName || 'Witness';
      const searchable = [
        wq.mode,
        wq.topic,
        wq.questionText,
        wq.targetFact,
        wq.witnessAnswer ?? '',
        wq.linkedExhibitCode ?? '',
        witnessName,
      ]
        .join(' ')
        .toLowerCase();

      if (searchable.includes(q)) {
        const snippetSource = wq.witnessAnswer?.toLowerCase().includes(q)
          ? `Recorded Answer: ${wq.witnessAnswer}`
          : wq.questionText.toLowerCase().includes(q)
            ? wq.questionText
            : wq.targetFact || wq.questionText;
        hits.push({
          id: `hit-wq-${wq.id}`,
          scope: 'operations',
          scopeLabel: wq.mode,
          title: wq.topic ? `${witnessName} — ${wq.topic}` : `Question for ${witnessName}`,
          meta: `${wq.linkedExhibitCode ? `Exhibit ${wq.linkedExhibitCode} · ` : ''}${
            wq.asked ? 'Asked' : 'Planned'
          }`,
          snippet: buildContextualSnippet(snippetSource, trimmed),
          target: { tab: 'intake', opsTab: 'witnesses', elementId: 'case-ops-hub' },
        });
      }
    }

    // 7. Claim & Costs Line Items matches
    for (const item of claimItems) {
      const amountStr = formatAudCurrency(item.amount);
      const searchable = [
        item.category,
        item.description,
        amountStr,
        String(item.amount),
        item.linkedExhibitCode ?? '',
        item.incurredDate ?? '',
        item.incurredDate ? formatAustralianDate(item.incurredDate) : '',
      ]
        .join(' ')
        .toLowerCase();

      if (searchable.includes(q)) {
        hits.push({
          id: `hit-claim-${item.id}`,
          scope: 'operations',
          scopeLabel: 'Claim & Costs',
          title: `${item.description} (${amountStr})`,
          meta: `${item.category}${item.linkedExhibitCode ? ` · ${item.linkedExhibitCode}` : ''}`,
          snippet: buildContextualSnippet(
            `${item.category}: ${item.description} — ${amountStr}${
              item.incurredDate ? ` (Incurred ${formatAustralianDate(item.incurredDate)})` : ''
            }`,
            trimmed
          ),
          target: { tab: 'intake', opsTab: 'claims', elementId: 'case-ops-hub' },
        });
      }
    }

    // 8. Proof of Service & Filing Log matches
    for (const entry of serviceLog) {
      const dateStr = formatAustralianDate(entry.date);
      const searchable = [
        entry.documentName,
        entry.action,
        entry.method,
        entry.recipientOrRegistry,
        entry.receiptOrRef,
        entry.notes,
        entry.date,
        dateStr,
      ]
        .join(' ')
        .toLowerCase();

      if (searchable.includes(q)) {
        const snippetSource = entry.notes.toLowerCase().includes(q)
          ? entry.notes
          : `${entry.method} to ${entry.recipientOrRegistry}${
              entry.receiptOrRef ? ` (Ref: ${entry.receiptOrRef})` : ''
            }`;
        hits.push({
          id: `hit-service-${entry.id}`,
          scope: 'operations',
          scopeLabel: 'Service & Filing Log',
          title: `${entry.action} — ${entry.documentName}`,
          meta: `${dateStr} · ${entry.proofHeld ? 'Proof Held' : 'Proof Pending'}`,
          snippet: buildContextualSnippet(snippetSource, trimmed),
          target: { tab: 'intake', opsTab: 'service', elementId: 'case-ops-hub' },
        });
      }
    }

    // 9. Subpoena & Summons Tracker matches
    for (const sub of subpoenas) {
      const searchable = [
        sub.kind,
        sub.addressee,
        sub.scheduleSummary,
        sub.status,
        sub.notes,
        sub.lastServiceDate,
        sub.returnDate,
        formatAustralianDate(sub.returnDate),
      ]
        .join(' ')
        .toLowerCase();

      if (searchable.includes(q)) {
        hits.push({
          id: `hit-subpoena-${sub.id}`,
          scope: 'operations',
          scopeLabel: 'Subpoena Tracker',
          title: `${sub.kind} — ${sub.addressee}`,
          meta: `${sub.status} · Return ${formatAustralianDate(sub.returnDate)}`,
          snippet: buildContextualSnippet(sub.scheduleSummary || sub.notes || sub.addressee, trimmed),
          target: { tab: 'intake', opsTab: 'subpoenas', elementId: 'case-ops-hub' },
        });
      }
    }

    // 9b. Scott Schedule Responses & Contested Issues matches
    const claimLookup = new Map(claimItems.map((c) => [c.id, c]));
    for (const [claimId, resp] of Object.entries(scottResponses)) {
      const linkedClaim = claimLookup.get(claimId);
      const searchable = [
        linkedClaim?.description ?? '',
        resp.opposingPosition,
        resp.rebuttalNote,
        resp.status,
        String(resp.opposingAmount),
      ]
        .join(' ')
        .toLowerCase();

      if (searchable.includes(q)) {
        const snippetSource = resp.rebuttalNote.toLowerCase().includes(q)
          ? `Rebuttal: ${resp.rebuttalNote}`
          : resp.opposingPosition || resp.rebuttalNote || linkedClaim?.description || 'Scott Schedule entry';
        hits.push({
          id: `hit-scott-resp-${claimId}`,
          scope: 'operations',
          scopeLabel: 'Scott Schedule',
          title: linkedClaim ? linkedClaim.description : 'Contested Claim Item',
          meta: `${resp.status} · Opposing ${formatAudCurrency(resp.opposingAmount)}`,
          snippet: buildContextualSnippet(snippetSource, trimmed),
          target: { tab: 'intake', opsTab: 'scott', elementId: 'case-ops-hub' },
        });
      }
    }

    for (const issue of customScottIssues) {
      const searchable = [
        issue.issueTitle,
        issue.applicantPosition,
        issue.opposingPosition,
        issue.rebuttalNote,
        issue.status,
        issue.linkedExhibitCode ?? '',
      ]
        .join(' ')
        .toLowerCase();

      if (searchable.includes(q)) {
        const snippetSource = issue.rebuttalNote.toLowerCase().includes(q)
          ? issue.rebuttalNote
          : issue.opposingPosition.toLowerCase().includes(q)
            ? issue.opposingPosition
            : issue.applicantPosition || issue.issueTitle;
        hits.push({
          id: `hit-scott-issue-${issue.id}`,
          scope: 'operations',
          scopeLabel: 'Scott Schedule',
          title: issue.issueTitle,
          meta: `${issue.status}${issue.linkedExhibitCode ? ` · ${issue.linkedExhibitCode}` : ''}`,
          snippet: buildContextualSnippet(snippetSource, trimmed),
          target: { tab: 'intake', opsTab: 'scott', elementId: 'case-ops-hub' },
        });
      }
    }

    // 9c. Hearing-Day Notes, Bench Directions & Official Court Markings
    for (const note of hearingNotes) {
      const searchable = [
        note.timestamp,
        note.kind,
        note.text,
        note.courtMarking ?? '',
        note.tenderStatus ?? '',
        note.linkedExhibitCode ?? '',
      ]
        .join(' ')
        .toLowerCase();

      if (searchable.includes(q)) {
        hits.push({
          id: `hit-hnote-${note.id}`,
          scope: 'protocol',
          scopeLabel: note.kind,
          title: note.courtMarking
            ? `${note.courtMarking} — ${note.text.slice(0, 64)}`
            : `${note.timestamp || 'Hearing'} — ${note.text.slice(0, 64)}`,
          meta: `In-Court Log${note.tenderStatus ? ` · ${note.tenderStatus}` : ''}${
            note.linkedExhibitCode ? ` · ${note.linkedExhibitCode}` : ''
          }`,
          snippet: buildContextualSnippet(note.text, trimmed),
          target: { tab: 'protocol', elementId: 'hearing-day-notes' },
        });
      }
    }

    // 10. Oral Submission Script beats
    if (oralOutline) {
      const oralBeats: Array<{
        key: keyof OralOutline;
        label: string;
        elementId: string;
      }> = [
        { key: 'openingStatement', label: '1. Appearance & Purpose', elementId: 'oral-opening' },
        { key: 'keyIssues', label: '2. Narrow Issues for Determination', elementId: 'oral-issues' },
        { key: 'evidenceSummary', label: '3. Primary Exhibits & Page References', elementId: 'oral-evidence' },
        { key: 'closingOrders', label: '4. Exact Orders Requested', elementId: 'oral-closing' },
      ];
      for (const beat of oralBeats) {
        const value = oralOutline[beat.key] ?? '';
        if (!value.trim()) continue;
        if (value.toLowerCase().includes(q) || beat.label.toLowerCase().includes(q)) {
          hits.push({
            id: `hit-oral-${beat.key}`,
            scope: 'protocol',
            scopeLabel: 'Oral Script',
            title: beat.label,
            meta: 'Courtroom Protocol · Oral Submission',
            snippet: buildContextualSnippet(value, trimmed),
            target: { tab: 'protocol', elementId: beat.elementId },
          });
        }
      }
    }

    // 11. Australian Legal Terminology Glossary
    for (const entry of LEGAL_TERMINOLOGY_GLOSSARY) {
      const searchable = `${entry.term} ${entry.category} ${entry.definition} ${entry.contextExample}`.toLowerCase();
      if (searchable.includes(q)) {
        hits.push({
          id: `hit-glossary-${entry.term.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          scope: 'protocol',
          scopeLabel: 'Legal Glossary',
          title: entry.term,
          meta: `${entry.category} · Plain-English Court Reference`,
          snippet: buildContextualSnippet(entry.definition, trimmed),
          target: { tab: 'protocol', elementId: 'glossary-heading' },
        });
      }
    }

    // 12. Quick Jump to Legal Prep Modules
    const quickTools: Array<{
      id: string;
      title: string;
      keywords: string;
      meta: string;
      snippet: string;
      scope: 'operations' | 'protocol' | 'affidavit';
      target: SearchJumpTarget;
    }> = [
      {
        id: 'tool-scott',
        title: 'Scott Schedule & Contested Facts Matrix',
        keywords: 'scott schedule contested facts matrix dispute opposing response rebuttal quantum',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Side-by-side table comparing your claimed amounts against opposing responses and rebuttal exhibits.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'scott', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-calderbank',
        title: 'Calderbank & Without-Prejudice Settlement Builder',
        keywords: 'calderbank settlement offer without prejudice costs protection compromise s 131',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Draft an Australian Calderbank letter or without-prejudice offer pre-filled from your Claim Schedule.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'settlement', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-limitation',
        title: 'Limitation Period & Statutory Deadline Calculator',
        keywords: 'limitation period time bar statutory deadline 21 days unfair dismissal 6 years defence filing',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Check Australian state and federal limitation periods for contract, tenancy, employment, and tort claims.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'deadlines', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-feewaiver',
        title: 'Fee Waiver & Financial Hardship Prep Sheet',
        keywords: 'fee waiver reduction hardship centrelink concession card legal aid filing fee',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Calculate fortnightly net surplus and generate a financial summary for Australian court fee waiver forms.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'feewaiver', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-posthearing',
        title: 'Post-Hearing Outcome, Appeal Window & Enforcement Tracker',
        keywords: 'post hearing judgment appeal internal review 28 days garnishee writ examination enforcement',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Track final orders, appeal limits, payment balances, and Australian debt enforcement pathways.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'posthearing', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-hearing-notes',
        title: 'In-Court Notes, Directions & Exhibit Tender Log',
        keywords: 'hearing day notes bench direction admission tender mfi exhibit a courtroom log',
        meta: 'Courtroom Protocol · Hearing Day',
        snippet: 'Record timestamped Bench directions, opposing admissions, and official Court Exhibit / MFI markings.',
        scope: 'protocol',
        target: { tab: 'protocol', elementId: 'hearing-day-notes' },
      },
      {
        id: 'tool-privacy-scan',
        title: 'Privacy & Redaction Pre-Flight Scan',
        keywords: 'privacy redaction tfn medicare bsb bank account card address safety scrub',
        meta: 'Affidavit Builder · Pre-Filing Check',
        snippet: 'Scans affidavits, witness statements, and claims for sensitive identifiers to redact before filing.',
        scope: 'affidavit',
        target: { tab: 'affidavit', elementId: 'privacy-redaction-scanner' },
      },
      {
        id: 'tool-preaction',
        title: 'Pre-Action Letter of Demand & Genuine Steps Notice',
        keywords: 'letter of demand pre-action genuine steps notice breach rectification open correspondence pdf',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Generate an open Australian Letter of Demand or Genuine Steps Notice auto-filled from your Claim Schedule.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'preaction', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-submissions',
        title: 'Written Submissions & Outline of Argument Builder',
        keywords: 'written submissions outline of argument legal issue statutory authority pdf',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Draft numbered legal submissions linking statutory authorities to Affidavit paragraphs and Court Book pages.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'submissions', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-consent',
        title: 'Consent Orders & Short Minutes of Order (SMO)',
        keywords: 'consent orders short minutes of order smo settlement terms instalment default signature pdf',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Draft enforceable Short Minutes of Order with payment schedule, default clause, and dual signature blocks.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'consent', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-proofmatrix',
        title: 'Cause-of-Action Proof Matrix (Evidentiary Gap Finder)',
        keywords: 'proof matrix elements cause of action tenancy bond acl debt fair work fence gap finder',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Map required legal elements against your Affidavit paragraphs and Exhibits to spot missing proof.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'proofmatrix', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-recordings',
        title: 'Audio, Video & Transcript Excerpt Log (Surveillance Devices Act)',
        keywords: 'audio video recording transcript surveillance devices act consent one party all party voicemail',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Log timestamped transcript excerpts with automatic Australian state Surveillance Devices Act rules.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'recordings', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-efiling',
        title: 'Australian E-Filing Portals, PDF Specs & Indicative Fees',
        keywords: 'efiling portal online registry ncat vcat qcat sacat acat comcourts redcrest ecourts pdf margins fees',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Official Australian court portals, margins/PDF upload limits, file naming, and indicative filing fee bands.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'efiling', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-bench-drill',
        title: 'Interactive Bench Q&A & Objection Rehearsal Drill',
        keywords: 'bench drill rehearsal objection hearsay s 59 relevance s 55 late service s 131 practice',
        meta: 'Courtroom Protocol · Rehearsal',
        snippet: 'Practice responding to judicial questions and opposing objections tailored to your own case details.',
        scope: 'protocol',
        target: { tab: 'protocol', elementId: 'bench-drill-section' },
      },
      {
        id: 'tool-forum',
        title: 'Jurisdictional Monetary Limit & Right-Forum Checker',
        keywords: 'monetary limit forum cap small claims ncat vcat qcat local court magistrates district county supreme federal',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Compare your live Schedule of Claim total against statutory monetary caps across all 9 Australian jurisdictions.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'forum', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-objections',
        title: 'Opposing Affidavit Objections Schedule (Evidence Act Playbook)',
        keywords: 'objections schedule opposing affidavit hearsay s 59 opinion s 76 relevance s 55 privilege s 131 strike out',
        meta: 'Case Intake · Stage 3 Evidence & Objections',
        snippet: 'Log paragraph-by-paragraph Evidence Act objections to opposing affidavits with spoken Bench scripts and landscape PDF export.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'objections', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-contradictions',
        title: 'Opposing Case & Contradiction Matrix (Impeachment Log)',
        keywords: 'contradiction matrix opposing case impeachment inconsistency browne v dunn cross examination rebuttal',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Log opposing claims alongside contradicting exhibits and prepared Browne v Dunn impeachment questions.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'contradictions', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-discovery',
        title: 'Discovery (List of Documents) & Notice to Produce Builder',
        keywords: 'discovery list of documents notice to produce privilege part 1 part 2 part 3 disclosure pdf',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Compile a formal Parts 1–3 List of Documents and Notice to Produce with A4 PDF export.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'discovery', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-interlocutory',
        title: 'Interlocutory & Adjournment Application Builder',
        keywords: 'interlocutory application adjournment extension of time avl phone default judgment substituted service motion pdf',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Generate interim motion applications, opponent consent emails, and supporting affidavits for 5 common orders.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'interlocutory', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-disbursements',
        title: 'SRL Disbursements & Recoverable Costs Schedule (Cachia v Hanes)',
        keywords: 'disbursements recoverable costs cachia v hanes filing fee transcript subpoena conduct money receipt pdf',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Track genuine out-of-pocket disbursements recoverable by self-represented litigants and export a formal PDF schedule.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'disbursements', elementId: 'case-ops-hub' },
      },
      {
        id: 'tool-directions',
        title: 'Court Directions & Case Management Timetable (.ics Alerts)',
        keywords: 'court directions timetable magistrate member orders 4pm deadline compliance ics calendar',
        meta: 'Case Intake · Operations Hub',
        snippet: 'Track judicial timetable directions, 4:00 PM filing cut-offs, overdue orders, and export .ics calendar alerts.',
        scope: 'operations',
        target: { tab: 'intake', opsTab: 'directions', elementId: 'case-ops-hub' },
      },
    ];

    // 13. Written Submissions, Recordings, Contradictions, Directions & Disbursements content matches
    submissionPoints.forEach((pt, idx) => {
      const searchable = `${pt.issueTitle} ${pt.statutoryBasis} ${pt.argumentBody} ${pt.linkedExhibitCodes.join(' ')}`.toLowerCase();
      if (searchable.includes(q)) {
        hits.push({
          id: `hit-subpt-${pt.id}`,
          scope: 'operations',
          scopeLabel: 'Written Submissions',
          title: `${idx + 1}. ${pt.issueTitle}`,
          meta: pt.statutoryBasis || 'Outline of Argument',
          snippet: buildContextualSnippet(pt.argumentBody, trimmed),
          target: { tab: 'intake', opsTab: 'submissions', elementId: 'case-ops-hub' },
        });
      }
    });

    recordingExcerpts.forEach((rec) => {
      const searchable = `${rec.sourceTitle} ${rec.speaker} ${rec.transcriptQuote} ${rec.timestampRange} ${rec.linkedExhibitCode ?? ''}`.toLowerCase();
      if (searchable.includes(q)) {
        hits.push({
          id: `hit-rec-${rec.id}`,
          scope: 'operations',
          scopeLabel: 'Recording Excerpt',
          title: `${rec.sourceTitle} (${rec.timestampRange})`,
          meta: `${formatAustralianDate(rec.recordedDate)} · ${rec.speaker}`,
          snippet: buildContextualSnippet(rec.transcriptQuote, trimmed),
          target: { tab: 'intake', opsTab: 'recordings', elementId: 'case-ops-hub' },
        });
      }
    });

    contradictions.forEach((c) => {
      const searchable = `${c.sourceDoc} ${c.opposingClaim} ${c.rebuttalFact} ${c.crossExamPrompt} ${c.linkedExhibitCode ?? ''}`.toLowerCase();
      if (searchable.includes(q)) {
        hits.push({
          id: `hit-contra-${c.id}`,
          scope: 'operations',
          scopeLabel: 'Contradiction',
          title: c.sourceDoc,
          meta: c.linkedExhibitCode ? `Rebutted by ${c.linkedExhibitCode}` : 'Impeachment Log',
          snippet: buildContextualSnippet(`${c.opposingClaim} — ${c.rebuttalFact}`, trimmed),
          target: { tab: 'intake', opsTab: 'contradictions', elementId: 'case-ops-hub' },
        });
      }
    });

    objections.forEach((obj) => {
      const searchable = `${obj.opposingDocument} ${obj.paragraphRef} ${obj.quotedPassage} ${obj.ground} ${obj.basisAndRulingSought} ${obj.status}`.toLowerCase();
      if (searchable.includes(q)) {
        hits.push({
          id: `hit-obj-${obj.id}`,
          scope: 'operations',
          scopeLabel: 'Evidentiary Objection',
          title: `${obj.opposingDocument} (${obj.paragraphRef})`,
          meta: `${obj.ground} · ${obj.status}`,
          snippet: buildContextualSnippet(`${obj.quotedPassage} — ${obj.basisAndRulingSought}`, trimmed),
          target: { tab: 'intake', opsTab: 'objections', elementId: 'case-ops-hub' },
        });
      }
    });

    courtDirections.forEach((d) => {
      const searchable = `${d.orderNumber} ${d.orderText} ${d.party} ${d.status} ${d.dueDate} ${d.complianceNote}`.toLowerCase();
      if (searchable.includes(q)) {
        hits.push({
          id: `hit-dir-${d.id}`,
          scope: 'operations',
          scopeLabel: 'Court Direction',
          title: d.orderNumber ? `${d.orderNumber}: ${d.orderText}` : d.orderText,
          meta: `Due ${formatAustralianDate(d.dueDate)} (${d.dueTime || '4:00 PM'}) · ${d.party}`,
          snippet: buildContextualSnippet(d.complianceNote || `${d.status} — ${d.orderText}`, trimmed),
          target: { tab: 'intake', opsTab: 'directions', elementId: 'case-ops-hub' },
        });
      }
    });

    disbursements.forEach((item) => {
      const searchable = `${item.category} ${item.description} ${item.supplierOrRegistry} ${item.receiptRef} ${item.linkedExhibitCode ?? ''}`.toLowerCase();
      if (searchable.includes(q)) {
        hits.push({
          id: `hit-disb-${item.id}`,
          scope: 'operations',
          scopeLabel: 'Disbursement',
          title: item.description,
          meta: `${item.category} · ${formatAudCurrency(item.amount)}`,
          snippet: buildContextualSnippet(`${item.supplierOrRegistry || item.category} (${item.receiptHeld ? 'Receipt held' : 'Receipt pending'})`, trimmed),
          target: { tab: 'intake', opsTab: 'disbursements', elementId: 'case-ops-hub' },
        });
      }
    });

    for (const tool of quickTools) {
      if (`${tool.title} ${tool.keywords}`.toLowerCase().includes(q)) {
        hits.push({
          id: `hit-${tool.id}`,
          scope: tool.scope,
          scopeLabel: 'Prep Tool',
          title: tool.title,
          meta: tool.meta,
          snippet: tool.snippet,
          target: tool.target,
        });
      }
    }

    return hits;
  }, [
    query,
    exhibits,
    paragraphs,
    profile,
    oralOutline,
    witnesses,
    witnessStatements,
    witnessQuestions,
    claimItems,
    serviceLog,
    subpoenas,
    scottResponses,
    customScottIssues,
    hearingNotes,
    submissionPoints,
    recordingExcerpts,
    contradictions,
    objections,
    courtDirections,
    disbursements,
  ]);

  const counts = useMemo(() => {
    return {
      all: allHits.length,
      evidence: allHits.filter((h) => h.scope === 'evidence').length,
      affidavit: allHits.filter((h) => h.scope === 'affidavit').length,
      profile: allHits.filter((h) => h.scope === 'profile').length,
      operations: allHits.filter((h) => h.scope === 'operations').length,
      protocol: allHits.filter((h) => h.scope === 'protocol').length,
    };
  }, [allHits]);

  const visibleHits = useMemo(() => {
    return scope === 'all' ? allHits : allHits.filter((h) => h.scope === scope);
  }, [allHits, scope]);

  const hasQuery = query.trim().length > 0;
  const showResultsPanel = isOpen && hasQuery;
  const showRecentPanel = isOpen && !hasQuery && recentItems.length > 0;
  const showPanel = showResultsPanel || showRecentPanel;

  useEffect(() => {
    setActiveIndex(0);
  }, [query, scope, isOpen, recentItems.length]);

  const recordRecentNavigation = (item: Omit<RecentNavigationItem, 'visitedAt'>) => {
    setRecentItems((prev) => {
      const filtered = prev.filter((existing) => existing.id !== item.id);
      const next: RecentNavigationItem[] = [
        { ...item, visitedAt: Date.now() },
        ...filtered,
      ].slice(0, MAX_RECENT_SEARCHES);
      saveRecentSearches(next);
      return next;
    });
  };

  const handleChoose = (hit: SearchHit) => {
    recordRecentNavigation({
      id: hit.id,
      scopeLabel: hit.scopeLabel,
      title: hit.title,
      meta: hit.meta,
      queryUsed: query.trim(),
      target: hit.target,
    });
    setQuery('');
    setScope('all');
    setIsOpen(false);
    onSelectResult(hit.target);
  };

  const handleChooseRecent = (item: RecentNavigationItem) => {
    recordRecentNavigation({
      id: item.id,
      scopeLabel: item.scopeLabel,
      title: item.title,
      meta: item.meta,
      queryUsed: item.queryUsed,
      target: item.target,
    });
    setQuery('');
    setScope('all');
    setIsOpen(false);
    onSelectResult(item.target);
  };

  const handleRemoveRecent = (id: string) => {
    setRecentItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveRecentSearches(next);
      return next;
    });
  };

  const handleClearRecent = () => {
    setRecentItems([]);
    saveRecentSearches([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
      return;
    }

    if (showResultsPanel && visibleHits.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % visibleHits.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + visibleHits.length) % visibleHits.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = visibleHits[activeIndex];
        if (chosen) handleChoose(chosen);
      }
      return;
    }

    if (showRecentPanel && recentItems.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % recentItems.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + recentItems.length) % recentItems.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = recentItems[activeIndex];
        if (chosen) handleChooseRecent(chosen);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative mb-8 no-print">
      <div className="relative flex items-center bg-white border border-slate-200 rounded-md focus-within:border-blue-900 focus-within:ring-2 focus-within:ring-blue-900/20 transition-colors">
        <Search
          className="w-4 h-4 text-slate-400 ml-3.5 shrink-0 pointer-events-none"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search exhibits, affidavit, witnesses, claims, subpoenas, oral script, or legal terms..."
          aria-label="Global case search"
          aria-expanded={showPanel}
          aria-controls="global-search-results"
          className="w-full px-3 py-2.5 text-sm text-slate-900 bg-transparent placeholder:text-slate-400 focus:outline-none"
        />

        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setScope('all');
              inputRef.current?.focus();
            }}
            aria-label="Clear search query"
            className="p-2 mr-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : (
          <span
            aria-hidden="true"
            className="hidden sm:inline-block mr-3 text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0"
          >
            Ctrl+K
          </span>
        )}
      </div>

      {/* Live Global Search Results or Recent Searches Dropdown */}
      {showPanel && (
        <div
          id="global-search-results"
          role="region"
          aria-label={showRecentPanel ? 'Recent searches' : 'Global case search results'}
          className="absolute left-0 right-0 top-full mt-2 z-30 bg-white border border-slate-200 rounded-md shadow-lg overflow-hidden"
        >
          {showRecentPanel ? (
            <>
              {/* Recent Searches Header */}
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-slate-800">Recent Searches</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {recentItems.length}/{MAX_RECENT_SEARCHES}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-slate-500 hidden sm:inline">
                    Use ↑↓ and Enter to jump
                  </span>
                  <button
                    type="button"
                    onClick={handleClearRecent}
                    className="text-xs font-medium text-slate-500 hover:text-slate-900 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 rounded"
                  >
                    Clear history
                  </button>
                </div>
              </div>

              {/* Last 5 Navigation Targets */}
              <ul className="max-h-96 overflow-y-auto divide-y divide-slate-200">
                {recentItems.map((item, idx) => {
                  const isSelected = idx === activeIndex;
                  return (
                    <li
                      key={`${item.id}-${item.visitedAt}`}
                      className={`flex items-center justify-between gap-2 transition-colors ${
                        isSelected ? 'bg-slate-50' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleChooseRecent(item)}
                        className="flex-1 min-w-0 text-left px-4 py-3 flex items-start justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-900"
                      >
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <p className="text-xs text-slate-500 truncate">
                            <span className="font-semibold text-blue-900">{item.scopeLabel}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{item.meta}</span>
                            {item.queryUsed && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span>Matched &ldquo;{item.queryUsed}&rdquo;</span>
                              </>
                            )}
                          </p>
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {item.title}
                          </p>
                        </div>
                        <ArrowRight
                          className={`w-4 h-4 mt-1 shrink-0 transition-colors ${
                            isSelected ? 'text-blue-900' : 'text-slate-300'
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveRecent(item.id)}
                        aria-label={`Remove ${item.title} from recent searches`}
                        className="p-2 mr-2 text-slate-400 hover:text-slate-700 rounded cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <>
              {/* Scope Filter Header */}
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div
                  role="group"
                  aria-label="Filter search results by section"
                  className="flex flex-wrap items-center gap-1 p-0.5 bg-slate-200/70 rounded-md"
                >
                  {(
                    [
                      { id: 'all', label: 'All', count: counts.all },
                      { id: 'evidence', label: 'Evidence Ledger', count: counts.evidence },
                      { id: 'affidavit', label: 'Affidavit', count: counts.affidavit },
                      { id: 'profile', label: 'Case Profile', count: counts.profile },
                      { id: 'operations', label: 'Case Tools', count: counts.operations },
                      { id: 'protocol', label: 'Protocol & Glossary', count: counts.protocol },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setScope(tab.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                        scope === tab.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label} ({tab.count})
                    </button>
                  ))}
                </div>

                <span className="text-[11px] text-slate-500 hidden sm:inline">
                  Use ↑↓ and Enter to jump · Esc to close
                </span>
              </div>

              {/* Results List */}
              {visibleHits.length === 0 ? (
                <div className="px-5 py-8 text-center space-y-1">
                  <p className="text-sm font-medium text-slate-900">
                    No matching records for &ldquo;{query.trim()}&rdquo;
                  </p>
                  <p className="text-xs text-slate-500">
                    Try searching by exhibit code (e.g. EX-01), party name, statutory section, or keyword.
                  </p>
                </div>
              ) : (
                <ul className="max-h-96 overflow-y-auto divide-y divide-slate-200">
                  {visibleHits.map((hit, idx) => {
                    const isSelected = idx === activeIndex;
                    return (
                      <li key={hit.id}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => handleChoose(hit)}
                          className={`w-full text-left px-4 py-3 flex items-start justify-between gap-4 transition-colors cursor-pointer ${
                            isSelected ? 'bg-slate-50' : 'bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="space-y-1 min-w-0 flex-1">
                            <p className="text-xs text-slate-500">
                              <span className="font-semibold text-blue-900">{hit.scopeLabel}</span>
                              <span aria-hidden="true"> · </span>
                              <span>{hit.meta}</span>
                            </p>
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {renderHighlightedText(hit.title, query)}
                            </p>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {renderHighlightedText(hit.snippet, query)}
                            </p>
                          </div>
                          <ArrowRight
                            className={`w-4 h-4 mt-1 shrink-0 transition-colors ${
                              isSelected ? 'text-blue-900' : 'text-slate-300'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
