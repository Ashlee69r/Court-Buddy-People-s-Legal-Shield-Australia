import { jsPDF } from 'jspdf';
import {
  buildExhibitPageRangeMap,
  collectCitedExhibitsForFooter,
  computeClaimTotalsSummary,
  extractExhibitReferences,
  formatAudCurrency,
  formatAustralianDate,
  formatParagraphCitationList,
  getParagraphLinkedExhibits,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  AffidavitParagraph,
  CasePackExtras,
  CaseProfile,
  ChecklistItem,
  EvidenceExhibit,
  OralOutline,
} from '../types/legal';

export interface GeneratedCasePackPdf {
  blob: Blob;
  blobUrl: string;
  pageCount: number;
  filename: string;
}

const PAGE_W = 210; // A4 width in mm
const PAGE_H = 297; // A4 height in mm
const MARGIN_LEFT = 22; // Australian Court Book binding margin
const MARGIN_RIGHT = 18;
const MARGIN_TOP = 20;
const MARGIN_BOTTOM = 20;
const CONTENT_W = PAGE_W - MARGIN_LEFT - MARGIN_RIGHT; // 170mm
const MAX_Y = PAGE_H - MARGIN_BOTTOM;

export function generateCasePackPdf(
  profile: CaseProfile,
  exhibits: EvidenceExhibit[],
  paragraphs: AffidavitParagraph[],
  checklist: ChecklistItem[],
  oralOutline: OralOutline,
  extras?: CasePackExtras
): GeneratedCasePackPdf {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const jur = JURISDICTIONS[profile.jurisdiction];
  const sortedExhibits = [...exhibits].sort((a, b) => a.date.localeCompare(b.date));
  const totalBookPages = sortedExhibits.reduce((sum, item) => sum + item.pageCount, 0);
  const completedTasks = checklist.filter((c) => c.completed).length;

  let y = MARGIN_TOP;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > MAX_Y) {
      doc.addPage();
      y = MARGIN_TOP + 6;
    }
  };

  const drawRule = (color: [number, number, number] = [203, 213, 225], width = 0.3) => {
    doc.setDrawColor(color[0], color[1], color[2]);
    doc.setLineWidth(width);
    doc.line(MARGIN_LEFT, y, PAGE_W - MARGIN_RIGHT, y);
  };

  const drawSectionHeading = (num: string, title: string) => {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 58, 138); // Deep Commonwealth Lapis
    doc.text(`${num}  ${title.toUpperCase()}`, MARGIN_LEFT, y);
    y += 2.5;
    drawRule([30, 58, 138], 0.45);
    y += 6;
    doc.setTextColor(15, 23, 42);
  };

  // =========================================================================
  // COVER HEADER
  // =========================================================================
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text("COURT BUDDY  ·  PEOPLE'S LEGAL SHIELD AUSTRALIA", MARGIN_LEFT, y);
  y += 6.5;

  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  const courtHeadingLines = doc.splitTextToSize(
    profile.courtTier || 'AUSTRALIAN COURT / TRIBUNAL BRIEF PACK',
    CONTENT_W
  );
  doc.text(courtHeadingLines, MARGIN_LEFT, y);
  y += courtHeadingLines.length * 6.8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const matterTitleLines = doc.splitTextToSize(
    profile.caseTitle || 'Self-Represented Litigant Case Preparation Brief',
    CONTENT_W
  );
  doc.text(matterTitleLines, MARGIN_LEFT, y);
  y += matterTitleLines.length * 5 + 2;

  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Jurisdiction: ${jur.code} (${jur.name})   |   File No: ${profile.fileNumber || 'Pending'}   |   Generated: ${new Date().toLocaleDateString('en-AU')}`,
    MARGIN_LEFT,
    y
  );
  y += 3.5;
  drawRule([15, 23, 42], 0.6);
  y += 5;

  // Preparation Disclaimer Banner
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.rect(MARGIN_LEFT, y, CONTENT_W, 11, 'FD');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const disclaimerLines = doc.splitTextToSize(
    'Preparation Notice: Compiled locally for self-represented court preparation. This brief does not constitute legal advice. Confirm filing format and fees with the Court or Tribunal Registry.',
    CONTENT_W - 6
  );
  doc.text(disclaimerLines, MARGIN_LEFT + 3, y + 4.3);
  y += 17;

  // =========================================================================
  // SECTION 1: MATTER PARTICULARS & ORDERS SOUGHT
  // =========================================================================
  drawSectionHeading('01.', 'Matter Particulars & Orders Sought');

  const particulars: [string, string][] = [
    ['Case Title', profile.caseTitle || 'Not specified'],
    ['Court / Tribunal', `${profile.courtTier} (${jur.name})`],
    ['File Number', profile.fileNumber || 'Pending allocation'],
    ['Registry Location', profile.registryLocation || 'Not specified'],
    ['Matter Category', profile.matterCategory],
    [
      'Appearing As',
      `${profile.litigantName || 'Self-Represented Litigant'} (${profile.litigantRole})`,
    ],
    ['Opposing Party', profile.opposingParty || 'Not specified'],
    ['Evidence Filing Deadline', formatAustralianDate(profile.filingDeadline)],
    ['Next Mention / Hearing', formatAustralianDate(profile.hearingDate)],
    ['Governing Rules', jur.proceduralRules],
    ['Evidence Legislation', jur.evidenceAct],
  ];

  const labelColW = 46;
  const valColW = CONTENT_W - labelColW - 2;

  for (const [label, value] of particulars) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const valLines = doc.splitTextToSize(value, valColW);
    const rowH = Math.max(5.8, valLines.length * 4.4 + 1.8);
    ensureSpace(rowH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(label, MARGIN_LEFT, y + 3.6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(valLines, MARGIN_LEFT + labelColW + 2, y + 3.6);

    y += rowH;
    drawRule([226, 232, 240], 0.2);
  }

  y += 5;
  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Orders Sought:', MARGIN_LEFT, y);
  y += 4.5;

  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  const ordersText = profile.ordersSought.trim() || 'No specific orders recorded yet.';
  const orderLines = doc.splitTextToSize(ordersText, CONTENT_W);
  for (const line of orderLines) {
    ensureSpace(5);
    doc.text(line, MARGIN_LEFT, y);
    y += 4.8;
  }
  y += 6;

  // =========================================================================
  // SECTION 2: CHRONOLOGICAL EVIDENCE & COURT BOOK INDEX
  // =========================================================================
  drawSectionHeading('02.', 'Chronological Evidence & Court Book Index');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Indexed Exhibits: ${sortedExhibits.length}   ·   Estimated Court Book Pages: ${totalBookPages}`,
    MARGIN_LEFT,
    y
  );
  y += 5;

  const colX = {
    code: MARGIN_LEFT,
    date: MARGIN_LEFT + 18,
    doc: MARGIN_LEFT + 42,
    custody: MARGIN_LEFT + 124,
    pages: MARGIN_LEFT + 152,
  };

  const drawEvidenceTableHeader = () => {
    doc.setFillColor(241, 245, 249);
    doc.rect(MARGIN_LEFT, y, CONTENT_W, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('Exhibit', colX.code + 1.5, y + 4.7);
    doc.text('Date', colX.date + 1, y + 4.7);
    doc.text('Document & Fact Proved', colX.doc + 1, y + 4.7);
    doc.text('Custody', colX.custody + 1, y + 4.7);
    doc.text('Book', colX.pages + 1, y + 4.7);
    y += 7;
    drawRule([100, 116, 139], 0.35);
    y += 1;
  };

  if (sortedExhibits.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('No evidence exhibits indexed in the Evidence Ledger.', MARGIN_LEFT, y + 4);
    y += 10;
  } else {
    ensureSpace(18);
    drawEvidenceTableHeader();

    let runningPage = 1;
    for (const ex of sortedExhibits) {
      const startPg = runningPage;
      const endPg = runningPage + ex.pageCount - 1;
      runningPage = endPg + 1;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      const titleLines = doc.splitTextToSize(ex.title, 79);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      const factLines = doc.splitTextToSize(ex.factProved, 79);
      const custodyLines = doc.splitTextToSize(
        `${ex.admissibility} (${ex.verified ? 'Verified' : 'Pending'})`,
        26
      );

      const textHeight = titleLines.length * 3.9 + factLines.length * 3.5 + 3.5;
      const rowHeight = Math.max(10, textHeight, custodyLines.length * 3.8 + 3);

      if (y + rowHeight > MAX_Y) {
        doc.addPage();
        y = MARGIN_TOP + 6;
        drawEvidenceTableHeader();
      }

      doc.setFont('courier', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 58, 138);
      doc.text(ex.exhibitCode, colX.code + 1.5, y + 4);

      doc.setFont('courier', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      doc.text(formatAustralianDate(ex.date), colX.date + 1, y + 4);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(titleLines, colX.doc + 1, y + 4);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(71, 85, 105);
      doc.text(factLines, colX.doc + 1, y + 4 + titleLines.length * 3.9);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(51, 65, 85);
      doc.text(custodyLines, colX.custody + 1, y + 4);

      doc.setFont('courier', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(`pp.${startPg}-${endPg}`, colX.pages + 1, y + 4);

      y += rowHeight;
      drawRule([226, 232, 240], 0.2);
    }
  }

  // =========================================================================
  // SECTION 3: FORMAL DRAFT AFFIDAVIT (Starts on Fresh Court Tab Page)
  // =========================================================================
  doc.addPage();
  y = MARGIN_TOP + 4;
  drawSectionHeading('03.', 'Draft Affidavit / Statement');

  // Formal Court Title Block
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  const courtTitleLines = doc.splitTextToSize(profile.courtTier.toUpperCase(), CONTENT_W);
  doc.text(courtTitleLines, MARGIN_LEFT, y);
  y += courtTitleLines.length * 5.5;

  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `Registry: ${profile.registryLocation || '[Insert Registry]'}   ·   File No: ${profile.fileNumber || '[Pending]'}`,
    MARGIN_LEFT,
    y
  );
  y += 5;

  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(0, 0, 0);
  doc.text(profile.caseTitle || '[Applicant] v. [Respondent]', MARGIN_LEFT, y);
  y += 3;
  drawRule([0, 0, 0], 0.5);
  y += 7;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(
    `AFFIDAVIT OF ${(profile.litigantName || '[FULL LEGAL NAME]').toUpperCase()}`,
    MARGIN_LEFT,
    y
  );
  y += 6.5;

  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  const introText = `I, ${profile.litigantName || '[Full Legal Name]'}, of ${
    profile.litigantAddress || '[Residential Address]'
  }, ${profile.litigantOccupation || '[Occupation]'}, ${
    profile.oathType === 'Affirmed'
      ? 'solemnly and sincerely declare and affirm'
      : 'make oath and say'
  } as follows:`;
  const introLines = doc.splitTextToSize(introText, CONTENT_W);
  doc.text(introLines, MARGIN_LEFT, y);
  y += introLines.length * 5.6 + 4;

  if (paragraphs.length === 0) {
    doc.setFont('times', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('No affidavit paragraphs drafted yet.', MARGIN_LEFT, y);
    y += 8;
  } else {
    paragraphs.forEach((p, idx) => {
      const numColW = 9;
      const bodyW = CONTENT_W - numColW;

      doc.setFont('times', 'normal');
      doc.setFontSize(11);
      const bodyLines = doc.splitTextToSize(p.body || '[Draft text pending]', bodyW);
      const headingExtra = p.heading ? 5.2 : 0;
      const blockH = headingExtra + bodyLines.length * 5.5 + 4;

      if (y + Math.min(blockH, 32) > MAX_Y) {
        doc.addPage();
        y = MARGIN_TOP + 6;
      }

      doc.setFont('courier', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`${idx + 1}.`, MARGIN_LEFT, y);

      if (p.heading) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(30, 41, 59);
        doc.text(p.heading.toUpperCase(), MARGIN_LEFT + numColW, y);
        y += 5;
      }

      doc.setFont('times', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      for (const line of bodyLines) {
        ensureSpace(6);
        doc.text(line, MARGIN_LEFT + numColW, y);
        y += 5.4;
      }

      const explicitLinked = getParagraphLinkedExhibits(p);
      const inlineRefs = new Set(extractExhibitReferences(p.body));
      const extraLinked = explicitLinked.filter((c) => !inlineRefs.has(c));
      if (extraLinked.length > 0) {
        ensureSpace(5);
        doc.setFont('courier', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(71, 85, 105);
        doc.text(`[Linked Evidence: ${extraLinked.join(', ')}]`, MARGIN_LEFT + numColW, y);
        y += 4.5;
      }

      y += 3.5;
    });
  }

  // Jurat Execution Block (kept intact on one page)
  ensureSpace(46);
  y += 4;
  drawRule([0, 0, 0], 0.45);
  y += 6.5;

  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text(`${profile.oathType.toUpperCase()} at ____________________________________`, MARGIN_LEFT, y);
  y += 6.5;

  doc.setFont('courier', 'normal');
  doc.setFontSize(9);
  doc.text('on the _____ day of ________________________ 20____', MARGIN_LEFT, y);
  y += 9;
  doc.text('Signature of Deponent: ________________________________________', MARGIN_LEFT, y);
  y += 8;
  doc.text('Before me (Justice of the Peace / Australian Legal Practitioner):', MARGIN_LEFT, y);
  y += 7;
  doc.text('Signature & Stamp:     ________________________________________', MARGIN_LEFT, y);
  y += 6;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Do not sign until physically in the presence of an authorised Australian witness.',
    MARGIN_LEFT,
    y
  );
  y += 10;

  // Exhibit Cross-Reference Index (Schedule of Linked & Cited Exhibits)
  const citedFooterEntries = collectCitedExhibitsForFooter(paragraphs, exhibits);
  if (citedFooterEntries.length > 0) {
    const drawCrossRefHeader = () => {
      doc.setFillColor(241, 245, 249);
      doc.rect(MARGIN_LEFT, y, CONTENT_W, 6.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(15, 23, 42);
      doc.text('Exhibit', MARGIN_LEFT + 1.5, y + 4.4);
      doc.text('Document Description & Date', MARGIN_LEFT + 22, y + 4.4);
      doc.text('Court Book', MARGIN_LEFT + 116, y + 4.4);
      doc.text('Paragraph(s)', PAGE_W - MARGIN_RIGHT - 1.5, y + 4.4, { align: 'right' });
      y += 6.5;
      drawRule([100, 116, 139], 0.35);
      y += 1.5;
    };

    ensureSpace(26);
    drawRule([15, 23, 42], 0.55);
    y += 5.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(15, 23, 42);
    doc.text('EXHIBIT CROSS-REFERENCE INDEX — LINKED & CITED EXHIBITS', MARGIN_LEFT, y);
    y += 4.5;
    drawCrossRefHeader();

    for (const entry of citedFooterEntries) {
      const descLines = doc.splitTextToSize(entry.title, 90);
      const paraRef = formatParagraphCitationList(entry.paragraphNumbers);
      const entryH = descLines.length * 4 + 5.5;
      if (y + entryH > MAX_Y) {
        doc.addPage();
        y = MARGIN_TOP + 6;
        drawCrossRefHeader();
      }

      doc.setFont('courier', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(
        entry.missingFromLedger ? 185 : 30,
        entry.missingFromLedger ? 28 : 58,
        entry.missingFromLedger ? 28 : 138
      );
      doc.text(entry.code, MARGIN_LEFT + 1.5, y + 3.2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.3);
      doc.setTextColor(15, 23, 42);
      doc.text(descLines, MARGIN_LEFT + 22, y + 3.2);

      doc.setFont('courier', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(entry.dateFormatted, MARGIN_LEFT + 22, y + 3.2 + descLines.length * 4);

      doc.setFont('courier', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      doc.text(entry.courtBookRange || '—', MARGIN_LEFT + 116, y + 3.2);

      doc.setFont('courier', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(paraRef, PAGE_W - MARGIN_RIGHT - 1.5, y + 3.2, { align: 'right' });

      y += entryH;
      drawRule([226, 232, 240], 0.2);
      y += 1.5;
    }
    y += 4;
  } else {
    y += 2;
  }

  // =========================================================================
  // SECTION 4: ORAL SUBMISSION OUTLINE & PROCEDURAL CHECKLIST
  // =========================================================================
  ensureSpace(50);
  drawSectionHeading('04.', 'Oral Submission Outline & Procedural Readiness');

  const oralBeats: [string, string][] = [
    ['1. Opening Appearance', oralOutline.openingStatement],
    ['2. Core Issues for Determination', oralOutline.keyIssues],
    ['3. Primary Exhibits & Page References', oralOutline.evidenceSummary],
    ['4. Exact Orders Requested', oralOutline.closingOrders],
  ];

  for (const [heading, text] of oralBeats) {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(heading, MARGIN_LEFT, y);
    y += 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const beatLines = doc.splitTextToSize(text.trim() || 'Not drafted yet.', CONTENT_W);
    for (const line of beatLines) {
      ensureSpace(5);
      doc.text(line, MARGIN_LEFT, y);
      y += 4.5;
    }
    y += 3;
  }

  y += 3;
  ensureSpace(20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Procedural Readiness Checklist (${completedTasks} of ${checklist.length} completed)`,
    MARGIN_LEFT,
    y
  );
  y += 5.5;

  for (const item of checklist) {
    const labelLines = doc.splitTextToSize(
      `[${item.completed ? 'X' : ' '}] (${item.stage}) ${item.label}`,
      CONTENT_W
    );
    ensureSpace(labelLines.length * 4.4 + 2);
    doc.setFont('courier', item.completed ? 'normal' : 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(item.completed ? 100 : 15, item.completed ? 116 : 23, item.completed ? 139 : 42);
    doc.text(labelLines, MARGIN_LEFT, y);
    y += labelLines.length * 4.4 + 1.2;
  }

  const pageRanges = buildExhibitPageRangeMap(exhibits);
  const claimItems = extras?.claimItems ?? [];
  const claimSettings = extras?.claimSettings;
  const witnesses = extras?.witnesses ?? [];
  const witnessQuestions = extras?.witnessQuestions ?? [];
  const serviceLog = extras?.serviceLog ?? [];
  const subpoenas = extras?.subpoenas ?? [];
  const scottResponses = extras?.scottResponses ?? {};
  const customScottIssues = extras?.customScottIssues ?? [];
  const hearingNotes = extras?.hearingNotes ?? [];

  let nextSectionNumber = 5;

  // =========================================================================
  // OPTIONAL SECTION: SCHEDULE OF CLAIMED AMOUNTS & COSTS (AUD)
  // =========================================================================
  if (claimItems.length > 0) {
    const claimTotals = computeClaimTotalsSummary(claimItems, claimSettings, profile.hearingDate);
    y += 6;
    drawSectionHeading(
      String(nextSectionNumber++).padStart(2, '0') + '.',
      'Schedule of Claimed Amounts & Costs (AUD)'
    );

    const colCatW = 40;
    const colAmtW = 30;
    const colDescW = CONTENT_W - colCatW - colAmtW - 4;

    ensureSpace(12);
    doc.setFillColor(241, 245, 249);
    doc.rect(MARGIN_LEFT, y - 4, CONTENT_W, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text('CATEGORY', MARGIN_LEFT + 2, y);
    doc.text('PARTICULARS & EXHIBIT REFERENCE', MARGIN_LEFT + colCatW + 2, y);
    doc.text('AMOUNT (AUD)', PAGE_W - MARGIN_RIGHT - 2, y, { align: 'right' });
    y += 5.5;

    for (const item of claimItems) {
      const exMeta = item.linkedExhibitCode
        ? ` [Exhibit ${item.linkedExhibitCode}${
            pageRanges.get(item.linkedExhibitCode.toUpperCase())
              ? ` · ${pageRanges.get(item.linkedExhibitCode.toUpperCase())}`
              : ''
          }]`
        : '';
      const dateMeta = item.incurredDate ? ` (Incurred ${formatAustralianDate(item.incurredDate)})` : '';
      const catLines = doc.splitTextToSize(item.category, colCatW - 2);
      const descLines = doc.splitTextToSize(`${item.description}${exMeta}${dateMeta}`, colDescW);
      const rowH = Math.max(catLines.length, descLines.length) * 4.2 + 3;

      ensureSpace(rowH + 3);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(catLines, MARGIN_LEFT + 2, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.4);
      doc.setTextColor(15, 23, 42);
      doc.text(descLines, MARGIN_LEFT + colCatW + 2, y);

      doc.setFont('courier', 'bold');
      doc.setFontSize(8.5);
      doc.text(formatAudCurrency(item.amount), PAGE_W - MARGIN_RIGHT - 2, y, { align: 'right' });

      y += rowH - 1;
      drawRule([226, 232, 240], 0.2);
      y += 3.5;
    }

    ensureSpace(16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(71, 85, 105);
    doc.text('Principal Subtotal:', MARGIN_LEFT + colCatW + 2, y);
    doc.setFont('courier', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(formatAudCurrency(claimTotals.principalTotal), PAGE_W - MARGIN_RIGHT - 2, y, {
      align: 'right',
    });
    y += 4.8;

    if (claimSettings?.applyInterest && claimTotals.interestTotal > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `Pre-Judgment Interest (${claimSettings.annualInterestRate.toFixed(2)}% p.a. to ${formatAustralianDate(claimTotals.effectiveEndDate)}):`,
        MARGIN_LEFT + colCatW + 2,
        y
      );
      doc.setFont('courier', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(formatAudCurrency(claimTotals.interestTotal), PAGE_W - MARGIN_RIGHT - 2, y, {
        align: 'right',
      });
      y += 4.8;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 58, 138);
    doc.text('TOTAL CLAIMED:', MARGIN_LEFT + colCatW + 2, y);
    doc.setFont('courier', 'bold');
    doc.text(formatAudCurrency(claimTotals.grandTotal), PAGE_W - MARGIN_RIGHT - 2, y, {
      align: 'right',
    });
    y += 5;
  }

  // =========================================================================
  // OPTIONAL SECTION: WITNESS ROSTER & QUESTIONING SCRIPT
  // =========================================================================
  if (witnesses.length > 0 || witnessQuestions.length > 0) {
    y += 6;
    drawSectionHeading(
      String(nextSectionNumber++).padStart(2, '0') + '.',
      'Witness Roster & Questioning Script'
    );

    const witnessLookup = new Map<string, string>([
      ['opposing-party', profile.opposingParty || 'Opposing Party'],
      ...witnesses.map((w): [string, string] => [w.id, `${w.fullName} (${w.relationshipOrRole})`]),
    ]);

    if (witnesses.length > 0) {
      for (const w of witnesses) {
        const metaLine = `${w.fullName} — ${w.relationshipOrRole}  ·  ${w.category}  ·  ${w.attendanceStatus}${
          w.statementObtained ? '  ·  Statement Held' : '  ·  Statement Pending'
        }`;
        const relLines = doc.splitTextToSize(w.testimonyRelevance || 'No relevance note recorded.', CONTENT_W);
        ensureSpace(relLines.length * 4.2 + 9);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.8);
        doc.setTextColor(15, 23, 42);
        doc.text(doc.splitTextToSize(metaLine, CONTENT_W), MARGIN_LEFT, y);
        y += 4.5;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.4);
        doc.setTextColor(71, 85, 105);
        doc.text(relLines, MARGIN_LEFT, y);
        y += relLines.length * 4.2 + 2.5;
      }
    }

    if (witnessQuestions.length > 0) {
      y += 2;
      ensureSpace(12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(30, 58, 138);
      doc.text(`Ordered Hearing Question Script (${witnessQuestions.length} questions)`, MARGIN_LEFT, y);
      y += 5.5;

      witnessQuestions.forEach((q, idx) => {
        const witnessLabel = witnessLookup.get(q.witnessId) || 'Witness';
        const exRef = q.linkedExhibitCode
          ? `  ·  Exhibit ${q.linkedExhibitCode} (${pageRanges.get(q.linkedExhibitCode.toUpperCase()) || 'Court Book'})`
          : '';
        const qLines = doc.splitTextToSize(`Q${idx + 1}. "${q.questionText}"`, CONTENT_W);
        const factLines = doc.splitTextToSize(
          `Target Fact: ${q.targetFact || '—'}${exRef}`,
          CONTENT_W - 4
        );
        const answerLines = q.witnessAnswer?.trim()
          ? doc.splitTextToSize(`Recorded Answer / Admission: ${q.witnessAnswer.trim()}`, CONTENT_W - 4)
          : [];
        ensureSpace((qLines.length + factLines.length + answerLines.length) * 4.3 + 9);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text(
          `${q.mode.toUpperCase()}  ·  ${witnessLabel}${q.topic ? `  ·  ${q.topic}` : ''}`,
          MARGIN_LEFT,
          y
        );
        y += 4;

        doc.setFont('times', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text(qLines, MARGIN_LEFT, y);
        y += qLines.length * 4.3 + 1;

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text(factLines, MARGIN_LEFT + 3, y);
        y += factLines.length * 4 + (answerLines.length > 0 ? 1 : 3);

        if (answerLines.length > 0) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(30, 58, 138);
          doc.text(answerLines, MARGIN_LEFT + 3, y);
          y += answerLines.length * 4 + 3;
        }
      });
    }
  }

  // =========================================================================
  // OPTIONAL SECTION: PROOF OF SERVICE & SUBPOENA SCHEDULE
  // =========================================================================
  if (serviceLog.length > 0 || subpoenas.length > 0) {
    y += 6;
    drawSectionHeading(
      String(nextSectionNumber++).padStart(2, '0') + '.',
      'Proof of Service & Subpoena Schedule'
    );

    if (serviceLog.length > 0) {
      ensureSpace(10);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(`Registry Filing & Service Log (${serviceLog.length} entries)`, MARGIN_LEFT, y);
      y += 5;

      for (const entry of serviceLog) {
        const headline = `${formatAustralianDate(entry.date)}  ·  ${entry.action}  ·  ${entry.documentName}`;
        const detail = `Method: ${entry.method}  ·  Recipient/Registry: ${entry.recipientOrRegistry}  ·  Ref: ${entry.receiptOrRef || 'None'}  ·  Proof Held: ${entry.proofHeld ? 'Yes' : 'NO'}`;
        const headLines = doc.splitTextToSize(headline, CONTENT_W);
        const detailLines = doc.splitTextToSize(detail, CONTENT_W);
        ensureSpace((headLines.length + detailLines.length) * 4.2 + 4);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.4);
        doc.setTextColor(15, 23, 42);
        doc.text(headLines, MARGIN_LEFT, y);
        y += headLines.length * 4.2;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(entry.proofHeld ? 71 : 185, entry.proofHeld ? 85 : 28, entry.proofHeld ? 105 : 28);
        doc.text(detailLines, MARGIN_LEFT, y);
        y += detailLines.length * 4 + 2.5;
      }
    }

    if (subpoenas.length > 0) {
      y += 2;
      ensureSpace(10);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(`Subpoena & Summons Tracker (${subpoenas.length} records)`, MARGIN_LEFT, y);
      y += 5;

      for (const sub of subpoenas) {
        const headLines = doc.splitTextToSize(
          `[${sub.status}] ${sub.kind} — ${sub.addressee}`,
          CONTENT_W
        );
        const metaLines = doc.splitTextToSize(
          `Schedule: ${sub.scheduleSummary}  |  Last Service: ${formatAustralianDate(sub.lastServiceDate)}  ·  Return: ${formatAustralianDate(sub.returnDate)}  ·  Conduct Money: ${formatAudCurrency(sub.conductMoneyAmount)} (${sub.conductMoneyPaid ? 'Paid' : 'Unpaid'})`,
          CONTENT_W
        );
        ensureSpace((headLines.length + metaLines.length) * 4.2 + 4);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.4);
        doc.setTextColor(15, 23, 42);
        doc.text(headLines, MARGIN_LEFT, y);
        y += headLines.length * 4.2;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text(metaLines, MARGIN_LEFT, y);
        y += metaLines.length * 4 + 2.5;
      }
    }
  }

  // =========================================================================
  // OPTIONAL SECTION: SCOTT SCHEDULE (CONTESTED FACTS & QUANTUM)
  // =========================================================================
  const hasScottEntries =
    Object.values(scottResponses).some(
      (r) => r.opposingPosition.trim() || r.rebuttalNote.trim() || r.opposingAmount > 0
    ) || customScottIssues.length > 0;

  if (hasScottEntries) {
    y += 6;
    drawSectionHeading(
      String(nextSectionNumber++).padStart(2, '0') + '.',
      'Scott Schedule (Contested Facts & Quantum Matrix)'
    );

    let scottIdx = 1;
    let totalClaimedScott = 0;
    let totalOpposingScott = 0;

    for (const item of claimItems) {
      const resp = scottResponses[item.id];
      const opposingAmt = resp?.opposingAmount ?? 0;
      const gap = item.amount - opposingAmt;
      totalClaimedScott += item.amount;
      totalOpposingScott += opposingAmt;
      const status = resp?.status ?? 'In Dispute';

      const headLines = doc.splitTextToSize(
        `Item ${scottIdx++}. ${item.description} [${status}]${
          item.linkedExhibitCode ? `  ·  Exhibit ${item.linkedExhibitCode}` : ''
        }`,
        CONTENT_W
      );
      const figureLine = `Claimed: ${formatAudCurrency(item.amount)}   |   Opposing Position: ${formatAudCurrency(opposingAmt)}   |   Amount in Dispute: ${formatAudCurrency(gap)}`;
      const oppLines = doc.splitTextToSize(
        `Opposing Response: ${resp?.opposingPosition?.trim() || 'Not yet recorded'}`,
        CONTENT_W - 4
      );
      const rebLines = resp?.rebuttalNote?.trim()
        ? doc.splitTextToSize(`Reply / Evidentiary Rebuttal: ${resp.rebuttalNote.trim()}`, CONTENT_W - 4)
        : [];

      ensureSpace((headLines.length + oppLines.length + rebLines.length) * 4.2 + 12);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(headLines, MARGIN_LEFT, y);
      y += headLines.length * 4.2;

      doc.setFont('courier', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 58, 138);
      doc.text(figureLine, MARGIN_LEFT + 3, y);
      y += 4.2;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(71, 85, 105);
      doc.text(oppLines, MARGIN_LEFT + 3, y);
      y += oppLines.length * 4 + 1;

      if (rebLines.length > 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.2);
        doc.setTextColor(15, 23, 42);
        doc.text(rebLines, MARGIN_LEFT + 3, y);
        y += rebLines.length * 4 + 1;
      }

      drawRule([226, 232, 240], 0.2);
      y += 3.5;
    }

    for (const issue of customScottIssues) {
      totalClaimedScott += issue.applicantAmount;
      totalOpposingScott += issue.opposingAmount;
      const headLines = doc.splitTextToSize(
        `Item ${scottIdx++}. ${issue.issueTitle} [${issue.status}]${
          issue.linkedExhibitCode ? `  ·  Exhibit ${issue.linkedExhibitCode}` : ''
        }`,
        CONTENT_W
      );
      const hasAmounts = issue.applicantAmount > 0 || issue.opposingAmount > 0;
      const figureLine = hasAmounts
        ? `Claimed: ${formatAudCurrency(issue.applicantAmount)}   |   Opposing: ${formatAudCurrency(issue.opposingAmount)}   |   Dispute Gap: ${formatAudCurrency(issue.applicantAmount - issue.opposingAmount)}`
        : '';
      const yourLines = doc.splitTextToSize(
        `Your Position: ${issue.applicantPosition || '—'}`,
        CONTENT_W - 4
      );
      const oppLines = doc.splitTextToSize(
        `Opposing Position: ${issue.opposingPosition || 'Not yet recorded'}`,
        CONTENT_W - 4
      );
      const rebLines = issue.rebuttalNote?.trim()
        ? doc.splitTextToSize(`Reply / Rebuttal: ${issue.rebuttalNote.trim()}`, CONTENT_W - 4)
        : [];

      ensureSpace(
        (headLines.length + yourLines.length + oppLines.length + rebLines.length) * 4.2 +
          (hasAmounts ? 12 : 8)
      );

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(headLines, MARGIN_LEFT, y);
      y += headLines.length * 4.2;

      if (figureLine) {
        doc.setFont('courier', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(30, 58, 138);
        doc.text(figureLine, MARGIN_LEFT + 3, y);
        y += 4.2;
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(15, 23, 42);
      doc.text(yourLines, MARGIN_LEFT + 3, y);
      y += yourLines.length * 4 + 0.8;

      doc.setTextColor(71, 85, 105);
      doc.text(oppLines, MARGIN_LEFT + 3, y);
      y += oppLines.length * 4 + 0.8;

      if (rebLines.length > 0) {
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(30, 58, 138);
        doc.text(rebLines, MARGIN_LEFT + 3, y);
        y += rebLines.length * 4 + 0.8;
      }

      drawRule([226, 232, 240], 0.2);
      y += 3.5;
    }

    if (claimItems.length > 0 || totalClaimedScott > 0 || totalOpposingScott > 0) {
      ensureSpace(10);
      doc.setFont('courier', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 58, 138);
      doc.text(
        `SCOTT SCHEDULE TOTALS — Claimed: ${formatAudCurrency(totalClaimedScott)}  |  Opposing: ${formatAudCurrency(totalOpposingScott)}  |  Net Dispute Gap: ${formatAudCurrency(totalClaimedScott - totalOpposingScott)}`,
        MARGIN_LEFT,
        y
      );
      y += 5;
    }
  }

  // =========================================================================
  // OPTIONAL SECTION: HEARING-DAY NOTES, DIRECTIONS & EXHIBIT TENDERS
  // =========================================================================
  if (hearingNotes.length > 0) {
    y += 6;
    drawSectionHeading(
      String(nextSectionNumber++).padStart(2, '0') + '.',
      'Hearing-Day Notes, Bench Directions & Exhibit Tenders'
    );

    for (const note of hearingNotes) {
      const meta = [
        note.timestamp || '--:--',
        note.kind.toUpperCase(),
        note.courtMarking ? `Court Marking: ${note.courtMarking}` : '',
        note.tenderStatus ? `Status: ${note.tenderStatus}` : '',
        note.linkedExhibitCode ? `Case Exhibit: ${note.linkedExhibitCode}` : '',
      ]
        .filter(Boolean)
        .join('  ·  ');
      const bodyLines = doc.splitTextToSize(note.text, CONTENT_W - 3);
      ensureSpace(bodyLines.length * 4.3 + 9);

      doc.setFont('courier', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 58, 138);
      doc.text(meta, MARGIN_LEFT, y);
      y += 4;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.6);
      doc.setTextColor(15, 23, 42);
      doc.text(bodyLines, MARGIN_LEFT + 3, y);
      y += bodyLines.length * 4.3 + 2.8;
    }
  }

  // =========================================================================
  // SECTION 12: OUTLINE OF WRITTEN SUBMISSIONS
  // =========================================================================
  const submissionPoints = extras?.submissionPoints ?? [];
  if (submissionPoints.length > 0) {
    y += 3;
    drawSectionHeading('12.', 'Outline of Written Submissions');
    submissionPoints.forEach((pt, idx) => {
      const titleText = `${idx + 1}. ${pt.issueTitle}${pt.statutoryBasis ? ` (${pt.statutoryBasis})` : ''}`;
      const bodyLines = doc.splitTextToSize(pt.argumentBody, CONTENT_W - 3);
      ensureSpace(bodyLines.length * 4.3 + 11);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(15, 23, 42);
      doc.text(doc.splitTextToSize(titleText, CONTENT_W), MARGIN_LEFT, y);
      y += 4.8;

      doc.setFont('times', 'normal');
      doc.setFontSize(9.5);
      doc.text(bodyLines, MARGIN_LEFT + 3, y);
      y += bodyLines.length * 4.3 + 3;
    });
  }

  // =========================================================================
  // SECTION 13: OPPOSING CONTRADICTIONS & IMPEACHMENT LOG
  // =========================================================================
  const contradictions = extras?.contradictions ?? [];
  if (contradictions.length > 0) {
    y += 3;
    drawSectionHeading('13.', 'Opposing Contradictions & Impeachment Log');
    contradictions.forEach((c, idx) => {
      const header = `${idx + 1}. [${c.severity}] ${c.sourceDoc}${c.linkedExhibitCode ? ` — Rebutted by ${c.linkedExhibitCode}` : ''}`;
      const detailLines = doc.splitTextToSize(
        `Opposing Claim: ${c.opposingClaim}\nRebuttal: ${c.rebuttalFact}\nPut in Cross-Exam: "${c.crossExamPrompt}"`,
        CONTENT_W - 3
      );
      ensureSpace(detailLines.length * 4.2 + 10);

      doc.setFont('courier', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(30, 58, 138);
      doc.text(header.slice(0, 95), MARGIN_LEFT, y);
      y += 4.3;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.4);
      doc.setTextColor(15, 23, 42);
      doc.text(detailLines, MARGIN_LEFT + 3, y);
      y += detailLines.length * 4.2 + 3;
    });
  }

  // =========================================================================
  // SECTION 14: COURT DIRECTIONS & TIMETABLE ORDERS
  // =========================================================================
  const courtDirections = extras?.courtDirections ?? [];
  if (courtDirections.length > 0) {
    y += 3;
    drawSectionHeading('14.', 'Court Directions & Timetable Orders');
    courtDirections.forEach((d) => {
      const meta = `[${d.status}] ${d.orderNumber} (${d.party}) — Due ${formatAustralianDate(d.dueDate)} by ${d.dueTime || '4:00 PM'}`;
      const orderLines = doc.splitTextToSize(
        `${d.orderText}${d.complianceNote ? ` (Note: ${d.complianceNote})` : ''}`,
        CONTENT_W - 3
      );
      ensureSpace(orderLines.length * 4.2 + 9);

      doc.setFont('courier', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 58, 138);
      doc.text(meta.slice(0, 95), MARGIN_LEFT, y);
      y += 4;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(orderLines, MARGIN_LEFT + 3, y);
      y += orderLines.length * 4.2 + 2.8;
    });
  }

  // =========================================================================
  // SECTION 15: SRL DISBURSEMENTS SCHEDULE (CACHIA v HANES)
  // =========================================================================
  const disbursements = extras?.disbursements ?? [];
  if (disbursements.length > 0) {
    const claimableDisb = disbursements.filter(
      (d) => d.category !== 'Personal Time / Lost Wages (Caution)'
    );
    const totalDisb = claimableDisb.reduce((sum, d) => sum + d.amount, 0);
    y += 3;
    drawSectionHeading('15.', 'SRL Disbursements Schedule (Cachia v Hanes)');
    claimableDisb.forEach((d, idx) => {
      const line = `${idx + 1}. ${formatAustralianDate(d.date)} · ${d.category}: ${d.description} (${d.receiptHeld ? 'Receipt Held' : 'Pending'})`;
      const wrapped = doc.splitTextToSize(line, CONTENT_W - 32);
      ensureSpace(wrapped.length * 4.2 + 4);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(wrapped, MARGIN_LEFT, y);
      doc.setFont('courier', 'bold');
      doc.text(formatAudCurrency(d.amount), PAGE_W - MARGIN_RIGHT, y, { align: 'right' });
      y += Math.max(5, wrapped.length * 4.2 + 1.5);
    });
    ensureSpace(8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 58, 138);
    doc.text('TOTAL CLAIMABLE OUT-OF-POCKET DISBURSEMENTS:', MARGIN_LEFT, y + 2);
    doc.setFont('courier', 'bold');
    doc.text(formatAudCurrency(totalDisb), PAGE_W - MARGIN_RIGHT, y + 2, { align: 'right' });
    y += 7;
  }

  // =========================================================================
  // SECTION 16: OPPOSING AFFIDAVIT OBJECTIONS SCHEDULE
  // =========================================================================
  const objections = extras?.objections ?? [];
  if (objections.length > 0) {
    y += 3;
    drawSectionHeading('16.', 'Opposing Affidavit Objections Schedule');
    objections.forEach((obj, idx) => {
      const header = `${idx + 1}. ${obj.opposingDocument} (${obj.paragraphRef})  ·  ${obj.ground}  ·  [${obj.status}]`;
      const quoteLines = doc.splitTextToSize(`Objectionable Passage: "${obj.quotedPassage}"`, CONTENT_W - 4);
      const basisLines = doc.splitTextToSize(`Basis & Ruling Sought: ${obj.basisAndRulingSought}`, CONTENT_W - 4);
      ensureSpace((quoteLines.length + basisLines.length) * 4.2 + 10);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(153, 27, 27);
      doc.text(doc.splitTextToSize(header, CONTENT_W), MARGIN_LEFT, y);
      y += 4.5;

      doc.setFont('times', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(quoteLines, MARGIN_LEFT + 3, y);
      y += quoteLines.length * 4 + 1;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.3);
      doc.setTextColor(15, 23, 42);
      doc.text(basisLines, MARGIN_LEFT + 3, y);
      y += basisLines.length * 4.1 + 3;
    });
  }

  y += 5;
  ensureSpace(22);
  drawRule([203, 213, 225], 0.3);
  y += 4.5;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  const s131Lines = doc.splitTextToSize(
    'Settlement Privilege Exclusion (Evidence Act s 131): Any without-prejudice or Calderbank settlement correspondence drafted in Court Buddy is deliberately excluded from this Court Brief Pack and must be kept strictly separate from open Court Book filings until costs are argued.',
    CONTENT_W
  );
  doc.text(s131Lines, MARGIN_LEFT, y);
  y += s131Lines.length * 3.8 + 2.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 58, 138);
  doc.text(
    `Free Legal Information (${jur.name}): ${jur.legalAidName} — ${jur.legalAidPhone} (${jur.legalAidHours})`,
    MARGIN_LEFT,
    y
  );

  // =========================================================================
  // RUNNING HEADERS & FOOTERS ON ALL PAGES
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);

    if (p > 1) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      const headerLabel = `${profile.caseTitle || 'Court Buddy Case Brief'}  ·  File ${profile.fileNumber || 'Pending'}`;
      doc.text(headerLabel.slice(0, 95), MARGIN_LEFT, 12);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(MARGIN_LEFT, 14, PAGE_W - MARGIN_RIGHT, 14);
    }

    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Court Buddy — People's Legal Shield Australia`,
      MARGIN_LEFT,
      PAGE_H - 10
    );
    doc.text(
      `Page ${p} of ${totalPages}`,
      PAGE_W - MARGIN_RIGHT,
      PAGE_H - 10,
      { align: 'right' }
    );
  }

  const slug = (profile.fileNumber || profile.caseTitle || 'case-pack')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const filename = `court-buddy-${slug || 'case-pack'}.pdf`;

  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);

  return {
    blob,
    blobUrl,
    pageCount: totalPages,
    filename,
  };
}
