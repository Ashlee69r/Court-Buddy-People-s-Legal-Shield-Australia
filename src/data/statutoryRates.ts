/**
 * Versioned Australian Statutory Court Interest Rate Schedule
 *
 * Harmonised Federal Court (GPN-INT / FCR r 39.06) & NSW/QLD/SA/ACT/NT/TAS
 * formula:
 *   - Pre-Judgment Interest  = RBA Cash Rate Target + 4.00%
 *   - Post-Judgment Interest = RBA Cash Rate Target + 6.00%
 *
 * State exceptions:
 *   - Victoria: Penalty Interest Rates Act 1983 (Vic) s 2 (fixed by Attorney-General, 10.00% p.a.)
 *   - Western Australia: Civil Judgments Enforcement Regulations / Supreme Court Rules (6.00% p.a.)
 */

export const STATUTORY_RATE_PACK_VERSION = '2026-H2 / 2027-H1 (RBA Dec 2026 Update)';

export interface StatutoryInterestPreset {
  id: string;
  label: string;
  shortLabel: string;
  ratePercent: number;
  rbaCashRatePercent: number | null;
  kind: 'pre-judgment' | 'post-judgment' | 'state-fixed';
  effectivePeriod: string;
  authority: string;
}

export const AUSTRALIAN_STATUTORY_INTEREST_PRESETS: StatutoryInterestPreset[] = [
  {
    id: 'au-pre-2026-h1',
    label: 'H1 2026 Pre-Judgment (7.60% p.a.)',
    shortLabel: 'H1 2026 Pre · 7.60%',
    ratePercent: 7.6,
    rbaCashRatePercent: 3.6,
    kind: 'pre-judgment',
    effectivePeriod: '1 Jan 2026 – 30 Jun 2026',
    authority: 'RBA 3.60% + 4% · Federal Court GPN-INT / NSW SC Gen 16 / UCPR Sch 5',
  },
  {
    id: 'au-pre-2026-h2',
    label: 'H2 2026 Pre-Judgment (8.35% p.a.)',
    shortLabel: 'H2 2026 Pre · 8.35%',
    ratePercent: 8.35,
    rbaCashRatePercent: 4.35,
    kind: 'pre-judgment',
    effectivePeriod: '1 Jul 2026 – 31 Dec 2026',
    authority: 'RBA 4.35% + 4% · Federal Court GPN-INT / NSW SC Gen 16 / QLD CPA s 58',
  },
  {
    id: 'au-pre-2027-h1',
    label: 'H1 2027 Pre-Judgment (8.85% p.a.)',
    shortLabel: 'H1 2027 Pre · 8.85%',
    ratePercent: 8.85,
    rbaCashRatePercent: 4.85,
    kind: 'pre-judgment',
    effectivePeriod: 'From 1 Jan 2027 – 30 Jun 2027',
    authority: 'RBA 4.85% + 4% · Federal Court GPN-INT / NSW SC Gen 16 / UCPR Sch 5',
  },
  {
    id: 'au-post-2026-h2',
    label: 'H2 2026 Post-Judgment (10.35% p.a.)',
    shortLabel: 'H2 2026 Post · 10.35%',
    ratePercent: 10.35,
    rbaCashRatePercent: 4.35,
    kind: 'post-judgment',
    effectivePeriod: '1 Jul 2026 – 31 Dec 2026',
    authority: 'RBA 4.35% + 6% · Federal Court FCR r 39.06 / NSW UCPR r 36.7',
  },
  {
    id: 'au-post-2027-h1',
    label: 'H1 2027 Post-Judgment (10.85% p.a.)',
    shortLabel: 'H1 2027 Post · 10.85%',
    ratePercent: 10.85,
    rbaCashRatePercent: 4.85,
    kind: 'post-judgment',
    effectivePeriod: 'From 1 Jan 2027 – 30 Jun 2027',
    authority: 'RBA 4.85% + 6% · Federal Court FCR r 39.06 / NSW UCPR r 36.7',
  },
  {
    id: 'vic-penalty-10',
    label: 'VIC Penalty Interest Rate (10.00% p.a.)',
    shortLabel: 'VIC Penalty · 10.00%',
    ratePercent: 10.0,
    rbaCashRatePercent: null,
    kind: 'state-fixed',
    effectivePeriod: 'Current Victoria Gazetted Rate',
    authority: 'Penalty Interest Rates Act 1983 (Vic) s 2',
  },
  {
    id: 'wa-statutory-6',
    label: 'WA Statutory Judgment Rate (6.00% p.a.)',
    shortLabel: 'WA Statutory · 6.00%',
    ratePercent: 6.0,
    rbaCashRatePercent: null,
    kind: 'state-fixed',
    effectivePeriod: 'Current WA Prescribed Rate',
    authority: 'Civil Judgments Enforcement Regulations 2005 (WA) / Supreme Court Act s 32',
  },
];

/**
 * Returns the current harmonised pre-judgment rate for a given ISO date string
 * (defaults to today's date). Automatically switches from 8.35% (H2 2026) to
 * 8.85% (H1 2027) on 1 January 2027.
 */
export function getActiveHarmonisedPreJudgmentRate(isoDate?: string): {
  ratePercent: number;
  periodLabel: string;
} {
  const ref = isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate)
    ? isoDate
    : new Date().toISOString().slice(0, 10);

  if (ref >= '2027-01-01') {
    return { ratePercent: 8.85, periodLabel: 'H1 2027 (1 Jan – 30 Jun 2027)' };
  }
  if (ref >= '2026-07-01') {
    return { ratePercent: 8.35, periodLabel: 'H2 2026 (1 Jul – 31 Dec 2026)' };
  }
  return { ratePercent: 7.6, periodLabel: 'H1 2026 (1 Jan – 30 Jun 2026)' };
}

/**
 * Versioned Indicative Australian Court & Tribunal Filing Fee Schedules
 * (FY 2025-26 / 2026-27 CPI-indexed indicative ranges — always verify exact
 * 1 July CPI-indexed fee at the Registry before lodgement).
 */
export const FILING_FEE_SCHEDULE_VERSION = 'FY 2025–26 / 2026–27 (1 July CPI Indexed)';

export interface FilingFeeScheduleRow {
  forumName: string;
  applicationType: string;
  standardFeeAud: number;
  concessionFeeAud: number;
  hardshipWaiverPossible: boolean;
  notes: string;
  authority: string;
}

export const AUSTRALIAN_FILING_FEE_SCHEDULES: Record<string, FilingFeeScheduleRow[]> = {
  NSW: [
    {
      forumName: 'NCAT (Consumer & Commercial)',
      applicationType: 'Tenancy, Strata, Home Building & Consumer Claim',
      standardFeeAud: 60,
      concessionFeeAud: 15,
      hardshipWaiverPossible: true,
      notes: '75% automatic concession rate for Centrelink/DVA cardholders; full waiver available for severe hardship.',
      authority: 'Civil and Administrative Tribunal Regulation 2022 (NSW)',
    },
    {
      forumName: 'NSW Local Court (Small Claims)',
      applicationType: 'Statement of Claim (up to $20,000 — Individual)',
      standardFeeAud: 121,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Registrars may postpone or waive filing/hearing fees upon financial hardship or Legal Aid application.',
      authority: 'Civil Procedure Regulation 2017 (NSW) Sch 1',
    },
    {
      forumName: 'NSW Local Court (General Division)',
      applicationType: 'Statement of Claim ($20,001 – $100,000 — Individual)',
      standardFeeAud: 355,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Individual fee tier (corporations pay double). File Application to Postpone, Waive or Remit Fees.',
      authority: 'Civil Procedure Regulation 2017 (NSW) Sch 1',
    },
  ],
  VIC: [
    {
      forumName: 'VCAT (Residential Tenancies / Civil)',
      applicationType: 'Tenancy Bond / Repairs / Goods & Services (<$15,000)',
      standardFeeAud: 75,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Health Care Card holders receive $0 fee waiver; many urgent tenancy repair/family violence applications are $0.',
      authority: 'VCAT (Fees) Regulations 2016 (Vic)',
    },
    {
      forumName: "Magistrates' Court of Victoria",
      applicationType: 'Civil Complaint / Arbitration (<$10,000 – $40,000)',
      standardFeeAud: 220,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Automatic fee waiver for Health Care / Pensioner Concession Card holders and Legal Aid clients.',
      authority: "Magistrates' Court (Fees) Regulations 2019 (Vic)",
    },
  ],
  QLD: [
    {
      forumName: 'QCAT (Minor Civil Dispute)',
      applicationType: 'Debt / Consumer / Residential Tenancy (Tiered up to $25,000)',
      standardFeeAud: 145,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Tiered by claim value (~$31 under $500 up to ~$390 near $25,000). Lodge Form 49 for concession/hardship waiver.',
      authority: 'QCAT Regulation 2019 (Qld)',
    },
    {
      forumName: 'Magistrates Court of Queensland',
      applicationType: 'Claim & Statement of Claim (Individual)',
      standardFeeAud: 295,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Lodge Application for Fee Waiver (concession card, Legal Aid, or financial hardship).',
      authority: 'Uniform Civil Procedure (Fees) Regulation 2019 (Qld)',
    },
  ],
  WA: [
    {
      forumName: 'Magistrates Court of WA (Minor Case)',
      applicationType: 'Minor Case Claim (up to $10,000 — Individual)',
      standardFeeAud: 150,
      concessionFeeAud: 100,
      hardshipWaiverPossible: true,
      notes: 'Eligible individuals receive capped reduced fee (~$100) or full Registrar waiver for financial hardship (Form 2).',
      authority: 'Magistrates Court (Fees) Regulations 2005 (WA)',
    },
    {
      forumName: 'State Administrative Tribunal (SAT)',
      applicationType: 'General / Strata / Commercial Application',
      standardFeeAud: 240,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Guardianship/administration matters are $0; financial hardship fee waiver available on application.',
      authority: 'State Administrative Tribunal Regulations 2004 (WA)',
    },
  ],
  SA: [
    {
      forumName: 'SACAT (Housing & Civil)',
      applicationType: 'Residential Tenancy / General Review Application',
      standardFeeAud: 90,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Automatic full fee waiver for eligible Centrelink/DVA concession card holders and severe hardship.',
      authority: 'SACAT Fees Notice (SA)',
    },
    {
      forumName: 'Magistrates Court of SA (Minor Civil)',
      applicationType: 'Minor Civil Action Claim (up to $12,000)',
      standardFeeAud: 174,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Registrar may remit or waive fees on concession/financial hardship proof.',
      authority: 'Magistrates Court (Fees) Notice (SA)',
    },
  ],
  TAS: [
    {
      forumName: 'TASCAT (Protective / Tenancy / Civil)',
      applicationType: 'Residential Tenancy Appeal / Protective / General Stream',
      standardFeeAud: 0,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Protective, mental health, and most tenancy appeals carry $0 fee; general stream fees waivable on hardship.',
      authority: 'TASCAT (Fees) Regulations 2021 (Tas)',
    },
    {
      forumName: 'Magistrates Court of Tasmania',
      applicationType: 'Minor Civil Claim (up to $5,000 — Civil Division)',
      standardFeeAud: 175,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Apply to the Registrar for fee waiver or reduction on concession or financial hardship grounds.',
      authority: 'Magistrates Court (Civil Division) (Fees) Regulations (Tas)',
    },
  ],
  ACT: [
    {
      forumName: 'ACAT (Civil Dispute & Rental)',
      applicationType: 'Civil Dispute / Residential Tenancy (Tiered up to $25,000)',
      standardFeeAud: 175,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Lower tier (~$82) for claims ≤$3,000; full waiver available for concession card holders and financial hardship.',
      authority: 'Court Procedures (Fees) Determination (ACT)',
    },
    {
      forumName: 'ACT Magistrates Court',
      applicationType: 'Originating Claim (Civil — Individual)',
      standardFeeAud: 295,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Lodge Request for Waiver of Court Fees with Registrar.',
      authority: 'Court Procedures (Fees) Determination (ACT)',
    },
  ],
  NT: [
    {
      forumName: 'NTCAT (Small Claims & Tenancy)',
      applicationType: 'Small Claim / Residential Tenancy Application (up to $25,000)',
      standardFeeAud: 120,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Tiered revenue-unit fee; Registrar can waive or reduce fees on financial hardship grounds.',
      authority: 'Northern Territory Civil and Administrative Tribunal Regulations (NT)',
    },
    {
      forumName: 'NT Local Court',
      applicationType: 'Statement of Claim (Civil Jurisdiction)',
      standardFeeAud: 245,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Hardship fee waiver/remission available via Registrar application.',
      authority: 'Local Court Regulations (NT)',
    },
  ],
  FED: [
    {
      forumName: 'Fair Work Commission (FWC)',
      applicationType: 'Unfair Dismissal (F2) / General Protections (F8) / Stop Bullying (F72)',
      standardFeeAud: 89.7,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'CPI-indexed every 1 July (~$87–$90). Lodge Form F80 for full waiver if paying causes serious hardship.',
      authority: 'Fair Work Regulations 2009 (Cth) reg 3.02 / 3.07',
    },
    {
      forumName: 'FCFCOA (Parenting & Property)',
      applicationType: 'Initiating Application (Final Orders)',
      standardFeeAud: 435,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: '100% general exemption for concession card holders, Legal Aid recipients, and financial hardship applicants.',
      authority: 'Family Law (Fees) Regulation 2022 (Cth)',
    },
    {
      forumName: 'FCFCOA (Divorce Application)',
      applicationType: 'Application for Divorce (Sole or Joint)',
      standardFeeAud: 1125,
      concessionFeeAud: 375,
      hardshipWaiverPossible: true,
      notes: 'Statutory REDUCED fee (~$365–$375) applies for concession/hardship — Divorce is not eligible for a $0 exemption.',
      authority: 'Family Law (Fees) Regulation 2022 (Cth) s 2.04',
    },
    {
      forumName: 'Federal Court of Australia',
      applicationType: 'Originating Application (Individual)',
      standardFeeAud: 1685,
      concessionFeeAud: 0,
      hardshipWaiverPossible: true,
      notes: 'Full exemption available for concession card holders, Legal Aid, or financial hardship via Exemption Form.',
      authority: 'Federal Court and FCFCOA Regulation 2022 (Cth)',
    },
  ],
};

export function getFilingFeeScheduleForJurisdiction(code: string): FilingFeeScheduleRow[] {
  return AUSTRALIAN_FILING_FEE_SCHEDULES[code] || AUSTRALIAN_FILING_FEE_SCHEDULES.NSW;
}

