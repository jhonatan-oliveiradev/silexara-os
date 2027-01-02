<p align="center"><img alt="Silexara OS — Your workspace, your rules" src="docs/assets/cover.svg" width="100%"></p>

<h1 align="center">SILEXARA OS</h1>
<p align="center"><strong>Local-first computing for people and their agents.</strong></p>
<p align="center">
  <img alt="Status: development preview" src="https://img.shields.io/badge/status-development%20preview-285BD5">
  <img alt="Blood 0.0.30" src="https://img.shields.io/badge/Blood-0.0.30-344D82">
  <img alt="Runtime: WebAssembly" src="https://img.shields.io/badge/runtime-WebAssembly-5753A0">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-4E6878">
</p>

<p align="center"><a href="#try-it">Try it</a> · <a href="#principles">Principles</a> · <a href="#architecture">Architecture</a> · <a href="#roadmap">Roadmap</a> · <a href="CONTRIBUTING.md">Contribute</a></p>

> SILEXARA is a development preview, not yet a bootable operating system. The rendered interface is a local browser application: the Blood core runs as real WebAssembly. No agent is executed, no external account is required.

## A space that works for you

SILEXARA brings workspaces, tasks, Markdown notes and agent mission drafts together in a local environment. Data belongs to the user. Applications and providers are optional, replaceable adapters, not a lock-in.

<p align="center"><img alt="Actual Silexara 0.2 preview in light appearance" src="docs/assets/preview-light.webp" width="100%"></p>
<p align="center"><img alt="Actual Silexara 0.2 preview in dark appearance" src="docs/assets/preview-dark.webp" width="100%"></p>

*Actual Chromium captures from the development preview. The cover above is original concept artwork.*

## Try it

Download [the offline preview](SILEXARA-OS-0.2.html) (use GitHub Raw / download), save it and open it in a modern desktop browser. No installation or server required. Press **Ctrl/Cmd + K** to launch a view. Create a workspace, add a task, edit notes or register an agent draft. Export local backups in System; browser storage for local files can vary.

## Principles

| | |
|---|---|
| **Local first** | No mandatory account, telemetry or service. Export and import portable JSON, and export Markdown. |
| **Human agency** | Explicit review and capability checks before a mission enters the local queue. Execution is future work. |
| **Open ecosystem** | Independent applications, interchangeable agent providers and a path to native Linux. |
| **Craft** | Original vector icons, 4px grid, light/dark materials, responsive motion, keyboard and accessibility preferences. |

## What works today

| System | Preview 0.2 |
|---|---|
| Workspace | Create and switch workspace; local state persists |
| Task state | To do → in progress → done; Blood verifies transitions |
| Notes | Offline scratchpad and Markdown export |
| Launcher | Keyboard search, focus retention, Escape |
| Agents | Register optional provider locally; scope and review mission then queue without execution |
| System | Appearance switch, verified JSON import/export, no external communication |

## Architecture

```text
  Browser UI  ·   original SVG + design tokens
      │
  State adapter  ·   versioned local JSON / Markdown
      │
  Blood core  ·   compiled WASM, no imports
      │
  Native host adapters  ·   planned
      ├── Flexible AI providers (permission broker)
      ├── Browser and apps (optional)
      └── Linux desktop session (planned)
```

The core owns policy and transition checks. The host owns persistence, rendering and future privileged operations. The preview includes a generated WebAssembly artifact for reproducibility, not an implementation of a kernel.

```sh
# Requires Blood 0.0.30, Clang/LLD and Node.js.
sh scripts/build.sh
node --test scripts/*.test.mjs
# Optional actual Chromium QA:
CHROMIUM_PATH=/path/to/chromium node scripts/qa.cjs
CHROMIUM_PATH=/path/to/chromium node scripts/qa-design.cjs
```

Official [Blood 0.0.30 release](https://github.com/anomalyco/blood/releases/tag/v0.0.30); pin exact compiler, verify artifact checksums, and avoid unaudited crypto/TLS. Linux x86_64 compiler archive SHA256: `634709a5df3dcea0b6922ad6d48c426cfe92987f1457c4a13e678ab4915cf1ab`.

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 0.1 · Foundation | Core policies, local workspace and web preview | Demonstrated |
| 0.2 · Experience | Design system, light/dark, vector icons, interaction | Preview |
| Next · Native host | Linux host, portable files, safe app launcher | Planned |
| Next · Agent adapters | Scoped permissions, audit, execution and revocation | Planned |
| Future · Browser | Orla optional integration and WebKitGTK Linux adapter | Proposed |
| Future · Distribution | Bootable Linux image, package updates, security and rollback | Vision |

Read [design system](docs/design-system.md), [browser architecture proposal](docs/decisions/002-browser-adapter.md), [contribution guidelines](CONTRIBUTING.md) and [license](LICENSE).

## Status and credits

The initial Blood compiler was verified against its official archive SHA-256, four native Blood tests passed; the current preview keeps that same core and runs nine Node/WASM tests plus real Chromium tests. No claimed Linux native build or running agents yet. [Aer](https://github.com/the-25/aer-browser) is a design/architecture reference only; no Aer code is bundled. SILEXARA is independent of Apple and of the optional ecosystem tools.

**MIT licensed original source.** Contributions welcome.

<p align="center"><strong>Made for the way you work.</strong></p>
