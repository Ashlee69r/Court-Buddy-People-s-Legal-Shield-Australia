import { useState } from 'react';
import { CaldGlossaryPanel } from './CaldGlossaryPanel';
import { Check, Copy, Globe, Scale, ShieldAlert, Users } from 'lucide-react';
import {
  formatAustralianDate,
  getSpokenAddressForCourtTier,
  JURISDICTIONS,
} from '../data/australianLegalData';
import { CaseProfile } from '../types/legal';

interface CourtroomSafeguardsSectionProps {
  profile: CaseProfile;
  subpoenaCount: number;
  onOpenDutyLawyerCard?: () => void;
}

export function CourtroomSafeguardsSection({
  profile,
  subpoenaCount,
  onOpenDutyLawyerCard,
}: CourtroomSafeguardsSectionProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [supportPersonName, setSupportPersonName] = useState('');
  const [interpreterLanguage, setInterpreterLanguage] = useState('');

  const jur = JURISDICTIONS[profile.jurisdiction];
  const { salutation } = getSpokenAddressForCourtTier(profile.courtTier);
  const shortForum = profile.courtTier.split('(')[0].trim();
  const formattedHearingDate = profile.hearingDate
    ? formatAustralianDate(profile.hearingDate)
    : '[Scheduled Hearing Date]';

  const mckenzieScript = `${salutation}, I am self-represented. With the Court's leave, I ask that ${
    supportPersonName.trim() || '[Support Person Full Name]'
  } be permitted to sit beside me at the Bar table as a McKenzie Friend to take notes, organise my Court Book, and provide quiet assistance. They understand they have no right to address the Court or examine witnesses.`;

  const interpreterRequestText = [
    `Subject: NAATI Certified Interpreter / Accessibility Request — File ${profile.fileNumber || '[File Number]'}`,
    '',
    `To the Registry, ${shortForum} (${profile.registryLocation || jur.name}),`,
    '',
    `Matter: ${profile.caseTitle || '[Case Title]'} (${profile.fileNumber || '[File Number]'})`,
    `Listed Date: ${formattedHearingDate}`,
    `Party: ${profile.litigantName || '[Your Full Name]'} (${profile.litigantRole}, Self-Represented)`,
    '',
    `I respectfully request that the Registry arrange a NAATI Certified Interpreter in ${
      interpreterLanguage.trim() || '[Language / Dialect / Auslan]'
    } for my upcoming appearance, and confirm any available accessibility adjustments (hearing loop, remote AVL link, or quiet waiting room if required).`,
    '',
    `Thank you,`,
    `${profile.litigantName || '[Your Full Name]'}`,
  ].join('\n');

  const handleCopy = (key: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 2000);
  };

  return (
    <section
      aria-labelledby="courtroom-safeguards-heading"
      className="space-y-5 print-section-break"
    >
      <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Australian Litigant-in-Person Procedural Safeguards · {jur.code}
          </p>
          <h2 id="courtroom-safeguards-heading" className="text-xl font-semibold text-slate-900">
            McKenzie Friend, NAATI Interpreter &amp; Harman Undertaking
          </h2>
        </div>

        {onOpenDutyLawyerCard && (
          <button
            type="button"
            onClick={onOpenDutyLawyerCard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer no-print"
          >
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Morning Mention Duty Card</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: McKenzie Friend Leave Protocol */}
        <article className="bg-white border border-slate-200 rounded-md p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-900">
                  McKenzie Friend (Support Person) Leave Protocol
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0">
                Leave Required
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              A trusted friend or family member may sit beside you to take notes, pass exhibits, and
              quietly prompt you—but only with the presiding officer&apos;s permission at the start
              of the hearing. They cannot speak to the Bench or cross-examine witnesses unless
              exceptional leave is granted.
            </p>

            <div className="space-y-1.5 no-print">
              <label
                htmlFor="mckenzie-name-input"
                className="block text-[11px] font-medium text-slate-600"
              >
                Support person&apos;s full name (optional — updates spoken script)
              </label>
              <input
                id="mckenzie-name-input"
                type="text"
                value={supportPersonName}
                onChange={(e) => setSupportPersonName(e.target.value)}
                placeholder="e.g., Jordan Taylor"
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <blockquote className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 font-serif leading-relaxed">
              &ldquo;{mckenzieScript}&rdquo;
            </blockquote>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 no-print">
            <p className="text-[11px] text-slate-500">
              Tailored to <strong className="text-slate-700">{salutation}</strong> ({shortForum})
            </p>
            <button
              type="button"
              onClick={() => handleCopy('mckenzie', mckenzieScript)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedKey === 'mckenzie' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Copied Script</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Spoken Request</span>
                </>
              )}
            </button>
          </div>
        </article>

        {/* Card 2: NAATI Certified Interpreter & Court Accessibility */}
        <article className="bg-white border border-slate-200 rounded-md p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-900">
                  NAATI Certified Interpreter &amp; Accessibility Notice
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0">
                Book Early
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Australian courts follow the <em>Recommended National Standards for Working with
              Interpreters</em>. Family members or friends cannot interpret sworn evidence—request a
              NAATI Certified Interpreter (or Auslan / hearing loop / remote AVL adjustment) from
              the Registry at least 7–14 days before your sitting.
            </p>

            <div className="space-y-1.5 no-print">
              <label
                htmlFor="interpreter-language-input"
                className="block text-[11px] font-medium text-slate-600"
              >
                Language / dialect or Auslan requirement
              </label>
              <input
                id="interpreter-language-input"
                type="text"
                value={interpreterLanguage}
                onChange={(e) => setInterpreterLanguage(e.target.value)}
                placeholder="e.g., Mandarin, Arabic, Vietnamese, Auslan"
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
            </div>

            <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside leading-relaxed">
              <li>Confirm in writing whether the Registry funds the interpreter for your court tier.</li>
              <li>Bring a copy of your written opening &amp; chronology so the interpreter can review terminology.</li>
              <li>Speak in short, clear sentences and pause regularly to allow accurate interpretation.</li>
            </ul>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 no-print">
            <p className="text-[11px] text-slate-500">
              Pre-filled for <strong className="text-slate-700">{profile.registryLocation || jur.name}</strong>
            </p>
            <button
              type="button"
              onClick={() => handleCopy('interpreter', interpreterRequestText)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedKey === 'interpreter' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Copied Email</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Registry Request</span>
                </>
              )}
            </button>
          </div>
        </article>

        {/* Card 3: Harman Implied Undertaking (Hearne v Street) */}
        <article className="bg-amber-50/60 border border-amber-300 rounded-md p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-800 shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-amber-950">
                Harman Implied Undertaking (Hearne v Street (2008) 235 CLR 125)
              </h3>
            </div>
            <span className="text-[11px] font-mono text-amber-900 whitespace-nowrap shrink-0">
              Strict Liability
            </span>
          </div>

          <p className="text-xs text-amber-950/90 leading-relaxed">
            Every self-represented litigant in Australia is strictly bound by the{' '}
            <strong>Harman implied undertaking</strong>: documents obtained under compulsion of
            court process—including <strong>subpoenaed records</strong>,{' '}
            <strong>discovery/disclosure bundles</strong>, and{' '}
            <strong>un-read opposing affidavits</strong>—may <strong>only</strong> be used for this
            specific proceeding.
          </p>

          <ul className="space-y-1 text-xs text-amber-950/90 list-disc list-inside leading-relaxed">
            <li>
              <strong>Do not</strong> forward subpoenaed bank, HR, medical, or strata records to
              employers, regulators, journalists, or post them on social media.
            </li>
            <li>
              The undertaking continues even after your case ends unless the document is read in
              open court or the Court grants express leave releasing you.
            </li>
            <li>
              Breaching this obligation is a <strong>contempt of court</strong> carrying fines or
              imprisonment.
              {subpoenaCount > 0 && (
                <span className="font-semibold">
                  {' '}
                  ({subpoenaCount} active {subpoenaCount === 1 ? 'subpoena' : 'subpoenas'} tracked
                  in this file.)
                </span>
              )}
            </li>
          </ul>
        </article>

        {/* Card 4: Morning Mention Duty Lawyer & Conflict-Screen Readiness */}
        <article className="bg-white border border-slate-200 rounded-md p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Morning Mention Duty Lawyer Intake &amp; Conflict Check
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0">
                Arrive 08:45 AM
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Duty Lawyers and Legal Aid Barristers triage morning mention lists in 5–10 minutes per
              litigant. Have the opposing party&apos;s exact legal name ready immediately for a
              conflict-of-interest check, and hand over your 1-page Executive Summary Card.
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-md text-xs">
              <div>
                <dt className="text-[11px] font-medium text-slate-500">Opposing Party (Conflict Screen)</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {profile.opposingParty || 'Enter opposing party in Case Intake'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  {jur.code} Legal Aid Helpline
                </dt>
                <dd className="font-mono font-semibold text-blue-900 tabular-nums mt-0.5">
                  {jur.legalAidPhone}
                </dd>
              </div>
            </dl>

            <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside leading-relaxed">
              <li>Sign in with the Duty Lawyer desk or FASS (Family Advocacy &amp; Support Service) before 09:00 AM.</li>
              <li>Bring your concession card / income summary if seeking an ongoing Legal Aid grant or fee waiver.</li>
              <li>Ask for a written slip confirming your next return date, courtroom, and directions timetable before leaving.</li>
            </ul>
          </div>

          {onOpenDutyLawyerCard && (
            <div className="flex items-center justify-end pt-2 border-t border-slate-100 no-print">
              <button
                type="button"
                onClick={onOpenDutyLawyerCard}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Generate 1-Page Duty Lawyer PDF</span>
              </button>
            </div>
          )}
        </article>
      </div>

      {/* Multilingual / CALD Australian Courtroom Glossary & NAATI Briefing Pack */}
      <CaldGlossaryPanel profile={profile} customDialectNote={interpreterLanguage} />
    </section>
  );
}
