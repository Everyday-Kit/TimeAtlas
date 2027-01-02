# City card overview

## Face contract

The original front determines width and height. Keep the shared two-column grid, typography, shadows, sky, ground, celestial projection, swipe surfaces and clock/detail targets. Reserve the trailing corner for a separate focusable button. It inherits the card ink, uses an intentionally compact 16 px square hit area with surrounding clearance, shows keyboard focus and announces the city, action and pressed state. Keep its hit area clear of other targets, landmark captions and timeline labels. Use a frameless opposing-arrow SVG sized independently of the home-city icon (14 px detailed, 13 px compact), with 0.8 icon opacity. Keep the focus outline fully opaque. Align it to the end of its 16 px hit target and the card's shared right content inset on both faces. The front footer places clock-change text before the flip control and lets the landmark caption yield space. Use regular weight (400) for the clock-change notice in both languages, matching the landmark caption. English uses “Clock Shift · In 16H · +1H” with compact uppercase duration units; Chinese retains its existing wording. Keep the clock-change label hidden on the reverse. Minimal cards and PNG exports retain the original front placement without a flip control.

- Detailed mode shows city and selected clock, work status, configured contact hours, total and remaining daylight, a listed holiday with date and countdown, and a local-day chart. Contact hours describe the preference. The colored track shows effective work and availability.
- Compact mode keeps city and clock, holiday and chart, with remaining daylight on the right of the holiday summary. Both modes place the holiday date and countdown immediately after the holiday name. Remaining daylight uses the same cached civil-day intervals and selected instant as detailed mode; unavailable data is not zero. Fit the same front height without scrolling. Let long names ellipsize before losing the date, countdown or return control. Keep the full holiday name in the DOM and title.
- Minimal mode disconnects the trigger, drops the panel and clears any animation. Leaving minimal mode starts on the front.

Only the dedicated button flips a card. Keep clock editing, city details, sky details, swipe actions, long press and keyboard reordering independent. Animate two 130 ms Y rotations with a single swap at the edge. Keep both faces within 90 degrees of the viewer and the sort transform independent. Switch immediately with reduced motion or missing rotation support. Ignore repeat activation during loading or rotation. Match the active animation before applying a completion. Cancellation must release the animation and preserve a coherent face, button state and focus order. Hide and inert the front while the summary is visible.

## Ownership and lifetime

Keep the button template and dispatch in the initial view. Import the renderer and its stylesheet on demand. Only mount after both resolve and the original button is still connected, visible to the document and eligible. Allow retry after failure. Reset during explicit sorting and dispose on group replacement, removal and minimal mode. No reverse state belongs in storage, links, QR or PNG. A shared viewer sees local schedule labels and retains existing editing restrictions. Never publish notes, exact position, custom holidays or private hours through a share.

Use the selected city's date with the shared calendar resolver and listed-holiday search. A weekend alone is insufficient. Respect manual overrides, disabled calendars, ongoing days off, coverage and estimated entries. Retain explicit loading, unavailable and empty states. Count calendar dates for holiday countdowns.

Use the same half-open civil day for work runs, ticks, marker and solar intervals. Convert the elapsed midpoint back to local time. Intersect actual astronomical days with the selected bounds even with DST disabled. Distinguish missing solar data from zero daylight. Keep existing clock, date and duration conventions.

One mounted face may retain one day. Invalidate on date, DST, observer zone or coordinates, profile, calendar, data, pending state and astronomy readiness. Replace immutable snapshots when editing. Refresh labels for language, mode and clock format. Update selected minute, status, remaining light and marker without rebuilding tracks. Closed faces skip overview work. Reopening must refresh stale values.

## Regression coverage

Use [card_flip.py](../tests/browser/card_flip.py) with both engines and [overview-day.test.ts](../tests/unit/overview-day.test.ts). Also check the existing calendar, gestures, sharing, backup, update and distribution suites. Exercise an offline first turn after precaching, real rotation and cancellation, both languages, 12/24-hour labels, long names and 320 px geometry. See [release verification](../PERFORMANCE.md#deferred-resources-and-card-cost).
