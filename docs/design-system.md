# SILEXARA — Interface standards

The interface is an independent implementation of the product's visual language, informed by Apple's principles of clarity, agency, familiarity and responsive motion. No Apple trademarks, SF Symbols or NX private source are bundled. A privately maintained Figma library is the working design reference; these public tokens are the implementation contract.

## Foundations
| Token | Light | Dark |
| --- | --- | --- |
| Canvas | #F4F5F7 | #16181D |
| Chrome | #F8F9FB | #202228 |
| Surface | #FFFFFF | #22252C |
| Raised | #FBFCFE | #272B33 |
| Inset | #EFF1F5 | #171A20 |
| Line | #DDE1E8 | #353A45 |
| Text | #17202F | #F0F2F7 |
| Muted | #596577 | #BAC2D1 |
| Accent | #285BD5 | #8AAEFF |
| Accent soft | #E7EFFF | #303F60 |
| Accent ink | #2448AC | #BDD2FF |
| Focus surface | #EAF0FB | #263449 |
| Success | #168652 | #7CE0AC |
| Danger | #A82A27 | #FFB4AD |

- Spacing is a **4px base** expressed in rem, across gap, padding and margin; borders and optical icon strokes are not spacing.
- 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 48, 56 and 64 units. Use semantic tokens, not isolated magic values.
- System font stack with optical sizing, headings tightened, body legible. Cards 16px; focus surface 20px; controls 44px. Responsive layout, not fixed screenshots.
- All interface symbols use the original SVG library (`web/icons.mjs`), 24-unit viewBox, 1.6px stroke. No emojis, no icon fonts. Labels describe actions; SVGs are decorative and hidden from screen readers.
- Neutral, transparent chrome with readable surfaces and high-contrast preference. Light/dark stored locally; no external theme dependency.
- Immediate pointer-down feedback, short transform/opacity effects, no input lock, no idling motion. 120ms control, 180ms view and 220ms sheet/standard transitions, easing `cubic-bezier(.2,.8,.2,1)`. Movement is eliminated on reduced motion; solid chrome on reduced transparency or increased contrast. Gesture-driven springs with velocity inheritance will be implemented only when gesture interactions exist.
- Meaningful states: focus, hover, press, disabled, empty, saving, error; preserve keyboard focus and escape. No speculative AI results or connected status.
- Product copy: accurate, concise, direct, action-oriented; do not promise an integration before it works.

## Curated project skills
Existing skills: [Writing Product & UX Copy](https://github.com/jhonatan-oliveiradev/agent-skills/blob/main/skills/writing-product-and-ux-copy/SKILL.md), [Designing UI Systems](https://github.com/jhonatan-oliveiradev/agent-skills/blob/main/skills/designing-ui-systems/SKILL.md), [Reviewing Apple Platform Interfaces](https://github.com/jhonatan-oliveiradev/agent-skills/blob/main/skills/reviewing-apple-platform-interfaces/SKILL.md), [Craft Premium Motion](https://github.com/jhonatan-oliveiradev/agent-skills/blob/main/skills/craft-premium-motion/SKILL.md), [Art Directing Web Interfaces](https://github.com/jhonatan-oliveiradev/agent-skills/blob/main/skills/art-directing-web-interfaces/SKILL.md), [Building Project Showcases](https://github.com/jhonatan-oliveiradev/agent-skills/blob/main/skills/building-project-showcases/SKILL.md). Use skills as reference, not runtime dependencies. Read the pinned compiler guidance from [Blood](https://github.com/anomalyco/blood/tree/v0.0.30/skills/blood).
Primary design references: [Apple HIG](https://developer.apple.com/design/human-interface-guidelines), [WCAG 2.2](https://www.w3.org/TR/WCAG22/). Test with actual browsers; do not claim WCAG conformance from automated checks alone.

## Quality gate
Run unit tests and real Chromium QA (`scripts/qa.cjs`, `scripts/qa-design.cjs`): keyboard launcher, focus, light/dark, reduced motion, grid sizing, mobile overflow, persistence, core and importer. Visual review light, dark, 390px, keyboard. All source and display status must describe only shipped functionality.
