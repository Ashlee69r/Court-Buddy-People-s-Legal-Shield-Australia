import { FormEvent, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  FileText,
  Pencil,
  Plus,
  Printer,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeCourtBookPageRanges,
  formatAustralianDate,
  WITNESS_QUESTION_TEMPLATES,
} from '../data/australianLegalData';
import {
  AffidavitParagraph,
  CaseProfile,
  ClaimLineItem,
  EvidenceExhibit,
  OpposingContradiction,
  QuestionMode,
  ScottScheduleResponse,
  WitnessQuestion,
  WitnessRecord,
} from '../types/legal';

function sanitizePdfText(input: string): string {
  return (input || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '');
}

interface CrossExaminationPlannerProps {
  profile?: CaseProfile;
  opposingPartyName: string;
  witnesses: WitnessRecord[];
  exhibits: EvidenceExhibit[];
  paragraphs?: AffidavitParagraph[];
  claimItems?: ClaimLineItem[];
  scottResponses?: Record<string, ScottScheduleResponse>;
  contradictions?: OpposingContradiction[];
  questions: WitnessQuestion[];
  onAddQuestion: (question: Omit<WitnessQuestion, 'id'>) => void;
  onUpdateQuestion: (id: string, patch: Partial<Omit<WitnessQuestion, 'id'>>) => void;
  onDeleteQuestion: (id: string) => void;
  onMoveQuestion: (id: string, direction: -1 | 1) => void;
}

const QUESTION_MODES: QuestionMode[] = ['Cross-Examination', 'Examination-in-Chief'];

function evaluateQuestionHygiene(text: string, mode: QuestionMode): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const questionMarks = (trimmed.match(/\?/g) ?? []).length;
  if (questionMarks > 1) {
    return 'Compound question: split into single-fact questions (one "?" per question) so the witness cannot evade part of it.';
  }

  if (
    /\b(are you lying|you'?re lying|you'?re making this up|how could you possibly|don'?t you think that'?s ridiculous|isn'?t it absurd|admit you lied)\b/i.test(
      trimmed
    )
  ) {
    return 'Improper / argumentative phrasing (Evidence Act s 41): avoid accusing the witness of lying—put the contradictory date or exhibit neutrally and let the Bench assess credibility.';
  }

  if (mode === 'Examination-in-Chief') {
    if (
      /\b(isn't it true|didn't you|wasn't it|correct\?|right\?|would you agree)\b/i.test(
        trimmed
      )
    ) {
      return 'Leading phrasing caution (Evidence Act s 37): avoid leading questions during Examination-in-Chief of your own witness—use "What", "When", or "How".';
    }
  } else {
    if (/^(why|how did you feel|can you explain why)\b/i.test(trimmed)) {
      return 'Open-ended cross-examination caution: asking "Why" invites a long speech—prefer short closed factual propositions anchored to an exhibit.';
    }
  }

  return null;
}

export function CrossExaminationPlanner({
  profile,
  opposingPartyName,
  witnesses,
  exhibits,
  paragraphs = [],
  claimItems = [],
  scottResponses = {},
  contradictions = [],
  questions,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onMoveQuestion,
}: CrossExaminationPlannerProps) {
  const [selectedWitnessId, setSelectedWitnessId] = useState<string>('all');
  const [modeFilter, setModeFilter] = useState<'All' | QuestionMode>('All');
  const [copiedScript, setCopiedScript] = useState(false);
  const [browneOpen, setBrowneOpen] = useState(true);

  const [formWitnessId, setFormWitnessId] = useState<string>('opposing-party');
  const [formMode, setFormMode] = useState<QuestionMode>('Cross-Examination');
  const [formTopic, setFormTopic] = useState('');
  const [formQuestion, setFormQuestion] = useState('');
  const [formTargetFact, setFormTargetFact] = useState('');
  const [formExhibitCode, setFormExhibitCode] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    witnessId: string;
    mode: QuestionMode;
    topic: string;
    questionText: string;
    targetFact: string;
    linkedExhibitCode: string;
  } | null>(null);
  const [openAnswerIds, setOpenAnswerIds] = useState<Record<string, boolean>>({});

  const startEditQuestion = (q: WitnessQuestion) => {
    setEditingId(q.id);
    setEditDraft({
      witnessId: q.witnessId,
      mode: q.mode,
      topic: q.topic,
      questionText: q.questionText,
      targetFact: q.targetFact,
      linkedExhibitCode: q.linkedExhibitCode || '',
    });
  };

  const saveEditQuestion = (id: string) => {
    if (!editDraft || !editDraft.questionText.trim()) return;
    onUpdateQuestion(id, {
      witnessId: editDraft.witnessId,
      mode: editDraft.mode,
      topic: editDraft.topic.trim() || 'Factual Point',
      questionText: editDraft.questionText.trim(),
      targetFact: editDraft.targetFact.trim(),
      linkedExhibitCode: editDraft.linkedExhibitCode || undefined,
    });
    setEditingId(null);
    setEditDraft(null);
  };

  const pageRangeByCode = useMemo(() => computeCourtBookPageRanges(exhibits), [exhibits]);
  const exhibitByCode = useMemo(
    () => new Map(exhibits.map((ex) => [ex.exhibitCode.trim().toUpperCase(), ex])),
    [exhibits]
  );

  const witnessOptions = useMemo(() => {
    const opposingLabel = opposingPartyName.trim()
      ? `${opposingPartyName.trim()} (Opposing Party / Witness)`
      : 'Opposing Party / Opposing Witness';
    return [
      { id: 'opposing-party', label: opposingLabel },
      ...witnesses.map((w) => ({
        id: w.id,
        label: `${w.fullName} (${w.relationshipOrRole})`,
      })),
    ];
  }, [opposingPartyName, witnesses]);

  const witnessLabelById = useMemo(
    () => new Map(witnessOptions.map((o) => [o.id, o.label])),
    [witnessOptions]
  );

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (selectedWitnessId !== 'all' && q.witnessId !== selectedWitnessId) return false;
      if (modeFilter !== 'All' && q.mode !== modeFilter) return false;
      return true;
    });
  }, [questions, selectedWitnessId, modeFilter]);

  const askedCount = questions.filter((q) => q.asked).length;
  const draftHygieneNote = evaluateQuestionHygiene(formQuestion, formMode);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!formQuestion.trim()) return;
    onAddQuestion({
      witnessId: formWitnessId,
      mode: formMode,
      topic: formTopic.trim() || 'Factual Point',
      questionText: formQuestion.trim(),
      targetFact: formTargetFact.trim(),
      linkedExhibitCode: formExhibitCode || undefined,
      asked: false,
    });
    setFormTopic('');
    setFormQuestion('');
    setFormTargetFact('');
    setFormExhibitCode('');
  };

  const handleCopyScript = () => {
    const lines: string[] = [
      'WITNESS QUESTIONING & CROSS-EXAMINATION SCRIPT',
      '================================================================================',
      ...filteredQuestions.map((q, idx) => {
        const who = witnessLabelById.get(q.witnessId) ?? 'Witness';
        const code = q.linkedExhibitCode?.trim().toUpperCase();
        const ex = code ? exhibitByCode.get(code) : undefined;
        const pageRange = code ? pageRangeByCode.get(code) : undefined;
        const exhibitLine = ex
          ? `   Put Exhibit: [${ex.exhibitCode}] ${ex.title} (${formatAustralianDate(ex.date)}${pageRange ? `, Court Book ${pageRange}` : ''})`
          : '';
        const targetLine = q.targetFact ? `   Target Fact: ${q.targetFact}` : '';
        const answerLine = q.witnessAnswer?.trim()
          ? `   Recorded Answer / Admission: ${q.witnessAnswer.trim()}`
          : '';
        return [
          `${String(idx + 1).padStart(2, '0')}. [${q.mode}] ${who} — ${q.topic}`,
          `   Q: "${q.questionText}"`,
          exhibitLine,
          targetLine,
          answerLine,
        ]
          .filter(Boolean)
          .join('\n');
      }),
    ];
    if (navigator.clipboard) {
      navigator.clipboard.writeText(lines.join('\n\n')).catch(() => {});
    }
    setCopiedScript(true);
    window.setTimeout(() => setCopiedScript(false), 1800);
  };

  const handleDownloadScriptPdf = () => {
    if (filteredQuestions.length === 0) return;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
    const marginL = 16;
    const contentW = 210 - marginL * 2;
    let y = 16;

    doc.setFillColor(15, 23, 42);
    doc.rect(marginL, y, contentW, 16, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(255, 255, 255);
    doc.text('WITNESS EXAMINATION & CROSS-EXAMINATION SCRIPT', marginL + 4, y + 6.5);
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(203, 213, 225);
    doc.text(
      sanitizePdfText(
        `MATTER: ${profile?.caseTitle || 'COURT MATTER'}  |  FILE: ${profile?.fileNumber || 'PENDING'}  |  ${filteredQuestions.length} QUESTIONS`
      ).slice(0, 102),
      marginL + 4,
      y + 12.5
    );
    y += 22;

    filteredQuestions.forEach((q, idx) => {
      const who = witnessLabelById.get(q.witnessId) ?? 'Witness';
      const code = q.linkedExhibitCode?.trim().toUpperCase();
      const ex = code ? exhibitByCode.get(code) : undefined;
      const pageRange = code ? pageRangeByCode.get(code) : undefined;

      if (y > 252) {
        doc.addPage();
        y = 18;
      }

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.rect(marginL, y, contentW, 6.2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 58, 138);
      doc.text(
        sanitizePdfText(
          `${q.asked ? '[X]' : '[ ]'} Q${String(idx + 1).padStart(2, '0')}  |  ${q.mode.toUpperCase()}  |  ${who}  |  ${q.topic}`
        ).slice(0, 98),
        marginL + 2.5,
        y + 4.2
      );
      y += 9;

      doc.setFont('times', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      const qLines = doc.splitTextToSize(sanitizePdfText(`"${q.questionText}"`), contentW - 2) as string[];
      doc.text(qLines, marginL + 1, y, { lineHeightFactor: 1.35 });
      y += qLines.length * 4.6 + 1.2;

      if (ex) {
        doc.setFont('courier', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(30, 58, 138);
        doc.text(
          sanitizePdfText(
            `Put Exhibit: ${ex.exhibitCode} (${pageRange || `${ex.pageCount}p`}) - ${ex.title} [${formatAustralianDate(ex.date)}]`
          ).slice(0, 100),
          marginL + 1,
          y
        );
        y += 4.3;
      }

      if (q.targetFact) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        const targetLines = doc.splitTextToSize(sanitizePdfText(`Target Fact: ${q.targetFact}`), contentW - 2) as string[];
        doc.text(targetLines, marginL + 1, y);
        y += targetLines.length * 3.9 + 1;
      }

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      const ansText = q.witnessAnswer?.trim()
        ? `Witness Answer: ${q.witnessAnswer.trim()}`
        : 'Witness Answer / Admission: ________________________________________________________________';
      const ansLines = doc.splitTextToSize(sanitizePdfText(ansText), contentW - 2) as string[];
      doc.text(ansLines, marginL + 1, y);
      y += ansLines.length * 4.2 + 4.5;
    });

    const slug = (profile?.fileNumber || profile?.caseTitle || 'script')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40);
    doc.save(`cross-examination-script-${slug || 'matter'}.pdf`);
  };

  const showSection102NaNotice =
    profile?.matterCategory === 'Family & Parenting' ||
    profile?.matterCategory === 'Personal Safety / Intervention';

  return (
    <div className="space-y-6">
      {/* Summary & Action Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <p className="text-xs text-slate-600 tabular-nums">
          Planned Questions: <strong className="font-mono text-slate-900">{questions.length}</strong>
          <span aria-hidden="true" className="mx-2 text-slate-300">
            ·
          </span>
          Rehearsed / Asked:{' '}
          <strong className="font-mono text-slate-900">
            {askedCount}/{questions.length}
          </strong>
          <span aria-hidden="true" className="mx-2 text-slate-300">
            ·
          </span>
          Rule: One clear fact per question, anchored to a Court Book page
        </p>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleCopyScript}
            disabled={filteredQuestions.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-md cursor-pointer whitespace-nowrap"
          >
            {copiedScript ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied Script</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Script</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Questions</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadScriptPdf}
            disabled={filteredQuestions.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 disabled:opacity-40 rounded-md cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download Script PDF</span>
          </button>
        </div>
      </div>

      {/* Family Law Act s 102NA Statutory Ban on Personal Cross-Examination */}
      {showSection102NaNotice && (
        <div className="px-4 py-3.5 bg-red-50/75 border border-red-200 rounded-md flex items-start gap-2.5 text-xs text-red-950 leading-relaxed">
          <ShieldAlert className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">
              Family Law Act 1975 (Cth) s 102NA — Statutory Ban on Personal Cross-Examination
            </p>
            <p>
              Where allegations of family violence exist and a final protection order, conviction,
              or court order applies under <strong>s 102NA</strong>, an unrepresented party is
              legally <strong>prohibited from personally cross-examining</strong> the other party.
              Apply early to Legal Aid&apos;s{' '}
              <strong>Family Violence and Cross-Examination of Parties Scheme</strong> for a funded
              lawyer to ask these questions on your behalf, and ensure every factual denial is
              explicitly set out in your sworn affidavit to protect your case under{' '}
              <em>Browne v Dunn</em>.
            </p>
          </div>
        </div>
      )}

      {/* Rule in Browne v Dunn Cross-Examination Audit */}
      {(() => {
        const crossQuestions = questions.filter((q) => q.mode === 'Cross-Examination');
        const coveredCodes = new Set(
          crossQuestions
            .map((q) => q.linkedExhibitCode?.trim().toUpperCase())
            .filter(Boolean) as string[]
        );
        const crossTextBlob = crossQuestions
          .map((q) => `${q.topic} ${q.questionText} ${q.targetFact}`.toLowerCase())
          .join(' ');

        const unputItems: Array<{
          key: string;
          sourceLabel: string;
          summary: string;
          exhibitCode?: string;
          suggestedQuestion: string;
        }> = [];

        // 1. Disputed Scott Schedule claim items
        for (const item of claimItems) {
          const resp = scottResponses[item.id];
          if (resp && resp.status === 'In Dispute') {
            const code = item.linkedExhibitCode?.trim().toUpperCase();
            const descAnchor = item.description.trim().toLowerCase().slice(0, 18);
            const covered =
              (Boolean(code) && coveredCodes.has(code as string)) ||
              (descAnchor.length >= 6 && crossTextBlob.includes(descAnchor));
            if (!covered) {
              unputItems.push({
                key: `scott-${item.id}`,
                sourceLabel: 'Disputed Scott Schedule Item',
                summary: `${item.description} ($${item.amount.toFixed(2)})`,
                exhibitCode: item.linkedExhibitCode,
                suggestedQuestion: `I put it to you that the loss of $${item.amount.toFixed(2)} for "${item.description}" directly resulted from the matters shown in ${
                  item.linkedExhibitCode || 'the annexed records'
                } — do you agree or disagree?`,
              });
            }
          }
        }

        // 2. Logged Opposing Contradictions
        for (const c of contradictions) {
          const code = c.linkedExhibitCode?.trim().toUpperCase();
          const claimAnchor = c.opposingClaim.trim().toLowerCase().slice(0, 18);
          const covered =
            (Boolean(code) && coveredCodes.has(code as string)) ||
            (claimAnchor.length >= 6 && crossTextBlob.includes(claimAnchor));
          if (!covered) {
            unputItems.push({
              key: `contra-${c.id}`,
              sourceLabel: `Opposing Contradiction (${c.sourceDoc})`,
              summary: c.opposingClaim,
              exhibitCode: c.linkedExhibitCode,
              suggestedQuestion:
                c.crossExamPrompt.trim() ||
                `I put it to you that your statement in ${c.sourceDoc} is inconsistent with ${
                  c.linkedExhibitCode || 'the contemporaneous record'
                }, which shows ${c.rebuttalFact} — do you accept that?`,
            });
          }
        }

        // 3. Key Affidavit Paragraphs with linked exhibits
        paragraphs.forEach((p, idx) => {
          const codes = p.linkedExhibitCodes?.length
            ? p.linkedExhibitCodes
            : p.linkedExhibitCode
              ? [p.linkedExhibitCode]
              : [];
          const primaryCode = codes[0]?.trim().toUpperCase();
          if (primaryCode && !coveredCodes.has(primaryCode) && unputItems.length < 6) {
            unputItems.push({
              key: `para-${p.id}`,
              sourceLabel: `Affidavit Para ${idx + 1} (${primaryCode})`,
              summary: p.heading || p.body.slice(0, 80),
              exhibitCode: primaryCode,
              suggestedQuestion: `Please turn to Exhibit ${primaryCode}. I put it to you that on the date shown in ${primaryCode}, ${
                (p.heading || 'the event set out in my affidavit').toLowerCase()
              } occurred as recorded — do you agree?`,
            });
          }
        });

        const handleAddAllUnput = () => {
          for (const gap of unputItems) {
            onAddQuestion({
              witnessId: 'opposing-party',
              mode: 'Cross-Examination',
              topic: gap.sourceLabel,
              questionText: gap.suggestedQuestion,
              targetFact: `Browne v Dunn compliance: put ${gap.summary}`,
              linkedExhibitCode: gap.exhibitCode,
              asked: false,
            });
          }
        };

        return (
          <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3 no-print">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-slate-900">
                  Rule in <em>Browne v Dunn</em> Compliance Check (Fairness in Cross-Examination)
                </p>
                <p className="text-[11px] text-slate-500">
                  Before arguing in closing that an opposing witness should be disbelieved, you must put your contradictory fact or exhibit to them during cross-examination.
                </p>
              </div>
              <div className="flex items-center gap-3">
                {browneOpen && unputItems.length >= 2 && (
                  <button
                    type="button"
                    onClick={handleAddAllUnput}
                    className="px-2.5 py-1 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer whitespace-nowrap"
                  >
                    + Add All {unputItems.length} Points
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBrowneOpen((v) => !v)}
                  className="text-xs font-medium text-blue-900 hover:underline cursor-pointer whitespace-nowrap"
                >
                  {browneOpen
                    ? 'Hide Audit'
                    : unputItems.length > 0
                      ? `Show ${unputItems.length} Unput ${unputItems.length === 1 ? 'Point' : 'Points'}`
                      : 'All Key Points Covered'}
                </button>
              </div>
            </div>

            {browneOpen && (
              unputItems.length === 0 ? (
                <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-3 py-2">
                  All disputed Scott Schedule items, opposing contradictions, and key exhibited facts are currently covered by at least one Cross-Examination question.
                </p>
              ) : (
                <ul className="space-y-2 border-t border-slate-100 pt-3">
                  {unputItems.map((gap) => (
                    <li
                      key={gap.key}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-amber-50/50 border border-amber-200 rounded-md px-3.5 py-2.5 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-semibold text-amber-950">
                          Not yet put in cross-examination · {gap.sourceLabel}
                        </p>
                        <p className="text-slate-700 truncate">{gap.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onAddQuestion({
                            witnessId: 'opposing-party',
                            mode: 'Cross-Examination',
                            topic: gap.sourceLabel,
                            questionText: gap.suggestedQuestion,
                            targetFact: `Browne v Dunn compliance: put ${gap.summary}`,
                            linkedExhibitCode: gap.exhibitCode,
                            asked: false,
                          })
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                      >
                        + Add &ldquo;I Put It To You&rdquo; Question
                      </button>
                    </li>
                  ))}
                </ul>
              )
            )}
          </div>
        );
      })()}

      {/* Add Question Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50/70 border border-slate-200 rounded-md p-4 sm:p-5 space-y-4 no-print"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2.5">
          <h3 className="text-sm font-semibold text-slate-900">
            Draft Witness Question (Anchored to Evidence)
          </h3>
          <span className="text-[11px] text-slate-500">
            Cross-Examination: short closed facts · Examination-in-Chief: open non-leading prompts
          </span>
        </div>

        {/* Quick Australian Questioning Templates */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[11px] font-medium text-slate-500">Insert template:</span>
          {WITNESS_QUESTION_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                setFormMode(tpl.mode);
                setFormTopic(tpl.topic);
                setFormQuestion(tpl.questionText);
                setFormTargetFact(tpl.targetFact);
              }}
              className="px-2.5 py-1 text-[11px] font-medium text-blue-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer whitespace-nowrap"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
          <div className="sm:col-span-5">
            <label htmlFor="xq-witness" className="block text-xs font-semibold text-slate-700 mb-1">
              Witness Being Questioned
            </label>
            <select
              id="xq-witness"
              value={formWitnessId}
              onChange={(e) => {
                const nextId = e.target.value;
                setFormWitnessId(nextId);
                setFormMode(
                  nextId === 'opposing-party' ? 'Cross-Examination' : 'Examination-in-Chief'
                );
              }}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            >
              {witnessOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="xq-mode" className="block text-xs font-semibold text-slate-700 mb-1">
              Examination Stage
            </label>
            <select
              id="xq-mode"
              value={formMode}
              onChange={(e) => setFormMode(e.target.value as QuestionMode)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            >
              {QUESTION_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="xq-exhibit" className="block text-xs font-semibold text-slate-700 mb-1">
              Put Exhibit to Witness (optional)
            </label>
            <select
              id="xq-exhibit"
              value={formExhibitCode}
              onChange={(e) => setFormExhibitCode(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            >
              <option value="">No exhibit attached</option>
              {exhibits.map((ex) => {
                const range = pageRangeByCode.get(ex.exhibitCode.trim().toUpperCase());
                return (
                  <option key={ex.id} value={ex.exhibitCode}>
                    {ex.exhibitCode} ({range || `${ex.pageCount} pp.`}) — {ex.title}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="sm:col-span-5">
            <label htmlFor="xq-topic" className="block text-xs font-semibold text-slate-700 mb-1">
              Topic / Issue Heading
            </label>
            <input
              id="xq-topic"
              type="text"
              value={formTopic}
              onChange={(e) => setFormTopic(e.target.value)}
              placeholder="e.g., Date of first written notice"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>

          <div className="sm:col-span-7">
            <label htmlFor="xq-target" className="block text-xs font-semibold text-slate-700 mb-1">
              Target Admission / Fact Proved
            </label>
            <input
              id="xq-target"
              type="text"
              value={formTargetFact}
              onChange={(e) => setFormTargetFact(e.target.value)}
              placeholder="e.g., Confirm respondent knew about the water leak 15 days before inspection"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>

          <div className="sm:col-span-12">
            <label
              htmlFor="xq-question"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Exact Question to Ask <span className="text-red-700">*</span>
            </label>
            <textarea
              id="xq-question"
              rows={2}
              required
              value={formQuestion}
              onChange={(e) => setFormQuestion(e.target.value)}
              placeholder={
                formMode === 'Cross-Examination'
                  ? 'e.g., On 14 August 2026 you received the email shown at Court Book page 15, correct?'
                  : 'e.g., What did you observe when you inspected the bathroom wall on 29 August 2026?'
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
            {draftHygieneNote && (
              <p className="mt-1.5 text-xs text-amber-800 flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{draftHygieneNote}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Question to Script</span>
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      {questions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter questions by witness"
              value={selectedWitnessId}
              onChange={(e) => setSelectedWitnessId(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-800 cursor-pointer"
            >
              <option value="all">All witnesses ({questions.length})</option>
              {witnessOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div
              role="group"
              aria-label="Filter by examination mode"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md"
            >
              {(['All', ...QUESTION_MODES] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModeFilter(m)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    modeFilter === m
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Question Script List */}
      {filteredQuestions.length === 0 ? (
        <div className="border border-dashed border-slate-300 rounded-md p-8 text-center space-y-1.5">
          <p className="text-sm font-semibold text-slate-900">
            No planned questions for this selection yet
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Draft short, single-fact questions above and link each one to the exact Exhibit ID and
            Court Book page you will put to the witness.
          </p>
        </div>
      ) : (
        <ol className="divide-y divide-slate-200 border border-slate-200 rounded-md bg-white">
          {filteredQuestions.map((q, idx) => {
            const who = witnessLabelById.get(q.witnessId) ?? 'Witness';
            const code = q.linkedExhibitCode?.trim().toUpperCase();
            const ex = code ? exhibitByCode.get(code) : undefined;
            const pageRange = code ? pageRangeByCode.get(code) : undefined;
            const hygieneNote = evaluateQuestionHygiene(q.questionText, q.mode);

            const isEditing = editingId === q.id && editDraft !== null;
            const showAnswerBox = Boolean(
              openAnswerIds[q.id] || q.asked || (q.witnessAnswer && q.witnessAnswer.trim())
            );

            if (isEditing && editDraft) {
              const editHygiene = evaluateQuestionHygiene(editDraft.questionText, editDraft.mode);
              return (
                <li key={q.id} className="p-4 sm:p-5 bg-blue-50/40 space-y-3 no-print">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Witness
                      </label>
                      <select
                        value={editDraft.witnessId}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, witnessId: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-900"
                      >
                        {witnessOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Stage
                      </label>
                      <select
                        value={editDraft.mode}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, mode: e.target.value as QuestionMode })
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-900"
                      >
                        {QUESTION_MODES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Linked Exhibit
                      </label>
                      <select
                        value={editDraft.linkedExhibitCode}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, linkedExhibitCode: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 font-mono bg-white border border-slate-300 rounded text-slate-900"
                      >
                        <option value="">No exhibit attached</option>
                        {exhibits.map((itemEx) => (
                          <option key={itemEx.id} value={itemEx.exhibitCode}>
                            {itemEx.exhibitCode} — {itemEx.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Topic
                      </label>
                      <input
                        type="text"
                        value={editDraft.topic}
                        onChange={(e) => setEditDraft({ ...editDraft, topic: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-7">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Target Admission / Fact Proved
                      </label>
                      <input
                        type="text"
                        value={editDraft.targetFact}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, targetFact: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-12">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Exact Question
                      </label>
                      <textarea
                        rows={2}
                        value={editDraft.questionText}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, questionText: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded text-slate-900"
                      />
                      {editHygiene && (
                        <p className="mt-1 text-xs text-amber-800 flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{editHygiene}</span>
                        </p>
                      )}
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
                      onClick={() => saveEditQuestion(q.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Save Question</span>
                    </button>
                  </div>
                </li>
              );
            }

            return (
              <li
                key={q.id}
                className="p-4 sm:p-5 space-y-2.5 print-avoid-break"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
                      <span className="font-mono font-semibold text-blue-900 tabular-nums">
                        Q{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span
                        className={
                          q.mode === 'Cross-Examination'
                            ? 'font-semibold text-amber-800'
                            : 'font-semibold text-slate-800'
                        }
                      >
                        {q.mode}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-600 font-medium">{who}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-500">{q.topic}</span>
                    </div>

                    <p
                      className={`text-sm font-medium leading-relaxed ${
                        q.asked ? 'text-slate-400 line-through' : 'text-slate-900'
                      }`}
                    >
                      &ldquo;{q.questionText}&rdquo;
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 no-print">
                    <button
                      type="button"
                      onClick={() => onUpdateQuestion(q.id, { asked: !q.asked })}
                      aria-pressed={q.asked}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        q.asked
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {q.asked && <Check className="w-3 h-3" aria-hidden="true" />}
                      <span>{q.asked ? 'Asked' : 'Mark Asked'}</span>
                    </button>

                    {!showAnswerBox && (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenAnswerIds((prev) => ({ ...prev, [q.id]: true }))
                        }
                        className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-blue-900 rounded cursor-pointer whitespace-nowrap"
                      >
                        + Note
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => startEditQuestion(q)}
                      aria-label="Edit question"
                      className="p-1.5 text-slate-400 hover:text-blue-900 rounded cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveQuestion(q.id, -1)}
                      aria-label="Move question up"
                      className="p-1.5 text-slate-400 hover:text-slate-800 rounded cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveQuestion(q.id, 1)}
                      aria-label="Move question down"
                      className="p-1.5 text-slate-400 hover:text-slate-800 rounded cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteQuestion(q.id)}
                      aria-label="Delete question"
                      className="p-1.5 text-slate-400 hover:text-red-700 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {(ex || q.targetFact || hygieneNote || showAnswerBox) && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                    {ex && (
                      <p className="text-slate-700 tabular-nums">
                        <strong className="font-mono text-blue-900">
                          Put {ex.exhibitCode}
                        </strong>
                        {pageRange ? ` (Court Book ${pageRange})` : ''} · {ex.title} (
                        {formatAustralianDate(ex.date)})
                      </p>
                    )}
                    {q.targetFact && (
                      <p className="text-slate-600">
                        <span className="font-semibold text-slate-700">Target admission:</span>{' '}
                        {q.targetFact}
                      </p>
                    )}
                    {showAnswerBox && (
                      <div className="pt-1">
                        <label
                          htmlFor={`ans-${q.id}`}
                          className="block text-[11px] font-semibold text-slate-700 mb-1"
                        >
                          Recorded Witness Answer / Concession (Hearing Note)
                        </label>
                        <input
                          id={`ans-${q.id}`}
                          type="text"
                          value={q.witnessAnswer || ''}
                          onChange={(e) =>
                            onUpdateQuestion(q.id, { witnessAnswer: e.target.value })
                          }
                          placeholder="Jot down the witness's exact concession or denial for your closing submissions..."
                          className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                        />
                      </div>
                    )}
                    {hygieneNote && !q.asked && (
                      <p className="text-amber-800 flex items-start gap-1.5 pt-0.5">
                        <AlertTriangle
                          className="w-3.5 h-3.5 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{hygieneNote}</span>
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
