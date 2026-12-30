# TimeAtlas — Duration Calculator and Stable Relative-Time Formatting

Status: queued, not started. Target: Everyday-Kit/TimeAtlas, latest main after the active TODO.md work is completed and merged.

**Do not implement concurrently with the active TODO.md.** This is a separate backlog, not a replacement for TODO.md or PROGRESS.md. When explicitly instructed to start, read the latest source and active progress, ensure the previous work is finished, and use PROGRESS-DURATION.md for this task. Do not overwrite concurrent changes. The current planning-only commit does not require an application version bump.

## P0 — Shared relative-time formatting and playback stability

- [ ] Identify the actual relative-time formatting paths for city cards (距离现在 / From Now) and the time-scale/playback panel (距今 / corresponding existing English label), including compact and normal layouts. Use a shared pure formatting function or shared formatting policy rather than duplicating rules. Preserve current direction/sign, zero/current-time behavior, language, units, existing year/day decomposition, rounding, and selected-instant semantics.
- [ ] Minutes always use exactly two digits (00–59) whenever displayed, including when minutes are the only component. All other displayed numeric components are unpadded when they are the largest displayed unit; when a larger unit is displayed, right-align the number in its natural maximum-width slot using leading **spaces**, never leading zeroes. This supersedes the previous day-specific zero-padding rule. For the current year/day/hour/minute decomposition, days after years occupy a three-digit slot (two spaces before 1 digit, one before 2 digits, none before 3 digits); hours occupy a two-digit slot whenever a year OR day is displayed, even when days are omitted. A missing intermediate component does not remove padding from smaller displayed components. Do not introduce omitted zero-valued components or alter arithmetic/rounding. Chinese components are adjacent except for the prescribed alignment blanks; preserve established English unit notation and apply the same numeric alignment.
- [ ] Exact Chinese acceptance examples (spaces significant): `05分`, `4时03分`, `15时03分`, `1天 5时06分`, `1天15时06分`, `1年 5时06分` (no day displayed), `1年15时06分`, `1年  3天 5时06分`, `1年 99天 5时06分`, `1年100天15时06分`. If a year/day remainder is zero, preserve existing omission policy. Use tabular numerals and right-aligned numeric slots (2ch/3ch or equivalent measured by font metrics); preserve spaces in plain-text formatting, and avoid whitespace collapse in HTML. No global fixed widths, excessive gaps or per-tick DOM rebuilding/layout measurement. Preserve normal/compact layout and bilingual typography.
- [ ] Test exact strings and visual stability across 09→10 minutes/hours, 59→00 minutes, 23→00/day rollover, 9→10 and 99→100 days with years, year-without-day, year boundary, both directions and zero in both locations and languages. Ensure adjacent elements remain stable as far as feasible when the set of displayed units is unchanged.
- [ ] Fix reported time-scale relative-step bug: at local 30-Dec-2026 23:43, tapping the +2-hour action reportedly selects 31-Dec 00:00 and displays only 17 minutes from now. Expected for a relative +2h action from the current selected instant: 31-Dec-2026 01:43 (same zone, no offset transition), 2h00m from the captured starting instant. Reproduce against latest source, inspect action semantics, snapping/rounding, day boundaries, reference instant and playback interactions before changing code. Do not assume the root cause is rounding or a midnight clamp. Distinguish explicit relative step actions from tapping an absolute grid tick or choosing a scale resolution. Relative steps add signed elapsed milliseconds to the selected instant, preserving minutes and seconds; they must not snap or clamp at midnight. If currently running live, capture the instant once on activation and use consistent reference semantics. Preserve intentional grid snapping for absolute tick selection if applicable. Test +/− steps across midnight, year/month boundary, DST gap/fold and fractional-offset zones, repeated clicks, playback and relative-time labels. Record reproduction and actual root cause, or if not reproducible, document evidence rather than claiming a fix.

## P1 — Calculator domain model and time-zone correctness

- [ ] Add a dedicated Duration Calculator / 时长计算器 feature within TimeAtlas; reuse existing city/time-zone catalog, date/time picker, localization, timezone conversion/validation, and persistence conventions. Default to the continuous mode with two editable points, using the current selected city/instant as the initial context and a sensible nonnegative end time. No network or location permission required.
- [ ] Exactly two mode tabs, with approved labels:
  - 连续时间轴 / Continuous Timeline
  - 独立时段 / Independent Intervals
  - English narrow layout may use Continuous / Independent if necessary; preserve full accessible labels. Keep full Chinese labels.
  - Mode helper text: 计算相邻时间点之间的间隔及总耗时。 / Calculate elapsed time between consecutive time points.
  - Mode helper text: 独立计算各时段的耗时并累加。 / Calculate and sum individual time intervals.
- [ ] Continuous Timeline uses an ordered list of points (stable IDs, optional editable names, local date/time and selected city or supported non-geographic zone, resolved instant and optional DST disambiguation); each adjacent pair defines one interval with optional classification. Ordinary date difference is simply two points, not a third tab. Show adjacent elapsed durations and total last instant minus first instant; classify each interval in both modes using exactly General / 普通时段 (default), Flight / 航班, Layover / 转机, Transport / 交通 (combines train, driving, walking and other ground transport), Waiting / 等待, Rest / 休息, and Custom / 自定义 (requires a nonempty editable label). Use stable nonlocalized keys general, flight, layover, transport, waiting, rest, custom. Classification never changes arithmetic.
- [ ] Support both absolute date/time entry and relative elapsed-duration entry for each non-initial continuous timeline point and each independent interval end. Relative entry is anchored to the preceding resolved point (continuous) or its own start (independent), with editable hours/minutes and optionally days (24h), plus quick additive shortcuts +15m, +30m, +1h, +2h and a clear/reset affordance. The destination zone is independent of the anchor zone; derive the resulting instant first and display its local date/time in the selected destination zone. Preserve explicitly selected absolute/relative input mode and raw offset, recompute downstream relative points when their anchors change, and do not change absolute points silently. Reject negative intervals under existing validation. Offer an explicit switch between absolute and relative entry without surprising changes: initialize the relative value from the current valid elapsed difference when possible, or materialize the derived instant into a valid absolute local date/time (retain fold disambiguation). Keep elapsed addition distinct from calendar arithmetic. This supports known flight duration, layover length and quick +hours/+minutes entry without manual date calculation.
- [ ] Independent Intervals uses independent pairs of start/end points, with separate city/time-zone choices for each endpoint. Show per-interval duration and sum; gaps are excluded from the sum. Overlap is allowed and explicitly counted more than once in the sum. If showing overall span and idle time, define span as latest end minus earliest start, occupied time as union of intervals, idle as span minus occupied time; never derive idle from span minus sum for overlapping intervals. Show overlap warning/summary where useful.
- [ ] Convert each selected local wall time to an actual UTC instant using the zone rules on that date (not the current offset). Support existing IANA zones and fixed-offset clocks where available. Resolve ambiguous fall-back times explicitly with earlier/later choices and actual offsets; reject nonexistent spring-forward times with actionable validation rather than silently normalizing. Support half-/quarter-hour zones, date-line crossings, DST changes, negative local clock differences and leap dates. Compare actual instants, not local wall-time strings. Preserve point order; never silently reorder. Reject negative intervals and mark incomplete/invalid totals unavailable rather than silently skipping values. Zero-length intervals are valid.
- [ ] Duration display distinguishes elapsed time (24-hour days) from calendar dates; do not represent calendar months/years as fixed elapsed units. Provide automatic duration units and total days/hours/minutes where useful, with consistent rounding; optional calendar-date difference must be separately labeled if supported. Keep pure calculation and validation separate from UI and persistence. Use existing conversion utilities where correct; do not add a heavyweight dependency or duplicate time-zone datasets.

## P2 — Responsive UI and interactions

- [ ] Add a calendar-clock-style toolbar entry (Duration Calculator / 时长计算), between Meeting and World Maps, after the active UI refinement has landed. Preserve World Maps immediately before Add City and the relative order of other controls. Localize tooltip and accessible name. Open a dedicated full-screen or existing large dialog/panel suitable for long mobile forms. Keep header/close and essential actions stable, scrollable body, page scroll lock, focus restoration, no initial input autofocus, and no native browser confirm dialogs.
- [ ] Top area: title, reset action, two-mode segmented control, short mode-specific helper text, prominent total duration; generate category subtotals dynamically for the types actually present; group custom categories by exact label and avoid flight-specific defaults. Use existing design tokens, typography, restrained colors, and compact spacing. Do not make general date calculations look flight-specific.
- [ ] Continuous UI: vertical numbered timeline. Each point shows editable optional label, city with selector/chevron, actual UTC offset for selected date, date and time. Reuse city search/picker. Between points show a compact row with a subtle connector, clickable type icon/name/chevron opening a custom localized dropdown, and a clickable duration on the right; no full card just for the interval. The type selection updates icon, color and category subtotals. Custom type opens a label field. Provide Add time point / 添加时间点 at bottom, insert point between neighbors, remove while retaining at least two, and accessible reorder (long press/drag if consistent with existing behavior; keyboard alternative). New points inherit nearby city/date/time as a starting draft. Do not overwrite edits when switching mode or opening a picker. Deletion/reordering must reconcile interval metadata predictably (preserve unaffected pairs; reset newly formed adjacency to general unless explicitly reassigned).
- [ ] Use the reviewed compact layout: tapping a point's city opens the existing city picker; tapping its time opens the absolute date/time editor; tapping the interval duration expands or opens a compact relative duration editor (hours/minutes, optional days, additive shortcuts and apply/cancel). Editing a point's absolute time makes it an absolute anchor; editing its incoming duration makes it relative to the preceding point. Display a subtle link indicator for relative points and preserve downstream dependencies according to P1. Reuse the same editors for independent interval ends. Only one duration editor expanded at a time. No permanent full-size inputs on every point. No separate quick time conversion feature, extra top-level mode, or new controls/height on the main timeline panel; P0 may fix existing controls only.
- [ ] Independent UI: compact interval cards with independently editable start/end date, time and zone; show the same clickable duration and category dropdown within each card, add/remove/reorder intervals. Keep at least one interval. Display cumulative duration prominently and distinguish span/idle if included. Long labels, 12/24-hour formats and both languages must fit narrow mobile layouts.
- [ ] Both modes update results immediately on valid input; incomplete typing does not flash invalid totals or lose focus. Distinguish invalid/ambiguous inputs from normal zero-duration results. Offer fast date shortcuts (today/tomorrow/yesterday interpreted in the selected zone), clear reset semantics (confirm if destructive using existing UI), and copy readable results. On city change, preserve the entered local wall date/time by default for flight-style data entry and recalculate the instant; make this behavior clear, never silently reinterpret stored instants. Use explicit offsets in copy output where ambiguity matters.
- [ ] For multiple segments, optional compact proportional duration bar with legend/values, no heavyweight chart library; omit when total is zero or invalid. Use responsive layout, accessible text labels and touch targets. Honor reduced motion. Do not pause existing playback merely by rendering/updating calculator UI; opening dialog follows existing application policy.

## P3 — State, sharing, offline and performance

- [ ] Maintain separate drafts for both modes and restore last mode and calculator data locally using versioned, validated existing persistence mechanisms; opening/closing or switching mode must not discard the other draft. Keep calculator state isolated from world clock cards, groups, profiles and selected time (initial values may come from them; edits must not alter them). Handle corrupt/older saved data gracefully. Reset only calculator data, not the rest of TimeAtlas.
- [ ] Mandatory lossless human-readable plain-text export/import in both modes. Provide Export / 导出 and Import / 导入 actions; export preview with Copy / 复制 and Download .txt, import via paste or UTF-8 .txt file. Export in the current UI language (Chinese or English); both languages must be importable regardless of the current UI language. The exact exported text, unchanged, must reconstruct the exported mode's points/intervals, order, city/zone identity, optional labels, categories/custom labels, absolute anchors, relative elapsed values and DST disambiguation; never flatten relative inputs into absolute times. Default export scope is the active mode's draft; clearly label this and never overwrite the other mode on import. Keep separate simple summary copy if useful; distinguish it from importable export text. No opaque Base64, JSON-only export, hidden metadata, or code-like Point/Segment/After pipe-delimited syntax. Use the approved compact itinerary format below as the normative human-facing layout; document exact grammar and edge-case markers in README/help. Keep English date month abbreviations (DD-MMM-YYYY), 24-hour HH:mm, IANA zone identifiers in square brackets, localized categories/summary headings, a downward arrow for intervals, and a versioned localized header. In Chinese use 天/时/分, in English d/h/m; minutes always have two digits, smaller non-minute numeric fields use the same space-alignment policy as P0 where appropriate. A leading + marks user-entered relative elapsed time; no + marks a duration computed from the next absolute anchor. In independent mode numbered blocks start with #N and the category; each has its own start and end zones. Blank lines shown below separate logical sections. Optional point names use a trailing “ · name” after the zone; define unambiguous escaping for custom category/point labels, including delimiters, quotes, and newline characters. Include stable city identifiers only when needed to distinguish otherwise ambiguous city identities; for fixed-offset clocks use a canonical fixed-offset identifier. For ambiguous absolute local times append an explicit actual UTC offset (e.g. [Europe/London] (UTC+01:00)) to retain the selected DST fold. Also preserve seconds or finer precision if the model supports them (optional explicit precision; do not silently truncate). Design these edge markers consistently across languages without making normal examples more technical.

  Chinese continuous:
  ```text
  TimeAtlas · 连续时间轴 (v1)

  02-Jan-2027 23:30 广州 [Asia/Shanghai]
    ↓ 航班 +9时00分
  03-Jan-2027 03:30 多哈 [Asia/Qatar]
    ↓ 转机 +3时30分
  03-Jan-2027 07:00 多哈 [Asia/Qatar]
    ↓ 航班 7时30分
  03-Jan-2027 11:30 伦敦 [Europe/London]

  总耗时：20时00分
  航班：16时30分
  转机：3时30分
  ```

  English continuous:
  ```text
  TimeAtlas · Continuous Timeline (v1)

  02-Jan-2027 23:30 Guangzhou [Asia/Shanghai]
    ↓ Flight +9h00m
  03-Jan-2027 03:30 Doha [Asia/Qatar]
    ↓ Layover +3h30m
  03-Jan-2027 07:00 Doha [Asia/Qatar]
    ↓ Flight 7h30m
  03-Jan-2027 11:30 London [Europe/London]

  Total: 20h00m
  Flight: 16h30m
  Layover: 3h30m
  ```

  Chinese independent:
  ```text
  TimeAtlas · 独立时段 (v1)

  #1 航班
  02-Jan-2027 23:30 广州 [Asia/Shanghai]
    ↓ +9时00分
  03-Jan-2027 03:30 多哈 [Asia/Qatar]

  #2 航班
  05-Jan-2027 07:00 多哈 [Asia/Qatar]
    ↓ 7时30分
  05-Jan-2027 11:30 伦敦 [Europe/London]

  累计时长：16时30分
  完整跨度：2天20时00分
  空闲时间：2天 3时30分
  ```

  English independent:
  ```text
  TimeAtlas · Independent Intervals (v1)

  #1 Flight
  02-Jan-2027 23:30 Guangzhou [Asia/Shanghai]
    ↓ +9h00m
  03-Jan-2027 03:30 Doha [Asia/Qatar]

  #2 Flight
  05-Jan-2027 07:00 Doha [Asia/Qatar]
    ↓ 7h30m
  05-Jan-2027 11:30 London [Europe/London]

  Total: 16h30m
  Overall span: 2d20h00m
  Idle time: 2d 3h30m
  ```

- [ ] Import semantics for redundant readable results: absolute endpoint date/time and zone, +duration, labels and categories are authoritative. The local timestamp shown for a relative-derived endpoint, unsigned computed interval durations, and summary totals are derived: validate their syntax but recompute their values from authoritative inputs; never reinterpret them as anchors or override a +duration. Accept valid manual edits even when a derived value is stale; show the recalculated preview before confirmation, with a concise notice if displayed derived values changed. Reject syntactically malformed derived lines as well as invalid authoritative data. Localized labels must resolve to stable internal type keys. Distinguish a custom category from a preset with explicit localized custom marker. Do not allow negative relative durations, and require the first continuous point and every independent start to be absolute.
- [ ] Strict parser: accept valid manual edits, reject malformed syntax, missing/duplicate or unknown fields, unsupported versions/modes, invalid dates/times/zones/offsets, unknown category, missing custom label, bad escapes, negative/overflowing durations, inconsistent absolute UTC offsets or DST folds/gaps, dangling segments, incorrect interval counts, and invalid chronological ordering. Tolerate only explicitly documented harmless transport variations (UTF-8 BOM, LF/CRLF, final newline; optional blank lines if grammar permits). Never silently guess or partially import. Use bounded input size/record count, safe text rendering, no eval/HTML injection, and pure deterministic serialization/parsing. Report localized line number and actionable reason for errors (and field if practical). Validate entire text into temporary state, show mode/count/summary preview, require confirmation before replacing existing target-mode draft, commit atomically; failures/cancel leave both drafts unchanged. Support offline clipboard fallback and file reading/download, do not depend on cloud storage.
- [ ] Calculator-specific share link/QR remains optional if compatible with existing compact sharing architecture; never substitute a link for mandatory readable text import/export. Preserve existing city/profile links and privacy; no URL updates on edits. Avoid oversized payloads and unnecessary dependencies.
- [ ] Keep main page startup lightweight; calculator UI/module loads on demand, using existing build/asset strategy. After main app is interactive, cache required lazy assets with the existing background full-cache process. Calculator, city chooser, timezone calculations, local storage and supported sharing/copy must function offline after the normal initial cache preparation. No remote API calls for calculations, no duplicate large timezone datasets, no unnecessary background computation. Preserve existing Service Worker update and offline behavior.

## P4 — Focused acceptance checks, release and cleanup

- [ ] Start from latest main after active TODO completion. Create/update PROGRESS-DURATION.md before code changes. Record baseline SHA/version, working branch, P0–P4 status, changed files, decisions, actual test commands/results, commits, blockers and immediate next action. Resume by reading this document and progress, inspecting current HEAD and working tree, preserving concurrent edits, and continuing unfinished stages without destructive resets.
- [ ] Run repository type-check, existing unit tests and production build. Add targeted tests for duration arithmetic, overlap union/idle, DST gap/fold, cross-date-line example, fractional offsets, invalid/reversed/zero inputs, mode-draft isolation, relative input/anchor propagation, absolute/relative switching, destination-zone changes preserving a relative-derived instant, versioned compact itinerary text round-trip in both modes and both languages (including mixed absolute/relative points, cross-language import, custom Unicode labels/escaping, DST fold and fixed offsets), recomputation of stale derived timestamps/durations/summary after valid manual edits, valid manual edits, invalid text with line-specific errors and atomic preservation of both drafts, BOM/CRLF handling, bounded inputs, and P0 formatting/step boundaries. Example: Guangzhou 02-Jan-2027 23:30 → Doha 03-Jan 03:30 = 9h; Doha 07:00 departure = 3h30m wait; London 03-Jan 11:30 arrival = 7h30m flight; total 20h, flight 16h30m. Independent 09:00–12:30 and 14:00–19:00 same zone = 8h30m sum, 10h span, 1h30m idle. Overlap 09:00–12:00 and 11:00–13:00 = 5h sum, 4h span/union, 0 idle.
- [ ] Focused browser smoke test: narrow mobile and basic desktop/keyboard, both languages/modes, point and interval add/delete/reorder, date/time and city changes, invalid/DST states, persistence and mode switching, text export/copy/paste import, .txt download/upload, invalid import and cancel, share where implemented, relative-time formatting and playback stability. One offline smoke check after normal cache preparation: reload, open calculator for first time offline, edit zones and compute both modes, export and import text offline. Check no console errors or unnecessary main-page load. Avoid exhaustive unrelated cross-browser, astronomy or mapping retests.
- [ ] Commit in coherent tested stages. Each application-code commit increments app version and updates displayed/meta/resource versions and Service Worker version/cache resource URLs or manifest/hash pipeline as applicable; refresh all resources after version change. Documentation-only planning/progress commits need no app version bump. Avoid broken intermediate deployments and verify latest HEAD before pushing/merging.
- [ ] Verify GitHub Pages action success and live version plus basic calculator entry/formatting. If verification unavailable, record as unverified. Report completed scope, tests, version, deployment, remaining caveats. After successful completion, remove completed items/this backlog and PROGRESS-DURATION.md only when nothing remains; leave active TODO.md/PROGRESS.md and unrelated files alone.

Out of scope: standalone quick time conversion, date-arithmetic tab, expanding or adding controls to the main timeline panel, flight booking/live flight data, calendar sync, full itinerary management, calendar-month arithmetic overhaul, unrelated redesign, excessive architecture migration or exhaustive regression testing.
