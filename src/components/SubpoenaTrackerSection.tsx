import { FormEvent, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import { AlertTriangle, Check, Copy, FileText, Pencil, Plus, Send, Trash2, X } from 'lucide-react';
import {
  calculateDaysUntil,
  formatAustralianDate,
} from '../data/australianLegalData';
import {
  CaseProfile,
  EvidenceExhibit,
  ServiceFilingEntry,
  SubpoenaKind,
  SubpoenaRecord,
  SubpoenaStatus,
  WitnessRecord,
} from '../types/legal';

interface SubpoenaTrackerSectionProps {
  profile?: CaseProfile;
  exhibits: EvidenceExhibit[];
  witnesses: WitnessRecord[];
  subpoenas: SubpoenaRecord[];
  onAddSubpoena: (record: Omit<SubpoenaRecord, 'id'>) => void;
  onUpdateSubpoena: (id: string, patch: Partial<Omit<SubpoenaRecord, 'id'>>) => void;
  onDeleteSubpoena: (id: string) => void;
  onLogServiceEvent?: (entry: Omit<ServiceFilingEntry, 'id'>) => void;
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

const SUBPOENA_KINDS: SubpoenaKind[] = [
  'Subpoena to Produce',
  'Subpoena to Attend & Give Evidence',
  'Subpoena to Attend & Produce',
];

const SUBPOENA_STATUSES: SubpoenaStatus[] = [
  'Preparation',
  'Issued by Registry',
  'Served',
  'Produced / Complied',
];

export function SubpoenaTrackerSection({
  profile,
  exhibits,
  witnesses,
  subpoenas,
  onAddSubpoena,
  onUpdateSubpoena,
  onDeleteSubpoena,
  onLogServiceEvent,
}: SubpoenaTrackerSectionProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [kind, setKind] = useState<SubpoenaKind>('Subpoena to Produce');
  const [addressee, setAddressee] = useState('');
  const [scheduleSummary, setScheduleSummary] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [lastServiceDate, setLastServiceDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [conductMoneyAmount, setConductMoneyAmount] = useState(30);
  const [notes, setNotes] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loggedServiceId, setLoggedServiceId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    kind: SubpoenaKind;
    addressee: string;
    scheduleSummary: string;
    conductMoneyAmount: number;
    notes: string;
  } | null>(null);

  const handleCopyFormalSchedule = (sub: SubpoenaRecord) => {
    const lines = [
      `SUBPOENA SCHEDULE — ${sub.kind.toUpperCase()}`,
      profile?.courtTier ? `Court / Tribunal: ${profile.courtTier}` : '',
      profile?.fileNumber ? `File Number: ${profile.fileNumber}` : '',
      profile?.caseTitle ? `Matter: ${profile.caseTitle}` : '',
      `Addressee: ${sub.addressee}`,
      sub.lastServiceDate ? `Last Date for Service: ${formatAustralianDate(sub.lastServiceDate)}` : '',
      sub.returnDate ? `Return / Production Date: ${formatAustralianDate(sub.returnDate)}` : '',
      `Conduct Money: $${sub.conductMoneyAmount.toFixed(2)} AUD`,
      '',
      'SCHEDULE OF DOCUMENTS / EVIDENCE SOUGHT:',
      sub.scheduleSummary,
    ].filter(Boolean);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(lines.join('\n')).catch(() => {});
    }
    setCopiedId(sub.id);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === sub.id ? null : curr));
    }, 1800);
  };

  const handleDownloadSubpoenaCoverPdf = (sub: SubpoenaRecord) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const marginL = 22;
    const marginR = 20;
    const contentW = 210 - marginL - marginR;
    const today = formatAustralianDate(new Date().toISOString().slice(0, 10));
    const forum = profile?.courtTier || 'Court / Tribunal';
    let y = 22;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 58, 138);
    doc.text(
      sanitizePdf(`${(profile?.jurisdiction || 'AU').toUpperCase()}  |  ${forum.toUpperCase()}`),
      marginL,
      y
    );
    y += 7;

    doc.setFont('times', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text('SUBPOENA SERVICE COVER LETTER & CONDUCT MONEY NOTICE', marginL, y);
    y += 4;
    doc.setDrawColor(30, 58, 138);
    doc.setLineWidth(0.5);
    doc.line(marginL, y, 210 - marginR, y);
    y += 8;

    const meta: Array<[string, string]> = [
      ['Date:', today],
      ['To:', sub.addressee],
      ['From:', `${profile?.litigantName || '[Your Full Name]'} (${profile?.litigantRole || 'Issuing Party'})`],
      ['Matter:', `${profile?.caseTitle || 'Proceedings'} | File No: ${profile?.fileNumber || '[File No.]'}`],
      ['Subpoena Type:', sub.kind],
      ['Return Date:', sub.returnDate ? formatAustralianDate(sub.returnDate) : '[Insert Return Date]'],
      ['Conduct Money:', `$${sub.conductMoneyAmount.toFixed(2)} AUD (${sub.conductMoneyPaid ? 'Tendered / Enclosed' : 'To Be Enclosed with Service'})`],
    ];
    meta.forEach(([k, v]) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      doc.text(k, marginL, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      const wrapped = doc.splitTextToSize(sanitizePdf(v), contentW - 34);
      doc.text(wrapped, marginL + 34, y);
      y += Math.max(5.3, wrapped.length * 4.4);
    });

    y += 5;
    const writePara = (text: string, bold = false) => {
      doc.setFont('times', bold ? 'bold' : 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      const lines = doc.splitTextToSize(sanitizePdf(text), contentW);
      if (y + lines.length * 5 > 272) {
        doc.addPage();
        y = 22;
      }
      doc.text(lines, marginL, y);
      y += lines.length * 5 + 3.5;
    };

    writePara(`Dear ${sub.addressee},`);
    writePara(
      `Please find enclosed a sealed ${sub.kind} issued by the Registry of ${forum} in the above proceedings${
        sub.lastServiceDate ? ` (last date for service: ${formatAustralianDate(sub.lastServiceDate)})` : ''
      }, together with conduct money in the amount of $${sub.conductMoneyAmount.toFixed(2)} AUD.`
    );

    if (sub.kind !== 'Subpoena to Attend & Give Evidence') {
      writePara(
        'IMPORTANT — PRODUCTION DIRECTLY TO THE REGISTRY: Please deliver or upload copies of the scheduled documents directly to the Court/Tribunal Registry (quoting the File Number and Return Date) on or before the Return Date, rather than sending them directly to me. Producing directly to the Registry ensures proper Court custody and protects confidentiality/objection rights.'
      );
    }

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    const schedLines = doc.splitTextToSize(sanitizePdf(sub.scheduleSummary), contentW - 8);
    const boxH = schedLines.length * 4.8 + 10;
    if (y + boxH > 265) {
      doc.addPage();
      y = 22;
    }
    doc.rect(marginL, y, contentW, boxH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 58, 138);
    doc.text('SUMMARY OF SCHEDULED DOCUMENTS / EVIDENCE SOUGHT', marginL + 4, y + 6);
    doc.setFont('times', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(schedLines, marginL + 4, y + 11.5);
    y += boxH + 6;

    writePara(
      'Reasonable Compliance Costs & Confidentiality: Under Australian Court Rules, a non-party addressee who incurs reasonable loss or expense in complying with a subpoena may seek reimbursement or contact the issuing party before the return date to narrow the scope. All produced material is subject to the Harman implied undertaking (Hearne v Street (2008) 235 CLR 125) and may only be used for these court proceedings.'
    );
    writePara('Yours faithfully,');
    y += 5;
    writePara(profile?.litigantName || '[Your Full Name]', true);

    doc.setDrawColor(203, 213, 225);
    doc.line(marginL, 281, 210 - marginR, 281);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdf(`Subpoena Cover Letter | ${profile?.fileNumber || 'Matter'}`),
      marginL,
      286
    );
    doc.text('Page 1 of 1', 210 - marginR, 286, { align: 'right' });

    const slug = sub.addressee
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 36);
    doc.save(`subpoena-cover-letter-${slug || 'addressee'}.pdf`);
  };

  const handleLogSubpoenaService = (sub: SubpoenaRecord) => {
    if (!onLogServiceEvent) return;
    onLogServiceEvent({
      documentName: `${sub.kind} (${sub.addressee})`,
      action: 'Served on Opposing Party',
      date: new Date().toISOString().slice(0, 10),
      method: 'Registered / Express Post',
      recipientOrRegistry: sub.addressee,
      receiptOrRef: '',
      proofHeld: false,
      notes: `Subpoena served${sub.conductMoneyAmount > 0 ? ` with $${sub.conductMoneyAmount.toFixed(2)} conduct money` : ''}${sub.returnDate ? `; return date ${formatAustralianDate(sub.returnDate)}` : ''}.`,
    });
    if (sub.status === 'Preparation' || sub.status === 'Issued by Registry') {
      onUpdateSubpoena(sub.id, { status: 'Served' });
    }
    setLoggedServiceId(sub.id);
    window.setTimeout(() => {
      setLoggedServiceId((curr) => (curr === sub.id ? null : curr));
    }, 2400);
  };

  const startEditSubpoena = (sub: SubpoenaRecord) => {
    setEditingId(sub.id);
    setEditDraft({
      kind: sub.kind,
      addressee: sub.addressee,
      scheduleSummary: sub.scheduleSummary,
      conductMoneyAmount: sub.conductMoneyAmount,
      notes: sub.notes,
    });
  };

  const saveEditSubpoena = (id: string) => {
    if (!editDraft || !editDraft.addressee.trim() || !editDraft.scheduleSummary.trim()) return;
    onUpdateSubpoena(id, {
      kind: editDraft.kind,
      addressee: editDraft.addressee.trim(),
      scheduleSummary: editDraft.scheduleSummary.trim(),
      conductMoneyAmount: Math.max(0, Number(editDraft.conductMoneyAmount) || 0),
      notes: editDraft.notes.trim(),
    });
    setEditingId(null);
    setEditDraft(null);
  };

  // Auto-detect untracked exhibits marked "Needs Subpoena" and witnesses marked "Subpoena / Summons Required"
  const trackedExhibitIds = useMemo(
    () =>
      new Set(
        subpoenas
          .filter((s) => s.sourceType === 'exhibit' && s.sourceId)
          .map((s) => s.sourceId as string)
      ),
    [subpoenas]
  );

  const trackedWitnessIds = useMemo(
    () =>
      new Set(
        subpoenas
          .filter((s) => s.sourceType === 'witness' && s.sourceId)
          .map((s) => s.sourceId as string)
      ),
    [subpoenas]
  );

  const pendingExhibitCandidates = useMemo(
    () =>
      exhibits.filter(
        (ex) => ex.admissibility === 'Needs Subpoena' && !trackedExhibitIds.has(ex.id)
      ),
    [exhibits, trackedExhibitIds]
  );

  const pendingWitnessCandidates = useMemo(
    () =>
      witnesses.filter(
        (w) =>
          w.attendanceStatus === 'Subpoena / Summons Required' &&
          !trackedWitnessIds.has(w.id)
      ),
    [witnesses, trackedWitnessIds]
  );

  const handlePromoteExhibit = (ex: EvidenceExhibit) => {
    onAddSubpoena({
      sourceType: 'exhibit',
      sourceId: ex.id,
      kind: 'Subpoena to Produce',
      addressee: `Records Custodian (${ex.title})`,
      scheduleSummary: `[${ex.exhibitCode}] ${ex.title} — ${ex.factProved}`,
      issueDate: '',
      lastServiceDate: '',
      returnDate: '',
      conductMoneyAmount: 30,
      conductMoneyPaid: false,
      status: 'Preparation',
      notes: 'Auto-imported from Evidence Ledger (marked Needs Subpoena).',
    });
  };

  const handlePromoteWitness = (w: WitnessRecord) => {
    onAddSubpoena({
      sourceType: 'witness',
      sourceId: w.id,
      kind:
        w.category === 'Official / Records Custodian'
          ? 'Subpoena to Produce'
          : 'Subpoena to Attend & Give Evidence',
      addressee: w.addressOrOrg ? `${w.fullName} — ${w.addressOrOrg}` : w.fullName,
      scheduleSummary: w.testimonyRelevance,
      issueDate: '',
      lastServiceDate: '',
      returnDate: '',
      conductMoneyAmount: 30,
      conductMoneyPaid: false,
      status: 'Preparation',
      notes: 'Auto-imported from Witness Roster (marked Subpoena / Summons Required).',
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!addressee.trim() || !scheduleSummary.trim()) return;
    onAddSubpoena({
      sourceType: 'custom',
      kind,
      addressee: addressee.trim(),
      scheduleSummary: scheduleSummary.trim(),
      issueDate,
      lastServiceDate,
      returnDate,
      conductMoneyAmount: Math.max(0, Number(conductMoneyAmount) || 0),
      conductMoneyPaid: false,
      status: issueDate ? 'Issued by Registry' : 'Preparation',
      notes: notes.trim(),
    });
    setAddressee('');
    setScheduleSummary('');
    setIssueDate('');
    setLastServiceDate('');
    setReturnDate('');
    setNotes('');
    setShowAddForm(false);
  };

  const compliedCount = subpoenas.filter((s) => s.status === 'Produced / Complied').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Subpoena &amp; Document Request Tracker
          </h2>
          <p className="text-xs text-slate-500">
            Automatically surfaces exhibits marked <em>Needs Subpoena</em> and witnesses requiring a
            summons so you can track Registry issue dates, conduct money, and return-date deadlines.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums no-print shrink-0">
          <span className="text-slate-600">
            Complied:{' '}
            <strong className="font-mono text-slate-900">
              {compliedCount}/{subpoenas.length}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showAddForm ? 'Close Form' : 'New Subpoena'}</span>
          </button>
        </div>
      </div>

      {/* Harman Implied Undertaking Statutory Safeguard */}
      <div className="px-4 py-3 bg-amber-50/70 border border-amber-200 rounded-md flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed">
        <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong>Harman Implied Undertaking (Hearne v Street (2008) 235 CLR 125):</strong>{' '}
          Documents produced under subpoena may <strong>only</strong> be used for this court
          proceeding. Sharing subpoenaed records with third parties, employers, regulators, or on
          social media without express Court leave is a contempt of court.
        </p>
      </div>

      {/* Auto-Detected Candidates from Evidence Ledger & Witness Roster */}
      {(pendingExhibitCandidates.length > 0 || pendingWitnessCandidates.length > 0) && (
        <div className="bg-amber-50/75 border border-amber-200 rounded-md p-4 space-y-3 no-print">
          <p className="text-xs font-semibold text-amber-950 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
            <span>
              {pendingExhibitCandidates.length + pendingWitnessCandidates.length} untracked subpoena{' '}
              {pendingExhibitCandidates.length + pendingWitnessCandidates.length === 1
                ? 'item detected'
                : 'items detected'}{' '}
              in your case file
            </span>
          </p>
          <ul className="space-y-2 text-xs">
            {pendingExhibitCandidates.map((ex) => (
              <li
                key={ex.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white border border-amber-200 rounded px-3 py-2"
              >
                <span className="text-slate-800">
                  <strong className="font-mono text-blue-900">{ex.exhibitCode}</strong> · {ex.title}{' '}
                  <span className="text-slate-500">(Evidence Ledger: Needs Subpoena)</span>
                </span>
                <button
                  type="button"
                  onClick={() => handlePromoteExhibit(ex)}
                  className="self-start sm:self-auto px-2.5 py-1 text-[11px] font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded cursor-pointer whitespace-nowrap"
                >
                  + Track Subpoena
                </button>
              </li>
            ))}
            {pendingWitnessCandidates.map((w) => (
              <li
                key={w.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white border border-amber-200 rounded px-3 py-2"
              >
                <span className="text-slate-800">
                  <strong>{w.fullName}</strong> · {w.relationshipOrRole}{' '}
                  <span className="text-slate-500">(Witness Roster: Summons Required)</span>
                </span>
                <button
                  type="button"
                  onClick={() => handlePromoteWitness(w)}
                  className="self-start sm:self-auto px-2.5 py-1 text-[11px] font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded cursor-pointer whitespace-nowrap"
                >
                  + Track Summons
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Standalone New Subpoena Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-50/70 border border-slate-200 rounded-md p-4 space-y-3.5 no-print"
        >
          <p className="text-xs font-semibold text-slate-800">Add Subpoena / Summons Record</p>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <label htmlFor="sub-kind" className="block text-[11px] font-medium text-slate-600 mb-1">
                Subpoena Type
              </label>
              <select
                id="sub-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as SubpoenaKind)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
              >
                {SUBPOENA_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-8">
              <label htmlFor="sub-addr" className="block text-[11px] font-medium text-slate-600 mb-1">
                Addressee / Proper Officer <span className="text-red-700">*</span>
              </label>
              <input
                id="sub-addr"
                type="text"
                required
                value={addressee}
                onChange={(e) => setAddressee(e.target.value)}
                placeholder="e.g., Proper Officer, ABC Strata Management Pty Ltd"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="sm:col-span-12">
              <label htmlFor="sub-sched" className="block text-[11px] font-medium text-slate-600 mb-1">
                Schedule of Documents / Testimony Sought <span className="text-red-700">*</span>
              </label>
              <textarea
                id="sub-sched"
                rows={2}
                required
                value={scheduleSummary}
                onChange={(e) => setScheduleSummary(e.target.value)}
                placeholder="Specify narrow date ranges and exact records sought to avoid objection for oppression..."
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="sub-issue" className="block text-[11px] font-medium text-slate-600 mb-1">
                Registry Issue Date
              </label>
              <input
                id="sub-issue"
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="sub-last" className="block text-[11px] font-medium text-slate-600 mb-1">
                Last Date for Service
              </label>
              <input
                id="sub-last"
                type="date"
                value={lastServiceDate}
                onChange={(e) => setLastServiceDate(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="sub-ret" className="block text-[11px] font-medium text-slate-600 mb-1">
                Return / Production Date
              </label>
              <input
                id="sub-ret"
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="sub-cm" className="block text-[11px] font-medium text-slate-600 mb-1">
                Conduct Money ($ AUD)
              </label>
              <input
                id="sub-cm"
                type="number"
                min={0}
                value={conductMoneyAmount}
                onChange={(e) => setConductMoneyAmount(Math.max(0, Number(e.target.value)))}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div className="sm:col-span-12">
              <label htmlFor="sub-notes" className="block text-[11px] font-medium text-slate-600 mb-1">
                Service &amp; Access Notes (optional)
              </label>
              <input
                id="sub-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Request Registry photocopy access order after return date"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
            >
              Save Subpoena Record
            </button>
          </div>
        </form>
      )}

      {/* Tracked Subpoenas List */}
      {subpoenas.length === 0 ? (
        <div className="border border-dashed border-slate-300 rounded-md p-8 text-center space-y-1.5">
          <p className="text-sm font-semibold text-slate-900">No subpoenas currently tracked</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Mark any exhibit as <em>Needs Subpoena</em> or any witness as{' '}
            <em>Subpoena / Summons Required</em>, or click <strong>New Subpoena</strong> above to
            track issue, service, conduct money, and return dates.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {subpoenas.map((sub) => {
            const daysToReturn = calculateDaysUntil(sub.returnDate);
            const returnUrgency =
              daysToReturn === null
                ? 'Not set'
                : daysToReturn < 0
                  ? `${Math.abs(daysToReturn)}d elapsed`
                  : daysToReturn === 0
                    ? 'Due today'
                    : `${daysToReturn}d remaining`;

            const isEditing = editingId === sub.id && editDraft !== null;

            return (
              <li
                key={sub.id}
                className="bg-white border border-slate-200 rounded-md p-4 sm:p-5 space-y-3.5 print-avoid-break"
              >
                {isEditing && editDraft ? (
                  <div className="space-y-3 bg-blue-50/40 -m-4 sm:-m-5 p-4 sm:p-5 rounded-md border-b border-slate-200 no-print">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Subpoena Type
                        </label>
                        <select
                          value={editDraft.kind}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, kind: e.target.value as SubpoenaKind })
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-900"
                        >
                          {SUBPOENA_KINDS.map((k) => (
                            <option key={k} value={k}>
                              {k}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Addressee / Proper Officer
                        </label>
                        <input
                          type="text"
                          value={editDraft.addressee}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, addressee: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-900"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Conduct Money ($ AUD)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editDraft.conductMoneyAmount}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              conductMoneyAmount: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono bg-white border border-slate-300 rounded text-slate-900"
                        />
                      </div>
                      <div className="sm:col-span-12">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Schedule of Documents / Testimony Sought
                        </label>
                        <textarea
                          rows={2}
                          value={editDraft.scheduleSummary}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, scheduleSummary: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-900"
                        />
                      </div>
                      <div className="sm:col-span-12">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Service &amp; Access Notes
                        </label>
                        <input
                          type="text"
                          value={editDraft.notes}
                          onChange={(e) => setEditDraft({ ...editDraft, notes: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-900"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEditSubpoena(sub.id)}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Save Changes</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-mono text-blue-900 font-semibold">{sub.kind}</p>
                      <h3 className="text-sm font-semibold text-slate-900">{sub.addressee}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{sub.scheduleSummary}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                      <select
                        aria-label={`Status for subpoena to ${sub.addressee}`}
                        value={sub.status}
                        onChange={(e) =>
                          onUpdateSubpoena(sub.id, { status: e.target.value as SubpoenaStatus })
                        }
                        className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-800 cursor-pointer"
                      >
                        {SUBPOENA_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSubpoena(sub.id, { conductMoneyPaid: !sub.conductMoneyPaid })
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border cursor-pointer whitespace-nowrap tabular-nums ${
                          sub.conductMoneyPaid
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {sub.conductMoneyPaid && <Check className="w-3 h-3" aria-hidden="true" />}
                        <span>
                          Conduct Money ${sub.conductMoneyAmount}{' '}
                          {sub.conductMoneyPaid ? 'Paid' : 'Pending'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyFormalSchedule(sub)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
                      >
                        {copiedId === sub.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            <span>Copy Schedule</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadSubpoenaCoverPdf(sub)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap"
                      >
                        <FileText className="w-3 h-3" aria-hidden="true" />
                        <span>Cover Letter (.pdf)</span>
                      </button>

                      {onLogServiceEvent && (
                        <button
                          type="button"
                          onClick={() => handleLogSubpoenaService(sub)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
                        >
                          {loggedServiceId === sub.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                              <span>Logged in Service Log</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-3 h-3" aria-hidden="true" />
                              <span>Log Service</span>
                            </>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => startEditSubpoena(sub)}
                        aria-label={`Edit subpoena to ${sub.addressee}`}
                        className="p-1.5 text-slate-400 hover:text-blue-900 rounded cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteSubpoena(sub.id)}
                        aria-label={`Delete subpoena to ${sub.addressee}`}
                        className="p-1.5 text-slate-400 hover:text-red-700 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Inline Editable Key Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs tabular-nums">
                  <div className="space-y-1">
                    <span className="block text-[11px] text-slate-500">Registry Issue Date</span>
                    <input
                      type="date"
                      value={sub.issueDate}
                      onChange={(e) => onUpdateSubpoena(sub.id, { issueDate: e.target.value })}
                      className="w-full px-2 py-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] text-slate-500">Last Date for Service</span>
                    <input
                      type="date"
                      value={sub.lastServiceDate}
                      onChange={(e) =>
                        onUpdateSubpoena(sub.id, { lastServiceDate: e.target.value })
                      }
                      className="w-full px-2 py-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Return / Production Date</span>
                      <span
                        className={
                          daysToReturn !== null && daysToReturn >= 0 && daysToReturn <= 7
                            ? 'font-semibold text-red-700'
                            : 'text-slate-600'
                        }
                      >
                        {returnUrgency}
                      </span>
                    </span>
                    <input
                      type="date"
                      value={sub.returnDate}
                      onChange={(e) => onUpdateSubpoena(sub.id, { returnDate: e.target.value })}
                      className="w-full px-2 py-1 text-xs font-mono bg-slate-50 border border-slate-200 rounded text-slate-900"
                    />
                  </div>
                </div>

                {sub.notes && (
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Note: {sub.notes}
                    {sub.returnDate ? ` · Return date ${formatAustralianDate(sub.returnDate)}` : ''}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
