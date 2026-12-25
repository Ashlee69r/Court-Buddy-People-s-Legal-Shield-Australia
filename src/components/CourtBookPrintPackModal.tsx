import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, FileText, Layers, Printer, X } from 'lucide-react';
import { formatAustralianDate, JURISDICTIONS } from '../data/australianLegalData';
import { CaseProfile, EvidenceExhibit } from '../types/legal';
import { listExhibitFileMeta } from '../utils/evidenceFileVault';
import { downloadCourtBookPackPdf } from '../utils/filingPdfs';
import {
  assembleAndDownloadMergedCourtBookPdf,
  MergedCourtBookResult,
} from '../utils/mergedCourtBookPdf';

interface CourtBookPrintPackModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: CaseProfile;
  exhibits: EvidenceExhibit[];
}

interface PaginatedItem extends EvidenceExhibit {
  startPage: number;
  endPage: number;
}

export function CourtBookPrintPackModal({
  isOpen,
  onClose,
  profile,
  exhibits,
}: CourtBookPrintPackModalProps) {
  const [includeCover, setIncludeCover] = useState(true);
  const [includeDividers, setIncludeDividers] = useState(true);
  const [includeCertificates, setIncludeCertificates] = useState(true);
  const [stampBatesFooter, setStampBatesFooter] = useState(true);
  const [copied, setCopied] = useState(false);
  const [attachedCount, setAttachedCount] = useState(0);
  const [merging, setMerging] = useState(false);
  const [mergeResult, setMergeResult] = useState<MergedCourtBookResult | null>(null);
  const [mergeError, setMergeError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMergeResult(null);
    setMergeError(null);
    void listExhibitFileMeta().then((metaMap) => {
      const count = exhibits.filter((ex) => Boolean(metaMap[ex.id])).length;
      setAttachedCount(count);
    });
  }, [isOpen, exhibits]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !merging) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, merging, onClose]);

  const handleAssembleMergedPdf = async () => {
    setMerging(true);
    setMergeError(null);
    setMergeResult(null);
    try {
      const res = await assembleAndDownloadMergedCourtBookPdf(profile, exhibits, {
        includeDividers,
        includeJpCertificates: includeCertificates,
        stampBatesFooter,
      });
      setMergeResult(res);
    } catch {
      setMergeError(
        'Could not merge one of the attached PDF files (it may be password-protected or corrupted). Try saving a clean copy and re-attaching.'
      );
    } finally {
      setMerging(false);
    }
  };

  const jur = JURISDICTIONS[profile.jurisdiction];

  const paginatedExhibits = useMemo<PaginatedItem[]>(() => {
    const sorted = [...exhibits].sort((a, b) => {
      const cmp = (a.date || '9999-99-99').localeCompare(b.date || '9999-99-99');
      return cmp !== 0 ? cmp : a.exhibitCode.localeCompare(b.exhibitCode);
    });
    let cursor = 1;
    return sorted.map((ex) => {
      const startPage = cursor;
      const endPage = cursor + Math.max(1, ex.pageCount) - 1;
      cursor = endPage + 1;
      return { ...ex, startPage, endPage };
    });
  }, [exhibits]);

  const totalPages = paginatedExhibits.reduce((sum, e) => sum + e.pageCount, 0);

  const plainPackText = useMemo(() => {
    const lines: string[] = [];
    const deponent = profile.litigantName.trim() || '[Full Name of Deponent]';
    const oathLower = profile.oathType.toLowerCase();
    const forum = profile.courtTier.split('(')[0].trim();

    if (includeCover) {
      lines.push(
        '================================================================================',
        `${jur.name.toUpperCase()} — ${forum.toUpperCase()}`,
        'COURT BOOK COVER SHEET & INDEX',
        '================================================================================',
        `File Number:        ${profile.fileNumber || 'Pending Allocation'}`,
        `Registry:           ${profile.registryLocation || jur.name}`,
        `Matter:             ${profile.caseTitle || 'Untitled Matter'}`,
        `Filing Party:       ${deponent} (${profile.litigantRole})`,
        `Opposing Party:     ${profile.opposingParty || '[Opposing Party]'}`,
        `Hearing Date:       ${profile.hearingDate ? formatAustralianDate(profile.hearingDate) : 'To be advised'}`,
        `Total Exhibits:     ${paginatedExhibits.length} | Consecutive Court Book Pages: 1–${Math.max(1, totalPages)}`,
        '',
        'INDEX OF EXHIBITS',
        '--------------------------------------------------------------------------------'
      );
      paginatedExhibits.forEach((ex) => {
        const range =
          ex.startPage === ex.endPage ? `p. ${ex.startPage}` : `pp. ${ex.startPage}–${ex.endPage}`;
        lines.push(
          `${ex.exhibitCode.padEnd(8)} | ${formatAustralianDate(ex.date).padEnd(14)} | ${range.padEnd(11)} | ${ex.title}`
        );
      });
      lines.push('', '\f');
    }

    if (includeDividers) {
      paginatedExhibits.forEach((ex) => {
        const range =
          ex.startPage === ex.endPage
            ? `Page ${ex.startPage}`
            : `Pages ${ex.startPage} to ${ex.endPage}`;
        lines.push(
          '================================================================================',
          `EXHIBIT DIVIDER TAB: ${ex.exhibitCode}`,
          '================================================================================',
          `Document Title:   ${ex.title}`,
          `Document Date:    ${formatAustralianDate(ex.date)}`,
          `Category:         ${ex.category}`,
          `Court Book Range: ${range} (${ex.pageCount} ${ex.pageCount === 1 ? 'page' : 'pages'})`,
          `Custody Status:   ${ex.admissibility}`,
          `Fact Proved:      ${ex.factProved}`,
          '',
          '\f'
        );
      });
    }

    if (includeCertificates) {
      paginatedExhibits.forEach((ex) => {
        const extraPages = Math.max(0, ex.pageCount - 1);
        const pagePhrase =
          extraPages === 0
            ? 'This page'
            : `This and the following ${extraPages} ${extraPages === 1 ? 'page' : 'pages'}`;
        lines.push(
          '--------------------------------------------------------------------------------',
          `ANNEXURE CERTIFICATE — MARKED "${ex.exhibitCode}"`,
          '--------------------------------------------------------------------------------',
          `Matter: ${profile.caseTitle || '[Matter Title]'} (${profile.fileNumber || '[File No.]'})`,
          `Forum:  ${forum} (${jur.code})`,
          '',
          `${pagePhrase} is the annexure marked "${ex.exhibitCode}" (${ex.title}, dated ${formatAustralianDate(
            ex.date
          )}) referred to in the ${oathLower} Affidavit of ${deponent}, ${oathLower} at ___________________________ in the State/Territory of ${jur.name} on ____ / ____ / 20____.`,
          '',
          'Before me:',
          '',
          '______________________________________________',
          'Signature of Authorised Witness (Justice of the Peace / Australian Legal Practitioner)',
          'Full Name: ___________________________________',
          'Qualification / JP Reg. No.: _________________',
          '',
          '\f'
        );
      });
    }

    return lines.join('\n').trim();
  }, [includeCover, includeDividers, includeCertificates, jur, profile, paginatedExhibits, totalPages]);

  if (!isOpen) return null;

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(plainPackText).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([plainPackText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `court-book-tabs-certificates-${(profile.fileNumber || 'matter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintWindow = () => {
    const deponent = profile.litigantName.trim() || '[Full Name of Deponent]';
    const oathLower = profile.oathType.toLowerCase();
    const forum = profile.courtTier.split('(')[0].trim();

    const esc = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const sheets: string[] = [];

    if (includeCover) {
      const indexRows = paginatedExhibits
        .map((ex) => {
          const range =
            ex.startPage === ex.endPage ? `p. ${ex.startPage}` : `pp. ${ex.startPage}–${ex.endPage}`;
          return `<tr>
            <td style="font-family:monospace;font-weight:700;">${esc(ex.exhibitCode)}</td>
            <td style="font-family:monospace;">${esc(formatAustralianDate(ex.date))}</td>
            <td>${esc(ex.title)}</td>
            <td style="font-family:monospace;text-align:right;">${esc(range)}</td>
          </tr>`;
        })
        .join('');

      sheets.push(`
        <section class="sheet">
          <p class="kicker">${esc(jur.name)} · ${esc(forum)}</p>
          <h1>COURT BOOK</h1>
          <p class="sub">File No. ${esc(profile.fileNumber || 'Pending Allocation')} · Registry: ${esc(profile.registryLocation || jur.name)}</p>
          <div class="meta-box">
            <div><strong>Matter:</strong> ${esc(profile.caseTitle || 'Untitled Matter')}</div>
            <div><strong>Filing Party:</strong> ${esc(deponent)} (${esc(profile.litigantRole)})</div>
            <div><strong>Opposing Party:</strong> ${esc(profile.opposingParty || '[Opposing Party]')}</div>
            <div><strong>Hearing Date:</strong> ${esc(profile.hearingDate ? formatAustralianDate(profile.hearingDate) : 'To be advised')}</div>
          </div>
          <h2>Index of Indexed Exhibits (${paginatedExhibits.length} Exhibits · ${totalPages} Pages)</h2>
          <table>
            <thead>
              <tr><th>Tab</th><th>Date</th><th>Document Description</th><th style="text-align:right;">Pages</th></tr>
            </thead>
            <tbody>${indexRows || '<tr><td colspan="4">No exhibits indexed yet.</td></tr>'}</tbody>
          </table>
        </section>
      `);
    }

    if (includeDividers) {
      paginatedExhibits.forEach((ex) => {
        const range =
          ex.startPage === ex.endPage ? `Page ${ex.startPage}` : `Pages ${ex.startPage}–${ex.endPage}`;
        sheets.push(`
          <section class="sheet divider-sheet">
            <p class="kicker">COURT BOOK EXHIBIT DIVIDER · ${esc(profile.fileNumber || jur.code)}</p>
            <div class="big-tab">${esc(ex.exhibitCode)}</div>
            <h2 style="font-size:22px;margin:12px 0 6px;">${esc(ex.title)}</h2>
            <p class="sub">${esc(formatAustralianDate(ex.date))} · ${esc(ex.category)} · ${esc(range)} (${ex.pageCount} pp.)</p>
            <p class="fact"><strong>Fact Proved:</strong> ${esc(ex.factProved)}</p>
            <p class="sub" style="margin-top:24px;">Custody / Admissibility: ${esc(ex.admissibility)}</p>
          </section>
        `);
      });
    }

    if (includeCertificates) {
      paginatedExhibits.forEach((ex) => {
        const extraPages = Math.max(0, ex.pageCount - 1);
        const pagePhrase =
          extraPages === 0
            ? 'This page'
            : `This and the following ${extraPages} ${extraPages === 1 ? 'page' : 'pages'}`;
        sheets.push(`
          <section class="sheet cert-sheet">
            <p class="kicker">ANNEXURE CERTIFICATE · ${esc(forum)} (${esc(jur.code)})</p>
            <h2 style="font-size:20px;margin:8px 0 18px;">Annexure Marked &ldquo;${esc(ex.exhibitCode)}&rdquo;</h2>
            <div class="meta-box">
              <div><strong>Matter:</strong> ${esc(profile.caseTitle || '[Matter Title]')} (${esc(profile.fileNumber || '[File No.]')})</div>
              <div><strong>Document:</strong> ${esc(ex.title)} (${esc(formatAustralianDate(ex.date))})</div>
            </div>
            <p class="cert-body">
              ${esc(pagePhrase)} is the annexure marked <strong>&ldquo;${esc(ex.exhibitCode)}&rdquo;</strong>
              referred to in the ${esc(oathLower)} Affidavit of <strong>${esc(deponent)}</strong>,
              ${esc(oathLower)} at _________________________________ in the State/Territory of ${esc(jur.name)}
              on _____ day of _______________________ 20____.
            </p>
            <div class="sig-block">
              <p><strong>Before me:</strong></p>
              <div class="sig-line"></div>
              <p>Signature of Authorised Witness (Justice of the Peace / Australian Legal Practitioner)</p>
              <p style="margin-top:16px;">Full Name: ______________________________________________________</p>
              <p style="margin-top:12px;">Qualification &amp; Registration / JP Number: ________________________</p>
            </div>
          </section>
        `);
      });
    }

    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Court Book Tabs & Certificates — ${esc(profile.fileNumber || 'Court Buddy')}</title>
<style>
  @page { size: A4; margin: 18mm; }
  body { font-family: Georgia, "Times New Roman", serif; color: #0f172a; margin: 0; }
  .sheet { page-break-after: always; padding: 8mm 0; }
  .sheet:last-child { page-break-after: auto; }
  .kicker { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #475569; margin: 0 0 8px; }
  h1 { font-size: 30px; margin: 0 0 6px; letter-spacing: 0.02em; }
  h2 { font-size: 15px; margin: 22px 0 10px; }
  .sub { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 12px; color: #475569; margin: 0 0 14px; }
  .meta-box { border: 1px solid #cbd5e1; padding: 14px 16px; margin: 16px 0; font-size: 13px; line-height: 1.7; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  th, td { border-bottom: 1px solid #cbd5e1; padding: 8px 6px; text-align: left; }
  th { background: #f8fafc; font-weight: 600; }
  .divider-sheet { text-align: center; padding-top: 55mm; }
  .big-tab { display: inline-block; font-family: monospace; font-size: 46px; font-weight: 700; border: 2px solid #0f172a; padding: 14px 36px; margin: 16px 0; }
  .fact { max-width: 520px; margin: 20px auto 0; font-size: 14px; line-height: 1.6; }
  .cert-body { font-size: 14px; line-height: 1.9; margin: 24px 0 36px; }
  .sig-block { margin-top: 32px; font-size: 13px; line-height: 1.8; }
  .sig-line { border-bottom: 1px solid #0f172a; width: 320px; height: 42px; margin-bottom: 6px; }
</style>
</head>
<body>${sheets.join('')}</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      window.setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        window.setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1200);
      }, 200);
    } else {
      document.body.removeChild(iframe);
    }
  };

  const sheetCount =
    (includeCover ? 1 : 0) +
    (includeDividers ? paginatedExhibits.length : 0) +
    (includeCertificates ? paginatedExhibits.length : 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="courtbook-print-title"
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-md max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 id="courtbook-print-title" className="text-lg font-semibold text-slate-900">
              Court Book Cover Sheet, Divider Tabs &amp; JP Annexure Certificates
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              Generates {sheetCount} A4 print {sheetCount === 1 ? 'sheet' : 'sheets'} formatted for{' '}
              {profile.courtTier.split('(')[0].trim()} ({jur.code}) · {paginatedExhibits.length}{' '}
              exhibits ({totalPages} pages).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Court Book print pack dialog"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeCover}
                onChange={(e) => setIncludeCover(e.target.checked)}
                className="rounded border-slate-300 text-blue-900"
              />
              <span>Court Book Cover &amp; Index (1 sheet)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeDividers}
                onChange={(e) => setIncludeDividers(e.target.checked)}
                className="rounded border-slate-300 text-blue-900"
              />
              <span>Exhibit Divider Tabs ({paginatedExhibits.length} sheets)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeCertificates}
                onChange={(e) => setIncludeCertificates(e.target.checked)}
                className="rounded border-slate-300 text-blue-900"
              />
              <span>JP / Solicitor Annexure Certificates ({paginatedExhibits.length} sheets)</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              disabled={sheetCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-md cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Text</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={sheetCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download (.txt)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadCourtBookPackPdf(profile, exhibits, {
                  includeCover,
                  includeDividers,
                  includeCertificates,
                })
              }
              disabled={sheetCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 hover:bg-blue-100 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download A4 PDF</span>
            </button>
            <button
              type="button"
              onClick={handlePrintWindow}
              disabled={sheetCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print A4 Sheets</span>
            </button>
          </div>
        </div>

        {/* Full Merged & Bates-Numbered PDF Court Book Assembler */}
        <div className="px-6 py-3.5 bg-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-900" aria-hidden="true" />
                <span>Full Merged &amp; Bates-Numbered Court Book PDF (Offline)</span>
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono tabular-nums text-slate-600">
                {attachedCount} of {exhibits.length} local Vault files ready to embed
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span>
                Combines Cover, hyperlinked TOC, clickable PDF sidebar bookmarks, dividers, and actual attached PDFs/photos into one e-Court compliant A4 file.
              </span>
              <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={stampBatesFooter}
                  onChange={(e) => setStampBatesFooter(e.target.checked)}
                  className="rounded border-slate-300 text-blue-900"
                />
                <span>Stamp continuous Bates page numbers</span>
              </label>
            </div>
            {mergeResult && (
              <div className="space-y-1">
                <p className="text-xs text-emerald-800 font-medium tabular-nums">
                  Downloaded {mergeResult.filename} ({mergeResult.totalPages} pages · {mergeResult.mergedFileCount} real files · {mergeResult.placeholderCount} insert sheets · {mergeResult.bookmarkCount} PDF bookmarks · {mergeResult.tocHyperlinkCount} TOC links).
                </p>
                {mergeResult.warnings.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded px-2.5 py-2 text-xs text-amber-900 space-y-1">
                    <p className="font-semibold">
                      {mergeResult.warnings.length}{' '}
                      {mergeResult.warnings.length === 1 ? 'file' : 'files'} could not be embedded and used a Placeholder Insert Sheet instead:
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                      {mergeResult.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {mergeError && (
              <p className="text-xs text-red-700 font-medium">{mergeError}</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleAssembleMergedPdf}
            disabled={merging || exhibits.length === 0}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{merging ? 'Merging PDFs…' : 'Assemble Merged Court Book (.pdf)'}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-slate-100/70">
          {sheetCount === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">
              Select at least one sheet type above to preview your Court Book pack.
            </p>
          ) : (
            <pre className="bg-white border border-slate-200 rounded-md p-5 text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed">
              {plainPackText}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
