# Independent review of 0.3: two blockers and their fixes

Decisions 12 to 14 of [ADR-003](decisions/003-desktop-shell.md) explain the rules. Left: commit `ec89589`. Right: after the fixes. Same data, clock and window size, in Chromium.

## 1. A backup with the ID "constructor"
Cause: the ID was valid, and `session.layouts` was a plain object, so the lookup found an inherited function instead of a layout. The import was saved and the next load failed.

![After importing a backup with the ID "constructor" and reloading: the shell did not open before, and opens now](assets/fixes-0.3/reload.webp)

## 2. A backup that could not be restored
Cause: editing had no total limit, and only import had one. 41 notes of 100,000 characters made a file of 4,104,384 bytes that import refused.

![Importing that exported file: refused before, accepted now](assets/fixes-0.3/import.webp)

New data can no longer grow that far. What does not fit is refused, with the reason.

![Pasting 120,000 bytes at the limit: accepted without notice before, refused with the reason now](assets/fixes-0.3/limit.webp)

## Also found: an import without room
The import replaced the data on screen and said "Backup imported", while nothing had been saved. Now nothing changes, and the notice says why.

![Importing when the browser store is full: a false success before, an error and the same data now](assets/fixes-0.3/quota.webp)

## Tests
The new tests were run against `ec89589` first.

| Check | On `ec89589` | After |
| --- | --- | --- |
| `scripts/limits.test.mjs`: inherited names, bytes at the limit, round trip, messages | 10 of 11 failed | 11 of 11 pass |
| New flows in `scripts/qa.cjs`: real import and reload, quota, recovery, first use | 10 of 11 failed | 11 of 11 pass |
| All of `node --test scripts/*.test.mjs` | | 50 of 50 |
| All of `scripts/qa.cjs` | | 40 of 40 |
| All of `scripts/qa-design.cjs` | | 25 of 25 |

The unit test and the flow that did not fail there still guard the fix. The first checks that layout and Undo follow an ID. The second opens saved data that has a layout for that ID, which hid the crash.

The flow checks failed now and then because, under load, Chromium can reload a `file://` page before it has kept what was just stored. `scripts/harness.cjs` now stores the test data again when that happens.
