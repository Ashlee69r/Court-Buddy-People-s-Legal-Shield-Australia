# Court Buddy — People's Legal Shield Australia

A **100% local, offline-capable, zero-AI-hallucination** court preparation workspace for Australian self-represented litigants across all **9 Australian jurisdictions** (`NSW`, `VIC`, `QLD`, `WA`, `SA`, `TAS`, `ACT`, `NT`, and `Commonwealth / Federal`).

All case data, attached evidence files, cryptographic SHA-256 hashes, and merged PDF Court Books are generated and stored **exclusively inside your browser** (`localStorage` + `IndexedDB` + Web Crypto API). Nothing is ever uploaded to external servers.

## Core Capabilities

- **60-Second Plain-English Matter Triage Wizard**: Matches your dispute type, claim value, and incident date to the lowest-cost Australian tribunal or court tier with live statutory limitation checks.
- **5-Stage Grouped Case Operations Hub (22 Procedural Tools)**:
  1. *Strategy, Caps & Claims*: Claim & Interest Calculator, Forum Cap Checker, Statutory Limitation Calculator (all 9 jurisdictions including **Fair Work 21-day** Day-0 & **weekend rollover** under *Acts Interpretation Act s 36(2)*, **Family Law Act `s 44(3)` & `s 44(5)`** 12-month/2-year property limits, and Defamation single-publication & 56-day Concerns Notice rules), Cause-of-Action Proof Matrix, Scott Schedule.
  2. *Pre-Action & Settlement*: **Jurisdiction-Specific Pre-Action Letter of Demand** (*Civil Dispute Resolution Act 2011 (Cth)*, *VIC CPA Overarching Obligations*, *FCFCOA Schedule 1 & s 60I*, *SA UCR r 61.7* + A4 PDF), `s 131` **Calderbank & 9-Jurisdiction Formal Offer of Compromise Builder** (`NSW UCPR r 20.26`, `VIC Order 26`, `QLD UCPR r 353`, `FED FCR r 25.01` + PDF export & *Cachia v Hanes* SRL costs guide), Consent Orders / Short Minutes of Order (including 1-click **Directions Timetable** preset & A4 PDF), Fee Waiver & Financial Hardship Worksheet (PDF + Federal Regulations 2022 Divorce reduced-fee notice).
  3. *Evidence & Objections*: **Opposing Affidavit Objections Schedule** (8-ground Evidence Act playbook + spoken Bench scripts), Contradiction Matrix, Discovery & Notice to Produce, Subpoena Tracker (with *Harman* undertaking & 1-click **Subpoena Service Cover Letter & Conduct Money PDF**), Audio/Video Surveillance Devices Act Log (**2026 *Potter v The King* [2026] HCA 25** & Uniform Evidence Act `s 138` admissibility guide + 1-click **Transcript Excerpt Schedule PDF**).
  4. *Advocacy & Hearing*: Witness Roster & Cross-Examination Script (*Browne v Dunn* audit, **Family Law Act `s 102NA`** personal cross-examination ban safeguard & 1-click Bar-table Script PDF export), Written Submissions Builder, Interlocutory Application Builder (including **Stay of Execution (Pending Appeal / Set-Aside)** under *Alexander v Cambridge Credit* + Supporting Affidavit PDF), Court Directions Timetable (`.ics` export), and In-Court Notes & Exhibit Tender Log (**1-click Hearing Attendance Note PDF**).
  5. *Filing, Costs & Orders*: Australian E-Filing Portals & PDF Spec Guide, Proof of Service Log (**Corporations Act `s 109X`**, email consent & **Evidence Act `s 160`** 7-working-day postal safeguards + Affidavit of Service PDF), *Cachia v Hanes* SRL Disbursements Schedule, Post-Hearing Appeal & Enforcement Tracker (**AFSA $10,000 Bankruptcy Notice** threshold, No Automatic Stay on Appeal warning, Tribunal Order Registration guide & 1-click **Post-Judgment Payment Demand PDF**).
- **Merged Court Book PDF with Clickable Bookmarks & Hyperlinked TOC**: Merges Cover Sheet, multi-page Table of Contents (with clickable `/Link` annotations), Exhibit Divider Tabs, and attached user PDFs/images into a single consecutively paginated A4 PDF with ISO 32000-1 `/Outlines` bookmark tree (`pdf-lib`).
- **SHA-256 Local Evidence File Vault, Live Integrity Audit & Certificate**: Automatically hashes every attached exhibit via Web Crypto API, includes a **1-Click "Verify Vault Hashes"** live forensic check, cleans up orphaned IndexedDB blobs on deletion, syncs exact PDF page counts, supports offline canvas image redaction, and exports a Uniform Evidence Act `s 48 / s 146` Chain-of-Custody Integrity Certificate PDF.
- **100% Local SMS, WhatsApp & Email Exhibit Formatter**: Converts WhatsApp `.txt` exports, `.eml` email files, or pasted SMS logs into consecutively numbered, paginated A4 exhibit PDFs and seals them directly into the local Evidence Vault.
- **Affidavit Builder with 2025–2026 Non-AI Compliance Certificate, Admissibility Auditor & Privacy Scanner**: Stamps a jurisdiction-accurate **Human-Authorship & Generative AI Non-Use Compliance Certificate** (`NSW SC Gen 23 / UCPR r 35.3B`, `VIC SC Gen 25`, `QLD PD 5/2025`, `FCFCOA PD-AI`) onto standalone Affidavit PDFs; flags hearsay (`s 59`), opinion (`s 76`), settlement privilege (`s 131`), client legal privilege waiver (`s 118–119`), indirect speech (*Watson v Foxman*), sensitive identifiers (TFN, Medicare, BSB/account, DOB), and **Family Law Act Part XIVB / s 114Q** non-publication restrictions.
- **Live Hearing Countdown Banner**: Prominent Mission Briefing countdown tracking days, hours, and minutes until your scheduled Australian sitting (with customizable start time, inline date/time editor, 1-click timed `.ics` calendar reminder export, urgency indicators, and 1-click Duty Lawyer Card launch).
- **Hearing Room Console Pro**: Distraction-free Bar-table cockpit with speaking timer presets (`2m`/`3m`/`5m`/`10m`), Oral Script, Submissions, Objections + Instant 6-Ground Cheat Card, Witness Qs, Contradictions, live Court Book Exhibit Tender Lookup, and 1-click Duty Lawyer Card access.
- **One-Click Morning Mention Duty Lawyer & Legal Aid Barrister Card (1-Page PDF + Copy Text)**: Compact executive summary formatted for 5–10 minute morning mention handovers—featuring 90-second case posture, custom mention objective presets (*Seek Adjournment*, *Consent Timetable*, *Press Objections*), Legal Aid conflict-screen header, FASS / `s 60I` checks, live risk flags, Court Book anchor pinpoints, and tailored questions for Duty Counsel.
- **Litigant-in-Person Procedural Safeguards**: Ready-to-read McKenzie Friend oral leave request script (tailored to your court's spoken address), pre-filled NAATI Certified Interpreter & accessibility Registry booking request, and *Harman* / *Hearne v Street* (2008) 235 CLR 125 implied undertaking contempt-of-court safeguards across Subpoenas, Discovery, and Hearing Protocol.
- **1-Click Unbundled Lawyer Handover Brief (PDF)**: Distills your entire case file into a sharp 2–3 page executive consultation brief for a CLC or fixed-fee unbundled solicitor.
- **Official Court Form Auto-Fill & Editable AcroForm PDFs (`pdf-lib`)**: Generates 6 editable Australian court/tribunal AcroForm PDFs (NCAT, VCAT, QCAT, Local/Magistrates, FCFCOA, Fair Work) pre-populated from your matter, plus lets you upload any official blank government fillable PDF to smart-match and auto-fill fields 100% locally.
- **2025–2026 Australian Legislative Reforms & 9 Proof Matrices**: Encodes the **Statutory Tort for Serious Invasion of Privacy** (10 June 2025 — 1yr awareness / 3yr occurrence + 5-element Proof Matrix), **Family Law Amendment Act 2024** (economic abuse & companion animals Proof Matrix), **2025–2026 National Residential Tenancy Reforms** across all 9 jurisdictions, **Fair Work Closing Loopholes** ($100k Small Claims cap, Small Business Right to Disconnect, Criminalised Wage Theft), **Uniform Defamation Stage 2** (7-day takedown safe harbour & police report absolute privilege), **2026–2027 RBA Statutory Interest Rates**, and **FY 2025–26/2026–27 9-Jurisdiction Filing Fee & Concession Savings Schedules**.
- **Multilingual / CALD Courtroom Glossary & NAATI Interpreter Pack**: 16 key Australian courtroom terms in **Arabic, Mandarin, Vietnamese, Punjabi, and Hindi** with phonetic transliteration, courtroom tips, and a 1-click **NAATI Interpreter Briefing Sheet (.pdf)**.
- **CLC & Legal Aid Intake Bridge + Institutional Kiosk Co-Branding**: 1-click export of **CLASS-structured JSON**, **Actionstep/Clio CSV**, and a **CLC Triage Intake & Conflict-Check Dossier (.pdf)**, plus local **Institutional Co-Branding** stamping centre headers onto 1-Page Duty Lawyer Mention Cards & CLC Dossiers.
- **Security, USB Folder Sync & Multi-Format Offline Distribution**: Multi-Matter Vault, Quick-Lock Privacy Cover Screen (`Ctrl+Shift+L`), **AES-256-GCM encrypted `.json` backups** with **Direct USB / Local Folder Save** (File System Access API), strict static CSP headers (`public/_headers`), zero-install **Offline Windows Portable `.zip`**, and a ready-to-build **Tauri v2** native `.msi`/`.exe`/`.dmg` desktop scaffold (`/desktop-tauri/`).

## Documentation Suite

All product, engineering, valuation, legislative audit, litigant, and offline deployment guides live in `/docs/`:
- **[Product Requirements Document (PRD v3.0)](./docs/PRD_PRODUCT_REQUIREMENTS.md)** — Scope, personas, 9-jurisdiction requirements, NFRs, and completed roadmap
- **[Developer & Architecture Guide (v3.0)](./docs/DEVELOPER_ARCHITECTURE_GUIDE.md)** — Tech stack, verified 88-file / 52,435-LOC inventory, IndexedDB/AES-256-GCM/AcroForm/PDF engines & CI
- **[AUD Valuation & Commercial Model (v3.0)](./docs/AUD_VALUATION_AND_COMMERCIAL_MODEL.md)** — Replacement cost (AUD), IP valuation, AU market sizing (TAM/SAM/SOM), pricing & 3-year projections
- **[2025–2026 Australian Legal Reforms Register](./docs/LEGAL_REFORMS_2025_2026_REGISTER.md)** — Auditable mapping of every 2025–2026 statute, court Practice Direction, rate & fee update to exact source files
- **[Practising Solicitor Sign-Off Audit Checklist](./docs/SOLICITOR_SIGN_OFF_AUDIT_CHECKLIST.md)** — Structured external review protocol across NSW, VIC, QLD, Federal & smaller jurisdictions
- **[Native Desktop (Tauri v2), Security Hardening & CLC Kiosk Guide](./docs/NATIVE_DESKTOP_AND_SECURITY_DEPLOYMENT.md)** — Static CSP `_headers`, signed `.msi`/`.exe`/`.dmg` builds, USB sync & CLC kiosk playbook
- **[Self-Represented Litigant Field Guide (v3.0)](./docs/USER_AND_LITIGANT_QUICKSTART_GUIDE.md)** — Plain-English 7-step courtroom preparation handbook
- **[Offline Windows Portable Guide (v3.0)](./docs/WINDOWS_PORTABLE_GUIDE.md)** — Zero-install Windows 10/11 USB deployment & troubleshooting
- **[Complete Product & Strategy Reference](./docs/COURT_BUDDY_COMPLETE_GUIDE.md)** — Full procedural reference, competitor matrix, and go-to-market guide

## Run Locally, Test & Build Windows Portable

**Prerequisites:** Node.js 18+

```bash
npm install
npm run dev
```

Type-check, run the automated regression suite, build, and package the offline Windows Portable `.zip`:

```bash
npm run lint
npm test
npm run build
npm run build:portable
```

The standalone portable archive is written to `release/CourtBuddy-Australia-Windows-Portable.zip`.

---

*Information & Preparation Notice: Court Buddy provides structured Australian procedural information and local document organisation tools. It does not provide legal advice and does not replace a qualified Australian legal practitioner.*
