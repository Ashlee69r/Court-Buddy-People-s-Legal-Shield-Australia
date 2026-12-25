import { jsPDF } from 'jspdf';
import {
  collectCitedExhibitsForFooter,
  extractExhibitReferences,
  formatParagraphCitationList,
  getAiPracticeDirectionForJurisdiction,
  getParagraphLinkedExhibits,
  JURISDICTIONS,
} from '../data/australianLegalData';
import { AffidavitParagraph, CaseProfile, EvidenceExhibit } from '../types/legal';

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_LEFT = 24; // Standard Australian registry binding margin
const MARGIN_RIGHT = 20;
const MARGIN_TOP = 20;
const MARGIN_BOTTOM = 22;
const CONTENT_W = PAGE_W - MARGIN_LEFT - MARGIN_RIGHT; // 166mm
const MAX_Y = PAGE_H - MARGIN_BOTTOM;

export function generateStandaloneAffidavitPdf(
  profile: CaseProfile,
  exhibits: EvidenceExhibit[],
  paragraphs: AffidavitParagraph[],
  includeCitationFooter = true,
  includeAiComplianceDeclaration = true
): { blob: Blob; filename: string; pageCount: number } {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const jur = JURISDICTIONS[profile.jurisdiction];
  const deponentName = profile.litigantName.trim() || '[FULL LEGAL NAME]';
  const deponentAddress = profile.litigantAddress.trim() || '[Residential Address]';
  const deponentOccupation = profile.litigantOccupation.trim() || '[Occupation]';
  const oathPhrase =
    profile.oathType === 'Affirmed'
      ? 'solemnly and sincerely declare and affirm'
      : 'make oath and say';

  let y = MARGIN_TOP;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > MAX_Y) {
      doc.addPage();
      y = MARGIN_TOP + 6;
    }
  };

  const drawRule = (color: [number, number, number] = [148, 163, 184], width = 0.35) => {
    doc.setDrawColor(color[0], color[1], color[2]);
    doc.setLineWidth(width);
    doc.line(MARGIN_LEFT, y, PAGE_W - MARGIN_RIGHT, y);
  };

  // =========================================================================
  // FORMAL COURT FILING HEADING BLOCK
  // =========================================================================
  doc.setFont('times', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(15, 23, 42);
  const courtLines = doc.splitTextToSize(
    (profile.courtTier || 'AUSTRALIAN COURT / TRIBUNAL').toUpperCase(),
    CONTENT_W
  );
  doc.text(courtLines, MARGIN_LEFT, y);
  y += courtLines.length * 5.6 + 1;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `JURISDICTION: ${jur.name.toUpperCase()}   |   REGISTRY: ${(
      profile.registryLocation || '[Insert Registry]'
    ).toUpperCase()}`,
    MARGIN_LEFT,
    y
  );
  y += 4.6;
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`FILE NO: ${profile.fileNumber || '[Insert File Number]'}`, MARGIN_LEFT, y);
  y += 3.5;
  drawRule([15, 23, 42], 0.6);
  y += 6;

  // Matter Parties Box
  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  const matterLines = doc.splitTextToSize(
    profile.caseTitle || '[Applicant / Plaintiff] v [Respondent / Defendant]',
    CONTENT_W
  );
  doc.text(matterLines, MARGIN_LEFT, y);
  y += matterLines.length * 5.2 + 1.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Filed by: ${deponentName} (${profile.litigantRole})   ·   Opposing Party: ${
      profile.opposingParty || '[Opposing Party]'
    }`,
    MARGIN_LEFT,
    y
  );
  y += 5;
  drawRule([148, 163, 184], 0.35);
  y += 7;

  // Document Title
  doc.setFont('times', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`AFFIDAVIT OF ${deponentName.toUpperCase()}`, PAGE_W / 2, y, { align: 'center' });
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${profile.oathType} on ______ / ______ / 20____   ·   ${jur.evidenceAct}`,
    PAGE_W / 2,
    y,
    { align: 'center' }
  );
  y += 8;

  // Deponent Opening Declaration
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  const preambleLines = doc.splitTextToSize(
    `I, ${deponentName}, of ${deponentAddress}, ${deponentOccupation}, ${oathPhrase} as follows:`,
    CONTENT_W
  );
  doc.text(preambleLines, MARGIN_LEFT, y);
  y += preambleLines.length * 5.3 + 5;

  // =========================================================================
  // NUMBERED FACTUAL PARAGRAPHS
  // =========================================================================
  if (paragraphs.length === 0) {
    doc.setFont('times', 'italic');
    doc.setFontSize(10.5);
    doc.setTextColor(100, 116, 139);
    doc.text('[No affidavit paragraphs drafted yet.]', MARGIN_LEFT, y);
    y += 10;
  } else {
    const numColW = 10;
    const bodyColW = CONTENT_W - numColW;

    paragraphs.forEach((para, idx) => {
      const explicitLinked = getParagraphLinkedExhibits(para);
      const inlineRefs = new Set(extractExhibitReferences(para.body));
      const extraLinked = explicitLinked.filter((c) => !inlineRefs.has(c));

      const headingLines = para.heading.trim()
        ? doc.splitTextToSize(para.heading.trim(), bodyColW)
        : [];
      const bodyLines = doc.splitTextToSize(
        para.body.trim() || '[Paragraph text pending]',
        bodyColW
      );
      const extraLines =
        extraLinked.length > 0
          ? doc.splitTextToSize(`[Linked Exhibits: ${extraLinked.join(', ')}]`, bodyColW)
          : [];

      const estimatedHeight =
        headingLines.length * 5 +
        bodyLines.length * 5.2 +
        extraLines.length * 4.4 +
        5;

      ensureSpace(Math.min(estimatedHeight, 48));

      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(`${idx + 1}.`, MARGIN_LEFT, y);

      if (headingLines.length > 0) {
        doc.setFont('times', 'bold');
        doc.setFontSize(10.8);
        doc.text(headingLines, MARGIN_LEFT + numColW, y);
        y += headingLines.length * 5 + 0.8;
      }

      doc.setFont('times', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);

      for (const line of bodyLines) {
        ensureSpace(6);
        doc.text(line, MARGIN_LEFT + numColW, y);
        y += 5.2;
      }

      if (extraLines.length > 0) {
        y += 0.8;
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(71, 85, 105);
        for (const line of extraLines) {
          ensureSpace(5);
          doc.text(line, MARGIN_LEFT + numColW, y);
          y += 4.3;
        }
      }

      y += 4.2;
    });
  }

  // =========================================================================
  // 2025-2026 HUMAN-AUTHORSHIP & GENERATIVE AI NON-USE COMPLIANCE CERTIFICATE
  // =========================================================================
  if (includeAiComplianceDeclaration) {
    const aiRule = getAiPracticeDirectionForJurisdiction(profile.jurisdiction);
    const certBodyLines = doc.splitTextToSize(aiRule.certificateStatement, CONTENT_W - 8);
    const certBoxH = 12 + certBodyLines.length * 4.3 + 4;
    y += 3;
    ensureSpace(certBoxH + 4);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(30, 58, 138);
    doc.setLineWidth(0.35);
    doc.rect(MARGIN_LEFT, y, CONTENT_W, certBoxH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 58, 138);
    doc.text(aiRule.certificateHeading, MARGIN_LEFT + 4, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(aiRule.citation, MARGIN_LEFT + 4, y + 9.5);

    doc.setFont('times', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(certBodyLines, MARGIN_LEFT + 4, y + 14.5);

    y += certBoxH + 3;
  }

  // =========================================================================
  // FORMAL JURAT & WITNESS EXECUTION BLOCK (KEPT TOGETHER ON ONE PAGE)
  // =========================================================================
  y += 4;
  ensureSpace(66);
  drawRule([15, 23, 42], 0.45);
  y += 7;

  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`${profile.oathType.toUpperCase()} at:  _____________________________________________`, MARGIN_LEFT, y);
  y += 6.5;
  doc.setFont('times', 'normal');
  doc.text('on the ________ day of __________________________ 20______', MARGIN_LEFT, y);
  y += 11;

  doc.text('Signature of Deponent:   ________________________________________', MARGIN_LEFT, y);
  y += 5.2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(100, 116, 139);
  doc.text(`(${deponentName})`, MARGIN_LEFT + 39, y);
  y += 9;

  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Before me:', MARGIN_LEFT, y);
  y += 7;

  doc.setFont('times', 'normal');
  doc.text('Signature of Authorised Witness:  _______________________________', MARGIN_LEFT, y);
  y += 7;
  doc.text('Full Name of Witness:            _______________________________', MARGIN_LEFT, y);
  y += 7;
  doc.text('Capacity / Qualification:        Justice of the Peace / Australian Legal Practitioner', MARGIN_LEFT, y);
  y += 7;
  doc.text('JP / Practising Certificate No.: _______________________________', MARGIN_LEFT, y);
  y += 6;

  // =========================================================================
  // OPTIONAL ANNEXURE & EXHIBIT CROSS-REFERENCE INDEX
  // =========================================================================
  const citedEntries = collectCitedExhibitsForFooter(paragraphs, exhibits);
  if (includeCitationFooter && citedEntries.length > 0) {
    y += 8;
    ensureSpace(26);
    drawRule([30, 58, 138], 0.45);
    y += 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 58, 138);
    doc.text(
      `ANNEXURE & EXHIBIT CROSS-REFERENCE INDEX (${citedEntries.length} ${
        citedEntries.length === 1 ? 'EXHIBIT' : 'EXHIBITS'
      })`,
      MARGIN_LEFT,
      y
    );
    y += 5.5;

    const colIdW = 20;
    const colDateW = 26;
    const colParaW = 30;
    const colTitleW = CONTENT_W - colIdW - colDateW - colParaW - 4;

    doc.setFillColor(241, 245, 249);
    doc.rect(MARGIN_LEFT, y - 3.8, CONTENT_W, 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    doc.text('EXHIBIT', MARGIN_LEFT + 1.5, y);
    doc.text('DATE', MARGIN_LEFT + colIdW + 1, y);
    doc.text('DOCUMENT TITLE & COURT BOOK', MARGIN_LEFT + colIdW + colDateW + 1, y);
    doc.text('CITED IN', PAGE_W - MARGIN_RIGHT - 1.5, y, { align: 'right' });
    y += 5.2;

    for (const entry of citedEntries) {
      const exists = !entry.missingFromLedger;
      const titleText = exists
        ? `${entry.title}${entry.courtBookRange ? ` (Book ${entry.courtBookRange})` : ''}`
        : '[Referenced in text — not yet indexed in Evidence Ledger]';
      const titleLines = doc.splitTextToSize(titleText, colTitleW);
      const paraLabel = formatParagraphCitationList(entry.paragraphNumbers);
      const rowH = Math.max(1, titleLines.length) * 4.2 + 2.5;

      ensureSpace(rowH + 3);

      doc.setFont('courier', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(exists ? 30 : 185, exists ? 58 : 28, exists ? 138 : 28);
      doc.text(entry.code, MARGIN_LEFT + 1.5, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(entry.dateFormatted || '—', MARGIN_LEFT + colIdW + 1, y);

      doc.setTextColor(15, 23, 42);
      doc.text(titleLines, MARGIN_LEFT + colIdW + colDateW + 1, y);

      doc.setFont('courier', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      doc.text(paraLabel, PAGE_W - MARGIN_RIGHT - 1.5, y, { align: 'right' });

      y += rowH - 1;
      drawRule([226, 232, 240], 0.2);
      y += 3.2;
    }
  }

  // =========================================================================
  // RUNNING HEADERS & COURT PAGINATION FOOTERS
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);

    if (p > 1) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `AFFIDAVIT OF ${deponentName.toUpperCase()}  ·  FILE ${profile.fileNumber || 'PENDING'}`.slice(
          0,
          95
        ),
        MARGIN_LEFT,
        12
      );
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(MARGIN_LEFT, 14, PAGE_W - MARGIN_RIGHT, 14);
    }

    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Deponent Initials: ________     Witness Initials: ________`,
      MARGIN_LEFT,
      PAGE_H - 11
    );
    doc.text(`Page ${p} of ${totalPages}`, PAGE_W - MARGIN_RIGHT, PAGE_H - 11, {
      align: 'right',
    });
  }

  const slug = (profile.fileNumber || profile.litigantName || 'draft-affidavit')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);

  return {
    blob: doc.output('blob'),
    filename: `affidavit-${slug || 'draft'}.pdf`,
    pageCount: totalPages,
  };
}

export function downloadStandaloneAffidavitPdf(
  profile: CaseProfile,
  exhibits: EvidenceExhibit[],
  paragraphs: AffidavitParagraph[],
  includeCitationFooter = true,
  includeAiComplianceDeclaration = true
): number {
  const { blob, filename, pageCount } = generateStandaloneAffidavitPdf(
    profile,
    exhibits,
    paragraphs,
    includeCitationFooter,
    includeAiComplianceDeclaration
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return pageCount;
}
