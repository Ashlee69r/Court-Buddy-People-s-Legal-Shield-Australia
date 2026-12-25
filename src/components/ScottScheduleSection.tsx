import { FormEvent, useMemo, useState } from 'react';
import { Check, Copy, Download, FileText, Plus, Trash2, X } from 'lucide-react';
import { formatAudCurrency } from '../data/australianLegalData';
import {
  CaseProfile,
  ClaimLineItem,
  CustomScottIssue,
  EvidenceExhibit,
  ScottItemStatus,
  ScottScheduleResponse,
} from '../types/legal';
import { downloadScottSchedulePdf } from '../utils/filingPdfs';

interface ScottScheduleSectionProps {
  profile: CaseProfile;
  claimItems: ClaimLineItem[];
  exhibits: EvidenceExhibit[];
  scottResponses: Record<string, ScottScheduleResponse>;
  customIssues: CustomScottIssue[];
  onUpdateResponse: (claimItemId: string, next: ScottScheduleResponse) => void;
  onAddCustomIssue: (issue: Omit<CustomScottIssue, 'id'>) => void;
  onUpdateCustomIssue: (id: string, patch: Partial<Omit<CustomScottIssue, 'id'>>) => void;
  onDeleteCustomIssue: (id: string) => void;
}

const STATUS_OPTIONS: ScottItemStatus[] = ['In Dispute', 'Partly Agreed', 'Agreed'];

export function ScottScheduleSection({
  profile,
  claimItems,
  exhibits,
  scottResponses,
  customIssues,
  onUpdateResponse,
  onAddCustomIssue,
  onUpdateCustomIssue,
  onDeleteCustomIssue,
}: ScottScheduleSectionProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [copied, setCopied] = useState(false);
  const [newIssue, setNewIssue] = useState({
    issueTitle: '',
    applicantPosition: '',
    applicantAmount: '0',
    opposingPosition: '',
    opposingAmount: '0',
    linkedExhibitCode: '',
    rebuttalNote: '',
    status: 'In Dispute' as ScottItemStatus,
  });

  const rows = useMemo(() => {
    const fromClaims = claimItems.map((item) => {
      const resp = scottResponses[item.id] ?? {
        claimItemId: item.id,
        opposingPosition: '',
        opposingAmount: 0,
        rebuttalNote: '',
        status: 'In Dispute' as ScottItemStatus,
      };
      return {
        kind: 'claim' as const,
        id: item.id,
        issueTitle: `${item.category}: ${item.description}`,
        applicantPosition: item.description,
        applicantAmount: item.amount,
        opposingPosition: resp.opposingPosition,
        opposingAmount: resp.opposingAmount,
        linkedExhibitCode: item.linkedExhibitCode ?? '',
        rebuttalNote: resp.rebuttalNote,
        status: resp.status,
      };
    });

    const fromCustom = customIssues.map((c) => ({
      kind: 'custom' as const,
      id: c.id,
      issueTitle: c.issueTitle,
      applicantPosition: c.applicantPosition,
      applicantAmount: c.applicantAmount,
      opposingPosition: c.opposingPosition,
      opposingAmount: c.opposingAmount,
      linkedExhibitCode: c.linkedExhibitCode ?? '',
      rebuttalNote: c.rebuttalNote,
      status: c.status,
    }));

    return [...fromClaims, ...fromCustom];
  }, [claimItems, scottResponses, customIssues]);

  const totals = useMemo(() => {
    const applicant = rows.reduce((s, r) => s + r.applicantAmount, 0);
    const opposing = rows.reduce((s, r) => s + r.opposingAmount, 0);
    const disputed = Math.max(0, applicant - opposing);
    const inDisputeCount = rows.filter((r) => r.status === 'In Dispute').length;
    const agreedCount = rows.filter((r) => r.status === 'Agreed').length;
    return { applicant, opposing, disputed, inDisputeCount, agreedCount };
  }, [rows]);

  const buildScheduleText = () => {
    const lines: string[] = [
      '================================================================================',
      'SCOTT SCHEDULE — SCHEDULE OF CONTESTED FACTS & QUANTUM',
      '================================================================================',
      `Matter:      ${profile.caseTitle || 'Untitled Matter'} (${profile.fileNumber || 'File No. Pending'})`,
      `Forum:       ${profile.courtTier} (${profile.jurisdiction})`,
      `Applicant:   ${profile.litigantName || '[Applicant]'}`,
      `Respondent:  ${profile.opposingParty || '[Respondent]'}`,
      '',
    ];

    if (rows.length === 0) {
      lines.push('No contested items recorded yet.');
    } else {
      rows.forEach((row, idx) => {
        const gap = row.applicantAmount - row.opposingAmount;
        lines.push(
          `ITEM ${idx + 1}. ${row.issueTitle} [${row.status}]`,
          `  My Claimed Position:  ${formatAudCurrency(row.applicantAmount)} — ${row.applicantPosition}`,
          `  Opposing Position:    ${formatAudCurrency(row.opposingAmount)} — ${
            row.opposingPosition.trim() || '(No response recorded yet)'
          }`,
          `  Disputed Difference:  ${formatAudCurrency(gap)}`,
          `  Rebuttal & Evidence:  ${row.linkedExhibitCode ? `[${row.linkedExhibitCode}] ` : ''}${
            row.rebuttalNote.trim() || 'Relying on filed Affidavit & Court Book.'
          }`,
          ''
        );
      });
      lines.push(
        '--------------------------------------------------------------------------------',
        `TOTAL CLAIMED: ${formatAudCurrency(totals.applicant)} | TOTAL ADMITTED/OFFERED: ${formatAudCurrency(
          totals.opposing
        )} | NET IN DISPUTE: ${formatAudCurrency(totals.disputed)}`,
        '================================================================================'
      );
    }
    return lines.join('\n');
  };

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(buildScheduleText()).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([buildScheduleText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `scott-schedule-${(profile.fileNumber || 'matter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newIssue.issueTitle.trim()) return;
    onAddCustomIssue({
      issueTitle: newIssue.issueTitle.trim(),
      applicantPosition: newIssue.applicantPosition.trim() || newIssue.issueTitle.trim(),
      applicantAmount: Math.max(0, Number(newIssue.applicantAmount) || 0),
      opposingPosition: newIssue.opposingPosition.trim(),
      opposingAmount: Math.max(0, Number(newIssue.opposingAmount) || 0),
      linkedExhibitCode: newIssue.linkedExhibitCode || undefined,
      rebuttalNote: newIssue.rebuttalNote.trim(),
      status: newIssue.status,
    });
    setNewIssue({
      issueTitle: '',
      applicantPosition: '',
      applicantAmount: '0',
      opposingPosition: '',
      opposingAmount: '0',
      linkedExhibitCode: '',
      rebuttalNote: '',
      status: 'In Dispute',
    });
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Scott Schedule &amp; Contested Facts Matrix
          </h2>
          <p className="text-xs text-slate-500">
            Side-by-side schedule commonly required by NCAT, VCAT, QCAT, and Local/Magistrates
            Courts mapping each claim item against the opposing party&apos;s response and your
            rebuttal exhibit.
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
                <span>Copy Schedule</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download (.txt)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadScottSchedulePdf(profile, claimItems, scottResponses, customIssues)
            }
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 hover:bg-blue-100 disabled:opacity-40 rounded-md whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download Landscape PDF</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md whitespace-nowrap cursor-pointer"
          >
            {showAddForm ? (
              <>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Close</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Disputed Issue</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Totals Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-slate-50 border border-slate-200 rounded-md p-4 tabular-nums">
        <div>
          <p className="text-xs text-slate-500">Your Total Claimed</p>
          <p className="text-lg font-semibold font-mono text-slate-900">
            {formatAudCurrency(totals.applicant)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Opposing Admitted / Offered</p>
          <p className="text-lg font-semibold font-mono text-slate-700">
            {formatAudCurrency(totals.opposing)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Net Amount in Dispute</p>
          <p className="text-lg font-semibold font-mono text-blue-900">
            {formatAudCurrency(totals.disputed)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Issue Status</p>
          <p className="text-sm font-semibold text-slate-900 pt-1">
            {totals.inDisputeCount} disputed · {totals.agreedCount} agreed
          </p>
        </div>
      </div>

      {/* Add Custom Contested Fact Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="bg-slate-50 border border-slate-300 rounded-md p-4 space-y-3 no-print"
        >
          <p className="text-xs font-semibold text-slate-800">
            Add Non-Monetary or Additional Contested Factual Issue
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={newIssue.issueTitle}
              onChange={(e) => setNewIssue({ ...newIssue, issueTitle: e.target.value })}
              placeholder="Issue heading (e.g., Date written notice of leak was received)"
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
            <select
              value={newIssue.linkedExhibitCode}
              onChange={(e) => setNewIssue({ ...newIssue, linkedExhibitCode: e.target.value })}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            >
              <option value="">Link rebuttal exhibit (optional)</option>
              {exhibits.map((ex) => (
                <option key={ex.id} value={ex.exhibitCode}>
                  {ex.exhibitCode} — {ex.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newIssue.applicantPosition}
              onChange={(e) => setNewIssue({ ...newIssue, applicantPosition: e.target.value })}
              placeholder="Your factual position"
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
            <input
              type="text"
              value={newIssue.opposingPosition}
              onChange={(e) => setNewIssue({ ...newIssue, opposingPosition: e.target.value })}
              placeholder="Opposing party's alleged position"
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="number"
              min={0}
              step="0.01"
              value={newIssue.applicantAmount}
              onChange={(e) => setNewIssue({ ...newIssue, applicantAmount: e.target.value })}
              placeholder="Your $ (0 if non-monetary)"
              className="px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
            />
            <input
              type="number"
              min={0}
              step="0.01"
              value={newIssue.opposingAmount}
              onChange={(e) => setNewIssue({ ...newIssue, opposingAmount: e.target.value })}
              placeholder="Opposing $ offered"
              className="px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
            />
            <input
              type="text"
              value={newIssue.rebuttalNote}
              onChange={(e) => setNewIssue({ ...newIssue, rebuttalNote: e.target.value })}
              placeholder="Short rebuttal point"
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
            >
              Save Issue Row
            </button>
          </div>
        </form>
      )}

      {/* Main Matrix */}
      {rows.length === 0 ? (
        <div className="border border-slate-200 rounded-md p-8 text-center text-xs text-slate-500">
          Add entries in your <strong>Claim &amp; Costs Calculator</strong> or click{' '}
          <strong>Add Disputed Issue</strong> above to populate your Scott Schedule.
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row, idx) => {
            const gap = row.applicantAmount - row.opposingAmount;
            return (
              <div
                key={`${row.kind}-${row.id}`}
                className="border border-slate-200 rounded-md p-4 space-y-3 bg-white"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      <span className="font-mono text-xs text-blue-900 mr-2 tabular-nums">
                        #{idx + 1}
                      </span>
                      {row.issueTitle}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Claimed: <strong className="font-mono text-slate-800">{formatAudCurrency(row.applicantAmount)}</strong>
                      {' · '}
                      Gap: <strong className="font-mono text-blue-900">{formatAudCurrency(gap)}</strong>
                      {row.linkedExhibitCode ? ` · Evidence: ${row.linkedExhibitCode}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Dispute status for item ${idx + 1}`}
                      value={row.status}
                      onChange={(e) => {
                        const status = e.target.value as ScottItemStatus;
                        if (row.kind === 'claim') {
                          onUpdateResponse(row.id, {
                            claimItemId: row.id,
                            opposingPosition: row.opposingPosition,
                            opposingAmount: row.opposingAmount,
                            rebuttalNote: row.rebuttalNote,
                            status,
                          });
                        } else {
                          onUpdateCustomIssue(row.id, { status });
                        }
                      }}
                      className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-800 cursor-pointer"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    {row.kind === 'custom' && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomIssue(row.id)}
                        aria-label="Delete custom issue"
                        className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-5 space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Opposing Party&apos;s Response / Defence Position
                    </label>
                    <input
                      type="text"
                      value={row.opposingPosition}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (row.kind === 'claim') {
                          onUpdateResponse(row.id, {
                            claimItemId: row.id,
                            opposingPosition: val,
                            opposingAmount: row.opposingAmount,
                            rebuttalNote: row.rebuttalNote,
                            status: row.status,
                          });
                        } else {
                          onUpdateCustomIssue(row.id, { opposingPosition: val });
                        }
                      }}
                      placeholder="e.g., Denies liability; claims wear and tear"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Opposing $ Offered
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={row.opposingAmount}
                      onChange={(e) => {
                        const num = Math.max(0, Number(e.target.value) || 0);
                        if (row.kind === 'claim') {
                          onUpdateResponse(row.id, {
                            claimItemId: row.id,
                            opposingPosition: row.opposingPosition,
                            opposingAmount: num,
                            rebuttalNote: row.rebuttalNote,
                            status: row.status,
                          });
                        } else {
                          onUpdateCustomIssue(row.id, { opposingAmount: num });
                        }
                      }}
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
                    />
                  </div>

                  <div className="md:col-span-5 space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Your Rebuttal Note &amp; Court Book Proof
                    </label>
                    <input
                      type="text"
                      value={row.rebuttalNote}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (row.kind === 'claim') {
                          onUpdateResponse(row.id, {
                            claimItemId: row.id,
                            opposingPosition: row.opposingPosition,
                            opposingAmount: row.opposingAmount,
                            rebuttalNote: val,
                            status: row.status,
                          });
                        } else {
                          onUpdateCustomIssue(row.id, { rebuttalNote: val });
                        }
                      }}
                      placeholder="e.g., Disproved by plumber report EX-04 and photos EX-03"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
