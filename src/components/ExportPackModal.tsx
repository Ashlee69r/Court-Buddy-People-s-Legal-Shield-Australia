import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  FileText,
  FolderOpen,
  Lock,
  Printer,
  Scale,
  Upload,
  X,
} from 'lucide-react';
import { ClcIntakeBridgePanel } from './ClcIntakeBridgePanel';
import { buildCompiledCasePackText } from '../data/australianLegalData';
import {
  AffidavitParagraph,
  CasePackExtras,
  CaseProfile,
  ChecklistItem,
  ClaimCalculationSettings,
  ClaimLineItem,
  CourtDirectionEntry,
  CustomScottIssue,
  DisbursementEntry,
  EvidenceExhibit,
  HearingDayNote,
  LimitationCheckState,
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
} from '../types/legal';
import {
  GeneratedCasePackPdf,
  generateCasePackPdf,
} from '../utils/casePackPdf';
import {
  decryptJsonWithPassphrase,
  EncryptedBackupEnvelope,
  encryptJsonWithPassphrase,
  isEncryptedBackupEnvelope,
} from '../utils/cryptoBackup';
import {
  buildDutyMentionCardData,
  downloadDutyMentionCardPdf,
  formatDutyMentionPlainText,
} from '../utils/dutyMentionCard';
import { downloadLawyerHandoverBriefPdf } from '../utils/filingPdfs';
import {
  saveTextToLocalFolderOrDownload,
  supportsDirectFolderSave,
} from '../utils/localFolderSync';

export interface WorkspaceBackupPreview {
  kind: 'single';
  caseTitle: string;
  jurisdiction: string;
  exportedAt: string | null;
  exhibitCount: number;
  paragraphCount: number;
  witnessCount: number;
  rawWorkspace: unknown;
}

export interface VaultBackupPreview {
  kind: 'vault';
  matterCount: number;
  matterTitles: string[];
  exportedAt: string | null;
  rawVault: unknown;
}

type PendingBackupImport = WorkspaceBackupPreview | VaultBackupPreview;

interface ExportPackModalProps {
  isOpen: boolean;
  initialMode?: 'text' | 'pdf' | 'duty' | 'clc' | 'backup';
  onClose: () => void;
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  checklist: ChecklistItem[];
  oralOutline: OralOutline;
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
  limitationState?: LimitationCheckState;
  workspaceSnapshot: unknown;
  allMattersVault?: unknown;
  matterCount?: number;
  onRestoreWorkspace: (rawWorkspace: unknown) => boolean;
  onImportAsNewMatter?: (rawWorkspace: unknown) => boolean;
  onRestoreFullVault?: (rawVault: unknown) => { imported: number } | null;
}

type PreviewMode = 'text' | 'pdf' | 'duty' | 'clc' | 'backup';

export function ExportPackModal({
  isOpen,
  initialMode = 'text',
  onClose,
  profile,
  exhibits,
  paragraphs,
  checklist,
  oralOutline,
  claimItems,
  claimSettings,
  witnesses,
  witnessQuestions,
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
  limitationState,
  workspaceSnapshot,
  allMattersVault,
  matterCount = 1,
  onRestoreWorkspace,
  onImportAsNewMatter,
  onRestoreFullVault,
}: ExportPackModalProps) {
  const [copied, setCopied] = useState(false);
  const [copiedDutyCard, setCopiedDutyCard] = useState(false);
  const [downloadedDutyPdf, setDownloadedDutyPdf] = useState(false);
  const [mentionGoalNote, setMentionGoalNote] = useState('');
  const [previewMode, setPreviewMode] = useState<PreviewMode>(initialMode);
  const [pdfPreview, setPdfPreview] = useState<GeneratedCasePackPdf | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupSuccess, setBackupSuccess] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<PendingBackupImport | null>(null);
  const [encryptBackup, setEncryptBackup] = useState(false);
  const [exportPassphrase, setExportPassphrase] = useState('');
  const [pendingEncrypted, setPendingEncrypted] = useState<EncryptedBackupEnvelope | null>(null);
  const [decryptPassphrase, setDecryptPassphrase] = useState('');

  const activeBlobUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const revokeCurrentPdfUrl = () => {
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      revokeCurrentPdfUrl();
      setPdfPreview(null);
      setPdfError(null);
      setBackupError(null);
      setBackupSuccess(null);
      setPendingImport(null);
      setPendingEncrypted(null);
      setDecryptPassphrase('');
      setPreviewMode('text');
      return;
    }

    setPreviewMode(initialMode);

    document.body.classList.add('print-modal-active');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      document.body.classList.remove('print-modal-active');
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, initialMode, onClose]);

  useEffect(() => {
    return () => {
      revokeCurrentPdfUrl();
    };
  }, []);

  if (!isOpen) return null;

  const packExtras: CasePackExtras = {
    claimItems,
    claimSettings,
    witnesses,
    witnessQuestions,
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
  };

  const compiledText = buildCompiledCasePackText(
    profile,
    exhibits,
    paragraphs,
    checklist,
    oralOutline,
    packExtras
  );

  const storedSittingTimeLabel = (() => {
    try {
      const raw = window.localStorage.getItem('court_buddy_sitting_time_v1');
      if (raw && /^\d{2}:\d{2}$/.test(raw)) {
        const [hRaw, mRaw] = raw.split(':').map(Number);
        if (!Number.isNaN(hRaw) && !Number.isNaN(mRaw)) {
          const suffix = hRaw >= 12 ? 'PM' : 'AM';
          const hour12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
          return `${String(hour12).padStart(2, '0')}:${String(mRaw).padStart(2, '0')} ${suffix}`;
        }
      }
    } catch {
      // Ignore storage access issues
    }
    return '09:30 AM';
  })();

  const dutyCardData = buildDutyMentionCardData({
    profile,
    exhibits,
    paragraphs,
    oralOutline,
    claimItems,
    claimSettings,
    serviceLog,
    subpoenas,
    contradictions,
    objections,
    submissionPoints,
    courtDirections,
    limitationState,
    mentionObjectiveNote: mentionGoalNote,
    sittingTimeLabel: storedSittingTimeLabel,
  });

  const handleCopyDutyCard = async () => {
    try {
      await navigator.clipboard.writeText(formatDutyMentionPlainText(dutyCardData));
      setCopiedDutyCard(true);
      window.setTimeout(() => setCopiedDutyCard(false), 2000);
    } catch {
      setCopiedDutyCard(false);
    }
  };

  const handleDownloadDutyCardPdf = () => {
    downloadDutyMentionCardPdf(dutyCardData);
    setDownloadedDutyPdf(true);
    window.setTimeout(() => setDownloadedDutyPdf(false), 2000);
  };

  const buildFreshPdf = (): GeneratedCasePackPdf | null => {
    try {
      setPdfError(null);
      revokeCurrentPdfUrl();
      const generated = generateCasePackPdf(
        profile,
        exhibits,
        paragraphs,
        checklist,
        oralOutline,
        packExtras
      );
      activeBlobUrlRef.current = generated.blobUrl;
      setPdfPreview(generated);
      return generated;
    } catch {
      setPdfError('Unable to render PDF preview in this browser. Try downloading the plain-text pack.');
      return null;
    }
  };

  const handleOpenPdfPreview = () => {
    const generated = buildFreshPdf();
    if (generated) {
      setPreviewMode('pdf');
    }
  };

  const handleDownloadPdf = () => {
    const current = pdfPreview || buildFreshPdf();
    if (!current) return;
    const link = document.createElement('a');
    link.href = current.blobUrl;
    link.download = current.filename;
    link.click();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(compiledText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadText = () => {
    const blob = new Blob([compiledText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = (profile.fileNumber || profile.caseTitle || 'case-pack')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 48);
    link.download = `court-buddy-${slug}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const inspectParsedBackup = (parsed: unknown) => {
    const exportedAt =
      parsed && typeof parsed === 'object' && typeof (parsed as { exportedAt?: unknown }).exportedAt === 'string'
        ? String((parsed as { exportedAt: string }).exportedAt)
        : null;

    // Check for Multi-Matter Vault backup first
    const vaultCandidate =
      parsed && typeof parsed === 'object' && 'vault' in parsed
        ? (parsed as { vault: unknown }).vault
        : parsed;
    if (
      vaultCandidate &&
      typeof vaultCandidate === 'object' &&
      Array.isArray((vaultCandidate as { matters?: unknown }).matters) &&
      (vaultCandidate as { matters: unknown[] }).matters.length > 0
    ) {
      const mattersArr = (
        vaultCandidate as { matters: Array<{ workspace?: { profile?: { caseTitle?: string } } }> }
      ).matters;
      const titles = mattersArr
        .map((m) => m?.workspace?.profile?.caseTitle?.trim() || 'Untitled Matter')
        .slice(0, 4);
      setPendingImport({
        kind: 'vault',
        matterCount: mattersArr.length,
        matterTitles: titles,
        exportedAt,
        rawVault: vaultCandidate,
      });
      return;
    }

    const candidate =
      parsed && typeof parsed === 'object' && 'workspace' in parsed
        ? (parsed as { workspace: unknown }).workspace
        : parsed;

    if (
      !candidate ||
      typeof candidate !== 'object' ||
      !('profile' in candidate) ||
      !Array.isArray((candidate as { exhibits?: unknown }).exhibits) ||
      !Array.isArray((candidate as { paragraphs?: unknown }).paragraphs)
    ) {
      setPendingImport(null);
      setBackupError(
        'This file is not a valid Court Buddy matter or vault backup (.json). Please select a backup exported from Court Buddy.'
      );
      return;
    }

    const ws = candidate as {
      profile?: { caseTitle?: string; jurisdiction?: string };
      exhibits: unknown[];
      paragraphs: unknown[];
      witnesses?: unknown[];
    };

    setPendingImport({
      kind: 'single',
      caseTitle: ws.profile?.caseTitle?.trim() || 'Untitled Matter',
      jurisdiction: ws.profile?.jurisdiction || 'NSW',
      exportedAt,
      exhibitCount: ws.exhibits.length,
      paragraphCount: ws.paragraphs.length,
      witnessCount: Array.isArray(ws.witnesses) ? ws.witnesses.length : 0,
      rawWorkspace: candidate,
    });
  };

  const handleDownloadJsonBackup = async (preferFolderPicker = false) => {
    setBackupError(null);
    const payload = {
      app: 'Court Buddy — Australia',
      schemaVersion: 1,
      backupType: 'single-matter',
      exportedAt: new Date().toISOString(),
      workspace: workspaceSnapshot,
    };

    let outputObject: unknown = payload;
    let suffix = '';
    if (encryptBackup) {
      try {
        outputObject = await encryptJsonWithPassphrase(payload, exportPassphrase);
        suffix = '-encrypted';
      } catch (err) {
        setBackupError(err instanceof Error ? err.message : 'Unable to encrypt backup.');
        return;
      }
    }

    const slug = (profile.fileNumber || profile.caseTitle || 'case-backup')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 48);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const fileName = `court-buddy-backup-${slug}-${dateStamp}${suffix}.json`;

    const result = await saveTextToLocalFolderOrDownload({
      content: JSON.stringify(outputObject, null, 2),
      suggestedFileName: fileName,
      mimeType: 'application/json;charset=utf-8',
      description: 'Court Buddy Case Backup (.json)',
      extension: '.json',
      preferPicker: preferFolderPicker,
    });

    if (result.cancelled) return;

    setBackupSuccess(
      result.method === 'file-system-picker'
        ? `${encryptBackup ? 'AES-256 encrypted backup' : 'Case backup'} saved directly to your chosen USB / local folder (${result.fileName}).`
        : encryptBackup
          ? 'AES-256 encrypted active matter backup (.json) downloaded to your device.'
          : 'Active matter backup (.json) downloaded to your device.'
    );
  };

  const handleDownloadAllMattersVault = async () => {
    if (!allMattersVault) return;
    setBackupError(null);
    const payload = {
      app: 'Court Buddy — Australia',
      schemaVersion: 1,
      backupType: 'multi-matter-vault',
      exportedAt: new Date().toISOString(),
      vault: allMattersVault,
    };

    let outputObject: unknown = payload;
    let suffix = '';
    if (encryptBackup) {
      try {
        outputObject = await encryptJsonWithPassphrase(payload, exportPassphrase);
        suffix = '-encrypted';
      } catch (err) {
        setBackupError(err instanceof Error ? err.message : 'Unable to encrypt vault backup.');
        return;
      }
    }

    const blob = new Blob([JSON.stringify(outputObject, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `court-buddy-all-matters-vault-${dateStamp}${suffix}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupSuccess(
      encryptBackup
        ? `AES-256 encrypted vault backup containing ${matterCount} ${
            matterCount === 1 ? 'matter' : 'matters'
          } (.json) downloaded.`
        : `Complete vault backup containing ${matterCount} ${
            matterCount === 1 ? 'matter' : 'matters'
          } (.json) downloaded to your device.`
    );
  };

  const handleSelectBackupFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupError(null);
    setBackupSuccess(null);
    setPendingEncrypted(null);
    setDecryptPassphrase('');

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (isEncryptedBackupEnvelope(parsed)) {
          setPendingImport(null);
          setPendingEncrypted(parsed);
          return;
        }
        inspectParsedBackup(parsed);
      } catch {
        setPendingImport(null);
        setBackupError('Could not parse JSON file. Ensure the backup file was not corrupted.');
      }
    };
    reader.readAsText(file);
  };

  const handleDecryptPendingBackup = async () => {
    if (!pendingEncrypted) return;
    setBackupError(null);
    try {
      const decrypted = await decryptJsonWithPassphrase(pendingEncrypted, decryptPassphrase);
      setPendingEncrypted(null);
      setDecryptPassphrase('');
      inspectParsedBackup(decrypted);
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Unable to decrypt backup file.');
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingImport || pendingImport.kind !== 'single') return;
    const restored = onRestoreWorkspace(pendingImport.rawWorkspace);
    if (restored) {
      setBackupError(null);
      setBackupSuccess(
        `Replaced active matter with "${pendingImport.caseTitle}" (${pendingImport.exhibitCount} exhibits, ${pendingImport.paragraphCount} affidavit paragraphs).`
      );
      setPendingImport(null);
    } else {
      setBackupError('Failed to restore backup due to incompatible workspace fields.');
    }
  };

  const handleConfirmImportAsNewMatter = () => {
    if (!pendingImport || pendingImport.kind !== 'single' || !onImportAsNewMatter) return;
    const imported = onImportAsNewMatter(pendingImport.rawWorkspace);
    if (imported) {
      setBackupError(null);
      setBackupSuccess(
        `Imported "${pendingImport.caseTitle}" as a new matter in your Multi-Matter Vault without overwriting your existing files.`
      );
      setPendingImport(null);
    } else {
      setBackupError('Failed to import backup due to incompatible workspace fields.');
    }
  };

  const handleConfirmRestoreVault = () => {
    if (!pendingImport || pendingImport.kind !== 'vault' || !onRestoreFullVault) return;
    const result = onRestoreFullVault(pendingImport.rawVault);
    if (result && result.imported > 0) {
      setBackupError(null);
      setBackupSuccess(
        `Imported ${result.imported} ${
          result.imported === 1 ? 'matter' : 'matters'
        } into your Multi-Matter Vault.`
      );
      setPendingImport(null);
    } else {
      setBackupError('Failed to import vault backup due to incompatible matter data.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 print-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-md w-full max-w-4xl max-h-[90vh] flex flex-col shadow-xl print-modal-sheet">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="space-y-0.5">
            <h2 id="export-modal-title" className="text-lg font-semibold text-slate-900">
              Compiled Case Brief Pack
            </h2>
            <p className="text-xs text-slate-500">
              Court Book index, affidavit, oral script, claims schedule, witness questions, service log, and subpoenas.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Segmented Mode Switcher */}
            <div
              role="group"
              aria-label="Choose brief preview format"
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-md"
            >
              <button
                type="button"
                onClick={() => setPreviewMode('text')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  previewMode === 'text'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Text Brief
              </button>
              <button
                type="button"
                onClick={handleOpenPdfPreview}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  previewMode === 'pdf'
                    ? 'bg-white text-blue-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PDF Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('duty')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  previewMode === 'duty'
                    ? 'bg-white text-blue-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Duty Lawyer Card</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('clc')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  previewMode === 'clc'
                    ? 'bg-white text-blue-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>CLC Intake</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('backup')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  previewMode === 'backup'
                    ? 'bg-white text-blue-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Database className="w-3.5 h-3.5" aria-hidden="true" />
                <span>JSON Backup</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close export modal"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Modal Body: Duty Lawyer Morning Mention Card, Plain Text, Formal A4 jsPDF Preview, OR Workspace JSON Backup/Restore */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50 print-modal-body space-y-4">
          {pdfError && previewMode !== 'backup' && (
            <p
              role="alert"
              className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5"
            >
              {pdfError}
            </p>
          )}

          {/* One-Click Morning Mention Duty Lawyer Quick-Action Bar (visible in Text / PDF modes) */}
          {previewMode !== 'duty' && previewMode !== 'backup' && previewMode !== 'clc' && (
            <div className="bg-slate-900 text-white border border-slate-800 rounded-md px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-semibold text-white flex items-center gap-2">
                  <Scale className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
                  <span>Morning Mention Executive Summary Card · Duty Lawyer &amp; Legal Aid Ready</span>
                </p>
                <p className="text-xs text-slate-300 leading-relaxed tabular-nums">
                  Distills {dutyCardData.forumShort} posture, orders sought, {dutyCardData.riskFlags.length} risk{' '}
                  {dutyCardData.riskFlags.length === 1 ? 'flag' : 'flags'}, top {Math.min(dutyCardData.anchorExhibits.length, 6)} Court Book pinpoints, and 3 duty counsel questions onto 1 scannable A4 page.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewMode('duty')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Preview Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyDutyCard()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedDutyCard ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy 90s Brief</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadDutyCardPdf}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {downloadedDutyPdf ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Duty Card Saved</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>1-Page Duty Card (.pdf)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {previewMode === 'clc' ? (
            <ClcIntakeBridgePanel
              bridgeInput={{
                profile,
                exhibits,
                paragraphs,
                checklist,
                oralOutline,
                claimItems,
                claimSettings,
                witnesses,
                serviceLog,
                subpoenas,
                courtDirections,
                contradictions,
                objections,
                disbursements,
                limitationState,
              }}
            />
          ) : previewMode === 'backup' ? (
            <div className="space-y-5">
              {backupError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-md px-4 py-3 flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{backupError}</span>
                </p>
              )}

              {backupSuccess && (
                <p
                  role="status"
                  className="text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-4 py-3 flex items-start gap-2"
                >
                  <Check className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{backupSuccess}</span>
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Export JSON Backup Card */}
                <div className="bg-white border border-slate-200 rounded-md p-5 space-y-4 flex flex-col justify-between">
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] font-semibold text-blue-900 uppercase">
                      1. Export Full Workspace
                    </p>
                    <h3 className="text-base font-semibold text-slate-900">
                      Download Case File Backup (.json)
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Save a complete, portable snapshot of your entire case file—including Matter
                      Particulars, Evidence Ledger, Affidavit drafts &amp; snapshots, Witnesses,
                      Question Planner, Claim Calculator, Service Log, Subpoenas, and Packing
                      Checklist—so you can move between devices or archive your matter safely.
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-2.5">
                    <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
                      <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={encryptBackup}
                          onChange={(e) => setEncryptBackup(e.target.checked)}
                          className="rounded border-slate-300 text-blue-900"
                        />
                        <Lock className="w-3.5 h-3.5 text-blue-900 shrink-0" aria-hidden="true" />
                        <span>Encrypt backup with passphrase (AES-256-GCM)</span>
                      </label>
                      {encryptBackup && (
                        <input
                          type="password"
                          value={exportPassphrase}
                          onChange={(e) => setExportPassphrase(e.target.value)}
                          placeholder="Enter strong passphrase (min. 6 characters)"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900"
                        />
                      )}
                    </div>

                    <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                      Active file: {profile.caseTitle || 'Untitled Matter'} · {exhibits.length}{' '}
                      exhibits · {paragraphs.length} affidavit paragraphs
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleDownloadJsonBackup(false)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {encryptBackup
                          ? 'Download Encrypted Matter (.json)'
                          : 'Download Active Matter (.json)'}
                      </span>
                    </button>
                    {supportsDirectFolderSave() && (
                      <button
                        type="button"
                        onClick={() => void handleDownloadJsonBackup(true)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Save Directly to USB / Local Folder...</span>
                      </button>
                    )}
                    {Boolean(allMattersVault) && matterCount > 1 && (
                      <button
                        type="button"
                        onClick={() => void handleDownloadAllMattersVault()}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer tabular-nums"
                      >
                        <Database className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {encryptBackup
                            ? `Download Encrypted ${matterCount}-Matter Vault (.json)`
                            : `Download All ${matterCount} Matters Vault (.json)`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Restore JSON Backup Card */}
                <div className="bg-white border border-slate-200 rounded-md p-5 space-y-4 flex flex-col justify-between">
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] font-semibold text-slate-600 uppercase">
                      2. Restore or Import From File
                    </p>
                    <h3 className="text-base font-semibold text-slate-900">
                      Import Saved Matter or Vault (.json)
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Load a previously exported single-matter, full-vault, or AES-256 encrypted{' '}
                      <code>.json</code> backup from this device or another computer. You can safely
                      import a matter as a new file alongside your current matters without
                      overwriting anything.
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleSelectBackupFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer"
                    >
                      <Upload className="w-4 h-4" aria-hidden="true" />
                      <span>Select Backup File (.json)</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Passphrase Prompt for Encrypted Backups */}
              {pendingEncrypted && (
                <div className="bg-blue-50/80 border border-blue-300 rounded-md p-5 space-y-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-blue-950 inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Encrypted Court Buddy Backup Detected (AES-256-GCM)</span>
                    </p>
                    <p className="text-xs text-blue-900">
                      Enter the passphrase used when exporting this backup to decrypt and preview it
                      locally in your browser.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="password"
                      value={decryptPassphrase}
                      onChange={(e) => setDecryptPassphrase(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleDecryptPendingBackup();
                      }}
                      placeholder="Enter backup passphrase..."
                      className="flex-1 min-w-[200px] px-3 py-2 text-xs bg-white border border-blue-300 rounded-md text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => void handleDecryptPendingBackup()}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      Decrypt &amp; Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingEncrypted(null);
                        setDecryptPassphrase('');
                      }}
                      className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Validated Preview & Confirmation Box */}
              {pendingImport && pendingImport.kind === 'single' && (
                <div className="bg-amber-50/80 border border-amber-300 rounded-md p-5 space-y-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-amber-950">
                      Single-Matter Backup Verified — Choose How to Import
                    </p>
                    <p className="text-xs text-amber-900 leading-relaxed tabular-nums">
                      <strong>{pendingImport.caseTitle}</strong> ({pendingImport.jurisdiction}) ·{' '}
                      {pendingImport.exhibitCount} exhibits · {pendingImport.paragraphCount}{' '}
                      affidavit paragraphs · {pendingImport.witnessCount} witnesses
                      {pendingImport.exportedAt
                        ? ` · Exported ${new Date(pendingImport.exportedAt).toLocaleString('en-AU')}`
                        : ''}
                    </p>
                    <p className="text-[11px] text-amber-900/90">
                      Import as a new matter to keep your existing workspace untouched, or replace
                      only the currently active matter.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {onImportAsNewMatter && (
                      <button
                        type="button"
                        onClick={handleConfirmImportAsNewMatter}
                        className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap"
                      >
                        Import as New Matter (Keep Current)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleConfirmRestore}
                      className="px-3.5 py-2 text-xs font-medium text-amber-950 bg-white border border-amber-400 hover:bg-amber-100 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      Replace Active Matter
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingImport(null)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {pendingImport && pendingImport.kind === 'vault' && (
                <div className="bg-blue-50/80 border border-blue-200 rounded-md p-5 space-y-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-blue-950">
                      Multi-Matter Vault Backup Verified ({pendingImport.matterCount}{' '}
                      {pendingImport.matterCount === 1 ? 'matter' : 'matters'})
                    </p>
                    <p className="text-xs text-blue-900 leading-relaxed tabular-nums">
                      Includes: {pendingImport.matterTitles.join(', ')}
                      {pendingImport.matterCount > pendingImport.matterTitles.length
                        ? ` and ${pendingImport.matterCount - pendingImport.matterTitles.length} more`
                        : ''}
                      {pendingImport.exportedAt
                        ? ` · Exported ${new Date(pendingImport.exportedAt).toLocaleString('en-AU')}`
                        : ''}
                    </p>
                    <p className="text-[11px] text-blue-900/90">
                      Matters from this backup will be added into your Multi-Matter Vault without
                      deleting your existing matters.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {onRestoreFullVault && (
                      <button
                        type="button"
                        onClick={handleConfirmRestoreVault}
                        className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap"
                      >
                        Import All {pendingImport.matterCount} Matters into Vault
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPendingImport(null)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : previewMode === 'duty' ? (
            <article
              aria-labelledby="duty-card-heading"
              className="bg-white border border-slate-300 rounded-md overflow-hidden"
            >
              {/* Archival Chambers Masthead */}
              <div className="bg-slate-900 text-white px-6 py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <p className="text-[11px] font-mono text-slate-300 tracking-wide">
                    Morning Mention Executive Summary · {dutyCardData.jurisdictionName} ({dutyCardData.jurisdictionCode})
                  </p>
                  <h3 id="duty-card-heading" className="text-xl font-semibold tracking-tight text-white">
                    Duty Lawyer &amp; Legal Aid Barrister Brief Card
                  </h3>
                  <p className="text-xs text-slate-300 font-mono tabular-nums">
                    File {dutyCardData.fileNumber} · {dutyCardData.forumShort} · Legal Aid {dutyCardData.legalAidPhone}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                  <button
                    type="button"
                    onClick={() => void handleCopyDutyCard()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedDutyCard ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                        <span>Copied Summary</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy Text</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadDutyCardPdf}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {downloadedDutyPdf ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        <span>Downloaded</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download 1-Page PDF</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 4-Column Tabular KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200 bg-slate-50/70 tabular-nums">
                <div className="p-4 space-y-0.5">
                  <p className="text-[11px] font-medium text-slate-500">Quantified Claim</p>
                  <p className="font-mono text-base font-semibold text-slate-900 truncate">
                    {dutyCardData.claimTotalFormatted}
                  </p>
                  <p
                    className={`text-[11px] font-medium ${
                      dutyCardData.exceedsForumCap ? 'text-red-700' : 'text-slate-500'
                    }`}
                  >
                    {dutyCardData.exceedsForumCap ? 'Exceeds forum cap' : 'Within forum tier'}
                  </p>
                </div>

                <div className="p-4 space-y-0.5">
                  <p className="text-[11px] font-medium text-slate-500">Court Book Bundle</p>
                  <p className="font-mono text-base font-semibold text-slate-900">
                    {dutyCardData.exhibitCount} Exhibits
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {dutyCardData.totalCourtBookPages} pages · {dutyCardData.verifiedExhibitCount} verified
                  </p>
                </div>

                <div className="p-4 space-y-0.5">
                  <p className="text-[11px] font-medium text-slate-500">Sworn Evidence</p>
                  <p className="font-mono text-base font-semibold text-slate-900">
                    {dutyCardData.paragraphCount} Paragraphs
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {dutyCardData.objectionCount} objections · {dutyCardData.contradictionCount} contradictions
                  </p>
                </div>

                <div className="p-4 space-y-0.5">
                  <p className="text-[11px] font-medium text-slate-500">Listed Sitting</p>
                  <p className="font-mono text-base font-semibold text-slate-900">
                    {dutyCardData.hearingDateLabel}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {dutyCardData.sittingTimeLabel}
                    {dutyCardData.daysUntilHearing === null
                      ? ' · Date not listed'
                      : dutyCardData.daysUntilHearing < 0
                        ? ` · ${Math.abs(dutyCardData.daysUntilHearing)}d elapsed`
                        : ` · ${dutyCardData.daysUntilHearing}d left`}
                  </p>
                </div>
              </div>

              {/* Optional Custom Morning Mention Priority Bar */}
              <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center gap-3 no-print">
                <div className="flex-1 min-w-0">
                  <label
                    htmlFor="duty-mention-objective-input"
                    className="block text-[11px] font-semibold text-slate-700 mb-1"
                  >
                    Today&apos;s Mention Priority (optional — stamped onto 1-page PDF &amp; copy text)
                  </label>
                  <input
                    id="duty-mention-objective-input"
                    type="text"
                    value={mentionGoalNote}
                    onChange={(e) => setMentionGoalNote(e.target.value)}
                    placeholder="e.g., Request 14-day adjournment to serve final affidavit & subpoena return"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0 md:pt-4">
                  {[
                    {
                      label: 'Seek Adjournment',
                      text: 'Seek short 14-day adjournment to finalise evidence and confirm subpoena returns without adverse costs',
                    },
                    {
                      label: 'Consent Timetable',
                      text: 'Hand up short-form consent procedural timetable for filing affidavits, Court Book, and listing for final hearing',
                    },
                    {
                      label: 'Press Objections',
                      text: 'Seek leave to rely on Evidentiary Objections Schedule and clarify admissibility rulings before final hearing',
                    },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setMentionGoalNote(preset.text)}
                      className="px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                  {mentionGoalNote && (
                    <button
                      type="button"
                      onClick={() => setMentionGoalNote('')}
                      className="px-2 py-1.5 text-[11px] font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Structured Body Content */}
              <div className="p-6 space-y-6">
                {/* Matter Docket Grid */}
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-xs border-b border-slate-200 pb-5">
                  <div className="space-y-0.5">
                    <dt className="text-slate-500 font-medium">Matter &amp; Category</dt>
                    <dd className="text-slate-900 font-semibold">
                      {dutyCardData.caseTitle} · <span className="font-normal text-slate-600">{dutyCardData.matterCategory}</span>
                    </dd>
                  </div>
                  <div className="space-y-0.5">
                    <dt className="text-slate-500 font-medium">Registry &amp; Governing Statute</dt>
                    <dd className="text-slate-900">
                      {dutyCardData.registry} · <span className="text-slate-600">{dutyCardData.evidenceAct}</span>
                    </dd>
                  </div>
                  <div className="space-y-0.5">
                    <dt className="text-slate-500 font-medium">Self-Represented Party</dt>
                    <dd className="text-slate-900">
                      {dutyCardData.litigantName} ({dutyCardData.litigantRole})
                    </dd>
                  </div>
                  <div className="space-y-0.5">
                    <dt className="text-slate-500 font-medium">Opposing Party &amp; Filing Deadline</dt>
                    <dd className="text-slate-900 tabular-nums">
                      {dutyCardData.opposingParty} · Deadline: {dutyCardData.filingDeadlineLabel}
                    </dd>
                  </div>
                </dl>

                {/* 90-Second Case Posture & Orders Sought */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-slate-200 pb-5">
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-blue-900">
                      01. 90-Second Case Posture
                    </h4>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {dutyCardData.ninetySecondSummary}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-blue-900">
                      02. Orders Sought at This Mention
                    </h4>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {dutyCardData.ordersSoughtToday}
                    </p>
                  </div>
                </div>

                {/* Immediate Procedural & Statutory Risk Flags */}
                <div className="space-y-2.5 border-b border-slate-200 pb-5">
                  <h4 className="text-xs font-semibold text-blue-900">
                    03. Immediate Procedural &amp; Statutory Risk Flags
                  </h4>
                  {dutyCardData.riskFlags.length === 0 ? (
                    <p className="text-xs text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        No urgent forum cap, limitation expiry, or overdue direction flags detected.
                      </span>
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                      {dutyCardData.riskFlags.map((flag) => (
                        <li key={flag.label} className="px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
                          <AlertTriangle
                            className={`w-4 h-4 mt-0.5 shrink-0 ${
                              flag.severity === 'urgent' ? 'text-red-700' : 'text-amber-700'
                            }`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <span
                              className={`font-semibold ${
                                flag.severity === 'urgent' ? 'text-red-800' : 'text-amber-900'
                              }`}
                            >
                              {flag.label}
                            </span>
                            <span aria-hidden="true" className="text-slate-300 mx-1.5">
                              ·
                            </span>
                            <span className="text-slate-700">{flag.detail}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Key Anchor Exhibits */}
                <div className="space-y-2.5 border-b border-slate-200 pb-5">
                  <h4 className="text-xs font-semibold text-blue-900">
                    04. Anchor Exhibits (Court Book Pinpoints)
                  </h4>
                  {dutyCardData.anchorExhibits.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">
                      No exhibits indexed yet in the Evidence Ledger.
                    </p>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-md">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                            <th className="py-2 px-3 whitespace-nowrap">Exhibit</th>
                            <th className="py-2 px-3 whitespace-nowrap">Book Pages</th>
                            <th className="py-2 px-3 whitespace-nowrap">Date</th>
                            <th className="py-2 px-3">Document Title</th>
                            <th className="py-2 px-3 text-right whitespace-nowrap">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 tabular-nums">
                          {dutyCardData.anchorExhibits.map((ex) => (
                            <tr key={ex.code}>
                              <td className="py-2 px-3 font-mono font-semibold text-blue-900 whitespace-nowrap">
                                {ex.code}
                              </td>
                              <td className="py-2 px-3 font-mono text-slate-600 whitespace-nowrap">
                                {ex.pageRange}
                              </td>
                              <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                                {ex.dateFormatted}
                              </td>
                              <td className="py-2 px-3 text-slate-900 font-medium">{ex.title}</td>
                              <td
                                className={`py-2 px-3 text-right font-mono text-[11px] whitespace-nowrap ${
                                  ex.verified ? 'text-emerald-700' : 'text-amber-800'
                                }`}
                              >
                                {ex.verified ? 'Verified' : 'Unverified'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Targeted Questions for Duty Counsel */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-blue-900">
                    05. Priority Questions for Duty Lawyer / Legal Aid Barrister
                  </h4>
                  <ol className="space-y-1.5 text-xs text-slate-800 list-decimal list-inside leading-relaxed">
                    {dutyCardData.dutyCounselQuestions.map((question) => (
                      <li key={question}>{question}</li>
                    ))}
                  </ol>
                </div>
              </div>
            </article>
          ) : previewMode === 'pdf' && pdfPreview ? (
            <div className="space-y-3 h-full flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 no-print">
                <span className="font-mono tabular-nums">
                  A4 Portrait · {pdfPreview.pageCount}{' '}
                  {pdfPreview.pageCount === 1 ? 'page' : 'pages'} · {pdfPreview.filename}
                </span>
                <span className="text-slate-500">
                  Formatted with 22mm Australian Court Book binding margin
                </span>
              </div>

              <div className="bg-white border border-slate-200 rounded-md overflow-hidden flex-1 min-h-[52vh]">
                <iframe
                  title="Formal Case Brief Pack PDF Preview"
                  src={pdfPreview.blobUrl}
                  className="w-full h-[56vh] block bg-slate-100"
                />
              </div>

              <p className="text-[11px] text-slate-500 no-print">
                If your browser restricts embedded PDF viewing, click{' '}
                <strong className="text-slate-700">Download PDF (.pdf)</strong> below to open the
                generated A4 brief directly.
              </p>
            </div>
          ) : (
            <pre className="text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed bg-white border border-slate-200 rounded-md p-5">
              {compiledText}
            </pre>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white no-print">
          <p className="text-xs text-slate-500">
            Generated privately in your browser — never uploaded externally.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {previewMode === 'text' && (
              <button
                type="button"
                onClick={handleOpenPdfPreview}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md whitespace-nowrap cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PDF Preview</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy All</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadText}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download (.txt)</span>
            </button>

            <button
              type="button"
              onClick={() =>
                downloadLawyerHandoverBriefPdf({
                  profile,
                  exhibits,
                  paragraphs,
                  claimItems: claimItems ?? [],
                  claimSettings: claimSettings ?? {
                    annualInterestRate: 8.35,
                    interestEndDate: '',
                    applyInterest: false,
                  },
                  contradictions,
                  objections,
                  submissionPoints,
                  limitationState,
                })
              }
              title="Download a concise 2-3 page Executive Handover Brief formatted for a Duty Lawyer, CLC, or Unbundled Lawyer review"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lawyer Handover Brief (PDF)</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download Full Brief (.pdf)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
