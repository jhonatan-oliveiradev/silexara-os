# SILEXARA / Personal OS — development preview 0.1
An offline, open-source-friendly personal computing workspace, designed for eventual native Linux integration. Current interface is a WebAssembly browser preview, not an OS or an AI execution runtime.

## Run
Open `Personal-OS-0.1.html` locally in a modern browser. No server or installation is needed. Create a workspace, organize tasks, write Markdown notes, register an optional agent and explicitly review/queue a mission. Export JSON backups; file-origin browser storage behavior varies, so export important data. No data is transmitted.

## Architecture
- `lib.blood`: actual Blood task and mission transitions, workspace bounds, capability subset verification. Compiled to a 289-byte WASM module with zero imports (not a benchmark of the platform).
- `web/state.mjs`: portable versioned local state, validation, bounded workspace storage. No secrets.
- `web/app.mjs` and `web/style.css`: accessible UI adapter.
- `web/core.wasm`: generated artifact, included to run offline; not a substitute for source.
- `scripts/`: source build, native policy tests, WASM parity and browser integration QA.

## Build
Install Blood **0.0.30** from its official immutable release, verify the release archive's SHA-256, and provide Clang/LLD (19 tested). Set `BLOOD_TOOLCHAIN=local`; no automatic update. Run `sh scripts/build.sh`, then `node --test scripts/*.test.mjs`. On Linux with Playwright and Chromium installed, run `CHROMIUM_PATH=/path/to/chromium node scripts/qa.cjs`.
Release: https://github.com/anomalyco/blood/releases/tag/v0.0.30
Linux x86_64 SHA-256: 634709a5df3dcea0b6922ad6d48c426cfe92987f1457c4a13e678ab4915cf1ab

## Verified
4 Blood tests, typecheck, actual wasm build, 7 Node tests, Chromium desktop/mobile isolated offline file (task state, workspace separation, launcher keyboard, notes reload, agent review/queue, no JS errors). Built-in file-browser limitations and Windows/Linux native interoperability are not yet validated.

## Roadmap and non-goals
Next: native Linux adapter, versioned extension manifests, Markdown vault import/export with permission picker, agent provider interfaces with explicit consent, actual app launcher with executable allowlist, local-only process supervision. No claims that agent execution, ArtCraft, Coucou, Linux session or installer already work. Avoid shipping pre-alpha Blood crypto/TLS; privileged functionality belongs in audited host boundaries.
Open-source license: MIT (original source), no upstream toolchain included. ArtCraft, Claude, Codex, Antigravity and Coucou are independently maintained applications/providers; names only identify planned integration targets.
