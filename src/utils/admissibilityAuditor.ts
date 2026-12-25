import { AffidavitParagraph } from '../types/legal';

export type AdmissibilityIssueKind =
  | 'Settlement / Mediation Privilege Risk (s 131)'
  | 'Client Legal Privilege Waiver Risk (s 118–119)'
  | 'Hearsay Risk (s 59)'
  | 'Opinion / Legal Conclusion (s 76)'
  | 'Indirect Conversation Summary (Watson v Foxman)'
  | 'Argumentative / Emotional Language'
  | 'Missing Date or Exhibit Foundation';

export interface AdmissibilityFinding {
  id: string;
  paragraphId: string;
  paragraphNumber: number;
  kind: AdmissibilityIssueKind;
  severity: 'High' | 'Medium';
  matchedPhrase: string;
  explanation: string;
  rewriteTip: string;
}

const SETTLEMENT_PRIVILEGE_REGEX =
  /\b(without prejudice|calderbank|during mediation|at mediation|during conciliation|at conciliation|settlement offer|offered to settle|compromise offer)\b/i;

const CLIENT_PRIVILEGE_WAIVER_REGEX =
  /\b(my lawyer advised me|my solicitor advised me|my solicitor told me|my lawyer told me|my barrister advised|counsel advised me|legal advice i received|on the advice of my lawyer|on legal advice that|privileged advice)\b/i;

const HEARSAY_REGEX =
  /\b(told me that|said to me that|my neighbour said|my friend told me|someone told me|i was told that|i heard that|apparently|rumour has it|according to [a-z]+(?: [a-z]+)?, who said)\b/i;

const OPINION_CONCLUSION_REGEX =
  /\b(negligent(?:ly)?|fraudulent(?:ly)?|illegal(?:ly)?|unlawful(?:ly)?|breached the (?:act|contract|lease|law)|in breach of|acted in bad faith|defective workmanship|legally liable|guilty of|harassed me|discriminated against me|unconscionable|misleading and deceptive)\b/i;

const INDIRECT_CONVERSATION_REGEX =
  /\b((?:he|she|they|we|the respondent|the applicant|the landlord|the agent|the builder)\s+(?:agreed|promised|admitted|assured me|confirmed|acknowledged|accepted|understood)\s+that)\b/i;

const ARGUMENTATIVE_REGEX =
  /\b(clearly|obviously|ridiculous|disgraceful|outrageous|blatant(?:ly)?|total lie|blatant lie|complete lie|utterly unfair|refused to care|appalling|unacceptable behaviour|shocking|terrible job|lazy|incompetent)\b/i;

const DATE_PATTERN =
  /\b(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2}|(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{4})\b/i;

export function auditParagraphAdmissibility(
  paragraph: AffidavitParagraph,
  paragraphNumber: number
): AdmissibilityFinding[] {
  const findings: AdmissibilityFinding[] = [];
  const body = (paragraph.body || '').trim();
  if (!body) return findings;

  const settlementMatch = body.match(SETTLEMENT_PRIVILEGE_REGEX);
  if (settlementMatch) {
    findings.push({
      id: `${paragraph.id}-s131`,
      paragraphId: paragraph.id,
      paragraphNumber,
      kind: 'Settlement / Mediation Privilege Risk (s 131)',
      severity: 'High',
      matchedPhrase: settlementMatch[0],
      explanation:
        'Evidence of settlement negotiations, mediation, or without-prejudice / Calderbank offers is strictly excluded from substantive hearings under Evidence Act s 131. Referring to it in an open Affidavit can cause the paragraph to be struck out or the hearing vacated.',
      rewriteTip:
        'Remove all references to mediation discussions or without-prejudice settlement offers from your open Affidavit. Hold Calderbank letters strictly in reserve for any post-judgment costs argument.',
    });
  }

  const privilegeMatch = body.match(CLIENT_PRIVILEGE_WAIVER_REGEX);
  if (privilegeMatch) {
    findings.push({
      id: `${paragraph.id}-s118`,
      paragraphId: paragraph.id,
      paragraphNumber,
      kind: 'Client Legal Privilege Waiver Risk (s 118–119)',
      severity: 'High',
      matchedPhrase: privilegeMatch[0],
      explanation:
        'Disclosing the substance of confidential legal advice in a filed Affidavit can unintentionally waive Client Legal Privilege (Evidence Act ss 118–122), allowing the opposing party to subpoena your solicitor’s emails and file notes.',
      rewriteTip:
        'State only the factual action you took (e.g. "On 10 March 2026 I sent a written demand [EX-04]") without repeating what a lawyer or duty solicitor advised you privately.',
    });
  }

  const hearsayMatch = body.match(HEARSAY_REGEX);
  if (hearsayMatch) {
    findings.push({
      id: `${paragraph.id}-hearsay`,
      paragraphId: paragraph.id,
      paragraphNumber,
      kind: 'Hearsay Risk (s 59)',
      severity: 'High',
      matchedPhrase: hearsayMatch[0],
      explanation:
        'Second-hand statements from third parties are generally inadmissible to prove the truth of what was said unless an exception applies (e.g. direct admission by the opposing party under s 81, or business record under s 69).',
      rewriteTip:
        'Quote only direct words spoken by the opposing party to you (stating exact date/time), or obtain a signed witness statement from the third party directly.',
    });
  }

  const opinionMatch = body.match(OPINION_CONCLUSION_REGEX);
  if (opinionMatch) {
    findings.push({
      id: `${paragraph.id}-opinion`,
      paragraphId: paragraph.id,
      paragraphNumber,
      kind: 'Opinion / Legal Conclusion (s 76)',
      severity: 'High',
      matchedPhrase: opinionMatch[0],
      explanation:
        'Affidavits must state primary observed facts—not legal conclusions or expert opinions. Drawing legal conclusions (e.g. "negligent", "breached the Act") belongs in Written Submissions.',
      rewriteTip:
        'Replace the legal label with observable facts: what you saw, measured, paid, or received on a specific date, and annex any licensed expert report.',
    });
  }

  const hasDirectQuotes = /["“”]/.test(body) || /words to the (?:following )?effect/i.test(body);
  const indirectSpeechMatch = !hasDirectQuotes ? body.match(INDIRECT_CONVERSATION_REGEX) : null;
  if (indirectSpeechMatch) {
    findings.push({
      id: `${paragraph.id}-watson-foxman`,
      paragraphId: paragraph.id,
      paragraphNumber,
      kind: 'Indirect Conversation Summary (Watson v Foxman)',
      severity: 'Medium',
      matchedPhrase: indirectSpeechMatch[0],
      explanation:
        'Under Watson v Foxman (1995) 49 NSWLR 315, Australian courts give little weight to conclusory summaries of spoken conversations (e.g. "he agreed that...") and often strike them out on objection.',
      rewriteTip:
        'Rewrite in direct speech stating the date, location/call, and exact words (or "words to the following effect"): e.g. \'On 12 Feb 2026 by telephone, Mr Smith said words to the effect: "I will pay the $4,200 by Friday."\'',
    });
  }

  const argMatch = body.match(ARGUMENTATIVE_REGEX);
  if (argMatch) {
    findings.push({
      id: `${paragraph.id}-arg`,
      paragraphId: paragraph.id,
      paragraphNumber,
      kind: 'Argumentative / Emotional Language',
      severity: 'Medium',
      matchedPhrase: argMatch[0],
      explanation:
        'Adjectives like "clearly", "disgraceful", or "outrageous" weaken credibility before Australian judges and tribunal members and invite objections to strike out the paragraph.',
      rewriteTip:
        'Remove emotional adjectives and let the chronology, amounts, and dated exhibits speak for themselves.',
    });
  }

  const hasLinkedExhibit =
    (paragraph.linkedExhibitCodes && paragraph.linkedExhibitCodes.length > 0) ||
    Boolean(paragraph.linkedExhibitCode) ||
    /\bEX-\d+\b/i.test(body);

  if (body.length >= 90 && !DATE_PATTERN.test(body) && !hasLinkedExhibit) {
    findings.push({
      id: `${paragraph.id}-foundation`,
      paragraphId: paragraph.id,
      paragraphNumber,
      kind: 'Missing Date or Exhibit Foundation',
      severity: 'Medium',
      matchedPhrase: 'No date or EX-## reference detected',
      explanation:
        'Factual paragraphs without a specific date or supporting annexure reference are harder for the Bench to verify and easier for an opponent to dispute.',
      rewriteTip:
        'Anchor this paragraph with an exact Australian date (e.g. "On 14 January 2026...") and link the supporting EX-## exhibit if one exists.',
    });
  }

  return findings;
}

export function auditAffidavitAdmissibility(
  paragraphs: AffidavitParagraph[]
): AdmissibilityFinding[] {
  const all: AdmissibilityFinding[] = [];
  paragraphs.forEach((p, idx) => {
    all.push(...auditParagraphAdmissibility(p, idx + 1));
  });
  return all;
}
