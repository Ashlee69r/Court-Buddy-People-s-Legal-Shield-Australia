import { JurisdictionCode, MatterCategory } from '../types/legal';

export interface LimitationCauseRule {
  id: string;
  label: string;
  category: MatterCategory | 'General';
  durationType: 'years' | 'months' | 'days';
  durationValue: number;
  strictWarning?: boolean;
  statuteRef: string;
  summary: string;
}

export interface AppealWindowInfo {
  forumLabel: string;
  appealDays: number;
  appealBody: string;
  statuteRef: string;
  leaveNote: string;
  enforcementOptions: string[];
}

export function getLimitationRulesForJurisdiction(
  jurisdiction: JurisdictionCode
): LimitationCauseRule[] {
  const contractYears = jurisdiction === 'NT' ? 3 : 6;
  const contractStatute: Record<JurisdictionCode, string> = {
    NSW: 'Limitation Act 1969 (NSW) s 14(1)(a)',
    VIC: 'Limitation of Actions Act 1958 (Vic) s 5(1)(a)',
    QLD: 'Limitation of Actions Act 1974 (Qld) s 10(1)(a)',
    WA: 'Limitation Act 2005 (WA) s 13',
    SA: 'Limitation of Actions Act 1936 (SA) s 35(a)',
    TAS: 'Limitation Act 1974 (Tas) s 4(1)(a)',
    ACT: 'Limitation Act 1985 (ACT) s 11',
    NT: 'Limitation Act 1981 (NT) s 12(1)(a) (3-year rule)',
    FED: 'State/Territory limitation law picked up under Judiciary Act 1903 (Cth) s 79 (or ACL s 236: 6 years)',
  };

  const tenancyRule: Record<JurisdictionCode, { days?: number; months?: number; ref: string; summary: string }> = {
    NSW: {
      months: 3,
      ref: 'Residential Tenancies Regulation 2019 (NSW) cl 39 (3 months from knowledge of breach; 14 days for bond notice)',
      summary: 'NCAT tenancy compensation / breach applications generally have a 3-month filing window from when the breach became known (check bond 14-day dispute rules).',
    },
    VIC: {
      months: 6,
      ref: 'Residential Tenancies Act 1997 (Vic) & Limitation of Actions Act 1958 (Vic)',
      summary: 'Bond disputes should be lodged promptly (within 14 days of vacate notice); broader tenancy compensation claims follow statutory limits.',
    },
    QLD: {
      months: 6,
      ref: 'Residential Tenancies and Rooming Accommodation Act 2008 (Qld) s 419',
      summary: 'QCAT tenancy breach applications generally must be lodged within 6 months of becoming aware of the breach (after RTA dispute resolution).',
    },
    WA: {
      days: 30,
      ref: 'Residential Tenancies Act 1987 (WA) — Magistrates Court',
      summary: 'Bond and urgent tenancy disputes should be filed promptly after notice; general contractual tenancy debts follow the 6-year rule.',
    },
    SA: {
      months: 6,
      ref: 'Residential Tenancies Act 1995 (SA) — SACAT',
      summary: 'Lodge SACAT tenancy disputes promptly after bond claim or breach notice; check specific notice periods.',
    },
    TAS: {
      days: 60,
      ref: 'Residential Tenancy Act 1997 (Tas) — Residential Tenancy Commissioner / Magistrates Court',
      summary: 'Bond disputes must be raised promptly via MyBond / Residential Tenancy Commissioner within statutory objection periods.',
    },
    ACT: {
      months: 6,
      ref: 'Residential Tenancies Act 1997 (ACT) — ACAT',
      summary: 'ACAT tenancy claims should be lodged promptly; check 14-day bond dispute notices and 6-year contract backstop.',
    },
    NT: {
      months: 6,
      ref: 'Residential Tenancies Act 1999 (NT) — NTCAT',
      summary: 'NTCAT tenancy compensation and bond applications should be filed promptly; general civil limitation in NT is 3 years.',
    },
    FED: {
      months: 6,
      ref: 'State/Territory Residential Tenancies legislation applies',
      summary: 'Tenancy disputes are heard in State/Territory tribunals rather than Federal courts.',
    },
  };

  const t = tenancyRule[jurisdiction];

  return [
    {
      id: 'contract-debt',
      label: `Simple Contract, Unpaid Invoice or Civil Debt (${contractYears} years)`,
      category: 'Civil Debt & Contract',
      durationType: 'years',
      durationValue: contractYears,
      statuteRef: contractStatute[jurisdiction],
      summary:
        jurisdiction === 'NT'
          ? 'Northern Territory enforces a shorter 3-year limitation period for simple contract and debt actions (most other states allow 6 years).'
          : 'Runs from the date the breach of contract occurred or the debt fell due and payable.',
    },
    {
      id: 'acl-consumer',
      label: 'Australian Consumer Law (ACL) Misleading Conduct / Consumer Guarantee (6 years)',
      category: 'Consumer & Tribunal',
      durationType: 'years',
      durationValue: 6,
      statuteRef: 'Competition and Consumer Act 2010 (Cth) Sch 2 (ACL) s 236(2)',
      summary:
        'Applies nationally to damages claims for misleading or deceptive conduct (s 18) or major failure of consumer guarantees.',
    },
    {
      id: 'tenancy-breach',
      label: `Residential Tenancy Breach / Compensation (${t.days ? `${t.days} days` : `${t.months ?? 3} months`})`,
      category: 'Tenancy & Residential',
      durationType: t.days ? 'days' : 'months',
      durationValue: t.days ?? t.months ?? 3,
      strictWarning: true,
      statuteRef: t.ref,
      summary: t.summary,
    },
    {
      id: 'fairwork-unfair-dismissal',
      label: 'Fair Work Unfair Dismissal / General Protections Dismissal (21 days STRICT)',
      category: 'Employment & Workplace',
      durationType: 'days',
      durationValue: 21,
      strictWarning: true,
      statuteRef: 'Fair Work Act 2009 (Cth) ss 366(1), 394(2) & Acts Interpretation Act s 36(2)',
      summary:
        'Strictly 21 calendar days starting the day after dismissal took effect (Day 0 excluded; rolls to next business day if Day 21 is a weekend/national public holiday). Extensions require "exceptional circumstances". Non-dismissal general protections claims have 6 years.',
    },
    {
      id: 'family-property-married',
      label: 'Family Law Property Settlement / Spousal Maintenance — Married (12 months from Divorce)',
      category: 'Family & Parenting',
      durationType: 'months',
      durationValue: 12,
      strictWarning: true,
      statuteRef: 'Family Law Act 1975 (Cth) s 44(3)',
      summary:
        'Married couples must file property settlement or spousal maintenance applications within 12 months after the Divorce Order takes effect (1 month + 1 day after hearing). Filing late requires Court leave proving hardship.',
    },
    {
      id: 'family-property-defacto',
      label: 'Family Law Property Settlement / Maintenance — De Facto (2 years from Separation)',
      category: 'Family & Parenting',
      durationType: 'years',
      durationValue: 2,
      strictWarning: true,
      statuteRef: 'Family Law Act 1975 (Cth) s 44(5)',
      summary:
        'De facto partners must file property or maintenance applications within 2 years of final separation. After 2 years, you must seek Court leave and establish hardship under s 44(6).',
    },
    {
      id: 'underpayment-wages',
      label: 'Unpaid Wages / Fair Work Underpayment Recovery (6 years · $100k Small Claims)',
      category: 'Employment & Workplace',
      durationType: 'years',
      durationValue: 6,
      statuteRef: 'Fair Work Act 2009 (Cth) ss 544, 548 ($100,000 Small Claims Cap) & Criminal Wage Theft (1 Jan 2025)',
      summary:
        'Employees can recover unpaid award wages, overtime, or super up to 6 years back using the informal, low-cost Fair Work Small Claims procedure up to $100,000 (s 548). Deliberate/intentional wage underpayment is a criminal offence from 1 Jan 2025 (reportable to the Fair Work Ombudsman).',
    },
    {
      id: 'personal-injury',
      label: 'Personal Injury / Negligence Claim (3 years)',
      category: 'General',
      durationType: 'years',
      durationValue: 3,
      strictWarning: true,
      statuteRef: `State/Territory Limitation Act (${jurisdiction}) — 3-year personal injury bar`,
      summary:
        'Generally 3 years from the date the injury occurred or became discoverable (note: statutory time limits for child abuse claims have been abolished across all Australian jurisdictions). Seek specialist legal advice immediately.',
    },
    {
      id: 'privacy-tort-serious-invasion',
      label: 'Statutory Tort — Serious Invasion of Privacy (1 year from awareness / 3 years max)',
      category: 'Personal Safety / Intervention',
      durationType: 'years',
      durationValue: 1,
      strictWarning: true,
      statuteRef: 'Privacy Act 1988 (Cth) Schedule 2 (commenced 10 June 2025)',
      summary:
        'Actionable per se (no proof of financial loss required) for intentional or reckless intrusion upon seclusion (e.g. covert recording) or misuse of private information (e.g. doxxing/leaking records; truth is NOT a defence). Must file within 1 year of awareness OR 3 years of occurrence (whichever ends sooner; minors before turning 21).',
    },
    {
      id: 'defamation',
      label: 'Defamation Publication Claim (1 year · Serious Harm & Stage 2 Rules)',
      category: 'General',
      durationType: 'years',
      durationValue: 1,
      strictWarning: true,
      statuteRef: 'Uniform Defamation Acts ss 10A/10B, 12A, 14B & Stage 2 Digital Intermediary Reforms (2024–2026)',
      summary:
        'Strict 1-year limit from first publication (single-publication rule). Requires a mandatory Concerns Notice first (56-day extension if served in final 56 days) and proof of Serious Harm. Under Stage 2 reforms, digital page hosts have a 7-day takedown safe harbour after written complaint, and reports to police attract absolute privilege (check SA/WA alignment).',
    },
    {
      id: 'defence-filing',
      label: 'Civil Statement of Claim — Time to File a Defence (28 days)',
      category: 'Civil Debt & Contract',
      durationType: 'days',
      durationValue: 28,
      strictWarning: true,
      statuteRef: 'UCPR / Magistrates Court Rules (typically 21–28 days from service)',
      summary:
        'If you are served with a Statement of Claim as Defendant, failure to file a Defence within the time printed on the claim allows Default Judgment against you.',
    },
  ];
}

export function calculateLimitationDeadline(
  incidentIsoDate: string,
  rule: LimitationCauseRule
): {
  deadlineIso: string;
  daysRemaining: number;
  isWeekendDeadline: boolean;
  nextBusinessDayIso: string;
} | null {
  if (!incidentIsoDate || !/^\d{4}-\d{2}-\d{2}$/.test(incidentIsoDate)) return null;
  const [y, m, d] = incidentIsoDate.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(target.getTime())) return null;

  if (rule.durationType === 'years') {
    target.setUTCFullYear(target.getUTCFullYear() + rule.durationValue);
  } else if (rule.durationType === 'months') {
    target.setUTCMonth(target.getUTCMonth() + rule.durationValue);
  } else {
    target.setUTCDate(target.getUTCDate() + rule.durationValue);
  }

  const deadlineIso = `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(
    2,
    '0'
  )}-${String(target.getUTCDate()).padStart(2, '0')}`;

  const dayOfWeek = target.getUTCDay();
  const isWeekendDeadline = dayOfWeek === 0 || dayOfWeek === 6;
  const rollover = new Date(target.getTime());
  if (dayOfWeek === 6) rollover.setUTCDate(rollover.getUTCDate() + 2);
  if (dayOfWeek === 0) rollover.setUTCDate(rollover.getUTCDate() + 1);
  const nextBusinessDayIso = `${rollover.getUTCFullYear()}-${String(
    rollover.getUTCMonth() + 1
  ).padStart(2, '0')}-${String(rollover.getUTCDate()).padStart(2, '0')}`;

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const daysRemaining = Math.round((target.getTime() - todayUtc) / 86_400_000);

  return { deadlineIso, daysRemaining, isWeekendDeadline, nextBusinessDayIso };
}

export function getAppealWindowForForum(
  jurisdiction: JurisdictionCode,
  courtTier: string
): AppealWindowInfo {
  const lower = (courtTier || '').toLowerCase();

  if (lower.includes('ncat')) {
    return {
      forumLabel: 'NCAT (NSW Civil & Administrative Tribunal)',
      appealDays: 28,
      appealBody: 'NCAT Appeal Panel (Internal Appeal)',
      statuteRef: 'Civil and Administrative Tribunal Rules 2014 (NSW) r 25(4) (28 days; 14 days for some tenancy termination orders)',
      leaveNote:
        'Appeals on a question of law are as of right; appeals on factual/merits grounds require Leave of the Appeal Panel.',
      enforcementOptions: [
        'Request a certified copy of the NCAT money order from the Registry.',
        'Register the NCAT order as a judgment in the NSW Local Court (for orders up to $100,000).',
        'Issue an Examination Notice, Garnishee Order (bank/wages), or Writ for Levy of Property through the Local Court.',
      ],
    };
  }

  if (lower.includes('vcat')) {
    return {
      forumLabel: 'VCAT (Victorian Civil & Administrative Tribunal)',
      appealDays: 28,
      appealBody: 'Supreme Court of Victoria (Question of Law Only)',
      statuteRef: 'Victorian Civil and Administrative Tribunal Act 1998 (Vic) s 148',
      leaveNote:
        'Requires leave of the Supreme Court and is limited strictly to questions of law. Consider a VCAT review/rehearing application (s 120) within 14 days if you did not attend.',
      enforcementOptions: [
        'Obtain a certified VCAT monetary order.',
        'Register the order in the Magistrates’ Court of Victoria.',
        'Apply for a Summons for Oral Examination, Attachment of Earnings/Debt, or Warrant to Seize Property.',
      ],
    };
  }

  if (lower.includes('qcat')) {
    return {
      forumLabel: 'QCAT (Queensland Civil & Administrative Tribunal)',
      appealDays: 28,
      appealBody: 'QCAT Appeal Tribunal',
      statuteRef: 'Queensland Civil and Administrative Tribunal Act 2009 (Qld) s 143(3)',
      leaveNote:
        'Appeals from Minor Civil Disputes require leave (permission) of the Appeal Tribunal within 28 days of receiving written reasons.',
      enforcementOptions: [
        'File a certified copy of the QCAT monetary order with the Queensland Magistrates Court (Form 45).',
        'Once registered, request an Enforcement Hearing, Redirection Order (bank/wages), or Enforcement Warrant.',
      ],
    };
  }

  if (lower.includes('fcfcoa') || lower.includes('federal circuit') || lower.includes('federal court')) {
    return {
      forumLabel: courtTier.split('(')[0].trim(),
      appealDays: 28,
      appealBody: 'Full Court of the Federal Court / FCFCOA Appellate Jurisdiction',
      statuteRef: 'Federal Court Rules 2011 (Cth) r 36.03 / FCFCOA (Family Law) Rules r 13.03',
      leaveNote:
        '28 calendar days from the date orders are pronounced (14–28 days for interlocutory leave applications). Strict costs consequences apply.',
      enforcementOptions: [
        'Serve the sealed Federal order on the paying party with payment details.',
        'Apply for an Enforcement Hearing, Third-Party Debt Notice, or Seizure and Sale Order under the applicable Federal Rules.',
      ],
    };
  }

  if (lower.includes('fair work')) {
    return {
      forumLabel: 'Fair Work Commission',
      appealDays: 21,
      appealBody: 'Full Bench of the Fair Work Commission',
      statuteRef: 'Fair Work Commission Rules 2024 r 56 (21 calendar days)',
      leaveNote:
        'Permission to appeal is required and only granted if the Full Bench is satisfied it is in the public interest (Fair Work Act s 400 / s 604).',
      enforcementOptions: [
        'If an employer fails to comply with a Fair Work Commission compensation order, apply to the Federal Circuit and Family Court (Small Claims / Fair Work Division) to enforce the order.',
      ],
    };
  }

  if (lower.includes('sacat') || lower.includes('acat') || lower.includes('ntcat') || lower.includes('sat')) {
    return {
      forumLabel: courtTier.split('(')[0].trim(),
      appealDays: 28,
      appealBody: `${jurisdiction} Tribunal Internal Review / Supreme Court`,
      statuteRef: `${jurisdiction} Tribunal Act — Internal Review / Appeal provisions (check 14–28 day limit)`,
      leaveNote:
        'Request written reasons immediately; internal review or Supreme Court appeal time limits typically run 28 days from the order or written reasons.',
      enforcementOptions: [
        'Obtain a certified copy of the Tribunal monetary order.',
        `Register the order in the ${jurisdiction} Magistrates / Local Court to unlock formal debt enforcement.`,
      ],
    };
  }

  return {
    forumLabel: `${jurisdiction} ${courtTier.split('(')[0].trim()}`,
    appealDays: 28,
    appealBody:
      lower.includes('local') || lower.includes('magistrates')
        ? `${jurisdiction} District / County / Supreme Court (check question of law vs rehearing)`
        : `${jurisdiction} Court of Appeal`,
    statuteRef: `${jurisdiction} Uniform Civil Procedure / Court Appeal Rules (typically 28 days)`,
    leaveNote:
      'Most Australian civil appeals must be filed within 28 days of the judgment date. Small Claims Division appeals are generally limited to denial of procedural fairness or lack of jurisdiction.',
    enforcementOptions: [
      'Send a brief written post-judgment payment request attaching the sealed judgment/order.',
      'Serve an Examination Notice / Summons to compel disclosure of income, employer, and bank accounts.',
      'Apply for a Garnishee Order (wages or bank account) or Writ/Warrant for Levy of Property if unpaid.',
    ],
  };
}
