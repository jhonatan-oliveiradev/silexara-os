# ADR-002 — Browser and application ecosystem (proposed)
Date: 2027-01-01. Status: planned, not implemented.

Use the existing Orla browser as an optional application and future default candidate rather than maintaining a second independent engine.

## Reference
[Aer](https://aer.beauty) ([MIT repository](https://github.com/the-25/aer-browser)) is a macOS browser with SwiftUI/AppKit, WKWebView and Rust. Valuable concepts: workspace-based vertical tabs, pinned/sleeping tabs, search, split view, unobtrusive motion and local storage. Its native implementation cannot be imported wholesale to Linux. If compatible source is reused, record exact upstream commit, license notices and modifications. No copying its branding, artwork or unrelated protected assets.

## Existing Orla
Rust/Tauri and WebView2 on Windows; lazy restored tabs exist, but loaded hidden tabs still retain memory. Linux features need a real implementation/validation. No private source bundled here.
1. Browser preview: an explicit external launch adapter and a design prototype; arbitrary destinations cannot be safely embedded in iframes. Never bypass CSP or X-Frame-Options.
2. Host: Linux WebKitGTK/Tauri adapter first, with observable warm/cold/preserved tab lifecycle, durable session and normal browser capabilities. Evaluate Chromium/CEF only after comparison.
3. Agent sessions: scoped, isolated profiles; no raw shell, arbitrary JS injection or personal credentials. High-level navigation operations, explicit action approval, audit, expiry, revocation and clear distinction from user browsing.
4. Distro candidate: package with replaceable XDG default browser association, regular security updates, crash recovery, rollback, memory/CPU benchmarks and functional acceptance. No enforced vendor or browser.

Coucou agent orchestration, ArtCraft creative suite, NX Workspace project connector and additional third-party apps are optional adapters. Core functionality must work without them or accounts.
