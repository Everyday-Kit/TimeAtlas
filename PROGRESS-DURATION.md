# Duration work log

Resume from the last committed stage on main (base a58e493). Run scripts/regression.sh with the prior dist for upgrade coverage. Keep the release atomic on remote main.

## P0 complete

- Read DURATION-TODO, editor models, AGENTS, TODO, design system, calculator, placement, picker, domain, persistence, export and tests. No active root PROGRESS.
- Full-history 270102-345 baseline. Types passed, 112 unit tests passed, build/20 legacy hashes passed. Entry 190903/72631 bytes raw/gzip, offline 83 resources 1894345/948664. Chromium 158 first paint sample 5 requests 419058/217563, offline duration.py passed including both independent resets. Scratch before screenshots at 320/390/1280. Keep dist for storage upgrade.
- Remove kindEdit/textEdit/relative and associated Apply/quick actions, keep panel for transfer/errors. Replace legacy seven-option assertions in duration and interaction. Preserve multiline imported data on untouched single-line edits. Patch derived values in place on blur to keep the next click target connected. Absolute values can exceed the relative cap and must not convert on focus.
- Audit includes elapsed, calendar/card, annual/sky, forecast/clock changes, meetings, eclipse/observation, ruler, summaries. Preserve prose, rates, wall times and v1 lowercase via a separate protocol formatter.
- Next P1 dropdown, P2 editor, P3 calculator, P4 presentation, P5 validation and report.

## P1 complete

Reused the existing listbox and placement. Machine selection stays on the button. A label wraps editable text and fresh decorative icons. Arrow pointer focus stays within the combo. Types, placement unit, Chromium 158 and WebKit 26.5 isolated editable/pure, disabled, selection, dismissal and icon checks passed. Calculator IME, nested and offline checks follow in P3. Next P2.

## P2 complete

Standalone lazy control with configurable cap, two real label hit regions, no clock-editor edits. Types, numeric unit and Chromium/WebKit control checks passed (three alignments, compact/full, keyboard, selection, conditional commit, escape, max, unknown, disabled). Integrated isolated tests into regression.sh. Next P3.

User amendment supersedes the P3 same-name exception. Match English and Chinese preset names after trimming and case folding. Normalize custom collisions on import and draft restore too. No historical exception. Keep the independent v1 unit format.

## P3 complete

Both modes now patch result rows without replacing focused controls. Name and category share single-line commit handling. Six localized presets, bilingual typed matching, v1 import/restore normalization and aggregation use stable kinds. Keep v1 per user. Leave the existing civil-date domain (1900–2100) intact and report out-of-range endpoints separately from valid minute inputs. Corrected a consumed second Escape and 3px WebKit digit clipping. Types/build, six focused unit checks, offline duration, dual-engine interaction and new mobile matrix (synthetic composition, touch, maximum, DST, negative/zero, 320–1280, both themes/locales) passed. Next P4.

## P4 complete

Uppercase UI suffixes, including static meeting buttons, ruler spacing, summaries, charts and event details. Shared compact magnitude and separate v1 formatting. Existing full-word units and rates unchanged. Types, build, focused elapsed/itinerary/duration tests and Chromium duration flow passed. Next P5, run full regression with ../baseline/dist, then verify remote release before cleanup.

## P5 release candidate

115 tests, check/build and both-engine dialog, interaction and inline checks passed. Full independent suites running on 270102-350, prior 270102-345. Extra WebKit port of Chromium-only picker.py fails selection after click in pre-existing work hours. Confirmed identical baseline (click/tap 0–0 vs focus 0–2). No edits to Inline Time Editor. Fixed invalid exponent input bypass in elapsed unchanged-value check, rechecked both engines and types. Permanent guidance updated. Next build final candidate, audit budgets, review all results and publish verified trees together before final report and cleanup.
