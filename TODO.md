# TimeAtlas — Active TODO

## P0 — City Details: compact layout and inline time editing

- [ ] Follow AGENTS.md and reuse existing components, icons, spacing and button-size tokens. Keep the existing Details / Clock Changes / Holidays tabs and unrelated layout unchanged.
- [ ] Order occupies exactly one row: left-aligned `Order  1/11` (current index / total), right-aligned group of four equal-size square icon-only buttons, with space-between separating the two groups. Use Top / Up / Down / Bottom icons in that order; retain existing boundary disabled states, accessible names, tooltips and reorder behavior. No visible button text.
- [ ] Refine Work Schedule inline hour/minute inputs. Keep the colon at the geometric center of each control in all locales and hour cycles. Right-align hours and left-align minutes toward the colon with a small symmetric gap; use tabular numerals. In English 12-hour mode keep AM/PM at the right edge with 12–16px inset; in Chinese 12-hour mode mirror the placement for 上午/下午 on the left. In 24-hour mode omit the period toggle.
- [ ] Preserve large, independently tappable hour/minute input areas, numeric mobile keyboard, borderless internal inputs, and independent AM/PM toggle. No overlapping hit areas; no absolute-positioned content may obscure digits at narrow widths. Do not introduce a time picker popup.

## P1 — Work Schedule and Contact Hours: All Day and overnight behavior

- [ ] Add Work Schedule All Day checkbox immediately below the start/end time controls and above Workdays. Match the existing Contact Hours All Day row: checkbox on the left, conditional Overnight hint on the right, space-between.
- [ ] Prepend the same small moon/night icon to both Overnight hints, with localized text, consistent alignment, spacing and subdued color. Do not confuse an overnight interval with a nighttime-only interval: the icon is supplementary to the label.
- [ ] Share interval semantics between work and contact schedules where practical without coupling their independent settings. When All Day is checked, disable both time controls, hide Overnight, retain the previous time values, and interpret the interval as 24 hours. Unchecking restores those values. When All Day is off, start < end is a same-day interval; start > end is overnight; equal endpoints are invalid and must prevent saving with localized validation. Keep Contact Hours' existing 48 half-hour options and linkage; do not silently reinterpret equal endpoints as all day.
- [ ] All Day for Work Schedule changes daily hours only; Workdays, public holidays, manual day-off/working-day overrides and other existing eligibility rules still apply. Overnight work after midnight belongs to the previous local date's shift; e.g. Friday 23:00–Saturday 05:00 remains Friday's shift even if Saturday is not a workday. Respect holiday/override eligibility on the shift start date. Preserve distinct contact availability rules.
- [ ] Audit persisted settings, defaults, existing equal-endpoint semantics, share/import/export representations (if applicable), status calculations and all consumers. Add backward-compatible handling as needed; do not change existing users' effective schedules silently. If legacy data conflicts with the new validation, preserve its effective behavior through an explicit compatibility path. No unrelated refactor.
- [ ] Use local civil time and existing timezone utilities; define intervals as start-inclusive and end-exclusive and handle midnight and DST consistently.

## P2 — Verification and release

- [ ] Add targeted tests: first/middle/last city ordering, icon-only accessibility, English/Chinese 12-hour and 24-hour layout, centered colon, numeric input/toggle hit areas on narrow mobile and desktop, all-day toggling/restoration and persistence, same-day/overnight/equal endpoint validation for both schedules, Friday-to-Saturday overnight shift, holiday and manual overrides, midnight/DST boundaries, existing-data compatibility, and status updates.
- [ ] Follow the normal quick-release workflow: type checks, unit tests, production build, version/resource hash and service-worker update, essential browser smoke tests and deployment verification. Full performance audit is not required unless a material regression is discovered. Keep unrelated pending holiday work separate.
- [ ] Use PROGRESS.md for staged implementation and recovery if needed. Commit completed stages, verify release, and clear only completed TODO/PROGRESS entries. Retain any blocked tasks with reasons.

Long-term public holiday evidence maintenance is tracked separately in [HOLIDAY-TODO.md](HOLIDAY-TODO.md).
