import { useEffect, useState } from 'react';
import { ArrowRight, Calendar, CalendarPlus, Check, Clock, Scale } from 'lucide-react';
import { formatAustralianDate, JURISDICTIONS } from '../data/australianLegalData';
import { CaseIntakeOpsTab, CaseProfile, WorkspaceTab } from '../types/legal';
import { downloadCourtDatesIcs } from '../utils/calendarExport';

interface HearingCountdownBannerProps {
  profile: CaseProfile;
  onUpdateHearingDate: (nextIsoDate: string) => void;
  onNavigate: (tab: WorkspaceTab, opsTab?: CaseIntakeOpsTab) => void;
  onOpenDutyLawyerCard?: () => void;
}

interface CountdownParts {
  status: 'unscheduled' | 'upcoming' | 'today_started' | 'elapsed';
  days: number;
  hours: number;
  minutes: number;
  formattedDate: string;
}

const SITTING_TIME_STORAGE_KEY = 'court_buddy_sitting_time_v1';
const DEFAULT_SITTING_TIME = '09:30';

function readStoredSittingTime(): string {
  try {
    const raw = window.localStorage.getItem(SITTING_TIME_STORAGE_KEY);
    if (raw && /^\d{2}:\d{2}$/.test(raw)) return raw;
  } catch {
    // Ignore storage access issues
  }
  return DEFAULT_SITTING_TIME;
}

function formatTwelveHourTime(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  if (Number.isNaN(hRaw) || Number.isNaN(mRaw)) return '09:30 AM';
  const suffix = hRaw >= 12 ? 'PM' : 'AM';
  const hour12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${String(hour12).padStart(2, '0')}:${String(mRaw).padStart(2, '0')} ${suffix}`;
}

/**
 * Parses an ISO date (YYYY-MM-DD) and sitting time (HH:MM) in local time.
 * Defaults to 09:30 AM—the standard morning call-over across Australian courts & tribunals.
 */
function parseHearingSittingTimestamp(isoDate: string, sittingTime: string): Date | null {
  if (!isoDate) return null;
  const parts = isoDate.split('-');
  if (parts.length !== 3) return null;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return null;
  const [hh, mm] = sittingTime.split(':').map(Number);
  const hour = Number.isNaN(hh) ? 9 : hh;
  const minute = Number.isNaN(mm) ? 30 : mm;
  const dt = new Date(year, month - 1, day, hour, minute, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function formatFullAustralianDate(dateObj: Date): string {
  return dateObj.toLocaleDateString('en-AU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function computeCountdown(isoDate: string, sittingTime: string, nowMs: number): CountdownParts {
  const target = parseHearingSittingTimestamp(isoDate, sittingTime);
  if (!target) {
    return {
      status: 'unscheduled',
      days: 0,
      hours: 0,
      minutes: 0,
      formattedDate: '',
    };
  }

  const diffMs = target.getTime() - nowMs;
  const formattedDate = formatFullAustralianDate(target);

  if (diffMs > 0) {
    const totalMinutes = Math.floor(diffMs / 60_000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;
    return {
      status: 'upcoming',
      days,
      hours,
      minutes,
      formattedDate,
    };
  }

  const nowDate = new Date(nowMs);
  const isSameCalendarDay =
    nowDate.getFullYear() === target.getFullYear() &&
    nowDate.getMonth() === target.getMonth() &&
    nowDate.getDate() === target.getDate();

  if (isSameCalendarDay) {
    return {
      status: 'today_started',
      days: 0,
      hours: 0,
      minutes: 0,
      formattedDate,
    };
  }

  const elapsedMinutes = Math.floor(Math.abs(diffMs) / 60_000);
  return {
    status: 'elapsed',
    days: Math.floor(elapsedMinutes / (60 * 24)),
    hours: Math.floor((elapsedMinutes % (60 * 24)) / 60),
    minutes: elapsedMinutes % 60,
    formattedDate,
  };
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export function HearingCountdownBanner({
  profile,
  onUpdateHearingDate,
  onNavigate,
  onOpenDutyLawyerCard,
}: HearingCountdownBannerProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [sittingTime, setSittingTime] = useState<string>(() => readStoredSittingTime());
  const [editingDate, setEditingDate] = useState(false);
  const [exportedIcs, setExportedIcs] = useState(false);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timerId);
  }, []);

  const handleChangeSittingTime = (nextTime: string) => {
    const safe = /^\d{2}:\d{2}$/.test(nextTime) ? nextTime : DEFAULT_SITTING_TIME;
    setSittingTime(safe);
    try {
      window.localStorage.setItem(SITTING_TIME_STORAGE_KEY, safe);
    } catch {
      // Ignore storage quota / privacy mode issues
    }
  };

  const countdown = computeCountdown(profile.hearingDate, sittingTime, nowMs);
  const jur = JURISDICTIONS[profile.jurisdiction];
  const shortCourtName = profile.courtTier.split('(')[0].trim();
  const displaySittingTime = formatTwelveHourTime(sittingTime);

  const urgencyMeta = (() => {
    if (countdown.status === 'unscheduled') {
      return {
        label: 'No Hearing Date Scheduled',
        toneClass: 'text-slate-300',
      };
    }
    if (countdown.status === 'today_started') {
      return {
        label: `Hearing Day · ${displaySittingTime} Sitting Commenced`,
        toneClass: 'text-red-300',
      };
    }
    if (countdown.status === 'elapsed') {
      return {
        label: 'Scheduled Date Elapsed',
        toneClass: 'text-slate-300',
      };
    }
    if (countdown.days <= 3) {
      return {
        label: 'Urgent · Final 72 Hours Before Sitting',
        toneClass: 'text-red-300',
      };
    }
    if (countdown.days <= 7) {
      return {
        label: 'Urgent · Final Week Before Hearing',
        toneClass: 'text-red-300',
      };
    }
    if (countdown.days <= 21) {
      return {
        label: 'Approaching · Evidence & Filing Window',
        toneClass: 'text-amber-300',
      };
    }
    return {
      label: 'Scheduled · Preparation On Track',
      toneClass: 'text-emerald-300',
    };
  })();

  const metricUnits = [
    {
      label: countdown.days === 1 ? 'Day' : 'Days',
      value: countdown.status === 'unscheduled' ? '--' : String(countdown.days).padStart(2, '0'),
    },
    {
      label: countdown.hours === 1 ? 'Hour' : 'Hours',
      value: countdown.status === 'unscheduled' ? '--' : padTwo(countdown.hours),
    },
    {
      label: countdown.minutes === 1 ? 'Minute' : 'Minutes',
      value: countdown.status === 'unscheduled' ? '--' : padTwo(countdown.minutes),
    },
  ];

  return (
    <section
      aria-labelledby="live-hearing-countdown-heading"
      className="bg-slate-900 text-white border border-slate-800 rounded-md overflow-hidden print-avoid-break"
    >
      <div className="px-6 py-5 sm:px-7 sm:py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Matter Context & Hearing Status */}
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-medium text-white">
              <Clock className="w-3.5 h-3.5 text-slate-300 shrink-0" aria-hidden="true" />
              <span id="live-hearing-countdown-heading">Scheduled Hearing Countdown</span>
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className={`font-semibold ${urgencyMeta.toneClass}`}>{urgencyMeta.label}</span>
          </div>

          <p className="text-base sm:text-lg font-semibold text-white tracking-tight truncate">
            {countdown.status === 'unscheduled'
              ? 'Enter your listed court or tribunal date to start the live countdown'
              : `${countdown.formattedDate} · ${displaySittingTime} Sitting`}
          </p>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300 tabular-nums">
            <span>
              {jur.code} · {shortCourtName}
            </span>
            {profile.registryLocation && (
              <>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span>{profile.registryLocation}</span>
              </>
            )}
            {profile.filingDeadline && (
              <>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span>Filing deadline: {formatAustralianDate(profile.filingDeadline)}</span>
              </>
            )}
          </div>
        </div>

        {/* Right: Prominent Live Days / Hours / Minutes Counter + Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 lg:gap-6 shrink-0">
          <div
            role="timer"
            aria-live="off"
            aria-label={
              countdown.status === 'unscheduled'
                ? 'No hearing date scheduled'
                : countdown.status === 'elapsed'
                  ? `${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes elapsed since hearing`
                  : `${countdown.days} days, ${countdown.hours} hours, ${countdown.minutes} minutes until scheduled hearing`
            }
            className="grid grid-cols-3 divide-x divide-slate-700/80 border border-slate-700/80 bg-slate-950/60 rounded-md"
          >
            {metricUnits.map((unit) => (
              <div
                key={unit.label}
                className="px-4 py-2.5 sm:px-5 sm:py-3 text-center min-w-[5.25rem]"
              >
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums leading-none tracking-tight">
                  {unit.value}
                </p>
                <p className="text-[11px] font-medium text-slate-300 mt-1.5">
                  {countdown.status === 'elapsed' ? `${unit.label} ago` : unit.label}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 no-print">
            {editingDate || countdown.status === 'unscheduled' ? (
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="banner-hearing-date-input" className="sr-only">
                  Scheduled hearing date
                </label>
                <input
                  id="banner-hearing-date-input"
                  type="date"
                  value={profile.hearingDate}
                  onChange={(e) => onUpdateHearingDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-mono tabular-nums bg-slate-800 border border-slate-600 rounded-md text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                />
                <label htmlFor="banner-hearing-time-input" className="sr-only">
                  Sitting start time
                </label>
                <input
                  id="banner-hearing-time-input"
                  type="time"
                  value={sittingTime}
                  onChange={(e) => handleChangeSittingTime(e.target.value)}
                  className="px-2 py-1.5 text-xs font-mono tabular-nums bg-slate-800 border border-slate-600 rounded-md text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                />
                {editingDate && (
                  <button
                    type="button"
                    onClick={() => setEditingDate(false)}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Done
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDate(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Calendar className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
                  <span>Date / Time</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const count = downloadCourtDatesIcs(profile, [], { sittingTime });
                    if (count > 0) {
                      setExportedIcs(true);
                      window.setTimeout(() => setExportedIcs(false), 2000);
                    }
                  }}
                  title="Download timed .ics calendar reminder for Apple Calendar, Google Calendar, or Outlook"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {exportedIcs ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      <span>Saved .ics</span>
                    </>
                  ) : (
                    <>
                      <CalendarPlus className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
                      <span>Calendar (.ics)</span>
                    </>
                  )}
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              {onOpenDutyLawyerCard && (
                <button
                  type="button"
                  onClick={onOpenDutyLawyerCard}
                  title="Open 1-page Morning Mention Executive Summary Card for Duty Lawyers & Legal Aid Barristers"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Scale className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
                  <span>Duty Lawyer Card</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  countdown.status === 'elapsed'
                    ? onNavigate('intake', 'posthearing')
                    : onNavigate('protocol')
                }
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>
                  {countdown.status === 'elapsed' ? 'Log Outcome' : 'Hearing Protocol'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
