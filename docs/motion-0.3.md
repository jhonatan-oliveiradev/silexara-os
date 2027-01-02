# Motion and finish of the 0.3 shell

Base: PR #4, `93a4313`. The Blood core, `contracts/` and the stored data formats are unchanged. The Figma reference is page 06, board "v0.6 / Motion system", with the prototypes "Motion · Windows" and "Motion · Theme".

![A window growing from its dock icon while Home fades](assets/motion-0.3/open.webp)

## The system
Everything that moves calls `web/motion.mjs`. Values come from `web/tokens.css`, with the same names as the Figma variables.

| Token | Value | Used for |
| --- | --- | --- |
| `--duration-press`, `quick`, `base`, `slow` | 100, 160, 240, 360 ms | Press; menus and views; windows that leave, snap or rise; windows that open |
| `--duration-theme` | 480 ms, 0 reduced | Spread of the palette |
| `--duration-fade` | 120 ms | The only movement with reduced motion |
| `--travel-space` | 32 px | Change of workspace |
| `--scale-press`, `--scale-depth` | .96 | Press; a window or menu that is further back |
| Spring | Damping 1, no overshoot | Every position and size |

| Moment | What happens |
| --- | --- |
| Open, restore | The window grows from its real dock icon. What was on screen fades under it |
| Minimize, close | The same way back. On minimize the icon answers when the window arrives |
| Switch | The window rises from behind. Only the part that was covered fades in, so what was in sight does not flicker |
| Snap, maximize, drop | Starts from where the window was seen, with the speed of the pointer. Text is not stretched |
| Theme | The new palette spreads from the center of the control over the old one. The two are never blended, so contrast holds in every frame |
| Workspace | The data changes at once, and a still picture of the old area leaves to its side |
| Not possible | The control shakes once and the reason is given in words |
| Loading | Shapes of the view that will open, only when the core takes longer than 160 ms. A backup shows the bytes read |

Rules: transform and opacity only, except the clip of the theme. A movement that is interrupted continues from its place and speed. Focus moves at once and never waits. Nothing loops.

## Checks
| Check | Chromium 159 | Firefox 155 | WebKit 26.6, Linux |
| --- | --- | --- | --- |
| `scripts/qa.cjs` | 43 of 43 | 43 of 43 | 43 of 43 |
| `scripts/qa-design.cjs` | 25 of 25 | 25 of 25 | 25 of 25 |
| `scripts/qa-homologation.cjs` | 14 of 14 | 14 of 14 | 14 of 14 |
| `scripts/qa-motion.cjs`, new | 26 of 26 | 26 of 26 | 26 of 26 |
| `scripts/qa-axe.cjs` | 6 of 6 | Not run again | Not run again |

`node --test scripts/*.test.mjs`: 67 of 67, 9 of them new.

Two WebKit checks in `qa-design` ran out of time while another suite was running, and passed when the suite ran alone. Two older checks now wait for their result instead of reading it in the same instant: the theme, which a view transition changes one frame later, and the import question, which waits for the file to be read. What they require is the same.

`qa-motion` was written first and failed as a whole, because the functions did not exist. Only the Home fade was seen failing on its own before its fix.

## Fluidity
`node scripts/measure-motion.cjs 5`. Headless Chromium, 1440 x 900, four cores, **no GPU**.

| Transition | Median frame | 95% | Worst | Frames over 34 ms | Script, style and layout | Layouts at the start | Layouts while it moves | Left running |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| open a window | 16.7 ms | 16.8 ms | 17 ms | 0 of 215 | 15.5 ms | 5 | 8 | 0 |
| open a second window | 16.7 ms | 16.8 ms | 17 ms | 0 of 212 | 18.2 ms | 8 | 8 | 0 |
| bring a window forward | 16.7 ms | 16.8 ms | 33 ms | 0 of 209 | 14.9 ms | 7 | 8 | 0 |
| snap to the left half | 16.7 ms | 33.3 ms | 50 ms | 1 of 187 | 14.4 ms | 12 | 1 | 0 |
| minimize | 16.7 ms | 16.8 ms | 17 ms | 0 of 211 | 12.9 ms | 7 | 9 | 0 |
| restore from the dock | 16.7 ms | 16.8 ms | 33 ms | 0 of 208 | 14.8 ms | 6 | 8 | 0 |
| open Settings | 16.7 ms | 16.7 ms | 17 ms | 0 of 210 | 15.2 ms | 9 | 8 | 0 |
| theme to dark | 16.7 ms | 33.4 ms | 50 ms | 1 of 174 | 21.8 ms | 13 | 3 | 0 |
| theme to light | 16.7 ms | 33.4 ms | 50 ms | 5 of 172 | 21.2 ms | 13 | 3 | 0 |
| change workspace | 16.7 ms | 16.8 ms | 33 ms | 0 of 211 | 19.8 ms | 8 | 8 | 0 |

Three seconds after the last action, 1.5 s of rest had no layout, no style work and no animation in all five rounds. The layouts counted while something moves are spread over about 40 frames: the movement itself needs none. The theme is the heaviest moment, because the browser draws the whole screen twice. These numbers compare runs on one machine. They do not promise a frame rate on another one.

`node scripts/film-motion.cjs out.mp4` films the transitions. It slows the page down and speeds the film up, so the film shows the movement and is not proof of the frame rate.

## Also fixed
- Home vanished in one frame when a window opened.
- F6 with the cursor in a field left the focus and the saved order on the old window. This was already in PR #4.

## Limits
- Not tested: real Safari, a real phone or tablet, a screen reader, a 120 Hz display.
- A theme change that comes from the operating system has no origin on the screen, so it applies at once.
- Without view transitions the theme also changes at once.
- On a phone, windows are full screen: they appear without the trip from the dock, which does not exist there.
- The Figma prototypes were checked as still frames, not played.
