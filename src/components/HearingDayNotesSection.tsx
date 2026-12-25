import { FormEvent, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Check, CheckSquare, Copy, Download, FileText, Plus, Trash2 } from 'lucide-react';
import { formatAustralianDate } from '../data/australianLegalData';
import {
  CaseProfile,
  ChecklistItem,
  EvidenceExhibit,
  ExhibitTenderStatus,
  HearingDayNote,
  HearingNoteKind,
} from '../types/legal';

interface HearingDayNotesSectionProps {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  notes: HearingDayNote[];
  onAddNote: (note: Omit<HearingDayNote, 'id'>) => void;
  onUpdateNote: (id: string, patch: Partial<Omit<HearingDayNote, 'id'>>) => void;
  onDeleteNote: (id: string) => void;
  onConvertToChecklist: (note: HearingDayNote, stage: ChecklistItem['stage']) => void;
}

function sanitizePdf(value: string): string {
  return value
    .replace(/\u2014/g, '--')
    .replace(/\u2013/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ');
}

const NOTE_KINDS: HearingNoteKind[] = [
  'Bench Direction',
  'Opposing Admission',
  'Ruling / Order',
  'Exhibit Tendered',
  'General Note',
];

const TENDER_STATUSES: ExhibitTenderStatus[] = [
  'Admitted',
  'Marked for Identification (MFI)',
  'Objected / Deferred',
  'Not Yet Tendered',
];

function currentTimeStamp(): string {
  return new Date().toLocaleTimeString('en-AU', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function HearingDayNotesSection({
  profile,
  exhibits,
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onConvertToChecklist,
}: HearingDayNotesSectionProps) {
  const [kind, setKind] = useState<HearingNoteKind>('Bench Direction');
  const [text, setText] = useState('');
  const [linkedExhibitCode, setLinkedExhibitCode] = useState('');
  const [courtMarking, setCourtMarking] = useState('');
  const [tenderStatus, setTenderStatus] = useState<ExhibitTenderStatus>('Admitted');
  const [copied, setCopied] = useState(false);

  const tenderedCount = notes.filter((n) => n.kind === 'Exhibit Tendered').length;
  const directionsCount = notes.filter(
    (n) => n.kind === 'Bench Direction' || n.kind === 'Ruling / Order'
  ).length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() && kind !== 'Exhibit Tendered') return;
    const summaryText =
      text.trim() ||
      (linkedExhibitCode
        ? `Tendered ${linkedExhibitCode}${courtMarking ? ` as ${courtMarking}` : ''}`
        : '');
    if (!summaryText) return;

    onAddNote({
      timestamp: currentTimeStamp(),
      kind,
      text: summaryText,
      linkedExhibitCode: linkedExhibitCode || undefined,
      courtMarking: courtMarking.trim() || undefined,
      tenderStatus: kind === 'Exhibit Tendered' ? tenderStatus : undefined,
      convertedToChecklist: false,
    });
    setText('');
    setLinkedExhibitCode('');
    setCourtMarking('');
  };

  const buildNotesExport = () => {
    const lines: string[] = [
      '================================================================================',
      'HEARING-DAY NOTES, DIRECTIONS & EXHIBIT TENDER LOG',
      '================================================================================',
      `Matter:  ${profile.caseTitle || 'Untitled Matter'} (${profile.fileNumber || 'File No. Pending'})`,
      `Forum:   ${profile.courtTier} (${profile.jurisdiction})`,
      `Date:    ${profile.hearingDate ? formatAustralianDate(profile.hearingDate) : formatAustralianDate(new Date().toISOString().slice(0, 10))}`,
      '',
    ];
    if (notes.length === 0) {
      lines.push('No hearing-day notes recorded.');
    } else {
      notes.forEach((n, idx) => {
        const exPart = n.linkedExhibitCode
          ? ` | Ledger: ${n.linkedExhibitCode}${n.courtMarking ? ` -> Court Marking: ${n.courtMarking}` : ''}${
              n.tenderStatus ? ` [${n.tenderStatus}]` : ''
            }`
          : '';
        lines.push(`${idx + 1}. [${n.timestamp}] (${n.kind})${exPart}`, `   ${n.text}`, '');
      });
    }
    lines.push('================================================================================');
    return lines.join('\n');
  };

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(buildNotesExport()).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([buildNotesExport()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hearing-day-notes-${(profile.fileNumber || 'matter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const marginL = 20;
    const marginR = 18;
    const contentW = 210 - marginL - marginR;
    const hearingDateStr = profile.hearingDate
      ? formatAustralianDate(profile.hearingDate)
      : formatAustralianDate(new Date().toISOString().slice(0, 10));
    let y = 20;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 58, 138);
    doc.text(
      sanitizePdf(`${profile.courtTier.toUpperCase()}  |  ${profile.jurisdiction}`),
      marginL,
      y
    );
    y += 7;

    doc.setFont('times', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text('HEARING ATTENDANCE NOTE & EXHIBIT TENDER RECORD', marginL, y);
    y += 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(
      sanitizePdf(
        `Matter: ${profile.caseTitle || 'Untitled Matter'}  |  File No: ${profile.fileNumber || 'Pending'}  |  Date: ${hearingDateStr}`
      ),
      marginL,
      y
    );
    y += 4;
    doc.setDrawColor(30, 58, 138);
    doc.setLineWidth(0.5);
    doc.line(marginL, y, 210 - marginR, y);
    y += 8;

    const tenderNotes = notes.filter((n) => n.kind === 'Exhibit Tendered');
    if (tenderNotes.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 58, 138);
      doc.text('PART A — OFFICIAL COURT EXHIBIT & MFI TENDER RECORD', marginL, y);
      y += 5.5;

      tenderNotes.forEach((tn) => {
        const line = `[${tn.timestamp}]  Ledger: ${tn.linkedExhibitCode || 'Unlinked'}  ->  Court Marking: ${
          tn.courtMarking || 'Pending'
        }  (${tn.tenderStatus || 'Recorded'}) -- ${tn.text}`;
        const wrapped = doc.splitTextToSize(sanitizePdf(line), contentW - 4);
        if (y + wrapped.length * 4.5 > 272) {
          doc.addPage();
          y = 22;
        }
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        doc.text(wrapped, marginL + 2, y);
        y += wrapped.length * 4.5 + 2;
      });
      y += 4;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 58, 138);
    doc.text('PART B — CHRONOLOGICAL BENCH DIRECTIONS, RULINGS & NOTES', marginL, y);
    y += 6;

    if (notes.length === 0) {
      doc.setFont('times', 'italic');
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text('No hearing-day notes logged yet.', marginL, y);
    } else {
      notes.forEach((n, idx) => {
        const header = `${idx + 1}. [${n.timestamp}]  ${n.kind.toUpperCase()}${
          n.linkedExhibitCode ? `  |  ${n.linkedExhibitCode}` : ''
        }${n.courtMarking ? ` -> ${n.courtMarking}` : ''}${
          n.tenderStatus ? ` [${n.tenderStatus}]` : ''
        }`;
        const bodyLines = doc.splitTextToSize(sanitizePdf(n.text), contentW - 4);
        if (y + 8 + bodyLines.length * 4.8 > 272) {
          doc.addPage();
          y = 22;
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(51, 65, 85);
        doc.text(sanitizePdf(header), marginL, y);
        y += 4.5;
        doc.setFont('times', 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(15, 23, 42);
        doc.text(bodyLines, marginL + 3, y);
        y += bodyLines.length * 4.8 + 4;
      });
    }

    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(203, 213, 225);
      doc.line(marginL, 281, 210 - marginR, 281);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        sanitizePdf(`Hearing Attendance Note | ${profile.fileNumber || 'Matter'}`),
        marginL,
        286
      );
      doc.text(`Page ${i} of ${totalPages}`, 210 - marginR, 286, { align: 'right' });
    }

    const slug = (profile.fileNumber || profile.caseTitle || 'matter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40);
    doc.save(`hearing-attendance-note-${slug || 'matter'}.pdf`);
  };

  return (
    <section
      id="hearing-day-notes"
      aria-labelledby="hearing-notes-heading"
      className="bg-white border border-slate-200 rounded-md p-6 space-y-5 scroll-mt-24 print-section-break"
    >
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 id="hearing-notes-heading" className="text-xl font-semibold text-slate-900">
            In-Court Notes, Directions &amp; Exhibit Tender Log
          </h2>
          <p className="text-xs text-slate-500 tabular-nums">
            Log timestamped Bench directions, opposing admissions, and official Court Exhibit / MFI
            numbers during your mention or hearing · {notes.length} entries ({directionsCount}{' '}
            directions · {tenderedCount} tenders)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Log</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Log (.txt)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Attendance Note (.pdf)</span>
          </button>
        </div>
      </div>

      {/* Quick Entry Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3 no-print"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-3 space-y-1">
            <label htmlFor="hn-kind" className="block text-xs font-medium text-slate-700">
              Entry Type
            </label>
            <select
              id="hn-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as HearingNoteKind)}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            >
              {NOTE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3 space-y-1">
            <label htmlFor="hn-exhibit" className="block text-xs font-medium text-slate-700">
              Ledger Exhibit (Optional)
            </label>
            <select
              id="hn-exhibit"
              value={linkedExhibitCode}
              onChange={(e) => setLinkedExhibitCode(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            >
              <option value="">None</option>
              {exhibits.map((ex) => (
                <option key={ex.id} value={ex.exhibitCode}>
                  {ex.exhibitCode} — {ex.title}
                </option>
              ))}
            </select>
          </div>

          {kind === 'Exhibit Tendered' && (
            <>
              <div className="sm:col-span-3 space-y-1">
                <label htmlFor="hn-marking" className="block text-xs font-medium text-slate-700">
                  Official Court Marking
                </label>
                <input
                  id="hn-marking"
                  type="text"
                  value={courtMarking}
                  onChange={(e) => setCourtMarking(e.target.value)}
                  placeholder="e.g., Exhibit A or MFI 1"
                  className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <label htmlFor="hn-tender" className="block text-xs font-medium text-slate-700">
                  Tender Ruling
                </label>
                <select
                  id="hn-tender"
                  value={tenderStatus}
                  onChange={(e) => setTenderStatus(e.target.value as ExhibitTenderStatus)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                >
                  {TENDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              kind === 'Bench Direction'
                ? 'e.g., Member directed Applicant to file reply submissions by 4pm Friday...'
                : kind === 'Opposing Admission'
                  ? 'e.g., Respondent admitted receiving the repair email on 14 Jan 2026...'
                  : 'Record exact wording of direction, ruling, or tender note...'
            }
            className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Log Entry</span>
          </button>
        </div>
      </form>

      {/* Notes Timeline */}
      {notes.length === 0 ? (
        <p className="text-xs text-slate-500 py-4 text-center border border-slate-200 rounded-md">
          No hearing-day notes logged yet. During your mention or hearing, use this log to capture
          timetable directions and track official Court Exhibit / MFI markings.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 border border-slate-200 rounded-md">
          {notes.map((note) => (
            <li
              key={note.id}
              className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                  <span className="font-mono font-semibold text-slate-700">{note.timestamp}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-blue-900">{note.kind}</span>
                  {note.linkedExhibitCode && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-700">
                        Ledger {note.linkedExhibitCode}
                        {note.courtMarking ? ` → ${note.courtMarking}` : ''}
                      </span>
                    </>
                  )}
                  {note.tenderStatus && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          note.tenderStatus === 'Admitted'
                            ? 'text-emerald-700 font-medium'
                            : 'text-amber-800 font-medium'
                        }
                      >
                        {note.tenderStatus}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-sm text-slate-900 leading-relaxed">{note.text}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0 no-print">
                {(note.kind === 'Bench Direction' || note.kind === 'Ruling / Order') &&
                  (note.convertedToChecklist ? (
                    <span className="text-xs text-emerald-700 font-medium whitespace-nowrap">
                      Added to Checklist
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onConvertToChecklist(note, 'Hearing Day');
                        onUpdateNote(note.id, { convertedToChecklist: true });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
                    >
                      <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add to Checklist</span>
                    </button>
                  ))}

                <button
                  type="button"
                  onClick={() => onDeleteNote(note.id)}
                  aria-label="Delete hearing note"
                  className="p-1.5 text-slate-400 hover:text-red-700 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
