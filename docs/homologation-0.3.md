# Homologation of the 0.3 shell

Every screen, state and flow was checked against Design System v0.4 and v0.5 in Figma and in three browser engines. Base: `main` at `f24bb94`.

## What was run
| Engine | Build | Viewports |
| --- | --- | --- |
| Chromium | 153.0.8010.12, Playwright 1.63 | 320 to 1920 px, touch on phone sizes |
| Firefox | 155.0, Playwright build 1543 | The same. Playwright has no mobile mode for Firefox, so size and touch only |
| WebKit | 26.6, Playwright build 2359 on Linux | The same |

WebKit on Linux is the engine, not the Safari app. **Not tested:** Safari on macOS or iOS, any screen reader, any real phone or tablet, and a browser with its own window instead of headless.

| Check | `main` | After |
| --- | --- | --- |
| `node --test scripts/*.test.mjs` | 57 of 57 | 58 of 58, one new |
| `scripts/qa.cjs`, flows | 43 in Chromium, 41 in Firefox and WebKit | 43 of 43 in each |
| `scripts/qa-design.cjs`: contrast, grid, names, targets, overflow, zoom, motion, forced colors, focus | 25 of 25 in each | 25 of 25 in each |
| `scripts/qa-homologation.cjs`, new | 2 of 14 in each | 14 of 14 in each |
| `scripts/qa-axe.cjs`, new: axe-core 4.14.1, WCAG 2.2 A and AA | Not run | 6 of 6 in each, no violation |

With four suites at once on four cores, one Firefox and one WebKit check ran out of their 5 seconds. Both suites pass whole when run alone, which is the result above. Run one suite at a time on a small machine.

Two of the 14 new checks also pass on `main`. They guard behavior that the fixes touch.

## Found and fixed
| Problem | Effect | Fix |
| --- | --- | --- |
| Two tabs wrote over each other | An edit, or an Undo, made in one tab was lost when the other saved before it had heard of it | A tab takes what is stored before it changes or saves anything, and puts text that is still waiting on top |
| Two tabs shared the open workspace | Switching in one switched the other, and a task typed for one workspace went to another | Each tab stays in its own workspace |
| An old Undo could name the wrong workspace, known since `a043d69` | The task went to another workspace without notice | The task that came after it settles the place. Otherwise a dialog asks, and nothing is written before the answer |
| IDs were repaired in place | The original data was gone | It is copied first under `silexara:original`. Without room, nothing is written until it was saved to a file |
| Copies could not be reached | Recovery copies were kept but there was no way to get them | Data and privacy has Save copies, only when there are some |
| Shift F10 did nothing in Firefox and WebKit | Window and item menus had no such key there | The shell opens the menu itself |
| A long word in a workspace, agent or mission name | The page became wider than a 320 px screen, and text ran out of its card | Words wrap, and the page never grows past the screen |

## Brought back to the design
Left: Figma. Middle: `main`. Right: now. Chromium, same data, clock and size. The other captures of `scripts/capture.cjs` did not change, apart from the same key row after a deletion.

![Tasks, empty](assets/homologation-0.3/tasks-empty.webp)
![Tasks with keyboard focus: the key row is new](assets/homologation-0.3/tasks-keyboard.webp)
![Agents, empty](assets/homologation-0.3/agents-empty.webp)
![Replace data, with its icon](assets/homologation-0.3/import-confirm.webp)
![Data and privacy on a phone: short buttons beside the text](assets/homologation-0.3/phone-data.webp)

## Long words
![Before and after at 320 and 390 px](assets/homologation-0.3/long-words.webp)

## An old Undo that fits two workspaces
This dialog is not in Figma. It is made of the existing dialog and select.

![The dialog asks which workspace the task belongs to](assets/homologation-0.3/undo-home.webp)

## The same screen in three engines
![Mission review in Chromium, Firefox and WebKit](assets/homologation-0.3/engines.webp)
![Mission review on a phone size in Chromium, Firefox and WebKit](assets/homologation-0.3/engines-phone.webp)

## Run it again
```sh
node scripts/build-preview.mjs && node --test scripts/*.test.mjs
for b in chromium firefox webkit; do for t in qa qa-design qa-homologation; do BROWSER=$b node scripts/$t.cjs; done; done
# axe-core is not a dependency: npm pack axe-core, unpack it, then
AXE=path/to/axe.min.js BROWSER=webkit node scripts/qa-axe.cjs
```

## Open
- Fields use 16 px text on iOS, because Safari there zooms into smaller ones. The rule is in place but was not seen on a device.
- Two tabs that change the same text at the same moment: the last one wins. Changes to different things are both kept.
- Copies of old data stay in the browser and take room. There is no button to delete them.
