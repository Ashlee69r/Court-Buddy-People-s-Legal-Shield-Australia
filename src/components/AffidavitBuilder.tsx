import { FormEvent, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  FileCheck2,
  FileText,
  History,
  Link2,
  Plus,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  AFFIDAVIT_PARAGRAPH_TEMPLATES,
  analyzeAffidavitParagraph,
  collectCitedExhibitsForFooter,
  computeCourtBookPageRanges,
  extractExhibitReferences,
  formatAustralianDate,
  formatCitationFooterText,
  formatParagraphCitationList,
  getAiPracticeDirectionForJurisdiction,
  getParagraphLinkedExhibits,
  JURISDICTIONS,
  validateExhibitReferences,
} from '../data/australianLegalData';
import {
  AffidavitParagraph,
  AffidavitSnapshot,
  CaseProfile,
  ClaimLineItem,
  EvidenceExhibit,
  OralOutline,
  WitnessStatement,
} from '../types/legal';
import { downloadStandaloneAffidavitPdf } from '../utils/affidavitPdf';
import { auditAffidavitAdmissibility } from '../utils/admissibilityAuditor';
import { PrivacyRedactionPanel } from './PrivacyRedactionPanel';

interface AffidavitBuilderProps {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  snapshots: AffidavitSnapshot[];
  witnessStatements?: WitnessStatement[];
  claimItems?: ClaimLineItem[];
  oralOutline?: OralOutline;
  onUpdateProfile: (next: CaseProfile) => void;
  onAddParagraph: (initial?: { heading: string; body: string; linkedExhibitCodes?: string[] }) => void;
  onAddParagraphsBatch?: (
    items: Array<{ heading: string; body: string; linkedExhibitCodes?: string[] }>
  ) => void;
  onUpdateParagraph: (id: string, patch: Partial<AffidavitParagraph>) => void;
  onDeleteParagraph: (id: string) => void;
  onMoveParagraph: (index: number, direction: -1 | 1) => void;
  onSaveSnapshot: (label: string) => void;
  onRestoreSnapshot: (snapshotId: string) => void;
  onDeleteSnapshot: (snapshotId: string) => void;
}

function formatSnapshotTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function countWordsInText(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function countParagraphWords(paragraphs: AffidavitParagraph[]): number {
  return paragraphs.reduce(
    (sum, p) => sum + countWordsInText(`${p.heading} ${p.body}`),
    0
  );
}

/**
 * Formats estimated reading or speaking duration from word count.
 * Legal bench review averages ~180 wpm; measured courtroom oral delivery averages ~130 wpm.
 */
function formatEstimatedDuration(wordCount: number, wordsPerMinute: number): string {
  if (wordCount <= 0) return '0 sec';
  const totalSeconds = Math.max(10, Math.round((wordCount / wordsPerMinute) * 60));
  if (totalSeconds < 60) {
    return `~${totalSeconds} sec`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const remSeconds = Math.round((totalSeconds % 60) / 15) * 15;
  if (remSeconds === 60) {
    return `~${minutes + 1} min`;
  }
  if (remSeconds === 0) {
    return `~${minutes} min`;
  }
  return `~${minutes} min ${remSeconds} sec`;
}

const BENCH_READING_WPM = 180;
const COURTROOM_SPEAKING_WPM = 130;
const WORDS_PER_A4_PAGE = 275;
const LONG_PARAGRAPH_WORD_THRESHOLD = 150;

export function AffidavitBuilder({
  profile,
  exhibits,
  paragraphs,
  snapshots,
  witnessStatements,
  claimItems,
  oralOutline,
  onUpdateProfile,
  onAddParagraph,
  onAddParagraphsBatch,
  onUpdateParagraph,
  onDeleteParagraph,
  onMoveParagraph,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
}: AffidavitBuilderProps) {
  const [copied, setCopied] = useState(false);
  const [copiedFooter, setCopiedFooter] = useState(false);
  const [includeCitationFooter, setIncludeCitationFooter] = useState(true);
  const [includeAiCompliance, setIncludeAiCompliance] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [expandedSnapshotId, setExpandedSnapshotId] = useState<string | null>(null);
  const [historyNotice, setHistoryNotice] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [admissibilityAuditOpen, setAdmissibilityAuditOpen] = useState(false);
  const admissibilityFindings = auditAffidavitAdmissibility(paragraphs);
  const highAdmissibilityCount = admissibilityFindings.filter((f) => f.severity === 'High').length;

  const [selectedRefByPara, setSelectedRefByPara] = useState<Record<string, string>>({});
  const [customRefByPara, setCustomRefByPara] = useState<Record<string, string>>({});
  const [refErrorByPara, setRefErrorByPara] = useState<Record<string, string>>({});
  const [openLinkerParaId, setOpenLinkerParaId] = useState<string | null>(null);
  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  const availableCodes = exhibits.map((e) => e.exhibitCode.toUpperCase());
  const availableCodeSet = new Set(availableCodes);
  const exhibitByCode = new Map(
    exhibits.map((ex) => [ex.exhibitCode.toUpperCase(), ex])
  );
  const pageRangeByCode = computeCourtBookPageRanges(exhibits);
  const sortedExhibits = [...exhibits].sort((a, b) => a.date.localeCompare(b.date));
  const jur = JURISDICTIONS[profile.jurisdiction];
  const aiPracticeRule = getAiPracticeDirectionForJurisdiction(profile.jurisdiction);

  const totalWords = countParagraphWords(paragraphs);
  const benchReadingTime = formatEstimatedDuration(totalWords, BENCH_READING_WPM);
  const oralSpeakingTime = formatEstimatedDuration(totalWords, COURTROOM_SPEAKING_WPM);
  const estimatedPages =
    totalWords === 0 ? 0 : Math.max(1, Math.ceil(totalWords / WORDS_PER_A4_PAGE));
  const longParagraphCount = paragraphs.filter(
    (p) => countWordsInText(p.body) > LONG_PARAGRAPH_WORD_THRESHOLD
  ).length;

  const totalFindings = paragraphs.reduce(
    (sum, p) => sum + analyzeAffidavitParagraph(p.body, availableCodes).length,
    0
  );

  const allRefValidations = paragraphs.flatMap((p) =>
    validateExhibitReferences(p.body, exhibits)
  );
  const missingRefCount = allRefValidations.filter((r) => !r.exists).length;
  const citedFooterEntries = collectCitedExhibitsForFooter(paragraphs, exhibits);
  const citedCodeSet = new Set(citedFooterEntries.map((entry) => entry.code.toUpperCase()));
  const uncitedExhibits = sortedExhibits.filter(
    (ex) => !citedCodeSet.has(ex.exhibitCode.trim().toUpperCase())
  );

  const insertTextAtCursor = (paragraph: AffidavitParagraph, snippet: string, exhibitCode: string) => {
    const textarea = textareaRefs.current[paragraph.id];
    let nextBody: string;
    let nextCaret: number | null = null;

    if (textarea && typeof textarea.selectionStart === 'number') {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd ?? start;
      const before = paragraph.body.slice(0, start);
      const after = paragraph.body.slice(end);
      const needsLeadingSpace = before.length > 0 && !/\s$/.test(before);
      const needsTrailingSpace = after.length > 0 && !/^[\s.,;:)]/.test(after);
      const inserted = `${needsLeadingSpace ? ' ' : ''}${snippet}${needsTrailingSpace ? ' ' : ''}`;
      nextBody = `${before}${inserted}${after}`;
      nextCaret = start + inserted.length;
    } else {
      const trimmed = paragraph.body.trimEnd();
      nextBody = trimmed ? `${trimmed} ${snippet}` : snippet;
    }

    const existingLinked = getParagraphLinkedExhibits(paragraph);
    const normalizedCode = exhibitCode.toUpperCase();
    const nextLinked = existingLinked.includes(normalizedCode)
      ? existingLinked
      : [...existingLinked, normalizedCode];

    onUpdateParagraph(paragraph.id, {
      body: nextBody,
      linkedExhibitCode: nextLinked[0],
      linkedExhibitCodes: nextLinked,
    });

    if (textarea && nextCaret !== null) {
      window.requestAnimationFrame(() => {
        textarea.focus();
        textarea.setSelectionRange(nextCaret!, nextCaret!);
      });
    }
  };

  const handleToggleLinkedExhibit = (paragraph: AffidavitParagraph, exhibitCode: string) => {
    const normalized = exhibitCode.toUpperCase();
    const current = getParagraphLinkedExhibits(paragraph);
    const next = current.includes(normalized)
      ? current.filter((c) => c !== normalized)
      : [...current, normalized];

    onUpdateParagraph(paragraph.id, {
      linkedExhibitCodes: next,
      linkedExhibitCode: next[0],
    });
  };

  const handleJumpToParagraph = (paraNumber: number) => {
    const target = paragraphs[paraNumber - 1];
    if (!target) return;
    const el = document.getElementById(`affidavit-para-${target.id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleInsertExhibitReference = (paragraph: AffidavitParagraph) => {
    const manualInput = (customRefByPara[paragraph.id] || '').trim().toUpperCase();
    const dropdownValue =
      selectedRefByPara[paragraph.id] || exhibits[0]?.exhibitCode.toUpperCase() || '';
    const candidateCode = manualInput || dropdownValue;

    if (!candidateCode) {
      setRefErrorByPara((prev) => ({
        ...prev,
        [paragraph.id]: 'Select an exhibit from the ledger or enter an Exhibit ID first.',
      }));
      return;
    }

    if (!availableCodeSet.has(candidateCode)) {
      setRefErrorByPara((prev) => ({
        ...prev,
        [paragraph.id]: `Exhibit "${candidateCode}" was not found in the Evidence Ledger. Add it to the ledger first or select a valid exhibit ID.`,
      }));
      return;
    }

    setRefErrorByPara((prev) => ({ ...prev, [paragraph.id]: '' }));
    setCustomRefByPara((prev) => ({ ...prev, [paragraph.id]: '' }));
    insertTextAtCursor(paragraph, `[See Exhibit ${candidateCode}]`, candidateCode);
  };

  const handleAppendAnnexureClause = (paragraph: AffidavitParagraph) => {
    const manualInput = (customRefByPara[paragraph.id] || '').trim().toUpperCase();
    const dropdownValue =
      selectedRefByPara[paragraph.id] || exhibits[0]?.exhibitCode.toUpperCase() || '';
    const candidateCode = manualInput || dropdownValue;

    if (!candidateCode || !availableCodeSet.has(candidateCode)) {
      setRefErrorByPara((prev) => ({
        ...prev,
        [paragraph.id]: candidateCode
          ? `Exhibit "${candidateCode}" was not found in the Evidence Ledger.`
          : 'Select an exhibit from the ledger first.',
      }));
      return;
    }

    const exhibit = exhibits.find((e) => e.exhibitCode.toUpperCase() === candidateCode);
    const clause = exhibit
      ? `Annexed hereto and marked "${exhibit.exhibitCode}" is a true copy of ${exhibit.title}.`
      : `Annexed hereto and marked "${candidateCode}" is a true copy of that record.`;

    setRefErrorByPara((prev) => ({ ...prev, [paragraph.id]: '' }));
    setCustomRefByPara((prev) => ({ ...prev, [paragraph.id]: '' }));
    insertTextAtCursor(paragraph, clause, candidateCode);
  };

  const buildPlainAffidavitText = (): string => {
    const headerLines = [
      profile.courtTier.toUpperCase(),
      `JURISDICTION: ${jur.name} | REGISTRY: ${profile.registryLocation || '[Insert Registry]'}`,
      `FILE NO: ${profile.fileNumber || '[Insert File Number]'}`,
      '',
      `MATTER: ${profile.caseTitle || '[Insert Parties]'}`,
      '',
      `AFFIDAVIT OF ${(profile.litigantName || '[FULL LEGAL NAME]').toUpperCase()}`,
      '--------------------------------------------------------------------------------',
      `I, ${profile.litigantName || '[Full Legal Name]'}, of ${
        profile.litigantAddress || '[Residential Address]'
      }, ${profile.litigantOccupation || '[Occupation]'}, ${
        profile.oathType === 'Affirmed'
          ? 'solemnly and sincerely declare and affirm'
          : 'make oath and say'
      } as follows:`,
      '',
    ];

    const bodyLines = paragraphs.map((p, idx) => {
      const explicitLinked = getParagraphLinkedExhibits(p);
      const inlineRefs = new Set(extractExhibitReferences(p.body));
      const extraLinked = explicitLinked.filter((c) => !inlineRefs.has(c));
      const refSuffix =
        extraLinked.length > 0 ? `\n   [Linked Evidence: ${extraLinked.join(', ')}]` : '';
      return `${idx + 1}. ${p.heading ? `[${p.heading}] ` : ''}${p.body}${refSuffix}\n`;
    });

    const aiComplianceLines = includeAiCompliance
      ? [
          '--------------------------------------------------------------------------------',
          aiPracticeRule.certificateHeading,
          `Authority: ${aiPracticeRule.citation}`,
          aiPracticeRule.certificateStatement,
          '',
        ]
      : [];

    const juratLines = [
      '--------------------------------------------------------------------------------',
      `${profile.oathType.toUpperCase()} at ____________________________`,
      'on the _____ day of ____________________ 20____',
      '',
      'Signature of Deponent: ________________________________________',
      '',
      'Before me:',
      'Signature of Witness:  ________________________________________',
      'Full Name of Witness:  ________________________________________',
      'Qualification:         Justice of the Peace / Australian Legal Practitioner',
      'Registration / JP No.: ________________________________________',
    ];

    const footerLines =
      includeCitationFooter && citedFooterEntries.length > 0
        ? ['', formatCitationFooterText(citedFooterEntries)]
        : [];

    return [...headerLines, ...bodyLines, ...aiComplianceLines, ...juratLines, ...footerLines].join('\n');
  };

  const handleCopyFooter = async () => {
    const text = formatCitationFooterText(citedFooterEntries);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFooter(true);
      window.setTimeout(() => setCopiedFooter(false), 2000);
    } catch {
      setCopiedFooter(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainAffidavitText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([buildPlainAffidavitText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = (profile.fileNumber || 'draft-affidavit')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    link.download = `affidavit-${safeName}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAffidavitPdf = () => {
    downloadStandaloneAffidavitPdf(
      profile,
      exhibits,
      paragraphs,
      includeCitationFooter,
      includeAiCompliance
    );
    setPdfDownloaded(true);
    window.setTimeout(() => setPdfDownloaded(false), 2000);
  };

  const handleDraftFromUncitedExhibits = () => {
    if (uncitedExhibits.length === 0) return;
    const draftedItems = uncitedExhibits.map((ex) => {
      const datePhrase = ex.date
        ? `On ${formatAustralianDate(ex.date)}, `
        : 'At the relevant time, ';
      const factSentence = ex.factProved.trim()
        ? ex.factProved.trim().replace(/\.$/, '') + '.'
        : `I received or recorded ${ex.title.trim()}.`;
      const body = `${datePhrase}in relation to ${ex.title.trim()}, the following occurred: ${factSentence} Annexed hereto and marked "${ex.exhibitCode}" is a true copy of ${ex.title.trim()}. [See Exhibit ${ex.exhibitCode}]`;
      return {
        heading: ex.title.trim(),
        body,
        linkedExhibitCodes: [ex.exhibitCode.trim().toUpperCase()],
      };
    });

    if (onAddParagraphsBatch) {
      onAddParagraphsBatch(draftedItems);
    } else {
      draftedItems.forEach((item) => onAddParagraph(item));
    }
    setDraftNotice(
      `Drafted ${draftedItems.length} chronological ${
        draftedItems.length === 1 ? 'paragraph' : 'paragraphs'
      } from your uncited Evidence Ledger exhibits. Review each paragraph to ensure first-person accuracy before witnessing.`
    );
  };

  const handleCreateSnapshot = (e: FormEvent) => {
    e.preventDefault();
    const labelToUse = snapshotLabel.trim() || `Draft v${snapshots.length + 1}`;
    onSaveSnapshot(labelToUse);
    setSnapshotLabel('');
    setHistoryNotice(`Saved snapshot "${labelToUse}" (${paragraphs.length} paragraphs).`);
  };

  const handleRevertSnapshot = (snap: AffidavitSnapshot) => {
    onRestoreSnapshot(snap.id);
    setHistoryNotice(
      `Restored "${snap.label}". Any unsaved changes from your previous working draft were backed up automatically.`
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Stage 03 · First-Person Evidence Drafting &amp; {jur.evidenceAct} Hygiene
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900">
            Structured Affidavit Builder
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setHistoryOpen((v) => !v);
              setHistoryNotice(null);
            }}
            aria-expanded={historyOpen}
            aria-controls="affidavit-version-history"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              historyOpen
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <History className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Version History ({snapshots.length})</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied Text</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Draft</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Affidavit</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Draft (.txt)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadAffidavitPdf}
            title="Download standalone A4 registry-formatted Affidavit PDF with 24mm binding margin, Jurat, and Exhibit Index"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {pdfDownloaded ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PDF Downloaded</span>
              </>
            ) : (
              <>
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download PDF (.pdf)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Version History Panel */}
      {historyOpen && (
        <section
          id="affidavit-version-history"
          aria-labelledby="version-history-heading"
          className="bg-white border border-slate-200 rounded-md p-6 space-y-5 no-print"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-slate-200 pb-3.5">
            <div className="space-y-0.5">
              <h2 id="version-history-heading" className="text-base font-semibold text-slate-900">
                Affidavit Draft Version History
              </h2>
              <p className="text-xs text-slate-500">
                Save named snapshots of your numbered paragraphs at any stage and revert safely
                without losing subsequent edits.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
              Current draft: {paragraphs.length} paragraphs · {totalWords.toLocaleString()} words ·{' '}
              {benchReadingTime} read
            </span>
          </div>

          <form
            onSubmit={handleCreateSnapshot}
            className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
          >
            <div className="flex-1">
              <label
                htmlFor="snapshot-label-input"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Snapshot Label (optional)
              </label>
              <input
                id="snapshot-label-input"
                type="text"
                value={snapshotLabel}
                onChange={(e) => setSnapshotLabel(e.target.value)}
                placeholder={`e.g. Pre-JP witnessing draft (defaults to Draft v${snapshots.length + 1})`}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save Snapshot</span>
            </button>
          </form>

          {historyNotice && (
            <p
              role="status"
              className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2"
            >
              {historyNotice}
            </p>
          )}

          {snapshots.length === 0 ? (
            <div className="py-6 text-center border-t border-slate-100 space-y-1">
              <p className="text-sm font-medium text-slate-800">No snapshots saved yet</p>
              <p className="text-xs text-slate-500">
                Save a snapshot before making major revisions so you can compare or revert at any
                time.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 border-t border-slate-200">
              {snapshots.map((snap) => {
                const isExpanded = expandedSnapshotId === snap.id;
                const wordCount = countParagraphWords(snap.paragraphs);

                return (
                  <li key={snap.id} className="py-3.5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {snap.label}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {formatSnapshotTimestamp(snap.createdAt)} · {snap.paragraphs.length}{' '}
                          {snap.paragraphs.length === 1 ? 'paragraph' : 'paragraphs'} ·{' '}
                          {wordCount.toLocaleString()} words ·{' '}
                          {formatEstimatedDuration(wordCount, BENCH_READING_WPM)} read
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSnapshotId((prev) => (prev === snap.id ? null : snap.id))
                          }
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {isExpanded ? 'Hide Preview' : 'Preview'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRevertSnapshot(snap)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Restore Draft</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteSnapshot(snap.id)}
                          aria-label={`Delete snapshot ${snap.label}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2.5">
                        {snap.paragraphs.length === 0 ? (
                          <p className="text-xs italic text-slate-500">
                            This snapshot contains zero paragraphs.
                          </p>
                        ) : (
                          <ol className="space-y-2 text-xs text-slate-700 list-none">
                            {snap.paragraphs.map((p, idx) => (
                              <li key={`${snap.id}-${p.id}`} className="grid grid-cols-[1.5rem_1fr] gap-2">
                                <span className="font-mono text-slate-500 tabular-nums">
                                  {idx + 1}.
                                </span>
                                <span className="leading-relaxed">
                                  {p.heading && (
                                    <strong className="text-slate-900 mr-1.5">[{p.heading}]</strong>
                                  )}
                                  {p.body || <em className="text-slate-400">Empty paragraph</em>}
                                </span>
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* 2025-2026 Generative AI Non-Use Practice Direction Compliance Bar */}
      <section
        aria-labelledby="ai-compliance-heading"
        className="bg-white border border-slate-200 rounded-md px-5 py-4 space-y-2.5 no-print"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <ShieldCheck className="w-4 h-4 text-blue-900 mt-0.5 shrink-0" aria-hidden="true" />
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="ai-compliance-heading" className="text-sm font-semibold text-slate-900">
                  Human-Authorship &amp; Non-AI Practice Direction Compliance
                </h2>
                <span className="font-mono text-[11px] font-semibold text-blue-900 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded-sm whitespace-nowrap">
                  {aiPracticeRule.effectiveLabel}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-700">{aiPracticeRule.citation}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{aiPracticeRule.summary}</p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-md px-3 py-2 shrink-0 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={includeAiCompliance}
              onChange={(e) => setIncludeAiCompliance(e.target.checked)}
              className="rounded border-slate-300 text-blue-900 focus:ring-blue-900"
            />
            <span>Stamp Compliance Certificate on PDF</span>
          </label>
        </div>
      </section>

      {/* Privacy & Redaction Pre-Flight Scanner */}
      <PrivacyRedactionPanel
        profile={profile}
        paragraphs={paragraphs}
        exhibits={exhibits}
        witnessStatements={witnessStatements}
        claimItems={claimItems}
        oralOutline={oralOutline}
      />

      {/* Draft Length & Reading Time Metrics Strip */}
      <section
        aria-label="Affidavit length and reading time metrics"
        className="bg-white border border-slate-200 rounded-md px-5 py-4 no-print"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="space-y-0.5">
            <p className="text-[11px] font-medium text-slate-500">Total Word Count</p>
            <p className="font-mono text-lg font-semibold text-slate-900">
              {totalWords.toLocaleString()}{' '}
              <span className="font-sans text-xs font-normal text-slate-500">
                {totalWords === 1 ? 'word' : 'words'}
              </span>
            </p>
            <p className="text-[11px] text-slate-500">
              Across {paragraphs.length} numbered{' '}
              {paragraphs.length === 1 ? 'paragraph' : 'paragraphs'}
            </p>
          </div>

          <div className="space-y-0.5">
            <p className="text-[11px] font-medium text-slate-500">Est. Bench Reading Time</p>
            <p className="font-mono text-lg font-semibold text-blue-900">{benchReadingTime}</p>
            <p className="text-[11px] text-slate-500">Judicial review pace (~180 wpm)</p>
          </div>

          <div className="space-y-0.5">
            <p className="text-[11px] font-medium text-slate-500">Est. Oral Read-Aloud</p>
            <p className="font-mono text-lg font-semibold text-slate-900">{oralSpeakingTime}</p>
            <p className="text-[11px] text-slate-500">Measured courtroom pace (~130 wpm)</p>
          </div>

          <div className="space-y-0.5">
            <p className="text-[11px] font-medium text-slate-500">Est. Filing Length</p>
            <p className="font-mono text-lg font-semibold text-slate-900">
              {estimatedPages === 0
                ? '0 pages'
                : `~${estimatedPages} ${estimatedPages === 1 ? 'page' : 'pages'}`}
            </p>
            <p className="text-[11px] text-slate-500">
              {longParagraphCount > 0 ? (
                <span className="text-amber-800 font-medium">
                  {longParagraphCount} long {longParagraphCount === 1 ? 'paragraph' : 'paragraphs'}{' '}
                  (&gt;{LONG_PARAGRAPH_WORD_THRESHOLD}w)
                </span>
              ) : (
                'A4 court filing estimate (excluding annexures)'
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Deponent Particulars Strip */}
      <section
        aria-labelledby="deponent-heading"
        className="bg-white border border-slate-200 rounded-md p-6 space-y-4 no-print"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="deponent-heading" className="text-base font-semibold text-slate-900">
            Deponent Details &amp; Form of Execution
          </h2>
          <p className="text-xs text-slate-500 tabular-nums">
            {paragraphs.length} numbered paragraphs ·{' '}
            {missingRefCount > 0 ? (
              <span className="text-red-700 font-medium">
                {missingRefCount} unindexed exhibit {missingRefCount === 1 ? 'reference' : 'references'}
              </span>
            ) : allRefValidations.length > 0 ? (
              <span className="text-emerald-700 font-medium">
                {allRefValidations.length} exhibit {allRefValidations.length === 1 ? 'reference' : 'references'} verified
              </span>
            ) : (
              <span>No exhibits referenced</span>
            )}{' '}
            ·{' '}
            {totalFindings === 0 ? (
              <span className="text-emerald-700 font-medium">No drafting cautions</span>
            ) : (
              <span className="text-amber-700 font-medium">
                {totalFindings} drafting {totalFindings === 1 ? 'note' : 'notes'}
              </span>
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="dep-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Deponent Full Name
            </label>
            <input
              id="dep-name"
              type="text"
              value={profile.litigantName}
              onChange={(e) => onUpdateProfile({ ...profile, litigantName: e.target.value })}
              placeholder="Your full legal name"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="dep-occ" className="block text-xs font-semibold text-slate-700 mb-1">
              Occupation
            </label>
            <input
              id="dep-occ"
              type="text"
              value={profile.litigantOccupation}
              onChange={(e) => onUpdateProfile({ ...profile, litigantOccupation: e.target.value })}
              placeholder="e.g. Electrician, Teacher, Retired"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="dep-addr" className="block text-xs font-semibold text-slate-700 mb-1">
              Address for Service / Residence
            </label>
            <input
              id="dep-addr"
              type="text"
              value={profile.litigantAddress}
              onChange={(e) => onUpdateProfile({ ...profile, litigantAddress: e.target.value })}
              placeholder="Street, Suburb, State, Postcode"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="dep-oath" className="block text-xs font-semibold text-slate-700 mb-1">
              Oath or Affirmation
            </label>
            <select
              id="dep-oath"
              value={profile.oathType}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  oathType: e.target.value as 'Affirmed' | 'Sworn',
                })
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            >
              <option value="Affirmed">Affirmed (Secular declaration)</option>
              <option value="Sworn">Sworn (Religious oath)</option>
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeCitationFooter}
              onChange={(e) => setIncludeCitationFooter(e.target.checked)}
              className="rounded border-slate-300 text-blue-900 focus:ring-blue-900 cursor-pointer"
            />
            <span className="font-medium">
              Include Exhibit Cross-Reference Index at end of printed &amp; exported document
            </span>
          </label>
          <span className="text-slate-500 tabular-nums">
            {citedFooterEntries.length}{' '}
            {citedFooterEntries.length === 1 ? 'exhibit' : 'exhibits'} cross-referenced across{' '}
            {paragraphs.length} {paragraphs.length === 1 ? 'paragraph' : 'paragraphs'}
          </span>
        </div>
      </section>

      {/* Uniform Evidence Act Admissibility Auditor */}
      <section
        aria-labelledby="admissibility-audit-heading"
        className="bg-white border border-slate-200 rounded-md p-5 space-y-4 no-print"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 id="admissibility-audit-heading" className="text-sm font-semibold text-slate-900">
              Evidence Act Admissibility Auditor ({jur.evidenceAct})
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {admissibilityFindings.length === 0
                ? 'No hearsay, unqualified opinion, or argumentative phrasing detected across your paragraphs.'
                : `${admissibilityFindings.length} potential objection ${
                    admissibilityFindings.length === 1 ? 'risk' : 'risks'
                  } flagged (${highAdmissibilityCount} high priority: Hearsay s 59 / Opinion s 76 / Foundation).`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAdmissibilityAuditOpen((v) => !v)}
            className="px-3.5 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            {admissibilityAuditOpen
              ? 'Hide Audit Details'
              : admissibilityFindings.length > 0
                ? `Review ${admissibilityFindings.length} Flagged ${admissibilityFindings.length === 1 ? 'Risk' : 'Risks'}`
                : 'View Audit Rules'}
          </button>
        </div>

        {admissibilityAuditOpen && (
          <div className="border-t border-slate-200 pt-4 space-y-3">
            {admissibilityFindings.length === 0 ? (
              <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2.5">
                All current paragraphs read as first-person factual evidence without common hearsay, lay legal conclusion, or emotive triggers. Always double-check that dates and exhibit codes match your Court Book.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {admissibilityFindings.map((finding) => (
                  <li
                    key={finding.id}
                    className={`border rounded-md p-3.5 space-y-1.5 text-xs ${
                      finding.severity === 'High'
                        ? 'bg-red-50/50 border-red-200'
                        : 'bg-amber-50/60 border-amber-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        Paragraph {finding.paragraphNumber} · {finding.kind}
                      </span>
                      <span
                        className={`font-mono font-semibold ${
                          finding.severity === 'High' ? 'text-red-800' : 'text-amber-800'
                        }`}
                      >
                        {finding.severity} Risk · Trigger: &ldquo;{finding.matchedPhrase}&rdquo;
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{finding.explanation}</p>
                    <p className="text-slate-900">
                      <strong className="font-semibold text-blue-900">Factual rewrite tip:</strong>{' '}
                      {finding.rewriteTip}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Main Split: Paragraph Workbench (Left 7 cols) + Live Court Document Preview (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start print-stack">
        <div className="lg:col-span-7 space-y-5 no-print">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-slate-900">
                Numbered Factual Paragraphs
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {uncitedExhibits.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDraftFromUncitedExhibits}
                    title="Deterministically draft chronological first-person paragraphs for every Evidence Ledger exhibit not yet cited in this Affidavit"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-900 bg-white hover:bg-blue-50 border border-blue-900/30 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Draft from Uncited Exhibits ({uncitedExhibits.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onAddParagraph()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Blank Paragraph</span>
                </button>
              </div>
            </div>

            {draftNotice && (
              <div
                role="status"
                className="flex items-start justify-between gap-3 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2.5 text-xs text-emerald-900"
              >
                <span>{draftNotice}</span>
                <button
                  type="button"
                  onClick={() => setDraftNotice(null)}
                  aria-label="Dismiss draft notice"
                  className="text-emerald-800 hover:text-emerald-950 shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium mr-1">Insert compliant template:</span>
              {AFFIDAVIT_PARAGRAPH_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    onAddParagraph({
                      heading: tpl.heading,
                      body: tpl.body,
                    })
                  }
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 hover:border-slate-300 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  + {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {paragraphs.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-md p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-900">No affidavit paragraphs drafted yet</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Start with Paragraph 1 introducing your role in the proceedings, then state each
                chronological event in a separate numbered paragraph.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onAddParagraph()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Draft Paragraph 1</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAddParagraph({
                      heading: AFFIDAVIT_PARAGRAPH_TEMPLATES[0].heading,
                      body: AFFIDAVIT_PARAGRAPH_TEMPLATES[0].body,
                    })
                  }
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
                >
                  Use Role &amp; Knowledge Template
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {paragraphs.map((para, idx) => {
                const findings = analyzeAffidavitParagraph(para.body, availableCodes);
                const refValidations = validateExhibitReferences(para.body, exhibits);
                const paraWordCount = countWordsInText(para.body);
                const isLongParagraph = paraWordCount > LONG_PARAGRAPH_WORD_THRESHOLD;
                const selectedCode =
                  selectedRefByPara[para.id] ?? exhibits[0]?.exhibitCode.toUpperCase() ?? '';
                const customInput = customRefByPara[para.id] || '';
                const refError = refErrorByPara[para.id] || '';

                return (
                  <article
                    key={para.id}
                    id={`affidavit-para-${para.id}`}
                    className="bg-white border border-slate-200 rounded-md p-5 space-y-4 scroll-mt-24"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                        <span className="font-mono text-sm font-semibold text-blue-900 tabular-nums shrink-0">
                          Para {idx + 1}.
                        </span>
                        <input
                          type="text"
                          value={para.heading}
                          onChange={(e) =>
                            onUpdateParagraph(para.id, { heading: e.target.value })
                          }
                          placeholder="Optional topic heading (e.g. Signing of Agreement)"
                          aria-label={`Heading for paragraph ${idx + 1}`}
                          className="flex-1 text-sm font-medium text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-900 focus:outline-none py-0.5 placeholder:text-slate-400"
                        />
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          title={
                            isLongParagraph
                              ? 'Paragraph exceeds 150 words — consider splitting into two shorter numbered paragraphs for clarity'
                              : undefined
                          }
                          className={`font-mono text-[11px] tabular-nums pr-1 ${
                            isLongParagraph ? 'text-amber-700 font-medium' : 'text-slate-400'
                          }`}
                        >
                          {paraWordCount} {paraWordCount === 1 ? 'word' : 'words'}
                        </span>
                        <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onMoveParagraph(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move paragraph ${idx + 1} up`}
                          className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowUp className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveParagraph(idx, 1)}
                          disabled={idx === paragraphs.length - 1}
                          aria-label={`Move paragraph ${idx + 1} down`}
                          className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowDown className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteParagraph(para.id)}
                          aria-label={`Delete paragraph ${idx + 1}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                        </div>
                      </div>
                    </div>

                    <textarea
                      ref={(el) => {
                        textareaRefs.current[para.id] = el;
                      }}
                      rows={4}
                      value={para.body}
                      onChange={(e) => onUpdateParagraph(para.id, { body: e.target.value })}
                      placeholder="Write in first person using direct dates and facts you personally saw, heard, or sent..."
                      aria-label={`Body text for paragraph ${idx + 1}`}
                      className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50/60 border border-slate-200 rounded-md leading-relaxed focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                    />

                    {/* Evidence Ledger Exhibit Linker & Inline Reference Inserter */}
                    {(() => {
                      const linkedCodes = getParagraphLinkedExhibits(para);
                      const inlineCodeSet = new Set(extractExhibitReferences(para.body));
                      const isLinkerOpen = openLinkerParaId === para.id;

                      return (
                        <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-3">
                          {/* Linked Exhibits Header & Multi-Select Trigger */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                              <Link2 className="w-3.5 h-3.5 text-blue-900 shrink-0" aria-hidden="true" />
                              <span>
                                Linked Evidence Exhibits ({linkedCodes.length})
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setOpenLinkerParaId((prev) =>
                                  prev === para.id ? null : para.id
                                )
                              }
                              aria-expanded={isLinkerOpen}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-900 bg-white hover:bg-blue-50 border border-slate-300 rounded transition-colors whitespace-nowrap cursor-pointer"
                            >
                              {isLinkerOpen ? (
                                <>
                                  <X className="w-3 h-3" aria-hidden="true" />
                                  <span>Done Linking</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3 h-3" aria-hidden="true" />
                                  <span>Link Exhibits from Ledger</span>
                                </>
                              )}
                            </button>
                          </div>

                          {/* Active Linked Exhibits Summary List */}
                          {linkedCodes.length > 0 ? (
                            <ul className="divide-y divide-slate-200/80 border border-slate-200 rounded bg-white">
                              {linkedCodes.map((code) => {
                                const ex = exhibitByCode.get(code);
                                const pageRange = pageRangeByCode.get(code);
                                const isCitedInBody = inlineCodeSet.has(code);
                                return (
                                  <li
                                    key={code}
                                    className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                                  >
                                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0 flex-1">
                                      <span
                                        className={`font-mono font-semibold shrink-0 ${
                                          ex ? 'text-blue-900' : 'text-red-700'
                                        }`}
                                      >
                                        {ex ? ex.exhibitCode : code}
                                      </span>
                                      <span
                                        className={`truncate ${
                                          ex ? 'text-slate-800' : 'text-red-700'
                                        }`}
                                      >
                                        {ex ? ex.title : 'Exhibit removed from Evidence Ledger'}
                                      </span>
                                      {pageRange && (
                                        <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                                          · Book {pageRange}
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                      {ex && !isCitedInBody && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            insertTextAtCursor(
                                              para,
                                              `[See Exhibit ${ex.exhibitCode}]`,
                                              ex.exhibitCode
                                            )
                                          }
                                          className="text-[11px] font-medium text-blue-900 hover:text-blue-950 underline underline-offset-2 cursor-pointer whitespace-nowrap"
                                        >
                                          Cite in text
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleToggleLinkedExhibit(para, code)}
                                        aria-label={`Unlink exhibit ${code} from paragraph ${idx + 1}`}
                                        className="p-0.5 text-slate-400 hover:text-red-700 rounded cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                                      </button>
                                    </div>
                                  </li>
                                );
                              })}
                            </ul>
                          ) : (
                            <p className="text-[11px] text-slate-500">
                              No exhibits linked to Paragraph {idx + 1} yet. Link exhibits from your
                              Evidence Ledger to populate the printed Cross-Reference Index.
                            </p>
                          )}

                          {/* Expandable Multi-Exhibit Ledger Checklist */}
                          {isLinkerOpen && (
                            <div className="bg-white border border-slate-200 rounded-md p-3 space-y-2">
                              <p className="text-[11px] font-semibold text-slate-600">
                                Select all Evidence Ledger exhibits relied upon in Paragraph {idx + 1}:
                              </p>
                              {sortedExhibits.length === 0 ? (
                                <p className="text-xs text-slate-500">
                                  No exhibits indexed yet. Add exhibits in the Evidence Ledger tab
                                  first.
                                </p>
                              ) : (
                                <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto pr-1">
                                  {sortedExhibits.map((ex) => {
                                    const norm = ex.exhibitCode.toUpperCase();
                                    const checked = linkedCodes.includes(norm);
                                    const range = pageRangeByCode.get(norm);
                                    return (
                                      <label
                                        key={ex.id}
                                        className={`flex items-start gap-2.5 px-2.5 py-2 rounded border transition-colors cursor-pointer select-none ${
                                          checked
                                            ? 'border-blue-900/40 bg-blue-50/40'
                                            : 'border-slate-200 hover:border-slate-300 bg-white'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() =>
                                            handleToggleLinkedExhibit(para, ex.exhibitCode)
                                          }
                                          className="mt-0.5 rounded border-slate-300 text-blue-900 focus:ring-blue-900 cursor-pointer shrink-0"
                                        />
                                        <span className="text-xs leading-snug min-w-0">
                                          <span className="font-mono font-semibold text-blue-900 mr-1.5">
                                            {ex.exhibitCode}
                                          </span>
                                          <span className="text-slate-800">{ex.title}</span>
                                          <span className="block text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                                            {formatAustralianDate(ex.date)}
                                            {range ? ` · Book ${range}` : ''} · {ex.category}
                                          </span>
                                        </span>
                                      </label>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Quick Inline Citation Inserter */}
                          <div className="pt-2.5 border-t border-slate-200 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-slate-600">
                                Insert Inline Citation at Cursor
                              </span>
                              <span className="text-[11px] text-slate-500">
                                Automatically links and validates against Evidence Ledger
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                              <select
                                aria-label={`Select exhibit from ledger for paragraph ${idx + 1}`}
                                value={selectedCode}
                                onChange={(e) => {
                                  setSelectedRefByPara((prev) => ({
                                    ...prev,
                                    [para.id]: e.target.value,
                                  }));
                                  setCustomRefByPara((prev) => ({ ...prev, [para.id]: '' }));
                                  setRefErrorByPara((prev) => ({ ...prev, [para.id]: '' }));
                                }}
                                disabled={exhibits.length === 0}
                                className="sm:col-span-5 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                              >
                                {exhibits.length === 0 ? (
                                  <option value="">No exhibits indexed in ledger</option>
                                ) : (
                                  exhibits.map((ex) => (
                                    <option key={ex.id} value={ex.exhibitCode.toUpperCase()}>
                                      {ex.exhibitCode} — {ex.title}
                                    </option>
                                  ))
                                )}
                              </select>

                              <input
                                type="text"
                                value={customInput}
                                onChange={(e) => {
                                  setCustomRefByPara((prev) => ({
                                    ...prev,
                                    [para.id]: e.target.value,
                                  }));
                                  setRefErrorByPara((prev) => ({ ...prev, [para.id]: '' }));
                                }}
                                placeholder="Or type ID (e.g. EX-01)"
                                aria-label={`Or type Exhibit ID to validate for paragraph ${idx + 1}`}
                                className="sm:col-span-3 px-2.5 py-1.5 text-xs font-mono uppercase bg-white border border-slate-300 rounded-md text-slate-900 placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                              />

                              <div className="sm:col-span-4 flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleInsertExhibitReference(para)}
                                  className="flex-1 px-2.5 py-1.5 text-xs font-medium text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                                  title="Insert [See Exhibit ID] at cursor position"
                                >
                                  Insert Ref
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAppendAnnexureClause(para)}
                                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                                  title="Insert formal 'Annexed hereto and marked...' clause"
                                >
                                  + Annexure
                                </button>
                              </div>
                            </div>

                            {refError && (
                              <p role="alert" className="text-xs font-medium text-red-700 flex items-center gap-1.5">
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>{refError}</span>
                              </p>
                            )}

                            {/* Live Detected Inline Exhibit Reference Verification Summary */}
                            {refValidations.length > 0 && (
                              <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                                <span className="text-slate-500">Cited in text:</span>
                                {refValidations.map((ref) => (
                                  <span
                                    key={ref.code}
                                    className={`inline-flex items-center gap-1 font-mono ${
                                      ref.exists ? 'text-emerald-800' : 'text-red-700 font-medium'
                                    }`}
                                  >
                                    {ref.exists ? (
                                      <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    ) : (
                                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    )}
                                    <span>{ref.code}</span>
                                    <span className="font-sans text-[11px]">
                                      {ref.exists ? '(Verified)' : '(Not in Ledger)'}
                                    </span>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Deterministic Evidence Hygiene Review */}
                    {findings.length > 0 && (
                      <div className="bg-amber-50/70 border border-amber-200 rounded-md p-3.5 space-y-2.5">
                        {findings.map((finding, fIdx) => (
                          <div key={fIdx} className="space-y-0.5 text-xs">
                            <p className="font-semibold text-amber-900">
                              {finding.severity === 'caution' ? 'Admissibility Caution' : 'Drafting Review'} ·{' '}
                              <span className="font-mono font-medium">{finding.ruleRef}</span>
                            </p>
                            <p className="text-slate-800">{finding.message}</p>
                            <p className="text-slate-600">{finding.suggestion}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Formal Court-Style Affidavit Preview */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-md p-7 space-y-6 lg:sticky lg:top-24 print-affidavit-document">
          <div className="border-b border-slate-900 pb-4 space-y-1.5 print-affidavit-header">
            <div className="flex items-baseline justify-between gap-2 no-print">
              <p className="text-xs font-mono text-slate-500 uppercase tracking-wider">
                Court-Style Preview
              </p>
              <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                {totalWords.toLocaleString()} words · {benchReadingTime} read
              </p>
            </div>
            <p className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              {profile.courtTier}
            </p>
            <p className="text-xs text-slate-600 font-mono">
              Registry: {profile.registryLocation || '[Insert Registry]'} · File:{' '}
              {profile.fileNumber || '[Pending]'}
            </p>
            <p className="text-xs font-semibold text-slate-900 pt-1">
              {profile.caseTitle || '[Applicant] v. [Respondent]'}
            </p>
          </div>

          <div className="space-y-4 font-serif text-sm text-slate-900 leading-relaxed print-affidavit-body">
            <p className="font-sans text-xs font-semibold uppercase tracking-wider text-slate-700">
              Affidavit of {profile.litigantName || '[Full Legal Name]'}
            </p>

            <p>
              I, <strong>{profile.litigantName || '[Full Legal Name]'}</strong>, of{' '}
              {profile.litigantAddress || '[Residential Address]'},{' '}
              {profile.litigantOccupation || '[Occupation]'},{' '}
              {profile.oathType === 'Affirmed'
                ? 'solemnly and sincerely declare and affirm'
                : 'make oath and say'}{' '}
              as follows:
            </p>

            <ol className="space-y-3.5 list-none print-affidavit-list">
              {paragraphs.map((p, idx) => {
                const explicitLinked = getParagraphLinkedExhibits(p);
                const inlineRefs = new Set(extractExhibitReferences(p.body));
                const extraLinked = explicitLinked.filter((c) => !inlineRefs.has(c));

                return (
                  <li
                    key={p.id}
                    className="grid grid-cols-[1.75rem_1fr] gap-2 print-affidavit-paragraph"
                  >
                    <span className="font-mono text-xs text-slate-600 pt-0.5 tabular-nums">
                      {idx + 1}.
                    </span>
                    <span>
                      {p.heading && (
                        <strong className="block font-sans text-xs uppercase tracking-wide text-slate-700 mb-0.5">
                          {p.heading}
                        </strong>
                      )}
                      {p.body || <em className="text-slate-400">Draft text pending...</em>}
                      {extraLinked.length > 0 && (
                        <span className="block font-mono text-[11px] text-slate-600 mt-1">
                          [Linked Evidence: {extraLinked.join(', ')}]
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Human-Authorship & Generative AI Non-Use Compliance Certificate */}
          {includeAiCompliance && (
            <div className="bg-slate-50 border border-blue-900/40 rounded-sm p-3.5 space-y-1 text-xs text-slate-800 print-affidavit-ai-cert">
              <p className="font-sans text-[10px] font-bold uppercase tracking-wider text-blue-900">
                {aiPracticeRule.certificateHeading}
              </p>
              <p className="font-mono text-[10px] text-slate-500">{aiPracticeRule.citation}</p>
              <p className="font-serif text-xs leading-relaxed text-slate-900 pt-0.5">
                {aiPracticeRule.certificateStatement}
              </p>
            </div>
          )}

          {/* Jurat Execution Block */}
          <div className="border-t border-slate-300 pt-4 space-y-2 text-xs text-slate-700 font-mono print-affidavit-jurat">
            <p className="font-semibold text-slate-900 uppercase">
              {profile.oathType} at ________________________
            </p>
            <p>Date: ____ / ____ / 20____</p>
            <p className="pt-2">Deponent Signature: _______________________</p>
            <p className="pt-2">Witness (JP / Solicitor): _________________</p>
            <p className="text-[11px] font-sans text-slate-500 pt-1">
              Do not sign until physically in the presence of an authorised Australian witness
              (Justice of the Peace or Legal Practitioner).
            </p>
          </div>

          {/* Exhibit Cross-Reference Index & Formal Citation Footer */}
          {includeCitationFooter && (
            <div
              aria-labelledby="formal-citation-footer-heading"
              className="border-t-2 border-slate-900 pt-4 space-y-3 print-affidavit-citation-footer"
            >
              <div className="flex items-baseline justify-between gap-2">
                <div className="space-y-0.5">
                  <h3
                    id="formal-citation-footer-heading"
                    className="font-sans text-[11px] font-bold uppercase tracking-wider text-slate-900"
                  >
                    Exhibit Cross-Reference Index
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Linked &amp; cited exhibits mapped to Affidavit paragraphs and Court Book pages
                  </p>
                </div>

                {citedFooterEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCopyFooter}
                    className="no-print inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedFooter ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        <span>Copy Index</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {citedFooterEntries.length === 0 ? (
                <p className="text-xs italic text-slate-500 no-print">
                  No exhibits linked or cited yet. Use &ldquo;Link Exhibits from Ledger&rdquo; on
                  any paragraph to build your printed Cross-Reference Index automatically.
                </p>
              ) : (
                <div className="overflow-x-auto border-t border-slate-300">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-300 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-2 pr-2 whitespace-nowrap">Exhibit</th>
                        <th className="py-2 pr-2">Description &amp; Court Book</th>
                        <th className="py-2 text-right whitespace-nowrap">Paragraph(s)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {citedFooterEntries.map((entry) => (
                        <tr key={entry.code} className="align-top">
                          <td
                            className={`py-2.5 pr-2 font-mono font-semibold whitespace-nowrap tabular-nums ${
                              entry.missingFromLedger ? 'text-red-700' : 'text-blue-900'
                            }`}
                          >
                            {entry.code}
                          </td>
                          <td className="py-2.5 pr-2 space-y-0.5 min-w-0">
                            <p
                              className={`font-medium leading-snug ${
                                entry.missingFromLedger ? 'text-red-800' : 'text-slate-900'
                              }`}
                            >
                              {entry.title}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                              {entry.dateFormatted}
                              {entry.courtBookRange ? ` · Book ${entry.courtBookRange}` : ''}
                            </p>
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                            {/* Screen: clickable jump-to-paragraph links */}
                            <span className="no-print inline-flex flex-wrap justify-end gap-1">
                              {entry.paragraphNumbers.map((num, nIdx) => (
                                <span key={num}>
                                  <button
                                    type="button"
                                    onClick={() => handleJumpToParagraph(num)}
                                    className="text-blue-900 hover:text-blue-950 underline underline-offset-2 cursor-pointer"
                                  >
                                    Para {num}
                                  </button>
                                  {nIdx < entry.paragraphNumbers.length - 1 ? ', ' : ''}
                                </span>
                              ))}
                            </span>
                            {/* Print: crisp plain monospace reference */}
                            <span className="hidden print:inline text-slate-900 font-medium">
                              {formatParagraphCitationList(entry.paragraphNumbers)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
