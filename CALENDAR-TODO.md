# TimeAtlas — Date/Time Picker TODO

Status: Approved design; implementation pending.
Scope: One reusable, compact TypeScript picker with three caller-selected modes: Date Only (`date`), Time Only (`time`), and Date & Time (`datetime`). Follow AGENTS.md. No mode-switching tabs, independent timezone selector, unrelated holiday features, or new network dependencies.

## Approved Layouts

### Date Only

```text
┌─────────────────────────────────────┐
│ 选择日期                          × │
├─────────────────────────────────────┤
│  ‹       [2026 年 ▾] [12 月 ▾]    › │
│  一    二    三    四    五    六    日 │
│  30    1     2     3     4     5     6 │
│   7    8     9    10    11    12    13 │
│  14   15    16    17    18    19    20 │
│  21   22    23    24    25    26    27 │
│  28   29    30   [31]    1     2     3 │
│   4    5     6     7     8     9    10 │
├─────────────────────────────────────┤
│ [-1年][-6月][-1月][+1月][+6月][+1年]  │
├─────────────────────────────────────┤
│ [今天]                 [取消] [确定] │
└─────────────────────────────────────┘
```

### Time Only

```text
┌─────────────────────────────────────┐
│ 选择时间                          × │
├─────────────────────────────────────┤
│      ‹ [ 14 ] ›  :  ‹ [ 30 ] ›     │
│ [-1时][-30分][-15分][+15分][+30分][+1时] │
├─────────────────────────────────────┤
│ [现在]                 [取消] [确定] │
└─────────────────────────────────────┘
```

### Date & Time

```text
┌─────────────────────────────────────┐
│ 选择日期与时间                    × │
├─────────────────────────────────────┤
│  ‹       [2026 年 ▾] [12 月 ▾]    › │
│  一    二    三    四    五    六    日 │
│  30    1     2     3     4     5     6 │
│   7    8     9    10    11    12    13 │
│  14   15    16    17    18    19    20 │
│  21   22    23    24    25    26    27 │
│  28   29    30   [31]    1     2     3 │
│   4    5     6     7     8     9    10 │
├─────────────────────────────────────┤
│      ‹ [ 14 ] ›  :  ‹ [ 30 ] ›     │
│ [-1时][-30分][-15分][+15分][+30分][+1时] │
├─────────────────────────────────────┤
│ [现在]                 [取消] [确定] │
└─────────────────────────────────────┘
```

Wireframes specify arrangement, not exact dimensions. Adjacent-month dates are muted; selected date uses the shared deep-blue primary style. All modes share dialog width, with content-dependent height. The two time-capable modes MUST use exactly the same quick-adjustment configuration and order; do not add ±1 Day to Date & Time because the calendar already supports direct date selection.

## P0 — Audit and Shared Architecture

- [ ] Audit all existing date, time and datetime entry points, native inputs, modal conventions, timezone helpers, validation, supported date ranges and consumer constraints.
- [ ] Implement one compositional TypeScript picker with shared dialog/draft orchestration, CalendarPanel, TimePanel, QuickAdjustments and shared footer; mount only the panels required by the caller-selected mode. Names are illustrative; reuse existing architecture and components.
- [ ] Use discriminated mode-specific input/output contracts: date is a calendar date, time is a wall-clock time, datetime preserves the caller's instant/timezone semantics. Reuse existing domain types and helpers; do not introduce duplicate date models or unnecessary dependencies.
- [ ] Separate domain arithmetic, timezone/DST resolution and UI rendering. Do not convert date-only values through UTC midnight or attach arbitrary dates to time-only values.
- [ ] Keep the host timezone implicit; preserve real-zone and existing DST simulation semantics as appropriate to the caller. Today/Now use the caller's relevant timezone/reference clock; Now means current actual time unless the host explicitly defines another reference.
- [ ] Open at the caller's selected value. Use isolated draft state; Confirm commits one valid value once; Cancel, close and Escape discard changes. Restore focus to the invoking control. Do not change main clock, playback or other state during editing unless explicitly required by an existing host preview contract.
- [ ] Preserve existing state contracts, persistence and public/export formats. Keep duration values separate: elapsed durations such as 25h are not wall-clock times.

## P1 — Shared Calendar Panel

- [ ] Render only in Date Only and Date & Time. Independently select year and month using dropdown controls; year also supports validated direct numeric entry. Month has 12 options. Provide previous/next month arrows with year rollover.
- [ ] Match the existing application's supported year/date range and caller min/max constraints. Disable or reject unavailable dates and out-of-range navigation without silently changing the selected date.
- [ ] Render a fixed Monday-first 6-row × 7-column grid (42 date cells), with muted adjacent-month days, distinct Today/selected states and accessible date labels.
- [ ] Maintain displayed month/year separately from the selected draft date. Month/year navigation only changes the visible calendar; it never silently selects or clamps the draft date. Selecting an adjacent-month date updates the displayed month.
- [ ] Selecting a date in Date & Time preserves the draft hour/minute where valid; handle DST ambiguity explicitly. Support leap years and month/year boundaries. Keep grid geometry stable and synchronize the displayed month after quick adjustments that change the selected date.

## P2 — Shared Time Panel

- [ ] Render only in Time Only and Date & Time. Display directly editable hour/minute numeric fields separated by a colon, each with left decrement and right increment arrows.
- [ ] Hour arrows adjust one hour; minute arrows adjust one minute. Support press-and-hold repeat with acceleration; stop on release, pointer cancellation, blur or closure. Prevent duplicate click/repeat changes.
- [ ] Use mobile numeric keyboard hints without auto-opening the keyboard. Permit intermediate typing states; zero-pad settled valid values. Block confirmation of invalid input and never silently reinterpret it.
- [ ] Use 24-hour input (00–23 and 00–59); preserve surrounding application 12/24-hour display preferences. Document this intentional input convention.
- [ ] Time Only performs wall-clock arithmetic modulo 24 hours; crossing midnight wraps without changing any date or invoking timezone conversion. Date & Time performs elapsed-time adjustments on the resolved instant and updates its local date/time together, including midnight rollover.
- [ ] Support Tab navigation, arrow-key adjustments, Enter to confirm when not interacting with an open dropdown, and Escape to dismiss. Provide accessible control labels.

## P3 — Quick Adjustments and Date/Time Semantics

- [ ] Use a shared six-button row with these exact configurations, ordered from largest negative adjustment to largest positive adjustment:
  - Date Only: `−1 Year, −6 Months, −1 Month, +1 Month, +6 Months, +1 Year`; Chinese: `−1年, −6月, −1月, +1月, +6月, +1年`.
  - Time Only AND Date & Time (one shared configuration): `−1h, −30m, −15m, +15m, +30m, +1h`; Chinese: `−1时, −30分, −15分, +15分, +30分, +1时`.
  - Do not add day shortcuts to any mode. Date Only and Date & Time users select dates directly on the calendar.
- [ ] Each action operates on the current valid draft, supports successive presses and synchronizes visible fields. Invalid intermediate text must not be silently discarded by an adjustment.
- [ ] Date Only shortcuts use calendar month/year arithmetic (±1 month, ±6 months, ±1 year); no day shortcuts. Month/year increments clamp to the last valid day of the target month when necessary (e.g. Jan 31 + 1 month = Feb 28 in a common year). Apply caller bounds consistently.
- [ ] In Date & Time, hour/minute arrows and shortcuts represent actual elapsed time. Date selection represents local calendar intent. Never assume every local day is 24 hours.
- [ ] Resolve nonexistent local times (DST gaps) with a clear validation message and explicit valid alternatives; resolve repeated local times (DST overlaps) by allowing the user to distinguish both occurrences, preferably with UTC offsets. Preserve an already unambiguous selected instant across reopening. Reuse existing tested rules where compatible; never silently select an unintended occurrence. Only display extra DST resolution UI when needed.
- [ ] Today / 今天 resets Date Only to the current local calendar date. Now / 现在 resets Time Only to current local hour/minute and Date & Time to the current instant at minute precision. Reset affects only the draft and does not commit automatically.

## P4 — Styling and Business Integration

- [ ] Use shared dialog width and minimum-width/loading conventions, content-dependent height, existing CSS tokens, consistent SVG chevrons, tabular numerals, deep-blue selected states and light/dark themes. Avoid ad hoc button heights; follow AGENTS.md.
- [ ] Fixed footer: Today or Now left aligned; Cancel and Confirm right aligned. Body scrollable when needed. Preserve focus, prevent background scroll, and avoid page zoom.
- [ ] Support 320–430px mobile layouts and desktop. Keep six shortcuts equal-width on one row with compact localized labels, without clipping or overlapping hit areas. Preserve arrows on both sides of hour/minute inputs.
- [ ] Provide Chinese/English localization, Title Case for English text where applicable, accessible labels, contrast, touch behavior, keyboard/focus styles, and verify browser-specific date input issues.
- [ ] Replace compatible entry points incrementally after auditing actual consumers: Date Only for planned holidays/working days and other date-only editors; Time Only for work/contact start/end times and other wall-clock editors; Date & Time for city clock editing, meeting planner, continuous timeline and independent interval editors as appropriate. Do not invent new business features or replace duration controls.
- [ ] Preserve consumer-specific semantics (including overnight work intervals), existing state contracts, sharing/import/export formats, and offline-first behavior. Remove genuinely obsolete duplicate UI/CSS after integration.
- [ ] Preserve first-screen interactivity and lazy-loading architecture; ensure the picker works on first offline use after application assets are cached. No new network requests.

## P5 — Focused Verification and Release

- [ ] Unit test all three mode contracts, leap years, month-end/year boundaries, valid-day clamping, supported ranges, independent calendar browsing, adjacent-month selection, and mode-specific Today/Now behavior.
- [ ] Test the Date Only six-button configuration (±1 year, ±6 months, ±1 month), including six-month rollover and month-end clamping. Test identical six-button configuration in both time-capable modes, including ±30m and ±15m, repeated adjustments, hour/minute rollover, modulo-24h time-only behavior versus datetime date rollover, and absence of day buttons in both modes.
- [ ] Test DST gaps/overlaps, elapsed-time arithmetic across transitions, date selection preserving local time where valid, and preservation of the resolved instant on reopen.
- [ ] Test invalid typed values, long-press cancellation, Confirm/Cancel/close/Escape, keyboard/focus and representative host integrations. Check narrow mobile and desktop layouts, Chinese/English, light/dark and Safari/Chrome where available; report untested platforms honestly.
- [ ] Run type checks, relevant unit tests, build, version/resource hash validation and targeted browser/offline smoke checks. Follow standard quick-release workflow; do not run exhaustive regression unless requested or a material regression warrants it.
- [ ] If application code changes, increment the application version and synchronize Service Worker cache inventory/version using the existing mechanism. Verify GitHub Pages deployment where possible.
- [ ] Use dedicated CALENDAR-PROGRESS.md for staged progress, decisions, verification and blockers; commit coherent stages. Remove completed tasks only after verification, clean up the completed progress file, and leave unrelated TODO/progress files untouched.

## Acceptance Examples

- Date Only: 31 Jan 2027 +1 Month = 28 Feb 2027; 29 Feb 2028 +1 Year = 28 Feb 2029; 31 Aug 2027 +6 Months = 29 Feb 2028; 31 Aug 2026 +6 Months = 28 Feb 2027.
- Browsing another month or year does not change the selected date until a day is selected.
- Time Only: 23:59 +1 minute = 00:00, without a date change or timezone conversion.
- Date & Time: 31 Dec 2026 23:59 +1 minute = 1 Jan 2027 00:00 in a non-transition timezone.
- Both time-capable modes: 14:30 +30m = 15:00; −15m = 14:45. Both show exactly the same six shortcuts, with no ±1 Day buttons.
- Date & Time: direct calendar selection changes the date while preserving the chosen local time where valid; DST gaps/overlaps require explicit resolution when ambiguous.
- Cancelling any mode leaves the host's original value unchanged.
- All three modes reuse one picker architecture without mode-switch tabs, timezone selectors, duplicated date logic, or network dependencies.
