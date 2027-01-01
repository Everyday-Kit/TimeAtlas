# TimeAtlas — Duration Calculator & Duration UI Refactor

Status: planned; documentation only. Implement P0–P5 in order on latest main. Follow AGENTS.md, [Control Design System](docs/control-design-system.md) and [Inline Duration Editor Models](docs/inline-duration-editor-models.md). Maintain `PROGRESS-DURATION.md` during implementation for task status, decisions, baseline measurements, tests and interruption recovery. Commit coherent stages without waiting for intermediate approval. Do not mix unrelated work.

## Scope and non-goals

Replace the three inline expanding blue editing panels (category, point name, relative duration) with direct in-place controls. Upgrade the existing shared dropdown to support icons and an editable text + arrow combination; add a standalone duration editor. Standardize uppercase Latin duration units throughout the UI. Preserve both calculator modes, data, independent reset behavior, city/date-time dialogs, layout outside affected controls, offline-first operation, and mathematical accuracy. Do not modify the existing Inline Time Editor or create an InlineNumericField abstraction. No new dependencies, broad CSS refactor, changes to city-card geometry, or raised performance budgets.

## P0 — Inventory, baseline, contracts

- [ ] Read calculator.ts, duration.css, dropdown.ts, dropdown.css, dropdown-placement.ts, picker-panels.ts, elapsed.ts, itinerary.ts, duration domain/state and applicable tests. Audit all UI duration formatting sites (including dynamic, chart, map, astronomy, meeting, ruler, cards, relative labels, tooltips and accessible names as applicable); distinguish clock values, calendar units, raw protocols and elapsed durations.
- [ ] Establish baseline screenshots and build/type/unit/browser results and performance budget measurements. Identify exact panel-specific CSS and legacy tests to replace. Verify current independent-reset behavior remains covered.
- [ ] Confirm field geometry, existing helpers, focus/session behavior and document scope. Do not redesign unaffected features.

## P1 — Shared Dropdown: icon and editable combo support

- [ ] Extend existing Choice with optional icon factory (e.g. `icon?: () => SVGElement`) and optional generic trigger icon support for both pure select and input + arrow combo. Render separate fresh SVG instances for trigger/options, decorative aria-hidden, 17px normal / 16px compact, shared 6px gaps and currentColor. Keep original text-only API, selected styling, ARIA, dimensions and keyboard behavior compatible.
- [ ] Support left editable text and right independent dropdown trigger under a single outer border with existing divider; left text click selects text and edits in place, arrow opens pre-set list only. Keep machine values separate from displayed/localized text, with correct selected state for custom values. Fix the existing combo behavior where selected value is inferred from input.value even if label differs from item.value; avoid losing selection on blur before arrow click or destroying an open dropdown via render.
- [ ] Reuse existing placement, width matching/fit settings, 60% viewport cap, scroll, safe areas, modal ownership, outside dismissal, keyboard and focus behavior; do not add a parallel popup implementation.
- [ ] Add focused browser tests for icons, selection/check marks, text-only dropdown regression, editable combo typing/IME, choosing a pre-set while editing, disabled state, dismissal and nested modal/offline use.

## P2 — Standalone Inline Duration Editor

- [ ] Implement the three models and compact sizing in the design document; use H and M uppercase in both locales. Reuse design tokens and small existing helpers only; do not modify Inline Time Editor or extract an unnecessary new numeric abstraction.
- [ ] Implement total-minute limits, normalization, focus selection, two-group hit regions, Enter/blur commit and Escape cancellation, disabled state and IME/mobile keyboard-safe behavior. Test long-hour inputs including 2000000H00M, maximum combination, empty/invalid values and zero.
- [ ] Add isolated unit/browser coverage for numeric contract, layout and callbacks; keep implementation independently reusable and lazy-load through appropriate existing feature paths.

## P3 — Apply controls to both calculator modes

- [ ] Category: replace kindEdit and its blue panel with the shared editable combo. Reuse existing category SVG paths; list only General, Flight, Layover, Transport, Waiting, Rest (localized labels). Remove redundant Custom option from list; direct editing is the custom entry. Preserve custom pencil icon, existing labels, category colors/aggregation and stored kind/custom schema. Select all original text on edit; unchanged text retains the original kind, changed nonblank text becomes custom (even if it matches a preset label; explicit dropdown selection selects the preset), blank resets to General; Enter/leave commits, Escape cancels; 160-character bound and IME-safe behavior. Arrow selection must win over a pending text edit without double commits or focus loss.
- [ ] Point name: replace Add Label / 添加名称 button with inline single-line text input in the same row; retain placeholder when empty, editable existing value, optional blank name, existing 160-character limit, Enter/blur commit and Escape cancel. Do not alter point numbering, Start/End labels or move/delete controls. Keep input stable during typing; handle long labels without overlap.
- [ ] Relative duration: replace relative() panel, separate fields and +15M/+30M/+1H/+2H/Clear shortcuts with Inline Duration Editor model C + compact. Preserve + prefix and absolute-vs-relative semantics per spec. Focus without modification is not a conversion; valid changed commit updates downstream points. Handle unknown/negative values and maximum limits explicitly; no silent data loss.
- [ ] Remove obsolete category panel/editor-specific styles and dead helpers only when unused. Retain any panel/action helpers still required by import/export or other operations. Preserve independent reset, import/export, local drafts, grouping, time zones and city/date picker dialogs. Avoid rebuilding focused controls or changing unrelated card visuals.

## P4 — Global duration unit presentation

- [ ] Apply uppercase Latin suffixes Y/D/H/M/S wherever existing UI shows compact elapsed-duration units, including signs, shortcuts, charts, summary and relative time labels; retain normal Chinese localized read-only labels and uppercase H/M editor in both locales. Do not blanket uppercase user data, full prose, UTC/IANA, date/time formats, protocol identifiers or non-duration units.
- [ ] Centralize UI formatting through existing shared elapsed/format helpers where practical. Preserve number, precision, zero policy, sign, spacing and decomposition, except editor-specific formatting documented above. Keep UI format distinct from itinerary v1 parser/serializer canonical text (currently strict lowercase English); preserve legacy exports and exact raw preview/copy/download. No storage schema changes. Verify round trips and both language formats.
- [ ] Update affected tests and design documentation; ensure no obsolete lowercase UI suffixes remain in audited surfaces. Do not change city-card visual geometry beyond necessary duration text casing.

## P5 — Verification, cleanup and release

- [ ] Run independent checks: npm run check, npm test, npm run build, focused duration/dropdown/inline time/dialog and control browser regressions in Chromium and WebKit, followed by the project regression script as feasible. Update outdated assertions only when justified by approved design; retain meaningful coverage.
- [ ] Verify mode isolation, cancellation, no duplicate commits, IME, keyboard focus, mobile 320/360/390/430px and desktop, both languages/themes, long names and maximum duration, DST correctness, import/export compatibility, offline first use and Service Worker upgrade. Test physical iOS/Android if available, otherwise record pending device checks without claiming validation.
- [ ] Compare startup/lazy transfer and offline inventory against baseline, keep budgets unchanged and avoid eager loading. Preserve application version mechanism, full-resource cache update, and quick publishing workflow. Confirm deployment and release smoke checks; no release of unverified broken behavior.
- [ ] Document results and before/after measurements in DURATION-REPORT.md, update applicable permanent specs/AGENTS, remove completed checklist/progress only after verification, retain genuine outstanding tasks and reasons.

## Acceptance criteria

No expanding category/name/duration editing panels remain; all three controls edit at their original location. Dropdown uses one shared implementation with icon choices and a separate arrow. H/M editor is independent of clock format, supports all alignments and never modifies existing time editor behavior. Both modes retain separate drafts and reset semantics, calculations remain accurate, raw itinerary data stays compatible, global Latin duration labels are uppercase, and no regression in layout, accessibility, performance or offline functionality is concealed.
