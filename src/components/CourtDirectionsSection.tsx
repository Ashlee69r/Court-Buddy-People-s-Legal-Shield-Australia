import { FormEvent, useMemo, useState } from 'react';
import { Calendar, Check, Plus, Trash2 } from 'lucide-react';
import { formatAustralianDate } from '../data/australianLegalData';
import {
  CaseProfile,
  CourtDirectionEntry,
  CourtDirectionParty,
  CourtDirectionStatus,
  LimitationCheckState,
  PostHearingRecord,
  SubpoenaRecord,
} from '../types/legal';
import { downloadCourtDatesIcs } from '../utils/calendarExport';

interface CourtDirectionsSectionProps {
  profile: CaseProfile;
  subpoenas: SubpoenaRecord[];
  limitationState: LimitationCheckState;
  postHearing: PostHearingRecord;
  directions: CourtDirectionEntry[];
  onAddDirection: (entry: Omit<CourtDirectionEntry, 'id'>) => void;
  onUpdateDirection: (id: string, patch: Partial<Omit<CourtDirectionEntry, 'id'>>) => void;
  onDeleteDirection: (id: string) => void;
}

const PARTIES: CourtDirectionParty[] = ['Applicant', 'Respondent', 'Joint', 'Third Party'];
const STATUSES: CourtDirectionStatus[] = ['Pending', 'Completed', 'Overdue / Breach'];

export function CourtDirectionsSection({
  profile,
  subpoenas,
  limitationState,
  postHearing,
  directions,
  onAddDirection,
  onUpdateDirection,
  onDeleteDirection,
}: CourtDirectionsSectionProps) {
  const [orderNumber, setOrderNumber] = useState('');
  const [madeDate, setMadeDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('4:00 PM');
  const [party, setParty] = useState<CourtDirectionParty>('Applicant');
  const [orderText, setOrderText] = useState('');
  const [complianceNote, setComplianceNote] = useState('');
  const [icsNotice, setIcsNotice] = useState<string | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  const sortedDirections = useMemo(
    () =>
      [...directions].sort((a, b) =>
        (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99')
      ),
    [directions]
  );

  const overdueCount = useMemo(
    () =>
      directions.filter(
        (d) =>
          d.status === 'Overdue / Breach' ||
          (d.status === 'Pending' && d.dueDate && d.dueDate < todayIso)
      ).length,
    [directions, todayIso]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!orderText.trim() || !dueDate) return;
    onAddDirection({
      orderNumber: orderNumber.trim() || `Order ${directions.length + 1}`,
      madeDate: madeDate || todayIso,
      dueDate,
      dueTime: dueTime.trim() || '4:00 PM',
      party,
      orderText: orderText.trim(),
      status: 'Pending',
      complianceNote: complianceNote.trim(),
    });
    setOrderNumber('');
    setDueDate('');
    setOrderText('');
    setComplianceNote('');
  };

  const handleExportIcs = () => {
    const count = downloadCourtDatesIcs(profile, subpoenas, {
      limitationState,
      postHearing,
      courtDirections: directions,
    });
    setIcsNotice(
      count > 0
        ? `Exported ${count} court dates & directions to .ics calendar file.`
        : 'Add at least one direction due date or hearing date to export a calendar.'
    );
    window.setTimeout(() => setIcsNotice(null), 3500);
  };

  const handleLoadStandardTimetable = () => {
    const shiftIso = (baseIso: string, deltaDays: number): string => {
      const [y, m, d] = baseIso.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
      return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
        dt.getUTCDate()
      ).padStart(2, '0')}`;
    };
    const anchor =
      profile.hearingDate && /^\d{4}-\d{2}-\d{2}$/.test(profile.hearingDate)
        ? profile.hearingDate
        : shiftIso(todayIso, 35);
    const startNum = directions.length;
    const preset: Array<Omit<CourtDirectionEntry, 'id'>> = [
      {
        orderNumber: `Order ${startNum + 1}`,
        madeDate: todayIso,
        dueDate: shiftIso(anchor, -28),
        dueTime: '4:00 PM',
        party: 'Applicant',
        orderText:
          'Applicant to file and serve all affidavits, witness statements, and paginated documentary evidence relied upon.',
        status: 'Pending',
        complianceNote: 'Retain registry upload receipt and email service proof.',
      },
      {
        orderNumber: `Order ${startNum + 2}`,
        madeDate: todayIso,
        dueDate: shiftIso(anchor, -14),
        dueTime: '4:00 PM',
        party: 'Respondent',
        orderText:
          'Respondent to file and serve all responding affidavits, statements, and documentary evidence in reply.',
        status: 'Pending',
        complianceNote: 'Log any opposing contradictions immediately upon receipt.',
      },
      {
        orderNumber: `Order ${startNum + 3}`,
        madeDate: todayIso,
        dueDate: shiftIso(anchor, -7),
        dueTime: '4:00 PM',
        party: 'Applicant',
        orderText:
          'Applicant to file and serve any evidence strictly in reply together with a paginated Court Book and Outline of Submissions.',
        status: 'Pending',
        complianceNote: 'Confirm 3 physical copies ready for Hearing Day.',
      },
    ];
    for (const item of preset) {
      onAddDirection(item);
    }
    setIcsNotice('Added standard 3-step Australian pre-hearing timetable anchored to your hearing date.');
    window.setTimeout(() => setIcsNotice(null), 3500);
  };

  return (
    <section
      id="court-directions-timetable"
      aria-labelledby="court-directions-heading"
      className="bg-white border border-slate-200 rounded-md p-6 space-y-6"
    >
      <div className="border-b border-slate-200 pb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500">
            Case Management Orders · Synced to Mission Briefing, Chronology &amp; Calendar
          </p>
          <h2 id="court-directions-heading" className="text-lg font-semibold text-slate-900">
            Court Directions &amp; Orders Timetable
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Record exact procedural orders made at directions hearings (filing cut-offs, reply evidence, joint Court Book deadlines). Missing a direction can lead to evidence exclusion—export everything to your phone calendar in one click.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleLoadStandardTimetable}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Load Standard Timetable</span>
          </button>
          <button
            type="button"
            onClick={handleExportIcs}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Timetable (.ics)</span>
          </button>
        </div>
      </div>

      {icsNotice && (
        <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2">
          {icsNotice}
        </p>
      )}

      {overdueCount > 0 && (
        <div className="bg-red-50/70 border border-red-200 rounded-md px-4 py-3 text-xs text-red-900">
          <strong>{overdueCount} Court Direction {overdueCount === 1 ? 'is' : 'are'} overdue or breached.</strong>{' '}
          If your own deadline has passed, apply immediately for an Extension of Time in the <strong>Interlocutory</strong> tab; if the opposing party defaulted, note the breach for the Bench.
        </div>
      )}

      {/* Add Direction Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50/70 border border-slate-200 rounded-md p-4 space-y-3.5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label htmlFor="dir-num" className="block text-xs font-semibold text-slate-700 mb-1">
              Order #
            </label>
            <input
              id="dir-num"
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder={`Order ${directions.length + 1}`}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label htmlFor="dir-party" className="block text-xs font-semibold text-slate-700 mb-1">
              Responsible Party
            </label>
            <select
              id="dir-party"
              value={party}
              onChange={(e) => setParty(e.target.value as CourtDirectionParty)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            >
              {PARTIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="dir-made" className="block text-xs font-semibold text-slate-700 mb-1">
              Order Made On
            </label>
            <input
              id="dir-made"
              type="date"
              value={madeDate}
              onChange={(e) => setMadeDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label htmlFor="dir-due" className="block text-xs font-semibold text-slate-700 mb-1">
              Due Date
            </label>
            <input
              id="dir-due"
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label htmlFor="dir-time" className="block text-xs font-semibold text-slate-700 mb-1">
              Cut-Off Time
            </label>
            <input
              id="dir-time"
              type="text"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              placeholder="4:00 PM"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label htmlFor="dir-text" className="block text-xs font-semibold text-slate-700 mb-1">
              Exact Court / Tribunal Direction Text
            </label>
            <input
              id="dir-text"
              type="text"
              required
              value={orderText}
              onChange={(e) => setOrderText(e.target.value)}
              placeholder="e.g. Applicant to file and serve all affidavits, witness statements, and paginated bundle."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label htmlFor="dir-note" className="block text-xs font-semibold text-slate-700 mb-1">
              Compliance Proof / Portal Receipt Note (optional)
            </label>
            <input
              id="dir-note"
              type="text"
              value={complianceNote}
              onChange={(e) => setComplianceNote(e.target.value)}
              placeholder="e.g. Uploaded via NSW Online Registry Ref #99102"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Court Direction</span>
          </button>
        </div>
      </form>

      {/* Directions List */}
      {sortedDirections.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-200 rounded-md">
          No court directions logged yet. Enter the Magistrate or Tribunal Member’s timetable orders above to track compliance and sync deadlines automatically.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {sortedDirections.map((dir) => {
            const isPastDue = dir.status === 'Pending' && dir.dueDate && dir.dueDate < todayIso;
            return (
              <li
                key={dir.id}
                className={`border rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                  dir.status === 'Completed'
                    ? 'bg-emerald-50/30 border-emerald-200'
                    : isPastDue || dir.status === 'Overdue / Breach'
                      ? 'bg-red-50/50 border-red-200'
                      : 'bg-white border-slate-200'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-blue-900">{dir.orderNumber}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-semibold text-slate-900">{dir.party}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono tabular-nums text-slate-700">
                      Due {formatAustralianDate(dir.dueDate)} by {dir.dueTime}
                    </span>
                    {isPastDue && (
                      <>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-semibold text-red-700">Past Due</span>
                      </>
                    )}
                  </div>
                  <p className="text-slate-800 leading-relaxed">{dir.orderText}</p>
                  {dir.complianceNote && (
                    <p className="text-slate-500">Compliance note: {dir.complianceNote}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label={`Status for ${dir.orderNumber}`}
                    value={dir.status}
                    onChange={(e) =>
                      onUpdateDirection(dir.id, {
                        status: e.target.value as CourtDirectionStatus,
                      })
                    }
                    className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md font-medium"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {dir.status !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() => onUpdateDirection(dir.id, { status: 'Completed' })}
                      title="Mark completed"
                      className="p-1.5 text-emerald-700 hover:bg-emerald-50 border border-emerald-200 rounded cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteDirection(dir.id)}
                    aria-label="Delete direction"
                    className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
