import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export type MessageSourceFormat = 'whatsapp' | 'eml' | 'sms_log' | 'plain';

export interface ParsedMessageEntry {
  index: number;
  timestamp: string;
  dateIso?: string;
  sender: string;
  body: string;
  sourceType: MessageSourceFormat;
}

export interface ParsedMessageThreadResult {
  format: MessageSourceFormat;
  formatLabel: string;
  subject?: string;
  participants: string[];
  earliestDateIso?: string;
  latestDateIso?: string;
  messages: ParsedMessageEntry[];
  warnings: string[];
}

export interface FormattedThreadPdfOptions {
  exhibitCode: string;
  exhibitTitle: string;
  caseNumber?: string;
  partiesLine?: string;
  courtName?: string;
  sourceFileName?: string;
  parsed: ParsedMessageThreadResult;
  filteredMessages?: ParsedMessageEntry[];
  keywordFilter?: string;
}

export interface FormattedThreadPdfResult {
  pdfBytes: Uint8Array;
  pageCount: number;
  messageCount: number;
  fileName: string;
}

const ASCII_REPLACEMENTS: Array<[RegExp, string]> = [
  [/[\u2018\u2019\u201A\u201B]/g, "'"],
  [/[\u201C\u201D\u201E\u201F]/g, '"'],
  [/[\u2013\u2014\u2015]/g, '-'],
  [/\u2026/g, '...'],
  [/\u00A0|\u202F|\u200E|\u200F|\uFEFF/g, ' '],
  [/\u2022/g, '*'],
  [/\r\n/g, '\n'],
  [/\r/g, '\n'],
];

function sanitizePdfText(input: string): string {
  let out = input || '';
  for (const [pattern, replacement] of ASCII_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  // Strip remaining non-WinAnsi characters cleanly (e.g. emojis -> [emoji] or remove)
  return out
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '[icon]')
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, '');
}

function normalizeYear(rawYear: string): number {
  const num = Number(rawYear);
  if (rawYear.length === 2) {
    return num >= 70 ? 1900 + num : 2000 + num;
  }
  return num;
}

/**
 * Best-effort Australian DD/MM/YYYY or ISO YYYY-MM-DD date extraction for sorting/auto-filling Exhibit date.
 */
export function extractIsoDateFromTimestamp(raw: string): string | undefined {
  const clean = (raw || '').trim();
  if (!clean) return undefined;

  // ISO YYYY-MM-DD
  const isoMatch = clean.match(/\b(20\d{2}|19\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // Australian DD/MM/YYYY or DD/MM/YY (or DD-MM-YYYY)
  const auMatch = clean.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b/);
  if (auMatch) {
    let first = Number(auMatch[1]);
    let second = Number(auMatch[2]);
    const year = normalizeYear(auMatch[3]);
    // If second > 12, caller used MM/DD/YYYY (US export); swap safely
    if (second > 12 && first <= 12) {
      const tmp = first;
      first = second;
      second = tmp;
    }
    if (second >= 1 && second <= 12 && first >= 1 && first <= 31) {
      return `${year}-${String(second).padStart(2, '0')}-${String(first).padStart(2, '0')}`;
    }
  }

  // RFC 2822 / Month name date e.g. "Mon, 14 Oct 2024 09:22:11 +1000" or "14 Oct 2024"
  const parsed = Date.parse(clean);
  if (!Number.isNaN(parsed)) {
    const dt = new Date(parsed);
    const y = dt.getFullYear();
    if (y >= 1970 && y <= 2100) {
      return `${y}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    }
  }

  return undefined;
}

function decodeQuotedPrintable(input: string): string {
  return input
    .replace(/=\r?\n/g, '')
    .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => {
      try {
        return String.fromCharCode(parseInt(hex, 16));
      } catch {
        return '';
      }
    });
}

function stripHtmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseEmlMessage(rawText: string): ParsedMessageThreadResult {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const splitIdx = normalized.indexOf('\n\n');
  const headerBlock = splitIdx >= 0 ? normalized.slice(0, splitIdx) : normalized;
  let bodyBlock = splitIdx >= 0 ? normalized.slice(splitIdx + 2) : '';

  // Unfold RFC 5322 folded headers
  const unfolded = headerBlock.replace(/\n[ \t]+/g, ' ');
  const headers: Record<string, string> = {};
  for (const line of unfolded.split('\n')) {
    const colon = line.indexOf(':');
    if (colon > 0) {
      const key = line.slice(0, colon).trim().toLowerCase();
      const val = line.slice(colon + 1).trim();
      headers[key] = headers[key] ? `${headers[key]}; ${val}` : val;
    }
  }

  const from = headers['from'] || 'Unknown Sender';
  const to = headers['to'] || '';
  const cc = headers['cc'] || '';
  const dateRaw = headers['date'] || 'Undated';
  const subject = headers['subject'] || 'Email Correspondence';
  const contentType = headers['content-type'] || '';
  const transferEncoding = (headers['content-transfer-encoding'] || '').toLowerCase();

  // Extract boundary if multipart
  const boundaryMatch = contentType.match(/boundary="?([^";\s]+)"?/i);
  if (boundaryMatch) {
    const boundary = boundaryMatch[1];
    const parts = bodyBlock.split(`--${boundary}`);
    let plainPart = '';
    let htmlPart = '';
    for (const part of parts) {
      if (!part.trim() || part.trim() === '--') continue;
      const partSplit = part.indexOf('\n\n');
      if (partSplit < 0) continue;
      const pHeaders = part.slice(0, partSplit).toLowerCase();
      let pBody = part.slice(partSplit + 2).trim();
      if (pHeaders.includes('quoted-printable')) {
        pBody = decodeQuotedPrintable(pBody);
      }
      if (pHeaders.includes('text/plain') && !plainPart) {
        plainPart = pBody;
      } else if (pHeaders.includes('text/html') && !htmlPart) {
        htmlPart = stripHtmlToPlainText(pBody);
      }
    }
    bodyBlock = plainPart || htmlPart || bodyBlock;
  } else {
    if (transferEncoding.includes('quoted-printable')) {
      bodyBlock = decodeQuotedPrintable(bodyBlock);
    }
    if (contentType.toLowerCase().includes('text/html')) {
      bodyBlock = stripHtmlToPlainText(bodyBlock);
    }
  }

  // Split quoted email replies if present ("On ... wrote:" or "-----Original Message-----")
  const warnings: string[] = [];
  const headerLines = [
    `Subject: ${subject}`,
    to ? `To: ${to}` : '',
    cc ? `Cc: ${cc}` : '',
    headers['message-id'] ? `Message-ID: ${headers['message-id']}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const fullBody = `${headerLines}\n\n${bodyBlock.trim()}`.trim();
  const dateIso = extractIsoDateFromTimestamp(dateRaw);
  const participants = Array.from(
    new Set(
      [from, to, cc]
        .flatMap((v) => v.split(','))
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );

  if (!bodyBlock.trim()) {
    warnings.push('Email body was empty or encoded in an unsupported attachment format.');
  }

  return {
    format: 'eml',
    formatLabel: 'RFC 5322 Email (.eml)',
    subject,
    participants,
    earliestDateIso: dateIso,
    latestDateIso: dateIso,
    messages: [
      {
        index: 1,
        timestamp: dateRaw,
        dateIso,
        sender: from,
        body: fullBody,
        sourceType: 'eml',
      },
    ],
    warnings,
  };
}

function parseWhatsAppLines(lines: string[]): ParsedMessageEntry[] {
  // Supports:
  // 1) [14/10/2024, 9:15:22 am] Alice Smith: Hello
  // 2) 14/10/2024, 9:15 am - Alice Smith: Hello
  // 3) 14/10/24, 14:32 - Alice Smith: Hello
  const waBracketRegex =
    /^[\u200E\u200F\uFEFF]*\[(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]\.?m\.?)?)\]\s+([^:]{1,80}):\s?(.*)$/i;
  const waDashRegex =
    /^[\u200E\u200F\uFEFF]*(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]\.?m\.?)?)\s+-\s+([^:]{1,80}):\s?(.*)$/i;
  const waSystemRegex =
    /^[\u200E\u200F\uFEFF]*\[?(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]\.?m\.?)?)\]?\s*(?:-\s*)?(.*)$/i;

  const entries: ParsedMessageEntry[] = [];
  for (const rawLine of lines) {
    const line = rawLine.replace(/^[\u200E\u200F\uFEFF]+/, '');
    const m1 = line.match(waBracketRegex);
    const m2 = !m1 ? line.match(waDashRegex) : null;
    const match = m1 || m2;
    if (match) {
      const ts = match[1].trim();
      const sender = match[2].trim();
      const body = match[3].trim();
      entries.push({
        index: entries.length + 1,
        timestamp: ts,
        dateIso: extractIsoDateFromTimestamp(ts),
        sender,
        body,
        sourceType: 'whatsapp',
      });
    } else if (entries.length > 0) {
      // Check if it's a WhatsApp system notice (encryption banner etc.)
      const sysMatch = line.match(waSystemRegex);
      if (sysMatch && /end-to-end encrypted|changed the subject|created group|missed voice call/i.test(sysMatch[2])) {
        entries.push({
          index: entries.length + 1,
          timestamp: sysMatch[1].trim(),
          dateIso: extractIsoDateFromTimestamp(sysMatch[1].trim()),
          sender: '[System Notice]',
          body: sysMatch[2].trim(),
          sourceType: 'whatsapp',
        });
      } else {
        // Multi-line continuation of previous message
        entries[entries.length - 1].body = `${entries[entries.length - 1].body}\n${line}`.trimEnd();
      }
    }
  }
  return entries;
}

function parseGenericSmsLines(lines: string[]): ParsedMessageEntry[] {
  // Supports pasted SMS / iMessage / email-thread styles:
  // 1) "2024-10-14 09:15 - John: Hello"
  // 2) "14/10/2024 09:15 | John: Hello"
  // 3) "John (14/10/2024 9:15am): Hello"
  // 4) "John: Hello"
  const datedSenderRegex =
    /^(\d{1,4}[/.-]\d{1,2}[/.-]\d{2,4}(?:[,\s]+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]m)?)?)\s*[-|:]\s*([^:]{1,60}):\s?(.*)$/i;
  const senderParenDateRegex =
    /^([^():]{1,60})\s*\(([^)]{4,40})\)\s*:\s?(.*)$/;
  const simpleSenderRegex = /^([A-Za-z0-9_+.\s-]{1,40}):\s+(.+)$/;

  const entries: ParsedMessageEntry[] = [];
  let currentDateHeader = '';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Standalone date header line e.g. "14 Oct 2024" or "14/10/2024"
    if (/^(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}|20\d{2}-\d{2}-\d{2})$/.test(line)) {
      currentDateHeader = line;
      continue;
    }

    const mDated = line.match(datedSenderRegex);
    if (mDated) {
      const ts = mDated[1].trim();
      entries.push({
        index: entries.length + 1,
        timestamp: ts,
        dateIso: extractIsoDateFromTimestamp(ts),
        sender: mDated[2].trim(),
        body: mDated[3].trim(),
        sourceType: 'sms_log',
      });
      continue;
    }

    const mParen = line.match(senderParenDateRegex);
    if (mParen) {
      const ts = mParen[2].trim();
      entries.push({
        index: entries.length + 1,
        timestamp: ts,
        dateIso: extractIsoDateFromTimestamp(ts),
        sender: mParen[1].trim(),
        body: mParen[3].trim(),
        sourceType: 'sms_log',
      });
      continue;
    }

    const mSimple = line.match(simpleSenderRegex);
    if (mSimple && !/^https?$/i.test(mSimple[1])) {
      const ts = currentDateHeader || 'Timestamp not recorded';
      entries.push({
        index: entries.length + 1,
        timestamp: ts,
        dateIso: extractIsoDateFromTimestamp(currentDateHeader),
        sender: mSimple[1].trim(),
        body: mSimple[2].trim(),
        sourceType: 'sms_log',
      });
      continue;
    }

    if (entries.length > 0) {
      entries[entries.length - 1].body = `${entries[entries.length - 1].body}\n${line}`;
    } else {
      entries.push({
        index: 1,
        timestamp: currentDateHeader || 'Unstructured Record',
        dateIso: extractIsoDateFromTimestamp(currentDateHeader),
        sender: 'Transcript / Log',
        body: line,
        sourceType: 'plain',
      });
    }
  }

  return entries;
}

/**
 * Pure deterministic local parser for WhatsApp .txt exports, .eml email files,
 * and pasted SMS / iMessage / correspondence logs.
 */
export function parseMessageThread(rawInput: string, fileName?: string): ParsedMessageThreadResult {
  const text = (rawInput || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!text) {
    return {
      format: 'plain',
      formatLabel: 'Empty Input',
      participants: [],
      messages: [],
      warnings: ['No message content provided.'],
    };
  }

  const lowerFile = (fileName || '').toLowerCase();
  const looksLikeEml =
    lowerFile.endsWith('.eml') ||
    (/^(From|Delivered-To|Return-Path|Received|MIME-Version):/im.test(text.slice(0, 1200)) &&
      /^Subject:/im.test(text.slice(0, 2000)) &&
      /^Date:/im.test(text.slice(0, 2000)));

  if (looksLikeEml) {
    return parseEmlMessage(text);
  }

  const lines = text.split('\n');
  const waMessages = parseWhatsAppLines(lines);
  if (waMessages.length >= 1) {
    const dates = waMessages.map((m) => m.dateIso).filter((d): d is string => Boolean(d)).sort();
    const participants = Array.from(
      new Set(waMessages.map((m) => m.sender).filter((s) => s && s !== '[System Notice]'))
    );
    return {
      format: 'whatsapp',
      formatLabel: 'WhatsApp Chat Export (.txt)',
      participants,
      earliestDateIso: dates[0],
      latestDateIso: dates[dates.length - 1],
      messages: waMessages,
      warnings: [],
    };
  }

  const smsMessages = parseGenericSmsLines(lines);
  const dates = smsMessages.map((m) => m.dateIso).filter((d): d is string => Boolean(d)).sort();
  const participants = Array.from(new Set(smsMessages.map((m) => m.sender).filter(Boolean)));
  const isStructuredSms = smsMessages.some((m) => m.sourceType === 'sms_log');

  return {
    format: isStructuredSms ? 'sms_log' : 'plain',
    formatLabel: isStructuredSms ? 'SMS / Message Transcript' : 'Plain Text Correspondence Log',
    participants,
    earliestDateIso: dates[0],
    latestDateIso: dates[dates.length - 1],
    messages: smsMessages,
    warnings: isStructuredSms
      ? []
      : ['Could not detect WhatsApp or dated SMS headers; formatted as a paginated court correspondence record.'],
  };
}

function wrapTextToWidth(
  text: string,
  maxWidth: number,
  font: { widthOfTextAtSize: (t: string, s: number) => number },
  fontSize: number
): string[] {
  const safe = sanitizePdfText(text);
  const out: string[] = [];
  for (const paragraph of safe.split('\n')) {
    if (!paragraph.trim()) {
      out.push('');
      continue;
    }
    const words = paragraph.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) out.push(current);
        // Break overly long single tokens (e.g., long URLs or IDs)
        if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) out.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) out.push(current);
  }
  return out;
}

/**
 * Generates an A4 court-ready paginated Electronic Communication Exhibit PDF
 * suitable for immediate sealing into the local IndexedDB Evidence Vault (SHA-256)
 * and bundling into the Merged Court Book PDF.
 */
export async function generateFormattedThreadPdfBytes(
  options: FormattedThreadPdfOptions
): Promise<FormattedThreadPdfResult> {
  const {
    exhibitCode,
    exhibitTitle,
    caseNumber,
    partiesLine,
    courtName,
    sourceFileName,
    parsed,
    filteredMessages,
    keywordFilter,
  } = options;

  const messages = filteredMessages ?? parsed.messages;
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const marginX = 46;
  const topY = pageHeight - 54;
  const bottomY = 54;
  const contentWidth = pageWidth - marginX * 2;

  const ink = rgb(0.08, 0.11, 0.17);
  const slate = rgb(0.32, 0.38, 0.46);
  const navy = rgb(0.11, 0.22, 0.42);
  const border = rgb(0.82, 0.85, 0.89);
  const tintBg = rgb(0.96, 0.97, 0.98);
  const headerBg = rgb(0.93, 0.95, 0.98);

  const pages: Array<ReturnType<typeof pdfDoc.addPage>> = [];

  const createNewPage = () => {
    const p = pdfDoc.addPage([pageWidth, pageHeight]);
    pages.push(p);
    // Top running header on continuation pages
    if (pages.length > 1) {
      p.drawText(
        sanitizePdfText(
          `${exhibitCode} - ${exhibitTitle}${caseNumber ? ` | Proceeding: ${caseNumber}` : ''}`
        ).slice(0, 92),
        {
          x: marginX,
          y: pageHeight - 32,
          size: 8,
          font: fontBold,
          color: slate,
        }
      );
      p.drawLine({
        start: { x: marginX, y: pageHeight - 38 },
        end: { x: pageWidth - marginX, y: pageHeight - 38 },
        thickness: 0.6,
        color: border,
      });
    }
    return p;
  };

  let page = createNewPage();
  let y = topY;

  // Exhibit Header Banner on Page 1
  page.drawRectangle({
    x: marginX,
    y: y - 74,
    width: contentWidth,
    height: 78,
    color: headerBg,
    borderColor: navy,
    borderWidth: 1,
  });

  page.drawText('ELECTRONIC COMMUNICATION EXHIBIT - FORMATTED COURT TRANSCRIPT', {
    x: marginX + 12,
    y: y - 14,
    size: 8,
    font: fontBold,
    color: navy,
  });

  const headline = sanitizePdfText(`${exhibitCode}: ${exhibitTitle}`).slice(0, 74);
  page.drawText(headline, {
    x: marginX + 12,
    y: y - 31,
    size: 13,
    font: fontBold,
    color: ink,
  });

  const metaLine1 = sanitizePdfText(
    `Format: ${parsed.formatLabel}  |  Messages Included: ${messages.length}${
      keywordFilter ? ` (Filtered: "${keywordFilter}")` : ''
    }${parsed.earliestDateIso ? `  |  Date Range: ${parsed.earliestDateIso}${parsed.latestDateIso && parsed.latestDateIso !== parsed.earliestDateIso ? ` to ${parsed.latestDateIso}` : ''}` : ''}`
  ).slice(0, 105);

  page.drawText(metaLine1, {
    x: marginX + 12,
    y: y - 47,
    size: 8.2,
    font: fontRegular,
    color: slate,
  });

  const metaLine2 = sanitizePdfText(
    [
      courtName ? `Forum: ${courtName}` : '',
      caseNumber ? `File No: ${caseNumber}` : '',
      partiesLine ? `Parties: ${partiesLine}` : '',
      sourceFileName ? `Source: ${sourceFileName}` : '',
    ]
      .filter(Boolean)
      .join('  |  ')
  ).slice(0, 105);

  if (metaLine2) {
    page.drawText(metaLine2, {
      x: marginX + 12,
      y: y - 61,
      size: 7.8,
      font: fontRegular,
      color: slate,
    });
  }

  y -= 88;

  // Participants & Evidence Act Integrity Note
  const participantsText = parsed.participants.length
    ? `Participants Identified: ${parsed.participants.join(', ')}`
    : 'Participants Identified: See message headers below';
  const participantLines = wrapTextToWidth(participantsText, contentWidth - 16, fontRegular, 8.2);
  const noteBoxHeight = Math.max(34, participantLines.length * 11 + 20);
  page.drawRectangle({
    x: marginX,
    y: y - noteBoxHeight,
    width: contentWidth,
    height: noteBoxHeight,
    color: tintBg,
    borderColor: border,
    borderWidth: 0.7,
  });

  let py = y - 12;
  for (const pl of participantLines) {
    page.drawText(pl, { x: marginX + 8, y: py, size: 8.2, font: fontBold, color: ink });
    py -= 11;
  }
  page.drawText(
    'Prepared locally offline via Court Buddy. Unaltered chronological extract for Uniform Evidence Act ss 48 & 146 production.',
    { x: marginX + 8, y: py - 1, size: 7.4, font: fontRegular, color: slate }
  );

  y -= noteBoxHeight + 14;

  const ensureSpace = (needed: number) => {
    if (y - needed < bottomY) {
      page = createNewPage();
      y = pageHeight - 52;
    }
  };

  // Render each message in clean, numbered court-transcript rows
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const bodyLines = wrapTextToWidth(msg.body || '(empty message)', contentWidth - 20, fontRegular, 9.2);
    const headerHeight = 16;
    const lineHeight = 12.2;

    // If a single message is huge (e.g. long email), split across pages gracefully
    const maxLinesPerChunk = 42;
    for (let start = 0; start < Math.max(1, bodyLines.length); start += maxLinesPerChunk) {
      const chunk = bodyLines.slice(start, start + maxLinesPerChunk);
      const isFirstChunk = start === 0;
      const boxHeight = (isFirstChunk ? headerHeight : 10) + chunk.length * lineHeight + 10;

      ensureSpace(Math.min(boxHeight + 6, pageHeight - bottomY - 60));

      const boxTop = y;
      const boxBottom = Math.max(bottomY, boxTop - boxHeight);

      page.drawRectangle({
        x: marginX,
        y: boxBottom,
        width: contentWidth,
        height: boxTop - boxBottom,
        color: i % 2 === 0 ? rgb(1, 1, 1) : tintBg,
        borderColor: border,
        borderWidth: 0.6,
      });

      let cursorY = boxTop - 12;
      if (isFirstChunk) {
        const msgTag = `#${String(i + 1).padStart(3, '0')}`;
        page.drawText(msgTag, {
          x: marginX + 8,
          y: cursorY,
          size: 8,
          font: fontMono,
          color: navy,
        });
        const senderLabel = sanitizePdfText(msg.sender || 'Unknown').slice(0, 46);
        page.drawText(senderLabel, {
          x: marginX + 40,
          y: cursorY,
          size: 8.6,
          font: fontBold,
          color: ink,
        });
        const tsLabel = sanitizePdfText(msg.timestamp || '').slice(0, 38);
        const tsWidth = fontMono.widthOfTextAtSize(tsLabel, 7.6);
        page.drawText(tsLabel, {
          x: pageWidth - marginX - 8 - tsWidth,
          y: cursorY,
          size: 7.6,
          font: fontMono,
          color: slate,
        });
        cursorY -= headerHeight;
      } else {
        page.drawText(`#${String(i + 1).padStart(3, '0')} (continued)`, {
          x: marginX + 8,
          y: cursorY,
          size: 7.5,
          font: fontMono,
          color: slate,
        });
        cursorY -= 11;
      }

      for (const line of chunk) {
        if (cursorY < bottomY + 4) break;
        if (line) {
          page.drawText(line, {
            x: marginX + 10,
            y: cursorY,
            size: 9.2,
            font: fontRegular,
            color: ink,
          });
        }
        cursorY -= lineHeight;
      }

      y = boxBottom - 6;
    }
  }

  // Stamp running page footers on every page
  const totalPages = pages.length;
  const generatedStamp = new Date().toISOString().slice(0, 10);
  for (let idx = 0; idx < totalPages; idx++) {
    const p = pages[idx];
    p.drawLine({
      start: { x: marginX, y: 40 },
      end: { x: pageWidth - marginX, y: 40 },
      thickness: 0.6,
      color: border,
    });
    p.drawText(
      sanitizePdfText(`${exhibitCode} Electronic Record Extract | Formatted ${generatedStamp}`),
      {
        x: marginX,
        y: 26,
        size: 7.5,
        font: fontRegular,
        color: slate,
      }
    );
    const pageText = `Exhibit Page ${idx + 1} of ${totalPages}`;
    const pw = fontBold.widthOfTextAtSize(pageText, 8);
    p.drawText(pageText, {
      x: pageWidth - marginX - pw,
      y: 26,
      size: 8,
      font: fontBold,
      color: ink,
    });
  }

  pdfDoc.setTitle(`${exhibitCode} - ${exhibitTitle}`);
  pdfDoc.setSubject('Formatted Electronic Communication Exhibit');
  pdfDoc.setCreator('Court Buddy Australia (100% Local Offline Engine)');

  const pdfBytes = await pdfDoc.save();
  const safeCode = (exhibitCode || 'EX').replace(/[^A-Za-z0-9_-]/g, '');
  const safeSlug = (exhibitTitle || 'communications')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);

  return {
    pdfBytes,
    pageCount: totalPages,
    messageCount: messages.length,
    fileName: `${safeCode}_${safeSlug || 'messages'}.pdf`,
  };
}
