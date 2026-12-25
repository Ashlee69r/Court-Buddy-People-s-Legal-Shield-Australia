import { jsPDF } from 'jspdf';
import {
  formatAustralianDate,
  getSpokenAddressForCourtTier,
  JURISDICTIONS,
} from '../data/australianLegalData';
import {
  CALD_LANGUAGES,
  CALD_LEGAL_GLOSSARY,
  CaldLanguageCode,
} from '../data/caldGlossary';
import { CaseProfile } from '../types/legal';

function asciiSafe(text: string): string {
  return (text || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildNaatiInterpreterBriefingPdf(
  profile: CaseProfile,
  languageCode: CaldLanguageCode,
  customDialectNote?: string
): { doc: jsPDF; fileName: string } {
  const jur = JURISDICTIONS[profile.jurisdiction];
  const lang = CALD_LANGUAGES.find((l) => l.code === languageCode) ?? CALD_LANGUAGES[0];
  const { salutation } = getSpokenAddressForCourtTier(profile.courtTier);
  const shortForum = profile.courtTier.split('(')[0].trim();
  const formattedHearing = profile.hearingDate
    ? formatAustralianDate(profile.hearingDate)
    : 'TBA / Check Listing';

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const maxWidth = pageWidth - margin * 2;

  // Header Band
  doc.setFillColor(30, 58, 138);
  doc.rect(0, 0, pageWidth, 68, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('NAATI CERTIFIED INTERPRETER & COURT TERMINOLOGY BRIEFING', margin, 30);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    asciiSafe(
      `Language: ${lang.englishName}${customDialectNote?.trim() ? ` (${customDialectNote.trim()})` : ''}  |  Jurisdiction: ${jur.code}  |  Forum: ${shortForum}`
    ),
    margin,
    49
  );

  let y = 88;
  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  // Matter Snapshot Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, maxWidth, 96, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('1. MATTER BRIEFING FOR INTERPRETER (PRE-HEARING PREPARATION)', margin + 10, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const metaRows = [
    `Case Title: ${asciiSafe(profile.caseTitle || 'Not specified')}   |   File No: ${asciiSafe(profile.fileNumber || 'TBA')}`,
    `Court / Registry: ${asciiSafe(shortForum)} (${asciiSafe(profile.registryLocation || jur.name)})   |   Spoken Address: ${asciiSafe(salutation)}`,
    `Listed Date: ${asciiSafe(formattedHearing)}   |   Party Assisted: ${asciiSafe(profile.litigantName || 'Self-Represented Litigant')} (${asciiSafe(profile.litigantRole)})`,
    `Opposing Party: ${asciiSafe(profile.opposingParty || 'Not specified')}   |   Category: ${asciiSafe(profile.matterCategory)}`,
    `Dialect / Accessibility Note: ${asciiSafe(customDialectNote?.trim() || lang.naatiNote)}`,
  ];

  let metaY = y + 32;
  for (const row of metaRows) {
    const wrapped = doc.splitTextToSize(row, maxWidth - 20);
    doc.text(wrapped[0], margin + 10, metaY);
    metaY += 13;
  }

  y += 112;

  // Orders Sought Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text('2. KEY ORDERS SOUGHT (FOR TERMINOLOGY ALIGNMENT)', margin, y);
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  const ordersLines = doc.splitTextToSize(
    asciiSafe(profile.ordersSought || 'No orders entered yet — add Orders Sought in Case Intake.'),
    maxWidth
  );
  doc.text(ordersLines.slice(0, 6), margin, y);
  y += Math.min(ordersLines.length, 6) * 12 + 14;

  // Courtroom Protocol Note
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 58, 138);
  doc.text(`3. AUSTRALIAN COURTROOM GLOSSARY (${lang.englishName.toUpperCase()} PHONETIC & PLAIN ENGLISH)`, margin, y);
  y += 12;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Recommended National Standards for Working with Interpreters: brief your NAATI interpreter 10 minutes before listing so names & key terms align.',
    margin,
    y
  );
  y += 14;

  // Glossary Table
  for (const entry of CALD_LEGAL_GLOSSARY) {
    const tr = entry.translations[lang.code];
    const descLines = doc.splitTextToSize(
      `${asciiSafe(entry.plainEnglish)} Tip: ${asciiSafe(entry.courtroomTip)}`,
      maxWidth - 14
    );
    const blockHeight = 20 + descLines.length * 10.5;
    ensureSpace(blockHeight + 6);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, maxWidth, blockHeight, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      asciiSafe(`${entry.englishTerm}  —  ${tr.transliteration} [${entry.category}]`),
      margin + 7,
      y + 13
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    doc.text(descLines, margin + 7, y + 24);
    y += blockHeight + 5;
  }

  // Footers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 34, pageWidth - margin, pageHeight - 34);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Court Buddy Australia (100% Local / Zero AI) — NAATI Interpreter Briefing Sheet (Not Legal Advice)',
      margin,
      pageHeight - 20
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 20, { align: 'right' });
  }

  const fileName = `naati-interpreter-briefing-${lang.code}-${jur.code.toLowerCase()}.pdf`;
  return { doc, fileName };
}

export function downloadNaatiInterpreterBriefingPdf(
  profile: CaseProfile,
  languageCode: CaldLanguageCode,
  customDialectNote?: string
) {
  const { doc, fileName } = buildNaatiInterpreterBriefingPdf(profile, languageCode, customDialectNote);
  doc.save(fileName);
}
