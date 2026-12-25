import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Sparkles,
  Upload,
} from 'lucide-react';
import { JURISDICTIONS } from '../data/australianLegalData';
import {
  CaseProfile,
  ClaimCalculationSettings,
  ClaimLineItem,
  EvidenceExhibit,
} from '../types/legal';
import {
  applyValuesToOfficialPdf,
  generateFillableCourtFormPdf,
  inspectAndSuggestOfficialPdfFields,
  OFFICIAL_COURT_FORM_TEMPLATES,
  OfficialFormTemplateId,
  PdfInspectionResult,
} from '../utils/officialCourtForms';

interface OfficialFormsSectionProps {
  profile: CaseProfile;
  claimItems: ClaimLineItem[];
  claimSettings: ClaimCalculationSettings;
  exhibits: EvidenceExhibit[];
}

function triggerBytesDownload(bytes: Uint8Array, fileName: string) {
  const safeCopy = new Uint8Array(bytes.byteLength);
  safeCopy.set(bytes);
  const blob = new Blob([safeCopy], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function OfficialFormsSection({
  profile,
  claimItems,
  claimSettings,
  exhibits,
}: OfficialFormsSectionProps) {
  const [mode, setMode] = useState<'templates' | 'upload'>('templates');
  const [generatingId, setGeneratingId] = useState<OfficialFormTemplateId | null>(null);
  const [downloadedId, setDownloadedId] = useState<OfficialFormTemplateId | null>(null);
  const [templateError, setTemplateError] = useState<string | null>(null);

  // Uploaded Official Government PDF Auto-Fill state
  const [uploadedBytes, setUploadedBytes] = useState<Uint8Array | null>(null);
  const [inspection, setInspection] = useState<PdfInspectionResult | null>(null);
  const [fieldEdits, setFieldEdits] = useState<Record<string, string>>({});
  const [flattenOutput, setFlattenOutput] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [isFilling, setIsFilling] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const jur = JURISDICTIONS[profile.jurisdiction];

  const sortedTemplates = useMemo(() => {
    return [...OFFICIAL_COURT_FORM_TEMPLATES].sort((a, b) => {
      const aMatch = a.recommendedJurisdictions.includes(profile.jurisdiction) ? 0 : 1;
      const bMatch = b.recommendedJurisdictions.includes(profile.jurisdiction) ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [profile.jurisdiction]);

  const handleGenerateTemplate = async (templateId: OfficialFormTemplateId) => {
    setTemplateError(null);
    setGeneratingId(templateId);
    try {
      const result = await generateFillableCourtFormPdf(
        templateId,
        profile,
        claimItems,
        claimSettings,
        exhibits
      );
      triggerBytesDownload(result.bytes, result.fileName);
      setDownloadedId(templateId);
      window.setTimeout(() => {
        setDownloadedId((curr) => (curr === templateId ? null : curr));
      }, 2500);
    } catch {
      setTemplateError('Unable to generate the fillable AcroForm PDF. Please verify your case fields and try again.');
    } finally {
      setGeneratingId(null);
    }
  };

  const handleUploadGovernmentPdf = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadStatus(null);

    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const result = await inspectAndSuggestOfficialPdfFields(
        bytes,
        file.name,
        profile,
        claimItems,
        claimSettings,
        exhibits
      );
      setUploadedBytes(bytes);
      setInspection(result);

      const initialEdits: Record<string, string> = {};
      for (const f of result.fields) {
        initialEdits[f.name] = f.suggestedValue;
      }
      setFieldEdits(initialEdits);

      if (result.fields.length === 0) {
        setUploadStatus(
          `Loaded "${file.name}" (${result.pageCount} pages), but this PDF has no interactive AcroForm fields (it may be a flat scanned PDF or XFA form).`
        );
      } else {
        setUploadStatus(
          `Inspected "${file.name}" (${result.pageCount} pages): found ${result.fields.length} form fields and auto-matched ${result.autoMatchedCount} from your active matter.`
        );
      }
    } catch {
      setUploadError(
        'Could not parse this PDF file. Ensure it is a valid, non-password-protected AcroForm PDF downloaded from an Australian court or tribunal.'
      );
      setUploadedBytes(null);
      setInspection(null);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExportFilledOfficialPdf = async () => {
    if (!uploadedBytes || !inspection) return;
    setIsFilling(true);
    setUploadError(null);
    try {
      const filledBytes = await applyValuesToOfficialPdf(uploadedBytes, fieldEdits, flattenOutput);
      const baseName = inspection.fileName.replace(/\.pdf$/i, '');
      triggerBytesDownload(filledBytes, `${baseName}-autofilled.pdf`);
      setUploadStatus(
        `Exported "${baseName}-autofilled.pdf" (${flattenOutput ? 'flattened read-only' : 'editable AcroForm'}).`
      );
    } catch {
      setUploadError('Failed to write values into this PDF form. Try unchecking Flatten or checking field formats.');
    } finally {
      setIsFilling(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            100% Local PDF Form Engine (ISO 32000-1 AcroForm) · {jur.code}
          </p>
          <h3 className="text-lg font-semibold text-slate-900">
            Official Court Form Auto-Fill &amp; Editable AcroForm Builder
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
            Generate editable A4 Australian court &amp; tribunal AcroForm PDFs pre-populated from your
            active matter, or upload any official blank fillable government PDF (NCAT, VCAT, QCAT,
            Local Court, FCFCOA, Fair Work) to auto-populate matching fields locally on your device.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Court form auto-fill modes"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'templates'}
            onClick={() => setMode('templates')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'templates'
                ? 'bg-white text-blue-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pre-Built AcroForms (6)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'upload'}
            onClick={() => setMode('upload')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'upload'
                ? 'bg-white text-blue-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Auto-Fill Official Blank PDF
          </button>
        </div>
      </div>

      {mode === 'templates' ? (
        <div className="space-y-4">
          {templateError && (
            <p
              role="alert"
              className="text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{templateError}</span>
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedTemplates.map((tpl) => {
              const isRecommended = tpl.recommendedJurisdictions.includes(profile.jurisdiction);
              const isGenerating = generatingId === tpl.id;
              const isDone = downloadedId === tpl.id;

              return (
                <article
                  key={tpl.id}
                  className={`border rounded-md p-4 flex flex-col justify-between gap-3.5 ${
                    isRecommended
                      ? 'bg-blue-50/40 border-blue-200'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileSpreadsheet className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
                        <span className="font-mono text-[11px] font-semibold text-blue-900">
                          {tpl.code}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-mono px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                          isRecommended
                            ? 'bg-blue-900 text-white border-blue-900'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {isRecommended ? `Recommended (${jur.code})` : tpl.recommendedJurisdictions.join('/')}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">{tpl.title}</h4>
                      <p className="text-[11px] font-medium text-slate-500 mt-0.5">{tpl.forumLabel}</p>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{tpl.description}</p>
                    <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                      <strong className="text-slate-700">Filing Note:</strong> {tpl.filingNote}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                    <span className="text-[11px] font-mono text-slate-500">
                      Editable PDF · 16 fields
                    </span>
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => void handleGenerateTemplate(tpl.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isDone ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                          <span>Downloaded Form</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isGenerating ? 'Building Form...' : 'Download Fillable PDF'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-md p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-900" aria-hidden="true" />
                  <span>Upload Any Official Blank Government Fillable PDF</span>
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Download the latest official blank form directly from your court or tribunal
                  website (NCAT, VCAT, QCAT, NSW UCPR, FCFCOA, Fair Work) and drop it here. Court
                  Buddy reads its AcroForm field names locally and auto-fills matching party, case,
                  date, quantum, and orders fields — nothing is ever uploaded.
                </p>
              </div>

              <div className="shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleUploadGovernmentPdf}
                  className="hidden"
                  id="official-pdf-upload-input"
                />
                <label
                  htmlFor="official-pdf-upload-input"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Select Official Blank PDF</span>
                </label>
              </div>
            </div>

            {uploadError && (
              <p
                role="alert"
                className="text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5 flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{uploadError}</span>
              </p>
            )}

            {uploadStatus && (
              <p
                role="status"
                className="text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2.5 flex items-center gap-2"
              >
                <FileCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{uploadStatus}</span>
              </p>
            )}
          </div>

          {inspection && inspection.fields.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-blue-900" aria-hidden="true" />
                    <span>
                      {inspection.fileName} · {inspection.fields.length} fields (
                      {inspection.autoMatchedCount} auto-matched)
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Review or edit any value below before exporting the populated PDF.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={flattenOutput}
                      onChange={(e) => setFlattenOutput(e.target.checked)}
                      className="rounded border-slate-300 text-blue-900 focus:ring-blue-900"
                    />
                    <span>Flatten (lock fields for e-Filing)</span>
                  </label>

                  <button
                    type="button"
                    disabled={isFilling}
                    onClick={() => void handleExportFilledOfficialPdf()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 disabled:opacity-60 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isFilling ? 'Writing PDF...' : 'Download Auto-Filled PDF'}</span>
                  </button>
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto divide-y divide-slate-200">
                {inspection.fields.map((f) => (
                  <div
                    key={f.name}
                    className="px-4 py-2.5 grid grid-cols-1 md:grid-cols-12 gap-2 items-center"
                  >
                    <div className="md:col-span-5 min-w-0">
                      <p className="text-xs font-mono font-medium text-slate-900 truncate" title={f.name}>
                        {f.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Type: {f.kind}
                        {f.matchedSource ? (
                          <span className="text-emerald-700 font-medium">
                            {' '}
                            · Matched: {f.matchedSource}
                          </span>
                        ) : null}
                      </p>
                    </div>
                    <div className="md:col-span-7">
                      {f.kind === 'checkbox' ? (
                        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={fieldEdits[f.name] === 'true'}
                            onChange={(e) =>
                              setFieldEdits((prev) => ({
                                ...prev,
                                [f.name]: e.target.checked ? 'true' : 'false',
                              }))
                            }
                            className="rounded border-slate-300 text-blue-900"
                          />
                          <span>Checked</span>
                        </label>
                      ) : f.options && f.options.length > 0 ? (
                        <select
                          value={fieldEdits[f.name] ?? ''}
                          onChange={(e) =>
                            setFieldEdits((prev) => ({ ...prev, [f.name]: e.target.value }))
                          }
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                        >
                          <option value="">-- Leave unselected --</option>
                          {f.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={fieldEdits[f.name] ?? ''}
                          onChange={(e) =>
                            setFieldEdits((prev) => ({ ...prev, [f.name]: e.target.value }))
                          }
                          placeholder="Enter field value..."
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
