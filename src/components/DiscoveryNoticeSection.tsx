import { FormEvent, useState } from 'react';
import { FileText, Import, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { formatAustralianDate } from '../data/australianLegalData';
import {
  CaseProfile,
  DiscoveryDocumentEntry,
  DiscoveryPrivilegePart,
  EvidenceExhibit,
  NoticeToProduceRequest,
} from '../types/legal';
import {
  downloadDiscoveryListPdf,
  downloadNoticeToProducePdf,
} from '../utils/filingPdfs';

interface DiscoveryNoticeSectionProps {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  discoveryEntries: DiscoveryDocumentEntry[];
  noticeRequests: NoticeToProduceRequest[];
  onAddDiscoveryEntry: (entry: Omit<DiscoveryDocumentEntry, 'id'>) => void;
  onDeleteDiscoveryEntry: (id: string) => void;
  onAddNoticeRequest: (req: Omit<NoticeToProduceRequest, 'id'>) => void;
  onDeleteNoticeRequest: (id: string) => void;
}

const DISCOVERY_PARTS: DiscoveryPrivilegePart[] = [
  'Part 1 — Produced',
  'Part 2 — Privileged / Objected',
  'Part 3 — Formerly Held',
];

export function DiscoveryNoticeSection({
  profile,
  exhibits,
  discoveryEntries,
  noticeRequests,
  onAddDiscoveryEntry,
  onDeleteDiscoveryEntry,
  onAddNoticeRequest,
  onDeleteNoticeRequest,
}: DiscoveryNoticeSectionProps) {
  const [subMode, setSubMode] = useState<'discovery' | 'ntp'>('discovery');

  // Discovery form
  const [docRef, setDocRef] = useState('');
  const [docDate, setDocDate] = useState('');
  const [docDesc, setDocDesc] = useState('');
  const [docPart, setDocPart] = useState<DiscoveryPrivilegePart>('Part 1 — Produced');
  const [privilegeGround, setPrivilegeGround] = useState('');
  const [linkedExhibitCode, setLinkedExhibitCode] = useState('');

  // Notice to Produce form
  const [ntpDesc, setNtpDesc] = useState('');
  const [ntpDateRange, setNtpDateRange] = useState('');
  const [ntpReferencedIn, setNtpReferencedIn] = useState('');
  const [ntpRelevance, setNtpRelevance] = useState('');
  const [seedNotice, setSeedNotice] = useState<string | null>(null);

  const handleSeedFromExhibits = () => {
    const existingCodes = new Set(
      discoveryEntries.map((d) => d.linkedExhibitCode?.toUpperCase()).filter(Boolean)
    );
    let maxNum = discoveryEntries.reduce((max, d) => {
      const m = d.docRef.match(/(\d+)/);
      const n = m ? Number(m[1]) : 0;
      return n > max ? n : max;
    }, discoveryEntries.length);

    let added = 0;
    for (const ex of exhibits) {
      if (existingCodes.has(ex.exhibitCode.toUpperCase())) continue;
      maxNum += 1;
      added += 1;
      onAddDiscoveryEntry({
        docRef: `DISC-${String(maxNum).padStart(2, '0')}`,
        date: ex.date,
        description: `${ex.title} (${ex.category})`,
        part: 'Part 1 — Produced',
        linkedExhibitCode: ex.exhibitCode,
      });
    }
    setSeedNotice(
      added > 0
        ? `Seeded ${added} ${added === 1 ? 'exhibit' : 'exhibits'} from Evidence Ledger into Part 1.`
        : 'All Evidence Ledger exhibits are already listed in your List of Documents.'
    );
    window.setTimeout(() => setSeedNotice(null), 3500);
  };

  const handleAddDiscovery = (e: FormEvent) => {
    e.preventDefault();
    if (!docDesc.trim()) return;
    onAddDiscoveryEntry({
      docRef: docRef.trim() || `DISC-${String(discoveryEntries.length + 1).padStart(2, '0')}`,
      date: docDate || new Date().toISOString().slice(0, 10),
      description: docDesc.trim(),
      part: docPart,
      privilegeGround:
        docPart === 'Part 2 — Privileged / Objected'
          ? privilegeGround.trim() || 'Without-prejudice settlement privilege (Evidence Act s 131)'
          : docPart === 'Part 3 — Formerly Held'
            ? privilegeGround.trim() || 'No longer in possession — original sent to opposing party'
            : undefined,
      linkedExhibitCode: linkedExhibitCode || undefined,
    });
    setDocRef('');
    setDocDesc('');
    setPrivilegeGround('');
    setLinkedExhibitCode('');
  };

  const handleAddNtp = (e: FormEvent) => {
    e.preventDefault();
    if (!ntpDesc.trim()) return;
    onAddNoticeRequest({
      itemNumber: noticeRequests.length + 1,
      description: ntpDesc.trim(),
      dateRange: ntpDateRange.trim(),
      referencedInOpposingDoc: ntpReferencedIn.trim(),
      relevanceReason: ntpRelevance.trim(),
    });
    setNtpDesc('');
    setNtpDateRange('');
    setNtpReferencedIn('');
    setNtpRelevance('');
  };

  return (
    <section
      id="discovery-ntp-section"
      aria-labelledby="discovery-ntp-heading"
      className="bg-white border border-slate-200 rounded-md p-6 space-y-6"
    >
      <div className="border-b border-slate-200 pb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Pre-Trial Disclosure &amp; Compulsion · UCPR / Court Rules
          </p>
          <h2 id="discovery-ntp-heading" className="text-lg font-semibold text-slate-900">
            Discovery (List of Documents) &amp; Notice to Produce
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Manage your ongoing duty of disclosure (Parts 1–3, separating privileged or without-prejudice records) and draft formal Notices to Produce compelling documents referenced by the opposing party.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => setSubMode('discovery')}
              className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap tabular-nums ${
                subMode === 'discovery'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              List of Documents ({discoveryEntries.length})
            </button>
            <button
              type="button"
              onClick={() => setSubMode('ntp')}
              className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap tabular-nums ${
                subMode === 'ntp'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Notice to Produce ({noticeRequests.length})
            </button>
          </div>
        </div>
      </div>

      {/* Harman Implied Undertaking Statutory Safeguard */}
      <div className="px-4 py-3 bg-amber-50/70 border border-amber-200 rounded-md flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed">
        <ShieldAlert className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong>Harman Implied Undertaking (Hearne v Street (2008) 235 CLR 125):</strong>{' '}
          Documents obtained via discovery or a Notice to Produce are strictly restricted to this
          proceeding. Collateral use or external disclosure without Court leave is contempt of court.
        </p>
      </div>

      {subMode === 'discovery' ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Duty of Disclosure: you must list relevant documents even if unhelpful, placing confidential legal advice or without-prejudice offers in <strong>Part 2</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSeedFromExhibits}
                disabled={exhibits.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Import className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Seed from Evidence Ledger</span>
              </button>
              <button
                type="button"
                onClick={() => downloadDiscoveryListPdf(profile, discoveryEntries)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download List of Documents (.pdf)</span>
              </button>
            </div>
          </div>

          {seedNotice && (
            <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2">
              {seedNotice}
            </p>
          )}

          <form
            onSubmit={handleAddDiscovery}
            className="bg-slate-50/70 border border-slate-200 rounded-md p-4 space-y-3.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label htmlFor="disc-ref" className="block text-xs font-semibold text-slate-700 mb-1">
                  Doc Ref
                </label>
                <input
                  id="disc-ref"
                  type="text"
                  value={docRef}
                  onChange={(e) => setDocRef(e.target.value)}
                  placeholder={`DISC-${String(discoveryEntries.length + 1).padStart(2, '0')}`}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="disc-date" className="block text-xs font-semibold text-slate-700 mb-1">
                  Date
                </label>
                <input
                  id="disc-date"
                  type="date"
                  value={docDate}
                  onChange={(e) => setDocDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="disc-part" className="block text-xs font-semibold text-slate-700 mb-1">
                  Disclosure Schedule Part
                </label>
                <select
                  id="disc-part"
                  value={docPart}
                  onChange={(e) => setDocPart(e.target.value as DiscoveryPrivilegePart)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                >
                  {DISCOVERY_PARTS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="disc-ex" className="block text-xs font-semibold text-slate-700 mb-1">
                  Linked Exhibit (optional)
                </label>
                <select
                  id="disc-ex"
                  value={linkedExhibitCode}
                  onChange={(e) => setLinkedExhibitCode(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                >
                  <option value="">None</option>
                  {exhibits.map((ex) => (
                    <option key={ex.id} value={ex.exhibitCode}>
                      {ex.exhibitCode}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="disc-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                  Document Description
                </label>
                <input
                  id="disc-desc"
                  type="text"
                  required
                  value={docDesc}
                  onChange={(e) => setDocDesc(e.target.value)}
                  placeholder="e.g. Without-prejudice Calderbank settlement email to Respondent"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                />
              </div>
              {docPart !== 'Part 1 — Produced' && (
                <div>
                  <label htmlFor="disc-priv" className="block text-xs font-semibold text-slate-700 mb-1">
                    {docPart === 'Part 2 — Privileged / Objected'
                      ? 'Privilege / Objection Basis'
                      : 'Last Known Custody / Location'}
                  </label>
                  <input
                    id="disc-priv"
                    type="text"
                    value={privilegeGround}
                    onChange={(e) => setPrivilegeGround(e.target.value)}
                    placeholder={
                      docPart === 'Part 2 — Privileged / Objected'
                        ? 'e.g. Settlement negotiation privilege (Evidence Act s 131)'
                        : 'e.g. Original handed to Respondent at inspection on 10 Jan 2026'
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add to List of Documents</span>
              </button>
            </div>
          </form>

          {DISCOVERY_PARTS.map((part) => {
            const items = discoveryEntries.filter((e) => e.part === part);
            return (
              <div key={part} className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-900 border-b border-slate-200 pb-1.5">
                  {part} ({items.length})
                </h3>
                {items.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No documents listed in this part.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-slate-900 font-medium">
                            <span className="font-mono font-semibold text-blue-900 mr-2">
                              {item.docRef}
                            </span>
                            <span className="font-mono text-slate-500 mr-2">
                              {formatAustralianDate(item.date)}
                            </span>
                            {item.description}
                            {item.linkedExhibitCode && (
                              <span className="font-mono text-slate-500 ml-2">
                                [{item.linkedExhibitCode}]
                              </span>
                            )}
                          </p>
                          {item.privilegeGround && (
                            <p className="text-amber-800">{item.privilegeGround}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteDiscoveryEntry(item.id)}
                          aria-label="Remove discovery entry"
                          className="p-1 text-slate-400 hover:text-red-700 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600 max-w-2xl">
              Use a <strong>Notice to Produce</strong> to compel the opposing party to produce specific records (especially documents referred to in their Defence/Affidavit, maintenance logs, or bank/trust ledgers) without needing a third-party subpoena.
            </p>
            <button
              type="button"
              onClick={() => downloadNoticeToProducePdf(profile, noticeRequests)}
              disabled={noticeRequests.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download Notice to Produce (.pdf)</span>
            </button>
          </div>

          <form
            onSubmit={handleAddNtp}
            className="bg-slate-50/70 border border-slate-200 rounded-md p-4 space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ntp-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                  Specific Document or Narrow Class Required
                </label>
                <input
                  id="ntp-desc"
                  type="text"
                  required
                  value={ntpDesc}
                  onChange={(e) => setNtpDesc(e.target.value)}
                  placeholder="e.g. All roof repair quotes, work orders, and invoices for the premises"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="ntp-range" className="block text-xs font-semibold text-slate-700 mb-1">
                    Date Range
                  </label>
                  <input
                    id="ntp-range"
                    type="text"
                    value={ntpDateRange}
                    onChange={(e) => setNtpDateRange(e.target.value)}
                    placeholder="e.g. 1 Jan 2026 – present"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="ntp-ref" className="block text-xs font-semibold text-slate-700 mb-1">
                    Mentioned in Opposing Doc
                  </label>
                  <input
                    id="ntp-ref"
                    type="text"
                    value={ntpReferencedIn}
                    onChange={(e) => setNtpReferencedIn(e.target.value)}
                    placeholder="e.g. Defence para 9"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </div>
            <div>
              <label htmlFor="ntp-rel" className="block text-xs font-semibold text-slate-700 mb-1">
                Legitimate Forensic Purpose / Relevance (avoids &ldquo;fishing&rdquo; objection)
              </label>
              <input
                id="ntp-rel"
                type="text"
                value={ntpRelevance}
                onChange={(e) => setNtpRelevance(e.target.value)}
                placeholder="e.g. Directly proves when Respondent obtained repair quotes and why works were delayed."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Schedule Item</span>
              </button>
            </div>
          </form>

          {noticeRequests.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-200 rounded-md">
              No Notice to Produce items added yet. Specify exact documents with clear date ranges so the request cannot be objected to as oppressive or fishing.
            </p>
          ) : (
            <ol className="space-y-2.5">
              {noticeRequests.map((req, idx) => (
                <li
                  key={req.id}
                  className="border border-slate-200 rounded-md p-3.5 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-900">
                      {idx + 1}. {req.description}
                      {req.dateRange && (
                        <span className="font-normal text-slate-500 ml-2">({req.dateRange})</span>
                      )}
                    </p>
                    {req.referencedInOpposingDoc && (
                      <p className="text-blue-900">Referenced in: {req.referencedInOpposingDoc}</p>
                    )}
                    {req.relevanceReason && (
                      <p className="text-slate-600">Relevance: {req.relevanceReason}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteNoticeRequest(req.id)}
                    aria-label="Remove notice request"
                    className="p-1 text-slate-400 hover:text-red-700 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}
