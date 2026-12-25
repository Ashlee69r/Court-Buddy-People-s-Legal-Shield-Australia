import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Link2,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatAustralianDate } from '../data/australianLegalData';
import {
  EvidenceExhibit,
  WitnessRecord,
  WitnessStatement,
  WitnessStatementAttachment,
  WitnessStatementStatus,
} from '../types/legal';

export interface WitnessStatementDraftRequest {
  witnessId: string;
  mode: 'draft' | 'filter';
  nonce: number;
}

interface WitnessStatementsPanelProps {
  witnesses: WitnessRecord[];
  exhibits: EvidenceExhibit[];
  statements: WitnessStatement[];
  draftRequest: WitnessStatementDraftRequest | null;
  onAddStatement: (statement: Omit<WitnessStatement, 'id' | 'updatedAt'>) => void;
  onUpdateStatement: (
    id: string,
    patch: Partial<Omit<WitnessStatement, 'id'>>
  ) => void;
  onDeleteStatement: (id: string) => void;
  onJumpToAddWitness: () => void;
}

const STATEMENT_STATUSES: WitnessStatementStatus[] = [
  'Draft',
  'Ready for Signature',
  'Signed / Witnessed',
];

const MAX_TEXT_IMPORT_BYTES = 250 * 1024;
const PLAIN_TEXT_EXTENSIONS = new Set(['.txt', '.md', '.csv']);

interface StatementFormState {
  witnessId: string;
  title: string;
  dateTaken: string;
  status: WitnessStatementStatus;
  summaryBody: string;
  linkedExhibitCodes: string[];
  attachment?: WitnessStatementAttachment;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function filenameToTitle(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^.]+$/, '');
  return withoutExt.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

function buildStatementExportText(
  statement: WitnessStatement,
  witness: WitnessRecord | undefined,
  exhibitMap: Map<string, EvidenceExhibit>
): string {
  const linkedLines =
    statement.linkedExhibitCodes.length > 0
      ? statement.linkedExhibitCodes.map((code) => {
          const ex = exhibitMap.get(code.toUpperCase());
          return ex
            ? `  - [${ex.exhibitCode}] ${ex.title} (${formatAustralianDate(ex.date)})`
            : `  - [${code}] (Not currently indexed in Evidence Ledger)`;
        })
      : ['  - None linked'];

  const lines: string[] = [
    'WITNESS STATEMENT SUMMARY',
    '================================================================================',
    `Title:        ${statement.title}`,
    `Witness:      ${witness ? `${witness.fullName} (${witness.relationshipOrRole})` : 'Unassigned / Removed Witness'}`,
    `Date Taken:   ${formatAustralianDate(statement.dateTaken)}`,
    `Status:       ${statement.status}`,
    ...(statement.attachment
      ? [
          `Source File:  ${statement.attachment.fileName} (${formatFileSize(statement.attachment.sizeBytes)})`,
        ]
      : []),
    '',
    'TESTIMONY SUMMARY',
    '--------------------------------------------------------------------------------',
    statement.summaryBody,
    '',
    'ASSOCIATED EVIDENCE EXHIBITS',
    '--------------------------------------------------------------------------------',
    ...linkedLines,
    '================================================================================',
  ];

  return lines.join('\n');
}

export function WitnessStatementsPanel({
  witnesses,
  exhibits,
  statements,
  draftRequest,
  onAddStatement,
  onUpdateStatement,
  onDeleteStatement,
  onJumpToAddWitness,
}: WitnessStatementsPanelProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<StatementFormState>({
    witnessId: witnesses[0]?.id ?? '',
    title: '',
    dateTaken: getTodayIso(),
    status: 'Draft',
    summaryBody: '',
    linkedExhibitCodes: [],
    attachment: undefined,
  });
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [witnessFilter, setWitnessFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Respond to shortcut actions triggered from the Witness Roster tab
  useEffect(() => {
    if (!draftRequest) return;
    if (draftRequest.mode === 'draft') {
      setEditingId(null);
      setUploadNotice(null);
      setUploadError(null);
      setFormState({
        witnessId: draftRequest.witnessId,
        title: '',
        dateTaken: getTodayIso(),
        status: 'Draft',
        summaryBody: '',
        linkedExhibitCodes: [],
        attachment: undefined,
      });
      setWitnessFilter('all');
      setShowForm(true);
    } else if (draftRequest.mode === 'filter') {
      setShowForm(false);
      setEditingId(null);
      setWitnessFilter(draftRequest.witnessId);
    }
  }, [draftRequest]);

  const witnessMap = useMemo(
    () => new Map(witnesses.map((w) => [w.id, w])),
    [witnesses]
  );

  const exhibitMap = useMemo(
    () => new Map(exhibits.map((ex) => [ex.exhibitCode.toUpperCase(), ex])),
    [exhibits]
  );

  const sortedExhibits = useMemo(
    () => [...exhibits].sort((a, b) => a.exhibitCode.localeCompare(b.exhibitCode)),
    [exhibits]
  );

  const signedCount = statements.filter((s) => s.status === 'Signed / Witnessed').length;
  const distinctLinkedExhibitsCount = useMemo(() => {
    const set = new Set<string>();
    for (const stmt of statements) {
      for (const code of stmt.linkedExhibitCodes) {
        set.add(code.toUpperCase());
      }
    }
    return set.size;
  }, [statements]);

  const filteredStatements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return statements
      .filter((stmt) => {
        if (witnessFilter !== 'all' && stmt.witnessId !== witnessFilter) return false;
        if (!q) return true;
        const witness = witnessMap.get(stmt.witnessId);
        const linkedTitles = stmt.linkedExhibitCodes
          .map((code) => exhibitMap.get(code.toUpperCase())?.title ?? '')
          .join(' ');
        return [
          stmt.title,
          stmt.summaryBody,
          stmt.status,
          stmt.dateTaken,
          formatAustralianDate(stmt.dateTaken),
          stmt.attachment?.fileName ?? '',
          stmt.linkedExhibitCodes.join(' '),
          linkedTitles,
          witness?.fullName ?? '',
          witness?.relationshipOrRole ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => b.dateTaken.localeCompare(a.dateTaken));
  }, [statements, witnessFilter, searchQuery, witnessMap, exhibitMap]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setUploadNotice(null);
    setUploadError(null);
    setFormState({
      witnessId:
        witnessFilter !== 'all' && witnessMap.has(witnessFilter)
          ? witnessFilter
          : (witnesses[0]?.id ?? ''),
      title: '',
      dateTaken: getTodayIso(),
      status: 'Draft',
      summaryBody: '',
      linkedExhibitCodes: [],
      attachment: undefined,
    });
    setShowForm(true);
  };

  const handleStartEdit = (stmt: WitnessStatement) => {
    setEditingId(stmt.id);
    setUploadNotice(null);
    setUploadError(null);
    setFormState({
      witnessId: stmt.witnessId,
      title: stmt.title,
      dateTaken: stmt.dateTaken,
      status: stmt.status,
      summaryBody: stmt.summaryBody,
      linkedExhibitCodes: [...stmt.linkedExhibitCodes],
      attachment: stmt.attachment ? { ...stmt.attachment } : undefined,
    });
    setShowForm(true);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setUploadNotice(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleToggleExhibitLink = (exhibitCode: string) => {
    const normalized = exhibitCode.toUpperCase();
    setFormState((prev) => {
      const exists = prev.linkedExhibitCodes.some(
        (c) => c.toUpperCase() === normalized
      );
      return {
        ...prev,
        linkedExhibitCodes: exists
          ? prev.linkedExhibitCodes.filter((c) => c.toUpperCase() !== normalized)
          : [...prev.linkedExhibitCodes, exhibitCode],
      };
    });
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploadNotice(null);

    const ext = getFileExtension(file.name);
    const isPlainText =
      PLAIN_TEXT_EXTENSIONS.has(ext) || file.type.startsWith('text/');

    const attachmentMeta: WitnessStatementAttachment = {
      fileName: file.name,
      mimeType: file.type || (ext ? `application/${ext.slice(1)}` : 'application/octet-stream'),
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
    };

    const inferredTitle = filenameToTitle(file.name);

    if (isPlainText) {
      if (file.size > MAX_TEXT_IMPORT_BYTES) {
        setUploadError(
          `Text file "${file.name}" exceeds the 250 KB browser import limit. File metadata has been attached; please paste a concise summary below.`
        );
        setFormState((prev) => ({
          ...prev,
          title: prev.title.trim() ? prev.title : inferredTitle,
          attachment: attachmentMeta,
        }));
        return;
      }

      try {
        const rawText = await file.text();
        const cleaned = rawText.replace(/\r\n/g, '\n').trim();
        setFormState((prev) => ({
          ...prev,
          title: prev.title.trim() ? prev.title : inferredTitle,
          summaryBody: cleaned || prev.summaryBody,
          attachment: attachmentMeta,
        }));
        setUploadNotice(
          `Imported ${countWords(cleaned)} words from "${file.name}" (${formatFileSize(file.size)}). Review and link corroborating exhibits below.`
        );
      } catch {
        setUploadError(
          `Could not read text from "${file.name}". You can paste the statement summary directly below.`
        );
      }
      return;
    }

    // Binary formats (.pdf, .doc, .docx, .rtf): store metadata only to keep localStorage quota safe
    setFormState((prev) => ({
      ...prev,
      title: prev.title.trim() ? prev.title : inferredTitle,
      attachment: attachmentMeta,
    }));
    setUploadNotice(
      `Recorded file reference "${file.name}" (${formatFileSize(file.size)}). To keep your browser workspace fast and private, enter or paste the key testimony summary below for courtroom reference.`
    );
  };

  const handleRemoveAttachment = () => {
    setFormState((prev) => ({ ...prev, attachment: undefined }));
    setUploadNotice(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!formState.witnessId || !formState.title.trim() || !formState.summaryBody.trim()) {
      return;
    }

    const payload: Omit<WitnessStatement, 'id' | 'updatedAt'> = {
      witnessId: formState.witnessId,
      title: formState.title.trim(),
      dateTaken: formState.dateTaken || getTodayIso(),
      status: formState.status,
      summaryBody: formState.summaryBody.trim(),
      linkedExhibitCodes: formState.linkedExhibitCodes,
      attachment: formState.attachment,
    };

    if (editingId) {
      onUpdateStatement(editingId, {
        ...payload,
        updatedAt: new Date().toISOString(),
      });
    } else {
      onAddStatement(payload);
    }

    handleCancelForm();
  };

  const handleCopyStatement = async (stmt: WitnessStatement) => {
    const text = buildStatementExportText(
      stmt,
      witnessMap.get(stmt.witnessId),
      exhibitMap
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(stmt.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === stmt.id ? null : current));
      }, 2000);
    } catch {
      // Clipboard API unavailable in restricted iframe; fail silently
    }
  };

  const handleDownloadStatement = (stmt: WitnessStatement) => {
    const text = buildStatementExportText(
      stmt,
      witnessMap.get(stmt.witnessId),
      exhibitMap
    );
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const safeSlug = stmt.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const a = document.createElement('a');
    a.href = url;
    a.download = `witness-statement-${safeSlug || stmt.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formWordCount = countWords(formState.summaryBody);

  return (
    <div className="space-y-6">
      {/* Summary Metrics + Primary Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 tabular-nums">
          <span>
            Statements Recorded:{' '}
            <strong className="font-mono text-slate-900">{statements.length}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            Signed / Witnessed:{' '}
            <strong className="font-mono text-slate-900">
              {signedCount}/{statements.length}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            Exhibits Corroborated:{' '}
            <strong className="font-mono text-slate-900">
              {distinctLinkedExhibitsCount}
            </strong>
          </span>
        </div>

        {witnesses.length > 0 && (
          <button
            type="button"
            onClick={() => (showForm ? handleCancelForm() : handleOpenCreate())}
            className="no-print inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            {showForm ? (
              <>
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Close Editor</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Draft / Upload Statement</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Draft or Upload Witness Statement Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-50/70 border border-slate-200 rounded-md p-5 space-y-5 no-print"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              {editingId ? 'Edit Witness Statement Summary' : 'Draft or Upload Witness Statement'}
            </h3>
            <span className="text-xs text-slate-500">
              Link each witness summary to the exact Evidence Ledger exhibits it corroborates
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="wstmt-witness"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Witness <span className="text-red-700">*</span>
              </label>
              <select
                id="wstmt-witness"
                required
                value={formState.witnessId}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, witnessId: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              >
                {!witnessMap.has(formState.witnessId) && formState.witnessId && (
                  <option value={formState.witnessId}>
                    Removed witness (select an active witness to reassign)
                  </option>
                )}
                {witnesses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.fullName} — {w.relationshipOrRole}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="wstmt-date"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Date Taken / Drafted
              </label>
              <input
                id="wstmt-date"
                type="date"
                value={formState.dateTaken}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, dateTaken: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div>
              <label
                htmlFor="wstmt-status"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Execution Status
              </label>
              <select
                id="wstmt-status"
                value={formState.status}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    status: e.target.value as WitnessStatementStatus,
                  }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              >
                {STATEMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label
                htmlFor="wstmt-title"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Statement Title <span className="text-red-700">*</span>
              </label>
              <input
                id="wstmt-title"
                type="text"
                required
                value={formState.title}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="e.g. Eyewitness Statement — Hallway Water Ingress & Exit Cleaning"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>
          </div>

          {/* File Upload Bar */}
          <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-slate-800">
                  Upload Existing Statement or Summary File (Optional)
                </p>
                <p className="text-xs text-slate-500">
                  Plain-text files (.txt, .md, .csv) import directly into the editor. PDF or Word
                  files (.pdf, .doc, .docx, .rtf) log an attachment reference locally.
                </p>
              </div>

              <div className="shrink-0">
                <input
                  ref={fileInputRef}
                  id="wstmt-file-upload"
                  type="file"
                  accept=".txt,.md,.csv,.pdf,.doc,.docx,.rtf"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <label
                  htmlFor="wstmt-file-upload"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{formState.attachment ? 'Replace File' : 'Upload File'}</span>
                </label>
              </div>
            </div>

            {formState.attachment && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-700 min-w-0">
                  <Paperclip className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="font-mono truncate">{formState.attachment.fileName}</span>
                  <span className="text-slate-400 tabular-nums shrink-0">
                    ({formatFileSize(formState.attachment.sizeBytes)})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleRemoveAttachment}
                  className="text-xs font-medium text-slate-500 hover:text-red-700 underline underline-offset-4 cursor-pointer"
                >
                  Remove file
                </button>
              </div>
            )}

            {uploadNotice && (
              <p className="text-xs text-blue-900 bg-blue-50/70 border border-blue-100 rounded px-3 py-2 leading-relaxed">
                {uploadNotice}
              </p>
            )}

            {uploadError && (
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2 leading-relaxed">
                {uploadError}
              </p>
            )}
          </div>

          {/* Testimony Summary Textarea */}
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="wstmt-body"
                className="block text-xs font-semibold text-slate-700"
              >
                Testimony Summary / Statement Text <span className="text-red-700">*</span>
              </label>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {formWordCount} {formWordCount === 1 ? 'word' : 'words'}
              </span>
            </div>
            <textarea
              id="wstmt-body"
              rows={5}
              required
              value={formState.summaryBody}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, summaryBody: e.target.value }))
              }
              placeholder="Draft in first-person factual chronology: dates, exact observations, conversations heard directly, and specific findings relevant to your dispute."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>

          {/* Associate with Evidence Ledger Exhibits */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700">
                Associate with Evidence Ledger Exhibits
              </p>
              <span className="text-xs text-slate-500 tabular-nums">
                {formState.linkedExhibitCodes.length} linked
              </span>
            </div>

            {sortedExhibits.length === 0 ? (
              <p className="text-xs text-slate-500 bg-white border border-slate-200 rounded-md px-3 py-2.5">
                No exhibits are indexed in your Evidence Ledger yet. Once you add exhibits, you can
                link them here to map which witness proves each document.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-md p-3">
                {sortedExhibits.map((ex) => {
                  const checked = formState.linkedExhibitCodes.some(
                    (c) => c.toUpperCase() === ex.exhibitCode.toUpperCase()
                  );
                  return (
                    <label
                      key={ex.id}
                      className={`flex items-start gap-2.5 p-2 rounded border transition-colors cursor-pointer select-none ${
                        checked
                          ? 'border-blue-900/40 bg-blue-50/40'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleExhibitLink(ex.exhibitCode)}
                        className="mt-0.5 rounded border-slate-300 text-blue-900 focus:ring-blue-900 cursor-pointer shrink-0"
                      />
                      <span className="text-xs leading-snug min-w-0">
                        <span className="font-mono font-semibold text-blue-900 mr-1.5">
                          {ex.exhibitCode}
                        </span>
                        <span className="text-slate-800">{ex.title}</span>
                        <span className="block text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {formatAustralianDate(ex.date)} · {ex.category}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={handleCancelForm}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 border border-slate-300 bg-white rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Save Witness Statement'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Witness Filter Toolbar */}
      {statements.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <div className="relative max-w-sm w-full">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search statements, filenames, or exhibit codes..."
              aria-label="Filter witness statements"
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="wstmt-filter-witness"
              className="text-xs font-medium text-slate-600 whitespace-nowrap"
            >
              Witness:
            </label>
            <select
              id="wstmt-filter-witness"
              value={witnessFilter}
              onChange={(e) => setWitnessFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            >
              <option value="all">All Witnesses ({statements.length})</option>
              {witnesses.map((w) => {
                const count = statements.filter((s) => s.witnessId === w.id).length;
                return (
                  <option key={w.id} value={w.id}>
                    {w.fullName} ({count})
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      )}

      {/* Statements List or Empty States */}
      {witnesses.length === 0 && statements.length === 0 ? (
        <div className="border border-dashed border-slate-300 rounded-md p-8 text-center space-y-2.5">
          <p className="text-sm font-semibold text-slate-900">
            Catalog a witness before drafting statements
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Add at least one witness in the Witness Roster tab first so their statements and
            uploaded summaries stay linked to their contact details and attendance status.
          </p>
          <div className="pt-1 no-print">
            <button
              type="button"
              onClick={onJumpToAddWitness}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Witness in Roster</span>
            </button>
          </div>
        </div>
      ) : statements.length === 0 ? (
        <div className="border border-dashed border-slate-300 rounded-md p-8 text-center space-y-2.5">
          <p className="text-sm font-semibold text-slate-900">
            No witness statements recorded yet
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Draft a structured testimony summary or upload an existing statement file, then link it
            to the exact Evidence Ledger exhibits each witness corroborates.
          </p>
          <div className="pt-1 no-print">
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Draft or Upload First Statement</span>
            </button>
          </div>
        </div>
      ) : filteredStatements.length === 0 ? (
        <div className="border border-slate-200 rounded-md p-6 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900">
            No witness statements match your current filter
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setWitnessFilter('all');
            }}
            className="text-xs font-medium text-blue-900 underline underline-offset-4 cursor-pointer"
          >
            Clear statement filters
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 border-t border-slate-200">
          {filteredStatements.map((stmt) => {
            const witness = witnessMap.get(stmt.witnessId);
            const words = countWords(stmt.summaryBody);
            const statusClass =
              stmt.status === 'Signed / Witnessed'
                ? 'font-semibold text-emerald-800'
                : stmt.status === 'Ready for Signature'
                  ? 'font-semibold text-blue-900'
                  : 'text-slate-600';

            return (
              <li
                key={stmt.id}
                id={`statement-${stmt.id}`}
                className="py-5 space-y-3.5 scroll-mt-24 print-avoid-break"
              >
                {/* Row 1: Title, Metadata & Actions */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-slate-900">{stmt.title}</h3>
                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                      <span
                        className={
                          witness ? 'font-medium text-slate-800' : 'font-medium text-amber-800'
                        }
                      >
                        {witness
                          ? `${witness.fullName} (${witness.relationshipOrRole})`
                          : 'Removed witness — edit to reassign'}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>Date: {formatAustralianDate(stmt.dateTaken)}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className={statusClass}>{stmt.status}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>
                        {words} {words === 1 ? 'word' : 'words'}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 no-print">
                    <button
                      type="button"
                      onClick={() => handleCopyStatement(stmt)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded transition-colors cursor-pointer"
                    >
                      {copiedId === stmt.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                          <span className="text-emerald-800">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadStatement(stmt)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded transition-colors cursor-pointer"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>.txt</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStartEdit(stmt)}
                      aria-label={`Edit statement ${stmt.title}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteStatement(stmt.id)}
                      aria-label={`Delete statement ${stmt.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-700 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Row 2: Source File Attachment Reference */}
                {stmt.attachment && (
                  <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded px-3 py-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                    <span className="font-medium text-slate-700">Attached file:</span>
                    <span className="font-mono text-slate-900">{stmt.attachment.fileName}</span>
                    <span className="text-slate-400 tabular-nums">
                      ({formatFileSize(stmt.attachment.sizeBytes)})
                    </span>
                  </div>
                )}

                {/* Row 3: Statement Summary Body */}
                <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Testimony Summary
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {stmt.summaryBody}
                  </p>
                </div>

                {/* Row 4: Associated Evidence Exhibits */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    <span>Associated Evidence Exhibits</span>
                  </p>

                  {stmt.linkedExhibitCodes.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No exhibits linked yet. Edit this statement to associate it with exhibits in
                      your Evidence Ledger.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {stmt.linkedExhibitCodes.map((code) => {
                        const ex = exhibitMap.get(code.toUpperCase());
                        return (
                          <li
                            key={code}
                            className="text-xs flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-slate-700"
                          >
                            <span className="font-mono font-semibold text-blue-900">
                              {ex ? ex.exhibitCode : code}
                            </span>
                            {ex ? (
                              <>
                                <span>{ex.title}</span>
                                <span className="text-slate-400 tabular-nums">
                                  ({formatAustralianDate(ex.date)})
                                </span>
                              </>
                            ) : (
                              <span className="text-red-700">
                                Not currently indexed in Evidence Ledger
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
