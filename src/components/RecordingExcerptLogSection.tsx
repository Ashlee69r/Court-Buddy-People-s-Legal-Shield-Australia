import { FormEvent, useState } from 'react';
import { jsPDF } from 'jspdf';
import { AlertTriangle, Check, Copy, FileText, Plus, Trash2 } from 'lucide-react';
import { formatAustralianDate } from '../data/australianLegalData';
import { SURVEILLANCE_RECORDING_RULES } from '../data/australianLegalReference';
import {
  CaseProfile,
  EvidenceExhibit,
  RecordingExcerptEntry,
} from '../types/legal';

interface RecordingExcerptLogSectionProps {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  entries: RecordingExcerptEntry[];
  onAddEntry: (entry: Omit<RecordingExcerptEntry, 'id'>) => void;
  onDeleteEntry: (id: string) => void;
}

function sanitizePdf(value: string): string {
  return value
    .replace(/\u2014/g, '--')
    .replace(/\u2013/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ');
}

export function RecordingExcerptLogSection({
  profile,
  exhibits,
  entries,
  onAddEntry,
  onDeleteEntry,
}: RecordingExcerptLogSectionProps) {
  const [sourceTitle, setSourceTitle] = useState('');
  const [recordedDate, setRecordedDate] = useState(new Date().toISOString().slice(0, 10));
  const [timestampRange, setTimestampRange] = useState('00:00 – 00:45');
  const [speaker, setSpeaker] = useState('');
  const [transcriptQuote, setTranscriptQuote] = useState('');
  const [linkedExhibitCode, setLinkedExhibitCode] = useState('');
  const [allPartiesConsented, setAllPartiesConsented] = useState(false);
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);

  const rule = SURVEILLANCE_RECORDING_RULES[profile.jurisdiction];
  const isStrictConsentState = rule.consentModel === 'All-Party Consent (Strict)';
  const unconsentedCount = entries.filter((e) => !e.allPartiesConsented).length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!sourceTitle.trim() || !transcriptQuote.trim()) return;
    onAddEntry({
      sourceTitle: sourceTitle.trim(),
      recordedDate,
      timestampRange: timestampRange.trim() || '00:00',
      speaker: speaker.trim() || 'Speaker',
      transcriptQuote: transcriptQuote.trim(),
      linkedExhibitCode: linkedExhibitCode || undefined,
      allPartiesConsented,
      notes: notes.trim(),
    });
    setSourceTitle('');
    setSpeaker('');
    setTranscriptQuote('');
    setNotes('');
  };

  const handleCopySchedule = () => {
    const lines = [
      'AUDIO / VIDEO TRANSCRIPT EXCERPT SCHEDULE',
      `${profile.courtTier} (${profile.jurisdiction}) | File No: ${profile.fileNumber || 'Pending'}`,
      `Governing Recording Law: ${rule.statute}`,
      '--------------------------------------------------------------------------------',
      ...entries.map(
        (e, i) =>
          `${i + 1}. [${formatAustralianDate(e.recordedDate)} | ${e.timestampRange}] ${e.sourceTitle}${
            e.linkedExhibitCode ? ` (${e.linkedExhibitCode})` : ''
          }\n   Speaker: ${e.speaker} | Consent: ${
            e.allPartiesConsented
              ? 'All parties consented'
              : 'Recorded without all-party consent (check lawful interest / Potter [2026] HCA 25 / s 138)'
          }\n   Verbatim Excerpt: "${e.transcriptQuote}"${e.notes ? `\n   Note: ${e.notes}` : ''}`
      ),
    ];
    if (navigator.clipboard) {
      navigator.clipboard.writeText(lines.join('\n')).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSchedulePdf = () => {
    if (entries.length === 0) return;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const marginL = 20;
    const marginR = 18;
    const contentW = 210 - marginL - marginR;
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
    doc.text('AUDIO / VIDEO TRANSCRIPT EXCERPT SCHEDULE', marginL, y);
    y += 5.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(
      sanitizePdf(
        `Matter: ${profile.caseTitle || 'Proceedings'}  |  File No: ${profile.fileNumber || 'Pending'}`
      ),
      marginL,
      y
    );
    y += 4.5;
    doc.text(sanitizePdf(`Governing Surveillance Law: ${rule.statute} (${rule.consentModel})`), marginL, y);
    y += 3.5;
    doc.setDrawColor(30, 58, 138);
    doc.setLineWidth(0.5);
    doc.line(marginL, y, 210 - marginR, y);
    y += 8;

    entries.forEach((entry, idx) => {
      const headerText = `${idx + 1}. ${entry.sourceTitle}${
        entry.linkedExhibitCode ? `  [${entry.linkedExhibitCode}]` : ''
      }`;
      const metaText = `${formatAustralianDate(entry.recordedDate)}  |  Timestamp: ${
        entry.timestampRange
      }  |  Speaker: ${entry.speaker}  |  ${
        entry.allPartiesConsented
          ? 'Consented / Open'
          : isStrictConsentState
            ? 'Unconsented -- Address Lawful Interest / s 138'
            : 'One-Party Participant Recording'
      }`;
      const quoteLines = doc.splitTextToSize(sanitizePdf(`"${entry.transcriptQuote}"`), contentW - 8);
      const noteLines = entry.notes
        ? doc.splitTextToSize(sanitizePdf(`Custody / Context Note: ${entry.notes}`), contentW - 8)
        : [];
      const blockHeight = 14 + quoteLines.length * 4.8 + (noteLines.length > 0 ? noteLines.length * 4.2 + 3 : 0);

      if (y + blockHeight > 268) {
        doc.addPage();
        y = 22;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(sanitizePdf(headerText), marginL, y);
      y += 4.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(sanitizePdf(metaText), marginL, y);
      y += 4.5;

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      const boxH = quoteLines.length * 4.8 + 5;
      doc.rect(marginL, y, contentW, boxH, 'FD');
      doc.setFont('times', 'italic');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(quoteLines, marginL + 4, y + 5.2);
      y += boxH + 3;

      if (noteLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(71, 85, 105);
        doc.text(noteLines, marginL + 2, y);
        y += noteLines.length * 4.2 + 2;
      }
      y += 3;
    });

    if (y > 250) {
      doc.addPage();
      y = 24;
    }
    doc.setDrawColor(203, 213, 225);
    doc.line(marginL, y, 210 - marginR, y);
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text('DEPONENT ACCURACY & CUSTODY CERTIFICATION (ANNEXURE USE)', marginL, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    const certLines = doc.splitTextToSize(
      sanitizePdf(
        `I, ${profile.litigantName || '[Full Name]'}, confirm that the excerpts above were transcribed verbatim from original unedited audio/video recordings held in my custody, and that the source files are available for inspection by the Court and opposing party.`
      ),
      contentW
    );
    doc.text(certLines, marginL, y);
    y += certLines.length * 4.2 + 7;
    doc.text('Signed: _______________________________     Date: ____ / ____ / 20____', marginL, y);

    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(203, 213, 225);
      doc.line(marginL, 281, 210 - marginR, 281);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        sanitizePdf(`Transcript Excerpt Schedule | ${profile.fileNumber || 'Matter'}`),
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
    doc.save(`transcript-excerpt-schedule-${slug || 'matter'}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Audio, Video &amp; Transcript Excerpt Log
          </h2>
          <p className="text-xs text-slate-500">
            Log exact timestamps and verbatim quotes from calls, inspections, or voicemails with
            automatic Australian state-by-state <em>Surveillance Devices Act</em> cautions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={handleCopySchedule}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-md whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied Transcript Schedule</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Excerpt Schedule</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadSchedulePdf}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 disabled:opacity-40 rounded-md whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Schedule (.pdf)</span>
          </button>
        </div>
      </div>

      {/* Jurisdiction-Specific Surveillance Devices Act Warning Banner */}
      <div
        className={`rounded-md border p-4 space-y-2.5 ${
          isStrictConsentState
            ? 'bg-amber-50/70 border-amber-300 text-amber-950'
            : 'bg-blue-50/60 border-blue-200 text-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold inline-flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {rule.jurisdiction} Recording Law: {rule.consentModel}
            </span>
          </p>
          <span className="font-mono text-[11px] font-semibold">{rule.statute}</span>
        </div>
        <p className="text-xs leading-relaxed">{rule.summary}</p>
        <p className="text-xs leading-relaxed opacity-90">{rule.lawfulInterestException}</p>
        <div className="text-[11px] leading-relaxed pt-2 border-t border-current/15 space-y-1">
          <p>
            <strong>Lawful Interests Test (Potter [2026] HCA 25):</strong> The High Court confirmed
            that &ldquo;protection of lawful interests&rdquo; extends beyond commercial disputes to
            personal safety, bodily autonomy, and serious legal rights—however, recording merely for
            convenience or routine litigation advantage does <strong>not</strong> satisfy the
            exception.
          </p>
          <p>
            <strong>Improperly Obtained Evidence (Uniform Evidence Act s 138):</strong> Even if an
            unconsented recording breaches a Surveillance Act, a court weighs five core s 138(3)
            factors—probative value, importance to the case, nature of the proceeding, gravity of
            the impropriety (deliberate vs reckless), and whether lawful alternatives existed.
          </p>
          <p className="font-medium pt-0.5">Courtroom Guidance: {rule.courtroomTip}</p>
        </div>
      </div>

      {/* Add Excerpt Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50/70 border border-slate-200 rounded-md p-4 space-y-3.5 no-print"
      >
        <p className="text-xs font-semibold text-slate-800">Log Timestamped Media Excerpt</p>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Recording File / Source <span className="text-red-700">*</span>
            </label>
            <input
              type="text"
              required
              value={sourceTitle}
              onChange={(e) => setSourceTitle(e.target.value)}
              placeholder="e.g., Voicemail from Property Manager / Walkthrough Video"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Date</label>
            <input
              type="date"
              value={recordedDate}
              onChange={(e) => setRecordedDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Timestamp
            </label>
            <input
              type="text"
              value={timestampRange}
              onChange={(e) => setTimestampRange(e.target.value)}
              placeholder="01:12 – 01:48"
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Speaker</label>
            <input
              type="text"
              value={speaker}
              onChange={(e) => setSpeaker(e.target.value)}
              placeholder="e.g., J. Doe (Respondent)"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Verbatim Transcript Quote / Visual Event <span className="text-red-700">*</span>
          </label>
          <textarea
            rows={2}
            required
            value={transcriptQuote}
            onChange={(e) => setTranscriptQuote(e.target.value)}
            placeholder='Type the exact words spoken or visible event, e.g., "We knew about the roof leak in January..."'
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-4">
            <select
              value={linkedExhibitCode}
              onChange={(e) => setLinkedExhibitCode(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            >
              <option value="">Link Exhibit (optional)</option>
              {exhibits.map((ex) => (
                <option key={ex.id} value={ex.exhibitCode}>
                  {ex.exhibitCode} — {ex.title}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-5">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Device used / lawful interest note (optional)"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Log Excerpt</span>
            </button>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={allPartiesConsented}
            onChange={(e) => setAllPartiesConsented(e.target.checked)}
            className="rounded border-slate-300 text-blue-900"
          />
          <span>
            All parties expressly consented (or voicemail / public space / own-property video with no
            private conversation)
          </span>
        </label>
      </form>

      {/* Excerpts Table */}
      {entries.length === 0 ? (
        <div className="border border-slate-200 rounded-md p-8 text-center text-xs text-slate-500">
          No audio or video transcript excerpts logged yet. Most Australian courts require a typed
          transcript quoting exact timestamps rather than playing long unedited recordings.
        </div>
      ) : (
        <div className="space-y-2.5">
          {unconsentedCount > 0 && isStrictConsentState && (
            <p className="text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2">
              {unconsentedCount} logged {unconsentedCount === 1 ? 'excerpt is' : 'excerpts are'}{' '}
              marked without all-party consent in {profile.jurisdiction}. Obtain legal advice before
              tendering covert recordings in court.
            </p>
          )}

          {entries.map((entry) => (
            <div
              key={entry.id}
              className="border border-slate-200 rounded-md p-4 bg-white space-y-2"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {entry.sourceTitle}
                    {entry.linkedExhibitCode && (
                      <span className="ml-2 font-mono text-xs text-blue-900">
                        · {entry.linkedExhibitCode}
                      </span>
                    )}
                  </p>
                  <p className="text-xs font-mono text-slate-500 tabular-nums">
                    {formatAustralianDate(entry.recordedDate)} · {entry.timestampRange} · Speaker:{' '}
                    {entry.speaker}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-semibold ${
                      entry.allPartiesConsented
                        ? 'text-emerald-800'
                        : isStrictConsentState
                          ? 'text-amber-800'
                          : 'text-slate-600'
                    }`}
                  >
                    {entry.allPartiesConsented
                      ? 'Consented / Open'
                      : isStrictConsentState
                        ? 'Check SDA Consent'
                        : 'One-Party Recording'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label="Delete recording excerpt"
                    className="p-1 text-slate-400 hover:text-red-700 cursor-pointer no-print"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <blockquote className="text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded px-3 py-2 leading-relaxed">
                &ldquo;{entry.transcriptQuote}&rdquo;
              </blockquote>

              {entry.notes && <p className="text-[11px] text-slate-500">{entry.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
