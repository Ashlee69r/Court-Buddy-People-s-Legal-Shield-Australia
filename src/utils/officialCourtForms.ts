import { PDFCheckBox, PDFDocument, PDFDropdown, PDFRadioGroup, PDFTextField, StandardFonts, rgb } from 'pdf-lib';
import {
  computeClaimTotalsSummary,
  formatAustralianDate,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  CaseProfile,
  ClaimCalculationSettings,
  ClaimLineItem,
  EvidenceExhibit,
  JurisdictionCode,
} from '../types/legal';

export type OfficialFormTemplateId =
  | 'ncat-general-tenancy'
  | 'vcat-application-orders'
  | 'qcat-minor-civil'
  | 'local-magistrates-claim'
  | 'fcfcoa-initiating-cover'
  | 'fwc-dismissal-summary';

export interface OfficialFormTemplateSpec {
  id: OfficialFormTemplateId;
  code: string;
  title: string;
  forumLabel: string;
  recommendedJurisdictions: JurisdictionCode[];
  officialPortalUrl: string;
  description: string;
  filingNote: string;
}

export const OFFICIAL_COURT_FORM_TEMPLATES: OfficialFormTemplateSpec[] = [
  {
    id: 'ncat-general-tenancy',
    code: 'NCAT-APP',
    title: 'NCAT Application Summary & Orders Sheet (Fillable AcroForm)',
    forumLabel: 'NSW Civil and Administrative Tribunal (NCAT)',
    recommendedJurisdictions: ['NSW'],
    officialPortalUrl: 'https://ncat.nsw.gov.au/how-ncat-works/how-to-apply.html',
    description:
      'Editable A4 AcroForm pre-populated with party details, NSW tribunal division, claim quantum, orders sought, and hearing readiness fields ready to copy or attach to NCAT Online.',
    filingNote: 'Attach as Orders & Particulars Schedule or transcribe directly into NCAT Online Portal.',
  },
  {
    id: 'vcat-application-orders',
    code: 'VCAT-APP',
    title: 'VCAT Application & Points of Claim Summary (Fillable AcroForm)',
    forumLabel: 'Victorian Civil and Administrative Tribunal (VCAT)',
    recommendedJurisdictions: ['VIC'],
    officialPortalUrl: 'https://www.vcat.vic.gov.au/the-vcat-process/when-vcat-starts-a-case/how-to-apply',
    description:
      'Editable A4 AcroForm structured for VCAT Residential Tenancies, Goods & Services, or Building & Property applications with Civil Procedure Act overarching-obligations confirmation.',
    filingNote: 'Use alongside myVCAT online filing or lodge as an attached Points of Claim schedule.',
  },
  {
    id: 'qcat-minor-civil',
    code: 'QCAT-MCD',
    title: 'QCAT Minor Civil Dispute Claim Summary (Fillable AcroForm)',
    forumLabel: 'Queensland Civil and Administrative Tribunal (QCAT)',
    recommendedJurisdictions: ['QLD'],
    officialPortalUrl: 'https://www.qcat.qld.gov.au/applications/forms',
    description:
      'Editable A4 AcroForm aligned with QCAT Form 1 / Form 3 Minor Debt & Consumer Dispute particulars, statutory interest, and pre-action demand verification.',
    filingNote: 'Check QCAT $25,000 Minor Civil Dispute ceiling before filing at your Magistrates Court Registry.',
  },
  {
    id: 'local-magistrates-claim',
    code: 'UCPR-SOC',
    title: 'Local / Magistrates Court Statement of Claim Cover (Fillable AcroForm)',
    forumLabel: 'State & Territory Local / Magistrates Court (All Jurisdictions)',
    recommendedJurisdictions: ['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'],
    officialPortalUrl: 'https://onlineregistry.lawlink.nsw.gov.au/',
    description:
      'Universal editable AcroForm Statement of Claim summary sheet covering Plaintiff/Defendant details, liquidated principal, statutory pre-judgment interest, and concise pleadings.',
    filingNote: 'Verify your state UCPR / Magistrates Court Rules cover form (e.g. NSW Form 3A/3B, VIC Form 5A).',
  },
  {
    id: 'fcfcoa-initiating-cover',
    code: 'FCFCOA-IA',
    title: 'FCFCOA Initiating Application & Orders Sought Cover (Fillable AcroForm)',
    forumLabel: 'Federal Circuit and Family Court of Australia (FCFCOA)',
    recommendedJurisdictions: ['FED'],
    officialPortalUrl: 'https://www.fcfcoa.gov.au/fl/forms',
    description:
      'Editable A4 AcroForm capturing FCFCOA Applicant/Respondent details, Central Practice Direction pre-action compliance (s 60I / Schedule 1), Part XIVB s 114Q notice, and interim/final orders sought.',
    filingNote: 'Lodge official FCFCOA forms via ComCourts Portal; attach this sheet as a structured Orders Schedule.',
  },
  {
    id: 'fwc-dismissal-summary',
    code: 'FWC-F2F8',
    title: 'Fair Work Commission Form F2 / F8 Dismissal Summary (Fillable AcroForm)',
    forumLabel: 'Fair Work Commission (Commonwealth)',
    recommendedJurisdictions: ['FED'],
    officialPortalUrl: 'https://www.fwc.gov.au/apply-or-lodge/forms',
    description:
      'Editable A4 AcroForm tailored for Fair Work Unfair Dismissal (Form F2) or General Protections (Form F8) claims with strict 21-calendar-day statutory deadline tracking.',
    filingNote: 'CRITICAL: Fair Work dismissal applications must be lodged within 21 calendar days of dismissal taking effect.',
  },
];

export interface InspectedPdfField {
  name: string;
  kind: 'text' | 'checkbox' | 'dropdown' | 'radio' | 'other';
  currentValue: string;
  suggestedValue: string;
  matchedSource: string | null;
  options?: string[];
}

export interface PdfInspectionResult {
  fileName: string;
  pageCount: number;
  fields: InspectedPdfField[];
  autoMatchedCount: number;
}

function sanitizePdfAscii(text: string): string {
  return (text || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, ' ')
    .trim();
}

function formatAud(amount: number): string {
  return `$${amount.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function buildMatterFieldSnapshot(
  profile: CaseProfile,
  claimItems: ClaimLineItem[],
  claimSettings: ClaimCalculationSettings,
  exhibits: EvidenceExhibit[]
) {
  const jur = JURISDICTIONS[profile.jurisdiction];
  const claimTotals = computeClaimTotalsSummary(claimItems, claimSettings);
  const isApplicant = profile.litigantRole === 'Applicant / Plaintiff';
  const applicantName = isApplicant ? profile.litigantName : profile.opposingParty;
  const respondentName = isApplicant ? profile.opposingParty : profile.litigantName;
  const todayAu = formatAustralianDate(new Date().toISOString().slice(0, 10));

  return {
    caseTitle: sanitizePdfAscii(profile.caseTitle || ''),
    fileNumber: sanitizePdfAscii(profile.fileNumber || ''),
    jurisdictionCode: jur.code,
    jurisdictionName: sanitizePdfAscii(jur.name),
    courtTier: sanitizePdfAscii(profile.courtTier || ''),
    registryLocation: sanitizePdfAscii(profile.registryLocation || jur.name),
    matterCategory: sanitizePdfAscii(profile.matterCategory || ''),
    litigantRole: sanitizePdfAscii(profile.litigantRole || ''),
    litigantName: sanitizePdfAscii(profile.litigantName || ''),
    litigantOccupation: sanitizePdfAscii(profile.litigantOccupation || ''),
    litigantAddress: sanitizePdfAscii(profile.litigantAddress || ''),
    opposingParty: sanitizePdfAscii(profile.opposingParty || ''),
    applicantName: sanitizePdfAscii(applicantName || ''),
    respondentName: sanitizePdfAscii(respondentName || ''),
    hearingDate: profile.hearingDate ? formatAustralianDate(profile.hearingDate) : '',
    filingDeadline: profile.filingDeadline ? formatAustralianDate(profile.filingDeadline) : '',
    todayAu,
    ordersSought: sanitizePdfAscii(profile.ordersSought || ''),
    principalAud: formatAud(claimTotals.principalTotal),
    interestAud: formatAud(claimTotals.interestTotal),
    grandTotalAud: formatAud(claimTotals.grandTotal),
    grandTotalNumeric: claimTotals.grandTotal.toFixed(2),
    exhibitCount: String(exhibits.length),
    exhibitSummary: sanitizePdfAscii(
      exhibits
        .slice(0, 8)
        .map((ex) => `${ex.exhibitCode}: ${ex.title} (${ex.date || 'undated'})`)
        .join('; ')
    ),
  };
}

/**
 * Builds a genuine editable ISO 32000-1 AcroForm A4 PDF using pdf-lib `PDFForm`
 * pre-populated from the active Australian matter.
 */
export async function generateFillableCourtFormPdf(
  templateId: OfficialFormTemplateId,
  profile: CaseProfile,
  claimItems: ClaimLineItem[],
  claimSettings: ClaimCalculationSettings,
  exhibits: EvidenceExhibit[]
): Promise<{ bytes: Uint8Array; fileName: string; fieldCount: number }> {
  const spec =
    OFFICIAL_COURT_FORM_TEMPLATES.find((t) => t.id === templateId) ??
    OFFICIAL_COURT_FORM_TEMPLATES[0];
  const snap = buildMatterFieldSnapshot(profile, claimItems, claimSettings, exhibits);

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${spec.code} - ${spec.title}`);
  pdfDoc.setAuthor('Court Buddy Australia (100% Local Deterministic Form Builder)');
  pdfDoc.setSubject(`${snap.courtTier} - ${snap.caseTitle}`);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Standard A4 dimensions (595.28 x 841.89 pt)
  const page = pdfDoc.addPage([595.28, 841.89]);
  const form = pdfDoc.getForm();
  const { width, height } = page.getSize();
  const margin = 42;
  const contentWidth = width - margin * 2;

  const navy = rgb(0.118, 0.227, 0.541);
  const slate900 = rgb(0.06, 0.09, 0.16);
  const slate600 = rgb(0.35, 0.4, 0.48);
  const slate200 = rgb(0.84, 0.87, 0.91);
  const bgLight = rgb(0.96, 0.97, 0.99);

  // Header Banner
  page.drawRectangle({
    x: 0,
    y: height - 74,
    width,
    height: 74,
    color: navy,
  });

  page.drawText(sanitizePdfAscii(spec.forumLabel.toUpperCase()), {
    x: margin,
    y: height - 30,
    size: 9.5,
    font: fontBold,
    color: rgb(0.82, 0.88, 0.98),
  });

  page.drawText(sanitizePdfAscii(`${spec.code} | ${spec.title.replace(' (Fillable AcroForm)', '')}`), {
    x: margin,
    y: height - 50,
    size: 13,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText(
    `EDITABLE ACROFORM PDF  |  JURISDICTION: ${snap.jurisdictionCode}  |  PREPARED: ${snap.todayAu}`,
    {
      x: margin,
      y: height - 65,
      size: 7.5,
      font: fontRegular,
      color: rgb(0.76, 0.84, 0.96),
    }
  );

  let y = height - 96;

  const drawSectionHeading = (label: string) => {
    page.drawRectangle({
      x: margin,
      y: y - 4,
      width: contentWidth,
      height: 18,
      color: bgLight,
      borderColor: slate200,
      borderWidth: 0.75,
    });
    page.drawText(label, {
      x: margin + 7,
      y: y + 1,
      size: 8.5,
      font: fontBold,
      color: navy,
    });
    y -= 26;
  };

  const addTextFieldRow = (
    name: string,
    label: string,
    value: string,
    x: number,
    w: number,
    h = 20,
    multiline = false
  ) => {
    page.drawText(label, {
      x,
      y: y + h + 3,
      size: 7.5,
      font: fontBold,
      color: slate600,
    });
    const field = form.createTextField(name);
    if (multiline) {
      field.enableMultiline();
    }
    field.setText(value);
    field.addToPage(page, {
      x,
      y,
      width: w,
      height: h,
      borderColor: slate200,
      borderWidth: 0.9,
      backgroundColor: rgb(1, 1, 1),
      textColor: slate900,
    });
    field.setFontSize(multiline ? 8.5 : 9);
  };

  // Section 1: Court & Proceeding Details
  drawSectionHeading('SECTION 1 — PROCEEDING & REGISTRY DETAILS');
  const halfW = (contentWidth - 12) / 2;

  y -= 12;
  addTextFieldRow('court_forum', 'Court / Tribunal Tier', snap.courtTier, margin, halfW);
  addTextFieldRow('file_number', 'Court / Tribunal File Number', snap.fileNumber || 'To be issued by Registry', margin + halfW + 12, halfW);
  y -= 36;

  addTextFieldRow('registry_location', 'Registry Location', snap.registryLocation, margin, halfW);
  addTextFieldRow('matter_category', 'Dispute / Division Category', snap.matterCategory, margin + halfW + 12, halfW);
  y -= 36;

  addTextFieldRow('hearing_date', 'Listed Hearing / Mention Date', snap.hearingDate || 'TBA', margin, halfW);
  addTextFieldRow('filing_deadline', 'Filing / Statutory Deadline', snap.filingDeadline || 'Check Registry', margin + halfW + 12, halfW);
  y -= 30;

  // Section 2: Parties
  drawSectionHeading('SECTION 2 — PARTIES & SELF-REPRESENTED CONTACT DETAILS');
  y -= 12;
  addTextFieldRow('applicant_name', 'Applicant / Plaintiff Full Name', snap.applicantName, margin, halfW);
  addTextFieldRow('respondent_name', 'Respondent / Defendant Full Name', snap.respondentName, margin + halfW + 12, halfW);
  y -= 36;

  addTextFieldRow('litigant_role', 'Filing Party Role', snap.litigantRole, margin, halfW);
  addTextFieldRow('litigant_occupation', 'Occupation (if required for Affidavit/Form)', snap.litigantOccupation, margin + halfW + 12, halfW);
  y -= 36;

  addTextFieldRow('address_for_service', 'Address for Service (Street / Email for Registry)', snap.litigantAddress, margin, contentWidth);
  y -= 30;

  // Section 3: Financial Claim & Orders Sought
  drawSectionHeading('SECTION 3 — MONETARY CLAIM & ORDERS SOUGHT');
  const thirdW = (contentWidth - 24) / 3;
  y -= 12;
  addTextFieldRow('claim_principal_aud', 'Principal Claim (AUD)', snap.principalAud, margin, thirdW);
  addTextFieldRow('claim_interest_aud', 'Statutory Interest (AUD)', snap.interestAud, margin + thirdW + 12, thirdW);
  addTextFieldRow('claim_total_aud', 'Total Claimed (AUD)', snap.grandTotalAud, margin + (thirdW + 12) * 2, thirdW);
  y -= 84;

  addTextFieldRow(
    'orders_sought',
    'Concise Orders Sought (Editable — paste into online portal or attach as Schedule)',
    snap.ordersSought || '1. Specify exact monetary, tenancy, parenting, or procedural orders sought.',
    margin,
    contentWidth,
    62,
    true
  );
  y -= 78;

  addTextFieldRow(
    'evidence_schedule_summary',
    `Key Supporting Exhibits (${snap.exhibitCount} indexed in Evidence Vault)`,
    snap.exhibitSummary || 'No exhibits indexed yet — add exhibits in Evidence Ledger to auto-populate.',
    margin,
    contentWidth,
    46,
    true
  );
  y -= 32;

  // Section 4: Procedural Compliance & Declarations (Checkboxes)
  drawSectionHeading('SECTION 4 — PRE-LODGEMENT PROCEDURAL CHECKBOXES (EDITABLE)');

  const checkItems = [
    {
      name: 'chk_preaction_steps',
      label: 'Genuine pre-action steps / Letter of Demand / s 60I steps reviewed prior to lodgement.',
      checked: true,
    },
    {
      name: 'chk_non_ai_declaration',
      label: 'Human-Authored Non-AI Compliance: Factual statements verified by litigant (no generative AI drafting).',
      checked: true,
    },
    {
      name: 'chk_privacy_redacted',
      label: 'Sensitive identifiers (TFN, Medicare, Part XIVB s 114Q identifying details) checked before filing.',
      checked: false,
    },
    {
      name: 'chk_fee_waiver_considered',
      label: 'Fee Waiver / Concession Card / Financial Hardship application attached (if applicable).',
      checked: false,
    },
  ];

  for (const item of checkItems) {
    const cb = form.createCheckBox(item.name);
    if (item.checked) cb.check();
    cb.addToPage(page, {
      x: margin + 2,
      y: y - 2,
      width: 11,
      height: 11,
      borderColor: navy,
      borderWidth: 1,
    });
    page.drawText(item.label, {
      x: margin + 19,
      y: y + 0.5,
      size: 8,
      font: fontRegular,
      color: slate900,
    });
    y -= 18;
  }

  y -= 18;
  addTextFieldRow('signature_name', 'Filing Party Printed Name', snap.litigantName, margin, halfW);
  addTextFieldRow('signature_date', 'Date Signed (DD/MM/YYYY)', snap.todayAu, margin + halfW + 12, halfW);

  // Footer
  page.drawLine({
    start: { x: margin, y: 42 },
    end: { x: width - margin, y: 42 },
    thickness: 0.6,
    color: slate200,
  });
  page.drawText(
    sanitizePdfAscii(`Filing Note: ${spec.filingNote}`),
    { x: margin, y: 30, size: 7, font: fontBold, color: slate600 }
  );
  page.drawText(
    'Generated 100% locally by Court Buddy Australia (Zero AI / Zero Cloud). Procedural summary sheet — not legal advice.',
    { x: margin, y: 19, size: 6.8, font: fontRegular, color: slate600 }
  );

  // Refresh appearances so every viewer renders populated text immediately
  form.updateFieldAppearances(fontRegular);

  const bytes = await pdfDoc.save();
  const safeCaseSlug = (snap.caseTitle || 'matter')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);

  return {
    bytes,
    fileName: `${spec.code.toLowerCase()}-${safeCaseSlug || 'court-form'}-fillable.pdf`,
    fieldCount: form.getFields().length,
  };
}

/**
 * Smart heuristic matching between arbitrary official Australian government PDF AcroForm
 * field names (e.g. from NCAT, VCAT, QCAT, FCFCOA, Fair Work) and active Court Buddy data.
 */
function matchFieldNameToMatter(
  fieldName: string,
  snap: ReturnType<typeof buildMatterFieldSnapshot>
): { value: string; source: string } | null {
  const n = fieldName.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  if (/(file|case|matter|proceeding|claim).*(num|no|id|ref)|^(file|case) no/.test(n)) {
    return snap.fileNumber ? { value: snap.fileNumber, source: 'Case File Number' } : null;
  }
  if (/(case|matter).*(title|name)/.test(n)) {
    return snap.caseTitle ? { value: snap.caseTitle, source: 'Case Title' } : null;
  }
  if (/(applicant|plaintiff|claimant|complainant).*(name|full)/.test(n) || n === 'applicant' || n === 'plaintiff') {
    return snap.applicantName ? { value: snap.applicantName, source: 'Applicant / Plaintiff Name' } : null;
  }
  if (/(respondent|defendant|employer|landlord).*(name|full)/.test(n) || n === 'respondent' || n === 'defendant') {
    return snap.respondentName ? { value: snap.respondentName, source: 'Respondent / Defendant Name' } : null;
  }
  if (/(your name|full name|deponent|party name|given name|printed name|signature name)/.test(n)) {
    return snap.litigantName ? { value: snap.litigantName, source: 'Your Full Name' } : null;
  }
  if (/(address|service address|residential|postal)/.test(n)) {
    return snap.litigantAddress ? { value: snap.litigantAddress, source: 'Address for Service' } : null;
  }
  if (/(occupation|profession|job)/.test(n)) {
    return snap.litigantOccupation ? { value: snap.litigantOccupation, source: 'Occupation' } : null;
  }
  if (/(registry|location|venue|suburb|city)/.test(n)) {
    return snap.registryLocation ? { value: snap.registryLocation, source: 'Registry Location' } : null;
  }
  if (/(court|tribunal|forum|division)/.test(n)) {
    return snap.courtTier ? { value: snap.courtTier, source: 'Court / Tribunal Tier' } : null;
  }
  if (/(state|jurisdiction|territory)/.test(n)) {
    return { value: snap.jurisdictionCode, source: 'Jurisdiction' };
  }
  if (/(hearing|mention|return|listing).*(date)/.test(n)) {
    return snap.hearingDate ? { value: snap.hearingDate, source: 'Hearing Date' } : null;
  }
  if (/(deadline|due date|filing date)/.test(n)) {
    return snap.filingDeadline ? { value: snap.filingDeadline, source: 'Filing Deadline' } : null;
  }
  if (/(date signed|todays date|signature date|^date$)/.test(n)) {
    return { value: snap.todayAu, source: "Today's Date (AU)" };
  }
  if (/(total|claim amount|amount claimed|quantum|sum claimed)/.test(n)) {
    return { value: snap.grandTotalAud, source: 'Total Claim (AUD)' };
  }
  if (/(interest)/.test(n)) {
    return { value: snap.interestAud, source: 'Statutory Interest (AUD)' };
  }
  if (/(principal)/.test(n)) {
    return { value: snap.principalAud, source: 'Principal Claim (AUD)' };
  }
  if (/(orders|remedy|relief sought|what orders)/.test(n)) {
    return snap.ordersSought ? { value: snap.ordersSought, source: 'Orders Sought' } : null;
  }
  if (/(exhibit|attachment|evidence)/.test(n)) {
    return snap.exhibitSummary ? { value: snap.exhibitSummary, source: 'Evidence Summary' } : null;
  }

  return null;
}

/**
 * Inspects any uploaded official PDF's AcroForm fields and returns smart-matched
 * values from the active Court Buddy matter.
 */
export async function inspectAndSuggestOfficialPdfFields(
  pdfBytes: Uint8Array,
  fileName: string,
  profile: CaseProfile,
  claimItems: ClaimLineItem[],
  claimSettings: ClaimCalculationSettings,
  exhibits: EvidenceExhibit[]
): Promise<PdfInspectionResult> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const form = pdfDoc.getForm();
  const rawFields = form.getFields();
  const snap = buildMatterFieldSnapshot(profile, claimItems, claimSettings, exhibits);

  let autoMatchedCount = 0;
  const fields: InspectedPdfField[] = rawFields.map((field) => {
    const name = field.getName();
    let kind: InspectedPdfField['kind'] = 'other';
    let currentValue = '';
    let options: string[] | undefined;

    if (field instanceof PDFTextField) {
      kind = 'text';
      currentValue = field.getText() ?? '';
    } else if (field instanceof PDFCheckBox) {
      kind = 'checkbox';
      currentValue = field.isChecked() ? 'true' : 'false';
    } else if (field instanceof PDFDropdown) {
      kind = 'dropdown';
      options = field.getOptions();
      currentValue = field.getSelected().join(', ');
    } else if (field instanceof PDFRadioGroup) {
      kind = 'radio';
      options = field.getOptions();
      currentValue = field.getSelected() ?? '';
    }

    const match = kind === 'text' ? matchFieldNameToMatter(name, snap) : null;
    if (match) autoMatchedCount += 1;

    return {
      name,
      kind,
      currentValue,
      suggestedValue: match ? match.value : currentValue,
      matchedSource: match ? match.source : null,
      options,
    };
  });

  return {
    fileName,
    pageCount: pdfDoc.getPageCount(),
    fields,
    autoMatchedCount,
  };
}

/**
 * Applies user-confirmed field values into an uploaded official PDF's AcroForm
 * and returns the filled PDF bytes.
 */
export async function applyValuesToOfficialPdf(
  pdfBytes: Uint8Array,
  fieldValues: Record<string, string>,
  flatten = false
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const form = pdfDoc.getForm();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  for (const field of form.getFields()) {
    const name = field.getName();
    if (!(name in fieldValues)) continue;
    const rawVal = fieldValues[name];

    try {
      if (field instanceof PDFTextField) {
        field.setText(sanitizePdfAscii(rawVal));
      } else if (field instanceof PDFCheckBox) {
        if (rawVal === 'true' || rawVal === '1' || rawVal.toLowerCase() === 'yes') {
          field.check();
        } else {
          field.uncheck();
        }
      } else if (field instanceof PDFDropdown) {
        const opts = field.getOptions();
        if (rawVal && opts.includes(rawVal)) {
          field.select(rawVal);
        }
      } else if (field instanceof PDFRadioGroup) {
        const opts = field.getOptions();
        if (rawVal && opts.includes(rawVal)) {
          field.select(rawVal);
        }
      }
    } catch {
      // Skip individual read-only or incompatible AcroForm widget gracefully
    }
  }

  try {
    form.updateFieldAppearances(font);
  } catch {
    // Some government PDFs contain custom XFA/font dictionaries; preserve fields as-is
  }

  if (flatten) {
    try {
      form.flatten();
    } catch {
      // Leave unflattened if PDF uses unsupported widget structures
    }
  }

  return pdfDoc.save();
}
