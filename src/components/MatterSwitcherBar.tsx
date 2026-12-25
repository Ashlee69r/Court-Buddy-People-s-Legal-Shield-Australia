import { useState } from 'react';
import { CopyPlus, FolderKanban, Lock, Plus, Trash2 } from 'lucide-react';
import { CaseProfile } from '../types/legal';
import { PWAInstallButton } from './PWAInstallButton';

export interface MatterSummaryOption {
  id: string;
  profile: CaseProfile;
  exhibitCount: number;
  paragraphCount: number;
  updatedAt: string;
}

interface MatterSwitcherBarProps {
  matters: MatterSummaryOption[];
  activeMatterId: string;
  onSelectMatter: (id: string) => void;
  onCreateBlankMatter: () => void;
  onDuplicateActiveMatter: () => void;
  onDeleteActiveMatter: () => void;
  onLockPrivacy?: () => void;
}

export function MatterSwitcherBar({
  matters,
  activeMatterId,
  onSelectMatter,
  onCreateBlankMatter,
  onDuplicateActiveMatter,
  onDeleteActiveMatter,
  onLockPrivacy,
}: MatterSwitcherBarProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const activeMatter = matters.find((m) => m.id === activeMatterId) ?? matters[0];
  const canDelete = matters.length > 1;

  return (
    <section
      aria-label="Local case file switcher"
      className="no-print mb-5 bg-white border border-slate-200 rounded-md px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
    >
      <div className="flex flex-wrap items-center gap-2.5 min-w-0 flex-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0">
          <FolderKanban className="w-3.5 h-3.5 text-blue-900" aria-hidden="true" />
          <span>Active Matter</span>
          <span className="font-mono text-slate-400 tabular-nums">({matters.length})</span>
        </span>

        <select
          aria-label="Select active court matter"
          value={activeMatterId}
          onChange={(e) => {
            setConfirmDelete(false);
            onSelectMatter(e.target.value);
          }}
          className="min-w-[220px] max-w-full sm:max-w-md flex-1 px-2.5 py-1.5 text-xs font-medium text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 cursor-pointer truncate"
        >
          {matters.map((matter, idx) => {
            const title = matter.profile.caseTitle.trim() || `Untitled Matter ${idx + 1}`;
            const filePart = matter.profile.fileNumber.trim()
              ? ` · ${matter.profile.fileNumber.trim()}`
              : '';
            return (
              <option key={matter.id} value={matter.id}>
                {matter.profile.jurisdiction} — {title}
                {filePart} ({matter.exhibitCount} ex · {matter.paragraphCount} ¶)
              </option>
            );
          })}
        </select>

        {activeMatter && (
          <span className="hidden xl:inline text-xs text-slate-500 truncate max-w-[220px]">
            {activeMatter.profile.courtTier.split('(')[0].trim()}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setConfirmDelete(false);
            onCreateBlankMatter();
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Matter</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setConfirmDelete(false);
            onDuplicateActiveMatter();
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
        >
          <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Duplicate</span>
        </button>

        {canDelete &&
          (confirmDelete ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onDeleteActiveMatter();
                }}
                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-md whitespace-nowrap cursor-pointer"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              title="Delete active matter file"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 bg-white border border-slate-300 hover:border-red-200 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          ))}

        {onLockPrivacy && (
          <button
            type="button"
            onClick={onLockPrivacy}
            title="Conceal screen instantly (Ctrl+Shift+L)"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md whitespace-nowrap cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
            <span>Quick Lock</span>
          </button>
        )}

        <PWAInstallButton />
      </div>
    </section>
  );
}
