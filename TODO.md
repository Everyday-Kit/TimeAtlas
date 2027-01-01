# TimeAtlas — Active TODO

Long-term public holiday evidence maintenance is tracked separately in [HOLIDAY-TODO.md](HOLIDAY-TODO.md).

## Shared AtlasDialog and DialogManager — component migration (P0–P5)

Goal: one reusable native HTML dialog component and lifecycle manager, so future changes to modal chrome, body spacing and footer geometry are made centrally. Follow AGENTS.md and docs/control-design-system.md. Use PROGRESS-DIALOG.md for staged implementation, decisions, test results and interruption recovery. No new framework or custom overlay stack.

### P0 — Audit and baseline
- [ ] Inventory all static, lazy/template and dynamically created dialogs, including date/date-time, settings, city selection/details, holiday editing, astronomy and education, sky, duration, meeting, sharing, group management and confirmations. Identify duplicate markup, CSS overrides, nested flows, close/abort semantics, focus restoration, DOM ID dependencies and lazy-loading boundaries.
- [ ] Verify latest main, current date-picker-based layout, existing tests and deployment status. Record baseline startup/deferred JS, raw/gzip budgets and representative modal interaction metrics; distinguish existing defects from migration regressions.

### P1 — Shared component
- [ ] Implement a typed AtlasDialog/createDialog API around native HTMLDialogElement.showModal(), owning header, accessible title/close button, independent scroll body, optional footer with left/right action groups, shared loading/calculating/error states and size presets. Support stable IDs, localized titles, optional header/footer and configurable close policy. Keep business content/actions outside the component.
- [ ] Centralize chrome CSS/tokens: 18px/600 title, minimum 45px header, 14px title leading/body inset on all sides, 8px other header/footer insets and gaps, 28px close control, 34px footer buttons with 13px/600 text and 4px padding, preferred 64–80px responsive width with safe growth for long labels. Preserve date picker appearance, narrow-screen usability, themes and feature-specific content geometry. No city-card changes.

### P2 — DialogManager and nested lifecycle
- [ ] Use native top-layer/modal behavior; maintain a small manager for parent-child ownership, stack, duplicate-open protection, scroll locking and focus restoration. Support arbitrary nesting without fixed depth or manual z-index ladders. Escape/backdrop close only the top modal when permitted. Preserve deliberate non-dismissible confirmation behavior; backdrop dismissal requires a genuine outside press/click, not a drag from inside.
- [ ] Opening a child preserves parent draft, selection, scroll and running work. Closing a child restores focus to its connected trigger (safe fallback if removed); closing a parent closes descendants top-down and disposes their resources exactly once. Unlock page scrolling only after the final modal closes. Cover native close/cancel events, programmatic closure, dynamic removal, rapid reopen and application teardown.
- [ ] Give each open session a cancellation signal and guard late async callbacks/imports against stale sessions. Abort only closed dialogs and their descendants, not unrelated shared requests. Focus a non-input heading at open; preserve keyboard, visual viewport and nested dropdown behavior. No new external requests or persistence of device coordinates.

### P3 — Incremental migration
- [ ] Migrate date/date-time first as reference, then all other application dialogs in coherent batches. Preserve public IDs, commit/cancel rules, destructive action styles, lazy template loading and offline support; keep body-local controls distinct from fixed footer actions. Adopt existing DOM during transition where useful rather than duplicating shells or eagerly mounting lazy content.
- [ ] Remove obsolete markup, close handlers, duplicate scroll/focus management, CSS overrides and unused compatibility paths. Avoid competing dialog managers and unrelated refactors. Add docs/dialog-component.md documenting API, lifecycle invariants, examples and allowed exceptions; update AGENTS.md/control-design-system.md to require the shared component.

### P4 — Regression and performance acceptance
- [ ] Test creation, accessible names, optional chrome, size presets, close policy, duplicate opens, cancellation and repeated open/close. Browser-test at least three nested levels (City Details → Holiday Edit → Date Picker) and other real nested flows; verify Escape/backdrop order, parent draft/scroll retention, trigger focus restoration, parent closure cascading, no leaked work/listeners and scroll locking.
- [ ] Check all migrated dialogs in Chinese/English and light/dark at 320, 360, 390, 430, 768 and 1280px, including short viewport/keyboard scenarios. Verify computed geometry, long labels, overflow, fixed footer, independent scrolling, loading states and functional interactions. Verify first offline use after caching, lazy module boundaries and updates. Retain physical-device checks when devices are unavailable.
- [ ] Run type checks, unit tests, production build, full Chromium/WebKit regression and relevant performance audits. Independently run applicable scripts to expose failures; fix real regressions and update obsolete assertions only when justified. Preserve existing budgets; do not increase them to bypass failures. Record measured before/after results.

### P5 — Release and cleanup
- [ ] Follow existing version/hash/SW inventory mechanism, stage and commit changes, verify GitHub Pages deployment and live offline behavior. Document verified results and limitations; remove only completed TODO/PROGRESS entries and retain blocked work with reasons. Do not publish a migration known to break lifecycle, accessibility, performance or offline capability.

## Astronomy visualization — physical device verification

- [ ] Verify 1×–8× continuous drag, pinch anchor, reset during refinement, DPR/orientation changes, background and resume, memory pressure and first offline chart playback on physical iOS Safari and Android Chrome. No devices were available for this release. Chromium 158 and WebKit 26.5 automation passed, with timing and memory limits in [PERFORMANCE.md](PERFORMANCE.md). Record device, OS, frame intervals and settle latency before making hardware performance claims.

## Controls — iOS Safari focus

- [ ] On a physical iPhone, focus and dismiss the keyboard in the 14px city search, profile notes and inline time fields. Check viewport scale, visibility of the focused field and access to the fixed footer before and after focus. The Linux WebKit runner cannot exercise the iOS keyboard or Safari's automatic focus zoom. See [Control Design System](docs/control-design-system.md).
