# Court Buddy — People's Legal Shield Australia
## Complete Product, Architecture, Legal Reference, Competitive Benchmark & Go-To-Market Guide

---

## 1. Executive Summary & Mission

**Court Buddy — People's Legal Shield Australia** is a **100% local, offline-capable, deterministic legal preparation workspace** purpose-built for Australian self-represented litigants (SRLs) across all **9 Australian jurisdictions** (`NSW`, `VIC`, `QLD`, `WA`, `SA`, `TAS`, `ACT`, `NT`, and `Commonwealth / Federal`).

### Why Deterministic & 100% Local Matters in Australian Courts (2024–2026)
Between 2024 and 2026, Australian courts—including the **Supreme Court of NSW (Practice Note SC Gen 23)**, **Supreme Court of Victoria**, **Queensland Courts**, and the **Federal Circuit and Family Court of Australia (FCFCOA)**—issued strict Practice Directions prohibiting or severely restricting the use of Generative AI in drafting affidavits, witness statements, and expert reports, citing hallucinated authorities and compromised evidentiary reliability.

Court Buddy is engineered from the ground up around **zero-hallucination, sovereign-device architecture**:
- **Zero External Uploads / Zero Cloud Accounts**: Every affidavit paragraph, exhibit file, SHA-256 fingerprint, claim calculation, and merged Court Book PDF is processed entirely inside the user's own browser (`localStorage` + `IndexedDB` + Web Crypto API).
- **Zero Generative AI Hallucinations**: Every Evidence Act check (`s 59` hearsay, `s 76` opinion, `s 131` settlement privilege, `Watson v Foxman` direct speech), statutory limitation date, forum cap check, and PDF bookmark is 100% deterministic.
- **Courtroom-Ready Offline PWA**: Works without Wi-Fi or mobile signal inside concrete courtrooms, mediation rooms, and regional registries.

---

## 2. Complete Platform Architecture

### 2.1 Technology Stack
| Layer | Technology | Purpose |
|---|---|---|
| Frontend UI | React 19 + TypeScript + Vite 8 | Fast, type-safe modular SPA |
| Styling | Tailwind CSS v4 (Museum/Editorial) | Crisp high-contrast courtroom readability & print styles |
| PDF Generation (Structured Docs) | `jsPDF` | Affidavits, Submissions, Scott Schedules, Calderbank Letters, Objections Schedules, Integrity Certificates, Lawyer Handover Briefs |
| PDF Assembly & Bookmarks | `pdf-lib` | Merging local user PDFs/images into a single paginated Court Book with clickable `/Outlines` bookmark trees & `/Link` TOC annotations |
| Cryptography & Integrity | Web Crypto API (`crypto.subtle`) | `SHA-256` electronic evidence sealing (`s 48` / `s 146`) & `AES-256-GCM` + `PBKDF2` encrypted workspace backups |
| Local Persistence | `localStorage` + `IndexedDB` | Multi-matter workspace vault with auto-save + binary Evidence File Vault (up to 25 MB/file) |
| Offline & Calendar | PWA Service Worker + `.ics` Generator | Offline courtroom operation + native calendar reminders for filing & hearing deadlines |

### 2.2 Six Top-Level Workspaces
1. **Briefing (`MissionBriefing`)**:
   - Executive readiness dashboard with live hearing countdown, 10+ automated cross-workspace pre-hearing audits (Affidavit hygiene, uncited exhibits, forum cap breach, limitation expiry, privacy leaks, unpaid conduct money, overdue directions), **60-Second Matter Triage Wizard**, and **1-Click Unbundled Lawyer / Duty Lawyer Handover Brief (PDF)**.
2. **Case Intake (`CaseIntake`)**:
   - Matter Particulars, Jurisdiction & Court Tier Mapper, Pre-Hearing Procedural Readiness Checklist with dynamic urgency ranking, and the **5-Stage Grouped Case Operations Hub (22 Specialized Tools)**.
3. **Evidence Ledger (`EvidenceLedger`)**:
   - Chronological exhibit register with automatic Court Book page numbering, 1-click chronological renumbering (auto-remapping all citations across affidavits, submissions, claims, contradictions, and witness scripts), local IndexedDB File Vault with automatic **SHA-256 hashing & PDF page-count sync**, **Canvas Image Redaction tool**, **SMS / WhatsApp / Email Exhibit Formatter**, **Electronic Evidence Integrity Certificate PDF**, **Formal Citation Snippet Builder**, and **Merged Court Book PDF Generator with Clickable Bookmarks & Hyperlinked TOC**.
4. **Chronology (`ChronologyView`)**:
   - Unified master timeline merging exhibits, affidavit paragraphs, witness statements, service events, subpoenas, limitation deadlines, and court directions.
5. **Affidavit Builder (`AffidavitBuilder`)**:
   - First-person numbered paragraph editor with live deterministic **Australian Evidence Act Hygiene Engine** (flags hearsay `s 59`, opinion/conclusions `s 76`, without-prejudice `s 131`, indirect speech `Watson v Foxman`, legal submissions, third-person voice, unindexed exhibits), **Privacy & Redaction Pre-Flight Scanner** (TFN, Medicare, BSB/account, DOB, phone/email), version snapshots, and formal jurisdiction-specific A4 Affidavit PDF export with Jurat & JP Annexure Certificates.
6. **Courtroom Protocol (`CourtroomProtocol`)**:
   - Exact Bench forms of address (`Your Honour` / `Member` / `Senior Member` / `Commissioner` / `Registrar`), 3-minute oral mention script builder & rehearsal timer, **Interactive Bench Q&A & Objection Rehearsal Drill**, Courtroom Packing Checklist, In-Court Directions & Exhibit Tender Log, Plain-English Australian Legal Glossary, and **Distraction-Free Hearing Room Console Pro**.

---

## 3. Complete 5-Stage Case Operations Hub (22 Tools)

To eliminate cognitive overload for self-represented litigants, all 22 procedural tools inside Case Intake are organized into **5 clean procedural stages**:

### Stage 01 · Strategy, Caps & Claims
1. **Claim & Costs Calculator**: Line-item compensation/debt schedule + statutory pre-judgment interest engine + forum cap cross-check.
2. **Jurisdictional Monetary Limit & Forum Cap Checker**: Live comparison of your total claim against statutory caps across all 9 jurisdictions (Tribunals, Small Claims, Local/Magistrates, District/County, Supreme, Federal).
3. **Limitation Period & Statutory Deadline Calculator**: Statutory time-bar engine covering 21-day Fair Work unfair dismissal deadlines, tenancy, ACL consumer, contract debt, personal injury, defamation, and administrative review windows.
4. **Cause-of-Action Proof Matrix**: Maps required legal elements (e.g., Tenancy Repairs, ACL Major Failure, Contract Debt, Negligence) directly to your Affidavit paragraphs and Exhibits to expose evidentiary gaps before hearing.
5. **Scott Schedule & Contested Facts Matrix**: Side-by-side table comparing Applicant claim vs Respondent position, dollar gap, and rebuttal exhibit, with landscape A4 PDF export.

### Stage 02 · Pre-Action & Settlement
6. **Pre-Action Letter of Demand & Genuine Steps Notice**: Open correspondence PDF builder pre-filled from your Claim Schedule and Exhibits.
7. **Calderbank & Without-Prejudice Settlement Offer Builder**: Structured `s 131` costs-protection offer builder (deliberately excluded from open Court Book exports to preserve privilege!).
8. **Consent Orders & Short Minutes of Order (SMO)**: Enforceable settlement terms builder with instalment schedule, default acceleration clause, and dual signature blocks (A4 PDF).
9. **Fee Waiver & Financial Hardship Prep Sheet**: Fortnightly net surplus calculator and concession card eligibility worksheet for court fee waivers/reductions.

### Stage 03 · Evidence & Objections
10. **Opposing Affidavit Objections Schedule**: Paragraph-by-paragraph objection builder backed by an **8-Ground Australian Evidence Act Playbook** (`Relevance s 55`, `Hearsay s 59`, `Opinion s 76`, `Settlement Privilege s 131`, `Unfair Prejudice s 135`, `Authenticity/Provenance`, `Late Service/Procedural Fairness`, `Legal Submission/Argument`) with tailored spoken Bench scripts and landscape A4 Schedule of Objections PDF.
11. **Opposing Contradiction & Impeachment Matrix**: Logs opposing false claims alongside objective rebutting exhibits and `Browne v Dunn` cross-examination prompts (with 1-click send to Cross-Exam script).
12. **Discovery (List of Documents) & Notice to Produce**: Formal Parts 1–3 List of Documents and Notice to Produce with A4 PDF export.
13. **Subpoena & Summons Tracker**: Tracks subpoena addressees, conduct money payment status, last service dates, and return dates.
14. **Audio, Video & Transcript Excerpt Log**: Timestamped transcript log paired with live state-by-state **Surveillance Devices Act** consent warnings (`one-party` vs `all-party` jurisdictions).

### Stage 04 · Advocacy & Hearing
15. **Witness Roster, Statements & Cross-Examination Script**: Full witness contact log, witness statements, and ordered Examination-in-Chief (`s 37` non-leading) / Cross-Examination (`s 43`, `Browne v Dunn`) scripts.
16. **Written Submissions & Outline of Argument**: Numbered legal submissions linking statutory authorities to Affidavit paragraphs and exact Court Book page ranges (A4 PDF).
17. **Interlocutory & Adjournment Application Builder**: Generates interim applications, opponent consent request emails, and supporting affidavit templates for 5 common motions (Adjournment, Extension of Time, AVL/Phone Appearance, Set Aside Default Judgment, Substituted Service).
18. **Court Directions & Case Management Timetable**: Tracks judicial orders, 4:00 PM filing cut-offs, overdue alerts, and `.ics` calendar export.

### Stage 05 · Filing, Costs & Orders
19. **Australian E-Filing Portals & PDF Spec Guide**: Official registry URLs, PDF margin/size rules, file naming conventions, and indicative fee bands for all 9 jurisdictions.
20. **Proof of Service & Registry Filing Log**: Chronological log of every filing and service event with proof-of-service tracking and Affidavit of Service PDF export.
21. **SRL Disbursements Schedule (`Cachia v Hanes`)**: Separates genuinely recoverable out-of-pocket disbursements (filing fees, transcripts, subpoena conduct money, service fees) from non-recoverable personal time per High Court authority in *Cachia v Hanes* (1994) 179 CLR 403.
22. **Post-Hearing Outcome, Appeal Window & Enforcement Tracker**: Tracks judgment orders, statutory appeal deadlines (e.g., 14/21/28 days), balance owing, and state enforcement pathways (garnishee, writ of execution, examination notice).

---

## 4. Tier-1 Differentiating Capabilities (Built-In)

1. **Merged Court Book PDF with Clickable Bookmarks & Hyperlinked TOC**:
   - Assembles a Court Book Cover Sheet, Multi-Page Table of Contents, Section Divider Tabs, and every attached user PDF/Image exhibit into a single consecutively paginated A4 PDF (`pdf-lib`).
   - Embeds ISO 32000-1 **`/Outlines` PDF Bookmarks** (side panel navigation tree) AND clickable **`/Subtype /Link` TOC annotations** over every exhibit row—matching commercial e-brief platforms (`eBrief Ready`, `Bundledocs`) completely free and offline.
2. **Cryptographic SHA-256 Electronic Evidence Vault & Integrity Certificate**:
   - Computes a `SHA-256` cryptographic hash via Web Crypto API the instant a file is attached, auto-syncs the PDF's exact page count into the Evidence Ledger, and generates a formal **Uniform Evidence Act `s 48 / s 146` Electronic Evidence Integrity Certificate PDF**.
3. **100% Local SMS, WhatsApp & Email Exhibit Formatter**:
   - Parses raw **WhatsApp `.txt` exports**, **RFC 5322 `.eml` email files**, and **pasted SMS/iMessage transcripts**, allows live keyword/sender filtering, renders a clean consecutively numbered (`#001`, `#002`...) A4 Court Transcript PDF, and seals it directly into the local IndexedDB Evidence Vault with SHA-256 hash and synced page count.
4. **Hearing Room Console Pro**:
   - Distraction-free split-screen Bar-Table cockpit with live **Speaking Timer presets** (`2m`, `3m`, `5m`, `10m`), 5 switchable advocacy panels (**Oral Script**, **Submissions**, **Objections + Live 6-Ground Cheat Card**, **Witness Qs**, **Contradictions**), right-hand **Instant Court Book Lookup** showing live **Tender Status** (`Admitted` / `MFI` / `Objected` / `Pending`) with **1-Click Tender Pre-Fill**, and instant Bench Direction logging.
5. **60-Second Plain-English Australian Matter Triage Wizard**:
   - Guides distressed first-time litigants through 3 plain-English steps (Dispute + State → Estimated Value + Incident Date + Parties → Recommended Lowest-Cost Forum + Limitation Check), auto-configuring their entire workspace in under a minute.
6. **1-Click Unbundled Lawyer / Duty Lawyer Handover Brief (PDF)**:
   - Distills an entire complex workspace into a sharp 2–3 page Executive Consultation Brief designed for a 15-minute Duty Lawyer session, CLC appointment, or fixed-fee unbundled solicitor review, complete with a 5-point targeted legal review checklist.

---

## 5. All 9 Australian Jurisdictions Covered

| Code | Jurisdiction | Evidence Statute | Primary Tribunals & Courts | Legal Aid Information Line |
|---|---|---|---|---|
| **NSW** | New South Wales | *Evidence Act 1995 (NSW)* | NCAT, Local Court (Small Claims $20k / General $100k), District Court ($1.25M), Supreme Court | LawAccess NSW · `1300 888 529` |
| **VIC** | Victoria | *Evidence Act 2008 (Vic)* | VCAT, Magistrates' Court ($100k), County Court (Unlimited), Supreme Court | Victoria Legal Aid · `1300 792 387` |
| **QLD** | Queensland | *Evidence Act 1977 (Qld)* | QCAT ($25k), Magistrates Court ($150k), District Court ($750k), Supreme Court | Legal Aid Queensland · `1300 65 11 88` |
| **WA** | Western Australia | *Evidence Act 1906 (WA)* | SAT, Magistrates Court (Minor $10k / General $75k), District Court ($750k), Supreme Court | Legal Aid WA · `1300 650 579` |
| **SA** | South Australia | *Evidence Act 1929 (SA)* | SACAT, Magistrates Court (Minor $12k / General $100k), District Court, Supreme Court | Legal Services Commission SA · `1300 366 424` |
| **TAS** | Tasmania | *Evidence Act 2001 (Tas)* | TASCAT, Magistrates Court (Minor $5k / General $50k), Supreme Court | Tasmania Legal Aid · `1300 366 611` |
| **ACT** | Australian Capital Territory | *Evidence Act 2011 (ACT)* | ACAT ($25k), ACT Magistrates Court ($250k), ACT Supreme Court | Legal Aid ACT · `1300 654 314` |
| **NT** | Northern Territory | *Evidence (National Uniform Legislation) Act 2011 (NT)* | NTCAT ($25k), NT Local Court ($250k), NT Supreme Court | NT Legal Aid · `1800 019 343` |
| **FED** | Commonwealth / Federal | *Evidence Act 1995 (Cth)* | Fair Work Commission, ART, FCFCOA (Fair Work Small Claims $100k / Family & General), Federal Court | National Legal Aid / FWC · `1300 799 675` |

---

## 6. Privacy, Security & Data Governance

- **Zero-Server Architecture**: Court Buddy makes **zero outbound network requests** with user case data.
- **Quick-Lock Privacy Screen (`Ctrl+Shift+L`)**: Instantly masks the entire workspace behind a neutral cover screen (essential in public court foyers, shared family computers, or domestic violence matters) with optional session PIN.
- **Encrypted Portable Backups**: Users can export either a single matter or their entire Multi-Matter Vault as a password-protected **AES-256-GCM (PBKDF2 150,000 iterations)** `.json` file for USB/air-gapped backup or moving between devices.
- **Automated `s 131` Privilege Firewall**: Without-prejudice settlement & Calderbank drafts are strictly segregated and excluded from Compiled Court Book / Brief Pack exports.

---

## 7. Competitive Landscape Benchmark (Australia & Global)

Court Buddy sits in a uniquely underserved white space: **pro-grade litigation bundling + Australian SRL procedural guidance + 100% local privacy + zero AI hallucination risk**.

| Platform / Category | Primary Market | Key Strengths | Key Limitations vs. Court Buddy |
|---|---|---|---|
| **eBrief Ready** (AU) | Australian Barristers / Firms | Bookmarked electronic briefs, courtroom collaboration | Enterprise firm pricing ($400+/mo), cloud-hosted, no SRL guidance/triage/affidavit hygiene |
| **Bundledocs** (Global/AU) | Law Firms | Hyperlinked/bookmarked PDF bundling | Subscription SaaS, cloud upload required, bundling-only (no claims, objections, or hearing console) |
| **CaseLines** (Thomson Reuters) | Courts & Large Firms | Enterprise digital evidence presentation | Institutional procurement only; inaccessible to everyday SRLs |
| **Amica** (National Legal Aid AU) | Australian Family Law (Amicable) | Free government-backed parenting/property agreement tool | Amicable family splits only; stops where contested litigation begins |
| **Justice Connect / Legal Aid Portals** | Australian SRLs | Authoritative free guides & triage pathways | Static articles/checklists; no integrated evidence vault, court book bundler, or hearing console |
| **Courtroom5** (US) | US Pro Se Litigants | Litigation workflow & coaching | US federal/state law only ($59+/mo); incompatible with Australian Evidence Acts & tribunals |
| **LawPath / LegalVision** (AU) | Australian SMEs | Contract templates & lawyer marketplace | Commercial template focus, not contested tribunal/court litigation prep |
| **MyFamilyWizard / OurFamilyWizard** | Co-Parenting (Global) | Court-admissible co-parenting message logs | Parenting comms only; no affidavits, Scott Schedules, Court Books, or civil claims |
| **General AI Chatbots / Harvey** | Lawyers & Consumers | Fast text generation | **Restricted/banned in AU affidavits** (SC Gen 23), hallucination risk, cloud privacy exposure |
| **Court Buddy (Australia)** | **Australian SRLs, CLCs & Unbundled Lawyers** | **All 9 AU jurisdictions, 100% local/offline, zero-AI compliance, bookmarked Court Book PDFs, SHA-256 vault, SMS/Email formatter, Objections & Hearing Console, Lawyer Handover Brief** | **Non-legal-advice procedural tool (paired intentionally with Duty/Unbundled Lawyer Handover Brief)** |

---

## 8. Go-To-Market, Marketing, Partnerships & Monetisation Plan

### 8.1 Positioning & Ethical Compliance (Crucial in Australia)
Under the *Legal Profession Uniform Law* (s 10) and equivalent State/Territory Acts, only qualified Australian legal practitioners may provide tailored legal advice. Court Buddy maintains clear ethical and regulatory compliance by positioning strictly as **Structured Procedural Information & Self-Represented Document Organisation Software**—never legal advice—and actively bridges users into qualified legal advice via its **1-Click Duty / Unbundled Lawyer Handover Brief PDF** and direct state Legal Aid phone integration.

### 8.2 Target Customer Segments
1. **B2C — Australian Self-Represented Litigants (High-Intent Need)**:
   - NCAT / VCAT / QCAT / SACAT / ACAT tenancy & bond disputes (~150,000+ filings/year nationally)
   - Minor civil debt, defective building/trades, and ACL consumer claims
   - Fair Work unfair dismissal & small-claims underpayment applicants
   - Self-represented FCFCOA parenting/property litigants preparing chronologies, affidavits, and tender bundles
2. **B2B2C — Community Legal Centres (CLCs), Tenants' Unions & Duty Lawyer Clinics**:
   - Overwhelmed clinics spend 30+ minutes just untangling shoeboxes of screenshots and undated emails. Having clients prepare their file in Court Buddy and bring the **Unbundled Lawyer Handover Brief PDF** triples clinic throughput.
3. **B2B — Fixed-Fee / Unbundled Law Firms & Direct-Access Barristers**:
   - Unbundled lawyers can embed Court Buddy as a client-intake/prep workspace so clients arrive with a clean chronology, SHA-256 exhibit bundle, and bookmarked Court Book—allowing lawyers to deliver affordable 1-hour fixed-fee strategic reviews.

### 8.3 Pricing Architecture (Access-to-Justice Hybrid Model)
| Tier | Price (AUD) | Target User | What's Included |
|---|---|---|---|
| **Community Free (Forever)** | **$0** | Concession card holders, financial hardship SRLs, & core self-prep | Full 60-Second Triage, Case Intake, Evidence Ledger, Affidavit Builder + Hygiene Checker, Courtroom Protocol, Hearing Console, Text Brief & Unbundled Lawyer Handover Brief |
| **Hearing Pack (One-Off)** | **$49–$79 per matter** *(no subscription trap)* | Civil, tenancy, or tribunal SRLs preparing for a hearing | Unlimited Merged Bookmarked Court Book PDFs, SHA-256 Integrity Certificates, SMS/WhatsApp/Email Exhibit Formatter, AES-256 Vault Backups, Scott Schedule / Objections / Submissions PDF Suite |
| **CLC / Legal Aid Partner** | **Free / Grant-Funded** | Community Legal Centres, Tenants' Unions, University Law Clinics | Co-branded offline deployment, workshop training kit, zero-PII local deployment (passes strict government privacy audits automatically) |
| **Unbundled Practitioner Seat** | **$79/mo per practitioner** | Fixed-fee family/civil lawyers & paralegals | White-label client prep portal link, standardized Lawyer Handover Brief intake, multi-matter client review workflow |

### 8.4 Acquisition & Distribution Channels (90-Day Launch Playbook)
1. **High-Intent Australian Procedural SEO (Zero-CAC Organic Engine)**:
   - Publish free interactive mini-tools and jurisdiction guides targeting urgent SRL search queries:
     - *"How to prepare an NCAT Court Book PDF with page numbers"*
     - *"VCAT tenancy evidence bundle template"*
     - *"Fair Work 21-day unfair dismissal deadline calculator"*
     - *"How to format WhatsApp messages for Australian court affidavit"*
     - *"Cachia v Hanes self-represented disbursements checklist"*
2. **Grassroots Community Distribution**:
   - Partner with Australian tenancy advocacy groups (Tenants' Union of NSW, Tenants Victoria, QSTARS), r/AusLegal community resource lists, and university clinical legal education programs (UNSW Kingsford Legal Centre, Monash Oakleigh Legal Service, UQ Pro Bono Centre).
3. **Unbundled Lawyer Referral Loop**:
   - Every **Unbundled Lawyer Handover Brief PDF** carries a clean institutional footer showing the structured bundle format—creating organic word-of-mouth adoption among duty lawyers, tribunal members, and fixed-fee solicitors who experience how dramatically cleaner a Court Buddy-prepared litigant is at the Bar table.
4. **Trust & Press Angle**:
   - **"Australia's First Anti-Hallucination, 100%-Offline Court Prep Tool"** — directly addresses widespread Australian judicial and media coverage of SRLs sanctioned for AI-hallucinated court filings while championing privacy-first access to justice.

---

## 9. Developer & Verification Commands

```bash
# Install dependencies
npm install

# Run local development server (port 3000)
npm run dev

# Type-check & lint
npm run lint

# Production build
npm run build
```

---

## 10. 2026 Statutory Compliance, Forensic Security & Audit Changelog

Following a deep legal-compliance and codebase security audit (December 2026), the following statutory updates, deterministic evidence rules, and local-vault integrity enhancements were verified and implemented:

### 10.1 2025–2026 Australian Generative AI Practice Direction Compliance
Australian courts have enacted strict rules prohibiting the use of Generative AI to draft or alter sworn affidavit/witness evidence. Because Court Buddy is **100% deterministic and zero-AI**, standalone Affidavit PDFs (`affidavitPdf.ts`), printable previews, and text exports now optionally stamp a jurisdiction-accurate **Human-Authorship & Non-AI Compliance Statement** directly above the Jurat execution block (enabled by default in `AffidavitBuilder.tsx`):
- **NSW**: *Supreme Court Practice Note SC Gen 23 & Uniform Civil Procedure Rules 2005 (NSW) r 35.3B* (mandatory, commenced 3 Feb 2025).
- **VIC**: *Supreme Court of Victoria Practice Note SC Gen 25* (active, commenced May 2026).
- **QLD**: *Queensland Supreme Court Practice Direction 5 of 2025 & Queensland Courts Non-Lawyer AI Guidelines*.
- **FED / FCFCOA**: *Federal Circuit and Family Court of Australia Practice Direction PD-AI* (mandatory, commenced 29 May 2026).
- **WA, SA, TAS, ACT & NT**: Jurisdiction-specific Human-Authorship & Non-AI Verification Statements aligned with local court rules.

### 10.2 Updated Dec 2026 / Jan 2027 Statutory Interest & Verified Forum Caps
- **RBA Cash Rate & Pre-/Post-Judgment Interest**: Updated statutory interest reference notes across all jurisdictions (`australianLegalData.ts`) to reflect the **4.85%** RBA cash rate target (8 Dec 2026): **8.35% p.a.** H2 2026 pre-judgment rate transitioning to **8.85% p.a.** from 1 January 2027 (RBA + 4%); NSW UCPR r 36.7 post-judgment rate **10.35% / 10.85%** (RBA + 6%); Victoria *Penalty Interest Rates Act 1983* fixed at **10.00% p.a.**
- **Verified Tribunal & Court Caps**:
  - **VCAT**: Civil Claims List capped at **$100,000** (Small Claims stream < **$10,000**; Residential Tenancies compensation up to **$40,000**; Domestic Building uncapped; *Burns v Corbett* federal-jurisdiction warning).
  - **NSW Local Court**: General Division up to **$100,000** (extendable to **$120,000** by written consent; Personal Injury capped at **$60,000**; Small Claims up to **$20,000**).
  - **QCAT**: Minor Civil Disputes up to **$25,000** (Motor Vehicle Dealers up to **$100,000**; Residential Tenancies uncapped).
  - **Tasmania Magistrates Court**: Minor Civil Claims aligned to **$15,000** (General Civil up to **$50,000**).
  - **Commonwealth**: Updated federal administrative review references to the **Administrative Review Tribunal (ART)** (*Administrative Review Tribunal Act 2024 (Cth)*).

### 10.3 Family Law Act Part XIVB / s 114Q & Expanded Privacy Pre-Flight Scanner
- **Part XIVB / s 114Q Non-Publication Alert (`privacyScanner.ts`)**: Automatically triggers a high-severity statutory warning whenever `matterCategory === 'Family & Parenting'`, advising litigants that publishing identifying details of family law proceedings, parties, or children (including on social media or public messaging groups) is an indictable offence carrying up to **12 months imprisonment** (replaced repealed s 121 on 6 May 2024).
- **Expanded Workspace Coverage & DOB Detection**: Privacy pre-flight scanning now covers **Evidence Exhibits** (`title`, `factProved`), **Written Submissions**, **Opposing Objections**, and **Date of Birth (`DOB` / `born on`)** patterns in addition to Affidavits, Witness Statements, Claim Notes, and Oral Outlines.

### 10.4 Upgraded Deterministic Admissibility Auditor (`admissibilityAuditor.ts`)
- **Client Legal Privilege Waiver Risk (`Evidence Act ss 118–119`)**: Detects inadvertent disclosures of confidential legal advice (e.g., *"my lawyer advised me..."*, *"my solicitor told me..."*) that could waive privilege over a litigant's entire solicitor file.
- **Indirect Conversation Summaries (*Watson v Foxman* (1995) 49 NSWLR 315)**: Flags conclusory summaries of spoken conversations (e.g., *"he agreed that..."*, *"she promised that..."*) lacking direct quotation marks or *"words to the effect"* wording.

### 10.5 Live Forensic SHA-256 Vault Audit & IndexedDB Orphan Cleanup
- **1-Click Live SHA-256 Vault Verification (`EvidenceLedger.tsx`)**: New **"Verify Vault Hashes"** button re-computes Web Crypto `SHA-256` hashes over every attached binary blob in IndexedDB and displays a live pass/fail forensic status banner (`X/X local files verified intact · 0 mismatches`).
- **Automatic IndexedDB Orphan Blob Cleanup (`App.tsx`)**: Deleting an exhibit, deleting a matter, or resetting the workspace to blank now safely purges unreferenced binary blobs from IndexedDB (while preserving any shared IDs still referenced by duplicated matters in the multi-matter vault).

### 10.6 Live Hearing Countdown Banner & One-Click Morning Mention Duty Lawyer Card
- **Prominent Live Hearing Countdown Banner (`HearingCountdownBanner.tsx`)**: Mounted at the top of the Mission Briefing, tracking live **Days, Hours, and Minutes** until your scheduled court sitting (defaulting to the standard `09:30 AM` Australian morning call-over with a persistent custom sitting-time picker and inline date editor).
- **One-Click Morning Mention Executive Summary Card (`dutyMentionCard.ts`, `ExportPackModal.tsx`)**: Tailored specifically for Duty Lawyers and Legal Aid Barristers triaging morning mentions in 5–10 minutes. Exports a 1-page A4 chambers-grade PDF or copyable text brief featuring a 4-column KPI strip, Legal Aid conflict-screen header, 90-second case posture, optional custom **Today's Mention Priority** (with quick presets: *Seek Adjournment*, *Consent Timetable*, *Press Objections*), synced sitting time, automatic risk flags (forum cap, overdue directions, limitation expiry, Family Law Part XIVB, and *Harman* undertaking), top Court Book pinpoints, and FASS / `s 60I` duty counsel questions. Accessible in 1 click from the Countdown Banner, Hearing Protocol, Hearing Room Console Pro, and Export Pack Modal.

### 10.7 Litigant-in-Person Courtroom Safeguards (*Harman* Undertaking, McKenzie Friend & NAATI Interpreter)
- **Harman Implied Undertaking (*Hearne v Street* (2008) 235 CLR 125)**: Embedded statutory contempt-of-court safeguards inside `SubpoenaTrackerSection.tsx`, `DiscoveryNoticeSection.tsx`, `CourtroomSafeguardsSection.tsx`, and the Duty Lawyer Card—ensuring litigants never inadvertently disclose subpoenaed or discovered records outside the proceeding without express Court leave.
- **McKenzie Friend Leave Script & NAATI Certified Interpreter Notice (`CourtroomSafeguardsSection.tsx`)**: Provides a 1-click copyable oral leave request tailored to the user's active court salutation (`Your Honour` / `Senior Member` / `Registrar`) alongside a pre-filled Registry email/notice template requesting a NAATI Certified Interpreter, Auslan, or accessibility adjustments.

### 10.8 Automated Logic Verification & Privacy Scanner Hardening
- Hardened `scanWorkspaceForPrivacyRisks` (`privacyScanner.ts`) to safely guard partial/legacy imported profiles and match natural-English phrasing (e.g., *"My DOB is..."*, *"My TFN is..."*, *"My Medicare number is..."*, *"My BSB is..."*) across all 5 sensitive identifier regexes.

### 10.9 Formal Offers of Compromise, Fee Waiver PDF Export & Timed Sitting `.ics` Sync
- **9-Jurisdiction Formal Statutory Offer of Compromise (`CalderbankBuilderSection.tsx`)**: Added a dedicated Formal Offer of Compromise mode citing each Australian jurisdiction's exact rule (`NSW UCPR r 20.26`, `VIC SCR Order 26`, `QLD UCPR r 353`, `FED FCR r 25.01`, `WA Order 24A`, `SA UCR r 132.4`, `ACT CPR r 1002`, `TAS SCR r 280`, `NT Order 26`) with automatic 28-day / 14-day minimum open-window validation, exclusive-of-costs framing, *Cachia v Hanes* (1994) 179 CLR 403 SRL costs protection guidance, and 1-click privileged PDF export (`DO NOT FILE IN COURT BOOK`).
- **Fee Waiver Hardship PDF & 2026 Federal Regulations Note (`FeeWaiverHelperSection.tsx`)**: Added 1-click Chambers-grade PDF export for Registry attachment plus the *Federal Court and Federal Circuit and Family Court Regulations 2022* Divorce/Nullity reduced-fee note.
- **Timed Court Sitting `.ics` Reminders (`calendarExport.ts`, `HearingCountdownBanner.tsx`)**: Court hearing calendar exports now emit timed local-time `DTSTART`/`DTEND` blocks synced to the user's custom sitting time with a 2-hour morning-of alarm (`-PT2H`), downloadable in 1 click directly from the Mission Briefing Countdown Banner.

### 10.10 Family Law `s 102NA` Cross-Examination Safeguard, Script PDF & Pre-Action Frameworks
- **Family Law Act `s 102NA` Safeguard & Bar-Table Script PDF (`CrossExaminationPlanner.tsx`)**: Automatically alerts litigants in Family/Parenting and Personal Safety matters to the statutory ban on personal cross-examination in family violence cases (`s 102NA`), directing early application to Legal Aid's *Family Violence and Cross-Examination of Parties Scheme* and thorough affidavit denials under *Browne v Dunn*. Added a 1-click **Download Script PDF** button exporting a structured A4 Bar-table script with witness headers, Court Book exhibit page pinpoints, and answer lines.
- **Jurisdiction-Specific Pre-Action Obligations (`PreActionNoticeSection.tsx`)**: Auto-displays and weaves the governing pre-action statute into Clause 4 (*Civil Dispute Resolution Act 2011 (Cth) ss 4–6*, *VIC Civil Procedure Act 2010 ss 16–26 Overarching Obligations*, *FCFCOA Rules 2021 Schedule 1 & s 60I*, *SA UCR r 61.7*, *NSW CPA s 56*).
- **Morning Mention Directions Timetable Preset (`ConsentOrdersSection.tsx`)**: Added a 1-click **+ Directions Timetable** preset inserting a standard 4-order procedural consent timetable ready to print and hand up at morning mention.

### 10.11 Post-Judgment Enforcement PDF, *Potter v The King* [2026] HCA 25 Recording Schedule PDF & Service Safeguards
- **Post-Judgment Payment Demand PDF, AFSA $10,000 Threshold & Stay-of-Execution Safeguards (`PostHearingTrackerSection.tsx`)**: Added 1-click Chambers-grade **Demand (.pdf)** export via `jsPDF` alongside Copy and `.txt`. Added a dynamic **AFSA Bankruptcy Notice ($10,000)** statutory threshold card (*Bankruptcy Act 1966 (Cth)*, 21-day compliance window, with note on proposed $20,000 / 28-day reforms slated for 1 July 2027), a **No Automatic Stay on Appeal** safeguard warning litigants to file an urgent Stay of Execution when appealing adverse money orders, and a **Tribunal Order Registration** reminder for NCAT/VCAT/QCAT/SACAT/TASCAT/ACAT/NTCAT/SAT money orders.
- **2026 High Court *Potter v The King* [2026] HCA 25, `s 138` Admissibility Guide & Transcript Excerpt Schedule PDF (`RecordingExcerptLogSection.tsx`)**: Added 1-click **Schedule (.pdf)** export formatted as a clean A4 Affidavit Annexure with deponent custody certification, alongside High Court *Potter* [2026] HCA 25 guidance on the *"protection of lawful interests"* exception and the 5-factor **Uniform Evidence Act `s 138(3)`** discretion for improperly obtained recordings.
- **Australian Service Validity Safeguards (`ServiceFilingLogSection.tsx`)**: Added an upfront procedural validity strip covering personal service for originating process & company registered-office service (*Corporations Act 2001 (Cth) s 109X*), express written consent for email service, and the **7-working-day** Australia Post deemed-delivery presumption (*Evidence Act s 160* / *Acts Interpretation Act 1901 (Cth) s 29*).
- **Defensive Hardening (`australianDeadlines.ts`)**: Hardened `getAppealWindowForForum` to safely handle empty or partial `courtTier` fields in legacy/imported case JSON profiles.

### 10.12 Stay of Execution Motion, Family Law `s 44` Limits & Weekend Rollover, Subpoena Cover Letter PDF & Hearing Attendance Note PDF
- **Stay of Execution (Pending Appeal / Set-Aside) Interlocutory Application (`InterlocutoryBuilderSection.tsx`, `australianLegalReference.ts`, `filingPdfs.ts`)**: Added a 6th interlocutory motion template grounded in *Alexander v Cambridge Credit Corp Ltd* (1985) 2 NSWLR 685 and *Jennings Construction Ltd v Burgundy Royale Investments Pty Ltd* (1986) 161 CLR 681, complete with a dedicated **Arguable Grounds & Irreparable Hardship** Affidavit pillar and wrapped A4 PDF heading formatting.
- **Family Law `s 44` Property Time Limits, Weekend Rollover & 2026 Limitation Refinements (`australianDeadlines.ts`, `LimitationCalculatorSection.tsx`)**: Added **Family Law Property / Spousal Maintenance** statutory limits (*Family Law Act 1975 (Cth) s 44(3)* — 12 months from Divorce Order; *s 44(5)* — 2 years from De Facto separation), refined Fair Work 21-day Day-0 exclusion and Defamation single-publication / 56-day Concerns Notice / serious harm summaries, noted nationwide abolition of child-abuse limitation bars, and added an automatic **Weekend Rollover Note** (*Acts Interpretation Act 1901 (Cth) s 36(2)*) showing the next business day whenever a statutory deadline lands on a Saturday or Sunday.
- **Subpoena Service Cover Letter & Conduct Money Tender PDF (`SubpoenaTrackerSection.tsx`)**: Added a 1-click **Cover Letter (.pdf)** button on every tracked subpoena card generating an A4 service cover letter confirming conduct money, return date, *Harman* undertaking compliance, and explicit instructions for addressees to produce records **directly to the Court/Tribunal Registry**.
- **Hearing Attendance Note & Official Exhibit Tender Record PDF (`HearingDayNotesSection.tsx`)**: Added a 1-click **Attendance Note (.pdf)** export producing a structured 2-part A4 court attendance record (Part A: Official Court Exhibit & MFI Tender Record; Part B: Chronological Bench Directions, Rulings & Admissions).
- **Defensive Hardening (`dutyMentionCard.ts`)**: Guarded optional `oralOutline` and `profile.ordersSought` fields in `buildDutyMentionCardData` against legacy/partial imported case files.

---

*Information & Procedural Notice: Court Buddy provides structured Australian procedural information and local document organisation tools. It does not provide legal advice and is not a substitute for an Australian legal practitioner.*
