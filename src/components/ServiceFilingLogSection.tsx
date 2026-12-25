import { FormEvent, useMemo, useState } from 'react';
import { Check, Copy, Download, FileText, Pencil, Plus, Trash2, X } from 'lucide-react';
import { formatAustralianDate } from '../data/australianLegalData';
import {
  CaseProfile,
  FilingServiceAction,
  ServiceFilingEntry,
  ServiceMethod,
} from '../types/legal';
import { downloadAffidavitOfServicePdf } from '../utils/filingPdfs';

interface ServiceFilingLogSectionProps {
  profile: CaseProfile;
  entries: ServiceFilingEntry[];
  onAddEntry: (entry: Omit<ServiceFilingEntry, 'id'>) => void;
  onUpdateEntry: (id: string, patch: Partial<Omit<ServiceFilingEntry, 'id'>>) => void;
  onDeleteEntry: (id: string) => void;
}

const ACTION_OPTIONS: FilingServiceAction[] = [
  'Filed at Registry',
  'Served on Opposing Party',
  'Filed & Served',
];

const METHOD_OPTIONS: ServiceMethod[] = [
  'Court Online Portal',
  'Email Service',
  'Registered / Express Post',
  'Personal Service',
  'In-Person Registry Counter',
];

export function ServiceFilingLogSection({
  profile,
  entries,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
}: ServiceFilingLogSectionProps) {
  const [documentName, setDocumentName] = useState('');
  const [action, setAction] = useState<FilingServiceAction>('Filed & Served');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState<ServiceMethod>('Email Service');
  const [recipientOrRegistry, setRecipientOrRegistry] = useState(profile.opposingParty || '');
  const [receiptOrRef, setReceiptOrRef] = useState('');
  const [proofHeld, setProofHeld] = useState(true);
  const [notes, setNotes] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    documentName: string;
    action: FilingServiceAction;
    date: string;
    method: ServiceMethod;
    recipientOrRegistry: string;
    receiptOrRef: string;
    notes: string;
  } | null>(null);

  const startEditEntry = (entry: ServiceFilingEntry) => {
    setEditingId(entry.id);
    setEditDraft({
      documentName: entry.documentName,
      action: entry.action,
      date: entry.date,
      method: entry.method,
      recipientOrRegistry: entry.recipientOrRegistry,
      receiptOrRef: entry.receiptOrRef,
      notes: entry.notes,
    });
  };

  const saveEditEntry = (id: string) => {
    if (!editDraft || !editDraft.documentName.trim() || !editDraft.recipientOrRegistry.trim()) {
      return;
    }
    onUpdateEntry(id, {
      documentName: editDraft.documentName.trim(),
      action: editDraft.action,
      date: editDraft.date,
      method: editDraft.method,
      recipientOrRegistry: editDraft.recipientOrRegistry.trim(),
      receiptOrRef: editDraft.receiptOrRef.trim(),
      notes: editDraft.notes.trim(),
    });
    setEditingId(null);
    setEditDraft(null);
  };

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => b.date.localeCompare(a.date)),
    [entries]
  );

  const proofHeldCount = entries.filter((e) => e.proofHeld).length;
  const missingProofCount = entries.length - proofHeldCount;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!documentName.trim() || !recipientOrRegistry.trim()) return;
    onAddEntry({
      documentName: documentName.trim(),
      action,
      date,
      method,
      recipientOrRegistry: recipientOrRegistry.trim(),
      receiptOrRef: receiptOrRef.trim(),
      proofHeld,
      notes: notes.trim(),
    });
    setDocumentName('');
    setReceiptOrRef('');
    setNotes('');
  };

  const buildAffidavitOfServiceDraft = () => {
    const servedEntries = [...entries]
      .filter((e) => e.action !== 'Filed at Registry')
      .sort((a, b) => a.date.localeCompare(b.date));

    const lines = [
      'DRAFT AFFIDAVIT OF SERVICE — CHRONOLOGICAL SERVICE SUMMARY',
      `${profile.courtTier} | File No: ${profile.fileNumber || '[Insert File Number]'}`,
      `Between: ${profile.caseTitle || '[Insert Case Title]'}`,
      '',
      `I, ${profile.litigantName || '[Full Legal Name]'}, of ${
        profile.litigantAddress || '[Residential Address]'
      }, ${profile.oathType === 'Affirmed' ? 'solemnly and sincerely declare and affirm' : 'make oath and say'}:`,
      '',
      ...(servedEntries.length > 0
        ? servedEntries.map(
            (entry, idx) =>
              `${idx + 1}. On ${formatAustralianDate(entry.date)}, I served a true copy of the ${
                entry.documentName
              } on ${entry.recipientOrRegistry} by ${entry.method}${
                entry.receiptOrRef ? ` (Reference / Tracking: ${entry.receiptOrRef})` : ''
              }.${entry.notes ? ` ${entry.notes}` : ''}`
          )
        : ['1. [No service events logged yet.]']),
      '',
      `${profile.oathType.toUpperCase()} at _______________________ on ____ / ____ / 20____`,
      'Signature of Deponent: ________________________________',
    ];
    return lines.join('\n');
  };

  const handleCopyAffidavitOfService = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(buildAffidavitOfServiceDraft()).catch(() => {});
    }
    setCopiedSummary(true);
    window.setTimeout(() => setCopiedSummary(false), 1800);
  };

  const handleDownloadAffidavitOfService = () => {
    const content = buildAffidavitOfServiceDraft();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = (profile.fileNumber || profile.caseTitle || 'matter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40);
    link.href = url;
    link.download = `affidavit-of-service-${slug || 'draft'}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Proof of Service &amp; Registry Filing Log
          </h2>
          <p className="text-xs text-slate-500">
            Keep an auditable record of every document lodged with the Registry or served on the
            opposing party, including postal tracking numbers and portal receipts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums no-print shrink-0">
          <span className="text-slate-600">
            Proof Held:{' '}
            <strong
              className={`font-mono ${
                missingProofCount > 0 ? 'text-amber-800' : 'text-emerald-800'
              }`}
            >
              {proofHeldCount}/{entries.length}
            </strong>
          </span>
          <button
            type="button"
            onClick={handleCopyAffidavitOfService}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 disabled:opacity-40 rounded-md cursor-pointer whitespace-nowrap"
          >
            {copiedSummary ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied Draft</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Affidavit of Service</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadAffidavitOfService}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download (.txt)</span>
          </button>

          <button
            type="button"
            onClick={() => downloadAffidavitOfServicePdf(profile, entries)}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 disabled:opacity-40 rounded-md cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Affidavit of Service (.pdf)</span>
          </button>
        </div>
      </div>

      {/* Australian Service Validity Safeguards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-md p-3.5 text-xs">
        <div className="space-y-0.5">
          <p className="font-semibold text-slate-900">Originating Process &amp; Companies</p>
          <p className="text-slate-600 leading-relaxed">
            Initial Claims and Subpoenas generally require <strong>personal service</strong> on
            individuals, or delivery/post to a company&rsquo;s registered office (
            <em>Corporations Act 2001 (Cth) s 109X</em>).
          </p>
        </div>
        <div className="space-y-0.5 md:border-l md:border-slate-200 md:pl-3">
          <p className="font-semibold text-slate-900">Email Service Consent Rule</p>
          <p className="text-slate-600 leading-relaxed">
            Email service is generally valid only if the party listed an email on a filed Address
            for Service or expressly consented in writing (keep delivery receipts).
          </p>
        </div>
        <div className="space-y-0.5 md:border-l md:border-slate-200 md:pl-3">
          <p className="font-semibold text-slate-900">7-Working-Day Postal Rule</p>
          <p className="text-slate-600 leading-relaxed">
            Under <em>Evidence Act s 160</em> &amp; <em>Acts Interpretation Act s 29</em>, regular
            prepaid Australia Post is presumed delivered on the <strong>7th working day</strong>{' '}
            after posting.
          </p>
        </div>
      </div>

      {/* Add Service / Filing Entry Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50/70 border border-slate-200 rounded-md p-4 space-y-3.5 no-print"
      >
        <p className="text-xs font-semibold text-slate-800">Log Filing or Service Event</p>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5">
            <label htmlFor="srv-doc" className="block text-[11px] font-medium text-slate-600 mb-1">
              Document Filed / Served <span className="text-red-700">*</span>
            </label>
            <input
              id="srv-doc"
              type="text"
              required
              value={documentName}
              onChange={(e) => setDocumentName(e.target.value)}
              placeholder="e.g., Applicant Affidavit & Annexures EX-01 to EX-06"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="srv-act" className="block text-[11px] font-medium text-slate-600 mb-1">
              Action
            </label>
            <select
              id="srv-act"
              value={action}
              onChange={(e) => setAction(e.target.value as FilingServiceAction)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            >
              {ACTION_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="srv-date" className="block text-[11px] font-medium text-slate-600 mb-1">
              Date
            </label>
            <input
              id="srv-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="srv-method"
              className="block text-[11px] font-medium text-slate-600 mb-1"
            >
              Method
            </label>
            <select
              id="srv-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as ServiceMethod)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            >
              {METHOD_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor="srv-recipient"
              className="block text-[11px] font-medium text-slate-600 mb-1"
            >
              Recipient or Court Registry <span className="text-red-700">*</span>
            </label>
            <input
              id="srv-recipient"
              type="text"
              required
              value={recipientOrRegistry}
              onChange={(e) => setRecipientOrRegistry(e.target.value)}
              placeholder="e.g., Opposing Party email / street address or NCAT Registry"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="srv-ref" className="block text-[11px] font-medium text-slate-600 mb-1">
              Receipt / Australia Post Tracking Ref
            </label>
            <input
              id="srv-ref"
              type="text"
              value={receiptOrRef}
              onChange={(e) => setReceiptOrRef(e.target.value)}
              placeholder="e.g., RPP0482910AU or Portal ID"
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="srv-notes" className="block text-[11px] font-medium text-slate-600 mb-1">
              Notes (optional)
            </label>
            <input
              id="srv-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Served before 4 pm deadline"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={proofHeld}
              onChange={(e) => setProofHeld(e.target.checked)}
              className="rounded border-slate-300 text-blue-900 focus:ring-blue-900 cursor-pointer"
            />
            <span>Proof of filing/service receipt saved (screenshot, stamped copy, or tracking)</span>
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Record Event</span>
          </button>
        </div>
      </form>

      {/* Log Table */}
      <div className="border border-slate-200 rounded-md overflow-x-auto print-table-wrap">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-2.5 px-4">Date</th>
              <th className="py-2.5 px-4">Document &amp; Action</th>
              <th className="py-2.5 px-4">Method &amp; Recipient</th>
              <th className="py-2.5 px-4">Receipt / Reference</th>
              <th className="py-2.5 px-4">Proof Status</th>
              <th className="py-2.5 px-4 text-right no-print">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {sortedEntries.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                  No filing or service events logged yet. Record each time you lodge a form or
                  serve documents on the other party.
                </td>
              </tr>
            ) : (
              sortedEntries.map((entry) => {
                const isEditing = editingId === entry.id && editDraft !== null;
                if (isEditing && editDraft) {
                  return (
                    <tr key={entry.id} className="bg-blue-50/40">
                      <td className="py-3 px-4">
                        <input
                          type="date"
                          aria-label="Edit service date"
                          value={editDraft.date}
                          onChange={(e) => setEditDraft({ ...editDraft, date: e.target.value })}
                          className="px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded text-slate-900"
                        />
                      </td>
                      <td className="py-3 px-4 space-y-1.5">
                        <input
                          type="text"
                          aria-label="Edit document name"
                          value={editDraft.documentName}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, documentName: e.target.value })
                          }
                          className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded text-slate-900"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          <select
                            aria-label="Edit filing/service action"
                            value={editDraft.action}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                action: e.target.value as FilingServiceAction,
                              })
                            }
                            className="px-2 py-1 text-[11px] bg-white border border-slate-300 rounded text-slate-800"
                          >
                            {ACTION_OPTIONS.map((a) => (
                              <option key={a} value={a}>
                                {a}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            aria-label="Edit service notes"
                            value={editDraft.notes}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, notes: e.target.value })
                            }
                            placeholder="Notes"
                            className="flex-1 min-w-[120px] px-2 py-1 text-[11px] bg-white border border-slate-300 rounded text-slate-900"
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 space-y-1.5">
                        <select
                          aria-label="Edit service method"
                          value={editDraft.method}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              method: e.target.value as ServiceMethod,
                            })
                          }
                          className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded text-slate-900"
                        >
                          {METHOD_OPTIONS.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          aria-label="Edit recipient or registry"
                          value={editDraft.recipientOrRegistry}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, recipientOrRegistry: e.target.value })
                          }
                          className="w-full px-2 py-1 text-[11px] bg-white border border-slate-300 rounded text-slate-900"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          aria-label="Edit receipt or tracking reference"
                          value={editDraft.receiptOrRef}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, receiptOrRef: e.target.value })
                          }
                          placeholder="Tracking / Portal ID"
                          className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded text-slate-900"
                        />
                      </td>
                      <td className="py-3 px-4 text-[11px] text-slate-500">
                        {entry.proofHeld ? 'Proof Held' : 'Missing'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap no-print">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => saveEditEntry(entry.id)}
                            aria-label="Save service log edit"
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditDraft(null);
                            }}
                            aria-label="Cancel service log edit"
                            className="p-1.5 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {formatAustralianDate(entry.date)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{entry.documentName}</p>
                      <p className="text-[11px] text-slate-500">{entry.action}</p>
                      {entry.notes && (
                        <p className="text-[11px] text-slate-500 mt-0.5">{entry.notes}</p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">{entry.method}</p>
                      <p className="text-[11px] text-slate-500">{entry.recipientOrRegistry}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                      {entry.receiptOrRef || '—'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onUpdateEntry(entry.id, { proofHeld: !entry.proofHeld })}
                        className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                          entry.proofHeld
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        {entry.proofHeld && <Check className="w-3 h-3" aria-hidden="true" />}
                        <span>{entry.proofHeld ? 'Proof Held' : 'Receipt Missing'}</span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap no-print">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditEntry(entry)}
                          aria-label={`Edit service log entry ${entry.documentName}`}
                          className="p-1.5 text-slate-400 hover:text-blue-900 rounded cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          aria-label={`Delete service log entry ${entry.documentName}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Service rule note: Under <em>Evidence Act s 160</em> and Australian postal rules, prepaid
        post is presumed delivered 4 to 7 working days after posting (allow buffer before any
        filing/service deadline). For email service, retain sent headers showing recipient address,
        attachments, and timestamp, and confirm the other party consented to electronic service or
        court directions permit it.
      </p>
    </div>
  );
}
