# Court Buddy Australia — Native Desktop Build (Tauri v2)

This folder provides a ready-to-build **Tauri v2** native desktop wrapper around the compiled `../dist` web application, producing:
- **Windows 10 / 11:** Native `.msi` and NSIS `.exe` installers (~8–12 MB, uses built-in Edge WebView2)
- **macOS (Apple Silicon & Intel):** Native `.dmg` bundle
- **Linux:** `.AppImage` package

## Prerequisites
1. [Rust toolchain](https://rustup.rs/) (`rustc 1.77+`)
2. Tauri CLI v2: `cargo install tauri-cli --version "^2"`
3. On Windows: Microsoft Visual Studio C++ Build Tools + WebView2 (pre-installed on Windows 10/11)

## Build Steps
From the repository root:
```bash
npm install
npm run build
cd desktop-tauri
cargo tauri build
```

For Windows Authenticode code-signing (eliminating SmartScreen warnings), set your EV/OV certificate thumbprint in `tauri.conf.json -> bundle.windows.certificateThumbprint` before running `cargo tauri build`.

See `../docs/NATIVE_DESKTOP_AND_SECURITY_DEPLOYMENT.md` for full code-signing, macOS notarisation, and CLC kiosk deployment steps.
