# Personal OS v0.1 Implementation Plan

> Execute tasks in order, test before implementing each behavior.
**Goal:** real Blood/WASM workspace with portable local state.
**Architecture:** pure scalar Blood policies exported as WASM, JS storage/DOM adapter with explicit permission boundary. 
**Tech Stack:** Blood 0.0.30, Clang/LLD 19, native browser DOM/CSS, Node built-in tests.
**Spec:** docs/superpowers/specs/2027-01-01-personal-os-design.md

## Constraints
No network, real agent execution, installation, credentials, production or OS changes. Toolchain pinned. UI must fail closed when WASM unavailable.

## Tasks
- [x] Core: RED tests in core-tests.blood for task transitions, allowed scope subset, workspace selector and mission status; implement lib.blood; blood test; build web/core.wasm; verify actual export parity with Node.
- [x] State adapter: RED Node tests for schema, invalid import, scope policy, workspace isolation, local mutations; implement web/state.mjs. Test all.
- [x] Shell: build accessible desktop launcher, task toggle, note editing, mission registration, provider catalogue, export/import. Verify real Chromium keyboard and persistence incl narrow display. No fake runtime connectivity.
- [x] Package: source, build commands, license proposal, portable self-contained preview, QA evidence. No GitHub publication.
