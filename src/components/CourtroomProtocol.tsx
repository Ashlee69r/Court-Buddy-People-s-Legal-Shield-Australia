import { useMemo, useState } from 'react';
import { Check, Copy, FileText, Maximize2 } from 'lucide-react';
import {
  BENCH_RESPONSE_SCRIPTS,
  buildExhibitPageRangeMap,
  computeClaimTotalsSummary,
  formatAudCurrency,
  FORMS_OF_ADDRESS,
  getSpokenAddressForCourtTier,
  HEARING_DAY_SEQUENCE,
  JURISDICTIONS,
  NATIONAL_SUPPORT_DIRECTORY,
} from '../data/australianLegalData';
import {
  AffidavitParagraph,
  CaseProfile,
  ChecklistItem,
  ClaimCalculationSettings,
  ClaimLineItem,
  CourtPackingState,
  CustomScottIssue,
  EvidenceExhibit,
  FeeWaiverProfile,
  HearingDayNote,
  OralOutline,
  ScottScheduleResponse,
  ServiceFilingEntry,
  SubpoenaRecord,
  WitnessQuestion,
  WitnessRecord,
  WitnessStatement,
} from '../types/legal';
import { BenchDrillSection } from './BenchDrillSection';
import { CourtroomCarryChecklist } from './CourtroomCarryChecklist';
import { CourtroomEtiquetteSection } from './CourtroomEtiquetteSection';
import { CourtroomLayoutSection } from './CourtroomLayoutSection';
import { CourtroomMap } from './CourtroomMap';
import { CourtroomSafeguardsSection } from './CourtroomSafeguardsSection';
import { HearingDayNotesSection } from './HearingDayNotesSection';
import { LegalTerminologySidebar } from './LegalTerminologySidebar';
import { PackingChecklistSection } from './PackingChecklistSection';
import { SpeakingCountdownTimer } from './SpeakingCountdownTimer';

interface CourtroomProtocolProps {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  oralOutline: OralOutline;
  witnesses: WitnessRecord[];
  witnessStatements: WitnessStatement[];
  witnessQuestions?: WitnessQuestion[];
  claimItems?: ClaimLineItem[];
  claimSettings?: ClaimCalculationSettings;
  serviceLog?: ServiceFilingEntry[];
  subpoenas?: SubpoenaRecord[];
  scottResponses?: Record<string, ScottScheduleResponse>;
  customScottIssues?: CustomScottIssue[];
  feeWaiver?: FeeWaiverProfile;
  hearingNotes?: HearingDayNote[];
  onAddHearingNote?: (note: Omit<HearingDayNote, 'id'>) => void;
  onUpdateHearingNote?: (id: string, patch: Partial<Omit<HearingDayNote, 'id'>>) => void;
  onDeleteHearingNote?: (id: string) => void;
  onConvertHearingNoteToChecklist?: (
    note: HearingDayNote,
    stage: ChecklistItem['stage']
  ) => void;
  onUpdateOralOutline: (next: OralOutline) => void;
  carryCheckedIds: string[];
  onToggleCarryItem: (id: string) => void;
  onResetCarryChecklist: () => void;
  packingState: CourtPackingState;
  onUpdatePackingState: (next: CourtPackingState) => void;
  onOpenHearingConsole?: () => void;
  onOpenDutyLawyerCard?: () => void;
}

const WORDS_PER_MINUTE = 130;

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function formatSpokenSeconds(words: number): string {
  if (words <= 0) return '0s';
  const seconds = Math.max(1, Math.round((words / WORDS_PER_MINUTE) * 60));
  if (seconds < 60) return `~${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem === 0 ? `~${mins}m` : `~${mins}m ${rem}s`;
}

export function CourtroomProtocol({
  profile,
  exhibits,
  paragraphs,
  oralOutline,
  witnesses,
  witnessStatements,
  witnessQuestions = [],
  claimItems = [],
  claimSettings,
  serviceLog = [],
  subpoenas = [],
  scottResponses = {},
  customScottIssues = [],
  feeWaiver,
  hearingNotes = [],
  onAddHearingNote,
  onUpdateHearingNote,
  onDeleteHearingNote,
  onConvertHearingNoteToChecklist,
  onUpdateOralOutline,
  carryCheckedIds,
  onToggleCarryItem,
  onResetCarryChecklist,
  packingState,
  onUpdatePackingState,
  onOpenHearingConsole,
  onOpenDutyLawyerCard,
}: CourtroomProtocolProps) {
  const jur = JURISDICTIONS[profile.jurisdiction];
  const [confirmOverwriteDraft, setConfirmOverwriteDraft] = useState(false);
  const [copiedScriptId, setCopiedScriptId] = useState<string | null>(null);

  const { salutation, forumLabel } = useMemo(
    () => getSpokenAddressForCourtTier(profile.courtTier),
    [profile.courtTier]
  );

  const beatStats = useMemo(() => {
    const opening = countWords(oralOutline.openingStatement);
    const issues = countWords(oralOutline.keyIssues);
    const evidence = countWords(oralOutline.evidenceSummary);
    const closing = countWords(oralOutline.closingOrders);
    return {
      opening,
      issues,
      evidence,
      closing,
      total: opening + issues + evidence + closing,
    };
  }, [oralOutline]);

  const hasExistingOralScript = beatStats.total > 0;

  const generateDraftFromCaseFile = () => {
    const speakerName = profile.litigantName.trim() || '[Your Full Name]';
    const roleLabel = profile.litigantRole || 'Applicant / Plaintiff';
    const claimSummary = computeClaimTotalsSummary(
      claimItems,
      claimSettings,
      profile.hearingDate
    );
    const hasClaimTotal = claimItems.length > 0 && claimSummary.grandTotal > 0;
    const claimPhrase = hasClaimTotal
      ? ` totalling ${formatAudCurrency(claimSummary.grandTotal)}`
      : '';

    const openingStatement = `May it please ${forumLabel}, my name is ${speakerName} and I appear for myself as the ${roleLabel}${
      profile.fileNumber ? ` in matter ${profile.fileNumber}` : ''
    }. This appearance concerns my ${profile.matterCategory.toLowerCase()} claim${claimPhrase}${
      profile.opposingParty ? ` against ${profile.opposingParty}` : ''
    }.`;

    const issueHeadings = paragraphs
      .map((p) => p.heading.trim())
      .filter(Boolean)
      .slice(0, 3);
    const keyIssues =
      issueHeadings.length > 0
        ? `${salutation}, the narrow factual issues for determination are: ${issueHeadings
            .map((h, i) => `(${i + 1}) ${h}`)
            .join('; ')}.`
        : `${salutation}, there are two narrow factual issues for determination: first, the breach or factual event established by my dated records; and second, the exact relief and quantum sought in my application.`;

    const pageRanges = buildExhibitPageRangeMap(exhibits);
    const sortedExhibits = [...exhibits].sort((a, b) => a.date.localeCompare(b.date));
    const topExhibits = sortedExhibits.slice(0, 3);
    const exhibitMentions = topExhibits.map((ex) => {
      const range = pageRanges.get(ex.exhibitCode.toUpperCase());
      return `Exhibit ${ex.exhibitCode}${range ? ` (${range})` : ''} — ${ex.title}`;
    });

    const evidenceSummary =
      exhibits.length > 0
        ? `I rely on my ${profile.oathType.toLowerCase()} affidavit (${paragraphs.length} ${
            paragraphs.length === 1 ? 'paragraph' : 'paragraphs'
          }) and ${exhibits.length} indexed ${
            exhibits.length === 1 ? 'exhibit' : 'exhibits'
          }. In particular, I direct ${forumLabel} to ${exhibitMentions.join('; ')}.`
        : `I rely on my ${profile.oathType.toLowerCase()} affidavit filed in these proceedings and the supporting documents indexed in my Court Book.`;

    const ordersLine = profile.ordersSought.trim()
      ? profile.ordersSought.trim().replace(/\s+/g, ' ')
      : hasClaimTotal
        ? `an order for payment of ${formatAudCurrency(claimSummary.grandTotal)} in accordance with my Schedule of Claim and Costs`
        : 'the numbered orders set out in my originating application';

    const closingOrders = `Accordingly, ${salutation}, I respectfully seek the following orders: ${ordersLine}. Thank you, ${salutation}.`;

    onUpdateOralOutline({
      openingStatement,
      keyIssues,
      evidenceSummary,
      closingOrders,
    });
    setConfirmOverwriteDraft(false);
  };

  const handleDraftButtonClick = () => {
    if (hasExistingOralScript && !confirmOverwriteDraft) {
      setConfirmOverwriteDraft(true);
      return;
    }
    generateDraftFromCaseFile();
  };

  const personalizedBenchScripts = useMemo(() => {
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

  const handleCopyBenchScript = (id: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedScriptId(id);
    window.setTimeout(() => {
      setCopiedScriptId((curr) => (curr === id ? null : curr));
    }, 1800);
  };

  return (
    <div className="space-y-12">
      {/* Page Title */}
      <div className="border-b border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Stage 04 · Bench Etiquette, Oral Submissions &amp; Support Contacts
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900">
            Courtroom Protocol &amp; Oral Rehearsal
          </h1>
        </div>
        <div className="flex flex-col sm:items-end gap-2">
          {onOpenHearingConsole && (
            <button
              type="button"
              onClick={onOpenHearingConsole}
              className="no-print inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Launch Hearing Room Console</span>
            </button>
          )}
          <p className="text-xs text-slate-500 font-mono">
            Forum: {profile.courtTier.split('(')[0].trim()} · {jur.code} · Address as {salutation}
          </p>
        </div>
      </div>

      {/* Oral Submission Builder + Rehearsal Timer */}
      <section
        aria-labelledby="oral-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start print-stack print-section-break"
      >
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-md p-6 space-y-5">
          <div className="border-b border-slate-200 pb-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 id="oral-heading" className="text-lg font-semibold text-slate-900">
                Oral Submission &amp; Mention Script Builder
              </h2>
              <p className="text-xs text-slate-500">
                Structure your oral appearance into four concise beats so the Bench immediately
                understands the orders sought and your strongest Court Book pages.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
              {confirmOverwriteDraft ? (
                <>
                  <button
                    type="button"
                    onClick={generateDraftFromCaseFile}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Replace current script
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmOverwriteDraft(false)}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-300 rounded-md cursor-pointer"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleDraftButtonClick}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Draft from Case File</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label htmlFor="oral-opening" className="text-xs font-semibold text-slate-700">
                  1. Appearance &amp; Purpose (20 seconds)
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {beatStats.opening} words · {formatSpokenSeconds(beatStats.opening)}
                </span>
              </div>
              <textarea
                id="oral-opening"
                rows={3}
                value={oralOutline.openingStatement}
                onChange={(e) => {
                  setConfirmOverwriteDraft(false);
                  onUpdateOralOutline({ ...oralOutline, openingStatement: e.target.value });
                }}
                placeholder={`May it please ${forumLabel}, my name is [Name] and I appear for myself as the Applicant...`}
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label htmlFor="oral-issues" className="text-xs font-semibold text-slate-700">
                  2. Narrow Issues for Determination (45 seconds)
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {beatStats.issues} words · {formatSpokenSeconds(beatStats.issues)}
                </span>
              </div>
              <textarea
                id="oral-issues"
                rows={3}
                value={oralOutline.keyIssues}
                onChange={(e) => {
                  setConfirmOverwriteDraft(false);
                  onUpdateOralOutline({ ...oralOutline, keyIssues: e.target.value });
                }}
                placeholder="State the 2–3 core factual or statutory questions the Bench must decide..."
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label htmlFor="oral-evidence" className="text-xs font-semibold text-slate-700">
                  3. Primary Exhibits &amp; Page References (60 seconds)
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {beatStats.evidence} words · {formatSpokenSeconds(beatStats.evidence)}
                </span>
              </div>
              <textarea
                id="oral-evidence"
                rows={3}
                value={oralOutline.evidenceSummary}
                onChange={(e) => {
                  setConfirmOverwriteDraft(false);
                  onUpdateOralOutline({ ...oralOutline, evidenceSummary: e.target.value });
                }}
                placeholder="Direct the Bench to exact exhibit codes and Court Book page numbers..."
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label htmlFor="oral-closing" className="text-xs font-semibold text-slate-700">
                  4. Exact Orders Requested (30 seconds)
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-500">
                  {beatStats.closing} words · {formatSpokenSeconds(beatStats.closing)}
                </span>
              </div>
              <textarea
                id="oral-closing"
                rows={3}
                value={oralOutline.closingOrders}
                onChange={(e) => {
                  setConfirmOverwriteDraft(false);
                  onUpdateOralOutline({ ...oralOutline, closingOrders: e.target.value });
                }}
                placeholder="Conclude cleanly with the numbered orders and any fee reimbursement sought..."
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>
          </div>
        </div>

        {/* Dedicated Speaking Time Countdown Timer */}
        <SpeakingCountdownTimer scriptWordCount={beatStats.total} />
      </section>

      {/* Quick Bench Response Scripts (When Put on the Spot) */}
      <section aria-labelledby="bench-scripts-heading" className="space-y-4 print-section-break">
        <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 id="bench-scripts-heading" className="text-xl font-semibold text-slate-900">
              Bench Response Scripts (When Put on the Spot)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Calm, courtroom-safe phrasing adapted to your selected forum ({salutation} · {forumLabel}).
            </p>
          </div>
          <p className="text-xs font-mono text-slate-500 tabular-nums">
            {personalizedBenchScripts.length} procedural scripts
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-md divide-y divide-slate-200">
          {personalizedBenchScripts.map((script) => (
            <div
              key={script.id}
              className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start print-avoid-break"
            >
              <div className="lg:col-span-4 space-y-1">
                <p className="text-sm font-semibold text-slate-900">{script.situation}</p>
                <p className="text-xs text-slate-500 leading-relaxed">{script.proceduralNote}</p>
              </div>
              <div className="lg:col-span-7">
                <p className="text-sm text-slate-800 leading-relaxed bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5">
                  &ldquo;{script.renderedText}&rdquo;
                </p>
              </div>
              <div className="lg:col-span-1 flex lg:justify-end no-print">
                <button
                  type="button"
                  onClick={() => handleCopyBenchScript(script.id, script.renderedText)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
                >
                  {copiedScriptId === script.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Bench Q&A & Objection Rehearsal Drill */}
      <BenchDrillSection
        profile={profile}
        exhibits={exhibits}
        claimItems={claimItems}
        claimSettings={claimSettings}
      />

      {/* Live Hearing-Day Notes, Directions & Exhibit Tender Log */}
      {onAddHearingNote &&
        onUpdateHearingNote &&
        onDeleteHearingNote &&
        onConvertHearingNoteToChecklist && (
          <HearingDayNotesSection
            profile={profile}
            exhibits={exhibits}
            notes={hearingNotes}
            onAddNote={onAddHearingNote}
            onUpdateNote={onUpdateHearingNote}
            onDeleteNote={onDeleteHearingNote}
            onConvertToChecklist={onConvertHearingNoteToChecklist}
          />
        )}

      {/* Courtroom Layout Visual Aid (CSS Grid + SVG Gaze & Seating Guide) */}
      <CourtroomLayoutSection profile={profile} />

      {/* Visual Australian Courtroom Map Schematic */}
      <CourtroomMap profile={profile} />

      {/* Standard Hearing Day Sequence */}
      <section aria-labelledby="sequence-heading" className="space-y-5 print-section-break">
        <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h2 id="sequence-heading" className="text-xl font-semibold text-slate-900">
            Standard Hearing Day Sequence
          </h2>
          <p className="text-xs text-slate-500">
            Five typical procedural beats from courthouse arrival to final orders
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-md divide-y divide-slate-200">
          {HEARING_DAY_SEQUENCE.map((item) => (
            <div
              key={item.step}
              className="p-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-baseline print-avoid-break"
            >
              <div className="sm:col-span-4 flex items-baseline gap-3">
                <span className="font-mono text-sm font-semibold text-blue-900 tabular-nums">
                  {item.step}.
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.phase}</p>
                  <p className="text-xs font-mono text-slate-500 tabular-nums">{item.timing}</p>
                </div>
              </div>
              <p className="sm:col-span-8 text-sm text-slate-600 leading-relaxed">
                {item.guidance}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Courtroom Etiquette Section (Dress Code, Addressing the Judge & Public Gallery) */}
      <CourtroomEtiquetteSection />

      {/* Court Day Physical Folder Packing Checklist (Evidence Ledger & Case Documents) */}
      <PackingChecklistSection
        profile={profile}
        exhibits={exhibits}
        paragraphs={paragraphs}
        oralOutline={oralOutline}
        witnesses={witnesses}
        witnessStatements={witnessStatements}
        claimItems={claimItems}
        witnessQuestions={witnessQuestions}
        serviceLog={serviceLog}
        subpoenas={subpoenas}
        scottResponses={scottResponses}
        customScottIssues={customScottIssues}
        feeWaiver={feeWaiver}
        hearingNotes={hearingNotes}
        packingState={packingState}
        onUpdatePackingState={onUpdatePackingState}
      />

      {/* Hearing-Day Carry Checklist (7 Essential Items) */}
      <CourtroomCarryChecklist
        checkedIds={carryCheckedIds}
        onToggleItem={onToggleCarryItem}
        onResetAll={onResetCarryChecklist}
      />

      {/* Forms of Address Table + Legal Terminology Glossary Sidebar */}
      <section
        aria-labelledby="address-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start print-stack print-section-break"
      >
        <div className="lg:col-span-8 space-y-5">
          <div className="border-b border-slate-200 pb-3">
            <h2 id="address-heading" className="text-xl font-semibold text-slate-900">
              Australian Judicial &amp; Tribunal Forms of Address
            </h2>
          </div>

          <div className="bg-white border border-slate-200 rounded-md overflow-x-auto print-table-wrap">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Court or Tribunal</th>
                  <th className="py-3 px-4">Presiding Officer</th>
                  <th className="py-3 px-4">Spoken Form</th>
                  <th className="py-3 px-4">Protocol Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {FORMS_OF_ADDRESS.map((row) => (
                  <tr key={row.court} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-medium text-slate-900">{row.court}</td>
                    <td className="py-3.5 px-4 text-slate-700">{row.officer}</td>
                    <td className="py-3.5 px-4 font-semibold text-blue-900 whitespace-nowrap">
                      {row.spokenAddress}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 leading-relaxed">
                      {row.etiquetteNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Legal Terminology Glossary Sidebar */}
        <LegalTerminologySidebar />
      </section>

      {/* Litigant-in-Person Procedural Safeguards (McKenzie Friend, NAATI Interpreter, Harman Undertaking & Duty Counsel) */}
      <CourtroomSafeguardsSection
        profile={profile}
        subpoenaCount={subpoenas.length}
        onOpenDutyLawyerCard={onOpenDutyLawyerCard}
      />

      {/* Free Australian Legal Aid & Crisis Support Directory */}
      <section aria-labelledby="support-heading" className="space-y-5 print-section-break">
        <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h2 id="support-heading" className="text-xl font-semibold text-slate-900">
            Australian Legal Aid &amp; Essential Support Directory
          </h2>
          <p className="text-xs text-slate-500">
            Free public legal information and crisis assistance across Australia
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* State-by-State Legal Aid */}
          <div className="bg-white border border-slate-200 rounded-md divide-y divide-slate-200">
            <div className="px-5 py-3.5 bg-slate-50">
              <h3 className="text-xs font-semibold text-slate-700">
                State &amp; Territory Legal Aid Helplines
              </h3>
            </div>
            {Object.values(JURISDICTIONS).map((j) => (
              <div
                key={j.code}
                className={`px-5 py-3 flex items-baseline justify-between gap-4 ${
                  j.code === profile.jurisdiction ? 'bg-blue-50/50' : ''
                }`}
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {j.legalAidName}
                    {j.code === profile.jurisdiction && (
                      <span className="ml-2 text-xs font-normal text-blue-900">
                        · Active Jurisdiction
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    {j.name} · {j.legalAidHours}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold text-blue-900 tabular-nums whitespace-nowrap shrink-0">
                  {j.legalAidPhone}
                </span>
              </div>
            ))}
          </div>

          {/* National Support Services */}
          <div className="bg-white border border-slate-200 rounded-md divide-y divide-slate-200 h-fit">
            <div className="px-5 py-3.5 bg-slate-50">
              <h3 className="text-xs font-semibold text-slate-700">
                National Specialist &amp; Crisis Services
              </h3>
            </div>
            {NATIONAL_SUPPORT_DIRECTORY.map((svc) => (
              <div key={svc.service} className="p-5 space-y-1">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-sm font-semibold text-slate-900">{svc.service}</p>
                  <span className="font-mono text-sm font-semibold text-blue-900 tabular-nums whitespace-nowrap shrink-0">
                    {svc.phone}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{svc.availability}</p>
                <p className="text-xs text-slate-600 leading-relaxed pt-0.5">{svc.scope}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
