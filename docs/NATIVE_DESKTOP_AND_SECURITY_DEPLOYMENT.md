# Court Buddy Australia — Native Desktop (Tauri v2), Security Hardening & CLC Kiosk Deployment Guide

**Document Version:** 3.0  
**Applies To:** Static Web / PWA Hosting, Offline Windows Portable USB, Native Desktop (`.msi`/`.exe`/`.dmg`), and Community Legal Centre (CLC) Kiosk Workstations

---

## 1. Zero-Trust Static Web Security Hardening (`public/_headers`)

Court Buddy is a 100% client-side SPA with **zero runtime API calls, zero AI endpoints, and zero analytics**. The repository includes `/public/_headers` (copied automatically into `dist/_headers` during `npm run build`), which activates strict browser-enforced data sovereignty on **Cloudflare Pages** and **Netlify** with zero server code:

```text
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self' blob:; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

### Why `connect-src 'self'` Matters for Legal Audits
Even if a third-party script were ever misconfigured, the browser itself blocks all `fetch`, `XMLHttpRequest`, and `WebSocket` connections to any external domain—providing a cryptographically verifiable browser-level guarantee that client case files never leave the device.

### Lean Dependency Surface
All unused starter server/AI dependencies (`@google/genai`, `express`, `dotenv`) have been pruned from `package.json`, leaving strictly static React 19, Tailwind CSS v4, Lucide icons, `jsPDF`, and `pdf-lib`.

---

## 2. Native Desktop Installer Builds (Tauri v2 — Windows `.msi`/`.exe` & macOS `.dmg`)

While the **Offline Windows Portable `.zip`** (`release/CourtBuddy-Australia-Windows-Portable.zip`) requires zero installation and works straight off a USB stick, institutions or retail B2C channels may prefer a signed native desktop installer without Windows SmartScreen prompts.

The repository includes a ready-to-build **Tauri v2** scaffold in `/desktop-tauri/`:
- `desktop-tauri/tauri.conf.json` — Points `frontendDist` to `../dist`, enforces strict zero-network CSP, and configures Windows (`msi`, `nsis`), macOS (`dmg`), and Linux (`appimage`) targets.
- `desktop-tauri/Cargo.toml` — Size-optimised release profile (`lto = true`, `opt-level = "s"`, `strip = true` -> ~8–12 MB binary).
- `desktop-tauri/src/main.rs` — Minimal native shell with no background telemetry.

### Building Native Installers
```bash
# 1. Compile the production web bundle
npm install
npm test
npm run build

# 2. Build native desktop installers (requires Rust 1.77+ & Tauri CLI v2)
cargo install tauri-cli --version "^2"
cd desktop-tauri
cargo tauri build
```

### Code-Signing for Zero SmartScreen / Gatekeeper Prompts
- **Windows (Authenticode EV/OV):** Set `bundle.windows.certificateThumbprint` in `desktop-tauri/tauri.conf.json` to your DigiCert/Sectigo EV certificate thumbprint (~$450–$900 AUD/yr) and supply the hardware token or Azure Trusted Signing credentials in CI.
- **macOS (Apple Developer Notarisation):** Export `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD`, and `APPLE_TEAM_ID` ($149 AUD/yr Apple Developer account) before running `cargo tauri build`.

---

## 3. Direct Local USB / Folder Backup (`localFolderSync.ts`)

On Chromium browsers (Microsoft Edge & Google Chrome on Windows 10/11), Court Buddy detects native **File System Access API** support (`window.showSaveFilePicker`) and surfaces **"Save Directly to USB / Local Folder..."** inside:
- **Export -> Backup & Restore (.json)** (for both plain and AES-256-GCM encrypted backups)
- **Export -> CLC / Legal Aid Intake Bridge** (for CLASS structured JSON handoffs)

This prevents sensitive client backups from being accidentally left behind in a shared Windows PC's `C:\Users\Public\Downloads` folder. On browsers without File System Access API (Firefox / Safari), Court Buddy falls back seamlessly to standard browser file download.

---

## 4. Community Legal Centre (CLC) & Legal Aid Kiosk Deployment Playbook

For CLCs, Women's Legal Services, university clinics, and court duty desks deploying Court Buddy on shared client kiosks:

1. **Copy Offline Portable Bundle** (`release/CourtBuddy-Australia-Windows-Portable.zip`) to `C:\CourtBuddy\` on each kiosk PC (or run directly from an air-gapped USB drive).
2. **Enable Institutional Co-Branding (Once per Kiosk):**
   - Open **Export & Print Pack -> CLC / Legal Aid Bridge -> Institutional Co-Branding & Kiosk Profile**.
   - Tick *"Stamp organisation header onto 1-Page Duty Lawyer Mention Cards & CLC Dossiers"*.
   - Enter your centre's name (e.g., `Redfern Legal Centre`), Duty Desk phone, and Kiosk Room label. Saved locally inside that kiosk's browser profile.
3. **Client Session Workflow:**
   - Client prepares their chronology, exhibits, and affidavit on the kiosk.
   - Client prints or exports their **1-Page Duty Lawyer Mention Card PDF** (carrying your centre's masthead) and **CLC Triage Intake Dossier PDF / CLASS JSON**.
   - Client saves an **AES-256-GCM Encrypted Backup (`.json`)** directly onto their personal USB drive.
4. **End-of-Session Clean Room Wipe:**
   - Staff or client clicks **Reset / Clear Workspace** (or runs the kiosk browser in Guest / InPrivate profile) so zero client data persists for the next visitor.
