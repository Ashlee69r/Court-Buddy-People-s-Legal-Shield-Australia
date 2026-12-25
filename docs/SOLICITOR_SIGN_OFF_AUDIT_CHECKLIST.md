# Court Buddy Australia — Practising Solicitor Review & Sign-Off Protocol

**Document Purpose:** Commercial Launch & Valuation Inflection Checklist (Target: Australian Practising Solicitors across NSW, VIC, QLD, WA/SA/TAS/ACT/NT, and Federal/FCFCOA/FWC)  
**Target Codebase:** Court Buddy Australia v3.0 (100% Deterministic, Zero-AI Legal Operations Engine)

---

## 1. Review Scope & Legal Risk Boundary

Court Buddy provides **structured procedural information and local document organisation** — it does **not** provide legal advice, does **not** establish a solicitor-client relationship, and contains **zero generative AI**.

Independent review by Australian practising solicitors focuses on five high-risk areas where inaccurate procedural information could prejudice a self-represented litigant (SRL):
1. Statutory limitation periods & weekend rollover rules
2. Jurisdictional monetary caps & forum routing
3. Family violence, privacy, and contempt safeguards (`s 102NA`, `s 114Q`, *Harman* undertaking)
4. Affidavit admissibility, witnessing, and 2025–2026 Non-AI Practice Direction certificates
5. Court filing fee waiver rules & post-judgment enforcement safeguards

---

## 2. Structured Jurisdiction Sign-Off Matrix

| Review Domain | Exact Code Modules to Inspect | Verification Criteria | Reviewer Initials & Date |
|---|---|---|---|
| **A. Statutory Limitations & Appeals (All 9 Jurisdictions)** | `src/utils/australianDeadlines.ts` | Confirm contract, tort, personal injury, defamation (1 yr + 56-day Concerns Notice extension), Fair Work (21-day Day-0 & *AIA s 36(2)* rollover), *FLA s 44(3)/(5)* (12m/2y), Statutory Privacy Tort (1y awareness / 3y occurrence), and state appeal windows. | `[ ] Verified` |
| **B. Monetary Caps & Tenancy Reforms** | `src/data/australianLegalReference.ts` (`JURISDICTION_FORUM_LIMITS`, `STATE_TENANCY_REFORM_RULES`) | Confirm NCAT/VCAT/QCAT/SAT/SACAT/TASCAT/ACAT/NTCAT and Local/Magistrates/District/County Court monetary caps + 2025–2026 state tenancy reform summaries (NSW 19 May 2025, VIC 25 Nov 2025, QLD/WA 12m caps, SA Form A1). | `[ ] Verified` |
| **C. Evidence, Hearsay & Privacy Scanners** | `src/utils/admissibilityAuditor.ts`, `src/utils/privacyScanner.ts` | Verify deterministic rules for hearsay (`s 59`), opinion (`s 76`), settlement privilege (`s 131`), client legal privilege (`s 118–119`), indirect speech (*Watson v Foxman*), TFN/Medicare/DOB detection, and *FLA Part XIVB s 114Q* non-publication flag. | `[ ] Verified` |
| **D. 2025–2026 Non-AI Certificates & Affidavit PDF** | `src/data/australianLegalData.ts`, `src/utils/affidavitPdf.ts` | Verify current Practice Direction citations (`NSW SC Gen 23`, `VIC SC Gen 25`, `QLD PD 5/2025`, `Federal Court GPN-AI`, `FCFCOA PD-AI`, `NCAT PD 7`, `QCAT PD 10/2025`) and jurat witnessing block wording. | `[ ] Verified` |
| **E. Safeguards (*Harman*, `s 102NA`, Surveillance)** | `src/components/SubpoenaTrackerSection.tsx`, `src/components/CrossExaminationPlanner.tsx`, `src/components/RecordingExcerptLogSection.tsx` | Verify *Hearne v Street* (2008) 235 CLR 125 *Harman* undertaking wording, *FLA s 102NA* personal cross-examination prohibition flag, and state *Surveillance Devices Act* + *Potter v The King* [2026] HCA 25 guidance. | `[ ] Verified` |
| **F. Proof Matrices (9 Cause-of-Action Templates)** | `src/data/australianLegalReference.ts` (`PROOF_MATRIX_TEMPLATES`) | Review elements for Contract/Debt, ACL Consumer Guarantee, Residential Tenancy, Fair Work Unfair Dismissal, Intervention/AVO, Negligence, 2025 Family Law Property, 2025 Statutory Privacy Tort, and Stage 2 Defamation. | `[ ] Verified` |
| **G. Official Fillable Forms & Formal Offers** | `src/utils/officialCourtForms.ts`, `src/components/CalderbankBuilderSection.tsx`, `src/utils/filingPdfs.ts` | Verify 6 pre-built AcroForm PDFs clearly state they are structured preparation drafts (and verify current court form codes), plus *Calderbank* / Offer of Compromise & *Cachia v Hanes* SRL costs guidance. | `[ ] Verified` |
| **H. Statutory Interest & Filing Fees** | `src/data/statutoryRates.ts` | Confirm `H1 2026 / H2 2026 / H1 2027` RBA +4%/+6% rates, VIC 10%, WA 6%, and FY 2025–26/2026–27 Registry filing fee & concession waiver schedules. | `[ ] Verified` |
| **I. Post-Hearing Stay & Enforcement Warnings** | `src/components/PostHearingTrackerSection.tsx`, `src/components/InterlocutoryBuilderSection.tsx` | Confirm **No Automatic Stay on Appeal** safeguard, *Alexander v Cambridge Credit* stay criteria, Tribunal Certified Money Order registration, and AFSA $10k (to $20k on 1 Jul 2027) Bankruptcy Notice threshold. | `[ ] Verified` |
| **J. Legal Disclaimer & Consumer Law Compliance** | `index.html`, `src/App.tsx`, all PDF footers | Confirm prominent, unambiguous non-legal-advice notices complying with Legal Profession Uniform Law (*unqualified legal practice* boundaries) and Australian Consumer Law. | `[ ] Verified` |

---

## 3. Recommended Review Engagement Budget (AUD)

| Jurisdiction Panel | Est. Review Effort | Est. Fixed Fee (AUD ex GST) |
|---|---|---|
| **NSW + Federal Civil / FWC Solicitor** | 6–8 hours | $2,800 – $4,000 |
| **VIC + QLD Civil / Tenancy Solicitor** | 5–6 hours | $2,200 – $3,200 |
| **Accredited Family Law Specialist (FCFCOA / `s 102NA` / `s 114Q`)** | 4–6 hours | $2,400 – $3,600 |
| **Smaller Jurisdictions Spot Audit (WA, SA, TAS, ACT, NT)** | 4–5 hours | $1,800 – $2,600 |
| **Total National Sign-Off Budget** | **19–25 hours** | **$9,200 – $13,400 AUD** |

Completing this sign-off unlocks institutional procurement with Australian CLCs, Legal Aid Commissions, and Access-to-Justice Law Foundation grant committees.
