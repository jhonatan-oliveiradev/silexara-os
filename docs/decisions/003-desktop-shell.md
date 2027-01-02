# ADR-003: desktop shell, windows, deletion and state version 2
Date: 2027-01-02. Status: implemented in the 0.3 preview, waiting for review.

## Context
Design System v0.4 replaces the single page of 0.2 with a desktop: menu bar, dock, launcher and windows. The Blood core and the 0.2 flows had to keep working.

## Decisions
1. **The core is unchanged.** `core.wasm` is byte-identical to 0.2. Blood still decides task steps, workspace changes, mission access and mission steps. If its integrity check fails, nothing opens.
2. **No framework, no dependency.** Plain ES modules. Rules are pure modules tested in Node (`windows`, `shortcuts`, `session`, `markdown`, `state`), drawing is separate. The build packs everything in one offline file, with a content security policy that blocks connections.
3. **Windows are data.** A layout is `{view, windows}`, with one window per app, saved per workspace. It lives outside the backup, because it is comfort and not user data. A damaged layout is dropped, never an error.
4. **Every drag has another way.** The window menu (title icon, right click or Shift F10) places, maximizes and minimizes.
5. **State version 2 adds a list of notes.** The single note of 0.2 remains as the Scratchpad. Version 1 data and backups are migrated. The 0.2 storage key is left as it was, so 0.2 still opens with its own data.
6. **Unreadable data is never written over** without a copy in `silexara:state:recovery`. Import validates first, then asks.
7. **Files and Orla stay concepts.** They open a labelled explanation instead of the sample content drawn in Figma.
8. **Tasks and missions go at once, and can come back.** No question is asked. A notice with Undo stays until it is used or dismissed, and Ctrl Z takes the newest first. What was deleted travels with that notice, outside the backup, so Undo also works after a reload and from another workspace. Dismissing the notice erases it for good. Only the newest Undo is on screen, and earlier ones wait under the bell, up to 20 notices.
9. **A workspace always asks, offers a backup, and has no Undo.** The next one opens if it was the current one. The only workspace cannot be deleted, and the menu says why.
10. **First use appears only when this browser has no data**, from 0.2 or 0.3. No workspace is written before its last step. Theme and comfort apply at once, as the screen says. Restoring a backup there needs no confirmation, because nothing is replaced.
11. **There is no lock screen.** Figma has it as a concept. Without a password and encryption it would only look safe.
12. **Inherited names are never IDs.** `constructor`, `__proto__`, `prototype` and every other name that a JavaScript object inherits were valid IDs, so a layout lookup could find a function and the shell did not open. Such an ID now gets the prefix `id-`, and a number when that name is taken, as in `id-constructor-2`. State, layouts and Undo are opened with one map of IDs, and are then saved together or not at all, so a deleted task always returns to its own workspace. Nothing is rejected, so data that was already saved opens complete. Layouts also live in an object that inherits nothing.
13. **One size rule, in UTF-8 bytes of the exported file.** An edit cannot take the data past 4,000,000 bytes; the complete result is measured, with the time of a note and the widest workspace position, and is kept whole or refused whole, with the reason. Deletion always works. Older data that is already larger can change as long as it does not grow. Import accepts 16,000,000 bytes, more than a browser with the usual store of 5 Mi UTF-16 units can hold at 3 bytes each, so older and larger backups come back too.
14. **Replacing data is all or nothing.** An import, a first restore or an empty start is written first and opened after. Without room, nothing changes. Unreadable data is copied before that under `silexara:state:recovery`, and `:2`, `:3` and so on when an earlier copy is there. If the copy does not fit, the data has to be saved to a file first. Data from a newer version is named as such and left alone.
15. **A repair keeps the original and asks when in doubt.** Before replaced IDs are saved, the stored text of state and session is copied to `silexara:original`, or saved to a file when there is no room. An Undo lists the workspaces it can belong to. One goes back at once, more than one asks.
16. **Tabs share data, not the place.** A tab reads what is stored before it changes or saves anything, and applies its unsaved text on top. The open workspace and its windows belong to the tab.
17. **One motion system, on the browser's own animations.** `web/motion.mjs` samples a critically damped spring into the Web Animations API, moves only transform and opacity, and leaves nothing running. The theme spreads with a view transition, and changes at once where there is none. Details, measurements and limits: [motion-0.3.md](../motion-0.3.md).

## Where the code differs from Figma, on purpose
| Figma | Code | Reason |
| --- | --- | --- |
| Ctrl N, Alt Tab | Alt Shift N, F6 (Alt Tab also works where it arrives) | The browser and the system keep those keys |
| Eye icon while reading a note | Pencil while reading, eye while editing | The icon shows what the button does next |
| No agent registration once agents exist | Register agent button next to the list | 0.2 could register more than one |
| Register agent asks name and type | Also asks which sources it may read | Keeps the 0.2 permission step |
| Tasks side by side has no form or filter | Form and filter stay | Otherwise tasks could not be added there |
| Three filters on phone | Four, with In progress | Same states on every size |
| Files and Orla with sample content | Labelled concept | Decision 7 |
| Long task titles are cut | They wrap | The full text must be readable |
| "Good morning" at 12:24, three open tasks | "Good afternoon", four | Both come from the real clock and data |
| "Its 5 open tasks" when deleting a workspace | Counts every task, done ones too | All of them are removed |
| Task titles in two lines at most | No limit | Same reason as above |
| One workspace notice | Also says where a task went back, if its workspace is not open | Otherwise Undo would look like nothing |
| Keyboard page with seven shortcuts | All shortcuts, and a switch for single keys | WCAG 2.1.4 |
| Import row says "Up to 4 MB", error says "over 4 MB" | No size in the row, "over 16 MB" in the error | Decision 13: larger backups from before have to come back |

## Known limits
- Browsers give a page about 5 Mi characters of storage, for data, recovery copies and Undo together. When it is full, the menu bar says "Not saved" and offers a backup.
- Missions cannot be renamed, and registered agents cannot be renamed or removed. The design has no screen for them.
- A deleted task or mission stays in this browser until its notice is dismissed or pushed out by 20 newer ones.
- Two tabs keep each other's changes, but if both change the same text at the same moment, the last save wins.
- Tested in Chromium, Firefox and WebKit, see [Homologation](../homologation-0.3.md). Not tested in Safari itself, with a screen reader or on a real phone.
- The interface is in English, as in 0.2 and in the design.
- The wordmark is not used, because it is not approved. Only the approved Strike symbol is.
