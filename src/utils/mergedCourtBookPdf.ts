import {
  PDFArray,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  rgb,
  StandardFonts,
} from 'pdf-lib';
import { formatAustralianDate, JURISDICTIONS } from '../data/australianLegalData';
import { CaseProfile, EvidenceExhibit } from '../types/legal';
import { getExhibitFile } from './evidenceFileVault';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

// Shared exact TOC row capacities so frontMatterPages matches rendered TOC pages 1:1
const FIRST_TOC_PAGE_MAX_ROWS = 24;
const OVERFLOW_TOC_PAGE_MAX_ROWS = 34;

export interface StoredFileLike {
  fileName: string;
  mimeType: string;
  blob: Blob;
}

export type ExhibitFileLoader = (exhibitId: string) => Promise<StoredFileLike | null>;

function sanitizePdfText(value: string): string {
  // pdf-lib StandardFonts use WinAnsi encoding; replace unsupported glyphs safely
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\xA1-\xFF\n]/g, ' ');
}

function wrapText(text: string, maxChars: number): string[] {
  const safe = sanitizePdfText(text || '');
  const paragraphs = safe.split(/\r?\n/);
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      if ((current + ' ' + words[i]).length <= maxChars) {
        current += ' ' + words[i];
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

async function blobToPngBytes(blob: Blob): Promise<Uint8Array> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') {
    throw new Error('Browser canvas image conversion unavailable.');
  }
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Canvas 2D context unavailable.');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const pngBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!pngBlob) throw new Error('Failed to convert image to PNG.');
  return new Uint8Array(await pngBlob.arrayBuffer());
}

export interface MergedCourtBookResult {
  totalPages: number;
  frontMatterPages: number;
  mergedFileCount: number;
  placeholderCount: number;
  bookmarkCount: number;
  tocHyperlinkCount: number;
  warnings: string[];
  filename: string;
  exhibitPageRanges: Array<{
    exhibitCode: string;
    startPage: number;
    endPage: number;
    hasRealFile: boolean;
  }>;
}

export interface MergedCourtBookBytesResult extends MergedCourtBookResult {
  pdfBytes: Uint8Array;
}

export function calculateTocPageCount(exhibitCount: number): number {
  if (exhibitCount <= FIRST_TOC_PAGE_MAX_ROWS) return 1;
  return 1 + Math.ceil((exhibitCount - FIRST_TOC_PAGE_MAX_ROWS) / OVERFLOW_TOC_PAGE_MAX_ROWS);
}

export async function assembleMergedCourtBookPdfBytes(
  profile: CaseProfile,
  exhibits: EvidenceExhibit[],
  options: {
    includeDividers: boolean;
    includeJpCertificates: boolean;
    stampBatesFooter: boolean;
  },
  fileLoader: ExhibitFileLoader = getExhibitFile
): Promise<MergedCourtBookBytesResult> {
  const jur = JURISDICTIONS[profile.jurisdiction];
  const forum = profile.courtTier.split('(')[0].trim();
  const deponent = profile.litigantName.trim() || '[Full Name of Deponent]';
  const oathLower = profile.oathType.toLowerCase();

  const sortedExhibits = [...exhibits].sort((a, b) => {
    const cmp = (a.date || '9999-99-99').localeCompare(b.date || '9999-99-99');
    return cmp !== 0 ? cmp : a.exhibitCode.localeCompare(b.exhibitCode);
  });

  // First build body PDF so we know exact page ranges for the Cover & Table of Contents
  const bodyPdf = await PDFDocument.create();
  const bodyHelvetica = await bodyPdf.embedFont(StandardFonts.Helvetica);
  const bodyHelveticaBold = await bodyPdf.embedFont(StandardFonts.HelveticaBold);
  const bodyTimes = await bodyPdf.embedFont(StandardFonts.TimesRoman);
  const bodyTimesBold = await bodyPdf.embedFont(StandardFonts.TimesRomanBold);

  interface ExhibitPageEntry {
    exhibit: EvidenceExhibit;
    startBodyIndex: number; // 0-based within bodyPdf
    endBodyIndex: number;
    hasRealFile: boolean;
    fileName?: string;
  }

  const pageLabelsByBodyIdx: string[] = [];
  const entries: ExhibitPageEntry[] = [];
  const warnings: string[] = [];
  let mergedFileCount = 0;
  let placeholderCount = 0;

  for (const ex of sortedExhibits) {
    const startIdx = bodyPdf.getPageCount();

    // Optional Exhibit Divider Page
    if (options.includeDividers) {
      const divPage = bodyPdf.addPage([A4_WIDTH, A4_HEIGHT]);
      pageLabelsByBodyIdx.push(`${ex.exhibitCode} · Divider`);

      divPage.drawText(
        sanitizePdfText(`COURT BOOK EXHIBIT DIVIDER · ${forum.toUpperCase()} (${jur.code})`),
        {
          x: 56,
          y: A4_HEIGHT - 84,
          size: 9,
          font: bodyHelveticaBold,
          color: rgb(0.35, 0.4, 0.48),
        }
      );

      divPage.drawRectangle({
        x: 56,
        y: A4_HEIGHT - 210,
        width: 210,
        height: 76,
        borderColor: rgb(0.12, 0.23, 0.54),
        borderWidth: 2,
      });
      divPage.drawText(sanitizePdfText(ex.exhibitCode), {
        x: 78,
        y: A4_HEIGHT - 186,
        size: 34,
        font: bodyHelveticaBold,
        color: rgb(0.12, 0.23, 0.54),
      });

      const titleLines = wrapText(ex.title, 52);
      let ty = A4_HEIGHT - 256;
      for (const line of titleLines.slice(0, 3)) {
        divPage.drawText(line, {
          x: 56,
          y: ty,
          size: 16,
          font: bodyTimesBold,
          color: rgb(0.06, 0.09, 0.16),
        });
        ty -= 22;
      }

      divPage.drawText(
        sanitizePdfText(
          `Document Date: ${formatAustralianDate(ex.date)}   ·   Category: ${ex.category}`
        ),
        {
          x: 56,
          y: ty - 10,
          size: 10,
          font: bodyHelvetica,
          color: rgb(0.3, 0.35, 0.42),
        }
      );

      divPage.drawText(sanitizePdfText(`Custody / Admissibility: ${ex.admissibility}`), {
        x: 56,
        y: ty - 28,
        size: 10,
        font: bodyHelvetica,
        color: rgb(0.3, 0.35, 0.42),
      });

      const factLines = wrapText(`Fact Proved: ${ex.factProved}`, 72);
      let fy = ty - 62;
      for (const fl of factLines.slice(0, 8)) {
        divPage.drawText(fl, {
          x: 56,
          y: fy,
          size: 11,
          font: bodyTimes,
          color: rgb(0.1, 0.14, 0.2),
        });
        fy -= 16;
      }
    }

    // Optional JP Annexure Certificate Page
    if (options.includeJpCertificates) {
      const certPage = bodyPdf.addPage([A4_WIDTH, A4_HEIGHT]);
      pageLabelsByBodyIdx.push(`${ex.exhibitCode} · JP Certificate`);

      certPage.drawText(sanitizePdfText(`ANNEXURE CERTIFICATE — MARKED "${ex.exhibitCode}"`), {
        x: 56,
        y: A4_HEIGHT - 84,
        size: 14,
        font: bodyTimesBold,
        color: rgb(0.06, 0.09, 0.16),
      });
      certPage.drawText(
        sanitizePdfText(
          `Matter: ${profile.caseTitle || '[Matter Title]'} (${profile.fileNumber || '[File No.]'})`
        ),
        { x: 56, y: A4_HEIGHT - 112, size: 10, font: bodyHelvetica, color: rgb(0.3, 0.35, 0.42) }
      );
      certPage.drawText(
        sanitizePdfText(`Document: ${ex.title} (${formatAustralianDate(ex.date)})`),
        { x: 56, y: A4_HEIGHT - 128, size: 10, font: bodyHelvetica, color: rgb(0.3, 0.35, 0.42) }
      );

      const certSentence = `This and the following annexed pages are the annexure marked "${ex.exhibitCode}" referred to in the ${oathLower} Affidavit of ${deponent}, ${oathLower} at _____________________________ in the State/Territory of ${jur.name} on _____ day of _______________________ 20____.`;
      let cy = A4_HEIGHT - 180;
      for (const cl of wrapText(certSentence, 70)) {
        certPage.drawText(cl, {
          x: 56,
          y: cy,
          size: 12,
          font: bodyTimes,
          color: rgb(0.08, 0.11, 0.18),
        });
        cy -= 20;
      }

      const sigY = cy - 46;
      certPage.drawText('Before me:', {
        x: 56,
        y: sigY,
        size: 11,
        font: bodyTimesBold,
        color: rgb(0.08, 0.11, 0.18),
      });
      certPage.drawLine({
        start: { x: 56, y: sigY - 46 },
        end: { x: 360, y: sigY - 46 },
        thickness: 0.8,
        color: rgb(0.15, 0.2, 0.28),
      });
      certPage.drawText(
        'Signature of Authorised Witness (Justice of the Peace / Australian Legal Practitioner)',
        {
          x: 56,
          y: sigY - 60,
          size: 9.5,
          font: bodyHelvetica,
          color: rgb(0.3, 0.35, 0.42),
        }
      );
      certPage.drawText('Full Name: ____________________________________________________', {
        x: 56,
        y: sigY - 90,
        size: 10.5,
        font: bodyTimes,
        color: rgb(0.1, 0.14, 0.2),
      });
      certPage.drawText('Qualification & JP Reg. No.: _____________________________________', {
        x: 56,
        y: sigY - 114,
        size: 10.5,
        font: bodyTimes,
        color: rgb(0.1, 0.14, 0.2),
      });
    }

    // Attempt to embed the actual local file from IndexedDB Evidence Vault
    let attached = false;
    let attachedFileName: string | undefined;
    try {
      const stored = await fileLoader(ex.id);
      if (stored && stored.blob) {
        attachedFileName = stored.fileName;
        const mime = (stored.mimeType || '').toLowerCase();
        const lowerName = (stored.fileName || '').toLowerCase();

        if (mime === 'application/pdf' || lowerName.endsWith('.pdf')) {
          const pdfBytes = new Uint8Array(await stored.blob.arrayBuffer());
          const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
          const pageIndices = srcDoc.getPageIndices();
          const copiedPages = await bodyPdf.copyPages(srcDoc, pageIndices);
          for (let i = 0; i < copiedPages.length; i++) {
            bodyPdf.addPage(copiedPages[i]);
            pageLabelsByBodyIdx.push(`${ex.exhibitCode} (${i + 1}/${copiedPages.length})`);
          }
          attached = copiedPages.length > 0;
        } else if (
          mime.startsWith('image/') ||
          /\.(png|jpe?g|webp|gif|bmp)$/i.test(lowerName)
        ) {
          let embeddedImg;
          if (mime === 'image/jpeg' || /\.jpe?g$/i.test(lowerName)) {
            const jpgBytes = new Uint8Array(await stored.blob.arrayBuffer());
            embeddedImg = await bodyPdf.embedJpg(jpgBytes);
          } else if (mime === 'image/png' || /\.png$/i.test(lowerName)) {
            const pngBytes = new Uint8Array(await stored.blob.arrayBuffer());
            embeddedImg = await bodyPdf.embedPng(pngBytes);
          } else {
            const pngBytes = await blobToPngBytes(stored.blob);
            embeddedImg = await bodyPdf.embedPng(pngBytes);
          }

          const imgPage = bodyPdf.addPage([A4_WIDTH, A4_HEIGHT]);
          pageLabelsByBodyIdx.push(`${ex.exhibitCode} · Image`);

          imgPage.drawText(
            sanitizePdfText(`${ex.exhibitCode} — ${ex.title} (${formatAustralianDate(ex.date)})`),
            {
              x: 42,
              y: A4_HEIGHT - 36,
              size: 9.5,
              font: bodyHelveticaBold,
              color: rgb(0.2, 0.25, 0.35),
            }
          );

          const maxW = A4_WIDTH - 84;
          const maxH = A4_HEIGHT - 110;
          const scale = Math.min(maxW / embeddedImg.width, maxH / embeddedImg.height, 1);
          const drawW = embeddedImg.width * scale;
          const drawH = embeddedImg.height * scale;

          imgPage.drawImage(embeddedImg, {
            x: (A4_WIDTH - drawW) / 2,
            y: 52 + (maxH - drawH) / 2,
            width: drawW,
            height: drawH,
          });
          attached = true;
        } else {
          warnings.push(
            `${ex.exhibitCode} (${stored.fileName}): unsupported file format — placeholder insert sheet used.`
          );
        }
      }
    } catch {
      attached = false;
      warnings.push(
        `${ex.exhibitCode}${attachedFileName ? ` (${attachedFileName})` : ''}: could not decode attached file (encrypted or corrupted) — placeholder insert sheet used.`
      );
    }

    if (attached) {
      mergedFileCount += 1;
    } else {
      placeholderCount += 1;
      const phPage = bodyPdf.addPage([A4_WIDTH, A4_HEIGHT]);
      pageLabelsByBodyIdx.push(`${ex.exhibitCode} · Insert Sheet`);
      phPage.drawRectangle({
        x: 56,
        y: A4_HEIGHT - 440,
        width: A4_WIDTH - 112,
        height: 280,
        borderColor: rgb(0.75, 0.78, 0.84),
        borderWidth: 1,
      });
      phPage.drawText(sanitizePdfText(`PLACEHOLDER INSERT SHEET — ${ex.exhibitCode}`), {
        x: 78,
        y: A4_HEIGHT - 210,
        size: 14,
        font: bodyHelveticaBold,
        color: rgb(0.12, 0.23, 0.54),
      });
      phPage.drawText(sanitizePdfText(ex.title).slice(0, 64), {
        x: 78,
        y: A4_HEIGHT - 238,
        size: 12,
        font: bodyTimesBold,
        color: rgb(0.08, 0.11, 0.18),
      });
      phPage.drawText(
        sanitizePdfText(
          attachedFileName
            ? `Attached file "${attachedFileName}" could not be embedded directly.`
            : `No local PDF or image was attached to ${ex.exhibitCode} in the Evidence File Vault.`
        ),
        { x: 78, y: A4_HEIGHT - 270, size: 10, font: bodyHelvetica, color: rgb(0.35, 0.4, 0.48) }
      );
      phPage.drawText(
        sanitizePdfText(
          'Attach a clean PDF/PNG/JPG in Evidence Ledger to merge automatically, or insert physical copy here.'
        ),
        { x: 78, y: A4_HEIGHT - 290, size: 10, font: bodyHelvetica, color: rgb(0.35, 0.4, 0.48) }
      );
    }

    const endIdx = bodyPdf.getPageCount() - 1;
    entries.push({
      exhibit: ex,
      startBodyIndex: startIdx,
      endBodyIndex: endIdx,
      hasRealFile: attached,
      fileName: attachedFileName,
    });
  }

  // Build final PDF: Cover + Index Page(s) + Merged Body Pages
  const finalPdf = await PDFDocument.create();
  const fontReg = await finalPdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await finalPdf.embedFont(StandardFonts.HelveticaBold);
  const fontSerifBold = await finalPdf.embedFont(StandardFonts.TimesRomanBold);

  // Exact frontMatterPages count guaranteed to match the loop pagination below
  const frontMatterPages = calculateTocPageCount(entries.length);

  // Render Cover & First Index Page
  const coverPage = finalPdf.addPage([A4_WIDTH, A4_HEIGHT]);
  const finalPageLabels: string[] = ['Cover & Index'];

  coverPage.drawText(sanitizePdfText(`${jur.name.toUpperCase()} — ${forum.toUpperCase()}`), {
    x: 52,
    y: A4_HEIGHT - 64,
    size: 9.5,
    font: fontBold,
    color: rgb(0.35, 0.4, 0.48),
  });
  coverPage.drawText('PAGINATED COURT BOOK', {
    x: 52,
    y: A4_HEIGHT - 96,
    size: 24,
    font: fontSerifBold,
    color: rgb(0.06, 0.09, 0.16),
  });
  coverPage.drawText(
    sanitizePdfText(
      `File No. ${profile.fileNumber || 'Pending Allocation'}  ·  Registry: ${profile.registryLocation || jur.name}`
    ),
    { x: 52, y: A4_HEIGHT - 118, size: 10, font: fontReg, color: rgb(0.3, 0.35, 0.42) }
  );

  // Matter Box
  coverPage.drawRectangle({
    x: 52,
    y: A4_HEIGHT - 224,
    width: A4_WIDTH - 104,
    height: 90,
    borderColor: rgb(0.8, 0.84, 0.88),
    borderWidth: 1,
  });
  const metaRows = [
    `Matter: ${profile.caseTitle || 'Untitled Matter'}`,
    `Filing Party: ${deponent} (${profile.litigantRole})`,
    `Opposing Party: ${profile.opposingParty || '[Opposing Party]'}`,
    `Hearing Date: ${profile.hearingDate ? formatAustralianDate(profile.hearingDate) : 'To be advised'}`,
  ];
  let my = A4_HEIGHT - 154;
  for (const mr of metaRows) {
    coverPage.drawText(sanitizePdfText(mr).slice(0, 88), {
      x: 64,
      y: my,
      size: 10,
      font: fontReg,
      color: rgb(0.1, 0.14, 0.2),
    });
    my -= 18;
  }

  coverPage.drawText(
    sanitizePdfText(
      `TABLE OF CONTENTS (${entries.length} Exhibits · ${mergedFileCount} Merged Files · ${frontMatterPages + bodyPdf.getPageCount()} Total Pages)`
    ),
    { x: 52, y: A4_HEIGHT - 256, size: 10.5, font: fontBold, color: rgb(0.12, 0.23, 0.54) }
  );

  const drawTocHeader = (page: ReturnType<typeof finalPdf.addPage>, y: number) => {
    page.drawText('Tab', { x: 52, y, size: 9, font: fontBold, color: rgb(0.3, 0.35, 0.42) });
    page.drawText('Date', { x: 108, y, size: 9, font: fontBold, color: rgb(0.3, 0.35, 0.42) });
    page.drawText('Document Description', {
      x: 184,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0.3, 0.35, 0.42),
    });
    page.drawText('Source', { x: 432, y, size: 9, font: fontBold, color: rgb(0.3, 0.35, 0.42) });
    page.drawText('Pages', { x: 500, y, size: 9, font: fontBold, color: rgb(0.3, 0.35, 0.42) });
    page.drawLine({
      start: { x: 52, y: y - 5 },
      end: { x: A4_WIDTH - 52, y: y - 5 },
      thickness: 0.75,
      color: rgb(0.75, 0.8, 0.86),
    });
  };

  let curTocPage = coverPage;
  let curTocPageIndex = 0;
  let tocY = A4_HEIGHT - 278;
  let rowsOnCurrentPage = 0;
  let maxRowsThisPage = FIRST_TOC_PAGE_MAX_ROWS;
  drawTocHeader(curTocPage, tocY);
  tocY -= 20;

  const exhibitPageRanges: MergedCourtBookResult['exhibitPageRanges'] = [];
  const tocLinkTargets: Array<{
    tocPageIndex: number;
    yBottom: number;
    yTop: number;
    targetPageIndex: number;
  }> = [];

  for (let i = 0; i < entries.length; i++) {
    if (rowsOnCurrentPage >= maxRowsThisPage) {
      curTocPage = finalPdf.addPage([A4_WIDTH, A4_HEIGHT]);
      curTocPageIndex = finalPdf.getPageCount() - 1;
      finalPageLabels.push('Index (cont.)');
      tocY = A4_HEIGHT - 64;
      rowsOnCurrentPage = 0;
      maxRowsThisPage = OVERFLOW_TOC_PAGE_MAX_ROWS;
      drawTocHeader(curTocPage, tocY);
      tocY -= 20;
    }

    const item = entries[i];
    const startPageNum = frontMatterPages + item.startBodyIndex + 1;
    const endPageNum = frontMatterPages + item.endBodyIndex + 1;
    const rangeLabel =
      startPageNum === endPageNum ? `p. ${startPageNum}` : `pp. ${startPageNum}-${endPageNum}`;

    exhibitPageRanges.push({
      exhibitCode: item.exhibit.exhibitCode,
      startPage: startPageNum,
      endPage: endPageNum,
      hasRealFile: item.hasRealFile,
    });

    tocLinkTargets.push({
      tocPageIndex: curTocPageIndex,
      yBottom: tocY - 4,
      yTop: tocY + 12,
      targetPageIndex: startPageNum - 1,
    });

    curTocPage.drawText(sanitizePdfText(item.exhibit.exhibitCode), {
      x: 52,
      y: tocY,
      size: 9,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    });
    curTocPage.drawText(sanitizePdfText(formatAustralianDate(item.exhibit.date)), {
      x: 108,
      y: tocY,
      size: 8.5,
      font: fontReg,
      color: rgb(0.3, 0.35, 0.42),
    });
    curTocPage.drawText(sanitizePdfText(item.exhibit.title).slice(0, 44), {
      x: 184,
      y: tocY,
      size: 9,
      font: fontReg,
      color: rgb(0.08, 0.11, 0.18),
    });
    curTocPage.drawText(item.hasRealFile ? 'Merged File' : 'Insert Sheet', {
      x: 432,
      y: tocY,
      size: 8,
      font: fontReg,
      color: item.hasRealFile ? rgb(0.06, 0.45, 0.28) : rgb(0.55, 0.35, 0.05),
    });
    curTocPage.drawText(rangeLabel, {
      x: 500,
      y: tocY,
      size: 9,
      font: fontBold,
      color: rgb(0.12, 0.23, 0.54),
    });
    const rangeWidth = fontBold.widthOfTextAtSize(rangeLabel, 9);
    curTocPage.drawLine({
      start: { x: 500, y: tocY - 1.5 },
      end: { x: 500 + rangeWidth, y: tocY - 1.5 },
      thickness: 0.45,
      color: rgb(0.12, 0.23, 0.54),
    });
    tocY -= 19;
    rowsOnCurrentPage += 1;
  }

  // Copy all body pages into finalPdf
  if (bodyPdf.getPageCount() > 0) {
    const copiedBody = await finalPdf.copyPages(bodyPdf, bodyPdf.getPageIndices());
    for (let i = 0; i < copiedBody.length; i++) {
      finalPdf.addPage(copiedBody[i]);
      finalPageLabels.push(pageLabelsByBodyIdx[i] || '');
    }
  }

  // Attach clickable PDF Link Annotations over every Table of Contents row
  const allFinalPages = finalPdf.getPages();
  const context = finalPdf.context;
  const annotsByPageIdx = new Map<number, PDFArray>();
  let tocHyperlinkCount = 0;

  for (const link of tocLinkTargets) {
    const srcPage = allFinalPages[link.tocPageIndex];
    const targetPage = allFinalPages[link.targetPageIndex];
    if (!srcPage || !targetPage) continue;

    let annots = annotsByPageIdx.get(link.tocPageIndex);
    if (!annots) {
      annots = context.obj([]);
      annotsByPageIdx.set(link.tocPageIndex, annots);
    }

    const linkAnnot = context.obj({
      Type: PDFName.of('Annot'),
      Subtype: PDFName.of('Link'),
      Rect: [52, link.yBottom, A4_WIDTH - 52, link.yTop],
      Border: [0, 0, 0],
      Dest: [targetPage.ref, PDFName.of('Fit')],
    });
    annots.push(context.register(linkAnnot));
    tocHyperlinkCount += 1;
  }

  for (const [pageIdx, annots] of annotsByPageIdx.entries()) {
    allFinalPages[pageIdx].node.set(PDFName.of('Annots'), annots);
  }

  // Build real PDF Outlines (Sidebar Bookmarks) for Cover/TOC + every Exhibit
  const bookmarkSpecs: Array<{ title: string; pageIndex: number }> = [
    { title: 'Cover Sheet & Table of Contents', pageIndex: 0 },
    ...entries.map((item) => {
      const startPageNum = frontMatterPages + item.startBodyIndex + 1;
      const endPageNum = frontMatterPages + item.endBodyIndex + 1;
      const range =
        startPageNum === endPageNum ? `p. ${startPageNum}` : `pp. ${startPageNum}-${endPageNum}`;
      return {
        title: sanitizePdfText(`${item.exhibit.exhibitCode} - ${item.exhibit.title} (${range})`).slice(0, 96),
        pageIndex: startPageNum - 1,
      };
    }),
  ].filter((spec) => Boolean(allFinalPages[spec.pageIndex]));

  let bookmarkCount = 0;
  if (bookmarkSpecs.length > 0) {
    const outlinesRef = context.nextRef();
    const itemRefs = bookmarkSpecs.map(() => context.nextRef());

    for (let idx = 0; idx < bookmarkSpecs.length; idx++) {
      const spec = bookmarkSpecs[idx];
      const targetPage = allFinalPages[spec.pageIndex];
      const itemDict = context.obj({
        Title: PDFHexString.fromText(spec.title),
        Parent: outlinesRef,
        Dest: [targetPage.ref, PDFName.of('Fit')],
      });
      if (idx > 0) {
        itemDict.set(PDFName.of('Prev'), itemRefs[idx - 1]);
      }
      if (idx < bookmarkSpecs.length - 1) {
        itemDict.set(PDFName.of('Next'), itemRefs[idx + 1]);
      }
      context.assign(itemRefs[idx], itemDict);
      bookmarkCount += 1;
    }

    const outlinesDict = context.obj({
      Type: PDFName.of('Outlines'),
      First: itemRefs[0],
      Last: itemRefs[itemRefs.length - 1],
      Count: PDFNumber.of(bookmarkCount),
    });
    context.assign(outlinesRef, outlinesDict);
    finalPdf.catalog.set(PDFName.of('Outlines'), outlinesRef);
    finalPdf.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
  }

  // Stamp continuous Bates / Court Book pagination across every page
  const totalPages = finalPdf.getPageCount();
  if (options.stampBatesFooter) {
    for (let idx = 0; idx < totalPages; idx++) {
      const p = finalPdf.getPage(idx);
      const { width } = p.getSize();
      const stampText = sanitizePdfText(
        `${finalPageLabels[idx] ? finalPageLabels[idx] + '  ·  ' : ''}Court Book Page ${idx + 1} of ${totalPages}`
      );
      const textWidth = fontBold.widthOfTextAtSize(stampText, 8.5);
      // Clean white backing strip so Bates number stays legible over scanned PDFs/images
      p.drawRectangle({
        x: Math.max(24, width - textWidth - 36),
        y: 14,
        width: textWidth + 16,
        height: 15,
        color: rgb(1, 1, 1),
        opacity: 0.9,
      });
      p.drawText(stampText, {
        x: Math.max(30, width - textWidth - 28),
        y: 18,
        size: 8.5,
        font: fontBold,
        color: rgb(0.12, 0.23, 0.54),
      });
    }
  }

  finalPdf.setTitle(sanitizePdfText(`Paginated Court Book - ${profile.caseTitle || 'Court Buddy'}`));
  finalPdf.setAuthor(sanitizePdfText(deponent));
  finalPdf.setSubject(sanitizePdfText(`${jur.name} ${forum} Electronic Court Book`));

  const pdfBytes = await finalPdf.save();
  const safeSlug = (profile.fileNumber || profile.caseTitle || 'court-book')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
  const filename = `merged-court-book-${safeSlug || 'matter'}.pdf`;

  return {
    pdfBytes,
    totalPages,
    frontMatterPages,
    mergedFileCount,
    placeholderCount,
    bookmarkCount,
    tocHyperlinkCount,
    warnings,
    filename,
    exhibitPageRanges,
  };
}

export async function assembleAndDownloadMergedCourtBookPdf(
  profile: CaseProfile,
  exhibits: EvidenceExhibit[],
  options: {
    includeDividers: boolean;
    includeJpCertificates: boolean;
    stampBatesFooter: boolean;
  }
): Promise<MergedCourtBookResult> {
  const result = await assembleMergedCourtBookPdfBytes(profile, exhibits, options);

  const blob = new Blob([new Uint8Array(result.pdfBytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = result.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return {
    totalPages: result.totalPages,
    frontMatterPages: result.frontMatterPages,
    mergedFileCount: result.mergedFileCount,
    placeholderCount: result.placeholderCount,
    bookmarkCount: result.bookmarkCount,
    tocHyperlinkCount: result.tocHyperlinkCount,
    warnings: result.warnings,
    filename: result.filename,
    exhibitPageRanges: result.exhibitPageRanges,
  };
}
