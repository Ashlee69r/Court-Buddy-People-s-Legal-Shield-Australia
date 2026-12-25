import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Check,
  Copy,
  Eye,
  Fingerprint,
  MessageSquare,
  Paperclip,
  Pencil,
  Plus,
  Printer,
  Quote,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { formatAustralianDate } from '../data/australianLegalData';
import {
  AdmissibilityStatus,
  CaseProfile,
  EvidenceCategory,
  EvidenceExhibit,
} from '../types/legal';
import {
  deleteExhibitFile,
  formatFileSize,
  formatShortSha256,
  getExhibitFile,
  listExhibitFileMeta,
  saveExhibitFile,
  StoredExhibitFileMeta,
  verifyExhibitFileIntegrity,
} from '../utils/evidenceFileVault';
import { downloadEvidenceIntegrityCertificatePdf } from '../utils/filingPdfs';
import { ChronologyTimeline } from './ChronologyTimeline';
import { CourtBookPrintPackModal } from './CourtBookPrintPackModal';
import { ImageRedactionModal } from './ImageRedactionModal';
import { MessageThreadFormatterModal } from './MessageThreadFormatterModal';

interface EvidenceLedgerProps {
  profile?: CaseProfile;
  exhibits: EvidenceExhibit[];
  onAddExhibit: (exhibit: Omit<EvidenceExhibit, 'id'>) => string | void;
  onUpdateExhibit: (id: string, patch: Partial<Omit<EvidenceExhibit, 'id'>>) => void;
  onRenumberExhibitsChronologically: () => void;
  onToggleVerified: (id: string) => void;
  onDeleteExhibit: (id: string) => void;
}

type CitationFormat = 'short' | 'formal' | 'annexure';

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

function buildCitationString(
  exhibit: EvidenceExhibit & { startPage: number; endPage: number },
  format: CitationFormat,
  pinpoint: string
): string {
  const bookRange =
    exhibit.startPage === exhibit.endPage
      ? `Court Book p. ${exhibit.startPage}`
      : `Court Book pp. ${exhibit.startPage}–${exhibit.endPage}`;
  const trimmedPin = pinpoint.trim();
  const locationPart = trimmedPin ? `${trimmedPin} (${bookRange})` : bookRange;
  const formattedDate = formatAustralianDate(exhibit.date);

  if (format === 'formal') {
    return `See Exhibit ${exhibit.exhibitCode} (${exhibit.title}, dated ${formattedDate}) at ${locationPart}.`;
  }
  if (format === 'annexure') {
    return `Annexed hereto and marked "${exhibit.exhibitCode}" is a true copy of ${exhibit.title} dated ${formattedDate} (${locationPart}).`;
  }
  return `See Exhibit ${exhibit.exhibitCode} at ${locationPart}`;
}

export function EvidenceLedger({
  profile,
  exhibits,
  onAddExhibit,
  onUpdateExhibit,
  onRenumberExhibitsChronologically,
  onToggleVerified,
  onDeleteExhibit,
}: EvidenceLedgerProps) {
  const [viewMode, setViewMode] = useState<'ledger' | 'chronology'>('ledger');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | EvidenceCategory>('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [printPackOpen, setPrintPackOpen] = useState(false);
  const [messageFormatterOpen, setMessageFormatterOpen] = useState(false);

  // Inline Edit Exhibit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    exhibitCode: string;
    date: string;
    title: string;
    category: EvidenceCategory;
    factProved: string;
    admissibility: AdmissibilityStatus;
    pageCount: string;
  } | null>(null);
  const [renumberNotice, setRenumberNotice] = useState<string | null>(null);

  // Formal Citation Snippet Generator state
  const [showCitationPanel, setShowCitationPanel] = useState(false);
  const [citationExhibitId, setCitationExhibitId] = useState<string>('');
  const [citationPinpoint, setCitationPinpoint] = useState('');
  const [citationFormat, setCitationFormat] = useState<CitationFormat>('short');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const citationPanelRef = useRef<HTMLElement | null>(null);
  const addFormRef = useRef<HTMLFormElement | null>(null);

  // Local IndexedDB Evidence File Vault state
  const [fileMetaMap, setFileMetaMap] = useState<Record<string, StoredExhibitFileMeta>>({});
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [vaultNotice, setVaultNotice] = useState<string | null>(null);
  const [attachTargetId, setAttachTargetId] = useState<string | null>(null);
  const fileUploadInputRef = useRef<HTMLInputElement | null>(null);
  const [previewModal, setPreviewModal] = useState<{
    exhibitId: string;
    exhibitCode: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    sha256?: string;
    updatedAt?: string;
    blob: Blob;
    url: string;
  } | null>(null);
  const [redactionOpen, setRedactionOpen] = useState(false);
  const [verifyingVault, setVerifyingVault] = useState(false);
  const [vaultIntegrityReport, setVaultIntegrityReport] = useState<{
    checkedAt: string;
    total: number;
    verified: number;
    unsealed: number;
    mismatchedCodes: string[];
  } | null>(null);

  useEffect(() => {
    void listExhibitFileMeta().then(setFileMetaMap);
  }, [exhibits.length]);

  const handleVerifyVaultHashes = async () => {
    const attachedExhibits = exhibits.filter((ex) => Boolean(fileMetaMap[ex.id]));
    if (attachedExhibits.length === 0) return;
    setVerifyingVault(true);
    setVaultError(null);
    let verified = 0;
    let unsealed = 0;
    const mismatchedCodes: string[] = [];

    for (const ex of attachedExhibits) {
      try {
        const res = await verifyExhibitFileIntegrity(ex.id);
        if (res.status === 'verified') {
          verified += 1;
        } else if (res.status === 'unsealed') {
          unsealed += 1;
        } else {
          mismatchedCodes.push(ex.exhibitCode);
        }
      } catch {
        mismatchedCodes.push(ex.exhibitCode);
      }
    }

    setVaultIntegrityReport({
      checkedAt: new Date().toLocaleTimeString('en-AU', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      total: attachedExhibits.length,
      verified,
      unsealed,
      mismatchedCodes,
    });
    setVerifyingVault(false);
  };

  useEffect(() => {
    return () => {
      if (previewModal?.url) {
        URL.revokeObjectURL(previewModal.url);
      }
    };
  }, [previewModal]);

  const handleTriggerAttach = (exhibitId: string) => {
    setVaultError(null);
    setAttachTargetId(exhibitId);
    fileUploadInputRef.current?.click();
  };

  const handleFileChosen = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !attachTargetId) return;
    if (file.size > 25 * 1024 * 1024) {
      setVaultError('File exceeds 25 MB browser storage limit. Compress the PDF or image first.');
      return;
    }
    const targetExhibit = exhibits.find((item) => item.id === attachTargetId);
    try {
      const meta = await saveExhibitFile(attachTargetId, file);
      setFileMetaMap((prev) => ({ ...prev, [attachTargetId]: meta }));
      setVaultError(null);

      let pageSyncNote = '';
      if (
        meta.detectedPageCount &&
        targetExhibit &&
        meta.detectedPageCount !== targetExhibit.pageCount
      ) {
        onUpdateExhibit(attachTargetId, { pageCount: meta.detectedPageCount });
        pageSyncNote = ` · Court Book page count synced to ${meta.detectedPageCount} ${
          meta.detectedPageCount === 1 ? 'page' : 'pages'
        }`;
      }
      const hashNote = meta.sha256 ? ` · SHA-256 ${formatShortSha256(meta.sha256)}` : '';
      setVaultNotice(
        `Sealed ${meta.fileName} to ${targetExhibit?.exhibitCode || 'exhibit'}${hashNote}${pageSyncNote}.`
      );
      window.setTimeout(() => setVaultNotice(null), 6000);
    } catch {
      setVaultError('Unable to store file locally in browser IndexedDB.');
    } finally {
      setAttachTargetId(null);
    }
  };

  const handleOpenPreview = async (ex: EvidenceExhibit) => {
    try {
      const record = await getExhibitFile(ex.id);
      if (!record) return;
      if (previewModal?.url) URL.revokeObjectURL(previewModal.url);
      const url = URL.createObjectURL(record.blob);
      setPreviewModal({
        exhibitId: ex.id,
        exhibitCode: ex.exhibitCode,
        fileName: record.fileName,
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes,
        sha256: record.sha256,
        updatedAt: record.updatedAt,
        blob: record.blob,
        url,
      });
    } catch {
      setVaultError('Unable to open attached exhibit file.');
    }
  };

  const handleSaveRedactedImage = async (redactedFile: File) => {
    if (!previewModal) return;
    const meta = await saveExhibitFile(previewModal.exhibitId, redactedFile);
    setFileMetaMap((prev) => ({ ...prev, [previewModal.exhibitId]: meta }));
    URL.revokeObjectURL(previewModal.url);
    const nextUrl = URL.createObjectURL(redactedFile);
    setPreviewModal({
      ...previewModal,
      fileName: meta.fileName,
      mimeType: meta.mimeType,
      sizeBytes: meta.sizeBytes,
      sha256: meta.sha256,
      updatedAt: meta.updatedAt,
      blob: redactedFile,
      url: nextUrl,
    });
  };

  const handleRemoveAttachedFile = async (exhibitId: string) => {
    try {
      await deleteExhibitFile(exhibitId);
      setFileMetaMap((prev) => {
        const next = { ...prev };
        delete next[exhibitId];
        return next;
      });
    } catch {
      setVaultError('Unable to remove file from local vault.');
    }
  };

  const handleCreateAndSealMessageExhibit = async (
    exhibitData: Omit<EvidenceExhibit, 'id'>,
    pdfFile: File
  ) => {
    const createdId = onAddExhibit(exhibitData);
    if (typeof createdId === 'string' && createdId) {
      const meta = await saveExhibitFile(createdId, pdfFile);
      setFileMetaMap((prev) => ({ ...prev, [createdId]: meta }));
      const hashNote = meta.sha256 ? ` · SHA-256 ${formatShortSha256(meta.sha256)}` : '';
      setVaultNotice(
        `Created ${exhibitData.exhibitCode} and sealed ${pdfFile.name} (${exhibitData.pageCount} ${
          exhibitData.pageCount === 1 ? 'page' : 'pages'
        })${hashNote} into local Evidence Vault.`
      );
      window.setTimeout(() => setVaultNotice(null), 7000);
    }
  };

  // Add Exhibit Form State
  const nextAutoCode = `EX-${String(exhibits.length + 1).padStart(2, '0')}`;
  const [exhibitCode, setExhibitCode] = useState('');
  const [date, setDate] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EvidenceCategory>('Correspondence');
  const [factProved, setFactProved] = useState('');
  const [admissibility, setAdmissibility] = useState<AdmissibilityStatus>('Electronic Record');
  const [pageCount, setPageCount] = useState('2');

  const sortedExhibits = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return [...exhibits]
      .filter((item) => {
        if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
        if (!query) return true;
        return (
          item.exhibitCode.toLowerCase().includes(query) ||
          item.title.toLowerCase().includes(query) ||
          item.factProved.toLowerCase().includes(query) ||
          item.admissibility.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [exhibits, searchQuery, categoryFilter]);

  const totalPages = exhibits.reduce((sum, e) => sum + e.pageCount, 0);
  const verifiedCount = exhibits.filter((e) => e.verified).length;
  const subpoenaNeededCount = exhibits.filter((e) => e.admissibility === 'Needs Subpoena').length;
  const attachedFileCount = exhibits.filter((e) => Boolean(fileMetaMap[e.id])).length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;

    onAddExhibit({
      exhibitCode: (exhibitCode.trim() || nextAutoCode).toUpperCase(),
      date,
      title: title.trim(),
      category,
      factProved: factProved.trim() || 'Corroborates chronological event in issue.',
      admissibility,
      pageCount: Math.max(1, parseInt(pageCount, 10) || 1),
      verified: false,
    });

    setExhibitCode('');
    setDate('');
    setTitle('');
    setFactProved('');
    setPageCount('2');
    setShowAddForm(false);
  };

  // Compute running Court Book page start/end across all exhibits in chronological order
  const allExhibitsWithPages = useMemo(() => {
    let pageCursor = 1;
    return [...exhibits]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((item) => {
        const startPage = pageCursor;
        const endPage = pageCursor + item.pageCount - 1;
        pageCursor = endPage + 1;
        return { ...item, startPage, endPage };
      });
  }, [exhibits]);

  const pageRangeById = useMemo(
    () => new Map(allExhibitsWithPages.map((e) => [e.id, { startPage: e.startPage, endPage: e.endPage }])),
    [allExhibitsWithPages]
  );

  const exhibitsWithPageRanges = sortedExhibits.map((item) => {
    const range = pageRangeById.get(item.id) || { startPage: 1, endPage: item.pageCount };
    return { ...item, ...range };
  });

  const activeCitationExhibit =
    allExhibitsWithPages.find((e) => e.id === citationExhibitId) || allExhibitsWithPages[0] || null;

  const generatedCitation = activeCitationExhibit
    ? buildCitationString(activeCitationExhibit, citationFormat, citationPinpoint)
    : '';

  const copyTextWithFeedback = async (text: string, feedbackKey: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(feedbackKey);
      window.setTimeout(() => {
        setCopiedId((current) => (current === feedbackKey ? null : current));
      }, 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const handleOpenCitationForExhibit = (exId: string) => {
    setCitationExhibitId(exId);
    setCitationPinpoint('');
    setShowCitationPanel(true);
    window.requestAnimationFrame(() => {
      citationPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const hasOutOfOrderCodes = useMemo(() => {
    return allExhibitsWithPages.some(
      (ex, idx) => ex.exhibitCode.toUpperCase() !== `EX-${String(idx + 1).padStart(2, '0')}`
    );
  }, [allExhibitsWithPages]);

  const handleStartEdit = (ex: EvidenceExhibit) => {
    setEditingId(ex.id);
    setEditDraft({
      exhibitCode: ex.exhibitCode,
      date: ex.date,
      title: ex.title,
      category: ex.category,
      factProved: ex.factProved,
      admissibility: ex.admissibility,
      pageCount: String(ex.pageCount),
    });
  };

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingId || !editDraft || !editDraft.title.trim() || !editDraft.date) return;
    onUpdateExhibit(editingId, {
      exhibitCode: editDraft.exhibitCode.trim().toUpperCase() || nextAutoCode,
      date: editDraft.date,
      title: editDraft.title.trim(),
      category: editDraft.category,
      factProved: editDraft.factProved.trim() || 'Corroborates chronological event in issue.',
      admissibility: editDraft.admissibility,
      pageCount: Math.max(1, parseInt(editDraft.pageCount, 10) || 1),
    });
    setEditingId(null);
    setEditDraft(null);
  };

  const handleRenumberChronologically = () => {
    onRenumberExhibitsChronologically();
    setRenumberNotice(
      `Renumbered ${exhibits.length} exhibits chronologically (EX-01 to EX-${String(exhibits.length).padStart(2, '0')}) and synced all linked Affidavit, Witness, and Claim references.`
    );
    window.setTimeout(() => setRenumberNotice(null), 5000);
  };

  const handleAddExhibitInGap = (suggestedDateIso: string) => {
    setDate(suggestedDateIso);
    setShowAddForm(true);
    window.requestAnimationFrame(() => {
      addFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Stage 02 · Court Book Index &amp; Master Chronology
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900">
            Evidence Ledger &amp; Chronology
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => setViewMode('ledger')}
              aria-pressed={viewMode === 'ledger'}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'ledger'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ledger Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('chronology')}
              aria-pressed={viewMode === 'chronology'}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'chronology'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chronology Timeline
            </button>
          </div>

          {hasOutOfOrderCodes && exhibits.length > 1 && (
            <button
              type="button"
              onClick={handleRenumberChronologically}
              title="Renumber all exhibits EX-01, EX-02… in date order and update all linked citations"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowDownUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Renumber by Date</span>
            </button>
          )}

          {profile && (
            <button
              type="button"
              onClick={() => setPrintPackOpen(true)}
              disabled={exhibits.length === 0}
              title="Print Court Book Cover Sheet, Exhibit Divider Tabs, and JP Annexure Certificates"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tabs &amp; JP Certs</span>
            </button>
          )}

          {attachedFileCount > 0 && (
            <button
              type="button"
              onClick={() => void handleVerifyVaultHashes()}
              disabled={verifyingVault}
              title="Re-compute SHA-256 cryptographic hashes on every local exhibit file to verify zero tampering or corruption"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Fingerprint className="w-3.5 h-3.5 text-blue-900" aria-hidden="true" />
              <span>{verifyingVault ? 'Verifying…' : 'Verify Vault Hashes'}</span>
            </button>
          )}

          {profile && attachedFileCount > 0 && (
            <button
              type="button"
              onClick={() =>
                downloadEvidenceIntegrityCertificatePdf(profile, exhibits, fileMetaMap)
              }
              title="Download Uniform Evidence Act s 48 / s 146 SHA-256 Chain-of-Custody Integrity Certificate PDF"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Integrity Cert (PDF)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowCitationPanel((v) => !v)}
            disabled={exhibits.length === 0}
            aria-expanded={showCitationPanel}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              showCitationPanel
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <Quote className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Citation Builder</span>
          </button>

          <button
            type="button"
            onClick={() => setMessageFormatterOpen(true)}
            title="Convert WhatsApp .txt exports, .eml emails, or SMS logs into a paginated court exhibit PDF sealed with SHA-256"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Format SMS / Email</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{showAddForm ? 'Close Form' : 'Add Exhibit'}</span>
          </button>
        </div>
      </div>

      {renumberNotice && (
        <p
          role="status"
          className="no-print text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-4 py-2.5"
        >
          {renumberNotice}
        </p>
      )}

      {vaultNotice && (
        <p
          role="status"
          className="no-print text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-4 py-2.5 font-mono tabular-nums"
        >
          {vaultNotice}
        </p>
      )}

      {vaultError && (
        <p
          role="alert"
          className="no-print text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-md px-4 py-2.5"
        >
          {vaultError}
        </p>
      )}

      {vaultIntegrityReport && (
        <div
          role="status"
          className={`no-print flex flex-wrap items-center justify-between gap-3 text-xs rounded-md px-4 py-2.5 border tabular-nums ${
            vaultIntegrityReport.mismatchedCodes.length > 0
              ? 'bg-red-50 border-red-200 text-red-900'
              : vaultIntegrityReport.unsealed > 0
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Fingerprint className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">
              {vaultIntegrityReport.mismatchedCodes.length > 0
                ? `SHA-256 Integrity Alert: ${vaultIntegrityReport.mismatchedCodes.join(', ')} failed hash verification (${vaultIntegrityReport.verified}/${vaultIntegrityReport.total} intact). Re-attach original files before filing.`
                : `Forensic Vault Audit Passed (${vaultIntegrityReport.checkedAt}): ${vaultIntegrityReport.verified}/${vaultIntegrityReport.total} local files verified intact via SHA-256${
                    vaultIntegrityReport.unsealed > 0
                      ? ` · ${vaultIntegrityReport.unsealed} legacy file(s) unsealed`
                      : ' · 0 mismatches'
                  }.`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setVaultIntegrityReport(null)}
            className="text-xs underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <input
        ref={fileUploadInputRef}
        type="file"
        accept=".pdf,image/*,.txt,.doc,.docx"
        onChange={handleFileChosen}
        className="hidden"
      />

      {/* Summary Metrics Line */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 tabular-nums">
        <span>
          Indexed Exhibits: <strong className="text-slate-900 font-mono">{exhibits.length}</strong>
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>
          Verified Originals/Copies: <strong className="text-slate-900 font-mono">{verifiedCount}/{exhibits.length}</strong>
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>
          Local Files Attached:{' '}
          <strong className="text-slate-900 font-mono">
            {attachedFileCount}/{exhibits.length}
          </strong>
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>
          Estimated Court Book Length: <strong className="text-slate-900 font-mono">{totalPages} pages</strong>
        </span>
        {subpoenaNeededCount > 0 && (
          <>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-amber-700 font-medium">
              Requires Subpoena/Summons: <strong className="font-mono">{subpoenaNeededCount}</strong>
            </span>
          </>
        )}
      </div>

      {/* Formal Court Filing Citation Snippet Generator */}
      {showCitationPanel && activeCitationExhibit && (
        <section
          ref={citationPanelRef}
          aria-labelledby="citation-builder-heading"
          className="bg-white border border-slate-200 rounded-md p-6 space-y-5 no-print"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-slate-200 pb-3.5">
            <div className="space-y-0.5">
              <h2 id="citation-builder-heading" className="text-base font-semibold text-slate-900">
                Formal Court Filing Citation Builder
              </h2>
              <p className="text-xs text-slate-500">
                Generate pinpoint exhibit citations formatted for Australian written submissions,
                statements of claim, and affidavits.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
              {activeCitationExhibit.exhibitCode} · Court Book pp. {activeCitationExhibit.startPage}–
              {activeCitationExhibit.endPage}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5">
              <label
                htmlFor="cite-exhibit-select"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Exhibit to Cite
              </label>
              <select
                id="cite-exhibit-select"
                value={activeCitationExhibit.id}
                onChange={(e) => setCitationExhibitId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              >
                {allExhibitsWithPages.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.exhibitCode} — {ex.title} (pp. {ex.startPage}–{ex.endPage})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="cite-pinpoint"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Page / Clause / Section (optional)
              </label>
              <input
                id="cite-pinpoint"
                type="text"
                value={citationPinpoint}
                onChange={(e) => setCitationPinpoint(e.target.value)}
                placeholder="e.g. p. 4, cl. 12.2, para 3"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div className="md:col-span-4">
              <span className="block text-xs font-semibold text-slate-700 mb-1">
                Citation Style
              </span>
              <div
                role="group"
                aria-label="Choose citation format"
                className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md"
              >
                {(
                  [
                    { id: 'short', label: 'Short Ref' },
                    { id: 'formal', label: 'Submission' },
                    { id: 'annexure', label: 'Annexure' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCitationFormat(opt.id)}
                    className={`px-2 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      citationFormat === opt.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm font-mono text-slate-900 leading-relaxed break-words">
              {generatedCitation}
            </p>
            <button
              type="button"
              onClick={() => copyTextWithFeedback(generatedCitation, 'panel-citation')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedId === 'panel-citation' ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copied Citation</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Citation</span>
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* Collapsible Add Exhibit Form */}
      {showAddForm && (
        <form
          ref={addFormRef}
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-md p-6 space-y-5 no-print scroll-mt-24"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">Record New Evidence Exhibit</h2>
            <span className="text-xs font-mono text-slate-500">Suggested Ref: {nextAutoCode}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="ex-code" className="block text-xs font-semibold text-slate-700 mb-1">
                Exhibit Reference
              </label>
              <input
                id="ex-code"
                type="text"
                value={exhibitCode}
                onChange={(e) => setExhibitCode(e.target.value)}
                placeholder={nextAutoCode}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="ex-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Document Date
              </label>
              <input
                id="ex-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="ex-cat" className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                id="ex-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as EvidenceCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
              >
                {EVIDENCE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ex-pages" className="block text-xs font-semibold text-slate-700 mb-1">
                Page Count
              </label>
              <input
                id="ex-pages"
                type="number"
                min={1}
                max={500}
                value={pageCount}
                onChange={(e) => setPageCount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ex-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Document Description
              </label>
              <input
                id="ex-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Email from Respondent confirming repair schedule"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ex-admiss" className="block text-xs font-semibold text-slate-700 mb-1">
                Evidentiary Form &amp; Custody
              </label>
              <select
                id="ex-admiss"
                value={admissibility}
                onChange={(e) => setAdmissibility(e.target.value as AdmissibilityStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
              >
                {ADMISSIBILITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label htmlFor="ex-fact" className="block text-xs font-semibold text-slate-700 mb-1">
                Relevance / Fact Proved (Why the Bench needs this exhibit)
              </label>
              <input
                id="ex-fact"
                type="text"
                value={factProved}
                onChange={(e) => setFactProved(e.target.value)}
                placeholder="State concisely which element of your claim or defence this document proves"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 border border-slate-300 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
            >
              Save Exhibit
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div className="relative max-w-sm w-full">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by exhibit ref, title, or fact proved..."
            aria-label="Filter evidence exhibits"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
          {(['All', ...EVIDENCE_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat === 'Photograph / Media' ? 'Media' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State */}
      {exhibitsWithPageRanges.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-md p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            {exhibits.length === 0
              ? 'No evidence exhibits indexed yet'
              : 'No exhibits match your current filter'}
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {exhibits.length === 0
              ? 'Add dated correspondence, contracts, invoices, or statutory notices to build an indexed Court Book chronology.'
              : 'Clear your search query or select "All" categories to view all recorded exhibits.'}
          </p>
          <div className="pt-2">
            {exhibits.length === 0 ? (
              <button
                type="button"
                onClick={() => setShowAddForm(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Log First Exhibit</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('All');
                }}
                className="px-4 py-2 text-sm font-medium text-blue-900 hover:text-blue-950 underline underline-offset-4 cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'ledger' ? (
        /* High-Density Ledger Table */
        <div className="bg-white border border-slate-200 rounded-md overflow-x-auto print-table-wrap print-evidence-table">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-24">Exhibit</th>
                <th className="py-3 px-4 w-32">Date</th>
                <th className="py-3 px-4">Document &amp; Fact Proved</th>
                <th className="py-3 px-4 w-40">Custody / Form</th>
                <th className="py-3 px-4 w-28 text-right">Court Book</th>
                <th className="py-3 px-4 w-28 text-center">Verified</th>
                <th className="py-3 px-4 w-36 text-right no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {exhibitsWithPageRanges.map((ex) => {
                const quickCitation = buildCitationString(ex, 'short', '');
                const isRowCopied = copiedId === `row-${ex.id}`;
                const isEditing = editingId === ex.id && editDraft !== null;

                if (isEditing && editDraft) {
                  return (
                    <tr key={ex.id} id={`exhibit-${ex.id}`} className="bg-blue-50/40 scroll-mt-24">
                      <td colSpan={7} className="p-4">
                        <form onSubmit={handleSaveEdit} className="space-y-4">
                          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                            <p className="text-xs font-semibold text-blue-900">
                              Edit Exhibit {ex.exhibitCode} (renaming updates linked citations automatically)
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setEditDraft(null);
                              }}
                              aria-label="Cancel exhibit edit"
                              className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                            >
                              <X className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Exhibit ID
                              </label>
                              <input
                                type="text"
                                required
                                value={editDraft.exhibitCode}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, exhibitCode: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Document Date
                              </label>
                              <input
                                type="date"
                                required
                                value={editDraft.date}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, date: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Category
                              </label>
                              <select
                                value={editDraft.category}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    category: e.target.value as EvidenceCategory,
                                  })
                                }
                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                              >
                                {EVIDENCE_CATEGORIES.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Page Count
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={500}
                                value={editDraft.pageCount}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, pageCount: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Document Title
                              </label>
                              <input
                                type="text"
                                required
                                value={editDraft.title}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, title: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Custody / Form
                              </label>
                              <select
                                value={editDraft.admissibility}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    admissibility: e.target.value as AdmissibilityStatus,
                                  })
                                }
                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                              >
                                {ADMISSIBILITY_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="sm:col-span-2 lg:col-span-4">
                              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                                Fact Proved
                              </label>
                              <input
                                type="text"
                                value={editDraft.factProved}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, factProved: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setEditDraft(null);
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
                            >
                              Save Changes
                            </button>
                          </div>
                        </form>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr
                    key={ex.id}
                    id={`exhibit-${ex.id}`}
                    className="hover:bg-slate-50/80 transition-colors align-top scroll-mt-24"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-blue-900 tabular-nums whitespace-nowrap">
                      {ex.exhibitCode}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatAustralianDate(ex.date)}
                    </td>
                    <td className="py-3.5 px-4 space-y-1">
                      <p className="font-medium text-slate-900">{ex.title}</p>
                      <p className="text-xs text-slate-600 leading-relaxed">{ex.factProved}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className="text-slate-400">{ex.category}</span>
                        {fileMetaMap[ex.id] ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-blue-900 no-print">
                            <Paperclip className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <button
                              type="button"
                              onClick={() => void handleOpenPreview(ex)}
                              className="font-medium underline underline-offset-2 hover:text-blue-950 cursor-pointer truncate max-w-[200px]"
                            >
                              {fileMetaMap[ex.id].fileName}
                            </button>
                            <span className="font-mono text-slate-400">
                              ({formatFileSize(fileMetaMap[ex.id].sizeBytes)})
                            </span>
                            {fileMetaMap[ex.id].sha256 && (
                              <span
                                title={`SHA-256 Chain-of-Custody Fingerprint: ${fileMetaMap[ex.id].sha256}`}
                                className="font-mono text-[10px] text-emerald-800"
                              >
                                · SHA-256 {formatShortSha256(fileMetaMap[ex.id].sha256)}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleRemoveAttachedFile(ex.id)}
                              title="Remove local attached file"
                              aria-label={`Remove local file from ${ex.exhibitCode}`}
                              className="text-slate-400 hover:text-red-700 cursor-pointer"
                            >
                              <X className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleTriggerAttach(ex.id)}
                            className="no-print inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-blue-900 cursor-pointer"
                          >
                            <Paperclip className="w-3 h-3" aria-hidden="true" />
                            <span>Attach local PDF/photo</span>
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <span
                        className={
                          ex.admissibility === 'Needs Subpoena'
                            ? 'font-medium text-amber-700'
                            : 'text-slate-700'
                        }
                      >
                        {ex.admissibility}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 text-right tabular-nums whitespace-nowrap">
                      pp. {ex.startPage}–{ex.endPage}
                      <span className="block text-[11px] text-slate-400">
                        ({ex.pageCount} {ex.pageCount === 1 ? 'pg' : 'pp'})
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => onToggleVerified(ex.id)}
                        aria-label={
                          ex.verified
                            ? `Mark ${ex.exhibitCode} unverified`
                            : `Mark ${ex.exhibitCode} verified`
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap print-status-plain ${
                          ex.verified
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {ex.verified && <Check className="w-3 h-3 no-print" aria-hidden="true" />}
                        <span>{ex.verified ? 'Verified' : 'Pending'}</span>
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right no-print">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => copyTextWithFeedback(quickCitation, `row-${ex.id}`)}
                          title={`Copy: ${quickCitation}`}
                          aria-label={`Copy citation for ${ex.exhibitCode}`}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {isRowCopied ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" aria-hidden="true" />
                              <span>Cite</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenCitationForExhibit(ex.id)}
                          title="Customize pinpoint page/section citation"
                          aria-label={`Customize citation for ${ex.exhibitCode}`}
                          className="p-1.5 text-slate-500 hover:text-blue-900 rounded transition-colors cursor-pointer"
                        >
                          <Quote className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        {fileMetaMap[ex.id] && (
                          <button
                            type="button"
                            onClick={() => void handleOpenPreview(ex)}
                            title={`Preview attached file for ${ex.exhibitCode}`}
                            aria-label={`Preview file for ${ex.exhibitCode}`}
                            className="p-1.5 text-blue-900 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleStartEdit(ex)}
                          title={`Edit ${ex.exhibitCode}`}
                          aria-label={`Edit exhibit ${ex.exhibitCode}`}
                          className="p-1.5 text-slate-500 hover:text-blue-900 rounded transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void deleteExhibitFile(ex.id).catch(() => {});
                            onDeleteExhibit(ex.id);
                          }}
                          aria-label={`Delete exhibit ${ex.exhibitCode}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* Interactive Chronology Timeline View */
        <ChronologyTimeline
          exhibits={exhibitsWithPageRanges}
          isFiltered={searchQuery.trim().length > 0 || categoryFilter !== 'All'}
          copiedId={copiedId}
          buildQuickCitation={(ex) => buildCitationString(ex, 'short', '')}
          onCopyCitation={copyTextWithFeedback}
          onOpenCitationBuilder={handleOpenCitationForExhibit}
          onToggleVerified={onToggleVerified}
          onAddExhibitInGap={handleAddExhibitInGap}
        />
      )}

      {profile && (
        <CourtBookPrintPackModal
          isOpen={printPackOpen}
          onClose={() => setPrintPackOpen(false)}
          profile={profile}
          exhibits={exhibits}
        />
      )}

      {/* Local IndexedDB Exhibit File Preview Modal */}
      {previewModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview attached file for ${previewModal.exhibitCode}`}
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4 no-print"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              URL.revokeObjectURL(previewModal.url);
              setPreviewModal(null);
            }
          }}
        >
          <div className="bg-white border border-slate-200 rounded-md max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-mono font-semibold text-blue-900">
                  {previewModal.exhibitCode} · Local Evidence Vault ({formatFileSize(previewModal.sizeBytes)})
                </p>
                <h3 className="text-sm font-semibold text-slate-900 truncate">
                  {previewModal.fileName}
                </h3>
                {previewModal.sha256 && (
                  <p className="text-[11px] font-mono text-emerald-800 truncate mt-0.5">
                    SHA-256: {previewModal.sha256}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewModal.sha256 && (
                  <button
                    type="button"
                    onClick={() =>
                      void copyTextWithFeedback(previewModal.sha256!, `hash-${previewModal.exhibitId}`)
                    }
                    className="px-2.5 py-1.5 text-xs font-medium text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    {copiedId === `hash-${previewModal.exhibitId}` ? 'Hash Copied' : 'Copy SHA-256'}
                  </button>
                )}
                {previewModal.mimeType.startsWith('image/') && (
                  <button
                    type="button"
                    onClick={() => setRedactionOpen(true)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    Redact Sensitive Info
                  </button>
                )}
                <a
                  href={previewModal.url}
                  download={previewModal.fileName}
                  className="px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md whitespace-nowrap"
                >
                  Save Copy
                </a>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(previewModal.url);
                    setPreviewModal(null);
                  }}
                  aria-label="Close file preview"
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4 flex items-center justify-center min-h-[55vh]">
              {previewModal.mimeType.startsWith('image/') ? (
                <img
                  src={previewModal.url}
                  alt={previewModal.fileName}
                  className="max-w-full max-h-[72vh] object-contain rounded border border-slate-200 bg-white"
                />
              ) : previewModal.mimeType === 'application/pdf' ? (
                <iframe
                  title={previewModal.fileName}
                  src={previewModal.url}
                  className="w-full h-[70vh] bg-white rounded border border-slate-200"
                />
              ) : (
                <div className="text-center space-y-2 p-8 bg-white border border-slate-200 rounded-md">
                  <p className="text-sm font-semibold text-slate-900">{previewModal.fileName}</p>
                  <p className="text-xs text-slate-500">
                    Stored privately in your browser vault. Click &ldquo;Save Copy&rdquo; above to
                    open this file on your device.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {previewModal && previewModal.mimeType.startsWith('image/') && (
        <ImageRedactionModal
          isOpen={redactionOpen}
          exhibitCode={previewModal.exhibitCode}
          fileName={previewModal.fileName}
          imageBlob={previewModal.blob}
          onClose={() => setRedactionOpen(false)}
          onSaveRedacted={handleSaveRedactedImage}
        />
      )}

      <MessageThreadFormatterModal
        isOpen={messageFormatterOpen}
        onClose={() => setMessageFormatterOpen(false)}
        profile={profile}
        nextExhibitCode={`EX-${String(exhibits.length + 1).padStart(2, '0')}`}
        onCreateAndSealExhibit={handleCreateAndSealMessageExhibit}
      />
    </div>
  );
}
