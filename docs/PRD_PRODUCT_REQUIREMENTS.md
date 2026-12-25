# Court Buddy — Product Requirements Document (PRD)

**Product Name:** Court Buddy — People's Legal Shield Australia  
**Document Version:** 3.0 (Complete National & Institutional Release)  
**Target Market:** Australia (All 9 Jurisdictions: NSW, VIC, QLD, WA, SA, TAS, ACT, NT, Federal/FCFCOA)  
**Architecture Model:** 100% Local-First, Offline-Capable Progressive Web App (PWA), Windows Portable USB Bundle & Tauri v2 Native Desktop Scaffold — Zero AI, Zero Cloud, Zero Telemetry  

---

## 1. Executive Summary

Court Buddy is a local-first court preparation, evidence management, and hearing-room operations workspace built specifically for Australian self-represented litigants (SRLs), McKenzie Friends, Community Legal Centres (CLCs), and Duty Lawyers.

Unlike generic document editors or cloud AI chatbots—which raise severe confidentiality, privilege-waiver, hallucination, and judicial non-AI compliance risks—Court Buddy operates **100% offline inside the user's browser, portable USB environment, or Tauri desktop shell**. Every statutory deadline, proof matrix, evidence exhibit index, admissibility rule, fillable court form, and court-ready A4 PDF filing is generated deterministically from curated 2025–2026 Australian statutory and procedural logic.

### Core Product Promise
1. **Zero-AI Judicial Safety:** Compliant with 2025–2026 Australian Supreme Court, Federal Court (`GPN-AI` 16 Apr 2026), ART, NCAT PD 7, QCAT PD 10/2025, VIC SC Gen 25, and FCFCOA Practice Notes restricting generative AI in affidavits and witness statements.
2. **Sovereign Local Privacy:** Sensitive family violence, criminal, tenancy, debt, privacy, and employment records never leave the user's device. Portable backups use client-side **AES-256-GCM** encryption (PBKDF2-SHA256, 250,000 iterations), direct **USB / Local Folder Save**, and strict `connect-src 'self'` CSP headers.
3. **Courtroom-Ready Outputs:** Generates ISO 32000-1 bookmarked Merged Court Books, Editable Official AcroForm PDFs, Witness Affidavits, Subpoena Cover Letters, Interlocutory Motions, Attendance Notes, NAATI Interpreter Briefing Sheets, CLC CLASS/Actionstep/Clio Triage Dossiers, and Co-Branded 1-Page Duty Lawyer Morning Mention Cards.

---

## 2. Problem Statement — The Australian Justice Gap

Across Australia, hundreds of thousands of everyday Australians appear without legal representation each year in:
- State civil & administrative tribunals (**NCAT, VCAT, QCAT, SAT, SACAT, TASCAT, ACAT, NTCAT**)
- Magistrates / Local Courts (small claims, debt recovery, intervention/AVO orders, minor civil disputes)
- Federal courts (**FCFCOA** family law, **Fair Work Commission**, **Administrative Review Tribunal**, **Federal Circuit & Federal Court**)

### Key Pain Points Solved
| Pain Point | Impact on SRLs | Court Buddy Solution |
|---|---|---|
| **Missed Statutory Deadlines** | Claims struck out permanently (e.g., 21-day Fair Work unfair dismissal, 12-month FCFCOA property limit, 1yr/3yr Statutory Privacy Tort dual bar, 28-day appeal windows). | Multi-jurisdiction Limitation & Appeal Calculator (11+ rules per jurisdiction) with automatic *Acts Interpretation Act* weekend statutory rollover + `.ics` calendar export. |
| **Inadmissible Evidence & Hearsay** | Affidavits rejected under Uniform Evidence Act (*hearsay, opinion, argument, legal conclusions*). | Real-time deterministic Admissibility & Hearsay Pre-Flight Scanner + **9 Evidence Proof Matrices** mapping legal elements to exhibits. |
| **Privacy & Publication Breaches** | Contempt/criminal exposure under *Family Law Act* Part XIVB (`s 114Q`), exposed TFNs/Medicare numbers. | Deterministic PII & Confidentiality Redaction Scanner before PDF export + offline canvas image redaction. |
| **Disorganised Bundles & Forms** | Magistrates adjourn or penalise SRLs with unpaginated screenshots, wrong court forms, and missing tabs. | Merged Court Book PDF compiler (`/Link` + `/Outlines` + SHA-256 hashes) + **6 Editable Official AcroForm PDFs** & custom blank government PDF local auto-fill. |
| **Language & Institutional Handover Friction** | CALD litigants struggle with legal terms; Duty Lawyers lose 20 minutes reconstructing chaotic files. | **5-Language CALD Courtroom Glossary** + NAATI Briefing PDF, **Co-Branded 1-Page Duty Lawyer Mention Card**, and **CLC CLASS/Actionstep/Clio Intake Bridge**. |

---

## 3. Target User Personas

### Persona A: Primary — Self-Represented Litigant (SRL)
- **Profile:** Individual navigating NCAT/VCAT/QCAT tenancy/consumer dispute, Local Court debt/motor claim, FCFCOA parenting/property matter, AVO/intervention order, Statutory Privacy Tort, Defamation, or Fair Work claim.
- **Needs:** Plain-English guidance, rapid triage, structured chronology, WhatsApp/SMS evidence formatting, official fillable court forms, and error-free A4 PDFs.
- **Constraints:** High stress, limited budget (relying on our 9-jurisdiction Filing Fee & Concession Savings schedule), often working from a home Windows laptop or library/shared PC.

### Persona B: Secondary — Duty Lawyer / CLC Paralegal / McKenzie Friend
- **Profile:** Legal Aid duty solicitor or Community Legal Centre volunteer with 10–15 minutes per client before a morning mention list.
- **Needs:** Instant structured case snapshot (conflict check, parties, orders sought, key chronology, exhibits, urgent deadlines) and direct CLASS / Actionstep / Clio CSV or JSON handoff.
- **Key Features:** **Co-Branded 1-Page Morning Mention Duty Lawyer Card**, **CLC Intake Bridge**, and **Merged Court Book** export.

### Persona C: Tertiary — Regional / CALD / Family Violence Support Worker
- **Profile:** Caseworker supporting vulnerable or CALD clients in regional/remote Australia with unreliable internet or device safety concerns.
- **Needs:** 100% offline operation, zero cloud trace, 5-language CALD courtroom glossary & NAATI interpreter briefing PDF, direct USB encrypted `.json` handover, and immediate **Quick-Exit / Safety Lock** capability.

---

## 4. Product Scope & Functional Requirements

Court Buddy organises **25+ integrated procedural tools** across **5 structured workspaces**, governed by a persistent Multi-Matter Vault (supporting unlimited separate legal matters).

### Workspace 1: Start & Case Setup (`overview`)
- **FR-1.1 Matter Command Dashboard:** Multi-matter switcher, live hearing countdown banner, readiness tracker, and active jurisdiction banner.
- **FR-1.2 60-Second Guided Triage Wizard:** Captures jurisdiction (9 Australian states/territories/federal), forum tier, dispute category, party roles, orders sought, and safety flags.
- **FR-1.3 Australian Jurisdiction, Forum Cap & 2025–2026 Tenancy Reform Checker:** Monetary ceilings, e-filing portal guides, surveillance/recording legality rules per state, and an automatic **2025–2026 Residential Tenancy Reform Check** card across all 9 jurisdictions.
- **FR-1.4 Limitation & Statutory Deadline Calculator:** 11+ statutory causes per jurisdiction covering contract, tort, defamation (Stage 2 7-day takedown safe harbour & police report absolute privilege), **Statutory Privacy Tort (10 June 2025 — 1yr awareness / 3yr occurrence)**, Fair Work (21-day + $100k Small Claims cap + 1 Jan 2025 Wage Theft + 26 Aug 2025 Small Business Right to Disconnect), family law property (*FLA s 44(3)/(5)*), and appeal windows with weekend statutory rollover.
- **FR-1.5 Fee Waiver, Financial Hardship & 9-Jurisdiction Filing Fee Schedule:** Statutory court fee reduction/exemption worksheet paired with a **versioned FY 2025–26 / 2026–27 9-jurisdiction indicative Filing Fee & Concession Savings table**.

### Workspace 2: Evidence & Timeline (`evidence`)
- **FR-2.1 Binary Evidence Vault (IndexedDB) + SHA-256 Integrity:** Stores PDFs, images, and documents locally with cryptographic SHA-256 hashes, 1-click live hash verification, Chain-of-Custody Certificate PDF (`s 48 / s 146`), and automatic orphan cleanup.
- **FR-2.2 Master Chronology & Quick-Add Milestone:** Unified timeline combining events, exhibits, and court directions, featuring an inline **Quick-Add Milestone** toolbar with 4 Australian court presets synced directly to `.ics` calendar export.
- **FR-2.3 WhatsApp / SMS / Email Exhibit Formatter:** Parses exported chat logs and `.eml` files into chronological, timestamped, court-presentable A4 PDF exhibits sealed directly into the Evidence Vault.
- **FR-2.4 Audio / Video Recording Excerpt Log:** Timestamped excerpt schedule with deponent custody certification PDF export + 2026 High Court *Potter v The King* [2026] HCA 25 and Uniform Evidence Act `s 138(3)` admissibility checklist.
- **FR-2.5 Evidence Proof Matrix (9 Templates):** Maps required legal elements against uploaded exhibits across 9 causes of action, including **2025 Family Law Property (Economic Abuse & Pets)**, **2025 Statutory Tort for Serious Invasion of Privacy**, and **Stage 2 Uniform Defamation**.

### Workspace 3: Court Filings & Papers (`documents`)
- **FR-3.1 Affidavit & Witness Statement Builder:** Numbered-paragraph drafting with annexure auto-labelling, **2025–2026 Human-Authorship & Non-AI Compliance Certificate**, real-time **Admissibility & Hearsay Pre-Flight Scanner**, **PII / Part XIVB (`s 114Q`) Privacy Scanner**, and A4 court-formatted PDF export.
- **FR-3.2 Official Court Form Auto-Fill (`pdf-lib` `PDFForm`):** Generates **6 editable Australian AcroForm PDFs** (NCAT, VCAT, QCAT, Local/Magistrates, FCFCOA, Fair Work) pre-populated from the active matter, plus local upload & smart auto-fill of arbitrary blank official government fillable PDFs.
- **FR-3.3 Merged Court Book & Tender Bundle Compiler:** Merges cover sheet, hyperlinked Table of Contents (`/Link`), chronological index, affidavits, and binary PDF/image exhibits into a single continuously paginated ISO 32000-1 PDF with `/Outlines` sidebar bookmarks.
- **FR-3.4 Interlocutory Application & Notice of Motion Builder:** 6 Australian motion templates including *Stay of Execution Pending Appeal* (*Alexander v Cambridge Credit*) with supporting affidavit scaffold PDFs.
- **FR-3.5 Subpoena & Notice to Produce Tracker:** Tracks issuing, service, conduct money, *Harman* implied undertaking obligations, and generates 1-click **Subpoena Cover Letter PDFs**.
- **FR-3.6 Quantum / Claim & Versioned Statutory Interest Calculator:** Calculates damages plus **2026–2027 RBA statutory interest presets** (H1 2026 `7.60%`, H2 2026 `8.35%`/`10.35%`, H1 2027 `8.85%`/`10.85%`, VIC `10.00%`, WA `6.00%`).
- **FR-3.7 Service Log, Pre-Action Demand & Calderbank Composer:** Tracks `s 160` postal / `s 109X` corporate service + Affidavit of Service PDF, Pre-Action Demand PDF, and `s 131` Calderbank / 9-Jurisdiction Formal Offer of Compromise PDF.

### Workspace 4: Hearing Day & Advocacy (`hearing`)
- **FR-4.1 Hearing Countdown & Co-Branded Morning Mention Duty Lawyer Card:** Countdown checklist plus 1-click **1-Page Duty Lawyer Mention Card PDF** supporting optional **CLC / Legal Aid institutional masthead co-branding**.
- **FR-4.2 Oral Submission Outline & Bench Objection Drills:** Structured opening/closing outline builder plus 8 interactive courtroom objection & judicial questioning drills.
- **FR-4.3 Full-Screen Hearing Room Console Pro:** High-contrast Bar-table cockpit with speaking timer presets, live exhibit pin-board, and quick-reference objection responses.
- **FR-4.4 Hearing-Day Attendance Notes & CALD / NAATI Safeguards:** Live exhibit tender & MFI logging with Attendance Note PDF, McKenzie Friend oral leave script, and **5-Language CALD Courtroom Glossary** (Arabic, Mandarin, Vietnamese, Punjabi, Hindi) + **1-Click NAATI Interpreter Briefing Sheet PDF**.

### Workspace 5: Post-Hearing, Institutional Bridge & Safety (`posthearing`)
- **FR-5.1 Post-Hearing Orders, Appeal & Enforcement Tracker:** Judgment compliance, **No Automatic Stay on Appeal** safeguard, Tribunal Certified Money Order registration, AFSA $10,000 Bankruptcy Notice threshold (noting 1 July 2027 $20,000/28-day reform), and 1-click **Post-Judgment Payment Demand PDF**.
- **FR-5.2 CLC & Legal Aid Practice Management Intake Bridge:** Exports **CLASS-structured JSON** (`court-buddy-au-clc-intake-v1`), **Actionstep / Clio / LEAP CSV**, and a printable **CLC Triage & Conflict-Check Dossier PDF**, with local Institutional Kiosk Co-Branding settings.
- **FR-5.3 Encrypted Vault Backup & Direct USB Folder Save:** Exports/imports the workspace as a password-protected **AES-256-GCM** encrypted `.json` file, with native **File System Access API Direct USB / Local Folder Save** (and automatic fallback download).
- **FR-5.4 Safety & Support Directory:** Australian crisis, Legal Aid, CLC, and family violence protection resources (`s 102NA` cross-examination ban notice) + Quick-Lock Privacy Cover Screen (`Ctrl+Shift+L`).

---

## 5. Non-Functional Requirements (NFRs)

| Category | Requirement | Verification Target |
|---|---|---|
| **Privacy & Data Sovereignty** | Zero outbound network requests for user data; zero analytics; zero AI SDKs or backend servers; strict `connect-src 'self'` CSP (`public/_headers`). | Verified via static header audit & pruned `package.json`. |
| **Security & Cryptography** | Encrypted backups use Web Crypto API `PBKDF2-SHA256` (250,000 iterations) + `AES-256-GCM` with random 16-byte salt & 12-byte IV. Exhibits hashed with `SHA-256`. | Verified via automated `npm test` regression suite. |
| **Offline & Portability** | Full SPA offline support via PWA Service Worker, standalone Windows 10/11 Portable `.zip`, AND ready-to-build Tauri v2 desktop scaffold (`/desktop-tauri/`). | Verified via `npm run build:portable` + archive integrity test. |
| **Legal Disclaimer Integrity** | Clear non-legal-advice notice across UI and exported documents; deterministic non-AI compliance certificate. | Verified across UI header and PDF footers. |
| **UI Craft & Accessibility** | WCAG AA contrast, zero `window.alert/confirm/open`, keyboard-accessible modals, clean institutional legal typography (zero decorative pills or pulsing status lights). | Audited via static UI check (`ZERO_UI_VIOLATIONS`). |
| **Performance** | Cold load < 1.5s locally; PDF compilation for 20-exhibit Court Book < 3s on standard Windows laptop. | Measured against Vite 8 production bundle. |

---

## 6. Success Metrics & KPIs (Post-Launch)

- **Case Readiness Completion Rate:** % of users completing Triage + >=3 Chronology events + >=1 Affidavit, Official Form, or Court Book export (Target: >=60%).
- **Courtroom Export Adoption:** % of active matters generating at least one A4 court PDF (Affidavit, Merged Court Book, Official Form, or Duty Lawyer Card) (Target: >=70%).
- **Zero Data-Loss Reliability:** 100% round-trip fidelity on AES-256-GCM backup/restore across browser sessions and portable USB migrations.
- **Institutional Adoption (B2B/B2G):** Number of Australian CLCs, university legal clinics, and Duty Lawyer teams adopting the Windows Portable / CLC Co-Branded Kiosk bundle.

---

## 7. Phased Product Roadmap Status

### Phase 1 — Production Baseline (COMPLETE)
- All 9 Australian jurisdictions, 5 workspaces, 22+ core tools, 15+ deterministic PDF generators, AES-256-GCM backup, IndexedDB binary vault, PWA offline manifest, and Offline Windows Portable `.zip`.

### Phase 2 — Commercial Hardening & Statutory Currency (ENGINEERING COMPLETE)
- Versioned 2026–2027 RBA statutory interest rate pack & FY 2025–26/2026–27 9-jurisdiction court filing fee schedules (`src/data/statutoryRates.ts`).
- Full 2025–2026 Australian legislative update suite (Statutory Privacy Tort, Family Law Amendment Act 2024, National Residential Tenancy Reforms, Fair Work Closing Loopholes, Uniform Defamation Stage 2, 2026 Court AI Practice Directions).
- Automated deterministic regression test suite (`npm test`) & GitHub Actions CI (`.github/workflows/ci.yml`).
- Pruned unused starter dependencies (`@google/genai`, `express`, `dotenv`) & added strict static CSP headers (`public/_headers`).
- Solicitor Sign-Off Audit Checklist (`docs/SOLICITOR_SIGN_OFF_AUDIT_CHECKLIST.md`) ready for external practising solicitor engagement.

### Phase 3 — Native Desktop, Form-Fill, CALD & Institutional Expansion (COMPLETE)
- Official fillable court PDF form population (`pdf-lib` `PDFForm`) for 6 standard Australian templates + arbitrary blank government PDF local auto-fill.
- 5-Language CALD Courtroom Glossary (Arabic, Mandarin, Vietnamese, Punjabi, Hindi) & 1-click NAATI Interpreter Briefing Sheet PDF.
- CLC & Legal Aid Intake Bridge (CLASS JSON, Actionstep/Clio CSV, Conflict-Check Dossier PDF) + Institutional Kiosk Co-Branding.
- Direct USB / Local Folder Save (File System Access API) + Tauri v2 native `.msi`/`.exe`/`.dmg` desktop scaffold (`/desktop-tauri/`).
- **Remaining External Go-Live Gate:** Independent Australian practising solicitor review sign-off + Authenticode/Apple code-signing certificate provisioning at commercial launch.
