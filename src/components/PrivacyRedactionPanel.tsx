import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import {
  AffidavitParagraph,
  CaseProfile,
  ClaimLineItem,
  EvidenceExhibit,
  OpposingObjectionEntry,
  OralOutline,
  SubmissionPoint,
  WitnessStatement,
} from '../types/legal';
import { scanWorkspaceForPrivacyRisks } from '../utils/privacyScanner';

interface PrivacyRedactionPanelProps {
  profile: CaseProfile;
  paragraphs: AffidavitParagraph[];
  exhibits?: EvidenceExhibit[];
  witnessStatements?: WitnessStatement[];
  claimItems?: ClaimLineItem[];
  oralOutline?: OralOutline;
  submissionPoints?: SubmissionPoint[];
  objections?: OpposingObjectionEntry[];
}

const EMPTY_ORAL: OralOutline = {
  openingStatement: '',
  keyIssues: '',
  evidenceSummary: '',
  closingOrders: '',
};

export function PrivacyRedactionPanel({
  profile,
  paragraphs,
  exhibits = [],
  witnessStatements = [],
  claimItems = [],
  oralOutline = EMPTY_ORAL,
  submissionPoints = [],
  objections = [],
}: PrivacyRedactionPanelProps) {
  const findings = useMemo(
    () =>
      scanWorkspaceForPrivacyRisks({
        profile,
        paragraphs,
        exhibits,
        witnessStatements,
        claimItems,
        oralOutline,
        submissionPoints,
        objections,
      }),
    [profile, paragraphs, exhibits, witnessStatements, claimItems, oralOutline, submissionPoints, objections]
  );

  const highCount = findings.filter((f) => f.severity === 'high').length;
  const reviewCount = findings.length - highCount;

  return (
    <section
      id="privacy-redaction-scanner"
      aria-labelledby="privacy-scanner-heading"
      className="bg-white border border-slate-200 rounded-md p-5 space-y-4 no-print scroll-mt-24"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-blue-900 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2 id="privacy-scanner-heading" className="text-sm font-semibold text-slate-900">
              Privacy, Redaction &amp; Part XIVB Pre-Flight Scan
            </h2>
            <p className="text-xs text-slate-500">
              Locally scans your Affidavit, Exhibits, Witness Statements, Claim Notes, Submissions,
              and Cover Details for TFNs, Medicare numbers, bank BSB/accounts, DOBs, card digits,
              and Family Law s 114Q / safety exposures before filing.
            </p>
          </div>
        </div>
        <span
          className={`text-xs font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 ${
            highCount > 0
              ? 'text-red-700'
              : reviewCount > 0
                ? 'text-amber-800'
                : 'text-emerald-700'
          }`}
        >
          {findings.length === 0
            ? '0 identifiers detected'
            : `${highCount} high-risk · ${reviewCount} review`}
        </span>
      </div>

      {findings.length === 0 ? (
        <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50/60 border border-emerald-200 rounded-md px-3.5 py-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            No unredacted TFNs, Medicare numbers, bank account numbers, payment cards, or safety
            address exposures detected in your current text. Still check scanned PDF/photo exhibits
            physically before binding your Court Book.
          </span>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 border border-slate-200 rounded-md">
          {findings.map((f) => (
            <li key={f.id} className="p-3.5 flex items-start gap-3">
              <AlertTriangle
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  f.severity === 'high' ? 'text-red-700' : 'text-amber-700'
                }`}
                aria-hidden="true"
              />
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-900">{f.category}</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-slate-600">{f.sourceLabel}</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="font-mono text-slate-700">{f.maskedMatch}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{f.guidance}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
