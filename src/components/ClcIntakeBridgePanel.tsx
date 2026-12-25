import { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  ShieldCheck,
} from 'lucide-react';
import {
  InstitutionalBrandingProfile,
  loadInstitutionalBranding,
  saveInstitutionalBranding,
} from '../utils/clcBranding';
import {
  buildClassIntakePayload,
  buildPracticeManagementCsv,
  ClcIntakeBridgeInput,
  downloadClcIntakeDossierPdf,
} from '../utils/clcIntakeBridge';
import {
  saveTextToLocalFolderOrDownload,
  supportsDirectFolderSave,
} from '../utils/localFolderSync';

interface ClcIntakeBridgePanelProps {
  bridgeInput: Omit<ClcIntakeBridgeInput, 'centreName' | 'referralNotes'>;
}

export function ClcIntakeBridgePanel({ bridgeInput }: ClcIntakeBridgePanelProps) {
  const [branding, setBranding] = useState<InstitutionalBrandingProfile>(() =>
    loadInstitutionalBranding()
  );
  const [centreName, setCentreName] = useState(() => loadInstitutionalBranding().organisationName);
  const [referralNotes, setReferralNotes] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const canPickFolder = supportsDirectFolderSave();

  const handleBrandingChange = (patch: Partial<InstitutionalBrandingProfile>) => {
    const next = saveInstitutionalBranding({ ...branding, ...patch });
    setBranding(next);
    if (patch.organisationName !== undefined && !centreName.trim()) {
      setCentreName(next.organisationName);
    }
    setStatusMessage(
      next.enabled && next.organisationName
        ? `Institutional co-branding saved locally for ${next.organisationName} (stamps onto Duty Lawyer Cards & Intake Dossiers).`
        : 'Institutional kiosk co-branding preferences updated locally.'
    );
  };

  const fullInput: ClcIntakeBridgeInput = useMemo(
    () => ({
      ...bridgeInput,
      centreName:
        centreName.trim() ||
        (branding.enabled && branding.organisationName.trim()) ||
        'Community Legal Centre / Legal Aid Intake',
      referralNotes,
    }),
    [bridgeInput, centreName, referralNotes, branding]
  );

  const payload = useMemo(() => buildClassIntakePayload(fullInput), [fullInput]);
  const jsonString = useMemo(() => JSON.stringify(payload, null, 2), [payload]);
  const csvString = useMemo(() => buildPracticeManagementCsv(payload), [payload]);

  const safeSlug = (payload.matterSummary.caseTitle || 'matter')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);

  const handleDownloadJson = async () => {
    const res = await saveTextToLocalFolderOrDownload({
      content: jsonString,
      suggestedFileName: `class-clc-intake-${safeSlug || 'matter'}.json`,
      mimeType: 'application/json;charset=utf-8',
      description: 'CLASS / CLC Intake JSON',
      extension: '.json',
      preferPicker: false,
    });
    if (res.saved) {
      setStatusMessage('Downloaded CLASS / Actionstep structured JSON intake file.');
    }
  };

  const handleSaveJsonToFolder = async () => {
    const res = await saveTextToLocalFolderOrDownload({
      content: jsonString,
      suggestedFileName: `class-clc-intake-${safeSlug || 'matter'}.json`,
      mimeType: 'application/json;charset=utf-8',
      description: 'CLASS / CLC Intake JSON',
      extension: '.json',
      preferPicker: true,
    });
    if (res.cancelled) return;
    setStatusMessage(
      res.method === 'file-system-picker'
        ? `Saved ${res.fileName} directly to your chosen local / USB folder.`
        : `Downloaded ${res.fileName} to your device.`
    );
  };

  const handleDownloadCsv = async () => {
    const res = await saveTextToLocalFolderOrDownload({
      content: csvString,
      suggestedFileName: `actionstep-clio-intake-${safeSlug || 'matter'}.csv`,
      mimeType: 'text/csv;charset=utf-8',
      description: 'Actionstep / Clio CSV',
      extension: '.csv',
      preferPicker: false,
    });
    if (res.saved) {
      setStatusMessage('Downloaded Actionstep / Clio practice-management CSV import row.');
    }
  };

  const handleDownloadDossierPdf = () => {
    downloadClcIntakeDossierPdf(fullInput);
    setStatusMessage('Downloaded A4 CLC / Legal Aid Triage Intake Dossier PDF.');
  };

  const handleCopyJson = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(jsonString).catch(() => {});
    }
    setCopiedJson(true);
    window.setTimeout(() => setCopiedJson(false), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="bg-slate-900 text-white border border-slate-800 rounded-md p-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Building2 className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
            <span>CLC &amp; Legal Aid Practice Management Intake Bridge</span>
          </h3>
          <span className="text-[11px] font-mono text-slate-300">
            CLASS · Actionstep · Clio · LEAP Ready
          </span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Package your entire matter into structured institutional handover formats so Community
          Legal Centres (CLCs), Legal Aid intake officers, university legal clinics, or unbundled
          solicitors can run immediate conflict checks and triage your file in minutes — 100%
          locally generated.
        </p>
      </div>

      {statusMessage && (
        <p
          role="status"
          className="text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2.5 flex items-center gap-2"
        >
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </p>
      )}

      {/* Optional Receiving Organisation & Triage Notes */}
      <div className="bg-white border border-slate-200 rounded-md p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label
              htmlFor="clc-centre-name"
              className="block text-xs font-medium text-slate-700"
            >
              Receiving CLC / Legal Aid Office / Law Firm (optional)
            </label>
            <input
              id="clc-centre-name"
              type="text"
              value={centreName}
              onChange={(e) => setCentreName(e.target.value)}
              placeholder="e.g., Redfern Legal Centre / Legal Aid NSW Duty Desk"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="clc-referral-notes"
              className="block text-xs font-medium text-slate-700"
            >
              Specific Triage Questions or Urgency Context (optional)
            </label>
            <input
              id="clc-referral-notes"
              type="text"
              value={referralNotes}
              onChange={(e) => setReferralNotes(e.target.value)}
              placeholder="e.g., Seeking 30-min advice on affidavit admissibility before Friday"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>
        </div>

        {/* Optional Institutional Co-Branding & Kiosk Profile (Stored 100% Locally) */}
        <details className="border-t border-slate-200 pt-3">
          <summary className="text-xs font-semibold text-slate-800 cursor-pointer select-none flex items-center justify-between">
            <span>
              Institutional Co-Branding &amp; Kiosk Profile (CLCs, Clinics &amp; Legal Aid Duty Desks)
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              {branding.enabled && branding.organisationName
                ? `Active · ${branding.organisationName}`
                : 'Optional'}
            </span>
          </summary>
          <div className="mt-3 space-y-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={branding.enabled}
                onChange={(e) => handleBrandingChange({ enabled: e.target.checked })}
                className="rounded border-slate-300 text-blue-900"
              />
              <span>
                Stamp organisation header onto 1-Page Duty Lawyer Mention Cards &amp; CLC Dossiers
              </span>
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label htmlFor="clc-brand-org" className="block text-[11px] font-medium text-slate-600">
                  Centre / Clinic Name
                </label>
                <input
                  id="clc-brand-org"
                  type="text"
                  value={branding.organisationName}
                  onChange={(e) => handleBrandingChange({ organisationName: e.target.value })}
                  placeholder="e.g., Fitzroy Legal Service"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="clc-brand-phone" className="block text-[11px] font-medium text-slate-600">
                  Duty Desk Phone
                </label>
                <input
                  id="clc-brand-phone"
                  type="text"
                  value={branding.dutyDeskPhone}
                  onChange={(e) => handleBrandingChange({ dutyDeskPhone: e.target.value })}
                  placeholder="e.g., (03) 9419 3744"
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="clc-brand-room" className="block text-[11px] font-medium text-slate-600">
                  Kiosk / Court Room Label
                </label>
                <input
                  id="clc-brand-room"
                  type="text"
                  value={branding.kioskLocationLabel}
                  onChange={(e) => handleBrandingChange({ kioskLocationLabel: e.target.value })}
                  placeholder="e.g., Duty Desk Room 2B"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900"
                />
              </div>
            </div>
            {canPickFolder && (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleSaveJsonToFolder()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save CLASS JSON Directly to USB / Local Folder</span>
                </button>
              </div>
            )}
          </div>
        </details>
      </div>

      {/* Live Conflict Check & Triage Preview */}
      <div className="bg-white border border-slate-200 rounded-md p-4 space-y-3">
        <p className="font-mono text-[11px] font-semibold text-blue-900 uppercase">
          Live Conflict-Check &amp; Triage Snapshot
        </p>
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
            <dt className="text-[11px] text-slate-500">Client / Party</dt>
            <dd className="font-semibold text-slate-900 mt-0.5">
              {payload.conflictCheck.clientFullName || 'Not entered'}
            </dd>
          </div>
          <div className="p-2.5 bg-amber-50/70 border border-amber-200 rounded">
            <dt className="text-[11px] text-amber-900">Opposing Party (Conflict Screen)</dt>
            <dd className="font-semibold text-amber-950 mt-0.5">
              {payload.conflictCheck.opposingPartyFullName || 'Not entered'}
            </dd>
          </div>
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
            <dt className="text-[11px] text-slate-500">Quantum / Exhibits / Flags</dt>
            <dd className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
              ${payload.quantumAud.grandTotal.toLocaleString('en-AU', { minimumFractionDigits: 2 })} ·{' '}
              {payload.evidenceAndReadiness.exhibitCount} ex
              {payload.urgencyAndRiskFlags.s102naCrossExamCheckRequired ? ' · s102NA' : ''}
            </dd>
          </div>
        </dl>
      </div>

      {/* 3 Institutional Export Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-blue-900" aria-hidden="true" />
              <span>CLC Triage Dossier (.pdf)</span>
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Printable A4 intake sheet with immediate Conflict-Check box, limitation urgency,
              quantum breakdown, and indexed exhibit list.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadDossierPdf}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download Intake Dossier</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
              <FileJson className="w-4 h-4 text-blue-900" aria-hidden="true" />
              <span>CLASS Structured JSON (.json)</span>
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Machine-readable schema (`court-buddy-au-clc-intake-v1`) designed for CLCs Australia
              CLASS intake pipelines and custom webhooks.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download JSON</span>
            </button>
            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors cursor-pointer"
              title="Copy structured JSON"
            >
              {copiedJson ? (
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-blue-900" aria-hidden="true" />
              <span>Actionstep / Clio CSV (.csv)</span>
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              RFC 4180 escaped CSV matter intake row ready for Actionstep, Clio, LEAP, or legal aid
              intake spreadsheets.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download Practice CSV</span>
          </button>
        </div>
      </div>

      <details className="bg-white border border-slate-200 rounded-md p-3.5">
        <summary className="text-xs font-semibold text-slate-700 cursor-pointer select-none">
          Preview CLASS / Practice Management JSON Payload
        </summary>
        <pre className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded text-[11px] font-mono text-slate-800 overflow-x-auto max-h-64">
          {jsonString}
        </pre>
      </details>
    </div>
  );
}
