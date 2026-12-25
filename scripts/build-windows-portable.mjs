#!/usr/bin/env node
/**
 * Court Buddy Australia — Zero-Dependency Offline Windows Portable Packager
 *
 * Packages the compiled `dist/` SPA + `docs/` + zero-install Windows 10/11
 * loopback launchers into `release/CourtBuddy-Australia-Windows-Portable.zip`
 * using only Node.js built-ins (`node:fs`, `node:path`, `node:zlib`).
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DOCS_DIR = path.join(ROOT_DIR, 'docs');
const RELEASE_DIR = path.join(ROOT_DIR, 'release');
const BUNDLE_NAME = 'CourtBuddy-Australia-Windows-Portable';
const STAGING_DIR = path.join(RELEASE_DIR, BUNDLE_NAME);
const ZIP_PATH = path.join(RELEASE_DIR, `${BUNDLE_NAME}.zip`);

// ---------------------------------------------------------------------------
// 1. CRC-32 & Pure Node.js Standard PKZIP 2.0 Writer
// ---------------------------------------------------------------------------
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosTimeDate(date) {
  const year = Math.max(1980, date.getFullYear());
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  return { dosTime, dosDate };
}

function walkFiles(dir, baseDir = dir) {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      const relPath = path.relative(baseDir, fullPath).split(path.sep).join('/');
      results.push({ fullPath, relPath });
    }
  }
  return results;
}

function createZipArchive(sourceDir, rootFolderPrefix, outZipPath) {
  const files = walkFiles(sourceDir);
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const zipEntryName = `${rootFolderPrefix}/${file.relPath}`;
    const nameBuf = Buffer.from(zipEntryName, 'utf8');
    const rawData = fs.readFileSync(file.fullPath);
    const stat = fs.statSync(file.fullPath);
    const { dosTime, dosDate } = toDosTimeDate(stat.mtime);
    const checksum = crc32(rawData);

    // Deflate unless already compressed image/font or tiny file
    const ext = path.extname(file.relPath).toLowerCase();
    const skipCompress = ['.png', '.jpg', '.jpeg', '.webp', '.woff2', '.zip'].includes(ext) || rawData.length < 64;
    let method = 0;
    let payload = rawData;

    if (!skipCompress) {
      const deflated = zlib.deflateRawSync(rawData, { level: 9 });
      if (deflated.length < rawData.length) {
        method = 8;
        payload = deflated;
      }
    }

    // Local File Header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // signature
    localHeader.writeUInt16LE(20, 4);         // version needed (2.0)
    localHeader.writeUInt16LE(0x0800, 6);     // UTF-8 filename flag
    localHeader.writeUInt16LE(method, 8);     // compression method (0=store, 8=deflate)
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);         // extra field length

    localParts.push(localHeader, nameBuf, payload);

    // Central Directory Header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // signature
    centralHeader.writeUInt16LE(20, 4);         // version made by
    centralHeader.writeUInt16LE(20, 6);         // version needed
    centralHeader.writeUInt16LE(0x0800, 8);     // UTF-8 flag
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);         // extra length
    centralHeader.writeUInt16LE(0, 32);         // comment length
    centralHeader.writeUInt16LE(0, 34);         // disk number
    centralHeader.writeUInt16LE(0, 36);         // internal attrs
    centralHeader.writeUInt32LE(0, 38);         // external attrs
    centralHeader.writeUInt32LE(offset, 42);    // local header offset

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDirBuffer = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);            // EOCD signature
  eocd.writeUInt16LE(0, 4);                     // disk number
  eocd.writeUInt16LE(0, 6);                     // central dir start disk
  eocd.writeUInt16LE(files.length, 8);          // entries on disk
  eocd.writeUInt16LE(files.length, 10);         // total entries
  eocd.writeUInt32LE(centralDirBuffer.length, 12);
  eocd.writeUInt32LE(offset, 16);               // central dir offset
  eocd.writeUInt16LE(0, 20);                    // comment length

  const zipBuffer = Buffer.concat([...localParts, centralDirBuffer, eocd]);
  fs.writeFileSync(outZipPath, zipBuffer);
  return { entryCount: files.length, bytes: zipBuffer.length };
}

// ---------------------------------------------------------------------------
// 2. Portable Launcher Templates (CRLF for Windows compatibility)
// ---------------------------------------------------------------------------
const toCRLF = (text) => text.replace(/\r?\n/g, '\r\n');

const LAUNCH_BAT = toCRLF(`@echo off
setlocal
title Court Buddy Australia - Offline Portable Edition
echo ========================================================================
echo   Court Buddy - People's Legal Shield Australia (Offline Portable)
echo   100%% Local Loopback (127.0.0.1) - Zero Cloud - Zero AI - Zero Install
echo ========================================================================
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0portable-server.ps1"
if errorlevel 1 (
  echo.
  echo [Notice] PowerShell launcher exited with an error.
  echo If your device restricts PowerShell, try Launch-CourtBuddy-Node.bat instead.
  pause
)
endlocal
`);

const LAUNCH_NODE_BAT = toCRLF(`@echo off
setlocal
title Court Buddy Australia - Offline Portable (Node.js)
where node >nul 2>nul
if errorlevel 1 (
  echo [Error] Node.js was not found in PATH.
  echo Please run Launch-CourtBuddy-Portable.bat instead (requires no Node.js).
  pause
  exit /b 1
)
node "%~dp0server-local.mjs"
pause
endlocal
`);

const PORTABLE_PS1 = toCRLF(`# Court Buddy Australia — Zero-Dependency Offline Windows Loopback Server
# Binds strictly to http://127.0.0.1 (unreachable from Wi-Fi/LAN/Internet).

$ErrorActionPreference = 'Stop'
$AppRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'app'))

if (-not (Test-Path (Join-Path $AppRoot 'index.html'))) {
  Write-Host '[ERROR] Could not find app\\index.html next to this launcher.' -ForegroundColor Red
  exit 1
}

$MimeTypes = @{
  '.html'        = 'text/html; charset=utf-8'
  '.js'          = 'application/javascript; charset=utf-8'
  '.mjs'         = 'application/javascript; charset=utf-8'
  '.css'         = 'text/css; charset=utf-8'
  '.json'        = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'
  '.svg'         = 'image/svg+xml'
  '.png'         = 'image/png'
  '.jpg'         = 'image/jpeg'
  '.jpeg'        = 'image/jpeg'
  '.webp'        = 'image/webp'
  '.ico'         = 'image/x-icon'
  '.woff'        = 'font/woff'
  '.woff2'       = 'font/woff2'
  '.txt'         = 'text/plain; charset=utf-8'
  '.pdf'         = 'application/pdf'
}

$Listener = $null
$SelectedPort = 4173

for ($port = 4173; $port -le 4185; $port++) {
  $candidate = New-Object System.Net.HttpListener
  $candidate.Prefixes.Add("http://127.0.0.1:$port/")
  try {
    $candidate.Start()
    $Listener = $candidate
    $SelectedPort = $port
    break
  } catch {
    try { $candidate.Close() } catch {}
  }
}

if ($null -eq $Listener) {
  Write-Host '[ERROR] Could not bind to any local port between 4173 and 4185.' -ForegroundColor Red
  exit 1
}

$Url = "http://127.0.0.1:$SelectedPort/"
Write-Host "Court Buddy is running locally at: $Url" -ForegroundColor Green
Write-Host "All case files stay 100% on your device. Keep this window open while working."
Write-Host "Press Ctrl+C or close this window to shut down cleanly."
Write-Host ""

Start-Process $Url

try {
  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $Request = $Context.Request
    $Response = $Context.Response

    try {
      $RawPath = [System.Uri]::UnescapeDataString($Request.Url.AbsolutePath)
      if ([string]::IsNullOrWhiteSpace($RawPath) -or $RawPath -eq '/') {
        $RawPath = '/index.html'
      }

      $Relative = $RawPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
      $CandidatePath = [System.IO.Path]::GetFullPath((Join-Path $AppRoot $Relative))

      # Guard against path traversal
      if (-not $CandidatePath.StartsWith($AppRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
        $Response.StatusCode = 403
        $Response.OutputStream.Close()
        continue
      }

      if (-not (Test-Path $CandidatePath -PathType Leaf)) {
        # SPA route fallback to index.html
        $CandidatePath = Join-Path $AppRoot 'index.html'
      }

      $Ext = [System.IO.Path]::GetExtension($CandidatePath).ToLowerInvariant()
      $ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { 'application/octet-stream' }
      $Bytes = [System.IO.File]::ReadAllBytes($CandidatePath)

      $Response.StatusCode = 200
      $Response.ContentType = $ContentType
      $Response.Headers.Add('Cache-Control', 'no-cache')
      $Response.ContentLength64 = $Bytes.LongLength
      $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    } catch {
      try { $Response.StatusCode = 500 } catch {}
    } finally {
      try { $Response.OutputStream.Close() } catch {}
    }
  }
} finally {
  if ($Listener.IsListening) { $Listener.Stop() }
  $Listener.Close()
}
`);

const SERVER_LOCAL_MJS = `#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, 'app');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = (urlPath === '/' ? 'index.html' : urlPath.replace(/^\\/+/, ''));
  let filePath = path.resolve(APP_ROOT, rel);

  if (!filePath.startsWith(APP_ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    filePath = path.join(APP_ROOT, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(filePath).pipe(res);
});

const startPort = Number(process.env.PORT) || 4173;
function listenOn(port) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && port < 4185) {
      listenOn(port + 1);
    } else {
      console.error('Failed to start local server:', err.message);
      process.exit(1);
    }
  });
  server.listen(port, '127.0.0.1', () => {
    const url = \`http://127.0.0.1:\${port}/\`;
    console.log(\`Court Buddy Portable running at \${url}\`);
    console.log('Keep this window open while using Court Buddy. Press Ctrl+C to stop.');
    if (process.platform === 'win32') {
      exec(\`start "" "\${url}"\`);
    }
  });
}

listenOn(startPort);
`;

const PORTABLE_README = toCRLF(`========================================================================
  COURT BUDDY — PEOPLE'S LEGAL SHIELD AUSTRALIA
  Offline Windows 10 / 11 Portable Edition (USB & Desktop Ready)
========================================================================

100% LOCAL · ZERO AI · ZERO CLOUD · ZERO INSTALLATION REQUIRED

QUICKSTART (3 STEPS)
--------------------
1. Extract ALL files from this ZIP into a folder on your PC or USB drive
   (do not run directly from inside the zipped folder preview).

2. Double-click:  Launch-CourtBuddy-Portable.bat
   - Your default browser will open automatically at http://127.0.0.1:4173
   - Keep the black launcher window open while using Court Buddy.
   - Note: If Windows SmartScreen asks, click "More info" -> "Run anyway".

3. When finished, export an AES-256-GCM Encrypted Backup (.json) inside
   Court Buddy (Post-Hearing, Vault & Safety) if you want to carry your
   case data between computers on a USB drive. Then close the launcher window.

INCLUDED FILES
--------------
- Launch-CourtBuddy-Portable.bat : Main zero-install Windows 10/11 launcher
- portable-server.ps1            : Offline 127.0.0.1 loopback server script
- Launch-CourtBuddy-Node.bat     : Optional fallback if Node.js 18+ is installed
- server-local.mjs               : Zero-dependency Node.js fallback server
- app/                           : Full compiled offline web application
- docs/                          : PRD, Developer Guide, AUD Valuation & Guides

PRIVACY & DISCLAIMER
--------------------
- Binds strictly to 127.0.0.1 (this PC only). No external servers or AI calls.
- Court Buddy provides structured Australian procedural information and local
  document organisation tools. It is NOT legal advice.
`);

// ---------------------------------------------------------------------------
// 3. Assemble & Package
// ---------------------------------------------------------------------------
function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function main() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.log('[build:portable] dist/ not found — running `npm run build` first...');
    execSync('npm run build', { cwd: ROOT_DIR, stdio: 'inherit' });
  }

  fs.mkdirSync(RELEASE_DIR, { recursive: true });
  if (fs.existsSync(STAGING_DIR)) {
    fs.rmSync(STAGING_DIR, { recursive: true, force: true });
  }
  if (fs.existsSync(ZIP_PATH)) {
    fs.rmSync(ZIP_PATH, { force: true });
  }

  fs.mkdirSync(STAGING_DIR, { recursive: true });

  // Copy compiled SPA into app/
  copyDirRecursive(DIST_DIR, path.join(STAGING_DIR, 'app'));

  // Copy complete docs suite + README.md into docs/
  const targetDocsDir = path.join(STAGING_DIR, 'docs');
  fs.mkdirSync(targetDocsDir, { recursive: true });
  if (fs.existsSync(DOCS_DIR)) {
    copyDirRecursive(DOCS_DIR, targetDocsDir);
  }
  const readmeSrc = path.join(ROOT_DIR, 'README.md');
  if (fs.existsSync(readmeSrc)) {
    fs.copyFileSync(readmeSrc, path.join(targetDocsDir, 'README.md'));
  }

  // Write portable Windows launchers and readme
  fs.writeFileSync(path.join(STAGING_DIR, 'Launch-CourtBuddy-Portable.bat'), LAUNCH_BAT, 'utf8');
  fs.writeFileSync(path.join(STAGING_DIR, 'portable-server.ps1'), PORTABLE_PS1, 'utf8');
  fs.writeFileSync(path.join(STAGING_DIR, 'Launch-CourtBuddy-Node.bat'), LAUNCH_NODE_BAT, 'utf8');
  fs.writeFileSync(path.join(STAGING_DIR, 'server-local.mjs'), SERVER_LOCAL_MJS, 'utf8');
  fs.writeFileSync(path.join(STAGING_DIR, 'PORTABLE_README.txt'), PORTABLE_README, 'utf8');

  // Pack into standard ZIP
  const { entryCount, bytes } = createZipArchive(STAGING_DIR, BUNDLE_NAME, ZIP_PATH);

  // Clean up temporary staging folder so release/ contains the clean archive
  fs.rmSync(STAGING_DIR, { recursive: true, force: true });

  const sizeMb = (bytes / (1024 * 1024)).toFixed(2);
  console.log(`[build:portable] Created ${path.relative(ROOT_DIR, ZIP_PATH)} (${entryCount} files, ${sizeMb} MB)`);
}

main();
