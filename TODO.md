# Calendar evidence follow-up

Review in June and December or on publication of an amendment. See [sources, scope and reasons](docs/calendar-review.md), [date and grade changes](docs/calendar-changes.md) and the [refresh procedure](HOLIDAYS.md). Retain the current grades until the applicable evidence is available.

- [ ] Kyiv — check the next martial-law decision and amendments to 2136-IX. Only full days through 28 January 2027 are verified. Check the transition day separately. Preserve historical boundaries.
- [ ] Mainland China and Sri Lanka — obtain annual work swaps and full break periods for CN, and gazetted Poya/public days for LK, starting in 2028. Keep projections separate from announcements.
- [ ] Jakarta and Almaty — verify conditional Eid dates in 2027 after local determinations. Obtain an archived 2026 Kazakhstan schedule. Check the May/April Kason discrepancy, Deepavali and the 2027 Myanmar gazette. Check Egyptian Eid extensions and sector-specific transfers.
- [ ] Review the remaining jurisdiction-specific gaps listed in the evidence ledger. Obtain consolidated annual replacement orders for Moscow, Budapest, Taipei and Kuala Lumpur, supplementary proclamations for Manila and moon decisions for the affected jurisdictions. For Tehran and Kabul obtain applicable current texts. For Delhi, Mumbai, Bangkok, Ho Chi Minh City and other employer-dependent calendars, confirm the generally applicable scope only. Individual agreements belong in personal calendars.
- [ ] Revisit remaining historical and projected differences using the reproducible comparison, prioritizing documented sector, observed-date and one-off gaps. Retain rule estimates where comparable primary or independent records are unavailable.

## P1 — Shared date/time picker layout redesign (final UI, 2026-12-31)

Scope: UI layout and necessary presentation/interaction wiring only. Preserve existing date/time domain logic, validation, meeting rules, holiday semantics, calculator results, storage and export contracts. No unrelated architecture or calculation refactoring. This section supersedes all earlier picker proposals. Follow AGENTS.md except for the explicit compact Time width and performance-test exceptions below.

### Shared popup rules
- [ ] Use the existing shared picker with three modes: Time, Date, DateTime. All callers open separate popups; no inline expansion. Replace existing inline field presentation with popup triggers and remove obsolete inline UI/styles if unused. Reuse existing domain helpers and caller callbacks.
- [ ] Time: no visible title bar, close X or Cancel. Date and DateTime: always show a localized contextual title and close X. Derive header visibility from mode; no independent header option is needed. Provide an accessible name for every popup.
- [ ] Outside click and Escape dismiss only the topmost picker and discard uncommitted changes; Cancel/X do likewise where present. Preserve the parent dialog and its draft, restore focus, and ensure native select interactions are not mistaken for outside clicks. Set commits and closes. Now/Today update the draft using the existing caller-specific current-time/date behavior.
- [ ] Follow existing theme, shared button sizes, radii, shadows, tabular numerals and responsive styles. Time uses compact content-sized dimensions (about 200–240 CSS px in 24-hour mode where practical), an explicit exception to the normal 320px dialog minimum; allow room for AM/PM in 12-hour mode. Date and DateTime retain sufficient calendar width. Keep accessible hit targets and avoid clipping.
- [ ] Remove all separate quick adjustment rows from these three modes, including +/- hours/minutes/years/months. Retain DateTime internal hour/minute arrows and calendar month navigation. Do not change unrelated duration controls.
- [ ] Both time-bearing modes respect the application's existing 12/24-hour preference. 24-hour range 00–23; 12-hour range 01–12 with AM/PM segmented radio immediately to the right, reusing meeting-duration control styling. Minutes 00–59. Keep canonical 24-hour values and existing calculation/validation semantics; only add the UI conversion necessary for the selected format.

### Time
- [ ] Two ordinary compact dropdowns (hour and minute), separated by a centered colon. No wheels, dense grids or steppers.
- [ ] Two-row grid: hour/minute dropdowns above, Now/Set below. All four controls equal width; Now aligns exactly with the hour dropdown and Set with the minute dropdown. Leave the colon column empty in the footer. In 12-hour mode append the AM/PM control to the time row, preserving the two dropdown/button columns' alignment.
- [ ] No title bar, close X or Cancel. Keep popup as small as practical. Selecting Time must not change the associated date or other parent settings.

### Date
- [ ] Header with localized contextual title and close X. Retain existing previous/next month arrows, year/month dropdowns, weekday labels, seven-column calendar and selection states. No time controls or quick adjustment row.
- [ ] Footer: Today on the left; Cancel and Set grouped on the right. All three buttons have equal width and height, compact shared sizing, no flex:1/full-width stretching. Use justify-content: space-between between the left and right groups, with natural empty space and a normal gap between Cancel and Set. Set uses the existing primary style. Fit both languages.

### DateTime
- [ ] Header with localized contextual title and close X. Reuse Date calendar. Below it, use two compact combined time input groups separated by a centered colon: each group has a shared outline, small unbordered decrement/increment chevrons and an editable two-digit number. Hour arrows adjust one hour and minute arrows one minute using existing behavior. In 12-hour format append AM/PM on the right; 24-hour layout otherwise unchanged.
- [ ] Footer: Now on the left; Cancel and Set grouped on the right. Reuse the exact Date footer layout, with three equal-width/equal-height compact buttons, natural whitespace and space-between.

### Integration — six categories, ten entry points
| Entry point | Mode | Header and close X |
| --- | --- | --- |
| Meeting Planning — preferred date and time | DateTime | Yes |
| Duration Calculator — date/time of a time point (continuous/independent modes where applicable) | DateTime | Yes |
| City card — click time | DateTime | Yes |
| Time ruler/dock — click date | DateTime | Yes |
| City Details / Basic Information — Work Starts | Time | No |
| City Details / Basic Information — Work Ends | Time | No |
| City Details / Basic Information — Contact From | Time | No |
| City Details / Basic Information — Contact Until | Time | No |
| Holidays — add/edit Start Date | Date | Yes |
| Holidays — add/edit End Date (inclusive) | Date | Yes |

- [ ] Convert meeting, profile and holiday inline field UI to the shared popup; adapt existing calculator/card/ruler DateTime popups to the new layout. Preserve existing caller behavior, parent drafts and domain logic. Audit remaining call sites for the same presentation rules; do not change unrelated date browsing or duration fields.

### Minimal verification and release
- [ ] Run necessary type checks, build and focused UI/interaction smoke checks: the ten entry points, header/footer policy, exact Time alignment, 12/24-hour display and input, popup dismissal/Set, parent-draft preservation, light/dark and bilingual narrow-screen layouts. Reuse existing relevant unit checks; no expanded domain regression suite for this layout-only change.
- [ ] Explicitly skip performance testing for this task: no startup profiling, timing benchmarks, bundle-size comparison reports, interaction benchmarks or performance audits. Do not weaken existing build safeguards or runtime behavior. Preserve existing lazy-loading/offline architecture without unrelated optimization work.
- [ ] Follow the existing version/resource-hash/Service Worker update mechanism for the eventual application-code release; verify deployment with necessary smoke checks. Use PROGRESS.md if interrupted and remove completed tasks only after verification. Documentation-only updates need no version bump.
