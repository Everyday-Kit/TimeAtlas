# TimeAtlas — Active TODO

## City Details — Inline Schedule Editing

Implement in one coherent Work task against the latest main. Follow AGENTS.md, reuse shared controls and tokens, and preserve bilingual, offline-first behavior. Keep unrelated features and holiday evidence maintenance unchanged.

### 1. Order layout

- [ ] Keep Order / 排序 as a standalone section heading, matching Work Schedule in font size and weight.
- [ ] On the next row, place the dynamic position count (e.g. 2/22) on the left and the four reorder buttons on the right, using space-between. The count uses the heading font size but normal weight.
- [ ] Keep Top / 置顶, Up / 上移, Down / 下移 and Bottom / 置底 in that order. Each button has its existing directional SVG icon on the left and text on the right, including mobile; remove the stacked icon/text variant. All four buttons have equal widths and heights, with compact shared button sizing, adequate touch targets and consistent spacing.
- [ ] Fit the row at 320–430px in both languages without clipping or overlapping; use compact spacing and typography before considering a right-aligned group on a separate line at exceptionally constrained widths. Preserve hidden state for the home city, boundary disabling, position updates, draft isolation and Save/Cancel behavior.

### 2. Work Schedule — InlineTimeInput

- [ ] Replace Work Starts and Work Ends popup triggers with a reusable inline time editor. Keep the two fields side by side, with their existing labels and outer control border. No inner input borders, divider lines, dropdown arrows, step arrows or secondary dialog.
- [ ] Use a symmetric grid with two equal half-width regions and a central colon. The colon stays at exactly 50% of the complete control in every format and language. Use tabular numerals and center the numeric text within its own available hit region.
- [ ] English 12-hour: the entire left half is the hour input; the right half contains the minute input and independent AM/PM toggle at the far right. Chinese 12-hour: 上午/下午 toggle at the far left of the left half, followed by the hour input; the entire right half is the minute input. In 24-hour mode, the left and right halves are wholly editable hour and minute regions respectively. No overlap between toggle and numeric hit regions. Keep comfortable inline padding at outer edges; the period toggle uses the existing accent color without a permanent filled background or separate border.
- [ ] Use text inputs with numeric input mode, maximum two digits, select-all on focus, leading-zero normalization on blur, valid ranges (01–12 or 00–23 hours; 00–59 minutes), and independent accessible period toggle. Preserve keyboard navigation, visible focus, and practical touch areas. Do not autofocus or open the mobile keyboard when City Details opens. Ensure keyboard appearance does not obscure the edited field or break dialog scrolling.
- [ ] Keep incomplete/invalid values in the local draft; show localized validation feedback and disable Save until valid. Reject equal working start/end; preserve existing overnight work behavior and correct AM/PM-to-24-hour conversion. Save only on the parent Save action; Cancel discards changes.

### 3. Contact Hours — Linked Half-Hour Dropdowns and All Day

- [ ] Replace Contact From and Contact Until popup time editors with the shared custom pure dropdown. Each offers 48 half-hour clock values (00:00 through 23:30), displayed in the selected 12/24-hour format and language. Store canonical minutes; no new runtime dependencies. Keep chronological order and scroll the selected item into view.
- [ ] With All Day unchecked, disable the option equal to the other endpoint in both dropdowns. Changing one endpoint does not silently move the other; maintain independent endpoints and update disabled options immediately. An earlier end denotes overnight; equal endpoints are invalid, never an implicit all-day sentinel.
- [ ] Preserve existing saved/imported non-half-hour endpoints exactly until explicitly edited. Include a temporary selected legacy option only where needed; once replaced by a standard option, remove the legacy option. Do not silently round existing values on open, Save, import or All Day toggle.
- [ ] Add an All Day / 全天 checkbox below both dropdowns, aligned left. On the same row, align a compact localized Overnight / 跨夜 indicator to the right only when All Day is off and end < start. No permanent explanatory paragraph or extra row for ordinary schedules; use accessible status text and avoid layout shifts.
- [ ] Treat All Day as explicit state, not equal start/end values. When enabled, disable both dropdowns while retaining their previous valid endpoints; hide the overnight indicator. Unchecking restores the endpoints. Default off for existing profiles. Preserve existing work/holiday precedence: all-day contact means all hours of an otherwise eligible working day are contactable outside Work status; it does not override days off, public holidays or custom calendar rules. No change to working-hour semantics.
- [ ] Implement the smallest backward-compatible persisted representation for the explicit contact-all-day flag (e.g. optional boolean defaulting to false). Trace profile validation, defaults, snapshots, backup import/export, migration, draft save and work/contact status consumers; preserve old backup compatibility and keep private schedules out of public shares. Ensure any direct or imported equal endpoints retain the existing validation rule. Do not introduce a broad data-model rewrite.

### 4. Focused verification and quick release

- [ ] Update affected tests that currently open Work/Contact time popups; retain independent coverage for shared date/date-time popup hosts. Verify English/Chinese, 12/24-hour, equal-width order buttons with left icons, fixed colon alignment, disjoint hit regions, invalid inputs and focus behavior on narrow mobile and desktop.
- [ ] Test all 48 half-hour options, reciprocal disabled options, same-day/overnight ranges, equal endpoint rejection, All Day toggle and restore, legacy minute preservation, saved/imported old and new profiles, work/holiday precedence, Save/Cancel draft isolation, and offline access. Verify meeting/work-status consumers if affected.
- [ ] Run necessary type checks, unit tests, build and focused browser checks. Use the existing quick release and version/resource hash/full Service Worker inventory mechanism; verify Pages deployment where possible. No full performance or cross-browser suite unless a regression warrants it.
- [ ] Record meaningful decisions and actual results; use PROGRESS.md if interrupted and clean completed TODO/progress after verification. Do not change unrelated UI or performance budgets.

Long-term public holiday evidence maintenance is tracked separately in [HOLIDAY-TODO.md](HOLIDAY-TODO.md).
