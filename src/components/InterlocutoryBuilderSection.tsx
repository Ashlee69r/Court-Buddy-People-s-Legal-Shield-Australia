import { useMemo, useState } from 'react';
import { Check, Copy, FileText, Mail } from 'lucide-react';
import { formatAustralianDate } from '../data/australianLegalData';
import { INTERLOCUTORY_TEMPLATES } from '../data/australianLegalReference';
import {
  CaseProfile,
  EvidenceExhibit,
  InterlocutoryDraft,
  InterlocutoryKind,
} from '../types/legal';
import { downloadInterlocutoryApplicationPdf } from '../utils/filingPdfs';

interface InterlocutoryBuilderSectionProps {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  draft: InterlocutoryDraft;
  onUpdateDraft: (next: InterlocutoryDraft) => void;
}

export function InterlocutoryBuilderSection({
  profile,
  exhibits,
  draft,
  onUpdateDraft,
}: InterlocutoryBuilderSectionProps) {
  const [copiedConsent, setCopiedConsent] = useState(false);

  const activeTemplate = useMemo(
    () =>
      INTERLOCUTORY_TEMPLATES.find((t) => t.kind === draft.kind) ??
      INTERLOCUTORY_TEMPLATES[0],
    [draft.kind]
  );

  const handleChangeKind = (nextKind: InterlocutoryKind) => {
    const tpl = INTERLOCUTORY_TEMPLATES.find((t) => t.kind === nextKind);
    const isUsingDefaultGrounds =
      !draft.factualGrounds.trim() ||
      INTERLOCUTORY_TEMPLATES.some((t) => t.starterGrounds.trim() === draft.factualGrounds.trim());
    const isUsingDefaultPrejudice =
      !draft.prejudiceAndFairness.trim() ||
      INTERLOCUTORY_TEMPLATES.some(
        (t) => t.starterPrejudice.trim() === draft.prejudiceAndFairness.trim()
      );
    onUpdateDraft({
      ...draft,
      kind: nextKind,
      factualGrounds: isUsingDefaultGrounds ? tpl?.starterGrounds ?? '' : draft.factualGrounds,
      prejudiceAndFairness: isUsingDefaultPrejudice
        ? tpl?.starterPrejudice ?? ''
        : draft.prejudiceAndFairness,
    });
  };

  const handleApplyStarterText = () => {
    onUpdateDraft({
      ...draft,
      factualGrounds: activeTemplate.starterGrounds,
      prejudiceAndFairness: activeTemplate.starterPrejudice,
      targetDateOrDeadline:
        draft.targetDateOrDeadline ||
        (draft.kind === 'Extension of Filing Time'
          ? profile.filingDeadline
          : profile.hearingDate) ||
        '',
    });
  };

  const toggleExhibit = (code: string) => {
    const exists = draft.supportingExhibitCodes.includes(code);
    onUpdateDraft({
      ...draft,
      supportingExhibitCodes: exists
        ? draft.supportingExhibitCodes.filter((c) => c !== code)
        : [...draft.supportingExhibitCodes, code],
    });
  };

  const consentEmailText = useMemo(() => {
    const forum = profile.courtTier.split('(')[0].trim();
    return [
      `Subject: Request for Consent — ${draft.kind} | ${profile.caseTitle || 'Matter'} (${profile.fileNumber || 'File No.'})`,
      '',
      `Dear ${profile.opposingParty || '[Opposing Party / Solicitors]'},`,
      '',
      `I write in relation to the proceedings ${profile.caseTitle || '[Case Title]'} (${profile.fileNumber || '[File No.]'}) in ${forum}.`,
      '',
      `I intend to apply for an order for ${draft.kind}${
        draft.targetDateOrDeadline
          ? ` regarding the current date/deadline of ${formatAustralianDate(draft.targetDateOrDeadline)}`
          : ''
      }${
        draft.requestedNewDate
          ? `, proposing an amended date of ${formatAustralianDate(draft.requestedNewDate)}`
          : ''
      }.`,
      '',
      `Brief reason: ${draft.factualGrounds || '[Insert brief factual reason]'}`,
      '',
      'Before filing an interlocutory application with the Registry, please confirm in writing by 4:00 PM within 48 hours whether you consent to this request so that I may advise the Court/Tribunal accurately of your position.',
      '',
      'Kind regards,',
      `${profile.litigantName || '[Your Full Name]'} (${profile.litigantRole})`,
    ].join('\n');
  }, [draft, profile]);

  const handleCopyConsentEmail = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(consentEmailText).catch(() => {});
    }
    setCopiedConsent(true);
    window.setTimeout(() => setCopiedConsent(false), 1800);
  };

  return (
    <section
      id="interlocutory-builder"
      aria-labelledby="interlocutory-heading"
      className="bg-white border border-slate-200 rounded-md p-6 space-y-6"
    >
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Interim Procedural Motions · Supporting Affidavit &amp; Opponent Consent
          </p>
          <h2 id="interlocutory-heading" className="text-lg font-semibold text-slate-900">
            Interlocutory &amp; Adjournment Application Builder
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Draft structured procedural applications with court-tested evidentiary grounds, a prior-consent email for the opposing party, and a downloadable A4 Supporting Affidavit PDF.
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadInterlocutoryApplicationPdf(profile, draft)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap shrink-0"
        >
          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Download Application &amp; Affidavit (.pdf)</span>
        </button>
      </div>

      {/* Application Kind Selector */}
      <div className="flex flex-wrap gap-2">
        {INTERLOCUTORY_TEMPLATES.map((tpl) => {
          const active = draft.kind === tpl.kind;
          return (
            <button
              key={tpl.kind}
              type="button"
              onClick={() => handleChangeKind(tpl.kind)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-blue-900 text-white border-blue-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {tpl.kind}
            </button>
          );
        })}
      </div>

      {/* Court Rule Checklist for Selected Application */}
      <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-slate-900">
            Australian Procedural Standard — {activeTemplate.kind}
          </p>
          <button
            type="button"
            onClick={handleApplyStarterText}
            className="px-2.5 py-1 text-xs font-medium text-blue-900 bg-white border border-blue-200 hover:bg-blue-50 rounded cursor-pointer whitespace-nowrap"
          >
            Insert Court-Tested Starter Text
          </button>
        </div>
        <p className="text-slate-600 leading-relaxed">{activeTemplate.courtRuleSummary}</p>
        <ul className="list-disc pl-5 space-y-1 text-slate-700">
          {activeTemplate.requiredElements.map((req) => (
            <li key={req}>{req}</li>
          ))}
        </ul>
      </div>

      {/* Form Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label htmlFor="interloc-date" className="block text-xs font-semibold text-slate-700 mb-1">
            Application Date
          </label>
          <input
            id="interloc-date"
            type="date"
            value={draft.applicationDate}
            onChange={(e) => onUpdateDraft({ ...draft, applicationDate: e.target.value })}
            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
          />
        </div>
        <div>
          <label htmlFor="interloc-target" className="block text-xs font-semibold text-slate-700 mb-1">
            Current Hearing / Deadline Date
          </label>
          <input
            id="interloc-target"
            type="date"
            value={draft.targetDateOrDeadline}
            onChange={(e) => onUpdateDraft({ ...draft, targetDateOrDeadline: e.target.value })}
            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
          />
        </div>
        <div>
          <label htmlFor="interloc-new" className="block text-xs font-semibold text-slate-700 mb-1">
            Requested New Date (if applicable)
          </label>
          <input
            id="interloc-new"
            type="date"
            value={draft.requestedNewDate}
            onChange={(e) => onUpdateDraft({ ...draft, requestedNewDate: e.target.value })}
            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
          />
        </div>
        <div>
          <label htmlFor="interloc-consent" className="block text-xs font-semibold text-slate-700 mb-1">
            Opposing Party Consent Status
          </label>
          <select
            id="interloc-consent"
            value={draft.opposingConsentStatus}
            onChange={(e) =>
              onUpdateDraft({
                ...draft,
                consentSought: e.target.value !== 'Not Yet Asked',
                opposingConsentStatus: e.target.value as InterlocutoryDraft['opposingConsentStatus'],
              })
            }
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
          >
            <option value="Not Yet Asked">Not Yet Asked</option>
            <option value="Consented">Consented in Writing</option>
            <option value="Refused">Refused / Opposed</option>
            <option value="No Response">No Response After Request</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="interloc-grounds" className="block text-xs font-semibold text-slate-700 mb-1">
            Supporting Factual Grounds (First-Person Affidavit Statement)
          </label>
          <textarea
            id="interloc-grounds"
            rows={3}
            value={draft.factualGrounds}
            onChange={(e) => onUpdateDraft({ ...draft, factualGrounds: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md leading-relaxed"
          />
        </div>

        {(draft.kind === 'Set Aside Default Judgment' ||
          draft.kind === 'Stay of Execution (Pending Appeal / Set-Aside)') && (
          <div>
            <label htmlFor="interloc-defence" className="block text-xs font-semibold text-slate-700 mb-1">
              {draft.kind === 'Stay of Execution (Pending Appeal / Set-Aside)'
                ? 'Arguable Grounds of Appeal / Set-Aside & Risk of Irreparable Hardship (Alexander v Cambridge Credit)'
                : 'Bona Fide Arguable Defence on the Merits (Mandatory Pillar 2 for Default Judgment)'}
            </label>
            <textarea
              id="interloc-defence"
              rows={3}
              value={draft.arguableDefenceSummary}
              onChange={(e) =>
                onUpdateDraft({ ...draft, arguableDefenceSummary: e.target.value })
              }
              placeholder={
                draft.kind === 'Stay of Execution (Pending Appeal / Set-Aside)'
                  ? 'Summarise the error of law/arguable grounds in your Notice of Appeal or Set-Aside application, and why immediate enforcement will render it nugatory.'
                  : 'Explain the concrete factual and legal reasons you dispute liability or quantum (attach draft Defence).'
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md leading-relaxed"
            />
          </div>
        )}

        <div>
          <label htmlFor="interloc-fairness" className="block text-xs font-semibold text-slate-700 mb-1">
            Procedural Fairness &amp; Absence of Prejudice to Opposing Party
          </label>
          <textarea
            id="interloc-fairness"
            rows={2}
            value={draft.prejudiceAndFairness}
            onChange={(e) => onUpdateDraft({ ...draft, prejudiceAndFairness: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md leading-relaxed"
          />
        </div>

        {exhibits.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-700">
              Supporting Exhibits Attached to this Application
            </p>
            <div className="flex flex-wrap gap-2">
              {exhibits.map((ex) => {
                const checked = draft.supportingExhibitCodes.includes(ex.exhibitCode);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => toggleExhibit(ex.exhibitCode)}
                    className={`px-2.5 py-1 text-xs font-mono rounded border cursor-pointer ${
                      checked
                        ? 'bg-blue-900 text-white border-blue-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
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

      {/* Opponent Prior-Consent Email Box */}
      <div className="border border-slate-200 rounded-md p-4 bg-slate-50/70 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-blue-900" aria-hidden="true" />
            <span>Step 1 Email: Ask Opposing Party for Written Consent First</span>
          </p>
          <button
            type="button"
            onClick={handleCopyConsentEmail}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded cursor-pointer"
          >
            {copiedConsent ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Copied Email</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Consent Email</span>
              </>
            )}
          </button>
        </div>
        <pre className="bg-white border border-slate-200 rounded p-3 text-xs font-mono text-slate-700 whitespace-pre-wrap leading-relaxed">
          {consentEmailText}
        </pre>
      </div>
    </section>
  );
}
