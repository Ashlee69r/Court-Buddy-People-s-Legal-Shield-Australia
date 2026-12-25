import { useState } from 'react';
import { ArrowRight, Calendar, Check, Clock, Download } from 'lucide-react';
import { formatAustralianDate } from '../data/australianLegalData';
import {
  CaseProfile,
  ChecklistItem,
  LimitationCheckState,
  PostHearingRecord,
  SubpoenaRecord,
  WorkspaceTab,
} from '../types/legal';
import {
  collectCourtCalendarEvents,
  downloadCourtDatesIcs,
} from '../utils/calendarExport';
import {
  computeChecklistPriorities,
  getPriorityTextClass,
} from '../utils/hearingPriority';

interface HearingCountdownWidgetProps {
  profile: CaseProfile;
  checklist: ChecklistItem[];
  subpoenas?: SubpoenaRecord[];
  limitationState?: LimitationCheckState;
  postHearing?: PostHearingRecord;
  onUpdateHearingDate: (nextIsoDate: string) => void;
  onToggleChecklist: (id: string) => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

function formatFullAustralianWeekday(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return '';
  const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dateObj.getTime())) return '';
  return dateObj.toLocaleDateString('en-AU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function HearingCountdownWidget({
  profile,
  checklist,
  subpoenas = [],
  limitationState,
  postHearing,
  onUpdateHearingDate,
  onToggleChecklist,
  onNavigate,
}: HearingCountdownWidgetProps) {
  const [icsExported, setIcsExported] = useState(false);
  const summary = computeChecklistPriorities(checklist, profile.hearingDate);
  const { daysRemaining } = summary;
  const calendarEventCount = collectCourtCalendarEvents(profile, subpoenas, {
    limitationState,
    postHearing,
  }).length;

  const handleExportIcs = () => {
    const count = downloadCourtDatesIcs(profile, subpoenas, {
      limitationState,
      postHearing,
    });
    if (count > 0) {
      setIcsExported(true);
      window.setTimeout(() => setIcsExported(false), 2000);
    }
  };

  const countdownAccent =
    daysRemaining === null
      ? 'text-slate-900'
      : daysRemaining <= 7
        ? 'text-red-700'
        : daysRemaining <= 14
          ? 'text-amber-800'
          : 'text-blue-900';

  const phaseBannerTone =
    daysRemaining === null
      ? 'border-slate-200 bg-slate-50 text-slate-700'
      : daysRemaining <= 7
        ? 'border-red-200 bg-red-50/70 text-red-900'
        : daysRemaining <= 14
          ? 'border-amber-200 bg-amber-50/70 text-amber-950'
          : 'border-slate-200 bg-slate-50 text-slate-700';

  const incompleteItems = summary.items.filter((entry) => entry.priority !== 'Completed');
  const completedItems = summary.items.filter((entry) => entry.priority === 'Completed');

  const fullWeekdayDate = formatFullAustralianWeekday(profile.hearingDate);

  // Determine which milestone window is currently active along the 3-stage countdown bar
  const activeMilestoneIndex =
    daysRemaining === null
      ? -1
      : daysRemaining <= 7
        ? 2
        : daysRemaining <= 21
          ? 1
          : 0;

  return (
    <section
      aria-labelledby="hearing-countdown-heading"
      className="bg-white border border-slate-200 rounded-md overflow-hidden print-avoid-break"
    >
      {/* Top Bar */}
      <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2
            id="hearing-countdown-heading"
            className="text-lg font-semibold text-slate-900 flex items-center gap-2"
          >
            <Clock className="w-4 h-4 text-blue-900 shrink-0" aria-hidden="true" />
            <span>Countdown to Hearing &amp; Dynamic Task Priority</span>
          </h2>
          <p className="text-xs text-slate-500">
            Enter your listed court or tribunal date to track remaining days and automatically
            escalate your preparation checklist priorities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs tabular-nums shrink-0">
          {summary.criticalCount > 0 && (
            <span className="text-red-700 font-semibold">
              {summary.criticalCount} Critical
            </span>
          )}
          {summary.highCount > 0 && (
            <span className="text-amber-800 font-semibold">
              {summary.highCount} High
            </span>
          )}
          <span className="text-slate-600">
            {summary.completedCount}/{checklist.length} Done
          </span>
          {calendarEventCount > 0 && (
            <button
              type="button"
              onClick={handleExportIcs}
              title="Download RFC 5545 calendar file (.ics) with reminders for hearing, filing, subpoena, limitation, and appeal deadlines"
              className="no-print inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-blue-900 bg-white hover:bg-blue-50 border border-slate-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {icsExported ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Exported (.ics)</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export Dates ({calendarEventCount})</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Main 2-Column Split: Countdown Control (5 cols) + Prioritised Checklist (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 print-stack">
        {/* Left: Countdown Clock & Court Date Input */}
        <div className="lg:col-span-5 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            {/* Direct Court Date Control */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="briefing-hearing-date"
                  className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>Listed Court / Tribunal Date</span>
                </label>
                {profile.hearingDate && (
                  <button
                    type="button"
                    onClick={() => onUpdateHearingDate('')}
                    className="no-print text-[11px] text-slate-500 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                  >
                    Clear date
                  </button>
                )}
              </div>
              <input
                id="briefing-hearing-date"
                type="date"
                value={profile.hearingDate}
                onChange={(e) => onUpdateHearingDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
              />
              {profile.filingDeadline && (
                <p className="text-[11px] text-slate-500 tabular-nums">
                  Evidence filing &amp; service deadline:{' '}
                  <span className="font-mono text-slate-700">
                    {formatAustralianDate(profile.filingDeadline)}
                  </span>
                </p>
              )}
            </div>

            {/* Large Tabular Countdown Display */}
            <div className="py-2 space-y-1">
              {daysRemaining === null ? (
                <>
                  <p className="font-mono text-3xl sm:text-4xl font-semibold text-slate-400 tabular-nums">
                    -- days
                  </p>
                  <p className="text-xs text-slate-500">
                    No court date entered yet. Pick a date above to activate priority escalation.
                  </p>
                </>
              ) : daysRemaining < 0 ? (
                <>
                  <p className="font-mono text-3xl sm:text-4xl font-semibold text-slate-700 tabular-nums">
                    {Math.abs(daysRemaining)}{' '}
                    <span className="font-sans text-base font-medium text-slate-500">
                      {Math.abs(daysRemaining) === 1 ? 'day elapsed' : 'days elapsed'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600">{fullWeekdayDate}</p>
                </>
              ) : daysRemaining === 0 ? (
                <>
                  <p className="font-mono text-3xl sm:text-4xl font-semibold text-red-700 tabular-nums">
                    Hearing Today
                  </p>
                  <p className="text-xs text-slate-700 font-medium">{fullWeekdayDate}</p>
                </>
              ) : (
                <>
                  <p className={`font-mono text-4xl sm:text-5xl font-semibold tabular-nums tracking-tight ${countdownAccent}`}>
                    {daysRemaining}{' '}
                    <span className="font-sans text-base font-medium text-slate-500 tracking-normal">
                      {daysRemaining === 1 ? 'day remaining' : 'days remaining'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600">{fullWeekdayDate}</p>
                </>
              )}
            </div>

            {/* Phase Guidance Note */}
            <div className={`rounded-md border px-4 py-3 space-y-1 text-xs ${phaseBannerTone}`}>
              <p className="font-semibold">{summary.phaseLabel}</p>
              <p className="leading-relaxed opacity-90">{summary.phaseGuidance}</p>
            </div>
          </div>

          {/* 3-Stage Preparation Window Strip */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <p className="text-[11px] font-medium text-slate-500">Preparation Escalation Window</p>
            <div className="grid grid-cols-3 gap-1.5 text-[11px] tabular-nums">
              {[
                { label: '22+ days', sub: 'Filing & Service' },
                { label: '8–21 days', sub: 'Evidence & Book' },
                { label: '0–7 days', sub: 'Hearing Finalise' },
              ].map((step, idx) => {
                const isActive = activeMilestoneIndex === idx;
                return (
                  <div
                    key={step.label}
                    className={`px-2.5 py-2 rounded border ${
                      isActive
                        ? idx === 2
                          ? 'bg-red-50 border-red-300 text-red-900 font-semibold'
                          : idx === 1
                            ? 'bg-amber-50 border-amber-300 text-amber-950 font-semibold'
                            : 'bg-blue-50 border-blue-200 text-blue-950 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <span className="block font-mono">{step.label}</span>
                    <span className="block truncate font-sans font-normal text-[10px]">
                      {step.sub}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Dynamically Prioritised Readiness Checklist */}
        <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Prioritised Readiness Checklist
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                Sorted automatically by court date urgency
              </span>
            </div>

            {checklist.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-md">
                No procedural tasks recorded. Add steps in Case Intake to track hearing readiness.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {incompleteItems.map(({ item, priority, rationale }) => (
                  <li key={item.id} className="py-3 flex items-start justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onToggleChecklist(item.id)}
                      className="flex items-start gap-3 text-left flex-1 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 rounded"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-0.5 w-4 h-4 rounded-xs border border-slate-300 bg-white group-hover:border-blue-900 flex items-center justify-center shrink-0 transition-colors"
                      />
                      <span className="space-y-0.5 min-w-0">
                        <span className="block text-sm font-medium text-slate-900 leading-snug">
                          {item.label}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {item.stage} · {rationale}
                        </span>
                      </span>
                    </button>

                    <span
                      className={`font-mono text-[11px] uppercase tracking-wide whitespace-nowrap shrink-0 pt-0.5 ${getPriorityTextClass(
                        priority
                      )}`}
                    >
                      {priority}
                    </span>
                  </li>
                ))}

                {completedItems.length > 0 &&
                  completedItems.map(({ item }) => (
                    <li key={item.id} className="py-2.5 flex items-start justify-between gap-4 bg-slate-50/40">
                      <button
                        type="button"
                        onClick={() => onToggleChecklist(item.id)}
                        className="flex items-start gap-3 text-left flex-1 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 rounded"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-0.5 w-4 h-4 rounded-xs border border-blue-900 bg-blue-900 text-white flex items-center justify-center shrink-0"
                        >
                          <Check className="w-3 h-3" />
                        </span>
                        <span className="space-y-0.5 min-w-0">
                          <span className="block text-xs font-medium text-slate-400 line-through">
                            {item.label}
                          </span>
                          <span className="block text-[11px] text-slate-400">{item.stage}</span>
                        </span>
                      </button>
                      <span className="font-mono text-[11px] uppercase tracking-wide text-emerald-700 whitespace-nowrap shrink-0">
                        Done
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1 no-print">
            <span className="text-slate-500">
              {incompleteItems.length === 0 && checklist.length > 0
                ? 'All procedural readiness tasks completed.'
                : `${incompleteItems.length} remaining ${
                    incompleteItems.length === 1 ? 'task' : 'tasks'
                  } synced with Case Intake`}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('intake')}
              className="inline-flex items-center gap-1 font-semibold text-blue-900 hover:text-blue-950 cursor-pointer"
            >
              <span>Add or edit tasks in Case Intake</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
