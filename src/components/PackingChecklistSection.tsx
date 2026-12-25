import { FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  FolderOpen,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  collectCitedExhibitsForFooter,
  formatAudCurrency,
  formatAustralianDate,
  formatParagraphCitationList,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  AffidavitParagraph,
  CaseProfile,
  ClaimLineItem,
  CourtPackingState,
  CustomScottIssue,
  EvidenceExhibit,
  FeeWaiverProfile,
  HearingDayNote,
  OralOutline,
  ScottScheduleResponse,
  ServiceFilingEntry,
  SubpoenaRecord,
  WitnessQuestion,
  WitnessRecord,
  WitnessStatement,
} from '../types/legal';

interface PackingChecklistSectionProps {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  oralOutline: OralOutline;
  witnesses: WitnessRecord[];
  witnessStatements: WitnessStatement[];
  claimItems?: ClaimLineItem[];
  witnessQuestions?: WitnessQuestion[];
  serviceLog?: ServiceFilingEntry[];
  subpoenas?: SubpoenaRecord[];
  scottResponses?: Record<string, ScottScheduleResponse>;
  customScottIssues?: CustomScottIssue[];
  feeWaiver?: FeeWaiverProfile;
  hearingNotes?: HearingDayNote[];
  packingState: CourtPackingState;
  onUpdatePackingState: (next: CourtPackingState) => void;
}

interface CaseDocumentOption {
  id: string;
  title: string;
  meta: string;
  estimatedPages: number;
  statusWarning?: string;
}

interface PaginatedPackingExhibit extends EvidenceExhibit {
  startPage: number;
  endPage: number;
  citedParas: number[];
}

export const CORE_CASE_DOCUMENT_IDS = [
  'doc-affidavit',
  'doc-chronology',
  'doc-oral',
  'doc-orders',
] as const;

export function PackingChecklistSection({
  profile,
  exhibits,
  paragraphs,
  oralOutline,
  witnesses,
  witnessStatements,
  claimItems = [],
  witnessQuestions = [],
  serviceLog = [],
  subpoenas = [],
  scottResponses = {},
  customScottIssues = [],
  feeWaiver,
  hearingNotes = [],
  packingState,
  onUpdatePackingState,
}: PackingChecklistSectionProps) {
  const [customLabel, setCustomLabel] = useState('');
  const [customDetail, setCustomDetail] = useState('');
  const [customPages, setCustomPages] = useState(1);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [copiedList, setCopiedList] = useState(false);

  const jur = JURISDICTIONS[profile.jurisdiction];

  // Build Affidavit citation map so litigants immediately know which exhibits are cited
  const citedParasByCode = useMemo(() => {
    const entries = collectCitedExhibitsForFooter(paragraphs, exhibits);
    const map = new Map<string, number[]>();
    for (const entry of entries) {
      map.set(entry.code.trim().toUpperCase(), entry.paragraphNumbers);
    }
    return map;
  }, [paragraphs, exhibits]);

  // Sort exhibits strictly chronologically and assign consecutive Court Book pages
  const paginatedExhibits = useMemo<PaginatedPackingExhibit[]>(() => {
    const sorted = [...exhibits].sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date);
      if (dateCmp !== 0) return dateCmp;
      return a.exhibitCode.localeCompare(b.exhibitCode);
    });

    let cursor = 1;
    return sorted.map((ex) => {
      const startPage = cursor;
      const endPage = cursor + Math.max(1, ex.pageCount) - 1;
      cursor = endPage + 1;
      const citedParas = citedParasByCode.get(ex.exhibitCode.trim().toUpperCase()) ?? [];
      return {
        ...ex,
        startPage,
        endPage,
        citedParas,
      };
    });
  }, [exhibits, citedParasByCode]);

  const witnessById = useMemo(
    () => new Map(witnesses.map((w) => [w.id, w])),
    [witnesses]
  );

  // Build selectable Case Documents list from live workspace content
  const caseDocuments = useMemo<CaseDocumentOption[]>(() => {
    const filledOralBeats = [
      oralOutline.openingStatement,
      oralOutline.keyIssues,
      oralOutline.evidenceSummary,
      oralOutline.closingOrders,
    ].filter((s) => s.trim().length > 0).length;

    const affidavitPages = Math.max(2, Math.ceil((paragraphs.length + 2) / 3));
    const totalExhibitPages = paginatedExhibits.reduce((sum, e) => sum + e.pageCount, 0);

    const coreDocs: CaseDocumentOption[] = [
      {
        id: 'doc-affidavit',
        title: `${profile.oathType} Affidavit & Exhibit Cross-Reference Index`,
        meta: `${paragraphs.length} ${paragraphs.length === 1 ? 'paragraph' : 'paragraphs'} · ${citedParasByCode.size} linked exhibits · ~${affidavitPages} pp.`,
        estimatedPages: affidavitPages,
        statusWarning:
          paragraphs.length === 0 ? 'No affidavit paragraphs drafted yet' : undefined,
      },
      {
        id: 'doc-chronology',
        title: 'Master Case Chronology & Court Book Index',
        meta: `${paginatedExhibits.length} indexed exhibits · ${totalExhibitPages} Court Book pp. · 2 pp. index`,
        estimatedPages: 2,
      },
      {
        id: 'doc-oral',
        title: 'Oral Submission Outline (3-Minute Mention Script)',
        meta: `${filledOralBeats} of 4 oral beats prepared · 1 p.`,
        estimatedPages: 1,
        statusWarning:
          filledOralBeats < 4 ? 'Some oral submission beats are still blank' : undefined,
      },
      {
        id: 'doc-orders',
        title: 'Matter Particulars & Minute of Orders Sought',
        meta: `${profile.fileNumber ? `File ${profile.fileNumber}` : 'File number pending'} · ${profile.courtTier.split('(')[0].trim()} · 1 p.`,
        estimatedPages: 1,
        statusWarning: !profile.ordersSought.trim()
          ? 'Orders sought text is currently empty'
          : undefined,
      },
    ];

    if (witnesses.length > 0) {
      coreDocs.push({
        id: 'doc-witness-register',
        title: 'Witness Attendance Register & Contact Summary',
        meta: `${witnesses.length} ${witnesses.length === 1 ? 'witness' : 'witnesses'} logged · 1 p.`,
        estimatedPages: 1,
      });
    }

    if (claimItems.length > 0) {
      const claimSum = claimItems.reduce((sum, item) => sum + item.amount, 0);
      const unlinkedClaimCount = claimItems.filter(
        (item) => item.category !== 'Filing & Service Fees' && !item.linkedExhibitCode
      ).length;
      coreDocs.push({
        id: 'doc-claims',
        title: 'Itemised Schedule of Claim & Costs',
        meta: `${claimItems.length} ${claimItems.length === 1 ? 'entry' : 'entries'} · ${formatAudCurrency(claimSum)} principal/fees · 1 p.`,
        estimatedPages: 1,
        statusWarning:
          unlinkedClaimCount > 0
            ? `${unlinkedClaimCount} claim ${unlinkedClaimCount === 1 ? 'item has' : 'items have'} no linked supporting exhibit`
            : undefined,
      });
    }

    if (witnessQuestions.length > 0) {
      const scriptPages = Math.max(1, Math.ceil(witnessQuestions.length / 5));
      coreDocs.push({
        id: 'doc-questions',
        title: 'Witness Examination & Cross-Examination Script',
        meta: `${witnessQuestions.length} planned ${witnessQuestions.length === 1 ? 'question' : 'questions'} · ~${scriptPages} ${scriptPages === 1 ? 'p.' : 'pp.'}`,
        estimatedPages: scriptPages,
      });
    }

    if (serviceLog.length > 0) {
      const missingProofCount = serviceLog.filter((entry) => !entry.proofHeld).length;
      coreDocs.push({
        id: 'doc-service-log',
        title: 'Proof of Service & Registry Filing Receipts',
        meta: `${serviceLog.length} logged ${serviceLog.length === 1 ? 'event' : 'events'} · ${serviceLog.length - missingProofCount}/${serviceLog.length} proofs held · 2 pp.`,
        estimatedPages: 2,
        statusWarning:
          missingProofCount > 0
            ? `${missingProofCount} logged filing/service ${missingProofCount === 1 ? 'entry is' : 'entries are'} still missing saved proof`
            : undefined,
      });
    }

    if (subpoenas.length > 0) {
      const unpaidConduct = subpoenas.filter(
        (s) => s.conductMoneyAmount > 0 && !s.conductMoneyPaid && s.status !== 'Produced / Complied'
      ).length;
      coreDocs.push({
        id: 'doc-subpoenas',
        title: 'Subpoena Copies, Schedules & Conduct Money Receipts',
        meta: `${subpoenas.length} tracked ${subpoenas.length === 1 ? 'subpoena' : 'subpoenas'} · ${Math.max(1, subpoenas.length)} ${subpoenas.length === 1 ? 'p.' : 'pp.'}`,
        estimatedPages: Math.max(1, subpoenas.length),
        statusWarning:
          unpaidConduct > 0
            ? `${unpaidConduct} ${unpaidConduct === 1 ? 'subpoena has' : 'subpoenas have'} unpaid conduct money`
            : undefined,
      });
    }

    const hasScottContent =
      Object.values(scottResponses).some(
        (r) => r.opposingPosition.trim() || r.rebuttalNote.trim() || r.opposingAmount > 0
      ) || customScottIssues.length > 0;
    if (hasScottContent) {
      const scottCount =
        claimItems.filter((c) => Boolean(scottResponses[c.id])).length + customScottIssues.length;
      coreDocs.push({
        id: 'doc-scott',
        title: 'Scott Schedule (Contested Facts & Quantum Matrix)',
        meta: `${Math.max(1, scottCount)} contested ${
          scottCount === 1 ? 'item' : 'items'
        } mapped · 2 pp.`,
        estimatedPages: 2,
      });
    }

    const hasFeeWaiverPrep = Boolean(
      feeWaiver &&
        (feeWaiver.fortnightlyNetIncome > 0 ||
          feeWaiver.fortnightlyHousingCost > 0 ||
          feeWaiver.fortnightlyLivingExpenses > 0 ||
          feeWaiver.hardshipNotes.trim().length > 0)
    );
    if (hasFeeWaiverPrep) {
      coreDocs.push({
        id: 'doc-feewaiver',
        title: 'Fee Waiver / Hardship Application & Financial Proofs',
        meta: `${
          feeWaiver?.pathway === 'concession'
            ? feeWaiver.concessionCardType || 'Concession Card copy'
            : 'Financial hardship summary & bank/Centrelink statements'
        } · 2 pp.`,
        estimatedPages: 2,
      });
    }

    if (hearingNotes.length > 0) {
      coreDocs.push({
        id: 'doc-hearing-notes',
        title: 'In-Court Directions & Exhibit Tender Sheet',
        meta: `${hearingNotes.length} logged ${
          hearingNotes.length === 1 ? 'entry' : 'entries'
        } · 1 p.`,
        estimatedPages: 1,
      });
    }

    const statementDocs: CaseDocumentOption[] = witnessStatements.map((stmt) => {
      const witness = witnessById.get(stmt.witnessId);
      const witnessLabel = witness ? witness.fullName : 'Witness';
      return {
        id: `doc-wstmt-${stmt.id}`,
        title: `Witness Statement — ${witnessLabel}: ${stmt.title}`,
        meta: `${formatAustralianDate(stmt.dateTaken)} · ${stmt.status} · 2 pp.`,
        estimatedPages: 2,
        statusWarning:
          stmt.status === 'Draft' ? 'Statement still marked Draft (not yet signed)' : undefined,
      };
    });

    return [...coreDocs, ...statementDocs];
  }, [
    profile,
    paragraphs.length,
    oralOutline,
    paginatedExhibits,
    citedParasByCode.size,
    witnesses,
    witnessStatements,
    witnessById,
    claimItems,
    witnessQuestions,
    serviceLog,
    subpoenas,
    scottResponses,
    customScottIssues,
    feeWaiver,
    hearingNotes,
  ]);

  const selectedDocSet = useMemo(
    () => new Set(packingState.selectedDocIds),
    [packingState.selectedDocIds]
  );
  const selectedExhibitSet = useMemo(
    () => new Set(packingState.selectedExhibitIds),
    [packingState.selectedExhibitIds]
  );
  const packedSet = useMemo(
    () => new Set(packingState.packedItemIds),
    [packingState.packedItemIds]
  );

  // Active folder contents (right-hand packing checklist)
  const folderItems = useMemo(() => {
    const items: Array<{
      packId: string;
      kind: 'Case Document' | 'Evidence Exhibit' | 'Custom Item';
      tabCode: string;
      title: string;
      subtitle: string;
      pages: number;
      warning?: string;
    }> = [];

    for (const doc of caseDocuments) {
      if (!selectedDocSet.has(doc.id)) continue;
      items.push({
        packId: doc.id,
        kind: 'Case Document',
        tabCode: 'DOC',
        title: doc.title,
        subtitle: doc.meta,
        pages: doc.estimatedPages,
        warning: doc.statusWarning,
      });
    }

    for (const ex of paginatedExhibits) {
      if (!selectedExhibitSet.has(ex.id)) continue;
      const pageRange =
        ex.startPage === ex.endPage
          ? `p. ${ex.startPage}`
          : `pp. ${ex.startPage}–${ex.endPage}`;
      const warning =
        ex.admissibility === 'Needs Subpoena'
          ? 'Marked Needs Subpoena — confirm custody before hearing'
          : !ex.verified
            ? 'Not yet marked Verified in Evidence Ledger'
            : undefined;
      items.push({
        packId: `ex-${ex.id}`,
        kind: 'Evidence Exhibit',
        tabCode: ex.exhibitCode,
        title: ex.title,
        subtitle: `${formatAustralianDate(ex.date)} · Court Book ${pageRange} · ${ex.admissibility}`,
        pages: ex.pageCount,
        warning,
      });
    }

    for (const custom of packingState.customItems) {
      items.push({
        packId: `custom-${custom.id}`,
        kind: 'Custom Item',
        tabCode: 'ADD',
        title: custom.label,
        subtitle: custom.detail || `${custom.pages} ${custom.pages === 1 ? 'page' : 'pages'}`,
        pages: custom.pages,
      });
    }

    return items;
  }, [caseDocuments, selectedDocSet, paginatedExhibits, selectedExhibitSet, packingState.customItems]);

  const packedCount = folderItems.filter((item) => packedSet.has(item.packId)).length;
  const singleSetPages = folderItems.reduce((sum, item) => sum + item.pages, 0);
  const totalPhysicalSheets = singleSetPages * packingState.copySets;
  const warningCount = folderItems.filter((item) => Boolean(item.warning)).length;
  const allPacked = folderItems.length > 0 && packedCount === folderItems.length;

  const toggleDocSelection = (docId: string) => {
    const exists = selectedDocSet.has(docId);
    const nextSelected = exists
      ? packingState.selectedDocIds.filter((id) => id !== docId)
      : [...packingState.selectedDocIds, docId];
    onUpdatePackingState({
      ...packingState,
      selectedDocIds: nextSelected,
      packedItemIds: exists
        ? packingState.packedItemIds.filter((id) => id !== docId)
        : packingState.packedItemIds,
    });
  };

  const toggleExhibitSelection = (exhibitId: string) => {
    const exists = selectedExhibitSet.has(exhibitId);
    const nextSelected = exists
      ? packingState.selectedExhibitIds.filter((id) => id !== exhibitId)
      : [...packingState.selectedExhibitIds, exhibitId];
    const packKey = `ex-${exhibitId}`;
    onUpdatePackingState({
      ...packingState,
      selectedExhibitIds: nextSelected,
      packedItemIds: exists
        ? packingState.packedItemIds.filter((id) => id !== packKey)
        : packingState.packedItemIds,
    });
  };

  const selectAllExhibits = () => {
    onUpdatePackingState({
      ...packingState,
      selectedExhibitIds: paginatedExhibits.map((ex) => ex.id),
    });
  };

  const selectCitedExhibitsOnly = () => {
    const citedIds = paginatedExhibits
      .filter((ex) => ex.citedParas.length > 0)
      .map((ex) => ex.id);
    onUpdatePackingState({
      ...packingState,
      selectedExhibitIds: citedIds,
    });
  };

  const clearSelectedExhibits = () => {
    onUpdatePackingState({
      ...packingState,
      selectedExhibitIds: [],
      packedItemIds: packingState.packedItemIds.filter((id) => !id.startsWith('ex-')),
    });
  };

  const selectAllDocs = () => {
    onUpdatePackingState({
      ...packingState,
      selectedDocIds: caseDocuments.map((d) => d.id),
    });
  };

  const togglePackedItem = (packId: string) => {
    const exists = packedSet.has(packId);
    onUpdatePackingState({
      ...packingState,
      packedItemIds: exists
        ? packingState.packedItemIds.filter((id) => id !== packId)
        : [...packingState.packedItemIds, packId],
    });
  };

  const handleResetPacked = () => {
    onUpdatePackingState({
      ...packingState,
      packedItemIds: [],
    });
  };

  const handleAddCustomItem = (e: FormEvent) => {
    e.preventDefault();
    if (!customLabel.trim()) return;
    const nextItem = {
      id: `cpack-${Date.now()}`,
      label: customLabel.trim(),
      detail: customDetail.trim(),
      pages: Math.max(1, Number(customPages) || 1),
    };
    onUpdatePackingState({
      ...packingState,
      customItems: [...packingState.customItems, nextItem],
    });
    setCustomLabel('');
    setCustomDetail('');
    setCustomPages(1);
    setShowCustomForm(false);
  };

  const handleRemoveCustomItem = (customId: string) => {
    onUpdatePackingState({
      ...packingState,
      customItems: packingState.customItems.filter((item) => item.id !== customId),
      packedItemIds: packingState.packedItemIds.filter((id) => id !== `custom-${customId}`),
    });
  };

  const handleCopyPackingList = () => {
    const lines: string[] = [
      'COURT DAY PHYSICAL FOLDER — PACKING CHECKLIST',
      `Matter: ${profile.caseTitle || 'Untitled Matter'} (${profile.fileNumber || 'File pending'})`,
      `Forum:  ${profile.courtTier} (${jur.code}) · Hearing: ${formatAustralianDate(profile.hearingDate)}`,
      `Copies: ${packingState.copySets === 3 ? '3 identical sets (Bench, Opposing Party, Self)' : '1 set (Self Reference)'} · Est. ${totalPhysicalSheets} total sheets`,
      '--------------------------------------------------------------------------------',
      ...folderItems.map((item) => {
        const mark = packedSet.has(item.packId) ? 'X' : ' ';
        return `[${mark}] [${item.tabCode}] ${item.title} (${item.subtitle})`;
      }),
      '--------------------------------------------------------------------------------',
      `Packed: ${packedCount} of ${folderItems.length} folder items`,
    ];
    if (navigator.clipboard) {
      navigator.clipboard.writeText(lines.join('\n')).catch(() => {});
    }
    setCopiedList(true);
    window.setTimeout(() => setCopiedList(false), 1800);
  };

  return (
    <section
      aria-labelledby="packing-checklist-heading"
      className="bg-white border border-slate-200 rounded-md p-6 space-y-6 print-section-break"
    >
      {/* Header */}
      <div className="border-b border-slate-200 pb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <h2
            id="packing-checklist-heading"
            className="text-xl font-semibold text-slate-900 flex items-center gap-2"
          >
            <FolderOpen className="w-5 h-5 text-blue-900 shrink-0" aria-hidden="true" />
            <span>Court Day Packing Checklist — Physical Folder Builder</span>
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Select the exact case documents and Evidence Ledger exhibits you need in your physical
            court binder, set your copy count (standard 3 identical sets for Bench, Opponent, and
            Self), and check off each document as you place it into your folder.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <div
            role="group"
            aria-label="Physical copy sets"
            className="inline-flex border border-slate-300 rounded-md overflow-hidden text-xs font-medium"
          >
            <button
              type="button"
              onClick={() => onUpdatePackingState({ ...packingState, copySets: 3 })}
              aria-pressed={packingState.copySets === 3}
              className={`px-3 py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                packingState.copySets === 3
                  ? 'bg-blue-900 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              3 Sets (Bench · Opponent · Self)
            </button>
            <button
              type="button"
              onClick={() => onUpdatePackingState({ ...packingState, copySets: 1 })}
              aria-pressed={packingState.copySets === 1}
              className={`px-3 py-1.5 border-l border-slate-300 transition-colors cursor-pointer whitespace-nowrap ${
                packingState.copySets === 1
                  ? 'bg-blue-900 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              1 Set (Self)
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyPackingList}
            disabled={folderItems.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            {copiedList ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy List</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Folder Sheet</span>
          </button>
        </div>
      </div>

      {/* Summary Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs tabular-nums">
        <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 space-y-0.5">
          <p className="text-slate-500 font-medium">Folder Packing Progress</p>
          <p
            className={`font-mono text-sm font-semibold ${
              allPacked ? 'text-emerald-800' : 'text-slate-900'
            }`}
          >
            {packedCount} of {folderItems.length} items packed
          </p>
          <p className="text-slate-500">
            {folderItems.length === 0
              ? 'Select documents or exhibits below'
              : allPacked
                ? 'Physical court folder ready for hearing'
                : `${folderItems.length - packedCount} remaining to place in folder`}
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 space-y-0.5">
          <p className="text-slate-500 font-medium">Estimated Printing Volume</p>
          <p className="font-mono text-sm font-semibold text-slate-900">
            ~{totalPhysicalSheets} sheets ({packingState.copySets}{' '}
            {packingState.copySets === 1 ? 'set' : 'sets'})
          </p>
          <p className="text-slate-500">
            {singleSetPages} pages per set · {packingState.selectedExhibitIds.length} exhibits ·{' '}
            {packingState.selectedDocIds.length} case docs
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 space-y-0.5">
          <p className="text-slate-500 font-medium">Pre-Print Readiness Check</p>
          <p
            className={`font-mono text-sm font-semibold ${
              warningCount > 0 ? 'text-amber-800' : 'text-emerald-800'
            }`}
          >
            {warningCount === 0
              ? 'No readiness flags'
              : `${warningCount} ${warningCount === 1 ? 'item needs' : 'items need'} attention`}
          </p>
          <p className="text-slate-500">
            {warningCount === 0
              ? 'All selected exhibits & statements verified'
              : 'Review unverified, draft, or subpoena notices below'}
          </p>
        </div>
      </div>

      {/* Two-Column Split: Left Selector | Right Physical Folder Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Column 1: Select from Case Documents & Evidence Ledger (Hidden on print if desired, keep visible cleanly or focus print on folder sheet) */}
        <div className="lg:col-span-6 space-y-6 no-print">
          {/* Sub-block A: Case Documents & Witness Statements */}
          <div className="border border-slate-200 rounded-md divide-y divide-slate-200">
            <div className="px-4 py-3 bg-slate-50 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-semibold text-slate-800">
                  1. Case Documents &amp; Statements
                </h3>
                <p className="text-[11px] text-slate-500">
                  Core pleadings, scripts, and witness statements from your file
                </p>
              </div>
              <button
                type="button"
                onClick={selectAllDocs}
                className="text-xs font-medium text-blue-900 hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
              >
                Select all
              </button>
            </div>

            <ul className="divide-y divide-slate-100">
              {caseDocuments.map((doc) => {
                const isSelected = selectedDocSet.has(doc.id);
                return (
                  <li key={doc.id} className="px-4 py-2.5">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleDocSelection(doc.id)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900 focus:ring-blue-900 cursor-pointer shrink-0"
                      />
                      <span className="min-w-0 flex-1 space-y-0.5">
                        <span className="block text-xs font-semibold text-slate-900 leading-snug">
                          {doc.title}
                        </span>
                        <span className="block text-[11px] text-slate-500 tabular-nums">
                          {doc.meta}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Sub-block B: Evidence Ledger Exhibits */}
          <div className="border border-slate-200 rounded-md divide-y divide-slate-200">
            <div className="px-4 py-3 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-800">
                  2. Evidence Ledger Exhibits ({packingState.selectedExhibitIds.length}/
                  {paginatedExhibits.length} selected)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Choose exhibits to print with numbered divider tabs for your folder
                </p>
              </div>
              {paginatedExhibits.length > 0 && (
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={selectCitedExhibitsOnly}
                    className="font-medium text-blue-900 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Cited only
                  </button>
                  <button
                    type="button"
                    onClick={selectAllExhibits}
                    className="font-medium text-blue-900 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    Select all
                  </button>
                  {packingState.selectedExhibitIds.length > 0 && (
                    <button
                      type="button"
                      onClick={clearSelectedExhibits}
                      className="font-medium text-slate-500 hover:text-slate-900 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}
            </div>

            {paginatedExhibits.length === 0 ? (
              <p className="p-4 text-xs text-slate-500">
                No exhibits indexed in your Evidence Ledger yet. Add exhibits in the Evidence Ledger
                or Chronology tab to select them here.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
                {paginatedExhibits.map((ex) => {
                  const isSelected = selectedExhibitSet.has(ex.id);
                  const pageRange =
                    ex.startPage === ex.endPage
                      ? `p. ${ex.startPage}`
                      : `pp. ${ex.startPage}–${ex.endPage}`;
                  return (
                    <li key={ex.id} className="px-4 py-2.5">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleExhibitSelection(ex.id)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900 focus:ring-blue-900 cursor-pointer shrink-0"
                        />
                        <span className="min-w-0 flex-1 space-y-0.5">
                          <span className="flex flex-wrap items-baseline gap-x-2 text-xs">
                            <span className="font-mono font-semibold text-blue-900">
                              {ex.exhibitCode}
                            </span>
                            <span className="font-semibold text-slate-900">{ex.title}</span>
                          </span>
                          <span className="block text-[11px] text-slate-500 tabular-nums">
                            {formatAustralianDate(ex.date)} · Court Book {pageRange} ·{' '}
                            {ex.admissibility}
                            {ex.citedParas.length > 0
                              ? ` · Affidavit ${formatParagraphCitationList(ex.citedParas)}`
                              : ' · Uncited in Affidavit'}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Sub-block C: Add Custom Physical Folder Item */}
          <div className="border border-slate-200 rounded-md p-4 space-y-3 bg-slate-50/50">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-800">
                3. Extra Physical Items (Originals, Receipts, USB)
              </p>
              <button
                type="button"
                onClick={() => setShowCustomForm((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 hover:text-blue-950 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showCustomForm ? 'Cancel' : 'Add folder item'}</span>
              </button>
            </div>

            {showCustomForm && (
              <form onSubmit={handleAddCustomItem} className="space-y-2.5 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    required
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder="e.g., Original wet-ink lease & stamped filing receipt"
                    aria-label="Custom folder item title"
                    className="sm:col-span-9 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                  />
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={customPages}
                    onChange={(e) => setCustomPages(Math.max(1, Number(e.target.value)))}
                    aria-label="Estimated pages"
                    title="Estimated pages"
                    className="sm:col-span-3 px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={customDetail}
                    onChange={(e) => setCustomDetail(e.target.value)}
                    placeholder="Optional sleeve or tab note (e.g., Front clear pocket)"
                    aria-label="Optional sleeve or tab note"
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md whitespace-nowrap cursor-pointer"
                  >
                    Add to Folder
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Column 2: Physical Court Folder Checklist (Printable Cover Sheet) */}
        <div className="lg:col-span-6 border border-slate-300 rounded-md bg-white divide-y divide-slate-200">
          <div className="px-5 py-3.5 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Physical Folder Contents ({folderItems.length})
              </h3>
              <p className="text-[11px] text-slate-500 tabular-nums">
                Check off each document as you place{' '}
                {packingState.copySets === 3
                  ? 'all 3 printed sets'
                  : 'your printed copy'}{' '}
                behind its divider tab
              </p>
            </div>
            {packedCount > 0 && (
              <button
                type="button"
                onClick={handleResetPacked}
                className="no-print inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Uncheck all</span>
              </button>
            )}
          </div>

          {folderItems.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <p className="text-sm font-medium text-slate-700">
                Your physical folder checklist is currently empty.
              </p>
              <p className="text-xs text-slate-500">
                Tick case documents or Evidence Ledger exhibits on the left to assemble your hearing
                binder.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {folderItems.map((item) => {
                const isPacked = packedSet.has(item.packId);
                const isCustom = item.kind === 'Custom Item';
                const customId = isCustom ? item.packId.replace(/^custom-/, '') : null;

                return (
                  <li
                    key={item.packId}
                    className="px-5 py-3 flex items-start justify-between gap-3 print-avoid-break"
                  >
                    <button
                      type="button"
                      onClick={() => togglePackedItem(item.packId)}
                      aria-pressed={isPacked}
                      className="flex-1 min-w-0 flex items-start gap-3 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 rounded"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          isPacked
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : 'bg-white border-slate-300 group-hover:border-slate-500'
                        }`}
                      >
                        {isPacked && <Check className="w-3 h-3" />}
                      </span>

                      <span className="min-w-0 flex-1 space-y-0.5">
                        <span className="flex flex-wrap items-baseline gap-x-2">
                          <span className="font-mono text-[11px] font-semibold text-blue-900">
                            [{item.tabCode}]
                          </span>
                          <span
                            className={`text-xs font-semibold leading-snug ${
                              isPacked ? 'text-slate-400 line-through' : 'text-slate-900'
                            }`}
                          >
                            {item.title}
                          </span>
                        </span>
                        <span
                          className={`block text-[11px] tabular-nums ${
                            isPacked ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {item.subtitle} · {item.pages * packingState.copySets}{' '}
                          {item.pages * packingState.copySets === 1 ? 'sheet' : 'sheets'}
                        </span>
                        {item.warning && !isPacked && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 pt-0.5">
                            <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{item.warning}</span>
                          </span>
                        )}
                      </span>
                    </button>

                    {isCustom && customId && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomItem(customId)}
                        aria-label={`Remove ${item.title} from folder`}
                        className="no-print p-1 text-slate-400 hover:text-red-700 rounded cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="px-5 py-3 bg-slate-50/70 text-[11px] text-slate-500 leading-relaxed">
            Binder tip: Place your Affidavit and Chronology at the front, followed by each Evidence
            Exhibit behind a labelled tab matching its Exhibit ID ({paginatedExhibits[0]?.exhibitCode || 'EX-01'},{' '}
            {paginatedExhibits[1]?.exhibitCode || 'EX-02'}, …).
          </div>
        </div>
      </div>
    </section>
  );
}
