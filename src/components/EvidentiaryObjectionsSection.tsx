import { FormEvent, useMemo, useState } from 'react';
import { Check, Copy, FileDown, Plus, Scale, Trash2 } from 'lucide-react';
import {
  getSpokenAddressForCourtTier,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  CaseProfile,
  EvidenceObjectionGround,
  ObjectionRulingStatus,
  OpposingObjectionEntry,
} from '../types/legal';
import { downloadObjectionsSchedulePdf } from '../utils/filingPdfs';

interface EvidentiaryObjectionsSectionProps {
  profile: CaseProfile;
  objections: OpposingObjectionEntry[];
  onAddObjection: (entry: Omit<OpposingObjectionEntry, 'id'>) => void;
  onUpdateObjection: (id: string, patch: Partial<Omit<OpposingObjectionEntry, 'id'>>) => void;
  onDeleteObjection: (id: string) => void;
}

export interface ObjectionGroundGuide {
  ground: EvidenceObjectionGround;
  shortRule: string;
  tribunalPitch: string;
  defaultBasis: string;
  oralTemplate: (salutation: string, doc: string, para: string) => string;
}

export const OBJECTION_GROUNDS_PLAYBOOK: ObjectionGroundGuide[] = [
  {
    ground: 's 59 Hearsay',
    shortRule:
      'Second-hand statements made outside court by a third party not called as a witness are inadmissible to prove the truth of what was asserted.',
    tribunalPitch:
      'Even where a Tribunal is not strictly bound by rules of evidence, untested third-party hearsay should be given little or no weight because it cannot be cross-examined.',
    defaultBasis:
      'Second-hand statement by an unnamed/uncalled third party tendered to prove the truth of the assertion; no s 63–69 exception established. Seek exclusion or minimal weight.',
    oralTemplate: (sal, doc, para) =>
      `${sal}, I object to ${para} of ${doc} as hearsay under section 59 of the Evidence Act. The deponent repeats a third-party statement without calling the maker, denying me the opportunity to test it in cross-examination. I ask that the passage be struck out or given no weight.`,
  },
  {
    ground: 's 76 Opinion / Legal Conclusion',
    shortRule:
      'A lay witness cannot state opinions, characterisations, or legal conclusions (e.g., "breached the contract", "acted negligently") unless qualified as an expert under s 79.',
    tribunalPitch:
      'Lay witnesses should confine affidavits to directly observed facts; legal conclusions belong in submissions, not evidence.',
    defaultBasis:
      'Deponent offers an unqualified opinion or legal conclusion without specialist expertise under s 79 or primary factual foundation. Seek exclusion under s 76.',
    oralTemplate: (sal, doc, para) =>
      `${sal}, I object to ${para} of ${doc} under section 76 as an inadmissible lay opinion and legal conclusion. The deponent is not qualified as an expert under section 79, and the passage states a conclusion rather than primary observed facts.`,
  },
  {
    ground: 's 131 Settlement / Mediation Privilege',
    shortRule:
      'Communications or offers made in genuine attempts to negotiate a settlement, mediation, or conciliation are strictly privileged and excluded from substantive hearings.',
    tribunalPitch:
      'Settlement and mediation privilege is a strict public-policy rule applying in both courts and tribunals; without-prejudice offers cannot be disclosed before final orders.',
    defaultBasis:
      'Discloses confidential settlement negotiation / mediation communications protected by Evidence Act s 131. Seek immediate strike-out and removal from the hearing record.',
    oralTemplate: (sal, doc, para) =>
      `${sal}, I raise a serious objection under section 131 of the Evidence Act to ${para} of ${doc}. That passage discloses confidential without-prejudice settlement or mediation communications. I respectfully ask that it be struck out immediately and excluded from the record.`,
  },
  {
    ground: 's 55–56 Irrelevance',
    shortRule:
      'Evidence that cannot rationally affect the assessment of the probability of a fact in issue is irrelevant and inadmissible.',
    tribunalPitch:
      'Collateral personal attacks or unrelated historical grievances waste hearing time and distract from the narrow statutory issues.',
    defaultBasis:
      'Does not rationally bear on any pleaded fact in issue in these proceedings (ss 55–56). Seek exclusion as irrelevant collateral material.',
    oralTemplate: (sal, doc, para) =>
      `${sal}, I object to ${para} of ${doc} under sections 55 and 56 on the ground of relevance. This material does not rationally affect any fact in issue before the bench and is collateral distraction.`,
  },
  {
    ground: 's 135 Unfairly Prejudicial / Misleading',
    shortRule:
      'The court may refuse to admit evidence if its probative value is substantially outweighed by the danger that it is unfairly prejudicial, misleading, or confusing.',
    tribunalPitch:
      'Selective excerpts, unverified smears, or late ambush material deny procedural fairness and should be excluded.',
    defaultBasis:
      'Probative value is minimal and substantially outweighed by unfair prejudice and risk of misleading the bench (s 135). Seek exclusion or s 136 limiting order.',
    oralTemplate: (sal, doc, para) =>
      `${sal}, I object to ${para} of ${doc} under section 135 because any minor probative value is substantially outweighed by unfair prejudice and the danger of misleading the record.`,
  },
  {
    ground: 's 48 Unauthenticated / Incomplete Copy',
    shortRule:
      'Documents, cropped screenshots, or partial correspondence chains without provenance or complete context cannot be properly proved under s 48.',
    tribunalPitch:
      'Ask the Member/Magistrate to require production of the complete, uncropped original email or message chain before placing weight on an isolated screenshot.',
    defaultBasis:
      'Relies on an unauthenticated, cropped, or incomplete copy without original metadata or surrounding context (s 48). Seek exclusion unless complete original is produced.',
    oralTemplate: (sal, doc, para) =>
      `${sal}, I object to ${para} of ${doc} under section 48. The annexure is an incomplete or cropped copy without authentication or surrounding context, and I ask that it be rejected unless the complete original record is produced.`,
  },
  {
    ground: 's 118–119 Client Legal Privilege',
    shortRule:
      'Confidential communications created for the dominant purpose of obtaining legal advice or preparing for litigation are protected from compulsory disclosure or tender.',
    tribunalPitch:
      'Confidential legal advice or litigation preparation notes cannot be tendered by the opposing party without express waiver.',
    defaultBasis:
      'Protected by client legal privilege under ss 118–119; no waiver has occurred. Seek exclusion and return/destruction of privileged material.',
    oralTemplate: (sal, doc, para) =>
      `${sal}, I object to ${para} of ${doc} under sections 118 and 119 on the ground of client legal privilege. That communication was confidential for legal advice or litigation preparation and privilege has not been waived.`,
  },
  {
    ground: 'Form / Argumentative / Speculation',
    shortRule:
      'Affidavits must be in direct factual narrative, not rhetorical argument, emotional commentary, or speculation about another person’s state of mind.',
    tribunalPitch:
      'Ask that argumentative paragraphs be treated strictly as submissions rather than sworn evidence of fact.',
    defaultBasis:
      'Pure submission, speculation as to state of mind, or emotive commentary rather than direct factual observation. Seek strike-out or treatment as submission only.',
    oralTemplate: (sal, doc, para) =>
      `${sal}, I object to the form of ${para} of ${doc}. It is argumentative speculation rather than direct factual evidence, and I ask that it be struck out or treated as submission only, not evidence.`,
  },
];

const RULING_STATUSES: ObjectionRulingStatus[] = [
  'Pending Ruling',
  'Upheld (Struck Out)',
  'Admitted (Limited Weight)',
  'Withdrawn',
];

export function EvidentiaryObjectionsSection({
  profile,
  objections,
  onAddObjection,
  onUpdateObjection,
  onDeleteObjection,
}: EvidentiaryObjectionsSectionProps) {
  const jur = JURISDICTIONS[profile.jurisdiction];
  const { salutation } = useMemo(
    () => getSpokenAddressForCourtTier(profile.courtTier),
    [profile.courtTier]
  );

  const [opposingDocument, setOpposingDocument] = useState(
    profile.opposingParty
      ? `Affidavit of ${profile.opposingParty}`
      : 'Opposing Party Affidavit'
  );
  const [paragraphRef, setParagraphRef] = useState('');
  const [quotedPassage, setQuotedPassage] = useState('');
  const [ground, setGround] = useState<EvidenceObjectionGround>('s 59 Hearsay');
  const [basisAndRulingSought, setBasisAndRulingSought] = useState(
    OBJECTION_GROUNDS_PLAYBOOK[0].defaultBasis
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showPlaybook, setShowPlaybook] = useState(false);

  const selectedGuide = useMemo(
    () =>
      OBJECTION_GROUNDS_PLAYBOOK.find((g) => g.ground === ground) ??
      OBJECTION_GROUNDS_PLAYBOOK[0],
    [ground]
  );

  const handleGroundChange = (nextGround: EvidenceObjectionGround) => {
    const prevWasDefault = OBJECTION_GROUNDS_PLAYBOOK.some(
      (g) => g.defaultBasis.trim() === basisAndRulingSought.trim()
    );
    const nextGuide = OBJECTION_GROUNDS_PLAYBOOK.find((g) => g.ground === nextGround);
    setGround(nextGround);
    if ((!basisAndRulingSought.trim() || prevWasDefault) && nextGuide) {
      setBasisAndRulingSought(nextGuide.defaultBasis);
    }
  };

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!opposingDocument.trim() || !paragraphRef.trim() || !quotedPassage.trim()) return;
    onAddObjection({
      opposingDocument: opposingDocument.trim(),
      paragraphRef: paragraphRef.trim(),
      quotedPassage: quotedPassage.trim(),
      ground,
      basisAndRulingSought: basisAndRulingSought.trim() || selectedGuide.defaultBasis,
      status: 'Pending Ruling',
    });
    setParagraphRef('');
    setQuotedPassage('');
  };

  const buildOralScript = (obj: OpposingObjectionEntry): string => {
    const guide =
      OBJECTION_GROUNDS_PLAYBOOK.find((g) => g.ground === obj.ground) ??
      OBJECTION_GROUNDS_PLAYBOOK[0];
    return guide.oralTemplate(salutation, obj.opposingDocument, obj.paragraphRef);
  };

  const handleCopyScript = async (obj: OpposingObjectionEntry) => {
    try {
      await navigator.clipboard.writeText(buildOralScript(obj));
      setCopiedId(obj.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === obj.id ? null : cur));
      }, 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const pendingCount = objections.filter((o) => o.status === 'Pending Ruling').length;
  const upheldCount = objections.filter((o) => o.status === 'Upheld (Struck Out)').length;

  return (
    <section
      aria-labelledby="objections-heading"
      className="bg-white border border-slate-200 rounded-md p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h2 id="objections-heading" className="text-lg font-semibold text-slate-900">
            Opposing Affidavit Objections Schedule
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
            Challenge inadmissible hearsay, unqualified lay opinion, irrelevant smears, or
            without-prejudice settlement leaks in the opposing party&apos;s affidavit under{' '}
            <span className="font-mono text-slate-800">{jur.evidenceAct}</span>. Serve a crisp
            Schedule of Objections before hearing or read the generated script aloud to{' '}
            <span className="font-semibold text-slate-800">{salutation}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => setShowPlaybook((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Scale className="w-3.5 h-3.5 text-blue-900" aria-hidden="true" />
            <span>{showPlaybook ? 'Hide Evidence Act Guide' : 'Evidence Act Playbook (8)'}</span>
          </button>
          <button
            type="button"
            onClick={() => downloadObjectionsSchedulePdf(profile, objections)}
            disabled={objections.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 disabled:opacity-40 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Objections Schedule (PDF)</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-slate-200 pb-5 text-xs">
        <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-0.5">
          <p className="text-slate-500 font-medium">Total Logged Objections</p>
          <p className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
            {objections.length}
          </p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-0.5">
          <p className="text-slate-500 font-medium">Pending Bench Ruling</p>
          <p className="text-xl font-semibold text-amber-800 font-mono tabular-nums">
            {pendingCount}
          </p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-0.5">
          <p className="text-slate-500 font-medium">Upheld / Struck Out</p>
          <p className="text-xl font-semibold text-emerald-800 font-mono tabular-nums">
            {upheldCount}
          </p>
        </div>
      </div>

      {/* Collapsible 8-Ground Australian Evidence Act Playbook */}
      {showPlaybook && (
        <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Australian Uniform Evidence Act &amp; Tribunal Fairness Reference
            </h3>
            <span className="text-[11px] text-slate-500">
              Tribunals (NCAT/VCAT/QCAT/ACAT): press as weight &amp; procedural fairness
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {OBJECTION_GROUNDS_PLAYBOOK.map((item) => (
              <div
                key={item.ground}
                className="bg-white border border-slate-200 rounded p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-red-900">{item.ground}</p>
                  <button
                    type="button"
                    onClick={() => {
                      handleGroundChange(item.ground);
                      setShowPlaybook(false);
                    }}
                    className="text-[11px] font-medium text-blue-900 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Use Ground
                  </button>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{item.shortRule}</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Tribunal pitch: {item.tribunalPitch}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Objection Form */}
      <form
        onSubmit={handleAdd}
        className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-4 no-print"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5">
            <label
              htmlFor="obj-doc"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Opposing Affidavit / Document
            </label>
            <input
              id="obj-doc"
              type="text"
              required
              value={opposingDocument}
              onChange={(e) => setOpposingDocument(e.target.value)}
              placeholder="e.g. Affidavit of J. Smith dated 12 May 2026"
              className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="obj-para"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Paragraph / Page Ref
            </label>
            <input
              id="obj-para"
              type="text"
              required
              value={paragraphRef}
              onChange={(e) => setParagraphRef(e.target.value)}
              placeholder="e.g. Para 14 (lines 2–5)"
              className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="obj-ground"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Statutory Objection Ground
            </label>
            <select
              id="obj-ground"
              value={ground}
              onChange={(e) => handleGroundChange(e.target.value as EvidenceObjectionGround)}
              className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
            >
              {OBJECTION_GROUNDS_PLAYBOOK.map((g) => (
                <option key={g.ground} value={g.ground}>
                  {g.ground}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="obj-quote"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Objectionable Passage (Exact Quote)
            </label>
            <textarea
              id="obj-quote"
              rows={2}
              required
              value={quotedPassage}
              onChange={(e) => setQuotedPassage(e.target.value)}
              placeholder='e.g. "My plumber told me the tenant clearly broke the pipe on purpose."'
              className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 leading-relaxed"
            />
          </div>

          <div>
            <label
              htmlFor="obj-basis"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Concise Basis &amp; Ruling Sought
            </label>
            <textarea
              id="obj-basis"
              rows={2}
              value={basisAndRulingSought}
              onChange={(e) => setBasisAndRulingSought(e.target.value)}
              className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 leading-relaxed"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-slate-600 leading-relaxed">
            <span className="font-semibold text-slate-800">{selectedGuide.ground}:</span>{' '}
            {selectedGuide.shortRule}
          </p>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Log Objection</span>
          </button>
        </div>
      </form>

      {/* Logged Objections List */}
      {objections.length === 0 ? (
        <div className="border border-dashed border-slate-300 rounded-md p-6 text-center space-y-1">
          <p className="text-sm font-medium text-slate-800">
            No opposing affidavit objections logged yet
          </p>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            When the opposing party serves their affidavit or witness statements, log any
            hearsay, legal conclusions, or without-prejudice disclosures above to generate a
            court-ready Schedule of Objections PDF and live Hearing Room spoken scripts.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
          {objections.map((obj, idx) => {
            const oralScript = buildOralScript(obj);
            return (
              <div key={obj.id} className="p-4 space-y-3 bg-white">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-mono text-slate-600 tabular-nums">
                      <span className="font-semibold text-slate-900">#{idx + 1}</span> ·{' '}
                      {obj.opposingDocument} ·{' '}
                      <span className="font-semibold text-blue-900">{obj.paragraphRef}</span> ·{' '}
                      <span className="font-semibold text-red-800">{obj.ground}</span>
                    </p>
                    <p className="text-sm italic text-slate-900 leading-relaxed">
                      &ldquo;{obj.quotedPassage}&rdquo;
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 no-print">
                    <select
                      aria-label={`Ruling status for objection ${idx + 1}`}
                      value={obj.status}
                      onChange={(e) =>
                        onUpdateObjection(obj.id, {
                          status: e.target.value as ObjectionRulingStatus,
                        })
                      }
                      className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-300 rounded text-slate-800"
                    >
                      {RULING_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleCopyScript(obj)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer whitespace-nowrap"
                    >
                      {copiedId === obj.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>Copied</span>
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
                      onClick={() => onDeleteObjection(obj.id)}
                      aria-label={`Delete objection ${idx + 1}`}
                      className="p-1.5 text-slate-400 hover:text-red-700 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  <span className="font-semibold text-slate-700">Basis &amp; Ruling Sought:</span>{' '}
                  {obj.basisAndRulingSought}
                </p>

                <div className="bg-slate-50 border border-slate-200 rounded p-3 space-y-1">
                  <p className="text-[11px] font-semibold text-blue-900">
                    Spoken Bench Script ({salutation})
                  </p>
                  <p className="text-xs text-slate-800 leading-relaxed">&ldquo;{oralScript}&rdquo;</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
