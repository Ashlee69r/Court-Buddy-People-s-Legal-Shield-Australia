import { FormEvent, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Plus, Trash2 } from 'lucide-react';
import { formatAustralianDate } from '../data/australianLegalData';
import { WitnessContactLogEntry, WitnessContactMethod } from '../types/legal';

interface WitnessContactLogProps {
  witnessId: string;
  witnessName: string;
  entries: WitnessContactLogEntry[];
  onAddEntry: (entry: Omit<WitnessContactLogEntry, 'id'>) => void;
  onDeleteEntry: (entryId: string) => void;
}

const CONTACT_METHODS: WitnessContactMethod[] = [
  'Phone Call',
  'Email',
  'SMS / Text',
  'Registered Post',
  'In Person',
  'Subpoena / Summons Served',
];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function WitnessContactLog({
  witnessId,
  witnessName,
  entries,
  onAddEntry,
  onDeleteEntry,
}: WitnessContactLogProps) {
  const [expanded, setExpanded] = useState(false);
  const [date, setDate] = useState(getTodayIso);
  const [method, setMethod] = useState<WitnessContactMethod>('Phone Call');
  const [summary, setSummary] = useState('');

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => b.date.localeCompare(a.date)),
    [entries]
  );

  const latestEntry = sortedEntries[0];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!date) return;

    onAddEntry({
      date,
      method,
      summary: summary.trim(),
    });
    setSummary('');
    setDate(getTodayIso());
  };

  return (
    <div className="border border-slate-200 rounded-md bg-white">
      {/* Compact Outreach Header Bar */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-600 tabular-nums">
          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-slate-800">
            Contact Log ({sortedEntries.length})
          </span>
          {latestEntry ? (
            <>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>
                Last outreach:{' '}
                <span className="font-mono text-slate-800">
                  {formatAustralianDate(latestEntry.date)}
                </span>{' '}
                via <span className="font-medium text-slate-700">{latestEntry.method}</span>
              </span>
            </>
          ) : (
            <>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-slate-500">No outreach logged yet</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls={`contact-log-panel-${witnessId}`}
          className="no-print inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:text-blue-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>
            {expanded
              ? 'Hide Log'
              : sortedEntries.length > 0
                ? 'View / Log Contact'
                : 'Log Contact'}
          </span>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Expandable Body (also prints existing entries cleanly even when collapsed) */}
      <div
        id={`contact-log-panel-${witnessId}`}
        className={
          expanded
            ? 'border-t border-slate-200 px-4 py-3.5 space-y-3.5 bg-slate-50/50'
            : sortedEntries.length > 0
              ? 'hidden print:block border-t border-slate-200 px-4 py-3 space-y-2'
              : 'hidden'
        }
      >
        {/* Inline Add Contact Form */}
        <form
          onSubmit={handleSubmit}
          className="no-print grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
        >
          <div className="sm:col-span-3">
            <label
              htmlFor={`clog-date-${witnessId}`}
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Date
            </label>
            <input
              id={`clog-date-${witnessId}`}
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor={`clog-method-${witnessId}`}
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Method
            </label>
            <select
              id={`clog-method-${witnessId}`}
              value={method}
              onChange={(e) => setMethod(e.target.value as WitnessContactMethod)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            >
              {CONTACT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor={`clog-summary-${witnessId}`}
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Outcome or Note (optional)
            </label>
            <input
              id={`clog-summary-${witnessId}`}
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="e.g. Confirmed hearing date; left voicemail"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Log</span>
            </button>
          </div>
        </form>

        {/* Chronological Contact History */}
        {sortedEntries.length === 0 ? (
          <p className="text-xs text-slate-500">
            No outreach recorded for {witnessName} yet. Log phone calls, emails, text messages, or
            formal service attempts above to keep a clear communication record.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 border-t border-slate-200 pt-1">
            {sortedEntries.map((entry) => (
              <li
                key={entry.id}
                className="py-2 flex items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
                    <span className="font-mono font-medium text-slate-900">
                      {formatAustralianDate(entry.date)}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-semibold text-blue-900">{entry.method}</span>
                  </p>
                  {entry.summary && (
                    <p className="text-slate-600 leading-relaxed">{entry.summary}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteEntry(entry.id)}
                  aria-label={`Remove ${entry.method} log entry on ${formatAustralianDate(entry.date)}`}
                  className="no-print p-1 text-slate-400 hover:text-red-700 rounded transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
