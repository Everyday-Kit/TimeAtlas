# Calendar evidence follow-up

Review in June and December or on publication of an amendment. See [sources, scope and reasons](docs/calendar-review.md), [date and grade changes](docs/calendar-changes.md) and the [refresh procedure](HOLIDAYS.md). Retain the current grades until the applicable evidence is available.

- [ ] Kyiv — check the next martial-law decision and amendments to 2136-IX. Only full days through 28 January 2027 are verified. Check the transition day separately. Preserve historical boundaries.
- [ ] Mainland China and Sri Lanka — obtain annual work swaps and full break periods for CN, and gazetted Poya/public days for LK, starting in 2028. Keep projections separate from announcements.
- [ ] Jakarta and Almaty — verify conditional Eid dates in 2027 after local determinations. Obtain an archived 2026 Kazakhstan schedule. Check the May/April Kason discrepancy, Deepavali and the 2027 Myanmar gazette. Check Egyptian Eid extensions and sector-specific transfers.
- [ ] Review the remaining jurisdiction-specific gaps listed in the evidence ledger. Obtain consolidated annual replacement orders for Moscow, Budapest, Taipei and Kuala Lumpur, supplementary proclamations for Manila and moon decisions for the affected jurisdictions. For Tehran and Kabul obtain applicable current texts. For Delhi, Mumbai, Bangkok, Ho Chi Minh City and other employer-dependent calendars, confirm the generally applicable scope only. Individual agreements belong in personal calendars.
- [ ] Revisit remaining historical and projected differences using the reproducible comparison, prioritizing documented sector, observed-date and one-off gaps. Retain rule estimates where comparable primary or independent records are unavailable.

## P1 — Shared date/time picker redesign (final UI, 2026-12-31)

This section supersedes earlier calendar-picker UI proposals, including the 3D wheels, dense hour/minute grids, quick +/- adjustment rows and six separately bordered time-stepper controls. Preserve existing calendar evidence tasks above. Follow AGENTS.md; use PROGRESS.md if implementation is interrupted.

### Shared component and presentation
- [ ] Audit and consolidate existing date/time pickers into one shared component with three explicit modes: Time Only, Date Only, Date & Time. Keep support for both a standalone popup and inline rendering; callers choose the mode/presentation, not an internal mode-switching tab.
- [ ] For popup usage, open a new compact secondary window above the invoking dialog/page. No visible title bar, close X or Cancel button. Clicking outside dismisses only the topmost picker and discards uncommitted edits; Escape does the same. Do not close the underlying meeting/city/holiday dialog, lose its draft, or treat selecting a native dropdown option as an outside click. Restore focus to the invoking field. Provide a localized accessible name without a visible title.
- [ ] Use minimal intrinsic widths/heights, shared theme tokens, tabular numerals, consistent dropdown arrows and existing control/footer height tokens. The Time Only popup is an intentional exception to the ordinary 320px dialog minimum in AGENTS.md: use a content-sized compact picker (approximately 200–240 CSS px where feasible, not a hard width); calendar modes retain sufficient space for seven accessible columns. Keep all popups viewport-safe; do not shrink touch targets or clip localized text. Update the scoped dialog guidance in AGENTS.md during implementation if needed, without changing ordinary dialogs.
- [ ] All three modes: remove the separate quick adjustment buttons (including +/-1h, +/-30m, +/-15m and +/-1y, +/-6mo, +/-1mo). No visible title/close/cancel controls in picker popups. Reuse existing light/dark colors, primary dark-blue Set button, radii, shadows and control spacing. Avoid redundant dividers/padding and unnecessary dependencies.

### Time Only
- [ ] Two ordinary compact dropdowns (hour and minute) with a centered colon, not wheels, grids, steppers or separate arrow buttons. Hour range 00–23 (24-hour) or 01–12 (12-hour); minute range 00–59 in one-minute steps; leading zeros.
- [ ] Two-row layout: hour and minute dropdowns above, Now and Set below. In 24-hour layout use one shared grid with two equal-width control columns and a narrow center colon column; Now must align exactly with the hour dropdown's left/right edges, Set with the minute dropdown's left/right edges. All four controls equal width; leave the center gap empty in the footer. Keep the window compact.
- [ ] In 12-hour layout append AM/PM segmented radio to the time row (reuse the meeting-duration segmented control); retain alignment of Now/Set under the two dropdowns, without stretching them to fill the period column. Fit the localized labels responsively.

### Date Only
- [ ] Keep previous/next month arrows, year dropdown, month dropdown, weekday labels and seven-column calendar. Keep today and selected-date states distinguishable; adjacent-month dates subdued. Preserve consistent calendar height across months where practical.
- [ ] No time controls and no quick year/month increment row. Footer: Today and Set (localized; Today is the date-only equivalent of Now). Selecting a date changes only the draft until Set.

### Date & Time
- [ ] Reuse the same calendar. Below it, use the compact combined hour and minute numeric input groups: each group has one shared outline with a small unbordered decrement chevron, editable two-digit number and increment chevron; centered colon between groups. Hour arrows change one hour and minute arrows one minute. No separate quick adjustment row; keep the group compact and do not make arrows visually dominant.
- [ ] In 24-hour format show the two time groups unchanged. In 12-hour format append a compact AM/PM segmented radio to their right, reusing the meeting-duration control. Both time-bearing modes respect the existing 12/24-hour preference; no format toggle inside the picker. Preserve locale-aware labels (AM/PM, 上午/下午), accessibility and responsive layout.
- [ ] Footer: Now and Set. Keep date/time edits in a draft; Now/Today populate the relevant current value for the caller's city/time zone and Set commits the value and closes the picker. Outside click/Escape discard draft changes. Inline rendering uses the same controls and caller-appropriate commit contract, without popup dismissal behavior.
- [ ] Use shared date/time conversion helpers: canonical 24-hour values internally, correct 12 AM = 00 and 12 PM = 12; validate numeric input and explicitly handle date rollover and DST gaps/overlaps according to existing domain rules. Date-only values remain civil dates, not UTC-midnight instants. Time-only selection preserves the caller's associated date unless the caller's existing contract explicitly requires otherwise.

### Integration
- [ ] Meeting Planning: clicking a date field opens a new Date Only picker popup. Use the appropriate mode for any other meeting fields requiring time or combined date/time; keep the parent meeting dialog and draft intact.
- [ ] City Details: clicking a time field (including work/contact schedule time fields where present) opens a new Time Only picker popup. Apply only the chosen local time; do not inadvertently reset the parent city's date or settings.
- [ ] Holidays: adding a date opens a new Date Only picker popup from the holiday add/edit flow. Preserve the parent holiday draft, selected city, Day Off/Working Day state and existing calendar semantics.
- [ ] Audit remaining calendar/time entry points for shared-component reuse and correct mode selection; preserve caller-specific validation and established public data/export contracts. Do not replace unrelated duration inputs.

### Focused acceptance and release
- [ ] Verify all three entry points, nested popup stacking, outside-click/Escape cancellation, focus return, native dropdown behavior, Now/Today/Set, inline usage and 12/24-hour conversion (00:00, 12:00, 23:59), month/year boundaries, leap days and relevant DST cases. Check exact width alignment in Time Only and no overflow on 320–430px screens, desktop Safari/Chrome, mobile, both languages and themes. Run focused type/unit/build and necessary browser smoke checks; avoid excessive testing.
- [ ] Preserve startup performance and offline availability; reuse shared styles/helpers. Follow the existing application version, resource hash and Service Worker full-cache update mechanism when releasing code; verify deployment and remove completed TODO/PROGRESS entries only after verification. Documentation-only planning changes require no version bump.
