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
| All of `node --test scripts/*.test.mjs`, at `a043d69` | | 50 of 50 |
| All of `scripts/qa.cjs`, at `a043d69` | | 40 of 40 |
| All of `scripts/qa-design.cjs` | | 25 of 25 |

The unit test and the flow that did not fail there still guard the fix. The first checks that layout and Undo follow an ID. The second opens saved data that has a layout for that ID, which hid the crash.

The flow checks failed now and then because, under load, Chromium can reload a `file://` page before it has kept what was just stored. `scripts/harness.cjs` now stores the test data again when that happens.

## Second round: two more cases in `a043d69`
**IDs that meet.** With workspaces `constructor` and `id-constructor`, the state gave the first one the ID `id-constructor-`, while layouts and Undo looked for `id-constructor`, the other workspace. Both now use one map, which also covers deleted items and the item after them. When `a043d69` had already replaced the ID in the state only, the session is matched to it. If `a043d69` had also saved the session, an Undo made before that may still name the other workspace, because the original ID is gone. The task itself is kept. Since then, such an Undo asks for the workspace: see [Homologation](homologation-0.3.md).

**The complete result counts.** The time of a note was written after the size check, so an edit could end up to 12 bytes over 4,000,000. The position of the selected workspace and the access of a mission could also add a byte. Every edit that can add bytes now goes through one function that measures the result and takes all of it back when it does not fit.

| Check | On `a043d69` | After |
| --- | --- | --- |
| 7 new tests in `scripts/limits.test.mjs`, one of them at exactly 4,000,000 bytes and one byte more | 7 failed | 7 pass |
| 3 new flows in `scripts/qa.cjs`: Undo after a collision, with and without a reload; a full browser store; a note at the exact limit | 3 failed | 3 pass |
| All of `node --test scripts/*.test.mjs` | | 57 of 57 |
| All of `scripts/qa.cjs` | | 43 of 43 |
| All of `scripts/qa-design.cjs` | | 25 of 25 |

`readSaved`, which opens state and session together, is new. For the run on `a043d69` it was a stand-in that called `validate` and `readSession` as that commit does.
