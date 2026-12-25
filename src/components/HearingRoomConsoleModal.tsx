import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  FileText,
  Gavel,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scale,
  Search,
  X,
} from 'lucide-react';
import {
  BENCH_RESPONSE_SCRIPTS,
  buildExhibitPageRangeMap,
  formatAustralianDate,
  getSpokenAddressForCourtTier,
} from '../data/australianLegalData';
import {
  CaseProfile,
  EvidenceExhibit,
  ExhibitTenderStatus,
  HearingDayNote,
  HearingNoteKind,
  OpposingContradiction,
  OpposingObjectionEntry,
  OralOutline,
  SubmissionPoint,
  WitnessQuestion,
  WitnessRecord,
} from '../types/legal';
import { OBJECTION_GROUNDS_PLAYBOOK } from './EvidentiaryObjectionsSection';

interface HearingRoomConsoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  oralOutline: OralOutline;
  witnesses: WitnessRecord[];
  witnessQuestions: WitnessQuestion[];
  contradictions?: OpposingContradiction[];
  submissionPoints?: SubmissionPoint[];
  objections?: OpposingObjectionEntry[];
  hearingNotes: HearingDayNote[];
  onAddHearingNote: (note: Omit<HearingDayNote, 'id'>) => void;
  onToggleQuestionAsked: (id: string, asked: boolean) => void;
  onOpenDutyLawyerCard?: () => void;
}

type LeftPanelTab =
  | 'oral'
  | 'submissions'
  | 'questions'
  | 'contradictions'
  | 'objections'
  | 'bench';

const TIMER_PRESETS = [
  { label: '2m', seconds: 120 },
  { label: '3m', seconds: 180 },
  { label: '5m', seconds: 300 },
  { label: '10m', seconds: 600 },
];

export function HearingRoomConsoleModal({
  isOpen,
  onClose,
  profile,
  exhibits,
  oralOutline,
  witnesses,
  witnessQuestions,
  contradictions = [],
  submissionPoints = [],
  objections = [],
  hearingNotes,
  onAddHearingNote,
  onToggleQuestionAsked,
  onOpenDutyLawyerCard,
}: HearingRoomConsoleModalProps) {
  const [leftTab, setLeftTab] = useState<LeftPanelTab>('oral');
  const [exhibitFilter, setExhibitFilter] = useState('');
  const [presetSeconds, setPresetSeconds] = useState(180);
  const [timerSeconds, setTimerSeconds] = useState(180);
  const [timerRunning, setTimerRunning] = useState(false);

  // Quick note form
  const [noteKind, setNoteKind] = useState<HearingNoteKind>('Bench Direction');
  const [noteText, setNoteText] = useState('');
  const [noteExCode, setNoteExCode] = useState('');
  const [noteMarking, setNoteMarking] = useState('');
  const [noteTenderStatus, setNoteTenderStatus] = useState<ExhibitTenderStatus>('Admitted');
  const noteInputRef = useRef<HTMLInputElement | null>(null);

  const { salutation, forumLabel } = useMemo(
    () => getSpokenAddressForCourtTier(profile.courtTier),
    [profile.courtTier]
  );

  const pageRanges = useMemo(() => buildExhibitPageRangeMap(exhibits), [exhibits]);

  // Derive latest live tender status per exhibit code from hearingNotes
  const tenderStatusByCode = useMemo(() => {
    const map = new Map<string, { status: ExhibitTenderStatus; marking?: string }>();
    for (const note of hearingNotes) {
      if (note.kind === 'Exhibit Tendered' && note.linkedExhibitCode && note.tenderStatus) {
        map.set(note.linkedExhibitCode.toUpperCase(), {
          status: note.tenderStatus,
          marking: note.courtMarking,
        });
      }
    }
    return map;
  }, [hearingNotes]);

  const sortedExhibits = useMemo(() => {
    const q = exhibitFilter.trim().toLowerCase();
    return [...exhibits]
      .sort((a, b) => a.date.localeCompare(b.date))
      .filter((ex) => {
        if (!q) return true;
        return (
          ex.exhibitCode.toLowerCase().includes(q) ||
          ex.title.toLowerCase().includes(q) ||
          ex.factProved.toLowerCase().includes(q)
        );
      });
  }, [exhibits, exhibitFilter]);

  const witnessLookup = useMemo(
    () => new Map(witnesses.map((w) => [w.id, w.fullName])),
    [witnesses]
  );

  const personalizedScripts = useMemo(() => {
    const possessiveForum = forumLabel === 'the Tribunal' ? 'Tribunal’s' : 'Court’s';
    const opposingRole =
      profile.litigantRole === 'Applicant / Plaintiff' ? 'Respondent' : 'Applicant';
    return BENCH_RESPONSE_SCRIPTS.map((script) => ({
      ...script,
      renderedText: script.spokenScript
        .replace(/\[Your Honour \/ Member\]/g, salutation)
        .replace(/\[Court’s \/ Tribunal’s\]/g, possessiveForum)
        .replace(/\[Respondent \/ Applicant\]/g, opposingRole),
    }));
  }, [salutation, forumLabel, profile.litigantRole]);

  useEffect(() => {
    if (!isOpen || !timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, timerRunning]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const secs = String(timerSeconds % 60).padStart(2, '0');

  const handleSelectPreset = (seconds: number) => {
    setTimerRunning(false);
    setPresetSeconds(seconds);
    setTimerSeconds(seconds);
  };

  const handleQuickTenderExhibit = (ex: EvidenceExhibit) => {
    setNoteKind('Exhibit Tendered');
    setNoteExCode(ex.exhibitCode);
    setNoteTenderStatus('Admitted');
    setNoteText(`Tendered ${ex.exhibitCode} (${ex.title})`);
    window.requestAnimationFrame(() => {
      noteInputRef.current?.focus();
    });
  };

  const handleLogNote = (e: FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    const nowTime = new Date().toLocaleTimeString('en-AU', {
      hour: '2-digit',
      minute: '2-digit',
    });
    onAddHearingNote({
      timestamp: nowTime,
      kind: noteKind,
      text: noteText.trim(),
      linkedExhibitCode: noteExCode || undefined,
      courtMarking:
        noteKind === 'Exhibit Tendered' && noteMarking.trim() ? noteMarking.trim() : undefined,
      tenderStatus: noteKind === 'Exhibit Tendered' ? noteTenderStatus : undefined,
    });
    setNoteText('');
    setNoteMarking('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Distraction-Free Hearing Room Console"
      className="fixed inset-0 z-50 bg-slate-100 flex flex-col no-print"
    >
      {/* Top Bar */}
      <header className="bg-slate-900 text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="min-w-0">
          <p className="text-[11px] font-mono text-slate-300 uppercase tracking-wide">
            Hearing Room Console · Address Presiding Officer as {salutation}
          </p>
          <h2 className="text-sm sm:text-base font-semibold truncate">
            {profile.caseTitle || 'Untitled Matter'}
            {profile.fileNumber ? ` · ${profile.fileNumber}` : ''}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Live Bench Speaking Timer with Presets */}
          <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-md px-3 py-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
            <span
              className={`font-mono text-sm font-semibold tabular-nums ${
                timerSeconds <= 30 ? 'text-amber-300' : 'text-white'
              }`}
            >
              {mins}:{secs}
            </span>
            <div className="hidden sm:flex items-center gap-0.5 border-l border-slate-700 pl-2">
              {TIMER_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => handleSelectPreset(p.seconds)}
                  className={`px-1.5 py-0.5 text-[11px] font-mono rounded cursor-pointer whitespace-nowrap ${
                    presetSeconds === p.seconds
                      ? 'bg-slate-600 text-white font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTimerRunning((v) => !v)}
              aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
              className="p-1 text-slate-200 hover:text-white cursor-pointer"
            >
              {timerRunning ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(presetSeconds);
              }}
              aria-label="Reset timer"
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {onOpenDutyLawyerCard && (
            <button
              type="button"
              onClick={onOpenDutyLawyerCard}
              title="Open 1-page Morning Mention Duty Lawyer & Legal Aid Barrister Card"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <Scale className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
              <span>Duty Lawyer Card</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white text-slate-900 hover:bg-slate-200 rounded-md cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span>Exit Console</span>
          </button>
        </div>
      </header>

      {/* Main Split-Screen Courtroom Workspace */}
      <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 max-w-[1600px] w-full mx-auto">
        {/* Left 7 Cols: Oral Script / Submissions / Witness Questions / Contradictions / Objections / Bench Scripts */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-md flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLeftTab('oral')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                leftTab === 'oral'
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Oral Script</span>
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('submissions')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap tabular-nums ${
                leftTab === 'submissions'
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span>Submissions ({submissionPoints.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('questions')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap tabular-nums ${
                leftTab === 'questions'
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Witness Qs ({witnessQuestions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('contradictions')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap tabular-nums ${
                leftTab === 'contradictions'
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span>Impeachment ({contradictions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('objections')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap tabular-nums ${
                leftTab === 'objections'
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Objections ({objections.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('bench')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                leftTab === 'bench'
                  ? 'bg-blue-900 text-white'
                  : 'text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Gavel className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bench Scripts</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {leftTab === 'oral' && (
              <div className="space-y-5">
                {[
                  { title: '1. Appearance & Purpose', text: oralOutline.openingStatement },
                  { title: '2. Narrow Issues for Determination', text: oralOutline.keyIssues },
                  { title: '3. Primary Exhibits & Page References', text: oralOutline.evidenceSummary },
                  { title: '4. Exact Orders Requested', text: oralOutline.closingOrders },
                ].map((beat) => (
                  <div key={beat.title} className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-900">
                      {beat.title}
                    </p>
                    <p className="text-base sm:text-lg leading-relaxed text-slate-900 bg-slate-50 border border-slate-200 rounded-md p-4">
                      {beat.text.trim() || 'No text drafted for this beat yet.'}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {leftTab === 'submissions' && (
              <div className="space-y-3">
                {submissionPoints.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No written submissions drafted yet. Add structured legal points under Case Intake → Advocacy &amp; Hearing → Submissions.
                  </p>
                ) : (
                  submissionPoints.map((pt, idx) => (
                    <div
                      key={pt.id}
                      className="border border-slate-200 rounded-md p-4 space-y-2 bg-white"
                    >
                      <p className="text-xs font-mono font-semibold text-blue-900">
                        Point {idx + 1}
                        {pt.statutoryBasis ? ` · ${pt.statutoryBasis}` : ''}
                      </p>
                      <h3 className="text-base font-semibold text-slate-900">{pt.issueTitle}</h3>
                      <p className="text-sm text-slate-800 leading-relaxed">{pt.argumentBody}</p>
                      {(pt.linkedParagraphNumbers.length > 0 || pt.linkedExhibitCodes.length > 0) && (
                        <p className="text-xs font-mono text-slate-600 tabular-nums pt-1 border-t border-slate-100">
                          {pt.linkedParagraphNumbers.length > 0 &&
                            `Affidavit paras ${pt.linkedParagraphNumbers.join(', ')}`}
                          {pt.linkedParagraphNumbers.length > 0 &&
                            pt.linkedExhibitCodes.length > 0 &&
                            '  ·  '}
                          {pt.linkedExhibitCodes.length > 0 &&
                            pt.linkedExhibitCodes
                              .map((code) => {
                                const range = pageRanges.get(code.toUpperCase());
                                return range ? `${code} (${range})` : code;
                              })
                              .join(', ')}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {leftTab === 'questions' && (
              <div className="space-y-3">
                {witnessQuestions.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No witness questions planned yet. Add questions under Case Intake → Advocacy &amp; Hearing → Witnesses.
                  </p>
                ) : (
                  witnessQuestions.map((q, idx) => {
                    const who =
                      q.witnessId === 'opposing-party'
                        ? profile.opposingParty || 'Opposing Party'
                        : witnessLookup.get(q.witnessId) || 'Witness';
                    const range = q.linkedExhibitCode
                      ? pageRanges.get(q.linkedExhibitCode.toUpperCase())
                      : undefined;
                    return (
                      <div
                        key={q.id}
                        className={`border rounded-md p-4 space-y-2 ${
                          q.asked
                            ? 'bg-slate-50 border-slate-200 opacity-70'
                            : 'bg-white border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-0.5">
                            <p className="text-xs font-mono text-blue-900">
                              Q{idx + 1} · {q.mode} · {who}
                              {q.linkedExhibitCode
                                ? ` · ${q.linkedExhibitCode}${range ? ` (${range})` : ''}`
                                : ''}
                            </p>
                            <p className="text-base font-medium text-slate-900 leading-snug">
                              &ldquo;{q.questionText}&rdquo;
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleQuestionAsked(q.id, !q.asked)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer whitespace-nowrap ${
                              q.asked
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {q.asked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                            <span>{q.asked ? 'Asked' : 'Mark Asked'}</span>
                          </button>
                        </div>
                        {q.targetFact && (
                          <p className="text-xs text-slate-600">Target fact: {q.targetFact}</p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {leftTab === 'contradictions' && (
              <div className="space-y-3">
                {contradictions.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No opposing contradictions logged yet. Record them under Case Intake → Evidence &amp; Objections → Contradictions.
                  </p>
                ) : (
                  contradictions.map((c, idx) => {
                    const range = c.linkedExhibitCode
                      ? pageRanges.get(c.linkedExhibitCode.toUpperCase())
                      : undefined;
                    return (
                      <div
                        key={c.id}
                        className="border border-slate-200 rounded-md p-4 space-y-2.5 bg-white"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-semibold text-blue-900">
                            #{idx + 1} · {c.sourceDoc} · {c.severity}
                          </span>
                          {c.linkedExhibitCode && (
                            <span className="font-mono text-slate-700 tabular-nums">
                              {c.linkedExhibitCode}
                              {range ? ` (${range})` : ''}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="bg-red-50/60 border border-red-200 rounded p-2.5 space-y-1">
                            <p className="font-semibold text-red-900">Opposing Claim</p>
                            <p className="text-slate-800 leading-relaxed">
                              &ldquo;{c.opposingClaim}&rdquo;
                            </p>
                          </div>
                          <div className="bg-emerald-50/60 border border-emerald-200 rounded p-2.5 space-y-1">
                            <p className="font-semibold text-emerald-900">Contradicting Fact</p>
                            <p className="text-slate-800 leading-relaxed">{c.rebuttalFact}</p>
                          </div>
                        </div>
                        {c.crossExamPrompt && (
                          <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                            <p className="text-[11px] font-semibold text-blue-900 mb-0.5">
                              Prepared Impeachment Question (Browne v Dunn)
                            </p>
                            <p className="text-sm font-medium text-slate-900">
                              &ldquo;{c.crossExamPrompt}&rdquo;
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {leftTab === 'objections' && (
              <div className="space-y-4">
                {objections.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-900">
                      Your Prepared Objections ({objections.length})
                    </p>
                    {objections.map((obj, idx) => {
                      const guide =
                        OBJECTION_GROUNDS_PLAYBOOK.find((g) => g.ground === obj.ground) ??
                        OBJECTION_GROUNDS_PLAYBOOK[0];
                      const script = guide.oralTemplate(
                        salutation,
                        obj.opposingDocument,
                        obj.paragraphRef
                      );
                      return (
                        <div
                          key={obj.id}
                          className="border border-slate-200 rounded-md p-4 space-y-2 bg-white"
                        >
                          <p className="text-xs font-mono text-slate-600">
                            #{idx + 1} · {obj.opposingDocument} ({obj.paragraphRef}) ·{' '}
                            <strong className="text-red-800">{obj.ground}</strong> · {obj.status}
                          </p>
                          <p className="text-xs italic text-slate-700">
                            &ldquo;{obj.quotedPassage}&rdquo;
                          </p>
                          <p className="text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded p-3 leading-relaxed">
                            &ldquo;{script}&rdquo;
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Instant Live-Hearing Evidence Act Cheat Card ({salutation})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {OBJECTION_GROUNDS_PLAYBOOK.slice(0, 6).map((item) => (
                      <div
                        key={item.ground}
                        className="border border-slate-200 rounded-md p-3 bg-slate-50/70 space-y-1"
                      >
                        <p className="text-xs font-semibold text-red-900">{item.ground}</p>
                        <p className="text-[11px] text-slate-700 leading-relaxed">
                          &ldquo;
                          {item.oralTemplate(
                            salutation,
                            'that statement',
                            'that evidence'
                          )}
                          &rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {leftTab === 'bench' && (
              <div className="space-y-3">
                {personalizedScripts.map((script) => (
                  <div key={script.id} className="border border-slate-200 rounded-md p-4 space-y-1.5">
                    <p className="text-xs font-semibold text-blue-900">{script.situation}</p>
                    <p className="text-sm sm:text-base text-slate-900 leading-relaxed">
                      &ldquo;{script.renderedText}&rdquo;
                    </p>
                    <p className="text-[11px] text-slate-500">{script.proceduralNote}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right 5 Cols: Instant Court Book Exhibit Finder + Live Hearing Notes */}
        <div className="lg:col-span-5 flex flex-col gap-4 overflow-hidden">
          {/* Court Book Instant Page Lookup */}
          <section className="bg-white border border-slate-200 rounded-md flex flex-col overflow-hidden flex-1 min-h-0">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <h3 className="text-xs font-semibold text-slate-800">
                Court Book Lookup ({exhibits.length} · {tenderStatusByCode.size} tendered)
              </h3>
              <div className="relative w-44">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={exhibitFilter}
                  onChange={(e) => setExhibitFilter(e.target.value)}
                  placeholder="Filter EX / title..."
                  className="w-full pl-8 pr-2 py-1 text-xs bg-white border border-slate-300 rounded text-slate-900"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
              {sortedExhibits.map((ex) => {
                const range = pageRanges.get(ex.exhibitCode.toUpperCase()) || `${ex.pageCount} pp.`;
                const tender = tenderStatusByCode.get(ex.exhibitCode.toUpperCase());
                return (
                  <div key={ex.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        <span className="font-mono text-blue-900 mr-1.5">{ex.exhibitCode}</span>
                        {ex.title}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {formatAustralianDate(ex.date)}
                        {tender ? (
                          <span
                            className={`font-mono font-semibold ml-1.5 ${
                              tender.status === 'Admitted'
                                ? 'text-emerald-700'
                                : tender.status === 'Objected / Deferred'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            · {tender.status}
                            {tender.marking ? ` (${tender.marking})` : ''}
                          </span>
                        ) : (
                          ` · ${ex.factProved}`
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                        {range}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuickTenderExhibit(ex)}
                        className="px-2 py-0.5 text-[11px] font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer whitespace-nowrap"
                      >
                        Tender
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Live Hearing Notes Quick Capture */}
          <section className="bg-white border border-slate-200 rounded-md flex flex-col overflow-hidden flex-1 min-h-0">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 shrink-0">
              <h3 className="text-xs font-semibold text-slate-800">
                Live In-Court Notes &amp; Tender Log ({hearingNotes.length})
              </h3>
            </div>

            <form
              onSubmit={handleLogNote}
              className="p-3 border-b border-slate-200 space-y-2 shrink-0 bg-slate-50/50"
            >
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={noteKind}
                  onChange={(e) => setNoteKind(e.target.value as HearingNoteKind)}
                  className="px-2 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900"
                >
                  <option value="Bench Direction">Bench Direction</option>
                  <option value="Opposing Admission">Opposing Admission</option>
                  <option value="Exhibit Tendered">Exhibit Tendered</option>
                  <option value="Ruling / Order">Ruling / Order</option>
                  <option value="General Note">General Note</option>
                </select>
                <select
                  value={noteExCode}
                  onChange={(e) => setNoteExCode(e.target.value)}
                  className="px-2 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900"
                >
                  <option value="">Link Exhibit (optional)</option>
                  {exhibits.map((ex) => (
                    <option key={ex.id} value={ex.exhibitCode}>
                      {ex.exhibitCode}
                    </option>
                  ))}
                </select>
              </div>

              {noteKind === 'Exhibit Tendered' && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={noteMarking}
                    onChange={(e) => setNoteMarking(e.target.value)}
                    placeholder="Court Marking (e.g. Exhibit A / MFI-1)"
                    className="px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded text-slate-900"
                  />
                  <select
                    value={noteTenderStatus}
                    onChange={(e) => setNoteTenderStatus(e.target.value as ExhibitTenderStatus)}
                    className="px-2 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900"
                  >
                    <option value="Admitted">Admitted</option>
                    <option value="Marked for Identification (MFI)">MFI</option>
                    <option value="Objected / Deferred">Objected / Deferred</option>
                  </select>
                </div>
              )}

              <div className="flex gap-2">
                <input
                  ref={noteInputRef}
                  type="text"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Type Bench direction, admission, or order..."
                  className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Log</span>
                </button>
              </div>
            </form>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
              {hearingNotes.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  Notes logged here save automatically to your case file.
                </p>
              ) : (
                hearingNotes.map((n) => (
                  <div key={n.id} className="px-4 py-2.5 space-y-0.5">
                    <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {n.timestamp} · <strong className="text-blue-900">{n.kind}</strong>
                      {n.courtMarking ? ` · ${n.courtMarking}` : ''}
                      {n.linkedExhibitCode ? ` · ${n.linkedExhibitCode}` : ''}
                    </p>
                    <p className="text-xs text-slate-900 leading-relaxed">{n.text}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
