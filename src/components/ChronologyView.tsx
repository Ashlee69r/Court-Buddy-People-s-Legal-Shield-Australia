import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Download,
  Flag,
  Plus,
  Printer,
  Search,
  X,
} from 'lucide-react';
import {
  calculateDaysUntil,
  collectCitedExhibitsForFooter,
  formatAustralianDate,
  formatParagraphCitationList,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  AdmissibilityStatus,
  AffidavitParagraph,
  CaseIntakeOpsTab,
  CaseProfile,
  CourtDirectionEntry,
  CourtDirectionParty,
  EvidenceCategory,
  EvidenceExhibit,
  LimitationCheckState,
  PostHearingRecord,
  ServiceFilingEntry,
  SubpoenaRecord,
  WitnessStatement,
  WorkspaceTab,
} from '../types/legal';
import {
  calculateLimitationDeadline,
  getAppealWindowForForum,
  getLimitationRulesForJurisdiction,
} from '../utils/australianDeadlines';
import {
  collectCourtCalendarEvents,
  downloadCourtDatesIcs,
} from '../utils/calendarExport';
import { ChronologyTimeline, PaginatedExhibit } from './ChronologyTimeline';

interface ChronologyViewProps {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  witnessStatements: WitnessStatement[];
  serviceLog?: ServiceFilingEntry[];
  subpoenas?: SubpoenaRecord[];
  limitationState?: LimitationCheckState;
  postHearing?: PostHearingRecord;
  courtDirections?: CourtDirectionEntry[];
  onAddExhibit: (exhibit: Omit<EvidenceExhibit, 'id'>) => void;
  onAddCourtDirection?: (entry: Omit<CourtDirectionEntry, 'id'>) => void;
  onToggleVerified: (id: string) => void;
  onNavigate: (tab: WorkspaceTab, opsTab?: CaseIntakeOpsTab) => void;
}

const EVIDENCE_CATEGORIES: EvidenceCategory[] = [
  'Correspondence',
  'Financial Record',
  'Statutory Notice',
  'Photograph / Media',
  'Witness Record',
  'Contract / Lease',
];

const ADMISSIBILITY_OPTIONS: AdmissibilityStatus[] = [
  'Original Held',
  'Certified Copy',
  'Electronic Record',
  'Needs Subpoena',
];

type ReadinessFilter = 'All' | 'Uncited' | 'Unverified' | 'Subpoena';

function nextExhibitCode(exhibits: EvidenceExhibit[]): string {
  const maxNum = exhibits.reduce((max, ex) => {
    const match = ex.exhibitCode.match(/(\d+)/);
    const num = match ? Number(match[1]) : 0;
    return num > max ? num : max;
  }, 0);
  return `EX-${String(maxNum + 1).padStart(2, '0')}`;
}

function parseIsoDateUtc(isoDate: string): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  return Number.isNaN(utc) ? null : utc;
}

function buildQuickCitation(ex: PaginatedExhibit): string {
  const pageRange =
    ex.startPage === ex.endPage
      ? `p. ${ex.startPage}`
      : `pp. ${ex.startPage}–${ex.endPage}`;
  return `Exhibit ${ex.exhibitCode} (${ex.title}, dated ${formatAustralianDate(
    ex.date
  )}, Court Book ${pageRange})`;
}

function formatMilestoneRelative(days: number | null): { label: string; tone: string } {
  if (days === null) return { label: 'Date not set', tone: 'text-slate-500' };
  if (days < 0) {
    return {
      label: `${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} ago`,
      tone: 'text-slate-500',
    };
  }
  if (days === 0) return { label: 'Today', tone: 'text-red-700' };
  if (days <= 7) {
    return {
      label: `In ${days} ${days === 1 ? 'day' : 'days'} · Urgent`,
      tone: 'text-red-700',
    };
  }
  if (days <= 21) {
    return {
      label: `In ${days} days · Approaching`,
      tone: 'text-amber-700',
    };
  }
  return { label: `In ${days} days`, tone: 'text-emerald-700' };
}

export function ChronologyView({
  profile,
  exhibits,
  paragraphs,
  witnessStatements,
  serviceLog = [],
  subpoenas = [],
  limitationState,
  postHearing,
  courtDirections = [],
  onAddExhibit,
  onAddCourtDirection,
  onToggleVerified,
  onNavigate,
}: ChronologyViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | EvidenceCategory>('All');
  const [readinessFilter, setReadinessFilter] = useState<ReadinessFilter>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showMilestoneForm, setShowMilestoneForm] = useState(false);

  const defaultParty: CourtDirectionParty = /respondent|defendant/i.test(profile.litigantRole)
    ? 'Respondent'
    : 'Applicant';

  const buildDefaultMilestoneDate = () => {
    const dt = new Date();
    dt.setDate(dt.getDate() + 7);
    return dt.toISOString().slice(0, 10);
  };

  const [milestoneForm, setMilestoneForm] = useState<{
    orderNumber: string;
    dueDate: string;
    dueTime: string;
    party: CourtDirectionParty;
    orderText: string;
    complianceNote: string;
  }>({
    orderNumber: `Order ${courtDirections.length + 1}`,
    dueDate: buildDefaultMilestoneDate(),
    dueTime: '4:00 PM',
    party: defaultParty,
    orderText: '',
    complianceNote: '',
  });

  const [formState, setFormState] = useState({
    exhibitCode: nextExhibitCode(exhibits),
    date: new Date().toISOString().slice(0, 10),
    title: '',
    category: 'Correspondence' as EvidenceCategory,
    factProved: '',
    admissibility: 'Electronic Record' as AdmissibilityStatus,
    pageCount: 1,
  });

  const jur = JURISDICTIONS[profile.jurisdiction];

  // Always compute Court Book consecutive pagination across ALL exhibits sorted strictly by date
  const allPaginatedExhibits = useMemo<PaginatedExhibit[]>(() => {
    const sorted = [...exhibits].sort((a, b) => {
      const aUtc = parseIsoDateUtc(a.date);
      const bUtc = parseIsoDateUtc(b.date);
      if (aUtc !== null && bUtc !== null && aUtc !== bUtc) return aUtc - bUtc;
      if (aUtc !== null && bUtc === null) return -1;
      if (aUtc === null && bUtc !== null) return 1;
      return a.exhibitCode.localeCompare(b.exhibitCode);
    });

    let cursor = 1;
    return sorted.map((ex) => {
      const startPage = cursor;
      const endPage = cursor + Math.max(1, ex.pageCount) - 1;
      cursor = endPage + 1;
      return {
        ...ex,
        startPage,
        endPage,
      };
    });
  }, [exhibits]);

  // Cross-reference maps: Affidavit paragraphs & Witness statements per exhibit code
  const affidavitParasByCode = useMemo(() => {
    const entries = collectCitedExhibitsForFooter(paragraphs, exhibits);
    const map = new Map<string, number[]>();
    for (const entry of entries) {
      map.set(entry.code.trim().toUpperCase(), entry.paragraphNumbers);
    }
    return map;
  }, [paragraphs, exhibits]);

  const witnessStatementsByCode = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const stmt of witnessStatements) {
      for (const rawCode of stmt.linkedExhibitCodes) {
        const key = rawCode.trim().toUpperCase();
        if (!key) continue;
        const existing = map.get(key) ?? [];
        existing.push(stmt.title || 'Witness Statement');
        map.set(key, existing);
      }
    }
    return map;
  }, [witnessStatements]);

  // Chronology summary stats across full exhibit set
  const summaryStats = useMemo(() => {
    const dated = allPaginatedExhibits.filter((ex) => parseIsoDateUtc(ex.date) !== null);
    const undatedCount = allPaginatedExhibits.length - dated.length;
    const verifiedCount = allPaginatedExhibits.filter((ex) => ex.verified).length;
    const totalPages = allPaginatedExhibits.reduce((sum, ex) => sum + ex.pageCount, 0);
    const citedCount = allPaginatedExhibits.filter((ex) => {
      const refs = affidavitParasByCode.get(ex.exhibitCode.trim().toUpperCase());
      return Boolean(refs && refs.length > 0);
    }).length;

    let spanDays = 0;
    let firstDate = '';
    let lastDate = '';
    if (dated.length > 0) {
      firstDate = dated[0].date;
      lastDate = dated[dated.length - 1].date;
      const firstUtc = parseIsoDateUtc(firstDate) ?? 0;
      const lastUtc = parseIsoDateUtc(lastDate) ?? 0;
      spanDays = Math.max(0, Math.round((lastUtc - firstUtc) / 86_400_000));
    }

    return {
      datedCount: dated.length,
      undatedCount,
      verifiedCount,
      totalPages,
      citedCount,
      uncitedCount: allPaginatedExhibits.length - citedCount,
      spanDays,
      firstDate,
      lastDate,
    };
  }, [allPaginatedExhibits, affidavitParasByCode]);

  const filteredExhibits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPaginatedExhibits.filter((ex) => {
      if (categoryFilter !== 'All' && ex.category !== categoryFilter) {
        return false;
      }
      if (readinessFilter === 'Uncited') {
        const refs = affidavitParasByCode.get(ex.exhibitCode.trim().toUpperCase());
        if (refs && refs.length > 0) return false;
      } else if (readinessFilter === 'Unverified') {
        if (ex.verified) return false;
      } else if (readinessFilter === 'Subpoena') {
        if (ex.admissibility !== 'Needs Subpoena') return false;
      }
      if (!q) return true;
      return (
        ex.exhibitCode.toLowerCase().includes(q) ||
        ex.title.toLowerCase().includes(q) ||
        ex.factProved.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q) ||
        ex.date.toLowerCase().includes(q) ||
        formatAustralianDate(ex.date).toLowerCase().includes(q)
      );
    });
  }, [allPaginatedExhibits, searchQuery, categoryFilter, readinessFilter, affidavitParasByCode]);

  const isFiltered =
    searchQuery.trim() !== '' || categoryFilter !== 'All' || readinessFilter !== 'All';

  const handleCopyText = (text: string, feedbackKey: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(feedbackKey);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === feedbackKey ? null : curr));
    }, 1800);
  };

  const buildPlainChronologyText = () => {
    const lines: string[] = [
      '================================================================================',
      'CHRONOLOGY OF EVENTS & EVIDENCE SCHEDULE',
      '================================================================================',
      `Matter:           ${profile.caseTitle || 'Untitled Matter'}`,
      `Court / Tribunal: ${profile.courtTier} (${jur.name})`,
      `File Number:      ${profile.fileNumber || 'Pending allocation'}`,
      `Party:            ${profile.litigantName || 'Self-Represented Litigant'} (${profile.litigantRole})`,
      `Total Exhibits:   ${allPaginatedExhibits.length} | Court Book Pages: ${summaryStats.totalPages}`,
      '',
      'CHRONOLOGICAL SEQUENCE OF EVIDENCE EXHIBITS',
      '--------------------------------------------------------------------------------',
    ];

    if (allPaginatedExhibits.length === 0) {
      lines.push('No evidence exhibits indexed yet.');
    } else {
      allPaginatedExhibits.forEach((ex, idx) => {
        const paraNums = affidavitParasByCode.get(ex.exhibitCode.trim().toUpperCase()) ?? [];
        const paraPart =
          paraNums.length > 0
            ? `Affidavit ${formatParagraphCitationList(paraNums)}`
            : 'Not yet cited in Affidavit';
        const pageRange =
          ex.startPage === ex.endPage
            ? `p. ${ex.startPage}`
            : `pp. ${ex.startPage}–${ex.endPage}`;
        lines.push(
          `${String(idx + 1).padStart(2, '0')}. ${formatAustralianDate(ex.date)} | [${ex.exhibitCode}] ${ex.title}`,
          `    Category: ${ex.category} | Court Book: ${pageRange} | ${ex.admissibility} | ${ex.verified ? 'Verified' : 'Unverified'} | ${paraPart}`,
          `    Fact Proved: ${ex.factProved}`,
          ''
        );
      });
    }

    if (proceduralMilestones.length > 0) {
      lines.push(
        'UPCOMING PROCEDURAL MILESTONES',
        '--------------------------------------------------------------------------------'
      );
      proceduralMilestones.forEach((m) => {
        lines.push(`${formatAustralianDate(m.isoDate)} | ${m.label}`);
        lines.push(`    ${m.detail}`);
      });
      lines.push('');
    }

    if (sortedServiceLog.length > 0) {
      lines.push(
        'LOGGED FILING & SERVICE HISTORY',
        '--------------------------------------------------------------------------------'
      );
      sortedServiceLog.forEach((entry) => {
        lines.push(
          `${formatAustralianDate(entry.date)} | [${entry.action}] ${entry.documentName} (${entry.method} — ${entry.proofHeld ? 'Proof Held' : 'Proof Pending'})`
        );
      });
      lines.push('');
    }

    lines.push('================================================================================');
    return lines.join('\n');
  };

  const handleDownloadChronology = () => {
    const text = buildPlainChronologyText();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeTitle = (profile.caseTitle || 'court-buddy-matter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    link.href = url;
    link.download = `${safeTitle}-chronology.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const calendarEventCount = useMemo(
    () =>
      collectCourtCalendarEvents(profile, subpoenas, {
        limitationState,
        postHearing,
        courtDirections,
      }).length,
    [profile, subpoenas, limitationState, postHearing, courtDirections]
  );

  const handleExportCalendarIcs = () => {
    const exported = downloadCourtDatesIcs(profile, subpoenas, {
      limitationState,
      postHearing,
      courtDirections,
    });
    if (exported <= 0) return;
    setCopiedId('export-ics');
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === 'export-ics' ? null : curr));
    }, 2000);
  };

  const openAddFormWithDate = (suggestedDateIso?: string) => {
    setShowMilestoneForm(false);
    setFormState({
      exhibitCode: nextExhibitCode(exhibits),
      date: suggestedDateIso || new Date().toISOString().slice(0, 10),
      title: '',
      category: 'Correspondence',
      factProved: '',
      admissibility: 'Electronic Record',
      pageCount: 1,
    });
    setShowAddForm(true);
    window.requestAnimationFrame(() => {
      const formEl = document.getElementById('chronology-add-exhibit-form');
      if (formEl) {
        formEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  };

  const openQuickMilestoneForm = () => {
    setShowAddForm(false);
    setMilestoneForm({
      orderNumber: `Order ${courtDirections.length + 1}`,
      dueDate: buildDefaultMilestoneDate(),
      dueTime: '4:00 PM',
      party: defaultParty,
      orderText: '',
      complianceNote: '',
    });
    setShowMilestoneForm(true);
    window.requestAnimationFrame(() => {
      const formEl = document.getElementById('chronology-quick-milestone-form');
      if (formEl) {
        formEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  };

  const handleSubmitMilestone = (e: FormEvent) => {
    e.preventDefault();
    if (!onAddCourtDirection || !milestoneForm.orderText.trim() || !milestoneForm.dueDate) return;
    onAddCourtDirection({
      orderNumber: milestoneForm.orderNumber.trim() || `Order ${courtDirections.length + 1}`,
      madeDate: new Date().toISOString().slice(0, 10),
      dueDate: milestoneForm.dueDate,
      dueTime: milestoneForm.dueTime.trim() || '4:00 PM',
      party: milestoneForm.party,
      orderText: milestoneForm.orderText.trim(),
      status: 'Pending',
      complianceNote: milestoneForm.complianceNote.trim(),
    });
    setShowMilestoneForm(false);
    setCopiedId('milestone-added');
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === 'milestone-added' ? null : curr));
    }, 2400);
  };

  const handleSubmitExhibit = (e: FormEvent) => {
    e.preventDefault();
    if (!formState.title.trim() || !formState.factProved.trim()) return;
    onAddExhibit({
      exhibitCode: formState.exhibitCode.trim() || nextExhibitCode(exhibits),
      date: formState.date,
      title: formState.title.trim(),
      category: formState.category,
      factProved: formState.factProved.trim(),
      admissibility: formState.admissibility,
      pageCount: Math.max(1, Number(formState.pageCount) || 1),
      verified: false,
    });
    setShowAddForm(false);
  };

  const filingDays = calculateDaysUntil(profile.filingDeadline);
  const hearingDays = calculateDaysUntil(profile.hearingDate);
  const filingMeta = formatMilestoneRelative(filingDays);
  const hearingMeta = formatMilestoneRelative(hearingDays);

  const proceduralMilestones = useMemo(() => {
    const items: Array<{
      id: string;
      label: string;
      isoDate: string;
      detail: string;
      relative: { label: string; tone: string };
      sortUtc: number;
      targetOpsTab?: CaseIntakeOpsTab;
    }> = [];

    if (profile.filingDeadline) {
      items.push({
        id: 'milestone-filing',
        label: 'Filing & Service Deadline',
        isoDate: profile.filingDeadline,
        detail: `${profile.courtTier} · ${profile.registryLocation || jur.name} — Final date to file and serve affidavit and Court Book exhibits.`,
        relative: filingMeta,
        sortUtc: parseIsoDateUtc(profile.filingDeadline) ?? Number.MAX_SAFE_INTEGER,
      });
    }

    if (profile.hearingDate) {
      items.push({
        id: 'milestone-hearing',
        label: 'Scheduled Hearing / Mention',
        isoDate: profile.hearingDate,
        detail: `${profile.courtTier} · ${profile.registryLocation || jur.name} — Appear as ${profile.litigantRole} with three paginated sets of your Court Book.`,
        relative: hearingMeta,
        sortUtc: parseIsoDateUtc(profile.hearingDate) ?? Number.MAX_SAFE_INTEGER,
      });
    }

    for (const sub of subpoenas) {
      if (sub.status === 'Produced / Complied') continue;

      if (sub.lastServiceDate && sub.status !== 'Served') {
        items.push({
          id: `milestone-sub-serve-${sub.id}`,
          label: `Subpoena Last Service Date — ${sub.addressee}`,
          isoDate: sub.lastServiceDate,
          detail: `${sub.kind} · Status: ${sub.status}${
            sub.conductMoneyAmount > 0
              ? ` · Conduct money $${sub.conductMoneyAmount.toFixed(0)} (${sub.conductMoneyPaid ? 'paid' : 'unpaid'})`
              : ''
          }`,
          relative: formatMilestoneRelative(calculateDaysUntil(sub.lastServiceDate)),
          sortUtc: parseIsoDateUtc(sub.lastServiceDate) ?? Number.MAX_SAFE_INTEGER,
          targetOpsTab: 'subpoenas',
        });
      }

      if (sub.returnDate) {
        items.push({
          id: `milestone-sub-return-${sub.id}`,
          label: `Subpoena Return Date — ${sub.addressee}`,
          isoDate: sub.returnDate,
          detail: `${sub.kind} · Status: ${sub.status} — ${sub.scheduleSummary || 'Check registry production packet or witness attendance.'}`,
          relative: formatMilestoneRelative(calculateDaysUntil(sub.returnDate)),
          sortUtc: parseIsoDateUtc(sub.returnDate) ?? Number.MAX_SAFE_INTEGER,
          targetOpsTab: 'subpoenas',
        });
      }
    }

    if (limitationState?.incidentDate) {
      const rules = getLimitationRulesForJurisdiction(profile.jurisdiction);
      const activeRule = rules.find((r) => r.id === limitationState.causeId) ?? rules[0];
      const calc = activeRule
        ? calculateLimitationDeadline(limitationState.incidentDate, activeRule)
        : null;
      if (calc && activeRule) {
        items.push({
          id: 'milestone-limitation',
          label: `Statutory Limitation Expiry — ${activeRule.label.split('(')[0].trim()}`,
          isoDate: calc.deadlineIso,
          detail: `${activeRule.statuteRef}. Confirm accrual date and registry requirements before filing.`,
          relative: formatMilestoneRelative(calc.daysRemaining),
          sortUtc: parseIsoDateUtc(calc.deadlineIso) ?? Number.MAX_SAFE_INTEGER,
          targetOpsTab: 'deadlines',
        });
      }
    }

    if (postHearing?.judgmentDate) {
      const appealInfo = getAppealWindowForForum(profile.jurisdiction, profile.courtTier);
      const [y, m, d] = postHearing.judgmentDate.split('-').map(Number);
      if (y && m && d) {
        const dt = new Date(Date.UTC(y, m - 1, d + appealInfo.appealDays));
        const appealIso = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(
          2,
          '0'
        )}-${String(dt.getUTCDate()).padStart(2, '0')}`;
        items.push({
          id: 'milestone-appeal',
          label: `Appeal / Review Window (${appealInfo.appealDays} Days)`,
          isoDate: appealIso,
          detail: `${appealInfo.appealBody} · ${appealInfo.statuteRef}`,
          relative: formatMilestoneRelative(calculateDaysUntil(appealIso)),
          sortUtc: parseIsoDateUtc(appealIso) ?? Number.MAX_SAFE_INTEGER,
          targetOpsTab: 'posthearing',
        });
      }
    }

    const balanceDue = Math.max(
      0,
      (postHearing?.amountAwarded ?? 0) - (postHearing?.amountReceived ?? 0)
    );
    if (postHearing?.paymentDueDate && balanceDue > 0) {
      items.push({
        id: 'milestone-payment-due',
        label: `Court Order Payment Due ($${balanceDue.toFixed(2)} remaining)`,
        isoDate: postHearing.paymentDueDate,
        detail: `Outcome: ${postHearing.outcome} · Enforcement status: ${postHearing.enforcementStep}`,
        relative: formatMilestoneRelative(calculateDaysUntil(postHearing.paymentDueDate)),
        sortUtc: parseIsoDateUtc(postHearing.paymentDueDate) ?? Number.MAX_SAFE_INTEGER,
        targetOpsTab: 'posthearing',
      });
    }

    for (const dir of courtDirections) {
      if (dir.status === 'Completed' || !dir.dueDate) continue;
      const days = calculateDaysUntil(dir.dueDate);
      items.push({
        id: `milestone-dir-${dir.id}`,
        label: `Court Direction ${dir.orderNumber ? `(${dir.orderNumber}) ` : ''}: ${dir.orderText} (${dir.dueTime || '4:00 PM'})`,
        isoDate: dir.dueDate,
        detail: `Responsible: ${dir.party} · Status: ${dir.status}${dir.complianceNote ? ` — ${dir.complianceNote}` : ''}`,
        relative:
          days !== null && days < 0
            ? { label: `Overdue by ${Math.abs(days)}d`, tone: 'text-red-700' }
            : formatMilestoneRelative(days),
        sortUtc: parseIsoDateUtc(dir.dueDate) ?? Number.MAX_SAFE_INTEGER,
        targetOpsTab: 'directions',
      });
    }

    return items.sort((a, b) => a.sortUtc - b.sortUtc);
  }, [
    profile,
    jur.name,
    filingMeta,
    hearingMeta,
    subpoenas,
    limitationState,
    postHearing,
    courtDirections,
  ]);

  const sortedServiceLog = useMemo(() => {
    return [...serviceLog].sort((a, b) => {
      const aUtc = parseIsoDateUtc(a.date) ?? 0;
      const bUtc = parseIsoDateUtc(b.date) ?? 0;
      return aUtc - bUtc;
    });
  }, [serviceLog]);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-medium tracking-wide text-slate-500">
            Case Preparation · Master Event Sequence &amp; Visual Timeline
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
            Case Chronology
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every Evidence Exhibit is automatically sorted by document date into a single visual
            timeline. Review the factual arc, spot unexplained date gaps, and verify which exhibits
            are already cited in your Affidavit before your hearing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => handleCopyText(buildPlainChronologyText(), 'copy-chronology')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            {copiedId === 'copy-chronology' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Chronology</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadChronology}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download (.txt)</span>
          </button>

          {calendarEventCount > 0 && (
            <button
              type="button"
              onClick={handleExportCalendarIcs}
              title="Download RFC 5545 calendar file (.ics) with reminders for filing, hearing, and subpoena dates"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer tabular-nums"
            >
              {copiedId === 'export-ics' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Exported (.ics)</span>
                </>
              ) : (
                <>
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Calendar ({calendarEventCount})</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print</span>
          </button>

          {onAddCourtDirection && (
            <button
              type="button"
              onClick={() =>
                showMilestoneForm ? setShowMilestoneForm(false) : openQuickMilestoneForm()
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2 ${
                showMilestoneForm
                  ? 'bg-slate-800 text-white border-slate-800 hover:bg-slate-900'
                  : copiedId === 'milestone-added'
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                    : 'bg-blue-50 text-blue-950 border-blue-200 hover:bg-blue-100'
              }`}
            >
              {showMilestoneForm ? (
                <>
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Close Milestone</span>
                </>
              ) : copiedId === 'milestone-added' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Milestone Added</span>
                </>
              ) : (
                <>
                  <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Quick-Add Milestone</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => (showAddForm ? setShowAddForm(false) : openAddFormWithDate())}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2"
          >
            {showAddForm ? (
              <>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Close Form</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Dated Exhibit</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* 4-Column Case Chronology Readiness Strip */}
      <section
        aria-label="Chronology readiness summary"
        className="bg-white border border-slate-200 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 tabular-nums"
      >
        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Sequenced Exhibits</p>
          <p className="text-xl font-semibold font-mono text-slate-900">
            {summaryStats.datedCount}{' '}
            <span className="text-xs font-sans font-normal text-slate-500">
              {summaryStats.datedCount === 1 ? 'dated event' : 'dated events'}
            </span>
          </p>
          <p className="text-xs text-slate-500">
            {summaryStats.totalPages} Court Book pages · {summaryStats.verifiedCount}/
            {exhibits.length} verified
            {summaryStats.undatedCount > 0 ? ` · ${summaryStats.undatedCount} undated` : ''}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Factual Window</p>
          {summaryStats.datedCount >= 2 ? (
            <>
              <p className="text-sm font-semibold font-mono text-slate-900 leading-snug">
                {formatAustralianDate(summaryStats.firstDate)} –{' '}
                {formatAustralianDate(summaryStats.lastDate)}
              </p>
              <p className="text-xs text-slate-500">
                {summaryStats.spanDays} calendar days covered
              </p>
            </>
          ) : summaryStats.datedCount === 1 ? (
            <>
              <p className="text-sm font-semibold font-mono text-slate-900">
                {formatAustralianDate(summaryStats.firstDate)}
              </p>
              <p className="text-xs text-slate-500">Single dated event recorded</p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold font-mono text-slate-500">No dates indexed</p>
              <p className="text-xs text-slate-500">Add dated exhibits to build your timeline</p>
            </>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Affidavit Coverage</p>
          <p
            className={`text-xl font-semibold font-mono ${
              exhibits.length > 0 && summaryStats.uncitedCount === 0
                ? 'text-emerald-800'
                : summaryStats.uncitedCount > 0
                  ? 'text-amber-800'
                  : 'text-slate-900'
            }`}
          >
            {summaryStats.citedCount}/{exhibits.length}{' '}
            <span className="text-xs font-sans font-normal text-slate-500">referenced</span>
          </p>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-500">
              {exhibits.length === 0
                ? 'No exhibits yet'
                : summaryStats.uncitedCount === 0
                  ? 'All exhibits linked'
                  : `${summaryStats.uncitedCount} not yet cited`}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('affidavit')}
              className="no-print text-blue-900 hover:text-blue-950 font-medium hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              Affidavit →
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Next Court Date</p>
          <p className="text-sm font-semibold font-mono text-slate-900">
            {profile.hearingDate ? formatAustralianDate(profile.hearingDate) : 'Not scheduled'}
          </p>
          <p className={`text-xs font-medium ${hearingMeta.tone}`}>
            {profile.hearingDate ? hearingMeta.label : 'Set hearing date in Case Intake'}
          </p>
        </div>
      </section>

      {/* Collapsible Inline Quick-Add Procedural Milestone Form */}
      {showMilestoneForm && onAddCourtDirection && (
        <section
          id="chronology-quick-milestone-form"
          aria-label="Quick-add procedural milestone to chronology"
          className="bg-white border border-blue-200 rounded-md p-6 space-y-5 no-print scroll-mt-24"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-900">
                Quick-Add Procedural Milestone / Court Direction
              </h2>
              <p className="text-xs text-slate-500">
                Instantly plot a filing deadline, mediation, mention, or court direction onto your
                Chronology timeline and sync it to Calendar (.ics) reminders.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMilestoneForm(false)}
              aria-label="Close quick-add milestone form"
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-slate-500">Quick presets:</span>
            {[
              {
                label: 'File & Serve Reply Affidavit',
                text: 'File and serve Reply Affidavit and updated paginated Court Book',
                party: defaultParty,
              },
              {
                label: 'Mediation / Conciliation',
                text: 'Attend compulsory Court/Tribunal Mediation or Conciliation Conference',
                party: 'Joint' as CourtDirectionParty,
              },
              {
                label: 'Serve Subpoena / Evidence',
                text: 'Serve sealed Subpoena to Produce with conduct money on records custodian',
                party: defaultParty,
              },
              {
                label: 'Opponent Evidence Due',
                text: 'Opposing party to file and serve Response Affidavit and supporting exhibits',
                party: (defaultParty === 'Applicant' ? 'Respondent' : 'Applicant') as CourtDirectionParty,
              },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  setMilestoneForm((prev) => ({
                    ...prev,
                    orderText: preset.text,
                    party: preset.party,
                  }))
                }
                className="px-2.5 py-1 text-[11px] font-medium text-blue-900 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                + {preset.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmitMilestone} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-6 space-y-1.5">
                <label
                  htmlFor="chron-ms-text"
                  className="block text-xs font-medium text-slate-700"
                >
                  Milestone / Direction Description <span className="text-red-700">*</span>
                </label>
                <input
                  id="chron-ms-text"
                  type="text"
                  required
                  value={milestoneForm.orderText}
                  onChange={(e) =>
                    setMilestoneForm({ ...milestoneForm, orderText: e.target.value })
                  }
                  placeholder="e.g., File & serve Outline of Submissions and Scott Schedule"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label
                  htmlFor="chron-ms-date"
                  className="block text-xs font-medium text-slate-700"
                >
                  Due Date <span className="text-red-700">*</span>
                </label>
                <input
                  id="chron-ms-date"
                  type="date"
                  required
                  value={milestoneForm.dueDate}
                  onChange={(e) =>
                    setMilestoneForm({ ...milestoneForm, dueDate: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label
                  htmlFor="chron-ms-time"
                  className="block text-xs font-medium text-slate-700"
                >
                  Due Time
                </label>
                <input
                  id="chron-ms-time"
                  type="text"
                  value={milestoneForm.dueTime}
                  onChange={(e) =>
                    setMilestoneForm({ ...milestoneForm, dueTime: e.target.value })
                  }
                  placeholder="4:00 PM"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label
                  htmlFor="chron-ms-party"
                  className="block text-xs font-medium text-slate-700"
                >
                  Party
                </label>
                <select
                  id="chron-ms-party"
                  value={milestoneForm.party}
                  onChange={(e) =>
                    setMilestoneForm({
                      ...milestoneForm,
                      party: e.target.value as CourtDirectionParty,
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                >
                  <option value="Applicant">Applicant</option>
                  <option value="Respondent">Respondent</option>
                  <option value="Joint">Joint</option>
                  <option value="Third Party">Third Party</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-3 space-y-1.5">
                <label
                  htmlFor="chron-ms-order"
                  className="block text-xs font-medium text-slate-700"
                >
                  Order / Label (Optional)
                </label>
                <input
                  id="chron-ms-order"
                  type="text"
                  value={milestoneForm.orderNumber}
                  onChange={(e) =>
                    setMilestoneForm({ ...milestoneForm, orderNumber: e.target.value })
                  }
                  placeholder="Order 2"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                />
              </div>

              <div className="sm:col-span-9 space-y-1.5">
                <label
                  htmlFor="chron-ms-note"
                  className="block text-xs font-medium text-slate-700"
                >
                  Compliance / Registry Note (Optional)
                </label>
                <input
                  id="chron-ms-note"
                  type="text"
                  value={milestoneForm.complianceNote}
                  onChange={(e) =>
                    setMilestoneForm({ ...milestoneForm, complianceNote: e.target.value })
                  }
                  placeholder="e.g., Lodge via NSW Online Registry and email copy to Respondent solicitor"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowMilestoneForm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save Milestone to Timeline</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Collapsible Inline Quick-Add Exhibit Form */}
      {showAddForm && (
        <section
          id="chronology-add-exhibit-form"
          aria-label="Add dated exhibit to chronology"
          className="bg-white border border-slate-300 rounded-md p-6 space-y-5 no-print scroll-mt-24"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-900">
                Log Dated Exhibit into Chronology
              </h2>
              <p className="text-xs text-slate-500">
                New entries are saved directly to your Evidence Ledger and automatically slotted
                into chronological order by document date.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              aria-label="Close add exhibit form"
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleSubmitExhibit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="chron-ex-code"
                  className="block text-xs font-medium text-slate-700"
                >
                  Exhibit ID
                </label>
                <input
                  id="chron-ex-code"
                  type="text"
                  required
                  value={formState.exhibitCode}
                  onChange={(e) => setFormState({ ...formState, exhibitCode: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="chron-ex-date"
                  className="block text-xs font-medium text-slate-700"
                >
                  Document Date
                </label>
                <input
                  id="chron-ex-date"
                  type="date"
                  required
                  value={formState.date}
                  onChange={(e) => setFormState({ ...formState, date: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="chron-ex-category"
                  className="block text-xs font-medium text-slate-700"
                >
                  Category
                </label>
                <select
                  id="chron-ex-category"
                  value={formState.category}
                  onChange={(e) =>
                    setFormState({ ...formState, category: e.target.value as EvidenceCategory })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                >
                  {EVIDENCE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-6 space-y-1.5">
                <label
                  htmlFor="chron-ex-title"
                  className="block text-xs font-medium text-slate-700"
                >
                  Document Title
                </label>
                <input
                  id="chron-ex-title"
                  type="text"
                  required
                  value={formState.title}
                  onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  placeholder="e.g., Follow-up email to Property Manager regarding mould report"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                />
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <label
                  htmlFor="chron-ex-admissibility"
                  className="block text-xs font-medium text-slate-700"
                >
                  Custody / Admissibility
                </label>
                <select
                  id="chron-ex-admissibility"
                  value={formState.admissibility}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      admissibility: e.target.value as AdmissibilityStatus,
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                >
                  {ADMISSIBILITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label
                  htmlFor="chron-ex-pages"
                  className="block text-xs font-medium text-slate-700"
                >
                  Pages
                </label>
                <input
                  id="chron-ex-pages"
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={formState.pageCount}
                  onChange={(e) =>
                    setFormState({ ...formState, pageCount: Math.max(1, Number(e.target.value)) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="chron-ex-fact"
                className="block text-xs font-medium text-slate-700"
              >
                Fact Proved / Chronological Significance
              </label>
              <textarea
                id="chron-ex-fact"
                rows={2}
                required
                value={formState.factProved}
                onChange={(e) => setFormState({ ...formState, factProved: e.target.value })}
                placeholder="State concisely what factual event or notice this exhibit proves..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save Exhibit to Chronology</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filter & Case-Prep Toolbar */}
      {exhibits.length > 0 && (
        <section
          aria-label="Filter chronology events"
          className="bg-white border border-slate-200 rounded-md p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by exhibit ID, date, title, or fact proved…"
                aria-label="Search chronology exhibits"
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <select
              aria-label="Filter by evidence category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'All' | EvidenceCategory)
              }
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 cursor-pointer"
            >
              <option value="All">All categories</option>
              {EVIDENCE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by preparation readiness"
              value={readinessFilter}
              onChange={(e) => setReadinessFilter(e.target.value as ReadinessFilter)}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 cursor-pointer"
            >
              <option value="All">All readiness states</option>
              <option value="Uncited">Uncited in Affidavit ({summaryStats.uncitedCount})</option>
              <option value="Unverified">
                Unverified ({exhibits.length - summaryStats.verifiedCount})
              </option>
              <option value="Subpoena">Needs Subpoena</option>
            </select>

            {isFiltered && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('All');
                  setReadinessFilter('All');
                }}
                className="text-xs font-medium text-blue-900 hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 self-start lg:self-center">
            {onAddCourtDirection && (
              <button
                type="button"
                onClick={() =>
                  showMilestoneForm ? setShowMilestoneForm(false) : openQuickMilestoneForm()
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-950 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>+ Milestone</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('evidence')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:text-blue-950 whitespace-nowrap cursor-pointer"
            >
              <span>Open Full Evidence Ledger</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* Main Visual Timeline or Empty State */}
      {exhibits.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-md p-10 text-center space-y-4">
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-semibold text-slate-900">
              No dated exhibits in your chronology yet
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Add your first lease, email, invoice, photograph, or statutory notice to automatically
              build a dated visual timeline for your Court Book and Affidavit.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1 no-print">
            <button
              type="button"
              onClick={() => openAddFormWithDate()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add First Dated Exhibit</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('evidence')}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Go to Evidence Ledger
            </button>
          </div>
        </section>
      ) : filteredExhibits.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-md p-8 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900">
            No chronology exhibits match your current filters.
          </p>
          <p className="text-xs text-slate-500">
            Try clearing your search term or switching readiness/category filters to view all{' '}
            {exhibits.length} indexed exhibits.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('All');
              setReadinessFilter('All');
            }}
            className="no-print px-3.5 py-1.5 text-xs font-semibold text-blue-900 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
          >
            Reset Filters
          </button>
        </section>
      ) : (
        <ChronologyTimeline
          exhibits={filteredExhibits}
          isFiltered={isFiltered}
          copiedId={copiedId}
          buildQuickCitation={buildQuickCitation}
          onCopyCitation={handleCopyText}
          onToggleVerified={onToggleVerified}
          onAddExhibitInGap={(suggestedDateIso) => openAddFormWithDate(suggestedDateIso)}
          affidavitParasByCode={affidavitParasByCode}
          witnessStatementsByCode={witnessStatementsByCode}
          onNavigateToAffidavit={() => onNavigate('affidavit')}
          onNavigateToWitnesses={() => onNavigate('intake')}
        />
      )}

      {/* Forward Procedural Milestones & Service History */}
      {(proceduralMilestones.length > 0 || sortedServiceLog.length > 0) && (
        <section
          aria-labelledby="procedural-milestones-heading"
          className="bg-white border border-slate-200 rounded-md p-5 sm:p-6 space-y-6 print-avoid-break"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="space-y-0.5">
              <h2
                id="procedural-milestones-heading"
                className="text-base font-semibold text-slate-900"
              >
                Procedural Milestones &amp; Service Record
              </h2>
              <p className="text-xs text-slate-500">
                Court filing dates, active subpoena deadlines, hearing dates, and logged service
                proofs plotted alongside your factual exhibit sequence.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs no-print">
              {calendarEventCount > 0 && (
                <button
                  type="button"
                  onClick={handleExportCalendarIcs}
                  className="inline-flex items-center gap-1 font-medium text-blue-900 hover:text-blue-950 underline underline-offset-4 cursor-pointer tabular-nums"
                >
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {copiedId === 'export-ics'
                      ? 'Calendar (.ics) downloaded'
                      : `Export ${calendarEventCount} dates (.ics)`}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('intake')}
                className="font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
              >
                Edit dates in Case Intake
              </button>
              {subpoenas.length > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('intake', 'subpoenas')}
                  className="font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                >
                  Subpoena Tracker
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('protocol')}
                className="font-semibold text-blue-900 hover:text-blue-950 hover:underline underline-offset-4 cursor-pointer"
              >
                Courtroom Protocol →
              </button>
            </div>
          </div>

          {proceduralMilestones.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {proceduralMilestones.map((m) => (
                <div
                  key={m.id}
                  className="border border-slate-200 bg-slate-50/70 rounded-md p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                      <Calendar className="w-3.5 h-3.5 text-blue-900" aria-hidden="true" />
                      {formatAustralianDate(m.isoDate)}
                    </span>
                    <span className={`font-sans font-medium ${m.relative.tone}`}>
                      {m.relative.label}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{m.label}</h3>
                    {m.targetOpsTab && (
                      <button
                        type="button"
                        onClick={() => onNavigate('intake', m.targetOpsTab)}
                        className="no-print text-xs font-medium text-blue-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Manage →
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{m.detail}</p>
                </div>
              ))}
            </div>
          )}

          {sortedServiceLog.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-xs font-semibold text-slate-700">
                  Logged Filing &amp; Service History ({sortedServiceLog.length})
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('intake', 'service')}
                  className="no-print text-xs font-medium text-blue-900 hover:underline underline-offset-4 cursor-pointer"
                >
                  Open Service &amp; Filing Log →
                </button>
              </div>
              <div className="border border-slate-200 rounded-md divide-y divide-slate-200">
                {sortedServiceLog.map((entry) => (
                  <div
                    key={entry.id}
                    className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 text-xs"
                  >
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
                      <span className="font-mono font-semibold text-slate-800 tabular-nums shrink-0">
                        {formatAustralianDate(entry.date)}
                      </span>
                      <span className="font-semibold text-slate-900">{entry.documentName}</span>
                      <span className="text-slate-500">
                        {entry.action} · {entry.method}
                      </span>
                    </div>
                    <span
                      className={`font-medium whitespace-nowrap shrink-0 ${
                        entry.proofHeld ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {entry.proofHeld ? 'Proof held' : 'Proof pending'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
