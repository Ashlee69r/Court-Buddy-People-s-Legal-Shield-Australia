import { FormEvent, useMemo, useState } from 'react';
import { ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import {
  AffidavitParagraph,
  EvidenceExhibit,
  OpposingContradiction,
  WitnessQuestion,
} from '../types/legal';

interface ContradictionMatrixSectionProps {
  opposingPartyName: string;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  contradictions: OpposingContradiction[];
  onAddContradiction: (entry: Omit<OpposingContradiction, 'id'>) => void;
  onDeleteContradiction: (id: string) => void;
  onSendToCrossExam?: (question: Omit<WitnessQuestion, 'id'>) => void;
}

const SEVERITIES: OpposingContradiction['severity'][] = ['Critical', 'Moderate', 'Minor'];

export function ContradictionMatrixSection({
  opposingPartyName,
  exhibits,
  paragraphs,
  contradictions,
  onAddContradiction,
  onDeleteContradiction,
  onSendToCrossExam,
}: ContradictionMatrixSectionProps) {
  const [sourceDoc, setSourceDoc] = useState('');
  const [opposingClaim, setOpposingClaim] = useState('');
  const [rebuttalFact, setRebuttalFact] = useState('');
  const [linkedExhibitCode, setLinkedExhibitCode] = useState('');
  const [linkedParagraphNumber, setLinkedParagraphNumber] = useState('');
  const [crossExamPrompt, setCrossExamPrompt] = useState('');
  const [severity, setSeverity] = useState<OpposingContradiction['severity']>('Critical');
  const [filterSeverity, setFilterSeverity] = useState<'All' | OpposingContradiction['severity']>('All');
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    if (filterSeverity === 'All') return contradictions;
    return contradictions.filter((c) => c.severity === filterSeverity);
  }, [contradictions, filterSeverity]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!opposingClaim.trim() || !rebuttalFact.trim()) return;
    const paraNum = parseInt(linkedParagraphNumber, 10);
    onAddContradiction({
      sourceDoc: sourceDoc.trim() || `${opposingPartyName || 'Opposing Party'} Response / Affidavit`,
      opposingClaim: opposingClaim.trim(),
      rebuttalFact: rebuttalFact.trim(),
      linkedExhibitCode: linkedExhibitCode || undefined,
      linkedParagraphNumber: Number.isFinite(paraNum) && paraNum > 0 ? paraNum : undefined,
      crossExamPrompt:
        crossExamPrompt.trim() ||
        `I put it to you that your statement in ${
          sourceDoc.trim() || 'your filed response'
        } is contradicted by ${
          linkedExhibitCode || 'the contemporaneous record'
        }, which confirms ${rebuttalFact.trim()} — do you accept that?`,
      severity,
    });
    setSourceDoc('');
    setOpposingClaim('');
    setRebuttalFact('');
    setLinkedExhibitCode('');
    setLinkedParagraphNumber('');
    setCrossExamPrompt('');
  };

  const handleSendQuestion = (entry: OpposingContradiction) => {
    if (!onSendToCrossExam) return;
    onSendToCrossExam({
      witnessId: 'opposing-party',
      mode: 'Cross-Examination',
      topic: `Impeachment: ${entry.sourceDoc}`,
      questionText: entry.crossExamPrompt,
      targetFact: `Rebuts "${entry.opposingClaim}" with ${entry.rebuttalFact}`,
      linkedExhibitCode: entry.linkedExhibitCode,
      asked: false,
    });
    setSentIds((prev) => ({ ...prev, [entry.id]: true }));
  };

  return (
    <section
      id="contradictions-matrix"
      aria-labelledby="contradictions-heading"
      className="bg-white border border-slate-200 rounded-md p-6 space-y-6"
    >
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Impeachment &amp; Rebuttal Workbench · Synced with Hearing Room Console
          </p>
          <h2 id="contradictions-heading" className="text-lg font-semibold text-slate-900">
            Opposing Case &amp; Contradiction Matrix
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Pinpoint inaccurate claims in the opposing party’s Defence, Affidavit, or correspondence directly beside the dated exhibit and paragraph that disproves them. Every logged contradiction appears in your Hearing Room Console and can be pushed straight into Cross-Examination.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0">
          {(['All', ...SEVERITIES] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setFilterSeverity(level)}
              className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                filterSeverity === level
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {/* Add Contradiction Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50/70 border border-slate-200 rounded-md p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label htmlFor="contra-source" className="block text-xs font-semibold text-slate-700 mb-1">
              Opposing Document &amp; Paragraph
            </label>
            <input
              id="contra-source"
              type="text"
              value={sourceDoc}
              onChange={(e) => setSourceDoc(e.target.value)}
              placeholder="e.g. Respondent Affidavit para 12"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="contra-exhibit" className="block text-xs font-semibold text-slate-700 mb-1">
              Contradicting Exhibit
            </label>
            <select
              id="contra-exhibit"
              value={linkedExhibitCode}
              onChange={(e) => setLinkedExhibitCode(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            >
              <option value="">None / Select EX-##</option>
              {exhibits.map((ex) => (
                <option key={ex.id} value={ex.exhibitCode}>
                  {ex.exhibitCode} — {ex.title.slice(0, 44)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="contra-para" className="block text-xs font-semibold text-slate-700 mb-1">
                My Para #
              </label>
              <select
                id="contra-para"
                value={linkedParagraphNumber}
                onChange={(e) => setLinkedParagraphNumber(e.target.value)}
                className="w-full px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
              >
                <option value="">Any</option>
                {paragraphs.map((p, idx) => (
                  <option key={p.id} value={String(idx + 1)}>
                    Para {idx + 1}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="contra-sev" className="block text-xs font-semibold text-slate-700 mb-1">
                Impact
              </label>
              <select
                id="contra-sev"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as OpposingContradiction['severity'])}
                className="w-full px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
              >
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="contra-claim" className="block text-xs font-semibold text-slate-700 mb-1">
              What the Opposing Party Claims (Quote or Summary)
            </label>
            <textarea
              id="contra-claim"
              rows={2}
              required
              value={opposingClaim}
              onChange={(e) => setOpposingClaim(e.target.value)}
              placeholder="e.g. Claims they were never notified of the leak before March 2026."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="contra-rebut" className="block text-xs font-semibold text-slate-700 mb-1">
              Objective Rebuttal Fact (Proven by Record)
            </label>
            <textarea
              id="contra-rebut"
              rows={2}
              required
              value={rebuttalFact}
              onChange={(e) => setRebuttalFact(e.target.value)}
              placeholder="e.g. Email EX-02 dated 14 Jan 2026 was opened and replied to by their property manager."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>
        </div>

        <div>
          <label htmlFor="contra-q" className="block text-xs font-semibold text-slate-700 mb-1">
            Planned Cross-Examination Question (optional — auto-drafted if blank)
          </label>
          <input
            id="contra-q"
            type="text"
            value={crossExamPrompt}
            onChange={(e) => setCrossExamPrompt(e.target.value)}
            placeholder="e.g. Turn to EX-02. That is your email reply dated 14 January 2026 acknowledging the leak, correct?"
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Log Contradiction</span>
          </button>
        </div>
      </form>

      {/* Matrix List */}
      {filtered.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-6 border border-dashed border-slate-200 rounded-md">
          No contradictions logged yet. Add claims from the opposing party’s Response or Affidavit above to build your courtroom rebuttal sheet.
        </p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((entry) => (
            <li
              key={entry.id}
              className="border border-slate-200 rounded-md p-4 space-y-3 bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      entry.severity === 'Critical'
                        ? 'text-red-800'
                        : entry.severity === 'Moderate'
                          ? 'text-amber-800'
                          : 'text-slate-600'
                    }`}
                  >
                    {entry.severity} Impact
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="font-semibold text-slate-900">{entry.sourceDoc}</span>
                  {entry.linkedExhibitCode && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono font-semibold text-blue-900">
                        Rebutted by {entry.linkedExhibitCode}
                      </span>
                    </>
                  )}
                  {entry.linkedParagraphNumber && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono text-slate-600">
                        Affidavit Para {entry.linkedParagraphNumber}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {onSendToCrossExam && (
                    <button
                      type="button"
                      onClick={() => handleSendQuestion(entry)}
                      disabled={sentIds[entry.id]}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 disabled:opacity-60 rounded cursor-pointer whitespace-nowrap"
                    >
                      {sentIds[entry.id] ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>Added to Cross-Exam</span>
                        </>
                      ) : (
                        <>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Push to Cross-Exam</span>
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteContradiction(entry.id)}
                    aria-label="Delete contradiction entry"
                    className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-red-50/40 border border-red-100 rounded p-3 space-y-1">
                  <p className="font-semibold text-red-900">Opposing Statement</p>
                  <p className="text-slate-800 leading-relaxed">{entry.opposingClaim}</p>
                </div>
                <div className="bg-emerald-50/40 border border-emerald-100 rounded p-3 space-y-1">
                  <p className="font-semibold text-emerald-900">Objective Rebuttal</p>
                  <p className="text-slate-800 leading-relaxed">{entry.rebuttalFact}</p>
                </div>
              </div>

              <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                <strong className="font-semibold text-slate-900">Put in Cross-Examination:</strong>{' '}
                &ldquo;{entry.crossExamPrompt}&rdquo;
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
