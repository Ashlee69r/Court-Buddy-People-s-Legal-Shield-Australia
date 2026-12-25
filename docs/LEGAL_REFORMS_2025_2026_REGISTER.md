# Court Buddy Australia — 2025–2026 Australian Legislative & Practice Direction Register

**Register Version:** v3.0 (December 2026 Baseline)  
**Scope:** Commonwealth / Federal & All 8 States and Territories (`NSW`, `VIC`, `QLD`, `WA`, `SA`, `TAS`, `ACT`, `NT`, `FED`)  
**Verification Status:** Deterministically encoded and verified via `npm test` (`scripts/run-regression-tests.ts`)

---

## 1. Purpose of This Register

This auditable register maps every major 2025–2026 Australian statutory reform, High Court authority, court Practice Direction, and statutory rate/fee update encoded inside Court Buddy to its exact source module. It enables Australian practising solicitors, Community Legal Centres (CLCs), and annual legal maintainers to verify currency rapidly.

---

## 2. Master 2025–2026 Legislative & Practice Direction Matrix

| # | Reform / Authority | Effective Date | Jurisdictions | Summary of Operational Rule Encoded | Exact Source File(s) |
|---|---|---|---|---|---|
| **01** | **Statutory Tort for Serious Invasion of Privacy** (*Privacy Act 1988 (Cth) Schedule 2*) | **10 June 2025** | National (All 9) | 5 statutory elements (intrusion upon seclusion OR misuse of private information — truth is NOT a defence; reasonable expectation of privacy; intentional/reckless conduct; objective seriousness; public interest balancing). Actionable *per se* (no financial damage proof required). Dual limitation bar: **1 year from awareness / 3 years from occurrence**, whichever ends first (minors until age 21). | `src/utils/australianDeadlines.ts`, `src/data/australianLegalReference.ts` (`privacy-tort-2025`) |
| **02** | **Family Law Amendment Act 2024 (Cth)** (Property, Economic Abuse & Pets) | **10 June 2025** | Federal / FCFCOA (National) | Codified economic/financial abuse relevance to contributions and future needs (`s 79`/`s 90SM`), formal recognition of **companion animals** in property orders, statutory duty of financial disclosure, and *FLA s 44(3)* (12-month post-divorce) / *s 44(5)* (2-year post-de facto separation) limitation warnings. | `src/data/australianLegalData.ts`, `src/data/australianLegalReference.ts` (`family-property-2025`), `src/components/CauseOfActionMatrixSection.tsx` |
| **03** | **2025–2026 National Residential Tenancy Reforms ("A Better Deal for Renters")** | **May 2025 – Jan 2026** | All 9 (State-matched) | **NSW** (19 May 2025): Ban on no-grounds evictions, 21-day default pet approval, 12-month rent cap. **VIC** (25 Nov 2025): Ban on no-fault fixed-term evictions, **90-day** rent increase notice. **QLD**: 12-month rent cap attached to the *property*, rent-bidding ban. **WA**: 12-month cap, rent-bidding ban, 14-day pet default ($350 max pet bond). **SA** (1 Jan 2026): Mandatory statewide Form A1 rental application. | `src/data/australianLegalReference.ts` (`STATE_TENANCY_REFORM_RULES`), `src/data/australianLegalData.ts`, `src/components/ForumLimitCheckerSection.tsx` |
| **04** | **Fair Work "Closing Loopholes" Reforms** (*Fair Work Act 2009 (Cth)*) | **1 Jan 2025 & 26 Aug 2025** | Federal / National | **$100,000 Fair Work Small Claims Cap** (`s 548` — up from $20,000), **Criminalisation of Intentional Wage Theft** (commenced 1 Jan 2025), **Small Business (<15 employees) Right to Disconnect** (commenced 26 Aug 2025), strict **21-day** unfair dismissal / general protections bar with *Acts Interpretation Act s 36(2)* weekend rollover. | `src/utils/australianDeadlines.ts`, `src/data/australianLegalData.ts` |
| **05** | **Uniform Defamation Reforms (Stage 1 & Stage 2 Part A/B)** | **2024 – 2025** | NSW, VIC, QLD, ACT, TAS, NT (noting SA/WA partial alignment) | Mandatory Concerns Notice (`s 12A`), Serious Harm threshold (`s 10A/10B`), Stage 2 digital intermediary **7-day takedown safe harbour**, non-party takedown orders, and **absolute privilege for reports to police**. | `src/utils/australianDeadlines.ts`, `src/data/australianLegalReference.ts` (`defamation-stage2-2025`) |
| **06** | **2025–2026 Australian Court Generative AI Practice Directions** | **Feb 2025 – Apr 2026** | All 9 Jurisdictions | Encodes **Federal Court `GPN-AI` (16 Apr 2026)**, **ART 2026 AI Practice Direction**, **NSW SC Gen 23 / UCPR r 35.3B / NCAT PD 7 / PIC13**, **VIC SC Gen 25**, **QLD PD 5/2025 & QCAT PD 10/2025**, **FCFCOA PD-AI**, and **SA Supreme Court AI Guidelines**. Automatically stamps a Human-Authorship & Zero-AI Compliance Certificate onto standalone Affidavit PDFs. | `src/data/australianLegalData.ts`, `src/utils/affidavitPdf.ts` |
| **07** | **High Court Audio/Video Admissibility — *Potter v The King* [2026] HCA 25** | **2026** | National | Integrated with all 9 jurisdictions' *Surveillance Devices Acts* and Uniform Evidence Act `s 138(3)` discretionary exclusion test inside the Audio/Video Recording Excerpt Log and Transcript Excerpt Schedule PDF. | `src/data/australianLegalReference.ts`, `src/components/RecordingExcerptLogSection.tsx`, `src/utils/filingPdfs.ts` |
| **08** | **Versioned Australian Statutory Court Interest Rate Schedule** | **H1 2026 – H1 2027** | All 9 Jurisdictions | Harmonised `RBA Cash Rate + 4%` (Pre-Judgment) and `+ 6%` (Post-Judgment) presets: H1 2026 (`7.60%`), H2 2026 (`8.35%` pre / `10.35%` post), H1 2027 (`8.85%` pre / `10.85%` post), plus **VIC fixed 10.00%** (*Penalty Interest Rates Act 1983 s 2*) and **WA fixed 6.00%**. Automatic date rollover on 1 Jan 2027. | `src/data/statutoryRates.ts`, `src/components/ClaimCalculatorSection.tsx` |
| **09** | **Versioned 9-Jurisdiction Court & Tribunal Filing Fee Schedule** | **FY 2025–26 / 2026–27** | All 9 Jurisdictions | Indicative individual Standard vs Concession / Reduced fees and Hardship Waiver availability across NCAT, Local Court NSW, VCAT, VIC Magistrates, QCAT, QLD Magistrates, WA Magistrates/SAT, SACAT, SA Magistrates, TASCAT, TAS Magistrates, ACAT, ACT Magistrates, NTCAT, NT Local Court, FWC, FCFCOA (including Divorce reduced-fee exception), and Federal Court. | `src/data/statutoryRates.ts`, `src/components/FeeWaiverHelperSection.tsx` |
| **10** | **AFSA Bankruptcy Notice Threshold Reform Note** | **Current ($10k) -> 1 Jul 2027 ($20k)** | Federal / National | Post-Hearing Enforcement Tracker flags the current **$10,000** AFSA Bankruptcy Notice minimum alongside the legislated **1 July 2027** increase to **$20,000** and 28-day compliance window. | `src/components/PostHearingTrackerSection.tsx` |

---

## 3. Semi-Annual Maintenance Calendar (Recommended Governance)

To keep Court Buddy commercially accurate year-round, perform a deterministic 2-hour data pack update twice per year:
1. **January 15 Review:** Update `src/data/statutoryRates.ts` with the RBA December Cash Rate Target (`H1` pre-judgment `+4%` and post-judgment `+6%` rates) and verify any 1 January statutory commencements.
2. **July 15 Review:** Update `src/data/statutoryRates.ts` with the RBA June Cash Rate Target (`H2` rates) AND refresh all 9 jurisdictions' 1 July CPI-indexed Court & Tribunal filing fee schedules (`AUSTRALIAN_FILING_FEE_SCHEDULES`).
3. Run `npm test && npm run lint && npm run build && npm run build:portable` and tag a new release.
