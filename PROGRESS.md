# Calendar reliability recovery log
Base main 93994736c34db1cf4ef63a2e62f5af63daa02195, 261231-191. See TODO.md for acceptance gates.
Baseline npm ci/build + hashes passed. Entry 176780/67254, calendars 595612/119027, inventory 1990795/922335 raw/gzip bytes. Generator 0.111 --check + inventory reproduced 23319 dates across 102 datasets, 1221 rules / 387 partial / 3 confirmed / 21 unknown area-years. Save per-city baseline from base public/holidays/index.json and annual data.
Next P0 cold map and sky order, then P1 comparison, P2 notices, P3 confidence, P4 history, P5 presentation and release. Never infer a holiday or certainty from missing records.

P0 after 1a1f590. Cold baseline Chromium showed display:block and identical tab backgrounds. Shared CSS imported by both entry controllers fixes first paint, preserves scoped chart and map overrides. Grouped tools (meeting, sharing, city/holidays) await tools.css, calculator awaits duration.css, common clock rows are eager. No other demonstrated order conflict. Build and tab_order.py . passed with Chromium (EN/ZH light/dark, 320/390, cold + offline), 5 initial requests 410784/212787 -> 411253/212860 bytes. Next P1.

P1 after 6b8efa8. Ran comparison 3.40.1 against all 102 × 16 years and both provider catalogues. Scope, license and commands in docs/calendar-review.md. Review 112 cities, 26 partial/unknown in each target year. PT-20 candidate differs across APIs. Next validate official notices and correct supported records.

P2 after 209ba05. See docs/calendar-review.md for 26 target cities and notices. HK, SG, ID, KZ, LK annual additions, targeted MM/EG corrections and PT-20 split. Checked all 103 datasets, 23547 dates and 553 keys, 0 unresolved. Build verifies lossless MM-DD packing in batches, 492901/86049 bytes, budget unchanged. Generator, name tests and types checked. Next P3 evidence and day semantics.

P3 after e4be80f. Replaced country confidence with jurisdiction evidence, protected announcement priority, scoped empty Kyiv period and date-level fixed/checked/conditional flags. Meetings inspect all local days used, countdown stops on unknown/tentative and marks projections. npm check + 61 unit tests passed, including regional, manual and cutover cases. Next P4 archival review.

P4 after df4cff9. Archived annual notices fill 42 mainland weekend dates. Verified historical PT jurisdictions against law and full-day API results, Kyiv coverage bounded from 24-Mar-2022. 8 calendar and 4 generator tests pass, including deliberate refusal to remove confirmed dates. Recomputed all comparisons and decoded baseline changes in docs/calendar-changes.md. Next P5 disclosures, browser tests, release, verification and cleanup.

P5 after 13874d6. Accessible hollow-dot fallback, annual and date evidence, links, current limitations and refresh runbook. Offline calendar/coverage tests passed for private edits and priority cities. Next quick checks, storage upgrade from 261231-191 and Pages verification. Keep unresolved follow-ups after verification.
