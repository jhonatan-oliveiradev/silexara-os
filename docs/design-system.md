# SILEXARA: interface standards

Version 0.3, implemented from Design System v0.4 and the v0.5 screens. The private Figma file is the visual reference. `web/tokens.css` is the implementation contract. No Apple trademarks, SF Symbols or NX private source are bundled.

## Color
Absolute black and white, neutrals, and one accent, Ember. Ember marks the main action, the selection and focus. Errors use burnt clay, always with an icon and words.

| Token | Light | Dark |
| --- | --- | --- |
| canvas | #FFFFFF | #000000 |
| chrome | #FAFAFA | #0B0B0B |
| surface | #F7F7F7 | #141414 |
| raised | #FFFFFF | #1B1B1B |
| inset | #EEEEEE | #242424 |
| text | #000000 | #FFFFFF |
| muted | #595959 | #B6B6B6 |
| border, for controls | #818181 | #707070 |
| separator, decorative | #DFDFDF | #303030 |
| primary, accent, focus | #8F3541 | #D08B93 |
| accent soft | #F6EBEC | #2B1A1C |
| error | #8A3A0C | #E8A27C |
| success | #22613F | #8CC7A4 |
| warning | #6F4E0B | #D9B56C |

`scripts/design.test.mjs` computes contrast from these values: 4.5:1 for text pairs, 3:1 for control borders and focus.

## Type, space and shape
- Inter for the interface, Geist Mono for code and Markdown source. Both are bundled under the SIL Open Font License 1.1 (`web/fonts/`).
- Spacing follows a 4 px base in rem, for padding, gap and margin. One pixel borders and icon strokes are not spacing.
- Radii: 4 compact, 8 small, 12 control, 16 card, 24 window. Controls are 44 px high. Menu rows are 36 px and menu bar controls 32 px.
- Auto Layout maps to flex and grid: padding and gap come from the frame, Fill becomes `flex: 1`, Hug is the natural size.

## Material and motion
- Glass only where something floats: menu bar, dock, launcher, menus, notifications. **Reduce transparency**, or the system preference, makes it solid.
- One light from above: a fine bright edge on top, a layered shadow below, and a deeper one (`--shadow-lifted`) only while a window is in the hand.
- All movement goes through `web/motion.mjs`. Do not write `animate()`, a keyframe or a duration in an app. Hover, press and selection are CSS transitions with the same tokens. The system, its tokens and its measurements are in [motion-0.3.md](motion-0.3.md).
- 100 ms press, 160 ms quick, 240 ms base, 360 ms slow, 480 ms theme. Input is never locked while something moves, and what is interrupted goes on from where it is, at the speed it has.
- **Reduce motion**, or the system preference, turns every movement into a fade of 120 ms or less, and the theme changes at once.
- Loading shapes appear only after 160 ms of real waiting, and a progress bar only shows bytes that were read.

## Components
`web/components.mjs` has the building blocks (button, icon button, field, select, checkbox, switch, segmented control, badge, sidebar, page header, notice, state panel, widget, task row, setting row). `web/dialogs.mjs` has the dialog, launcher, menu, bottom sheet and notifications. Use these before writing markup in an app, and add a variant before a second component.

Icons are original SVGs (`web/icons.mjs`), 24 unit view box, 1.6 px stroke, MIT like the rest of the source. They are decorative: the label carries the meaning. No emoji, no icon font.

## Layout
| Width | Behavior |
| --- | --- |
| 1024 px and up | Full desktop. Windows can sit side by side. |
| 768 to 1023 px | Home in two columns, sidebars of 200 px, windows one over the other. |
| Below 768 px | One app at a time, tab bar instead of dock, dialogs at the bottom, item menus as a bottom sheet. A dialog with a text field stays at the top, clear of the keyboard. Notices sit 16 px above the tab bar, and lists scroll clear of them. |

An app shows its sidebar only when it has places to choose from and its window is at least 704 px wide.

## Deleting
| Item | Asks first | Undo |
| --- | --- | --- |
| Task, mission | No | Yes, button or Ctrl Z, until the notice is dismissed |
| Note | Yes | No |
| Workspace | Yes, with a backup offered | No |
| Only workspace | Cannot be deleted, and the menu says why | |

After a deletion, focus goes to the item that takes its place. A question that deletes starts with focus on the button that keeps. F2, Delete and Shift F10 work on the row or card in focus.

## Copy and honesty
Say what happened and what to do next. A concept is labelled Concept and has no fake content. A mission is a draft, reviewed or queued, never running. Meaning never depends on color alone.

## Curated project skills
Existing skills: [Writing Product & UX Copy](https://github.com/jhonatan-oliveiradev/agent-skills/blob/main/skills/writing-product-and-ux-copy/SKILL.md), [Designing UI Systems](https://github.com/jhonatan-oliveiradev/agent-skills/blob/main/skills/designing-ui-systems/SKILL.md), [Reviewing Apple Platform Interfaces](https://github.com/jhonatan-oliveiradev/agent-skills/blob/main/skills/reviewing-apple-platform-interfaces/SKILL.md), [Craft Premium Motion](https://github.com/jhonatan-oliveiradev/agent-skills/blob/main/skills/craft-premium-motion/SKILL.md), [Art Directing Web Interfaces](https://github.com/jhonatan-oliveiradev/agent-skills/blob/main/skills/art-directing-web-interfaces/SKILL.md), [Building Project Showcases](https://github.com/jhonatan-oliveiradev/agent-skills/blob/main/skills/building-project-showcases/SKILL.md). Use skills as reference, not runtime dependencies. Read the pinned compiler guidance from [Blood](https://github.com/anomalyco/blood/tree/v0.0.30/skills/blood).
Primary design references: [Apple HIG](https://developer.apple.com/design/human-interface-guidelines), [WCAG 2.2](https://www.w3.org/TR/WCAG22/). Test with actual browsers; do not claim WCAG conformance from automated checks alone.

Also used for 0.3: Implementing Reference Faithful UI, Auditing Pixel Perfect Frontend and Building Regression Tests, from the same catalog. The catalog has no Blood skill, so the official one from the Blood repository is used.

## Quality gate
`node --test scripts/*.test.mjs`, then `scripts/qa.cjs` (flows) and `scripts/qa-design.cjs` (contrast, grid, names, target size, overflow from 320 to 1920 px, zoom, motion, material, forced colors, focus). `scripts/qa-homologation.cjs` covers two tabs, old data and long words, and `scripts/qa-axe.cjs` runs axe-core. Set `BROWSER` to `firefox` or `webkit` to run any of them in the other engines. `scripts/capture.cjs` draws every screen with the design data for review next to Figma. Automated checks do not prove WCAG conformance. Screen reader testing is still to be done.
