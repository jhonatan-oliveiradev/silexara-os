<p align="center"><img alt="Silexara OS — Your workspace, your rules" src="docs/assets/cover.svg" width="100%"></p>

<h1 align="center">SILEXARA OS</h1>
<p align="center"><strong>Local-first computing for people and their agents.</strong></p>
<p align="center">
  <img alt="Status: development preview" src="https://img.shields.io/badge/status-development%20preview-8F3541">
  <img alt="Blood 0.0.30" src="https://img.shields.io/badge/Blood-0.0.30-000000">
  <img alt="Runtime: WebAssembly" src="https://img.shields.io/badge/runtime-WebAssembly-3A3A3A">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-595959">
</p>

<p align="center"><a href="#try-it">Try it</a> · <a href="#principles">Principles</a> · <a href="#architecture">Architecture</a> · <a href="#roadmap">Roadmap</a> · <a href="CONTRIBUTING.md">Contribute</a></p>

> SILEXARA is a development preview, not yet a bootable operating system. The rendered interface is a local browser application: the Blood core runs as real WebAssembly. No agent is executed, no external account is required.

## A space that works for you

SILEXARA brings workspaces, tasks, Markdown notes and agent mission drafts together in a local environment. Data belongs to the user. Applications and providers are optional, replaceable adapters, not a lock-in.

<p align="center"><img alt="Silexara 0.3 preview, Home in light" src="docs/assets/preview-0.3-light.webp" width="100%"></p>
<p align="center"><img alt="Silexara 0.3 preview, two windows in dark" src="docs/assets/preview-0.3-dark.webp" width="100%"></p>

*Actual Chromium captures with sample data. The cover above is original concept artwork from 0.2. [Side by side with the design](docs/comparison-0.3.md). [Review fixes](docs/review-fixes-0.3.md). [Motion](docs/motion-0.3.md).*

## Try it

Download [the offline preview](SILEXARA-OS-0.3.html) (use GitHub Raw / download), save it and open it in a modern desktop browser. No installation or server required. Press **Ctrl/Cmd + K** for the launcher, **N** for a new task and **F6** for the next window. All shortcuts are in Settings, Keyboard. Export backups in Settings, Data and privacy; browser storage for local files can vary. Data from 0.2 in the same browser storage is migrated, and its original copy stays. [0.2](SILEXARA-OS-0.2.html) is still here.

## Principles

| | |
|---|---|
| **Local first** | No mandatory account, telemetry or service. Export and import portable JSON, and export Markdown. |
| **Human agency** | Explicit review and capability checks before a mission enters the local queue. Execution is future work. |
| **Open ecosystem** | Independent applications, interchangeable agent providers and a path to native Linux. |
| **Craft** | Original vector icons, 4px grid, light/dark materials, responsive motion, keyboard and accessibility preferences. |

## What works today

| System | Preview 0.3 |
|---|---|
| Desktop | Menu bar, dock, windows that move, resize, snap, maximize and minimize; layout kept per workspace |
| Workspace | Create, rename, switch and delete workspaces; local state persists |
| First use | Name a workspace and choose comfort, or restore a backup |
| Task state | To do → in progress → done; Blood verifies transitions. Rename, delete and undo |
| Notes | Scratchpad and a list of Markdown notes, with preview and export |
| Launcher | Apps, commands and workspaces by keyboard |
| Agents | Register optional provider locally; scope and review mission then queue without execution, or discard it and undo |
| Settings | Light and dark, reduced transparency and motion, shortcuts, verified JSON import/export, no external communication |
| Limits | Up to 4 MB of data, measured as the exported file. Every backup can be imported back while the browser has room |
| Files, Orla | Concepts only, labelled as such |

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
# Only the interface, without the Blood toolchain:
node scripts/build-preview.mjs && node --test scripts/*.test.mjs
# Browser checks, with Playwright installed. BROWSER can be chromium, firefox or webkit. CHROMIUM_PATH is optional:
node scripts/qa.cjs && node scripts/qa-design.cjs && node scripts/qa-homologation.cjs && node scripts/qa-motion.cjs
# Screens with sample data, for review:
node scripts/capture.cjs captures 2
```

Official [Blood 0.0.30 release](https://github.com/anomalyco/blood/releases/tag/v0.0.30); pin exact compiler, verify artifact checksums, and avoid unaudited crypto/TLS. Linux x86_64 compiler archive SHA256: `634709a5df3dcea0b6922ad6d48c426cfe92987f1457c4a13e678ab4915cf1ab`.

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 0.1 · Foundation | Core policies, local workspace and web preview | Demonstrated |
| 0.2 · Experience | Design system, light/dark, vector icons, interaction | Demonstrated |
| 0.3 · Desktop | Shell, windows, launcher, Ember tokens, notes | Preview, in review |
| Next · Native host | Linux host, portable files, safe app launcher | Planned |
| Next · Agent adapters | Scoped permissions, audit, execution and revocation | Planned |
| Future · Browser | Orla optional integration and WebKitGTK Linux adapter | Proposed |
| Future · Distribution | Bootable Linux image, package updates, security and rollback | Vision |

Read [design system](docs/design-system.md), [desktop shell decisions](docs/decisions/003-desktop-shell.md), [browser architecture proposal](docs/decisions/002-browser-adapter.md), [contribution guidelines](CONTRIBUTING.md) and [license](LICENSE).

## Status and credits

The initial Blood compiler was verified against its official archive SHA-256, four native Blood tests passed; the current preview keeps that same core, byte for byte, and adds Node, Chromium, Firefox and WebKit tests. Inter and Geist Mono are bundled under the SIL Open Font License 1.1. No claimed Linux native build or running agents yet. [Aer](https://github.com/the-25/aer-browser) is a design/architecture reference only; no Aer code is bundled. SILEXARA is independent of Apple and of the optional ecosystem tools.

**MIT licensed original source.** Contributions welcome.

<p align="center"><strong>Made for the way you work.</strong></p>
