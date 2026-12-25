import { FormEvent, useMemo, useState } from 'react';
import { Check, Copy, FileText, Plus, Trash2 } from 'lucide-react';
import { buildExhibitPageRangeMap } from '../data/australianLegalData';
import {
  AffidavitParagraph,
  CaseProfile,
  EvidenceExhibit,
  SubmissionPoint,
} from '../types/legal';
import { downloadSubmissionsPdf } from '../utils/filingPdfs';

interface WrittenSubmissionsSectionProps {
  profile: CaseProfile;
  points: SubmissionPoint[];
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  onAddPoint: (point: Omit<SubmissionPoint, 'id'>) => void;
  onUpdatePoint: (id: string, patch: Partial<Omit<SubmissionPoint, 'id'>>) => void;
  onDeletePoint: (id: string) => void;
}

export function WrittenSubmissionsSection({
  profile,
  points,
  exhibits,
  paragraphs,
  onAddPoint,
  onUpdatePoint,
  onDeletePoint,
}: WrittenSubmissionsSectionProps) {
  const [issueTitle, setIssueTitle] = useState('');
  const [statutoryBasis, setStatutoryBasis] = useState('');
  const [argumentBody, setArgumentBody] = useState('');
  const [selectedExCodes, setSelectedExCodes] = useState<string[]>([]);
  const [selectedParaNums, setSelectedParaNums] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);

  const pageRanges = useMemo(() => buildExhibitPageRangeMap(exhibits), [exhibits]);

  const toggleCode = (code: string, list: string[], setter: (next: string[]) => void) => {
    setter(list.includes(code) ? list.filter((c) => c !== code) : [...list, code]);
  };

  const togglePara = (num: number, list: number[], setter: (next: number[]) => void) => {
    setter(
      list.includes(num) ? list.filter((n) => n !== num) : [...list, num].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!issueTitle.trim() || !argumentBody.trim()) return;
    onAddPoint({
      issueTitle: issueTitle.trim(),
      statutoryBasis: statutoryBasis.trim(),
      argumentBody: argumentBody.trim(),
      linkedExhibitCodes: selectedExCodes,
      linkedParagraphNumbers: selectedParaNums,
    });
    setIssueTitle('');
    setStatutoryBasis('');
    setArgumentBody('');
    setSelectedExCodes([]);
    setSelectedParaNums([]);
  };

  const buildPlainText = () => {
    const lines = [
      'OUTLINE OF WRITTEN SUBMISSIONS',
      `${profile.courtTier} (${profile.jurisdiction}) | File No: ${profile.fileNumber || 'Pending'}`,
      `Matter: ${profile.caseTitle || 'Untitled Matter'}`,
      `Filed by: ${profile.litigantName || '[Self-Represented Party]'} (${profile.litigantRole})`,
      '--------------------------------------------------------------------------------',
      '',
    ];
    points.forEach((pt, idx) => {
      lines.push(`${idx + 1}. ${pt.issueTitle}`);
      if (pt.statutoryBasis) lines.push(`   Authority: ${pt.statutoryBasis}`);
      lines.push(`   ${pt.argumentBody}`);
      const refs: string[] = [];
      if (pt.linkedParagraphNumbers.length > 0) {
        refs.push(`Affidavit paras ${pt.linkedParagraphNumbers.join(', ')}`);
      }
      if (pt.linkedExhibitCodes.length > 0) {
        refs.push(
          `Court Book: ${pt.linkedExhibitCodes
            .map((c) => {
              const r = pageRanges.get(c.toUpperCase());
              return r ? `${c} (${r})` : c;
            })
            .join('; ')}`
        );
      }
      if (refs.length > 0) lines.push(`   References: ${refs.join(' | ')}`);
      lines.push('');
    });
    if (profile.ordersSought.trim()) {
      lines.push('ORDERS SOUGHT', profile.ordersSought.trim());
    }
    return lines.join('\n');
  };

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(buildPlainText()).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Written Submissions &amp; Outline of Argument Builder
          </h2>
          <p className="text-xs text-slate-500">
            Structure concise legal submissions linking each statutory issue directly to your sworn
            Affidavit paragraphs and consecutive Court Book page numbers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={handleCopy}
            disabled={points.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-md whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Outline</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => downloadSubmissionsPdf(profile, points, exhibits, paragraphs)}
            disabled={points.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 disabled:opacity-40 rounded-md whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download A4 PDF</span>
          </button>
        </div>
      </div>

      {/* Add Submission Point Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50/70 border border-slate-200 rounded-md p-4 space-y-3.5 no-print"
      >
        <p className="text-xs font-semibold text-slate-800">Add Numbered Legal Submission</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Issue Heading <span className="text-red-700">*</span>
            </label>
            <input
              type="text"
              required
              value={issueTitle}
              onChange={(e) => setIssueTitle(e.target.value)}
              placeholder="e.g., Breach of Statutory Duty to Maintain Premises"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Statutory Section / Case Authority (optional)
            </label>
            <input
              type="text"
              value={statutoryBasis}
              onChange={(e) => setStatutoryBasis(e.target.value)}
              placeholder="e.g., Residential Tenancies Act 2010 (NSW) ss 63 & 44"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Submission / Legal Argument <span className="text-red-700">*</span>
          </label>
          <textarea
            rows={3}
            required
            value={argumentBody}
            onChange={(e) => setArgumentBody(e.target.value)}
            placeholder="Explain concisely why the facts proved in your affidavit satisfy the legal test and justify the orders sought..."
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {paragraphs.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-slate-600">Link Affidavit Paragraphs</p>
              <div className="flex flex-wrap gap-1.5">
                {paragraphs.map((p, idx) => {
                  const num = idx + 1;
                  const active = selectedParaNums.includes(num);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => togglePara(num, selectedParaNums, setSelectedParaNums)}
                      className={`px-2 py-1 text-[11px] font-mono rounded border cursor-pointer tabular-nums ${
                        active
                          ? 'bg-blue-900 text-white border-blue-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      ¶{num}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {exhibits.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-slate-600">Link Court Book Exhibits</p>
              <div className="flex flex-wrap gap-1.5">
                {exhibits.map((ex) => {
                  const active = selectedExCodes.includes(ex.exhibitCode);
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => toggleCode(ex.exhibitCode, selectedExCodes, setSelectedExCodes)}
                      className={`px-2 py-1 text-[11px] font-mono rounded border cursor-pointer tabular-nums ${
                        active
                          ? 'bg-blue-900 text-white border-blue-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {ex.exhibitCode}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Submission</span>
          </button>
        </div>
      </form>

      {/* Submissions List */}
      {points.length === 0 ? (
        <div className="border border-slate-200 rounded-md p-8 text-center text-xs text-slate-500">
          No written submission points added yet. Keep legal argument separate from your sworn facts
          (Affidavit) by building a crisp numbered Outline of Submissions here.
        </div>
      ) : (
        <div className="space-y-3">
          {points.map((pt, idx) => (
            <article
              key={pt.id}
              className="border border-slate-200 rounded-md p-4 bg-white space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5 flex-1">
                  <h3 className="text-sm font-semibold text-slate-900">
                    <span className="font-mono text-xs text-blue-900 mr-2 tabular-nums">
                      {idx + 1}.
                    </span>
                    {pt.issueTitle}
                  </h3>
                  {pt.statutoryBasis && (
                    <p className="text-xs font-medium text-blue-900">{pt.statutoryBasis}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeletePoint(pt.id)}
                  aria-label={`Delete submission ${idx + 1}`}
                  className="p-1 text-slate-400 hover:text-red-700 cursor-pointer no-print"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <textarea
                rows={3}
                aria-label={`Edit submission ${idx + 1} argument`}
                value={pt.argumentBody}
                onChange={(e) => onUpdatePoint(pt.id, { argumentBody: e.target.value })}
                className="w-full px-3 py-2 text-xs text-slate-800 bg-slate-50/70 border border-slate-200 rounded-md leading-relaxed"
              />

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-slate-600 tabular-nums">
                {pt.linkedParagraphNumbers.length > 0 && (
                  <span>Affidavit: ¶{pt.linkedParagraphNumbers.join(', ¶')}</span>
                )}
                {pt.linkedExhibitCodes.length > 0 && (
                  <span>
                    Court Book:{' '}
                    {pt.linkedExhibitCodes
                      .map((code) => {
                        const range = pageRanges.get(code.toUpperCase());
                        return range ? `${code} (${range})` : code;
                      })
                      .join('; ')}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
