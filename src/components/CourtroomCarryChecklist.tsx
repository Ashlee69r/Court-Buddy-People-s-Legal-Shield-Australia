import { Briefcase, Check, RotateCcw } from 'lucide-react';
import { COURTROOM_CARRY_ITEMS } from '../data/australianLegalData';

interface CourtroomCarryChecklistProps {
  checkedIds: string[];
  onToggleItem: (id: string) => void;
  onResetAll: () => void;
}

export function CourtroomCarryChecklist({
  checkedIds,
  onToggleItem,
  onResetAll,
}: CourtroomCarryChecklistProps) {
  const checkedSet = new Set(checkedIds);
  const packedCount = COURTROOM_CARRY_ITEMS.filter((item) => checkedSet.has(item.id)).length;
  const totalCount = COURTROOM_CARRY_ITEMS.length;
  const allPacked = packedCount === totalCount;

  return (
    <section
      aria-labelledby="carry-checklist-heading"
      className="bg-white border border-slate-200 rounded-md p-6 space-y-5 print-section-break"
    >
      {/* Header */}
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2
            id="carry-checklist-heading"
            className="text-xl font-semibold text-slate-900 flex items-center gap-2"
          >
            <Briefcase className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
            <span>Hearing-Day Carry Checklist</span>
          </h2>
          <p className="text-xs text-slate-500">
            Seven essential items to pack the evening before your appearance so you enter the
            Australian courtroom composed, compliant, and ready at the Bar Table.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
          <span
            className={
              allPacked ? 'font-semibold text-emerald-800' : 'font-medium text-slate-700'
            }
          >
            {packedCount} of {totalCount} items packed
          </span>
          {packedCount > 0 && (
            <button
              type="button"
              onClick={onResetAll}
              className="no-print inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Checklist Items */}
      <ul className="divide-y divide-slate-200">
        {COURTROOM_CARRY_ITEMS.map((item, idx) => {
          const isChecked = checkedSet.has(item.id);
          return (
            <li key={item.id} className="py-3.5 first:pt-0 last:pb-0 print-avoid-break">
              <button
                type="button"
                onClick={() => onToggleItem(item.id)}
                aria-pressed={isChecked}
                className="w-full flex items-start gap-3.5 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 rounded"
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                    isChecked
                      ? 'bg-blue-900 border-blue-900 text-white'
                      : 'bg-white border-slate-300 group-hover:border-slate-500'
                  }`}
                >
                  {isChecked && <Check className="w-3.5 h-3.5" />}
                </span>

                <span className="flex-1 min-w-0 space-y-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span
                      className={`text-sm font-semibold ${
                        isChecked ? 'text-slate-400 line-through' : 'text-slate-900'
                      }`}
                    >
                      <span className="font-mono text-xs text-blue-900 mr-2 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      {item.label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {item.category}
                    </span>
                  </span>
                  <span
                    className={`block text-xs leading-relaxed ${
                      isChecked ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    {item.detail}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Quiet Packing Footer Note */}
      <p className="text-xs text-slate-500 pt-3 border-t border-slate-100 leading-relaxed">
        Security tip: Remove metal items, scissors, or pocket tools from your briefcase before
        arriving, as all Australian courthouses and major tribunal registries operate airport-style
        bag screening at the foyer entrance.
      </p>
    </section>
  );
}
