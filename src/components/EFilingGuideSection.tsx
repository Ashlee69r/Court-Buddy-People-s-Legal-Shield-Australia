import { useState } from 'react';
import { CheckSquare, Globe, Square } from 'lucide-react';
import { JURISDICTIONS } from '../data/australianLegalData';
import { EFILING_PORTAL_GUIDES } from '../data/australianLegalReference';
import { CaseProfile, JurisdictionCode } from '../types/legal';

interface EFilingGuideSectionProps {
  profile: CaseProfile;
}

export function EFilingGuideSection({ profile }: EFilingGuideSectionProps) {
  const [selectedJur, setSelectedJur] = useState<JurisdictionCode>(profile.jurisdiction);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  const guide = EFILING_PORTAL_GUIDES[selectedJur];
  const jurInfo = JURISDICTIONS[selectedJur];

  const toggleCheck = (key: string) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Australian E-Filing Portals, Formatting Specs &amp; Indicative Fee Bands
          </h2>
          <p className="text-xs text-slate-500">
            Registry upload specifications, file-size limits, PDF naming conventions, and indicative
            court/tribunal filing fees across all 9 Australian jurisdictions.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="efiling-jur" className="text-xs font-semibold text-slate-600">
            Jurisdiction:
          </label>
          <select
            id="efiling-jur"
            value={selectedJur}
            onChange={(e) => setSelectedJur(e.target.value as JurisdictionCode)}
            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-900"
          >
            {Object.values(JURISDICTIONS).map((j) => (
              <option key={j.code} value={j.code}>
                {j.code} — {j.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Official Portals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {guide.primaryPortals.map((portal) => (
          <div
            key={portal.name}
            className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-1.5"
          >
            <p className="text-sm font-semibold text-slate-900 inline-flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
              <span>{portal.name}</span>
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">{portal.scope}</p>
            <p className="text-xs font-mono text-blue-900 pt-1">{portal.urlDisplay}</p>
          </div>
        ))}
      </div>

      {/* Technical Formatting & PDF Upload Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-md overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
            <h3 className="text-xs font-semibold text-slate-800">
              {jurInfo.name} Document &amp; PDF Formatting Standards
            </h3>
          </div>
          <dl className="divide-y divide-slate-200 text-xs">
            <div className="px-4 py-3 grid grid-cols-12 gap-2">
              <dt className="col-span-4 font-semibold text-slate-600">Paper Size</dt>
              <dd className="col-span-8 text-slate-900">{guide.documentSpecs.paperSize}</dd>
            </div>
            <div className="px-4 py-3 grid grid-cols-12 gap-2">
              <dt className="col-span-4 font-semibold text-slate-600">Margins</dt>
              <dd className="col-span-8 text-slate-900">{guide.documentSpecs.margins}</dd>
            </div>
            <div className="px-4 py-3 grid grid-cols-12 gap-2">
              <dt className="col-span-4 font-semibold text-slate-600">Typography</dt>
              <dd className="col-span-8 text-slate-900 leading-relaxed">
                {guide.documentSpecs.typography}
              </dd>
            </div>
            <div className="px-4 py-3 grid grid-cols-12 gap-2">
              <dt className="col-span-4 font-semibold text-slate-600">PDF Upload Cap</dt>
              <dd className="col-span-8 text-slate-900">{guide.documentSpecs.maxPdfUpload}</dd>
            </div>
            <div className="px-4 py-3 grid grid-cols-12 gap-2">
              <dt className="col-span-4 font-semibold text-slate-600">Recommended File Name</dt>
              <dd className="col-span-8 font-mono text-[11px] text-blue-900 break-all">
                {guide.documentSpecs.namingRule}
              </dd>
            </div>
          </dl>
        </div>

        {/* Indicative Filing Fees */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
              <h3 className="text-xs font-semibold text-slate-800">
                Indicative Filing Fee Bands (Verify Current Gazetted Schedule)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-600">
                    <th className="py-2.5 px-4 font-semibold">Application Tier</th>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Standard</th>
                    <th className="py-2.5 px-4 font-semibold">Concession / Waiver</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {guide.indicativeFeeBands.map((band) => (
                    <tr key={band.tier}>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{band.tier}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800 whitespace-nowrap">
                        {band.standardFee}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{band.concessionFee}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pre-Upload Checklist */}
          <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-800">
              {selectedJur} Pre-Lodgement Verification
            </h3>
            <ul className="space-y-2">
              {guide.registryChecklist.map((step, idx) => {
                const key = `${selectedJur}-${idx}`;
                const checked = Boolean(checkedSteps[key]);
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => toggleCheck(key)}
                      className="flex items-start gap-2.5 text-left text-xs text-slate-700 hover:text-slate-900 cursor-pointer"
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-blue-900 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <span className={checked ? 'line-through text-slate-400' : 'leading-relaxed'}>
                        {step}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Fee disclaimer: Australian court and tribunal filing fees are indexed annually (typically 1
        July). Always confirm the current fee schedule on the official registry website before
        lodging, and use the <strong>Fee Waiver Prep</strong> tab if you hold a concession card or
        experience financial hardship.
      </p>
    </div>
  );
}
