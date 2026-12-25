import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileText,
  MessageSquare,
  Search,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  CaseProfile,
  EvidenceCategory,
  EvidenceExhibit,
} from '../types/legal';
import {
  generateFormattedThreadPdfBytes,
  parseMessageThread,
} from '../utils/messageThreadParser';

interface MessageThreadFormatterModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile?: CaseProfile;
  nextExhibitCode: string;
  onCreateAndSealExhibit: (
    exhibit: Omit<EvidenceExhibit, 'id'>,
    pdfFile: File
  ) => Promise<void>;
}

const SAMPLE_WHATSAPP_SNIPPET = `[14/01/2026, 9:12:04 am] Alex Taylor: Hi Sam, water is leaking through the main bedroom ceiling again after last night's rain. I have placed two buckets under the plasterboard.
[14/01/2026, 9:47:18 am] Sam Jordan (Property Manager): Thanks Alex, I will pass this on to the landlord later this week.
[21/01/2026, 2:05:33 pm] Alex Taylor: It has now been 7 days with no plumber attending. Mould is visible along the cornice and the carpet is saturated. Please treat this as an urgent repair notice.`;

export function MessageThreadFormatterModal({
  isOpen,
  onClose,
  profile,
  nextExhibitCode,
  onCreateAndSealExhibit,
}: MessageThreadFormatterModalProps) {
  const [rawText, setRawText] = useState('');
  const [sourceFileName, setSourceFileName] = useState('');
  const [keywordFilter, setKeywordFilter] = useState('');
  const [exhibitCode, setExhibitCode] = useState(nextExhibitCode);
  const [exhibitTitle, setExhibitTitle] = useState('');
  const [exhibitDate, setExhibitDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<EvidenceCategory>('Correspondence');
  const [factProved, setFactProved] = useState('');
  const [isSealing, setIsSealing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync suggested next exhibit code when modal opens fresh with empty inputs
  const effectiveCode = exhibitCode.trim() || nextExhibitCode;

  const parsed = useMemo(
    () => parseMessageThread(rawText, sourceFileName || undefined),
    [rawText, sourceFileName]
  );

  const filteredMessages = useMemo(() => {
    const q = keywordFilter.trim().toLowerCase();
    if (!q) return parsed.messages;
    return parsed.messages.filter(
      (m) =>
        m.body.toLowerCase().includes(q) ||
        m.sender.toLowerCase().includes(q) ||
        m.timestamp.toLowerCase().includes(q)
    );
  }, [parsed.messages, keywordFilter]);

  if (!isOpen) return null;

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setSuccessMsg(null);
    setSourceFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setRawText(content);
      const previewParsed = parseMessageThread(content, file.name);
      if (!exhibitTitle.trim()) {
        if (previewParsed.subject) {
          setExhibitTitle(`Email: ${previewParsed.subject}`.slice(0, 80));
        } else if (previewParsed.format === 'whatsapp') {
          const names = previewParsed.participants.slice(0, 2).join(' & ');
          setExhibitTitle(names ? `WhatsApp Messages (${names})` : 'WhatsApp Message Thread');
        } else {
          setExhibitTitle(`Electronic Messages (${file.name.replace(/\.[^.]+$/, '')})`.slice(0, 80));
        }
      }
      if (previewParsed.earliestDateIso) {
        setExhibitDate(previewParsed.earliestDateIso);
      }
    };
    reader.onerror = () => {
      setError('Could not read the selected file. Ensure it is a plain .txt or .eml file.');
    };
    reader.readAsText(file);
  };

  const handleLoadExample = () => {
    setError(null);
    setSuccessMsg(null);
    setSourceFileName('whatsapp-export-sample.txt');
    setRawText(SAMPLE_WHATSAPP_SNIPPET);
    setExhibitCode(nextExhibitCode);
    setExhibitTitle('WhatsApp Urgent Repair Notices (Alex Taylor & Property Manager)');
    setExhibitDate('2026-01-14');
    setFactProved(
      'Establishes written notice of ceiling water leak on 14 Jan 2026 and continuing failure to dispatch a plumber after 7 days.'
    );
  };

  const buildPdfFile = async (): Promise<{
    file: File;
    pageCount: number;
    messageCount: number;
  }> => {
    const title = exhibitTitle.trim() || parsed.subject || 'Electronic Communication Extract';
    const partiesLine =
      profile?.litigantName || profile?.opposingParty
        ? `${profile?.litigantName || 'Applicant'} v ${profile?.opposingParty || 'Respondent'}`
        : undefined;

    const result = await generateFormattedThreadPdfBytes({
      exhibitCode: effectiveCode,
      exhibitTitle: title,
      caseNumber: profile?.fileNumber,
      partiesLine,
      courtName: profile?.courtTier?.split('(')[0].trim(),
      sourceFileName: sourceFileName || undefined,
      parsed,
      filteredMessages,
      keywordFilter: keywordFilter.trim() || undefined,
    });

    const bytesCopy = new Uint8Array(result.pdfBytes.byteLength);
    bytesCopy.set(result.pdfBytes);
    const file = new File([bytesCopy.buffer], result.fileName, {
      type: 'application/pdf',
    });

    return {
      file,
      pageCount: result.pageCount,
      messageCount: result.messageCount,
    };
  };

  const handleDownloadOnly = async () => {
    if (filteredMessages.length === 0) {
      setError('No messages to format. Paste messages or upload a WhatsApp .txt or .eml file first.');
      return;
    }
    setError(null);
    setIsSealing(true);
    try {
      const { file, pageCount, messageCount } = await buildPdfFile();
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(url);
      setSuccessMsg(
        `Downloaded ${file.name} (${messageCount} messages across ${pageCount} court-ready A4 ${
          pageCount === 1 ? 'page' : 'pages'
        }).`
      );
    } catch {
      setError('Unable to generate the formatted PDF in this browser.');
    } finally {
      setIsSealing(false);
    }
  };

  const handleSealToVault = async () => {
    if (filteredMessages.length === 0) {
      setError('No messages to format. Paste messages or upload a WhatsApp .txt or .eml file first.');
      return;
    }
    const title = exhibitTitle.trim() || parsed.subject || 'Electronic Communication Extract';
    setError(null);
    setIsSealing(true);
    try {
      const { file, pageCount, messageCount } = await buildPdfFile();
      const dateToUse = exhibitDate || parsed.earliestDateIso || new Date().toISOString().slice(0, 10);
      const defaultFact =
        factProved.trim() ||
        `Chronological ${parsed.formatLabel} extract (${messageCount} messages${
          parsed.participants.length ? ` involving ${parsed.participants.slice(0, 3).join(', ')}` : ''
        }).`;

      await onCreateAndSealExhibit(
        {
          exhibitCode: effectiveCode,
          date: dateToUse,
          title,
          category,
          factProved: defaultFact,
          admissibility: 'Electronic Record',
          pageCount,
          verified: true,
        },
        file
      );

      setRawText('');
      setSourceFileName('');
      setKeywordFilter('');
      setExhibitTitle('');
      setFactProved('');
      onClose();
    } catch {
      setError('Failed to seal the formatted PDF into the local Evidence Vault.');
    } finally {
      setIsSealing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="msg-formatter-title"
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4 no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-md w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-900" aria-hidden="true" />
              <h2 id="msg-formatter-title" className="text-base font-semibold text-slate-900">
                SMS, WhatsApp &amp; Email Exhibit Formatter (100% Local)
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Convert raw WhatsApp <code>.txt</code> exports, <code>.eml</code> emails, or pasted SMS
              threads into a numbered, paginated A4 exhibit PDF and seal it directly into your local
              SHA-256 Evidence Vault.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close message formatter"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-slate-50 p-6 space-y-5">
          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-md px-4 py-2.5"
            >
              {error}
            </p>
          )}
          {successMsg && (
            <p
              role="status"
              className="text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-4 py-2.5 flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{successMsg}</span>
            </p>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Column: Input & Exhibit Details */}
            <div className="lg:col-span-6 space-y-4">
              <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800 uppercase tracking-wide">
                    1. Import File or Paste Messages
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".txt,.eml,.log,text/plain,message/rfc822"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Upload .txt / .eml</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadExample}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      Load Example
                    </button>
                  </div>
                </div>

                {sourceFileName && (
                  <p className="text-[11px] font-mono text-slate-500">
                    Loaded source: <strong className="text-slate-800">{sourceFileName}</strong>
                  </p>
                )}

                <textarea
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  rows={8}
                  placeholder={
                    'Paste WhatsApp export lines, SMS transcript, or raw .eml email text here...\n\nExample:\n[14/01/2026, 9:12 am] Alex: Roof leak reported\n[14/01/2026, 9:47 am] Agent: Received, will advise.'
                  }
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                />
              </div>

              <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
                <span className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                  2. Exhibit Metadata for Court Book
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Exhibit Code
                    </label>
                    <input
                      type="text"
                      value={exhibitCode}
                      onChange={(e) => setExhibitCode(e.target.value)}
                      placeholder={nextExhibitCode}
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Exhibit Date
                    </label>
                    <input
                      type="date"
                      value={exhibitDate}
                      onChange={(e) => setExhibitDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as EvidenceCategory)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                    >
                      <option value="Correspondence">Correspondence</option>
                      <option value="Statutory Notice">Statutory Notice</option>
                      <option value="Contract / Lease">Contract / Lease</option>
                      <option value="Financial Record">Financial Record</option>
                      <option value="Witness Record">Witness Record</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Exhibit Title
                  </label>
                  <input
                    type="text"
                    value={exhibitTitle}
                    onChange={(e) => setExhibitTitle(e.target.value)}
                    placeholder="e.g. WhatsApp Messages Between Applicant and Property Manager"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Fact Proved (Relevance to Claim/Defence)
                  </label>
                  <input
                    type="text"
                    value={factProved}
                    onChange={(e) => setFactProved(e.target.value)}
                    placeholder="e.g. Proves respondent had written notice of the defect and acknowledged liability."
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Live Parsed Court Transcript Preview */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-md flex flex-col min-h-[380px] max-h-[540px]">
              <div className="px-4 py-3 border-b border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold text-slate-900">
                      3. Parsed Transcript Preview
                    </span>
                    <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {parsed.formatLabel} · {filteredMessages.length} of {parsed.messages.length}{' '}
                      {parsed.messages.length === 1 ? 'message' : 'messages'}
                    </p>
                  </div>
                  {parsed.participants.length > 0 && (
                    <span className="text-[11px] text-slate-600 truncate max-w-[220px]">
                      Parties: {parsed.participants.slice(0, 3).join(', ')}
                    </span>
                  )}
                </div>

                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={keywordFilter}
                    onChange={(e) => setKeywordFilter(e.target.value)}
                    placeholder="Filter messages by keyword, sender, or date before sealing..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-slate-50/60">
                {filteredMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500 space-y-2">
                    <FileText className="w-6 h-6 text-slate-400" aria-hidden="true" />
                    <p className="text-xs font-medium text-slate-700">
                      {rawText.trim()
                        ? 'No messages match your current keyword filter.'
                        : 'Upload a WhatsApp .txt export, .eml email, or paste SMS messages on the left.'}
                    </p>
                    <p className="text-[11px] text-slate-500 max-w-xs">
                      Court Buddy numbers each entry (#001, #002…), preserves timestamps, strips
                      corrupted emoji characters cleanly, and paginates to A4 PDF locally.
                    </p>
                  </div>
                ) : (
                  filteredMessages.map((msg, idx) => (
                    <div
                      key={`${msg.index}-${idx}`}
                      className="bg-white border border-slate-200 rounded p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-semibold text-blue-900 tabular-nums shrink-0">
                            #{String(idx + 1).padStart(3, '0')}
                          </span>
                          <span className="font-semibold text-slate-900 truncate">
                            {msg.sender}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-500 shrink-0 tabular-nums">
                          {msg.timestamp}
                        </span>
                      </div>
                      <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                        {msg.body}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {parsed.warnings.length > 0 && rawText.trim() && (
                <div className="px-4 py-2 border-t border-amber-200 bg-amber-50 text-[11px] text-amber-900">
                  {parsed.warnings[0]}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Processed 100% offline in your browser · Automatically computes SHA-256 fingerprint on
            seal.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSealing || filteredMessages.length === 0}
              onClick={() => void handleDownloadOnly()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer disabled:opacity-40 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download PDF Only</span>
            </button>
            <button
              type="button"
              disabled={isSealing || filteredMessages.length === 0}
              onClick={() => void handleSealToVault()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer disabled:opacity-40 whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                {isSealing ? 'Sealing PDF...' : 'Create Exhibit & Seal PDF to Vault'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
