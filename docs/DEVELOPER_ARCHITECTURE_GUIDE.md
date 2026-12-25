# Court Buddy — Developer & Architecture Guide

**Version:** 3.0  
**Stack:** React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · `pdf-lib` · `jsPDF` · `vite-plugin-pwa` · Tauri v2 Desktop Scaffold  
**Runtime Model:** 100% Client-Side Single-Page Application (Zero Backend, Zero AI, Zero Telemetry, Pruned Dependency Tree)

---

## 1. Architecture Overview

Court Buddy is engineered as a **deterministic, local-first legal operations application**. All state persistence, cryptographic vaulting, statutory calculations, admissibility checks, AcroForm court PDFs, CALD translations, CLC intake exports, and ISO 32000-1 PDF assembly execute strictly inside the client runtime.

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    Court Buddy Client Runtime (Browser / PWA / Tauri)   │
├─────────────────────────────────────────────────────────────────────────┤
│  UI Layer (60 Modular React Components across 5 Workspaces)             │
│   ├─ Start & Triage      ├─ Evidence & Timeline   ├─ Court Filings      │
│   ├─ Hearing & Advocacy  └─ Post-Hearing, CLC Bridge, Vault & Safety    │
├─────────────────────────────────────────────────────────────────────────┤
│  Deterministic Legal & Document Engines (src/utils/ — 19 Modules)       │
│   ├─ australianDeadlines.ts    ├─ admissibilityAuditor.ts               │
│   ├─ privacyScanner.ts         ├─ officialCourtForms.ts (pdf-lib forms) │
│   ├─ mergedCourtBookPdf.ts     ├─ affidavitPdf.ts / filingPdfs.ts       │
│   ├─ dutyMentionCard.ts        ├─ caldInterpreterPdf.ts (NAATI PDF)     │
│   ├─ clcIntakeBridge.ts        ├─ clcBranding.ts (Kiosk Co-Branding)    │
│   ├─ localFolderSync.ts (USB)  ├─ messageThreadParser.ts                │
│   ├─ calendarExport.ts (.ics)  ├─ cryptoBackup.ts (AES-256-GCM)         │
│   └─ evidenceFileVault.ts (IndexedDB + SHA-256)                         │
├─────────────────────────────────────────────────────────────────────────┤
│  Curated 9-Jurisdiction Legal Reference Corpus (src/data/ — 4 Modules)  │
│   ├─ australianLegalData.ts (9 jurisdictions, 2026 AI PDs, sample data) │
│   ├─ australianLegalReference.ts (9 Proof Matrices, 2025-26 Tenancy,    │
│   │                               8 Bench Drills, Portals, Recording)   │
│   ├─ statutoryRates.ts (2026-27 RBA Interest + 9-Jur Filing Fees)       │
│   └─ caldGlossary.ts (5-Language Courtroom Glossary & Transliteration)  │
├─────────────────────────────────────────────────────────────────────────┤
│  Local Persistence & Direct File System Layer                           │
│   ├─ localStorage: Multi-Matter Vault + CLC Kiosk Co-Branding Profile   │
│   ├─ IndexedDB: Binary Exhibit Vault (CourtBuddyEvidenceVault)          │
│   └─ File System Access API: Direct USB / Local Folder Save (fallback)  │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Measured Codebase Inventory (Verified v3.0)

| Metric | Value | Notes |
|---|---|---|
| **Source Files (`src/`)** | 88 `.ts`/`.tsx` files | Strictly typed TypeScript (`tsc --noEmit` = 0 errors) |
| **Total Application LOC (`src/`)** | **52,435 lines** | Pure deterministic TypeScript + React 19 |
| **UI Components (`src/components/`)** | 60 components | Functional React 19 components with hooks |
| **Utility Engines (`src/utils/`)** | 19 modules | Legal, PDF, AcroForm, CALD, CLC, Crypto & USB Sync |
| **Legal Reference Modules (`src/data/`)** | 4 modules | 9-jurisdiction statutory, rates/fees, proof & CALD tables |
| **Hooks & Types** | 2 hooks + 1 types file | Canonical domain model in `src/types/legal.ts` |
| **UI Constitution Violations** | 0 | Zero `rounded-full`, `animate-pulse`, `border-l-4`, `window.alert/open/confirm` |
| **Production Runtime Dependencies** | 8 packages | Zero AI SDKs, zero backend servers (`@google/genai` & `express` pruned) |

### Key Directory Structure

```text
/
├── src/
│   ├── App.tsx                         # Root multi-matter state controller & 5-workspace router
│   ├── main.tsx                        # React 19 entry point & PWA registration
│   ├── index.css                       # Tailwind CSS v4 global theme & print styles
│   ├── types/legal.ts                  # Canonical TypeScript interfaces for entire domain model
│   ├── hooks/                          # Auto-save & workspace persistence hooks
│   ├── data/
│   │   ├── australianLegalData.ts      # 9-jurisdiction metadata, 2026 AI PDs, claim totals, guides
│   │   ├── australianLegalReference.ts # 9 Proof Matrices, 2025-26 Tenancy rules, 8 Drills, Portals
│   │   ├── statutoryRates.ts           # 2026-27 RBA statutory interest + 9-Jur filing fee schedules
│   │   └── caldGlossary.ts             # 16 terms x 5 languages (Arabic/Mandarin/Vietnamese/Punjabi/Hindi)
│   ├── utils/
│   │   ├── admissibilityAuditor.ts     # Deterministic hearsay/opinion/privilege/indirect-speech auditor
│   │   ├── affidavitPdf.ts             # A4 Affidavit PDF + 2025-2026 Non-AI Compliance Certificate
│   │   ├── australianDeadlines.ts      # 11+ limitation rules per jurisdiction + weekend rollover
│   │   ├── caldInterpreterPdf.ts       # NAATI Certified Interpreter Briefing Sheet PDF
│   │   ├── calendarExport.ts           # RFC 5545 .ics export for hearings & directions
│   │   ├── casePackPdf.ts              # Full A4 Case Brief Pack PDF
│   │   ├── clcBranding.ts              # Local CLC / Legal Aid Kiosk co-branding store
│   │   ├── clcIntakeBridge.ts          # CLASS JSON, Actionstep/Clio CSV & Conflict-Check Dossier PDF
│   │   ├── cryptoBackup.ts             # PBKDF2-SHA256 (250k) + AES-256-GCM encryption engine
│   │   ├── dutyMentionCard.ts          # Co-Branded 1-Page Morning Mention Duty Lawyer Card PDF
│   │   ├── evidenceFileVault.ts        # IndexedDB binary blob store + SHA-256 custody hashing
│   │   ├── filingPdfs.ts               # Motions, Subpoena Letters, Attendance Notes, Demands, Handover
│   │   ├── localFolderSync.ts          # File System Access API direct USB/folder save + fallback
│   │   ├── mergedCourtBookPdf.ts       # ISO 32000-1 PDF merger with /Link ToC & /Outlines bookmarks
│   │   ├── messageThreadParser.ts      # WhatsApp / SMS / .eml chat evidence parser
│   │   ├── officialCourtForms.ts       # 6 editable AcroForm PDFs + custom blank gov PDF auto-fill
│   │   └── privacyScanner.ts           # TFN, Medicare, BSB, DOB, Part XIVB s 114Q detector
│   └── components/                     # 60 modular workspace & tool components
├── public/_headers                     # Strict static CSP (connect-src 'self'), X-Frame-Options, HSTS
├── desktop-tauri/                      # Ready-to-build Tauri v2 native Windows (.msi/.exe) & macOS (.dmg)
├── scripts/
│   ├── run-regression-tests.ts         # Automated deterministic legal, PDF, AcroForm & crypto test suite
│   └── build-windows-portable.mjs      # Zero-dependency offline Windows Portable PKZIP builder
├── .github/workflows/ci.yml            # Automated CI (lint, test, build, UI check, portable ZIP)
├── docs/                               # Full v3.0 PRD, Dev Guide, AUD Valuation, Reforms & Audit Guides
└── release/                            # Generated Windows Portable .zip build output
```

---

## 3. Data Persistence, Cryptography & Direct USB Sync

### 3.1 Structured Case Vault (`localStorage`)
- **Multi-Matter Container:** Stores an array of independent `CaseMatter` objects, active matter ID, and user preferences (`court_buddy_matters_vault_v1`).
- **Institutional Co-Branding Profile (`clcBranding.ts`):** Stores optional CLC / Legal Aid kiosk header settings (`court_buddy_clc_branding_v1`) stamped automatically onto Duty Lawyer Mention Cards and CLC Intake Dossiers.
- **Schema Resilience:** Defensive normalisers hydrate older backup schemas safely without data loss.

### 3.2 Binary Evidence Vault (`IndexedDB`)
- Implemented in `/src/utils/evidenceFileVault.ts`.
- Stores original PDFs, PNGs, JPEGs, and exhibit files as binary blobs keyed by deterministic file IDs.
- **Cryptographic Custody:** Each file's bytes are hashed via `crypto.subtle.digest('SHA-256', buffer)` with live 1-click integrity re-verification and automatic orphan cleanup on deletion.

### 3.3 Encrypted Portable Backup & Direct USB Save (`cryptoBackup.ts` + `localFolderSync.ts`)
- **Algorithm:** `AES-GCM` (256-bit key), `PBKDF2-SHA256` (**250,000 iterations**), random 16-byte salt & 12-byte IV via `globalThis.crypto`.
- **Direct USB / Folder Save:** Uses the Chromium File System Access API (`window.showSaveFilePicker`) when available so Windows Portable users can write encrypted `.json` backups straight onto a USB stick without leaving copies in a shared PC's Downloads folder (falling back cleanly to standard downloads on Firefox/Safari).

---

## 4. Document, AcroForm & ISO 32000-1 PDF Engineering

Court Buddy uses a dual-engine client-side PDF stack:
1. **`jsPDF`** — Generates structured A4 court filings (`affidavitPdf.ts`, `filingPdfs.ts`, `dutyMentionCard.ts`, `caldInterpreterPdf.ts`, `clcIntakeBridge.ts`, `casePackPdf.ts`) with strict A4 margins, pagination, running headers, and 2025–2026 Non-AI Compliance Certificates.
2. **`pdf-lib`** — Powers both:
   - **`mergedCourtBookPdf.ts`**: Merges covers, clickable Table of Contents (`/Link`), affidavits, and binary PDF/image exhibits with continuous pagination and ISO 32000-1 `/Outlines` bookmark trees.
   - **`officialCourtForms.ts`**: Builds 6 editable AcroForm PDFs (`PDFForm`) AND inspects/auto-fills arbitrary user-uploaded blank official government fillable PDFs 100% locally.

---

## 5. Development Workflow, Testing & CI Commands

### Prerequisites
- **Node.js:** v20+ recommended (v18+ supported)

### Core Commands
```bash
# Install dependencies
npm install

# Run local development server (port 3000)
npm run dev

# Strict TypeScript check (tsc --noEmit)
npm run lint

# Run automated deterministic legal, PDF, AcroForm, CALD, CLC & AES-256-GCM test suite
npm test

# Build production SPA + PWA assets to dist/ (includes dist/_headers)
npm run build

# Build zero-dependency Offline Windows Portable .zip to release/
npm run build:portable
```

All commands execute automatically on every push and pull request in `.github/workflows/ci.yml`.

---

## 6. Offline Windows Portable & Native Tauri v2 Packaging

- **Offline Windows Portable `.zip` (`scripts/build-windows-portable.mjs`):** Uses pure Node.js (`node:zlib` + CRC-32) to bundle `dist/`, all `/docs/*.md`, and zero-dependency Windows PowerShell/Node `127.0.0.1` loopback launchers into `release/CourtBuddy-Australia-Windows-Portable.zip`.
- **Native Desktop Installers (`/desktop-tauri/`):** Ready-to-build **Tauri v2** Rust wrapper pointing to `../dist` with strict zero-network CSP (`connect-src 'self'`) for signed Windows `.msi`/`.exe` and macOS `.dmg` releases. See `docs/NATIVE_DESKTOP_AND_SECURITY_DEPLOYMENT.md` for full build and code-signing instructions.
