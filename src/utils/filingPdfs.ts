import { jsPDF } from 'jspdf';
import {
  buildExhibitPageRangeMap,
  computeClaimTotalsSummary,
  formatAudCurrency,
  formatAustralianDate,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  AffidavitParagraph,
  CaseProfile,
  ClaimCalculationSettings,
  ClaimLineItem,
  ConsentOrdersDraft,
  CustomScottIssue,
  DisbursementEntry,
  DiscoveryDocumentEntry,
  EvidenceExhibit,
  InterlocutoryDraft,
  LimitationCheckState,
  NoticeToProduceRequest,
  OpposingContradiction,
  OpposingObjectionEntry,
  PreActionNoticeDraft,
  ScottScheduleResponse,
  ServiceFilingEntry,
  SubmissionPoint,
} from '../types/legal';
import { formatFileSize, StoredExhibitFileMeta } from './evidenceFileVault';

function sanitizePdfText(value: string): string {
  return value
    .replace(/\u2014/g, '--')
    .replace(/\u2013/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/\u2022/g, '*');
}

function makeSlug(profile: CaseProfile, fallback: string): string {
  return (profile.fileNumber || profile.caseTitle || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 44);
}

function addPageFooters(doc: jsPDF, leftLabel: string): void {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.line(22, pageHeight - 16, pageWidth - 18, pageHeight - 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(leftLabel), 22, pageHeight - 11);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 18, pageHeight - 11, { align: 'right' });
  }
}

export function downloadCourtBookPackPdf(
  profile: CaseProfile,
  exhibits: EvidenceExhibit[],
  options: {
    includeCover: boolean;
    includeDividers: boolean;
    includeCertificates: boolean;
  }
): void {
  const { includeCover, includeDividers, includeCertificates } = options;
  if (!includeCover && !includeDividers && !includeCertificates) return;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const forum = profile.courtTier.split('(')[0].trim();
  const deponent = profile.litigantName.trim() || '[Full Name of Deponent]';
  const oathLower = profile.oathType.toLowerCase();

  const sorted = [...exhibits].sort((a, b) => {
    const cmp = (a.date || '9999-99-99').localeCompare(b.date || '9999-99-99');
    return cmp !== 0 ? cmp : a.exhibitCode.localeCompare(b.exhibitCode);
  });
  let cursorPage = 1;
  const paginated = sorted.map((ex) => {
    const startPage = cursorPage;
    const endPage = cursorPage + Math.max(1, ex.pageCount) - 1;
    cursorPage = endPage + 1;
    return { ...ex, startPage, endPage };
  });
  const totalBookPages = paginated.reduce((s, e) => s + Math.max(1, e.pageCount), 0);

  let hasStartedFirstPage = false;
  const startNewPage = () => {
    if (hasStartedFirstPage) {
      doc.addPage();
    }
    hasStartedFirstPage = true;
  };

  const marginL = 22;
  const marginR = 18;
  const contentW = 210 - marginL - marginR;

  if (includeCover) {
    startNewPage();
    let y = 24;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 58, 138);
    doc.text(sanitizePdfText(`${jur.name.toUpperCase()}  |  ${forum.toUpperCase()}`), marginL, y);
    y += 9;

    doc.setFont('times', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42);
    doc.text('COURT BOOK', marginL, y);
    y += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(
      sanitizePdfText(
        `File Number: ${profile.fileNumber || 'Pending Allocation'}   |   Registry: ${profile.registryLocation || jur.name}`
      ),
      marginL,
      y
    );
    y += 8;

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.5);
    doc.line(marginL, y, marginL + contentW, y);
    y += 7;

    const metaRows: Array<[string, string]> = [
      ['Matter', profile.caseTitle || 'Untitled Matter'],
      ['Filing Party', `${deponent} (${profile.litigantRole})`],
      ['Opposing Party', profile.opposingParty || '[Opposing Party]'],
      [
        'Hearing Date',
        profile.hearingDate ? formatAustralianDate(profile.hearingDate) : 'To be advised',
      ],
      [
        'Bundle Summary',
        `${paginated.length} indexed exhibits | Consecutive Court Book Pages 1 to ${Math.max(1, totalBookPages)}`,
      ],
    ];

    doc.setFontSize(10);
    for (const [label, val] of metaRows) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 65, 85);
      doc.text(`${label}:`, marginL, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      const wrapped = doc.splitTextToSize(sanitizePdfText(val), contentW - 36) as string[];
      doc.text(wrapped, marginL + 36, y);
      y += Math.max(6, wrapped.length * 5);
    }

    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('INDEX OF EXHIBITS', marginL, y);
    y += 5;

    // Table Header
    doc.setFillColor(241, 245, 249);
    doc.rect(marginL, y, contentW, 7, 'F');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text('Tab', marginL + 2, y + 4.8);
    doc.text('Date', marginL + 22, y + 4.8);
    doc.text('Document Description', marginL + 48, y + 4.8);
    doc.text('Pages', marginL + contentW - 2, y + 4.8, { align: 'right' });
    y += 9;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    for (const ex of paginated) {
      const range =
        ex.startPage === ex.endPage ? `p. ${ex.startPage}` : `pp. ${ex.startPage}-${ex.endPage}`;
      const titleLines = doc.splitTextToSize(sanitizePdfText(ex.title), contentW - 72) as string[];
      const rowH = Math.max(6.5, titleLines.length * 4.5 + 2);
      if (y + rowH > 274) {
        doc.addPage();
        y = 24;
      }
      doc.setFont('courier', 'bold');
      doc.setTextColor(30, 58, 138);
      doc.text(sanitizePdfText(ex.exhibitCode), marginL + 2, y);
      doc.setFont('courier', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(sanitizePdfText(formatAustralianDate(ex.date)), marginL + 22, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(titleLines, marginL + 48, y);
      doc.setFont('courier', 'normal');
      doc.text(range, marginL + contentW - 2, y, { align: 'right' });

      y += rowH;
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.2);
      doc.line(marginL, y - 2.5, marginL + contentW, y - 2.5);
    }
  }

  if (includeDividers) {
    for (const ex of paginated) {
      startNewPage();
      const range =
        ex.startPage === ex.endPage
          ? `Page ${ex.startPage}`
          : `Pages ${ex.startPage} to ${ex.endPage}`;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(
        sanitizePdfText(`COURT BOOK EXHIBIT DIVIDER  |  ${profile.fileNumber || jur.code}`),
        105,
        74,
        { align: 'center' }
      );

      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.8);
      doc.rect(62, 82, 86, 28);
      doc.setFont('courier', 'bold');
      doc.setFontSize(34);
      doc.setTextColor(15, 23, 42);
      doc.text(sanitizePdfText(ex.exhibitCode), 105, 101, { align: 'center' });

      doc.setFont('times', 'bold');
      doc.setFontSize(18);
      const titleLines = doc.splitTextToSize(sanitizePdfText(ex.title), 150) as string[];
      doc.text(titleLines, 105, 128, { align: 'center' });

      let y = 128 + titleLines.length * 8 + 4;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        sanitizePdfText(
          `${formatAustralianDate(ex.date)}  |  ${ex.category}  |  ${range} (${ex.pageCount} pp.)`
        ),
        105,
        y,
        { align: 'center' }
      );

      y += 14;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      const factLines = doc.splitTextToSize(
        sanitizePdfText(`Fact Proved: ${ex.factProved}`),
        145
      ) as string[];
      doc.text(factLines, 105, y, { align: 'center' });

      y += factLines.length * 6 + 10;
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text(sanitizePdfText(`Custody / Admissibility: ${ex.admissibility}`), 105, y, {
        align: 'center',
      });
    }
  }

  if (includeCertificates) {
    for (const ex of paginated) {
      startNewPage();
      const extraPages = Math.max(0, ex.pageCount - 1);
      const pagePhrase =
        extraPages === 0
          ? 'This page'
          : `This and the following ${extraPages} ${extraPages === 1 ? 'page' : 'pages'}`;

      let y = 32;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(30, 58, 138);
      doc.text(
        sanitizePdfText(`ANNEXURE CERTIFICATE  |  ${forum.toUpperCase()} (${jur.code})`),
        marginL,
        y
      );
      y += 10;

      doc.setFont('times', 'bold');
      doc.setFontSize(17);
      doc.setTextColor(15, 23, 42);
      doc.text(sanitizePdfText(`Annexure Marked "${ex.exhibitCode}"`), marginL, y);
      y += 8;

      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.35);
      doc.rect(marginL, y, contentW, 24);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      doc.text('Matter:', marginL + 4, y + 8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(
        sanitizePdfText(
          `${profile.caseTitle || '[Matter Title]'} (${profile.fileNumber || '[File No.]'})`
        ),
        marginL + 24,
        y + 8
      );
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 65, 85);
      doc.text('Document:', marginL + 4, y + 17);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(
        sanitizePdfText(`${ex.title} (${formatAustralianDate(ex.date)})`),
        marginL + 24,
        y + 17
      );

      y += 36;
      doc.setFont('times', 'normal');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      const certBody = sanitizePdfText(
        `${pagePhrase} is the annexure marked "${ex.exhibitCode}" referred to in the ${oathLower} Affidavit of ${deponent}, ${oathLower} at _________________________________ in the State/Territory of ${jur.name} on the _____ day of _______________________ 20____.`
      );
      const bodyLines = doc.splitTextToSize(certBody, contentW) as string[];
      doc.text(bodyLines, marginL, y, { lineHeightFactor: 1.7 });

      y += bodyLines.length * 8 + 24;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text('Before me:', marginL, y);
      y += 22;

      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.4);
      doc.line(marginL, y, marginL + 100, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text(
        'Signature of Authorised Witness (Justice of the Peace / Australian Legal Practitioner)',
        marginL,
        y
      );
      y += 14;
      doc.text('Full Name: ___________________________________________________________', marginL, y);
      y += 12;
      doc.text(
        'Qualification & Registration / JP Number: ______________________________',
        marginL,
        y
      );
    }
  }

  addPageFooters(doc, `Court Book Pack | ${profile.fileNumber || jur.code}`);
  doc.save(`court-book-pack-${makeSlug(profile, 'matter')}.pdf`);
}

export function downloadScottSchedulePdf(
  profile: CaseProfile,
  claimItems: ClaimLineItem[],
  scottResponses: Record<string, ScottScheduleResponse>,
  customIssues: CustomScottIssue[]
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const marginL = 16;
  const pageW = 297;
  const contentW = pageW - marginL * 2;

  const rows = [
    ...claimItems.map((item) => {
      const resp = scottResponses[item.id];
      return {
        title: `${item.category}: ${item.description}`,
        applicantPos: item.description,
        applicantAmt: item.amount,
        opposingPos: resp?.opposingPosition || '(No response recorded)',
        opposingAmt: resp?.opposingAmount ?? 0,
        rebuttal: `${item.linkedExhibitCode ? `[${item.linkedExhibitCode}] ` : ''}${
          resp?.rebuttalNote || 'Relying on filed Affidavit & Court Book.'
        }`,
        status: resp?.status || 'In Dispute',
      };
    }),
    ...customIssues.map((c) => ({
      title: c.issueTitle,
      applicantPos: c.applicantPosition,
      applicantAmt: c.applicantAmount,
      opposingPos: c.opposingPosition || '(No response recorded)',
      opposingAmt: c.opposingAmount,
      rebuttal: `${c.linkedExhibitCode ? `[${c.linkedExhibitCode}] ` : ''}${
        c.rebuttalNote || 'Relying on filed Affidavit & Court Book.'
      }`,
      status: c.status,
    })),
  ];

  const totalApp = rows.reduce((s, r) => s + r.applicantAmt, 0);
  const totalOpp = rows.reduce((s, r) => s + r.opposingAmt, 0);
  const netGap = Math.max(0, totalApp - totalOpp);

  let y = 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 58, 138);
  doc.text(
    sanitizePdfText(
      `${jur.name.toUpperCase()}  |  ${profile.courtTier.split('(')[0].trim().toUpperCase()}`
    ),
    marginL,
    y
  );
  y += 7;

  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text('SCOTT SCHEDULE — SCHEDULE OF CONTESTED FACTS & QUANTUM', marginL, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(
      `Matter: ${profile.caseTitle || 'Untitled Matter'} (${profile.fileNumber || 'File No. Pending'})   |   Applicant: ${profile.litigantName || '[Applicant]'}   |   Respondent: ${profile.opposingParty || '[Respondent]'}`
    ),
    marginL,
    y
  );
  y += 7;

  const cols = [
    { label: '#', x: marginL, w: 9 },
    { label: 'Issue & Applicant Position', x: marginL + 9, w: 66 },
    { label: 'Claimed ($)', x: marginL + 75, w: 25 },
    { label: 'Opposing Response', x: marginL + 100, w: 62 },
    { label: 'Offered ($)', x: marginL + 162, w: 25 },
    { label: 'Rebuttal & Evidence Ref', x: marginL + 187, w: 56 },
    { label: 'Status', x: marginL + 243, w: 22 },
  ];

  const drawHeader = () => {
    doc.setFillColor(241, 245, 249);
    doc.rect(marginL, y, contentW, 7.5, 'F');
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    doc.rect(marginL, y, contentW, 7.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    for (const c of cols) {
      doc.text(c.label, c.x + 1.5, y + 5);
    }
    y += 7.5;
  };

  drawHeader();

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  rows.forEach((row, idx) => {
    const col1Lines = doc.splitTextToSize(sanitizePdfText(row.title), cols[1].w - 3) as string[];
    const col3Lines = doc.splitTextToSize(sanitizePdfText(row.opposingPos), cols[3].w - 3) as string[];
    const col5Lines = doc.splitTextToSize(sanitizePdfText(row.rebuttal), cols[5].w - 3) as string[];
    const maxLines = Math.max(col1Lines.length, col3Lines.length, col5Lines.length, 1);
    const rowH = Math.max(8, maxLines * 4 + 3);

    if (y + rowH > 186) {
      doc.addPage();
      y = 18;
      drawHeader();
    }

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.2);
    doc.rect(marginL, y, contentW, rowH);
    for (const c of cols.slice(1)) {
      doc.line(c.x, y, c.x, y + rowH);
    }

    doc.setTextColor(15, 23, 42);
    doc.setFont('courier', 'bold');
    doc.text(String(idx + 1), cols[0].x + 2, y + 4.8);
    doc.setFont('helvetica', 'normal');
    doc.text(col1Lines, cols[1].x + 1.5, y + 4.8);
    doc.setFont('courier', 'normal');
    doc.text(formatAudCurrency(row.applicantAmt), cols[2].x + cols[2].w - 2, y + 4.8, {
      align: 'right',
    });
    doc.setFont('helvetica', 'normal');
    doc.text(col3Lines, cols[3].x + 1.5, y + 4.8);
    doc.setFont('courier', 'normal');
    doc.text(formatAudCurrency(row.opposingAmt), cols[4].x + cols[4].w - 2, y + 4.8, {
      align: 'right',
    });
    doc.setFont('helvetica', 'normal');
    doc.text(col5Lines, cols[5].x + 1.5, y + 4.8);
    doc.setFont('helvetica', 'bold');
    doc.text(sanitizePdfText(row.status), cols[6].x + 1.5, y + 4.8);

    y += rowH;
  });

  if (y + 14 > 192) {
    doc.addPage();
    y = 20;
  }
  doc.setFillColor(248, 250, 252);
  doc.rect(marginL, y, contentW, 9, 'F');
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.4);
  doc.rect(marginL, y, contentW, 9);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(15, 23, 42);
  doc.text('TOTALS', cols[1].x + 1.5, y + 5.8);
  doc.setFont('courier', 'bold');
  doc.text(formatAudCurrency(totalApp), cols[2].x + cols[2].w - 2, y + 5.8, { align: 'right' });
  doc.text(formatAudCurrency(totalOpp), cols[4].x + cols[4].w - 2, y + 5.8, { align: 'right' });
  doc.setTextColor(30, 58, 138);
  doc.text(`Net in Dispute: ${formatAudCurrency(netGap)}`, cols[5].x + 1.5, y + 5.8);

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText(`Scott Schedule | ${profile.fileNumber || jur.code}`),
      marginL,
      202
    );
    doc.text(`Page ${i} of ${totalPages}`, pageW - marginL, 202, { align: 'right' });
  }

  doc.save(`scott-schedule-${makeSlug(profile, 'matter')}.pdf`);
}

export function downloadAffidavitOfServicePdf(
  profile: CaseProfile,
  entries: ServiceFilingEntry[]
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const forum = profile.courtTier.split('(')[0].trim();
  const marginL = 22;
  const contentW = 210 - marginL - 18;
  let y = 24;

  const ensureSpace = (needed: number) => {
    if (y + needed > 272) {
      doc.addPage();
      y = 24;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(sanitizePdfText(`${jur.name.toUpperCase()}  |  ${forum.toUpperCase()}`), marginL, y);
  y += 8;

  doc.setFont('times', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text('AFFIDAVIT OF SERVICE', marginL, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(
      `File Number: ${profile.fileNumber || '[Insert File Number]'}   |   Registry: ${profile.registryLocation || jur.name}`
    ),
    marginL,
    y
  );
  y += 5.5;
  doc.text(
    sanitizePdfText(`Between: ${profile.caseTitle || '[Applicant] v [Respondent]'}`),
    marginL,
    y
  );
  y += 5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginL, y, marginL + contentW, y);
  y += 9;

  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  const intro = sanitizePdfText(
    `I, ${profile.litigantName || '[Full Legal Name]'}, of ${
      profile.litigantAddress || '[Residential / Service Address]'
    }, ${profile.litigantOccupation || '[Occupation]'}, ${
      profile.oathType === 'Affirmed'
        ? 'solemnly and sincerely declare and affirm as follows:'
        : 'make oath and say as follows:'
    }`
  );
  const introLines = doc.splitTextToSize(intro, contentW) as string[];
  doc.text(introLines, marginL, y, { lineHeightFactor: 1.5 });
  y += introLines.length * 6 + 6;

  const served = [...entries]
    .filter((e) => e.action !== 'Filed at Registry')
    .sort((a, b) => a.date.localeCompare(b.date));
  const list = served.length > 0 ? served : [...entries].sort((a, b) => a.date.localeCompare(b.date));

  if (list.length === 0) {
    doc.text('1. [No service events have been logged yet.]', marginL, y);
    y += 10;
  } else {
    list.forEach((entry, idx) => {
      const paraText = sanitizePdfText(
        `${idx + 1}. On ${formatAustralianDate(entry.date)}, I ${
          entry.action === 'Filed at Registry' ? 'filed' : 'served'
        } a true copy of the ${entry.documentName} on ${entry.recipientOrRegistry} by ${
          entry.method
        }${entry.receiptOrRef ? ` (Reference / Tracking Number: ${entry.receiptOrRef})` : ''}.${
          entry.proofHeld
            ? ' Documentary proof of transmission / receipt is retained in my records.'
            : ''
        }${entry.notes ? ` ${entry.notes}` : ''}`
      );
      const lines = doc.splitTextToSize(paraText, contentW) as string[];
      ensureSpace(lines.length * 5.8 + 6);
      doc.text(lines, marginL, y, { lineHeightFactor: 1.45 });
      y += lines.length * 5.8 + 4.5;
    });
  }

  ensureSpace(18);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const postalNote = doc.splitTextToSize(
    'Note (Evidence Act s 160): Prepaid postal articles sent within Australia are presumed delivered 4 to 7 working days after posting unless the contrary is proved.',
    contentW
  ) as string[];
  doc.text(postalNote, marginL, y);
  y += postalNote.length * 4.5 + 10;

  // Page-safe Jurat block
  ensureSpace(58);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.rect(marginL, y, contentW, 52);
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    sanitizePdfText(
      `${profile.oathType.toUpperCase()} by ${profile.litigantName || '[Deponent Name]'} at _______________________`
    ),
    marginL + 5,
    y + 9
  );
  doc.setFont('times', 'normal');
  doc.text(`in the State/Territory of ${jur.name} on ____ / ____ / 20____`, marginL + 5, y + 16);
  doc.text('Signature of Deponent: ______________________________', marginL + 5, y + 28);
  doc.text('Before me (JP / Australian Legal Practitioner):', marginL + 5, y + 37);
  doc.text(
    'Signature & Reg. No.: _______________________________   Date: ____ / ____ / 20____',
    marginL + 5,
    y + 46
  );

  addPageFooters(doc, `Affidavit of Service | ${profile.fileNumber || jur.code}`);
  doc.save(`affidavit-of-service-${makeSlug(profile, 'matter')}.pdf`);
}

export function downloadPreActionNoticePdf(
  profile: CaseProfile,
  draft: PreActionNoticeDraft,
  claimItems: ClaimLineItem[],
  claimSettings: ClaimCalculationSettings,
  exhibits: EvidenceExhibit[]
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const summary = computeClaimTotalsSummary(claimItems, claimSettings, profile.hearingDate);
  const marginL = 22;
  const contentW = 210 - marginL - 18;
  let y = 24;

  const ensureSpace = (needed: number) => {
    if (y + needed > 272) {
      doc.addPage();
      y = 24;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 58, 138);
  doc.text(sanitizePdfText(draft.noticeKind.toUpperCase()), marginL, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(`Date: ${formatAustralianDate(draft.noticeDate)}`),
    marginL + contentW,
    y,
    { align: 'right' }
  );
  y += 8;

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginL, y, marginL + contentW, y);
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('TO:', marginL, y);
  doc.setFont('helvetica', 'normal');
  doc.text(sanitizePdfText(profile.opposingParty || '[Opposing Party Name & Address]'), marginL + 18, y);
  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('FROM:', marginL, y);
  doc.setFont('helvetica', 'normal');
  doc.text(
    sanitizePdfText(
      `${profile.litigantName || '[Your Full Name]'}${profile.litigantAddress ? `, ${profile.litigantAddress}` : ''}`
    ),
    marginL + 18,
    y
  );
  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('RE:', marginL, y);
  doc.setFont('helvetica', 'bold');
  doc.text(
    sanitizePdfText(`${profile.caseTitle || profile.matterCategory} (${jur.code})`),
    marginL + 18,
    y
  );
  y += 10;

  doc.setFont('times', 'normal');
  doc.setFontSize(11);

  const introText = sanitizePdfText(
    `Dear ${profile.opposingParty || 'Sir/Madam'},\n\nI write formally to place you on notice of my claim arising from the matters set out below and to provide you with a genuine opportunity to resolve this dispute without the necessity of commencing or continuing proceedings in the ${profile.courtTier.split('(')[0].trim()} (${jur.name}).`
  );
  const introLines = doc.splitTextToSize(introText, contentW) as string[];
  doc.text(introLines, marginL, y, { lineHeightFactor: 1.45 });
  y += introLines.length * 5.6 + 6;

  const writeSection = (heading: string, body: string) => {
    ensureSpace(20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 58, 138);
    doc.text(sanitizePdfText(heading), marginL, y);
    y += 5.5;
    doc.setFont('times', 'normal');
    doc.setFontSize(10.8);
    doc.setTextColor(15, 23, 42);
    const lines = doc.splitTextToSize(sanitizePdfText(body), contentW) as string[];
    ensureSpace(lines.length * 5.5 + 6);
    doc.text(lines, marginL, y, { lineHeightFactor: 1.45 });
    y += lines.length * 5.5 + 6;
  };

  writeSection(
    '1. Summary of Facts & Breach',
    draft.breachSummary.trim() ||
      `This notice relates to my ${profile.matterCategory.toLowerCase()} claim. Supporting documentation includes ${exhibits
        .slice(0, 5)
        .map((e) => `${e.exhibitCode} (${e.title}, ${formatAustralianDate(e.date)})`)
        .join('; ') || 'indexed correspondence and financial records'}.`
  );

  if (draft.includeClaimBreakdown && claimItems.length > 0) {
    ensureSpace(22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 58, 138);
    doc.text('2. Itemised Amount Demanded', marginL, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    for (const item of claimItems) {
      ensureSpace(7);
      const label = sanitizePdfText(`- ${item.category}: ${item.description}`);
      const wrapped = doc.splitTextToSize(label, contentW - 34) as string[];
      doc.text(wrapped, marginL + 2, y);
      doc.setFont('courier', 'bold');
      doc.text(formatAudCurrency(item.amount), marginL + contentW, y, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      y += Math.max(5.5, wrapped.length * 4.8);
    }
    if (summary.interestTotal > 0) {
      doc.text('- Accrued Statutory Pre-Judgment Interest', marginL + 2, y);
      doc.setFont('courier', 'bold');
      doc.text(formatAudCurrency(summary.interestTotal), marginL + contentW, y, { align: 'right' });
      y += 6;
    }
    doc.setDrawColor(148, 163, 184);
    doc.line(marginL, y, marginL + contentW, y);
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL DEMANDED:', marginL + 2, y);
    doc.setFont('courier', 'bold');
    doc.text(formatAudCurrency(summary.grandTotal), marginL + contentW, y, { align: 'right' });
    y += 9;
  }

  writeSection(
    '3. Action Required & Response Timeframe',
    `${draft.remedyRequested.trim() || profile.ordersSought.trim() || 'Payment in full of the amount claimed and confirmation of rectification.'}\n\nPlease respond in writing or effect payment within ${draft.responseDays} days of the date of this notice.${
      draft.paymentDetails.trim() ? `\n\nPayment / Response Details: ${draft.paymentDetails.trim()}` : ''
    }`
  );

  if (draft.includeGenuineStepsClause) {
    writeSection(
      '4. Genuine Steps & Costs Notice',
      `This letter is sent as a genuine step to resolve this dispute prior to formal determination (including under applicable Australian pre-action protocols and ${jur.proceduralRules}). If no satisfactory response is received within ${draft.responseDays} days, I reserve the right to file proceedings without further notice and to tender this open correspondence on the question of filing fees, interest, and costs.`
    );
  }

  ensureSpace(26);
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.text('Yours faithfully,', marginL, y + 4);
  y += 18;
  doc.setFont('helvetica', 'bold');
  doc.text(sanitizePdfText(profile.litigantName || '[Your Full Name]'), marginL, y);

  addPageFooters(doc, `${draft.noticeKind} | ${profile.fileNumber || jur.code}`);
  doc.save(`pre-action-notice-${makeSlug(profile, 'notice')}.pdf`);
}

export function downloadSubmissionsPdf(
  profile: CaseProfile,
  points: SubmissionPoint[],
  exhibits: EvidenceExhibit[],
  paragraphs: AffidavitParagraph[]
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const forum = profile.courtTier.split('(')[0].trim();
  const pageRanges = buildExhibitPageRangeMap(exhibits);
  const marginL = 22;
  const contentW = 210 - marginL - 18;
  let y = 24;

  const ensureSpace = (needed: number) => {
    if (y + needed > 272) {
      doc.addPage();
      y = 24;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(sanitizePdfText(`${jur.name.toUpperCase()}  |  ${forum.toUpperCase()}`), marginL, y);
  y += 8;

  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text('OUTLINE OF WRITTEN SUBMISSIONS', marginL, y);
  y += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(
      `File No: ${profile.fileNumber || 'Pending'}   |   Filed by: ${profile.litigantName || '[Self-Represented Party]'} (${profile.litigantRole})`
    ),
    marginL,
    y
  );
  y += 5;
  doc.text(sanitizePdfText(`Matter: ${profile.caseTitle || 'Untitled Matter'}`), marginL, y);
  y += 5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginL, y, marginL + contentW, y);
  y += 9;

  points.forEach((pt, idx) => {
    ensureSpace(26);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    const titleLines = doc.splitTextToSize(
      sanitizePdfText(`${idx + 1}. ${pt.issueTitle}`),
      contentW
    ) as string[];
    doc.text(titleLines, marginL, y);
    y += titleLines.length * 5.5 + 1.5;

    if (pt.statutoryBasis.trim()) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9.2);
      doc.setTextColor(30, 58, 138);
      const statLines = doc.splitTextToSize(
        sanitizePdfText(`Authority / Statute: ${pt.statutoryBasis}`),
        contentW
      ) as string[];
      doc.text(statLines, marginL, y);
      y += statLines.length * 4.6 + 2;
    }

    doc.setFont('times', 'normal');
    doc.setFontSize(10.8);
    doc.setTextColor(15, 23, 42);
    const bodyLines = doc.splitTextToSize(sanitizePdfText(pt.argumentBody), contentW) as string[];
    ensureSpace(bodyLines.length * 5.5 + 8);
    doc.text(bodyLines, marginL, y, { lineHeightFactor: 1.45 });
    y += bodyLines.length * 5.5 + 3;

    const citations: string[] = [];
    if (pt.linkedParagraphNumbers.length > 0) {
      const validNums = pt.linkedParagraphNumbers.filter((n) => n >= 1 && n <= paragraphs.length);
      if (validNums.length > 0) {
        citations.push(`Affidavit paras ${validNums.join(', ')}`);
      }
    }
    if (pt.linkedExhibitCodes.length > 0) {
      const exRefs = pt.linkedExhibitCodes.map((code) => {
        const range = pageRanges.get(code.toUpperCase());
        return range ? `${code} (${range})` : code;
      });
      citations.push(`Court Book: ${exRefs.join('; ')}`);
    }

    if (citations.length > 0) {
      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      const citeLines = doc.splitTextToSize(
        sanitizePdfText(`References: ${citations.join('  |  ')}`),
        contentW
      ) as string[];
      doc.text(citeLines, marginL, y);
      y += citeLines.length * 4.5 + 5;
    } else {
      y += 4;
    }
  });

  if (profile.ordersSought.trim()) {
    ensureSpace(26);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(30, 58, 138);
    doc.text('ORDERS SOUGHT', marginL, y);
    y += 5.5;
    doc.setFont('times', 'normal');
    doc.setFontSize(10.8);
    doc.setTextColor(15, 23, 42);
    const orderLines = doc.splitTextToSize(sanitizePdfText(profile.ordersSought), contentW) as string[];
    doc.text(orderLines, marginL, y, { lineHeightFactor: 1.45 });
    y += orderLines.length * 5.5 + 10;
  }

  ensureSpace(18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    sanitizePdfText(
      `Dated: ${formatAustralianDate(new Date().toISOString().slice(0, 10))}   |   Signed: ${profile.litigantName || '[Self-Represented Party]'}`
    ),
    marginL,
    y
  );

  addPageFooters(doc, `Written Submissions | ${profile.fileNumber || jur.code}`);
  doc.save(`written-submissions-${makeSlug(profile, 'matter')}.pdf`);
}

export function downloadConsentOrdersPdf(
  profile: CaseProfile,
  draft: ConsentOrdersDraft
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const forum = profile.courtTier.split('(')[0].trim();
  const marginL = 22;
  const contentW = 210 - marginL - 18;
  let y = 24;

  const ensureSpace = (needed: number) => {
    if (y + needed > 272) {
      doc.addPage();
      y = 24;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(sanitizePdfText(`${jur.name.toUpperCase()}  |  ${forum.toUpperCase()}`), marginL, y);
  y += 8;

  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(draft.documentTitle.toUpperCase()), marginL, y);
  y += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(
      `File Number: ${profile.fileNumber || 'Pending'}   |   Registry: ${profile.registryLocation || jur.name}`
    ),
    marginL,
    y
  );
  y += 5;
  doc.text(sanitizePdfText(`Matter: ${profile.caseTitle || 'Untitled Matter'}`), marginL, y);
  y += 5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginL, y, marginL + contentW, y);
  y += 9;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('BY CONSENT, THE COURT / TRIBUNAL ORDERS THAT:', marginL, y);
  y += 8;

  const allClauses: string[] = draft.orders
    .map((o) => o.orderText.trim())
    .filter(Boolean);
  if (draft.paymentScheduleNote.trim()) {
    allClauses.push(`Payment Schedule: ${draft.paymentScheduleNote.trim()}`);
  }
  if (draft.includeDefaultClause) {
    allClauses.push(
      'In the event of default in payment of any instalment for more than seven (7) days, the entire unpaid balance shall become immediately due and payable, and the Applicant has liberty to apply for enforcement or re-listing without further notice.'
    );
  }
  if (draft.includeNoCostsClause) {
    allClauses.push('Each party shall bear their own costs of and incidental to these proceedings.');
  }
  if (draft.includeConfidentialityClause) {
    allClauses.push(
      'Save as required for enforcement, taxation, or legal advice, the parties agree to keep the terms of settlement confidential.'
    );
  }

  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  allClauses.forEach((clause, idx) => {
    const lines = doc.splitTextToSize(sanitizePdfText(`${idx + 1}. ${clause}`), contentW) as string[];
    ensureSpace(lines.length * 5.8 + 6);
    doc.text(lines, marginL, y, { lineHeightFactor: 1.5 });
    y += lines.length * 5.8 + 4.5;
  });

  ensureSpace(64);
  y += 10;
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  const colW = (contentW - 8) / 2;

  // Left signature box
  doc.rect(marginL, y, colW, 46);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(sanitizePdfText(profile.litigantRole), marginL + 4, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(sanitizePdfText(profile.litigantName || '[Full Name]'), marginL + 4, y + 14);
  doc.line(marginL + 4, y + 32, marginL + colW - 4, y + 32);
  doc.text('Signature & Date: ____ / ____ / 20____', marginL + 4, y + 40);

  // Right signature box
  const rightX = marginL + colW + 8;
  doc.rect(rightX, y, colW, 46);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(
    profile.litigantRole === 'Applicant / Plaintiff'
      ? 'Respondent / Defendant'
      : 'Applicant / Plaintiff',
    rightX + 4,
    y + 8
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(sanitizePdfText(profile.opposingParty || '[Opposing Party Name]'), rightX + 4, y + 14);
  doc.line(rightX + 4, y + 32, rightX + colW - 4, y + 32);
  doc.text('Signature & Date: ____ / ____ / 20____', rightX + 4, y + 40);

  addPageFooters(doc, `${draft.documentTitle} | ${profile.fileNumber || jur.code}`);
  doc.save(`consent-orders-${makeSlug(profile, 'orders')}.pdf`);
}

export function downloadDiscoveryListPdf(
  profile: CaseProfile,
  entries: DiscoveryDocumentEntry[]
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const forum = profile.courtTier.split('(')[0].trim();
  const marginL = 22;
  const contentW = 210 - marginL - 18;
  let y = 24;

  const ensureSpace = (needed: number) => {
    if (y + needed > 272) {
      doc.addPage();
      y = 24;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(sanitizePdfText(`${jur.name.toUpperCase()}  |  ${forum.toUpperCase()}`), marginL, y);
  y += 8;

  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text('LIST OF DOCUMENTS (DISCOVERY SCHEDULE)', marginL, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(
      `File No.: ${profile.fileNumber || 'Pending'}  |  Party: ${profile.litigantName || '[Your Name]'} (${profile.litigantRole})`
    ),
    marginL,
    y
  );
  y += 5;
  doc.text(sanitizePdfText(`Matter: ${profile.caseTitle || 'Untitled Matter'}`), marginL, y);
  y += 5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginL, y, marginL + contentW, y);
  y += 8;

  const parts: Array<{ key: DiscoveryDocumentEntry['part']; heading: string; note: string }> = [
    {
      key: 'Part 1 — Produced',
      heading: 'PART 1 — RELEVANT DOCUMENTS IN POSSESSION, CUSTODY OR POWER (AVAILABLE FOR INSPECTION)',
      note: 'Documents that the disclosing party produces for inspection and copying.',
    },
    {
      key: 'Part 2 — Privileged / Objected',
      heading: 'PART 2 — DOCUMENTS OBJECTED TO PRODUCTION ON GROUNDS OF PRIVILEGE',
      note: 'Documents withheld on client legal privilege, without-prejudice settlement privilege (Evidence Act s 131), or confidentiality.',
    },
    {
      key: 'Part 3 — Formerly Held',
      heading: 'PART 3 — DOCUMENTS FORMERLY IN POSSESSION, CUSTODY OR POWER',
      note: 'Documents previously held that are no longer in the party’s possession (stating where last known to be).',
    },
  ];

  for (const part of parts) {
    const items = entries.filter((e) => e.part === part.key);
    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 58, 138);
    const hLines = doc.splitTextToSize(sanitizePdfText(part.heading), contentW) as string[];
    doc.text(hLines, marginL, y);
    y += hLines.length * 4.5 + 1.5;

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    const nLines = doc.splitTextToSize(sanitizePdfText(part.note), contentW) as string[];
    doc.text(nLines, marginL, y);
    y += nLines.length * 4 + 3;

    if (items.length === 0) {
      doc.setFont('times', 'italic');
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text('Nil.', marginL + 4, y);
      y += 7;
    } else {
      items.forEach((item, idx) => {
        const desc = `${idx + 1}. [${item.docRef || `DOC-${idx + 1}`}] (${formatAustralianDate(item.date)}) ${item.description}${
          item.linkedExhibitCode ? ` [Linked: ${item.linkedExhibitCode}]` : ''
        }${item.privilegeGround ? ` — Ground: ${item.privilegeGround}` : ''}`;
        const lines = doc.splitTextToSize(sanitizePdfText(desc), contentW - 4) as string[];
        ensureSpace(lines.length * 4.8 + 4);
        doc.setFont('times', 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(15, 23, 42);
        doc.text(lines, marginL + 2, y);
        y += lines.length * 4.8 + 3;
      });
      y += 3;
    }
  }

  ensureSpace(32);
  y += 6;
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  const cert = `I certify that I have made reasonable inquiries and that, to the best of my knowledge, information and belief, this List of Documents is complete and accurate.`;
  const certLines = doc.splitTextToSize(sanitizePdfText(cert), contentW) as string[];
  doc.text(certLines, marginL, y);
  y += certLines.length * 5 + 12;
  doc.line(marginL, y, marginL + 80, y);
  y += 5;
  doc.setFontSize(9);
  doc.text(sanitizePdfText(`${profile.litigantName || '[Full Name]'} (${profile.litigantRole})   ·   Date: ____ / ____ / 20____`), marginL, y);

  addPageFooters(doc, `List of Documents | ${profile.fileNumber || jur.code}`);
  doc.save(`list-of-documents-${makeSlug(profile, 'discovery')}.pdf`);
}

export function downloadNoticeToProducePdf(
  profile: CaseProfile,
  requests: NoticeToProduceRequest[]
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const forum = profile.courtTier.split('(')[0].trim();
  const marginL = 22;
  const contentW = 210 - marginL - 18;
  let y = 24;

  const ensureSpace = (needed: number) => {
    if (y + needed > 272) {
      doc.addPage();
      y = 24;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(sanitizePdfText(`${jur.name.toUpperCase()}  |  ${forum.toUpperCase()}`), marginL, y);
  y += 8;

  doc.setFont('times', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text('NOTICE TO PRODUCE DOCUMENTS', marginL, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(`File Number: ${profile.fileNumber || 'Pending'}  |  Matter: ${profile.caseTitle || 'Untitled Matter'}`),
    marginL,
    y
  );
  y += 5;
  doc.text(
    sanitizePdfText(`To: ${profile.opposingParty || '[Opposing Party / Solicitors]'}`),
    marginL,
    y
  );
  y += 5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginL, y, marginL + contentW, y);
  y += 9;

  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  const preamble = `TAKE NOTICE that the ${profile.litigantRole} (${profile.litigantName || '[Your Name]'}) requires you to produce for inspection and copying within 14 days (or at the hearing listed on ${
    profile.hearingDate ? formatAustralianDate(profile.hearingDate) : '[Hearing Date]'
  }) the specific documents or classes of documents listed in the Schedule below, which are relevant to the matters in dispute:`;
  const preLines = doc.splitTextToSize(sanitizePdfText(preamble), contentW) as string[];
  doc.text(preLines, marginL, y, { lineHeightFactor: 1.45 });
  y += preLines.length * 5.6 + 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 58, 138);
  doc.text('SCHEDULE OF DOCUMENTS REQUIRED', marginL, y);
  y += 7;

  requests.forEach((req, idx) => {
    const body = `${idx + 1}. ${req.description}${req.dateRange ? ` (Period: ${req.dateRange})` : ''}${
      req.referencedInOpposingDoc ? ` — Referenced in: ${req.referencedInOpposingDoc}` : ''
    }${req.relevanceReason ? `\nRelevance: ${req.relevanceReason}` : ''}`;
    const lines = doc.splitTextToSize(sanitizePdfText(body), contentW - 4) as string[];
    ensureSpace(lines.length * 5.2 + 5);
    doc.setFont('times', 'normal');
    doc.setFontSize(10.8);
    doc.setTextColor(15, 23, 42);
    doc.text(lines, marginL + 2, y, { lineHeightFactor: 1.4 });
    y += lines.length * 5.2 + 4;
  });

  ensureSpace(34);
  y += 10;
  doc.line(marginL, y, marginL + 84, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(sanitizePdfText(`Signed: ${profile.litigantName || '[Your Name]'} (${profile.litigantRole})`), marginL, y);
  y += 5;
  doc.text(`Date: ${formatAustralianDate(new Date().toISOString().slice(0, 10))}`, marginL, y);

  addPageFooters(doc, `Notice to Produce | ${profile.fileNumber || jur.code}`);
  doc.save(`notice-to-produce-${makeSlug(profile, 'ntp')}.pdf`);
}

export function downloadInterlocutoryApplicationPdf(
  profile: CaseProfile,
  draft: InterlocutoryDraft
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const forum = profile.courtTier.split('(')[0].trim();
  const marginL = 22;
  const contentW = 210 - marginL - 18;
  let y = 24;

  const ensureSpace = (needed: number) => {
    if (y + needed > 272) {
      doc.addPage();
      y = 24;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(sanitizePdfText(`${jur.name.toUpperCase()}  |  ${forum.toUpperCase()}`), marginL, y);
  y += 8;

  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(
    sanitizePdfText(`INTERLOCUTORY APPLICATION — ${draft.kind.toUpperCase()}`),
    contentW
  ) as string[];
  doc.text(titleLines, marginL, y);
  y += titleLines.length * 6.5 + 1.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(`File No.: ${profile.fileNumber || 'Pending'}  |  Date: ${formatAustralianDate(draft.applicationDate)}`),
    marginL,
    y
  );
  y += 5;
  doc.text(
    sanitizePdfText(`Matter: ${profile.caseTitle || 'Untitled Matter'}  |  Applicant on Motion: ${profile.litigantName || '[Your Name]'}`),
    marginL,
    y
  );
  y += 5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginL, y, marginL + contentW, y);
  y += 9;

  const hasMeritsPillar =
    draft.kind === 'Set Aside Default Judgment' ||
    draft.kind === 'Stay of Execution (Pending Appeal / Set-Aside)';

  const sections: Array<{ title: string; body: string }> = [
    {
      title: '1. ORDERS SOUGHT',
      body: `The ${profile.litigantRole} seeks an order for ${draft.kind}${
        draft.targetDateOrDeadline ? ` in respect of the date/deadline of ${formatAustralianDate(draft.targetDateOrDeadline)}` : ''
      }${draft.requestedNewDate ? `, proposing an alternative date of ${formatAustralianDate(draft.requestedNewDate)}` : ''}.`,
    },
    {
      title: '2. POSITION OF OPPOSING PARTY',
      body: `Prior written consent sought: ${draft.consentSought ? 'Yes' : 'Not yet'}. Current response from ${
        profile.opposingParty || 'Opposing Party'
      }: ${draft.opposingConsentStatus}.`,
    },
    {
      title: '3. SUPPORTING AFFIDAVIT GROUNDS (FACTUAL BASIS)',
      body: draft.factualGrounds || '[Set out factual basis supported by annexed documentary proof.]',
    },
    ...(hasMeritsPillar
      ? [
          {
            title:
              draft.kind === 'Stay of Execution (Pending Appeal / Set-Aside)'
                ? '4. ARGUABLE GROUNDS OF APPEAL / SET-ASIDE & RISK OF IRREPARABLE HARDSHIP'
                : '4. ARGUABLE DEFENCE ON THE MERITS',
            body:
              draft.arguableDefenceSummary ||
              (draft.kind === 'Stay of Execution (Pending Appeal / Set-Aside)'
                ? '[Outline arguable appeal/set-aside grounds and explain why enforcement would render the appeal nugatory.]'
                : '[Outline concrete prima facie defence on the merits.]'),
          },
        ]
      : []),
    {
      title: `${hasMeritsPillar ? '5' : '4'}. PROCEDURAL FAIRNESS & ABSENCE OF PREJUDICE`,
      body: draft.prejudiceAndFairness || '[Explain why the order is fair and causes minimal prejudice.]',
    },
    ...(draft.supportingExhibitCodes.length > 0
      ? [
          {
            title: 'SUPPORTING EXHIBITS RELIED UPON',
            body: `Exhibits annexed / referenced: ${draft.supportingExhibitCodes.join(', ')}.`,
          },
        ]
      : []),
  ];

  for (const sec of sections) {
    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 58, 138);
    doc.text(sanitizePdfText(sec.title), marginL, y);
    y += 5.5;
    doc.setFont('times', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    const lines = doc.splitTextToSize(sanitizePdfText(sec.body), contentW) as string[];
    ensureSpace(lines.length * 5.4 + 6);
    doc.text(lines, marginL, y, { lineHeightFactor: 1.45 });
    y += lines.length * 5.4 + 6;
  }

  ensureSpace(44);
  y += 6;
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text(`${profile.oathType.toUpperCase()} DECLARATION`, marginL, y);
  y += 6;
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.text(
    sanitizePdfText(
      `${profile.oathType} by ${profile.litigantName || '[Full Name]'} at _______________________ (${jur.code}) on ____ / ____ / 20____`
    ),
    marginL,
    y
  );
  y += 14;
  doc.line(marginL, y, marginL + 75, y);
  doc.line(marginL + 90, y, marginL + contentW, y);
  y += 5;
  doc.setFontSize(9);
  doc.text('Signature of Deponent', marginL, y);
  doc.text('Signature of JP / Legal Practitioner', marginL + 90, y);

  addPageFooters(doc, `Interlocutory Application | ${profile.fileNumber || jur.code}`);
  doc.save(`interlocutory-application-${makeSlug(profile, 'application')}.pdf`);
}

export function downloadDisbursementsSchedulePdf(
  profile: CaseProfile,
  entries: DisbursementEntry[]
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const forum = profile.courtTier.split('(')[0].trim();
  const marginL = 20;
  const contentW = 210 - marginL * 2;
  let y = 22;

  const recoverable = entries.filter((e) => e.category !== 'Personal Time / Lost Wages (Caution)');
  const cautionItems = entries.filter((e) => e.category === 'Personal Time / Lost Wages (Caution)');
  const totalRecoverable = recoverable.reduce((sum, e) => sum + e.amount, 0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(sanitizePdfText(`${jur.name.toUpperCase()}  |  ${forum.toUpperCase()}`), marginL, y);
  y += 8;

  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text('SCHEDULE OF SELF-REPRESENTED LITIGANT DISBURSEMENTS', marginL, y);
  y += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(
      `File No.: ${profile.fileNumber || 'Pending'}  |  Party: ${profile.litigantName || '[Your Name]'} (${profile.litigantRole})`
    ),
    marginL,
    y
  );
  y += 4.8;
  doc.text(
    sanitizePdfText(
      'Prepared in accordance with Cachia v Hanes (1994) 179 CLR 403 (out-of-pocket disbursements actually incurred; excluding lay litigant time).'
    ),
    marginL,
    y
  );
  y += 6;

  // Table header
  const drawTableHeader = () => {
    doc.setFillColor(241, 245, 249);
    doc.rect(marginL, y, contentW, 7.5, 'F');
    doc.setDrawColor(148, 163, 184);
    doc.rect(marginL, y, contentW, 7.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(30, 41, 59);
    doc.text('Date', marginL + 2, y + 5);
    doc.text('Category & Description', marginL + 26, y + 5);
    doc.text('Receipt / Ref', marginL + 112, y + 5);
    doc.text('Amount (AUD)', marginL + contentW - 2, y + 5, { align: 'right' });
    y += 7.5;
  };

  drawTableHeader();

  recoverable.forEach((item) => {
    const descLines = doc.splitTextToSize(
      sanitizePdfText(`${item.category}: ${item.description}${item.supplierOrRegistry ? ` (${item.supplierOrRegistry})` : ''}`),
      82
    ) as string[];
    const rowH = Math.max(7.5, descLines.length * 4 + 3);
    if (y + rowH > 266) {
      doc.addPage();
      y = 22;
      drawTableHeader();
    }
    doc.setDrawColor(226, 232, 240);
    doc.rect(marginL, y, contentW, rowH);
    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(formatAustralianDate(item.date)), marginL + 2, y + 4.8);
    doc.setFont('helvetica', 'normal');
    doc.text(descLines, marginL + 26, y + 4.8);
    doc.setFont('courier', 'normal');
    doc.text(sanitizePdfText(item.receiptRef || (item.receiptHeld ? 'Receipt held' : 'Pending')).slice(0, 18), marginL + 112, y + 4.8);
    doc.text(formatAudCurrency(item.amount), marginL + contentW - 2, y + 4.8, { align: 'right' });
    y += rowH;
  });

  // Total row (guard against overflowing bottom footer)
  if (y + 24 > 270) {
    doc.addPage();
    y = 22;
  }
  doc.setFillColor(248, 250, 252);
  doc.rect(marginL, y, contentW, 9, 'F');
  doc.setDrawColor(15, 23, 42);
  doc.rect(marginL, y, contentW, 9);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TOTAL CLAIMABLE OUT-OF-POCKET DISBURSEMENTS', marginL + 2, y + 6);
  doc.setFont('courier', 'bold');
  doc.text(formatAudCurrency(totalRecoverable), marginL + contentW - 2, y + 6, { align: 'right' });
  y += 14;

  if (cautionItems.length > 0) {
    const cautionLines = doc.splitTextToSize(
      sanitizePdfText(
        `Note: ${cautionItems.length} personal-time / lost-wages note(s) were automatically excluded from the claimable total above per Cachia v Hanes.`
      ),
      contentW
    ) as string[];
    if (y + cautionLines.length * 4.5 > 274) {
      doc.addPage();
      y = 22;
    }
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 53, 15);
    doc.text(cautionLines, marginL, y);
  }

  addPageFooters(doc, `Schedule of Disbursements | ${profile.fileNumber || jur.code}`);
  doc.save(`disbursements-schedule-${makeSlug(profile, 'disbursements')}.pdf`);
}

export function downloadEvidenceIntegrityCertificatePdf(
  profile: CaseProfile,
  exhibits: EvidenceExhibit[],
  fileMetaMap: Record<string, StoredExhibitFileMeta>
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const forum = profile.courtTier.split('(')[0].trim();
  const marginL = 20;
  const contentW = 210 - marginL * 2;
  let y = 22;

  const ensureSpace = (needed: number) => {
    if (y + needed > 272) {
      doc.addPage();
      y = 22;
    }
  };

  const sealedEntries = [...exhibits]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((ex) => ({ ex, meta: fileMetaMap[ex.id] }))
    .filter((row): row is { ex: EvidenceExhibit; meta: StoredExhibitFileMeta } => Boolean(row.meta));

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(sanitizePdfText(`${jur.name.toUpperCase()}  |  ${forum.toUpperCase()}`), marginL, y);
  y += 8;

  doc.setFont('times', 'bold');
  doc.setFontSize(16.5);
  doc.setTextColor(15, 23, 42);
  doc.text('ELECTRONIC EVIDENCE INTEGRITY & CHAIN-OF-CUSTODY CERTIFICATE', marginL, y);
  y += 6.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(
      `File No.: ${profile.fileNumber || 'Pending'}  |  Matter: ${profile.caseTitle || 'Untitled Matter'}`
    ),
    marginL,
    y
  );
  y += 4.8;
  doc.text(
    sanitizePdfText(
      `Prepared by: ${profile.litigantName || '[Deponent Name]'} (${profile.litigantRole})  |  Generated: ${new Date().toLocaleString('en-AU')}`
    ),
    marginL,
    y
  );
  y += 5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginL, y, marginL + contentW, y);
  y += 7;

  doc.setFont('times', 'normal');
  doc.setFontSize(10.2);
  doc.setTextColor(15, 23, 42);
  const intro = sanitizePdfText(
    `This schedule records cryptographic SHA-256 digital fingerprints generated locally on the deponent's device for each electronic exhibit file stored in the local Evidence Vault. Under ${jur.evidenceAct} (including provisions on proof of contents of electronic documents and presumptions of device reliability such as ss 48 & 146), a matching SHA-256 hash demonstrates that the file has not been altered since sealing.`
  );
  const introLines = doc.splitTextToSize(intro, contentW) as string[];
  doc.text(introLines, marginL, y, { lineHeightFactor: 1.4 });
  y += introLines.length * 4.8 + 6;

  if (sealedEntries.length === 0) {
    doc.setFont('times', 'italic');
    doc.text('No local exhibit files are currently attached to the Evidence Vault.', marginL, y);
    y += 10;
  } else {
    sealedEntries.forEach(({ ex, meta }, idx) => {
      ensureSpace(30);
      doc.setDrawColor(203, 213, 225);
      doc.setFillColor(248, 250, 252);
      doc.rect(marginL, y, contentW, 25, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 58, 138);
      doc.text(
        sanitizePdfText(`${idx + 1}. ${ex.exhibitCode} -- ${ex.title}`).slice(0, 86),
        marginL + 3,
        y + 5.5
      );

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(51, 65, 85);
      doc.text(
        sanitizePdfText(
          `File: ${meta.fileName}  |  Size: ${formatFileSize(meta.sizeBytes)}  |  Pages: ${meta.detectedPageCount ?? ex.pageCount}  |  Sealed (UTC): ${meta.updatedAt}`
        ).slice(0, 108),
        marginL + 3,
        y + 11.5
      );

      doc.setFont('courier', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(
        sanitizePdfText(
          `SHA-256: ${meta.sha256 || 'Re-attach file to compute cryptographic SHA-256 fingerprint'}`
        ),
        marginL + 3,
        y + 18
      );

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        sanitizePdfText(`Document Date: ${formatAustralianDate(ex.date)}  |  Custody Status: ${ex.admissibility}`),
        marginL + 3,
        y + 22.8
      );
      y += 28;
    });
  }

  ensureSpace(32);
  y += 4;
  doc.setFont('times', 'normal');
  doc.setFontSize(10.2);
  doc.setTextColor(15, 23, 42);
  const declLines = doc.splitTextToSize(
    sanitizePdfText(
      `Declaration: I certify that each electronic file listed above is an unaltered reproduction of the original electronic record held in my possession or control, and that no content has been modified save where expressly marked as a redacted copy.`
    ),
    contentW
  ) as string[];
  doc.text(declLines, marginL, y, { lineHeightFactor: 1.4 });
  y += declLines.length * 5 + 10;
  doc.line(marginL, y, marginL + 84, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    sanitizePdfText(`${profile.litigantName || '[Deponent Name]'} (${profile.litigantRole})   |   Date: ____ / ____ / 20____`),
    marginL,
    y
  );

  addPageFooters(doc, `Electronic Evidence Integrity Certificate | ${profile.fileNumber || jur.code}`);
  doc.save(`evidence-integrity-certificate-${makeSlug(profile, 'custody')}.pdf`);
}

export function downloadObjectionsSchedulePdf(
  profile: CaseProfile,
  objections: OpposingObjectionEntry[]
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const forum = profile.courtTier.split('(')[0].trim();
  const marginL = 16;
  const contentW = 297 - marginL * 2;
  let y = 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(sanitizePdfText(`${jur.name.toUpperCase()}  |  ${forum.toUpperCase()}`), marginL, y);
  y += 7;

  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text('SCHEDULE OF EVIDENTIARY OBJECTIONS TO OPPOSING AFFIDAVIT(S)', marginL, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(
      `File No.: ${profile.fileNumber || 'Pending'}  |  Matter: ${profile.caseTitle || 'Untitled Matter'}  |  Objecting Party: ${profile.litigantName || '[Your Name]'} (${profile.litigantRole})`
    ),
    marginL,
    y
  );
  y += 4.5;
  doc.text(
    sanitizePdfText(
      `Applicable Evidence Statute: ${jur.evidenceAct}  (In Tribunals not strictly bound by rules of evidence, objections are pressed as to relevance, procedural fairness, and minimal evidentiary weight.)`
    ),
    marginL,
    y
  );
  y += 6;

  const colWidths = [10, 46, 68, 48, 65, 28]; // sum = 265mm (297 - 32)
  const colX = colWidths.reduce<number[]>((acc, w, idx) => {
    acc.push(idx === 0 ? marginL : acc[idx - 1] + colWidths[idx - 1]);
    return acc;
  }, []);

  const drawHeader = () => {
    doc.setFillColor(241, 245, 249);
    doc.rect(marginL, y, contentW, 8, 'F');
    doc.setDrawColor(148, 163, 184);
    doc.rect(marginL, y, contentW, 8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(30, 41, 59);
    const headers = ['#', 'Opposing Doc & Para', 'Objectionable Passage', 'Statutory Ground', 'Basis & Ruling Sought', 'Ruling / Status'];
    headers.forEach((h, i) => {
      doc.text(h, colX[i] + 2, y + 5.2);
    });
    y += 8;
  };

  drawHeader();

  if (objections.length === 0) {
    doc.setFont('times', 'italic');
    doc.setFontSize(10);
    doc.text('No evidentiary objections logged.', marginL + 4, y + 8);
  } else {
    objections.forEach((obj, idx) => {
      const c1 = doc.splitTextToSize(sanitizePdfText(`${obj.opposingDocument}\nRef: ${obj.paragraphRef}`), colWidths[1] - 4) as string[];
      const c2 = doc.splitTextToSize(sanitizePdfText(`"${obj.quotedPassage}"`), colWidths[2] - 4) as string[];
      const c3 = doc.splitTextToSize(sanitizePdfText(obj.ground), colWidths[3] - 4) as string[];
      const c4 = doc.splitTextToSize(sanitizePdfText(obj.basisAndRulingSought), colWidths[4] - 4) as string[];
      const c5 = doc.splitTextToSize(sanitizePdfText(obj.status), colWidths[5] - 4) as string[];

      const maxLines = Math.max(c1.length, c2.length, c3.length, c4.length, c5.length, 1);
      const rowH = Math.max(9, maxLines * 4 + 4);

      if (y + rowH > 192) {
        doc.addPage();
        y = 18;
        drawHeader();
      }

      doc.setDrawColor(203, 213, 225);
      doc.rect(marginL, y, contentW, rowH);
      for (let i = 1; i < colX.length; i += 1) {
        doc.line(colX[i], y, colX[i], y + rowH);
      }

      doc.setFont('courier', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(String(idx + 1), colX[0] + 2, y + 5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text(c1, colX[1] + 2, y + 5);

      doc.setFont('times', 'italic');
      doc.setFontSize(8.5);
      doc.text(c2, colX[2] + 2, y + 5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(153, 27, 27);
      doc.text(c3, colX[3] + 2, y + 5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(c4, colX[4] + 2, y + 5);

      doc.setFont('courier', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(51, 65, 85);
      doc.text(c5, colX[5] + 2, y + 5);

      y += rowH;
    });
  }

  addPageFooters(doc, `Schedule of Evidentiary Objections | ${profile.fileNumber || jur.code}`);
  doc.save(`schedule-of-objections-${makeSlug(profile, 'objections')}.pdf`);
}

export function downloadLawyerHandoverBriefPdf(params: {
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
  paragraphs: AffidavitParagraph[];
  claimItems: ClaimLineItem[];
  claimSettings: ClaimCalculationSettings;
  contradictions?: OpposingContradiction[];
  objections?: OpposingObjectionEntry[];
  submissionPoints?: SubmissionPoint[];
  limitationState?: LimitationCheckState;
}): void {
  const {
    profile,
    exhibits,
    paragraphs,
    claimItems,
    claimSettings,
    contradictions = [],
    objections = [],
    submissionPoints = [],
    limitationState,
  } = params;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const jur = JURISDICTIONS[profile.jurisdiction];
  const forum = profile.courtTier.split('(')[0].trim();
  const claimTotals = computeClaimTotalsSummary(claimItems, claimSettings);
  const pageRanges = buildExhibitPageRangeMap(exhibits);

  const marginL = 20;
  const contentW = 210 - marginL - 18;
  let y = 20;

  const ensureSpace = (needed: number) => {
    if (y + needed > 274) {
      doc.addPage();
      y = 22;
    }
  };

  const sectionHeading = (num: string, title: string) => {
    ensureSpace(14);
    doc.setFillColor(241, 245, 249);
    doc.rect(marginL, y, contentW, 7, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.line(marginL, y + 7, marginL + contentW, y + 7);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 58, 138);
    doc.text(sanitizePdfText(`${num}. ${title.toUpperCase()}`), marginL + 2.5, y + 4.9);
    y += 10.5;
  };

  // Top Executive Banner
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 58, 138);
  doc.text(
    sanitizePdfText(
      `CONFIDENTIAL INSTRUCTION & CONSULTATION BRIEF  |  ${jur.name.toUpperCase()}  |  ${forum.toUpperCase()}`
    ),
    marginL,
    y
  );
  y += 7;

  doc.setFont('times', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text('UNBUNDLED LAWYER / DUTY LAWYER HANDOVER BRIEF', marginL, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(
      `Prepared by Self-Represented Litigant for 15-60 Minute Legal Advice / Duty Lawyer Review  |  Date: ${formatAustralianDate(new Date().toISOString().slice(0, 10))}`
    ),
    marginL,
    y
  );
  y += 4.5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginL, y, marginL + contentW, y);
  y += 7;

  // 1. Matter Snapshot Grid
  sectionHeading('1', 'Matter Snapshot & Procedural Posture');
  const rows: Array<[string, string]> = [
    ['Matter / Case Title', profile.caseTitle || 'Not specified'],
    ['Jurisdiction & Forum', `${jur.name} (${jur.code}) -- ${profile.courtTier}`],
    ['Registry & File Number', `${profile.registryLocation || jur.name}  |  File No: ${profile.fileNumber || 'Not yet filed'}`],
    ['Dispute Category', profile.matterCategory],
    ['Instructing Party (SRL)', `${profile.litigantName || '[Self-Represented Litigant]'} (${profile.litigantRole})`],
    ['Opposing Party', profile.opposingParty || '[Opposing Party]'],
    ['Next Hearing / Key Date', profile.hearingDate ? formatAustralianDate(profile.hearingDate) : 'Not listed'],
    ['Governing Legislation', `${jur.evidenceAct}  |  ${jur.proceduralRules}`],
    ['Total Quantified Claim', claimItems.length > 0 ? `${formatAudCurrency(claimTotals.grandTotal)} (Principal ${formatAudCurrency(claimTotals.principalTotal)} + Interest ${formatAudCurrency(claimTotals.interestTotal)})` : 'Non-monetary / Not yet quantified'],
  ];

  if (limitationState?.incidentDate) {
    rows.push(['Limitation Trigger Date', `${formatAustralianDate(limitationState.incidentDate)} (${limitationState.causeId})`]);
  }

  rows.forEach(([label, value]) => {
    ensureSpace(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(sanitizePdfText(label), marginL + 1, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(sanitizePdfText(value), contentW - 48) as string[];
    doc.text(wrapped, marginL + 48, y);
    y += Math.max(5.2, wrapped.length * 4.4);
  });
  y += 3;

  // 2. Concise Factual Summary & Orders Sought
  sectionHeading('2', 'Core Dispute Summary & Orders Sought');
  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  const summaryBody =
    paragraphs
      .slice(0, 2)
      .map((p) => (p.heading ? `${p.heading}: ${p.body}` : p.body))
      .join(' ')
      .trim() ||
    `${profile.matterCategory} proceeding between ${profile.litigantName || 'Applicant'} and ${profile.opposingParty || 'Respondent'}.`;
  const sumLines = doc.splitTextToSize(sanitizePdfText(`Factual Background: ${summaryBody.slice(0, 520)}`), contentW) as string[];
  ensureSpace(sumLines.length * 4.8 + 4);
  doc.text(sumLines, marginL, y, { lineHeightFactor: 1.35 });
  y += sumLines.length * 4.8 + 4;

  const ordersBody = profile.ordersSought?.trim() || 'Orders sought not yet drafted.';
  const ordLines = doc.splitTextToSize(sanitizePdfText(`Orders Sought: ${ordersBody}`), contentW) as string[];
  ensureSpace(ordLines.length * 4.8 + 6);
  doc.text(ordLines, marginL, y, { lineHeightFactor: 1.35 });
  y += ordLines.length * 4.8 + 5;

  // 3. Key Chronological Evidence Index (Compact)
  sectionHeading('3', `Key Evidence Bundle (${exhibits.length} Indexed Exhibits · ${paragraphs.length} Affidavit Paragraphs)`);
  if (exhibits.length === 0) {
    doc.setFont('times', 'italic');
    doc.setFontSize(9.5);
    doc.text('No exhibits indexed yet.', marginL, y);
    y += 7;
  } else {
    const sorted = [...exhibits].sort((a, b) => a.date.localeCompare(b.date));
    sorted.slice(0, 18).forEach((ex) => {
      ensureSpace(9);
      const range = pageRanges.get(ex.exhibitCode.toUpperCase()) || `${ex.pageCount}p`;
      doc.setFont('courier', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(30, 58, 138);
      doc.text(sanitizePdfText(`${ex.exhibitCode} [${range}]`), marginL, y);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.4);
      doc.setTextColor(15, 23, 42);
      doc.text(
        sanitizePdfText(`${formatAustralianDate(ex.date)} -- ${ex.title}`).slice(0, 74),
        marginL + 30,
        y
      );
      y += 4.1;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      const factLines = doc.splitTextToSize(
        sanitizePdfText(`Proves: ${ex.factProved} (${ex.admissibility})`),
        contentW - 30
      ) as string[];
      doc.text(factLines, marginL + 30, y);
      y += Math.max(4.2, factLines.length * 3.8 + 1.4);
    });
    if (sorted.length > 18) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.text(`+ ${sorted.length - 18} additional exhibits available in the full Court Book.`, marginL, y);
      y += 5;
    }
  }
  y += 2;

  // 4. Key Legal Points, Contradictions & Evidentiary Objections
  if (submissionPoints.length > 0 || contradictions.length > 0 || objections.length > 0) {
    sectionHeading('4', 'Prepared Legal Points, Contradictions & Objections');

    if (submissionPoints.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`Written Submission Heads (${submissionPoints.length}):`, marginL, y);
      y += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      submissionPoints.slice(0, 6).forEach((pt, idx) => {
        ensureSpace(7);
        const line = sanitizePdfText(
          `${idx + 1}. ${pt.issueTitle}${pt.statutoryBasis ? ` [${pt.statutoryBasis}]` : ''}`
        );
        const wrapped = doc.splitTextToSize(line, contentW - 4) as string[];
        doc.text(wrapped, marginL + 2, y);
        y += wrapped.length * 4 + 1;
      });
      y += 2;
    }

    if (contradictions.length > 0) {
      ensureSpace(10);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`Opposing Contradictions Flagged (${contradictions.length}):`, marginL, y);
      y += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      contradictions.slice(0, 5).forEach((c, idx) => {
        ensureSpace(8);
        const line = sanitizePdfText(
          `${idx + 1}. ${c.sourceDoc}: "${c.opposingClaim}" -> Rebutted by ${c.linkedExhibitCode || 'evidence'}: ${c.rebuttalFact}`
        );
        const wrapped = doc.splitTextToSize(line, contentW - 4) as string[];
        doc.text(wrapped, marginL + 2, y);
        y += wrapped.length * 4 + 1.5;
      });
      y += 2;
    }

    if (objections.length > 0) {
      ensureSpace(10);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`Evidentiary Objections to Opposing Affidavits (${objections.length}):`, marginL, y);
      y += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      objections.slice(0, 5).forEach((o, idx) => {
        ensureSpace(8);
        const line = sanitizePdfText(
          `${idx + 1}. ${o.opposingDocument} (${o.paragraphRef}) -- ${o.ground}: ${o.basisAndRulingSought}`
        );
        const wrapped = doc.splitTextToSize(line, contentW - 4) as string[];
        doc.text(wrapped, marginL + 2, y);
        y += wrapped.length * 4 + 1.5;
      });
      y += 2;
    }
  }

  // 5. Targeted Questions for the Reviewing Lawyer
  sectionHeading('5', 'Targeted Questions for Unbundled / Duty Lawyer Advice');
  const reviewQuestions = [
    '[  ] Jurisdiction & Forum Cap: Confirm my claim and remedies are within the statutory jurisdiction and monetary cap of this forum.',
    '[  ] Limitation & Pre-Action Risk: Confirm no limitation period or mandatory pre-action step (e.g. mediation/notice) has been missed.',
    '[  ] Affidavit Admissibility: Review my draft affidavit paragraphs for hearsay, opinion, or relevance vulnerabilities.',
    '[  ] Evidentiary Gaps: Identify any missing documents requiring a Subpoena or Notice to Produce before final hearing.',
    '[  ] Costs Exposure & Calderbank Strategy: Assess adverse costs risk and whether my settlement offer provides effective costs protection.',
  ];
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  doc.setTextColor(15, 23, 42);
  reviewQuestions.forEach((q) => {
    ensureSpace(8);
    const wrapped = doc.splitTextToSize(sanitizePdfText(q), contentW) as string[];
    doc.text(wrapped, marginL, y);
    y += wrapped.length * 4.4 + 1.8;
  });

  addPageFooters(doc, `Unbundled Lawyer Handover Brief | ${profile.fileNumber || jur.code}`);
  doc.save(`lawyer-handover-brief-${makeSlug(profile, 'brief')}.pdf`);
}



