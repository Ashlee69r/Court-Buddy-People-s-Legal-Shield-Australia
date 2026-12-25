import {
  CaseProfile,
  CourtDirectionEntry,
  LimitationCheckState,
  PostHearingRecord,
  SubpoenaRecord,
} from '../types/legal';
import {
  calculateLimitationDeadline,
  getAppealWindowForForum,
  getLimitationRulesForJurisdiction,
} from './australianDeadlines';

export interface CalendarDeadlineOptions {
  limitationState?: LimitationCheckState;
  postHearing?: PostHearingRecord;
  courtDirections?: CourtDirectionEntry[];
  /** Optional local sitting start time in HH:MM 24h format (defaults to stored sitting time or 09:30). */
  sittingTime?: string;
}

interface CalendarDeadlineEvent {
  uid: string;
  isoDate: string;
  /** Optional HH:MM local time for timed sitting events (e.g. '09:30'). */
  startTimeHHMM?: string;
  durationHours?: number;
  summary: string;
  description: string;
  location: string;
  alarmDaysBefore: number[];
  alarmHoursBefore?: number[];
}

function resolveDefaultSittingTime(explicitTime?: string): string {
  if (explicitTime && /^\d{2}:\d{2}$/.test(explicitTime)) return explicitTime;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem('court_buddy_sitting_time_v1');
      if (stored && /^\d{2}:\d{2}$/.test(stored)) return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return '09:30';
}

function buildLocalIcsDateTime(isoDate: string, hhmm: string, addHours = 0): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate) || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, hh + addHours, mm, 0));
  if (Number.isNaN(dt.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(
    dt.getUTCHours()
  )}${pad(dt.getUTCMinutes())}00`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function isoToIcsDate(isoDate: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  return isoDate.replace(/-/g, '');
}

function addDaysToIso(isoDate: string, days: number): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  if (Number.isNaN(dt.getTime())) return null;
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

function nextIsoDay(isoDate: string): string | null {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return null;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + 1));
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

function formatUtcTimestamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

export function collectCourtCalendarEvents(
  profile: CaseProfile,
  subpoenas: SubpoenaRecord[],
  options?: CalendarDeadlineOptions
): CalendarDeadlineEvent[] {
  const events: CalendarDeadlineEvent[] = [];
  const matterRef = profile.fileNumber
    ? `${profile.caseTitle || 'Court Matter'} (${profile.fileNumber})`
    : profile.caseTitle || 'Court Buddy Matter';
  const forumLocation = [profile.courtTier, profile.registryLocation].filter(Boolean).join(' — ');

  if (profile.filingDeadline && isoToIcsDate(profile.filingDeadline)) {
    events.push({
      uid: `filing-${profile.filingDeadline}@courtbuddy.local`,
      isoDate: profile.filingDeadline,
      summary: `COURT DEADLINE: Filing & Service — ${matterRef}`,
      description: `Final date to file and serve affidavit, Court Book exhibits, and required notices.\nForum: ${profile.courtTier}\nRole: ${profile.litigantRole}`,
      location: forumLocation,
      alarmDaysBefore: [3, 1],
    });
  }

  if (profile.hearingDate && isoToIcsDate(profile.hearingDate)) {
    const sittingHHMM = resolveDefaultSittingTime(options?.sittingTime);
    events.push({
      uid: `hearing-${profile.hearingDate}@courtbuddy.local`,
      isoDate: profile.hearingDate,
      startTimeHHMM: sittingHHMM,
      durationHours: 3,
      summary: `COURT HEARING (${sittingHHMM}): ${matterRef}`,
      description: `Scheduled Hearing / Mention (Sitting: ${sittingHHMM} local time).\nForum: ${profile.courtTier}\nAppearing as: ${profile.litigantRole}\nArrive at least 30 minutes early. Bring 3 identical paginated sets of your Court Book, Affidavit, and Morning Mention Duty Lawyer Card.`,
      location: forumLocation,
      alarmDaysBefore: [7, 1],
      alarmHoursBefore: [2],
    });
  }

  for (const sub of subpoenas) {
    if (sub.status === 'Produced / Complied') continue;

    if (sub.lastServiceDate && sub.status !== 'Served' && isoToIcsDate(sub.lastServiceDate)) {
      events.push({
        uid: `sub-serve-${sub.id}@courtbuddy.local`,
        isoDate: sub.lastServiceDate,
        summary: `SUBPOENA LAST SERVICE: ${sub.addressee}`,
        description: `${sub.kind} for ${matterRef}.\nStatus: ${sub.status}\nConduct Money: $${sub.conductMoneyAmount.toFixed(2)} (${sub.conductMoneyPaid ? 'Paid' : 'Pending'})\nSchedule: ${sub.scheduleSummary}`,
        location: forumLocation,
        alarmDaysBefore: [2, 1],
      });
    }

    if (sub.returnDate && isoToIcsDate(sub.returnDate)) {
      events.push({
        uid: `sub-return-${sub.id}@courtbuddy.local`,
        isoDate: sub.returnDate,
        summary: `SUBPOENA RETURN DATE: ${sub.addressee}`,
        description: `${sub.kind} return date for ${matterRef}.\nStatus: ${sub.status}\nSchedule: ${sub.scheduleSummary}`,
        location: forumLocation,
        alarmDaysBefore: [2],
      });
    }
  }

  // Statutory Limitation Expiry Date
  const lim = options?.limitationState;
  if (lim?.incidentDate) {
    const rules = getLimitationRulesForJurisdiction(profile.jurisdiction);
    const activeRule = rules.find((r) => r.id === lim.causeId) ?? rules[0];
    if (activeRule) {
      const calc = calculateLimitationDeadline(lim.incidentDate, activeRule);
      if (calc && isoToIcsDate(calc.deadlineIso)) {
        events.push({
          uid: `limitation-${lim.causeId}-${calc.deadlineIso}@courtbuddy.local`,
          isoDate: calc.deadlineIso,
          summary: `STATUTORY LIMITATION EXPIRY: ${matterRef}`,
          description: `Indicative statutory limitation expiry (${activeRule.label}).\nStatute: ${activeRule.statuteRef}\nNote: Confirm exact accrual date and registry rules with Legal Aid or a lawyer well before this date.`,
          location: forumLocation,
          alarmDaysBefore: [30, 7, 1],
        });
      }
    }
  }

  // Post-Hearing Appeal Window & Payment Due Date
  const post = options?.postHearing;
  if (post?.judgmentDate && isoToIcsDate(post.judgmentDate)) {
    const appealInfo = getAppealWindowForForum(profile.jurisdiction, profile.courtTier);
    const appealIso = addDaysToIso(post.judgmentDate, appealInfo.appealDays);
    if (appealIso && isoToIcsDate(appealIso)) {
      events.push({
        uid: `appeal-${appealIso}@courtbuddy.local`,
        isoDate: appealIso,
        summary: `APPEAL / REVIEW WINDOW (${appealInfo.appealDays}d): ${matterRef}`,
        description: `Indicative ${appealInfo.appealDays}-day appeal / internal review deadline to ${appealInfo.appealBody}.\nReference: ${appealInfo.statuteRef}\n${appealInfo.leaveNote}`,
        location: forumLocation,
        alarmDaysBefore: [7, 2],
      });
    }
  }

  const outstandingBalance = Math.max(
    0,
    (post?.amountAwarded ?? 0) - (post?.amountReceived ?? 0)
  );
  if (post?.paymentDueDate && outstandingBalance > 0 && isoToIcsDate(post.paymentDueDate)) {
    events.push({
      uid: `payment-due-${post.paymentDueDate}@courtbuddy.local`,
      isoDate: post.paymentDueDate,
      summary: `ORDER PAYMENT DUE ($${outstandingBalance.toFixed(2)}): ${matterRef}`,
      description: `Court-ordered payment due date.\nTotal Awarded: $${post.amountAwarded.toFixed(2)}\nReceived: $${post.amountReceived.toFixed(2)}\nBalance Due: $${outstandingBalance.toFixed(2)}\nEnforcement Status: ${post.enforcementStep}`,
      location: forumLocation,
      alarmDaysBefore: [3, 1],
    });
  }

  // Case Management Court Directions
  if (options?.courtDirections && options.courtDirections.length > 0) {
    for (const dir of options.courtDirections) {
      if (dir.status === 'Completed') continue;
      if (!dir.dueDate || !isoToIcsDate(dir.dueDate)) continue;
      events.push({
        uid: `direction-${dir.id}@courtbuddy.local`,
        isoDate: dir.dueDate,
        summary: `COURT DIRECTION (${dir.orderNumber} · ${dir.party} by ${dir.dueTime}): ${matterRef}`,
        description: `Order: ${dir.orderText}\nResponsible Party: ${dir.party}\nCut-off Time: ${dir.dueTime}\nStatus: ${dir.status}${dir.complianceNote ? `\nNote: ${dir.complianceNote}` : ''}`,
        location: forumLocation,
        alarmDaysBefore: [3, 1],
      });
    }
  }

  return events;
}

export function buildCourtDatesIcs(
  profile: CaseProfile,
  subpoenas: SubpoenaRecord[],
  options?: CalendarDeadlineOptions
): { icsContent: string; eventCount: number; filename: string } {
  const events = collectCourtCalendarEvents(profile, subpoenas, options);
  const stamp = formatUtcTimestamp(new Date());

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Court Buddy Australia//Self-Represented Preparation Workspace//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const ev of events) {
    const timedStart = ev.startTimeHHMM
      ? buildLocalIcsDateTime(ev.isoDate, ev.startTimeHHMM, 0)
      : null;
    const timedEnd = ev.startTimeHHMM
      ? buildLocalIcsDateTime(ev.isoDate, ev.startTimeHHMM, ev.durationHours ?? 2)
      : null;

    if (timedStart && timedEnd) {
      lines.push(
        'BEGIN:VEVENT',
        `UID:${ev.uid}`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${timedStart}`,
        `DTEND:${timedEnd}`,
        `SUMMARY:${escapeIcsText(ev.summary)}`,
        `DESCRIPTION:${escapeIcsText(ev.description)}`,
        `LOCATION:${escapeIcsText(ev.location)}`
      );
    } else {
      const start = isoToIcsDate(ev.isoDate);
      const end = nextIsoDay(ev.isoDate);
      if (!start || !end) continue;

      lines.push(
        'BEGIN:VEVENT',
        `UID:${ev.uid}`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${start}`,
        `DTEND;VALUE=DATE:${end}`,
        `SUMMARY:${escapeIcsText(ev.summary)}`,
        `DESCRIPTION:${escapeIcsText(ev.description)}`,
        `LOCATION:${escapeIcsText(ev.location)}`
      );
    }

    for (const daysBefore of ev.alarmDaysBefore) {
      lines.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `TRIGGER:-P${daysBefore}D`,
        `DESCRIPTION:${escapeIcsText(`Reminder (${daysBefore}d): ${ev.summary}`)}`,
        'END:VALARM'
      );
    }

    for (const hoursBefore of ev.alarmHoursBefore ?? []) {
      lines.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `TRIGGER:-PT${hoursBefore}H`,
        `DESCRIPTION:${escapeIcsText(`Court Sitting in ${hoursBefore}h: ${ev.summary}`)}`,
        'END:VALARM'
      );
    }

    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');

  const safeSlug = (profile.fileNumber || profile.caseTitle || 'court-dates')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);

  return {
    icsContent: lines.join('\r\n'),
    eventCount: events.length,
    filename: `court-buddy-${safeSlug || 'deadlines'}.ics`,
  };
}

export function downloadCourtDatesIcs(
  profile: CaseProfile,
  subpoenas: SubpoenaRecord[],
  options?: CalendarDeadlineOptions
): number {
  const { icsContent, eventCount, filename } = buildCourtDatesIcs(profile, subpoenas, options);
  if (eventCount === 0) return 0;
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return eventCount;
}
