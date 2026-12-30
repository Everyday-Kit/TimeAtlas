# Time Atlas — UI Interaction Refinement

Status: planned, not implemented. Target: Everyday-Kit/TimeAtlas, main (start from latest HEAD). This is a focused UI/interaction update, not a redesign of astronomy, map engines or the application architecture.

## Scope and non-negotiable constraints

- Preserve existing card illustrations, day/night colors, typography, time axis, groups/profiles, sharing, compact layout, localization (English/Chinese), accessibility, and offline behavior.
- Remove the two permanent action buttons from the bottom-right of every city card. Do not add replacement permanent pencil/trash buttons.
- Make the time itself the time-edit entry; make city name + small downward chevron the City Details entry.
- Replace the old City Details toolbar button with World Maps using the existing root asset `world-maps.svg` (verified filename, not workd-map.svg). Exact toolbar order in the relevant segment: **Meeting → World Maps → Add City**. Leave all other toolbar buttons in their current relative positions; remove any redundant map entry only if it duplicates the same action.
- Reuse the existing modal, city picker, astronomy, map and card state mechanisms. No new heavy runtime dependency, unnecessary abstraction or broad refactor. Keep expensive data and features lazily executed and cached as before; preserve complete offline functionality after the initial cache preparation.
- Use existing state persistence and rendering contracts. Preserve user data, current city source, time zone semantics, DST validation, selected instant and group/profile behavior.
- Inspect latest source before starting; do not overwrite concurrent unrelated work.

## P0 — Card entry points and toolbar

- [ ] Remove the permanent edit-time and delete/change-home controls from normal and compact cards, including stale CSS, event bindings, labels and focus selectors. Preserve the existing UTC offset, date, city name, solar information and layout. Do not introduce empty reserved space or layout jitter.
- [ ] Make the displayed time (digits and AM/PM, where applicable) a semantic keyboard-accessible button styled like the original time text. Preserve font sizes, alignment, colors, and compact presentation. Use a subtle hover/focus/pressed state; no extra pencil or underline in the resting state. Maintain a practical touch hit area without overlapping other actions.
- [ ] Clicking/tapping/keyboard-activating the time opens the existing edit-date/time dialog for that exact card. Reuse the existing local-time conversion, validation, ambiguous/nonexistent DST time handling and global instant update; cancel must leave time unchanged. Do not make the entire card clickable.
- [ ] Render a small downward chevron immediately after the city/clock name (not right aligned to the card). The name and chevron form one semantic button with a localized accessible name, supporting both normal and compact modes. Keep the offset display separate. Long names should truncate/wrap according to existing layout without hiding the chevron or colliding with other content.
- [ ] Wire the name entry to the card-specific City Details flow in P1. Remove the old general City Details toolbar entry; preserve existing unrelated toolbar actions.
- [ ] Use the exact existing root `world-maps.svg` design (currentColor) for the World Maps button, using the existing asset pipeline or equivalent inline SVG without a network dependency; ensure packaged output/offline cache includes the asset if external. Put it immediately after Meeting and immediately before Add City. Localized tooltip/accessible label: World Maps / 全球地图. Open the existing map dialog, defaulting to global daylight on entry and retaining the global time-zone map and other existing map capabilities. No extra eager map loading.
- [ ] Verify entry points on both home and ordinary cards, both clock formats, and normal/compact card layouts.

## P1 — Card-specific City Details and city replacement

- [ ] Open City Details by clicking the name or chevron of any card, including Home City/Home Clock. Bind the dialog to the selected card, not a mutable list index.
- [ ] Reuse existing City Details fields/settings and their semantics. Replace the existing city selector/dropdown in this dialog with read-only display text for the selected city/clock (include secondary country/source info where appropriate) and a Change / 修改 button on the right. Retain existing details and editable settings; do not invent location data for non-geographic clocks.
- [ ] Change opens a separate city selection dialog using the existing city picker, search and categories. For the home card preserve Browser / Location / Manual sources, permission/privacy behavior and current time-zone semantics. Preserve existing constraints for ordinary cards, UTC offsets and time-zone clocks. Prevent invalid duplicates using existing application rules.
- [ ] The picker starts from the current draft; selection confirmation returns to City Details showing the pending city and derived information. Picker cancel or X returns without changing the draft. No live mutation of cards/persistence on picker confirmation. Save in City Details commits the complete draft atomically; outer Cancel, X or Escape discards it. Maintain selected instant, position, and unrelated card settings; preserve order, group/profile membership, and consistent identity according to existing data model. Handle conflicts or invalid selections without partial changes. Do not add an unrelated home-source option to ordinary cards.
- [ ] Avoid nested-modal scrolling/focus bugs. Prefer a single explicit dialog flow or existing supported modal stacking; keep heading/footer fixed and content scrollable, preserve page scroll lock and focus restoration. Do not autofocus the first input on initial dialog opening; focus heading or appropriate semantic target instead. Ensure Escape, back/close, cancel and save have unambiguous semantics.
- [ ] At the bottom of City Details use a fixed action footer with `justify-content: space-between`: left = red Delete / 删除, right = Cancel / 取消 + Save / 保存 grouped together. Use existing dialog styles and maintain usable touch targets on narrow screens. Home City cannot be deleted: omit the Delete button and keep Cancel/Save on the right.
- [ ] Both City Details deletion and P2 swipe deletion use the same validated removal operation. Do not delete Home City or affect unrelated groups/profiles. Provide protection against accidental deletion: preferably existing/custom confirmation or a short undo opportunity (do not add native browser confirm); choose one consistent behavior. If canceled, leave state intact. If deletion succeeds, close the dialog, remove the correct card, and restore focus to an appropriate remaining card or Add City.
- [ ] Update stale focus-restoration code that refers to the removed .edit control, and clean up any obsolete toolbar/selector paths only after verifying they are no longer used.

## P2 — Swipe-to-reveal deletion and gesture arbitration

- [ ] Ordinary removable cards support horizontal left drag/swipe to reveal a red Delete / 删除 action behind the card. The card translates horizontally; the card's own height and surrounding layout stay fixed. Suggested action width 76 CSS px; use a short smooth settle animation and honor prefers-reduced-motion. Do not allow full-swipe auto-delete.
- [ ] Only one card may be revealed at a time. Close on right swipe, click outside, beginning vertical scroll, opening another card/dialog, group/profile change, rerender/removal or entering sorting mode as appropriate. Ensure transient swipe state is not persisted or shared.
- [ ] Home card is never removable and must not reveal a delete action. Desktop/keyboard users can delete via City Details; no extra permanent action button is required.
- [ ] Explicitly arbitrate gesture intent: initial pointer movement threshold (around 8–12 px), horizontal dominance, reveal threshold (around 30–40 px, tune for existing UI), preserve native vertical scrolling. A horizontal swipe must not cause click activation, trigger time/solar/city dialogs or activate existing long-press reorder; once reorder starts, swipe must not take over. Keep existing timeline drag and other gestures isolated. Use appropriate touch-action, pointer capture after intent is established, and cleanup on pointerup/pointercancel/lostpointercapture; avoid global scroll prevention or per-frame layout reads.
- [ ] Reuse existing card interaction/animation ownership and remove stale listeners on teardown. Ensure card timer/render updates do not close a stable swipe unexpectedly or reset the swipe transform every tick; explicit context changes can close it. Handle rapid swipes, tap after swipe, cancellation, and sorting without stale state. Preserve keyboard and screen reader access via City Details.
- [ ] Necessary behavior check: left swipe reveals, right swipe closes, another card closes previous, vertical scroll remains smooth, swipe doesn't open dialogs, reorder still works, deletion works and home cannot be deleted.

## P3 — Sun & Moon details layout

- [ ] Preserve existing dialog entry points and actual astronomy calculations, data source, date/time-zone and location handling. Only reorganize the existing Overview/Today section. Preserve Sky Path / altitude chart and Annual Daylight views and their lazy behavior.
- [ ] Keep title, city/date context, existing tab navigation and close/footer behavior; fixed header and scrollable body. Ensure equal spacing, stable row height, and responsive text for English/Chinese.
- [ ] Put the Sun section first. Give sunrise and sunset equal-width, equally tall primary tiles (same typography and alignment); keep day length, solar noon, existing day/night visualization and other existing solar data in this section. Reuse existing fields, do not create inaccurate placeholder values.
- [ ] Group civil, nautical and astronomical twilight using consistent Dawn/Dusk columns, with numeric alignment. Group Golden Hour / Blue Hour into a coherent photography subsection (morning/evening intervals, wrap on narrow screens). Retain all existing available details; don't compute new features unless required for existing data presentation.
- [ ] Put a clearly separated Moon section at the bottom, with moon phase illustration, localized phase name, illumination and existing lunar fields (moonrise/moonset etc. if currently supported). Keep solar and lunar information separate. Preserve all existing status/availability indicators, polar day/night, unavailable location and no-event cases; do not represent missing values as 00:00 or invent numbers. Keep the existing Home City-only card phase behavior.
- [ ] Ensure compact mobile readability, no overflow/truncation of critical data, no uneven core tile heights, and that switching tabs does not affect map/astronomy state or playback. Retain existing calculations and charts without broad modifications.

## P4 — Necessary testing, versioning, deployment and cleanup

Use a focused release check, not exhaustive re-testing of unrelated features. Run the repository's actual scripts (inspect package.json and existing release instructions) rather than invent commands.

- [ ] Type-check, run existing unit tests and production build. Add/update targeted tests for changed state/gesture logic where practical (especially save/cancel, swipe/reorder separation, correct-card deletion and home protection). Avoid duplicative full browser-matrix or full astronomy/geography accuracy audits.
- [ ] One targeted mobile viewport smoke test (prefer touch-enabled WebKit if available; otherwise disclose the limitation), plus a basic desktop/keyboard check. Exercise all new entry points, change city → picker cancel/confirm → outer cancel/save, deletion, swipe/scroll/reorder, map placement and both map tabs, Sun/Moon sections and tabs, home restrictions, compact mode and bilingual labels. Spot-check 12/24h and existing time-dialog DST validation; do not retest the entire time-zone dataset. No need for exhaustive combinations.
- [ ] Check no new console/runtime errors on these paths, no obvious card layout jitter, no unnecessary initial data/network load, and existing lazy-load behavior. Run a lightweight offline smoke check after initial full cache preparation: reload offline and open new entry points, city picker, astronomy and existing maps. No full offline audit unless this check fails.
- [ ] Every application-code commit must increment the application version using the current repository convention, update all corresponding displayed/meta/resource versions and Service Worker cache version/resource manifest or generated hashes as required by the current build pipeline. Ensure all resources refresh on version change and no old/new cache mismatch. Documentation-only planning/progress commits do not require an application version bump.
- [ ] Commit in coherent working stages; combining tightly coupled P0/P1 implementation is acceptable if needed to avoid broken entry points. Before each commit run the focused checks appropriate to that stage; do not publish broken intermediate states. Inspect latest HEAD before pushing; retain concurrent user edits.
- [ ] Once ready, merge/release to main according to the current repository workflow, verify the GitHub Pages action succeeded and that the live app exposes the expected version, new toolbar order and basic entry points. Do not deploy a preview or switch Pages source unless separately requested. If verification is unavailable, record it as unverified rather than claiming success.
- [ ] Summarize changes, necessary test results, version, deployment status and any caveats. After successful completion and recording final results in the report/commit, remove completed TODO items and clean up PROGRESS.md only when no pending work remains. Retain unresolved tasks and recovery notes if any checks fail or work is interrupted.

## Progress and recovery protocol

Create root `PROGRESS.md` before any application changes. Update it after each coherent stage and before every intentional stop/commit. Keep it concise and concrete:

- Baseline branch + commit SHA, working branch/HEAD, application version.
- P0–P4 status (pending/in progress/done/blocked), completed checkbox references, current stage and immediate next action.
- Files changed, key design decisions (including how gesture arbitration and draft persistence were implemented), constraints and blockers.
- Exact test commands/results, failures, skipped checks and why; deployment run/status when applicable.
- Last successful commit SHA, any uncommitted work or partial work, and steps to reproduce/resume safely.

On resumption, read TODO.md and PROGRESS.md first; inspect latest branch/HEAD and any pending changes, reconcile concurrent edits without destructive resets, verify recorded commits/checks, then resume only unfinished work. Do not restart completed stages unnecessarily. Never mark a task done solely because its code was written; require its necessary acceptance checks. Keep progress available until all requested work is actually complete.

## Out of scope

No new astronomy or mapping algorithms, unrelated visual redesign, additional features, broad dependency/architecture migration, exhaustive cross-browser testing, full performance benchmarking or full historical accuracy re-audit. If a regression requires deeper testing, expand only that affected area and document why.
