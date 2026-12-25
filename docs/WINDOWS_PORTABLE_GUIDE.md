# Court Buddy — Offline Windows Portable Guide (USB & Desktop)

**Distribution Package:** `release/CourtBuddy-Australia-Windows-Portable.zip`  
**Supported OS:** Windows 10 & Windows 11 (64-bit)  
**Requirements:** **Zero installs · Zero admin rights · Zero Node.js · Zero internet connection**

---

## 1. Why a Windows Portable Edition?

Self-represented litigants, regional Community Legal Centres (CLCs), public library workstations, and family-violence support rooms often need a **100% offline, zero-install desktop copy** of Court Buddy that can be carried on a private USB flash drive and run without administrator privileges or internet access.

Because modern web applications (ES modules, PDF workers, Web Crypto API) require a local `http://127.0.0.1` origin rather than raw `file://` URLs, the Windows Portable Edition includes a **zero-dependency local loopback launcher** built directly on Windows PowerShell's native `System.Net.HttpListener`.

---

## 2. Three-Step Quickstart (End Users)

1. **Extract the ZIP:** Right-click `CourtBuddy-Australia-Windows-Portable.zip` -> **Extract All...** into any folder on your PC (e.g., `C:\CourtBuddy\`) or onto a private USB flash drive.
2. **Launch Offline:** Double-click **`Launch-CourtBuddy-Portable.bat`**.
   - A small terminal window opens showing `Court Buddy Portable Server running at http://127.0.0.1:4173`.
   - Your default web browser (Edge, Chrome, Firefox, or Brave) automatically opens Court Buddy.
   - **Keep the black launcher window open** while using Court Buddy.
3. **Close Safely:** Close the browser tab and press **Ctrl + C** (or close the launcher window) to stop the local server cleanly.

> **Privacy Guarantee:** The portable launcher binds strictly to `127.0.0.1` (localhost loopback). It is **not reachable** from Wi-Fi, LAN, or the internet, and makes zero external network calls.

---

## 3. What's Inside the Portable ZIP?

```text
CourtBuddy-Australia-Windows-Portable/
├── Launch-CourtBuddy-Portable.bat   # Primary zero-dependency Windows 10/11 launcher
├── portable-server.ps1              # Offline 127.0.0.1 PowerShell loopback server
├── Launch-CourtBuddy-Node.bat       # Optional fallback launcher if Node.js 18+ is installed
├── server-local.mjs                 # Zero-dependency Node.js fallback server (127.0.0.1)
├── PORTABLE_README.txt              # Plain-text 3-step quickstart & troubleshooting
├── app/                             # Complete pre-compiled offline production app (HTML/JS/CSS/PWA)
└── docs/                            # Complete PRD, Developer Guide, AUD Valuation & Litigant Guides
```

---

## 4. Backing Up & Moving Your Case Between PCs (USB Workflow)

Because your browser stores local case data inside that computer's browser profile (`localStorage` + `IndexedDB`), follow this simple habit whenever moving between computers (for example, from a home PC to a library or CLC workstation):

1. **Before finishing on PC #1:** Open **Export & Print Pack -> Backup & Restore**, tick **Encrypt backup with passphrase (AES-256-GCM)**, enter a strong passphrase, and click **Save Directly to USB / Local Folder...** (available on Windows Edge/Chrome — avoids leaving copies in the PC's Downloads folder) or **Download Encrypted Matter (`.json`)** into a `Backups/` folder on your USB drive.
2. **When opening on PC #2:** Launch `Launch-CourtBuddy-Portable.bat`, open **Backup & Restore**, click **Select Backup File (`.json`)** from your USB drive, and enter your passphrase.
3. **Using a shared/public PC or CLC Kiosk?** After saving your encrypted backup onto your USB drive, click **Reset / Clear Data** before walking away so zero personal data remains on the shared machine. (CLC administrators can pre-configure centre headers under **CLC / Legal Aid Bridge -> Institutional Co-Branding & Kiosk Profile**.)

---

## 5. Troubleshooting (Windows 10 / 11)

| Issue | Cause | Instant Fix |
|---|---|---|
| **Windows Defender SmartScreen ("Windows protected your PC")** | Unsigned `.bat` downloaded from the internet. | Click **More info** -> **Run anyway** (or right-click the `.zip` before extracting -> **Properties** -> check **Unblock** -> Apply). |
| **Port 4173 Already in Use** | Another local app is using port 4173. | The launcher automatically scans and binds to the next open loopback port (`4174`–`4185`) and opens your browser there. |
| **Corporate / Restricted PowerShell Execution Policy** | Managed workplace laptop blocks `.ps1` scripts. | `Launch-CourtBuddy-Portable.bat` uses inline `-ExecutionPolicy Bypass` and requires no admin rights. If PowerShell itself is disabled by Group Policy, run **`Launch-CourtBuddy-Node.bat`** instead (requires Node.js 18+). |
| **Browser shows blank page after moving folder** | Stale browser cache from an older build. | Press **Ctrl + Shift + R** (hard reload) to refresh assets. |

---

## 6. Building the Portable ZIP & Native Desktop Installer (Developers)

From the repository root, run:

```bash
npm test
npm run build
npm run build:portable
```

This runs `/scripts/build-windows-portable.mjs` using pure Node.js (`node:zlib` + CRC-32 — no external `zip` binary or npm packages required) and outputs:

- `/release/CourtBuddy-Australia-Windows-Portable.zip`

### Ready-to-Build Native Desktop Installer (Tauri v2 `.msi` / `.exe` / `.dmg`)
For retail or institutional deployment without any SmartScreen prompt, the repository includes a complete **Tauri v2** native desktop scaffold in `/desktop-tauri/` targeting `../dist`. See `docs/NATIVE_DESKTOP_AND_SECURITY_DEPLOYMENT.md` for `cargo tauri build` and Authenticode EV/OV code-signing steps.
