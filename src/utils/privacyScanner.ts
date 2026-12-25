import {
  AffidavitParagraph,
  CaseProfile,
  ClaimLineItem,
  EvidenceExhibit,
  OpposingObjectionEntry,
  OralOutline,
  SubmissionPoint,
  WitnessStatement,
  WorkspaceTab,
} from '../types/legal';

export type PrivacySeverity = 'high' | 'review';

export interface PrivacyFinding {
  id: string;
  severity: PrivacySeverity;
  category: string;
  sourceLabel: string;
  targetTab: WorkspaceTab;
  maskedMatch: string;
  guidance: string;
}

function maskDigits(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length <= 4) return '••••';
  return `${trimmed.slice(0, 2)}${'•'.repeat(Math.max(2, trimmed.length - 4))}${trimmed.slice(-2)}`;
}

interface TextSource {
  id: string;
  label: string;
  tab: WorkspaceTab;
  text: string;
}

function scanSource(
  source: TextSource,
  isSafetyMatter: boolean,
  litigantAddress: string
): PrivacyFinding[] {
  const findings: PrivacyFinding[] = [];
  const text = source.text;
  if (!text.trim()) return findings;

  // 1. Tax File Number (TFN) — 9 digits near TFN / tax keywords
  const tfnRegex = /\b(?:tfn|tax\s*file\s*(?:no\.?|number))(?:\s+(?:is|was))?[:\s#-]*(\d{3}[\s-]?\d{3}[\s-]?\d{3})\b/gi;
  for (const match of text.matchAll(tfnRegex)) {
    findings.push({
      id: `${source.id}-tfn-${match.index ?? 0}`,
      severity: 'high',
      category: 'Tax File Number (TFN)',
      sourceLabel: source.label,
      targetTab: source.tab,
      maskedMatch: maskDigits(match[1] ?? match[0]),
      guidance:
        'Never file an unredacted Tax File Number in a court affidavit or annexure. Replace with "[TFN redacted]".',
    });
  }

  // 2. Medicare Number — 10–11 digits near Medicare keyword
  const medicareRegex = /\b(?:medicare(?:\s*(?:no\.?|number|card))?)(?:\s+(?:is|was))?[:\s#-]*(\d{4}[\s-]?\d{5}[\s-]?\d{1,2})\b/gi;
  for (const match of text.matchAll(medicareRegex)) {
    findings.push({
      id: `${source.id}-medicare-${match.index ?? 0}`,
      severity: 'high',
      category: 'Medicare Number',
      sourceLabel: source.label,
      targetTab: source.tab,
      maskedMatch: maskDigits(match[1] ?? match[0]),
      guidance:
        'Redact Medicare card numbers before filing; keep only the document date and provider/service description.',
    });
  }

  // 3. Payment Card (16 digits)
  const cardRegex = /\b(?:\d{4}[\s-]){3}\d{4}\b/g;
  for (const match of text.matchAll(cardRegex)) {
    findings.push({
      id: `${source.id}-card-${match.index ?? 0}`,
      severity: 'high',
      category: 'Credit / Debit Card Number',
      sourceLabel: source.label,
      targetTab: source.tab,
      maskedMatch: maskDigits(match[0]),
      guidance:
        'Mask all but the last 4 digits (e.g. "card ending 1234") before placing statements into a Court Book.',
    });
  }

  // 4. Australian Bank BSB & Account Number
  const bsbRegex = /\b(?:bsb(?:\s+(?:is|was))?[:\s#-]*(\d{3}[\s-]?\d{3})|(?:account|acc(?:t)?\.?)\s*(?:no\.?|number)?(?:\s+(?:is|was))?[:\s#-]*(\d{6,10}))\b/gi;
  for (const match of text.matchAll(bsbRegex)) {
    const digits = match[1] || match[2] || match[0];
    findings.push({
      id: `${source.id}-bank-${match.index ?? 0}`,
      severity: 'high',
      category: 'Bank BSB / Account Number',
      sourceLabel: source.label,
      targetTab: source.tab,
      maskedMatch: maskDigits(digits),
      guidance:
        'Redact personal BSB and full bank account numbers unless expressly required for a payment order (leave last 3–4 digits only).',
    });
  }

  // 5. Driver Licence / Passport / Centrelink CRN
  const idDocRegex = /\b(?:driver(?:'s)?\s*licen[cs]e(?:\s*(?:no\.?|number))?|passport(?:\s*(?:no\.?|number))?|crn|centrelink\s*(?:ref|no\.?|number))(?:\s+(?:is|was))?[:\s#-]*([A-Z0-9]{6,12})\b/gi;
  for (const match of text.matchAll(idDocRegex)) {
    findings.push({
      id: `${source.id}-iddoc-${match.index ?? 0}`,
      severity: 'high',
      category: 'Government ID / CRN Number',
      sourceLabel: source.label,
      targetTab: source.tab,
      maskedMatch: maskDigits(match[1] ?? match[0]),
      guidance:
        'Remove licence, passport, or Centrelink CRN numbers from affidavit text to prevent identity theft on the court file.',
    });
  }

  // 6. Australian Mobile Number (04xx xxx xxx)
  const mobileRegex = /\b(?:\+?61\s?4\d{2}|04\d{2})[\s-]?\d{3}[\s-]?\d{3}\b/g;
  for (const match of text.matchAll(mobileRegex)) {
    findings.push({
      id: `${source.id}-mobile-${match.index ?? 0}`,
      severity: isSafetyMatter ? 'high' : 'review',
      category: 'Personal Mobile Number',
      sourceLabel: source.label,
      targetTab: source.tab,
      maskedMatch: maskDigits(match[0]),
      guidance: isSafetyMatter
        ? 'In personal safety or family matters, redact personal phone numbers and request a confidential address/contact order from the Registry.'
        : 'Confirm whether this mobile number needs to appear in sworn text or can be referred to as "my mobile telephone".',
    });
  }

  // 7. Email Address
  const emailRegex = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
  for (const match of text.matchAll(emailRegex)) {
    findings.push({
      id: `${source.id}-email-${match.index ?? 0}`,
      severity: 'review',
      category: 'Email Address in Body Text',
      sourceLabel: source.label,
      targetTab: source.tab,
      maskedMatch: `${match[0].slice(0, 3)}•••@${match[0].split('@')[1] ?? ''}`,
      guidance:
        'Check whether third-party or personal email addresses should be masked on copies served or filed on the public record.',
    });
  }

  // 8. Date of Birth (DOB / D.O.B. / born on)
  const dobRegex =
    /\b(?:dob|d\.o\.b\.?|date\s+of\s+birth|born\s+on)(?:\s+(?:is|was))?[:\s-]*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{4})\b/gi;
  for (const match of text.matchAll(dobRegex)) {
    findings.push({
      id: `${source.id}-dob-${match.index ?? 0}`,
      severity: isSafetyMatter ? 'high' : 'review',
      category: 'Date of Birth (DOB)',
      sourceLabel: source.label,
      targetTab: source.tab,
      maskedMatch: maskDigits(match[1] ?? match[0]),
      guidance: isSafetyMatter
        ? 'Avoid exposing full Dates of Birth for parties or children in public/served material unless required by a specific court form; check Family Law Part XIVB / s 114Q redaction rules.'
        : 'Verify whether a full Date of Birth is strictly needed here—full DOBs on court files increase identity-theft exposure.',
    });
  }

  // 9. Residential street address in Safety / Family matters
  if (isSafetyMatter && litigantAddress.trim().length >= 8) {
    const streetToken = litigantAddress.trim().split(',')[0].trim();
    if (streetToken.length >= 6 && text.toLowerCase().includes(streetToken.toLowerCase())) {
      findings.push({
        id: `${source.id}-addr-match`,
        severity: 'high',
        category: 'Residential Address in Safety/Family Matter',
        sourceLabel: source.label,
        targetTab: source.tab,
        maskedMatch: `${streetToken.slice(0, 4)}••••`,
        guidance:
          'Your residential address appears in text for a Safety/Family matter. Ask the Registry about using a PO Box or confidential address form.',
      });
    }
  }

  return findings;
}

export function scanWorkspaceForPrivacyRisks(params: {
  profile: CaseProfile;
  paragraphs?: AffidavitParagraph[];
  witnessStatements?: WitnessStatement[];
  claimItems?: ClaimLineItem[];
  oralOutline?: OralOutline;
  exhibits?: EvidenceExhibit[];
  submissionPoints?: SubmissionPoint[];
  objections?: OpposingObjectionEntry[];
}): PrivacyFinding[] {
  const {
    profile,
    paragraphs = [],
    witnessStatements = [],
    claimItems = [],
    oralOutline = {
      openingStatement: '',
      keyIssues: '',
      evidenceSummary: '',
      closingOrders: '',
    },
    exhibits = [],
    submissionPoints = [],
    objections = [],
  } = params;
  const isSafetyMatter =
    profile.matterCategory === 'Personal Safety / Intervention' ||
    profile.matterCategory === 'Family & Parenting';

  const findings: PrivacyFinding[] = [];

  // Special statutory alert: Family Law Act 1975 (Cth) Part XIVB / s 114Q (replaced repealed s 121 on 6 May 2024)
  if (profile.matterCategory === 'Family & Parenting') {
    findings.push({
      id: 'family-law-part-xivb-s114q',
      severity: 'high',
      category: 'Family Law Act Part XIVB / s 114Q Non-Publication Law',
      sourceLabel: 'Matter Classification · Family & Parenting',
      targetTab: 'intake',
      maskedMatch: 'Criminal offence (up to 12 months)',
      guidance:
        'Under Part XIVB (s 114Q) of the Family Law Act 1975 (Cth) (which replaced repealed s 121), it is an indictable offence punishable by up to 12 months imprisonment to publish or communicate to the public (including on social media, websites, or public messaging groups) any account or identifying details of family law proceedings, parties, witnesses, or children. Share court material ONLY with the Court, opposing party/lawyers, and authorised advisers.',
    });
  }

  // Special check: residential address recorded on Affidavit cover in a Safety / Family matter
  const safeAddress = (profile.litigantAddress || '').trim();
  if (
    isSafetyMatter &&
    safeAddress &&
    !/po\s*box|locked\s*bag|c\/o|confidential/i.test(safeAddress)
  ) {
    findings.push({
      id: 'profile-safety-address',
      severity: 'high',
      category: 'Residential Address on Cover Sheet',
      sourceLabel: 'Case Intake · Deponent Address',
      targetTab: 'intake',
      maskedMatch: `${safeAddress.slice(0, 6)}••••`,
      guidance:
        'For Personal Safety / Family proceedings, consider replacing your street address with a PO Box or "Address withheld — confidential form filed with Registry".',
    });
  }

  const sources: TextSource[] = [];

  paragraphs.forEach((para, idx) => {
    sources.push({
      id: `para-${para.id}`,
      label: `Affidavit ¶ ${idx + 1}${para.heading ? ` (${para.heading.slice(0, 28)})` : ''}`,
      tab: 'affidavit',
      text: `${para.heading}\n${para.body}`,
    });
  });

  exhibits.forEach((ex) => {
    sources.push({
      id: `ex-${ex.id}`,
      label: `Exhibit ${ex.exhibitCode}: ${ex.title.slice(0, 28)}`,
      tab: 'evidence',
      text: `${ex.title}\n${ex.factProved}`,
    });
  });

  witnessStatements.forEach((stmt) => {
    sources.push({
      id: `wstmt-${stmt.id}`,
      label: `Witness Statement: ${stmt.title.slice(0, 32)}`,
      tab: 'intake',
      text: stmt.summaryBody,
    });
  });

  claimItems.forEach((item) => {
    sources.push({
      id: `claim-${item.id}`,
      label: `Claim Item: ${item.description.slice(0, 30)}`,
      tab: 'intake',
      text: item.description,
    });
  });

  submissionPoints.forEach((pt, idx) => {
    sources.push({
      id: `sub-${pt.id}`,
      label: `Submission #${idx + 1}: ${pt.issueTitle.slice(0, 28)}`,
      tab: 'protocol',
      text: `${pt.issueTitle}\n${pt.argumentBody}`,
    });
  });

  objections.forEach((obj) => {
    sources.push({
      id: `obj-${obj.id}`,
      label: `Objection (${obj.paragraphRef || 'Opposing'})`,
      tab: 'protocol',
      text: `${obj.quotedPassage}\n${obj.basisAndRulingSought}`,
    });
  });

  const oralCombined = [
    oralOutline.openingStatement,
    oralOutline.keyIssues,
    oralOutline.evidenceSummary,
    oralOutline.closingOrders,
  ].join('\n');
  if (oralCombined.trim()) {
    sources.push({
      id: 'oral-outline',
      label: 'Oral Submission Outline',
      tab: 'protocol',
      text: oralCombined,
    });
  }

  for (const src of sources) {
    findings.push(...scanSource(src, isSafetyMatter, safeAddress));
  }

  return findings;
}
