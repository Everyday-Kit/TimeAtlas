# TimeAtlas F0–F7 checkpoint

Branch refactor/audit-f0-f7 from clean main 74bedd7. Resume with git status -sb, git log -10, REFACTOR-TODO.md, this log and the stage results. Local commit IDs may differ after GitHub imports the same trees. Keep other work lists and device checks.

## F0 · P2-11
Only CI and docs changed since 5b278a9. PROJECT-AUDIT.md restored from 44dbd99, blob 84224d0933f33602bf593a83b0046d677bcf9b95. No CSS or TS candidates closed upstream. Main publishes mixed pushes, skips root Markdown/docs/LICENSE, review the latest remote tree before integration. Full history, npm ci, check, 109/109 unit tests and build passed. Node 24.24.0, Python 3.12.16, Playwright 1.62.0, CHROMIUM=/tmp/chromium (158), Linux WebKit. Baseline 270101-330, 83 files / 1904277 B, entry 191024/72589 B. Raw timing, matrix and build logs in scratch ../base.*. Use PROJECT-AUDIT sections 4–5 and appendices B/C as initial component matrix and review ledger, match by selector, condition, property and location. Next reproduce P1 and verify failure aggregation.

regression.sh mock failure returned 1 and still ran storage, mock build failure returned 1 with SKIP. dialogs.py reproduced 18px on both engines and continued after Chromium failed. New dialog_requests.py reproduced stale meeting after Settings closed on both engines. control_snapshot.py measures four independent views. interaction.py now checks narrow profile geometry even in smoke. tinycss2/cssselect2 recount matches 101/218/22/39/37 exactly. Audit data in ../before.json, scan procedure ../scan.py. F1 next.

## F1 · P1-01/02/03 (after ab0d770)
192 baseline views, both engines: 16 × 18px, 32 × 14px. schedule.css retains only the narrow 10px lower margin. base, holiday-dialog and picker use a shared theme error color. dialogs/application fence deferred root success and failure, settings resolves its trigger explicitly. Added empty-name alert checks. npm run check/build passed, 191103/72625 B. Chromium full dialogs and picker passed. WebKit matrix and deferred-request run in ../f1.*; recheck before release. No budget edits.

## F2 · CSS ownership (after local d255c46)
City results moved to city-settings in final cascade order, city grid belongs to sorting. Reused button and disabled tokens. Split year navigation (clock-labels/daylight) from deferred calculator rows (duration); independent assets now have explicit owners. Kept card overrides at their original cascade positions. Build and budgets passed, entry 191103/72622 B. F1 late CSS failure exposed WebKit lost Settings focus, no dialog or status leak; investigate before F7.

### F1 follow-up
WebKit trace showed no focusin after close while a matching slow stylesheet was pending. Two controlled runs restored Settings focus when the pending media was nonmatching. Activate on load before resolving the same cached promise; preserve error removal/retry. Recheck both engines and lazy host geometry.

## F3 · P2-04
Both engines completed F1 dialogs (768 combinations), plus all 12 request scenarios after stylesheet fix. Ordinary contents centered in base except data/navigation/card controls. Share and calculator normal inset 8px. Meeting actions use elements.button with original fresh callbacks. Extended geometry assertions to ordinary footer/observation/duration/quick controls. npm run check/build and quick Chromium interaction passed, entry 191137/72637 B. Next F4 then rerun expanded matrix.

## F4 · P2-01/02/03/05/06/07
Consolidated field sizing, paired columns, radio counts, holiday spacing, toolbar, dock (including install-and-dock collapsed behavior), meeting graphic and drag layers. Kept calendar/date/grid exceptions and the SVG non-scaling stroke. CSS rescan 101 → 30 duplicate keys. Build and Chromium interaction passed. Matrix caught hidden share actions losing computed centering. Restored alignment on hidden actions with explicit display:none instead of weakening the assertion. Recheck full matrix and independent snapshots.

## F5 · P2-09/10, P3-01/03/04
One downloadBlob lifecycle (60s, cleanup even on throw), explicit display values in preferences for live UI and PNG. Local range check shared by the three city-picker paths only. Close/dropdown strokes share a same-entry helper. No Worker changes: 175 B observation raw headroom and distinct cancellation. Three new unit tests pass. npm run check/build passed, entry 190890/72632 B. Follow with real browser export, location and offline tests.

## F6 · P2-08, P3-02/05/06
Only index.html plus four lazy templates ship; searched generated non-CSS assets, dynamic schedule codes, event layout, site entry and public files. Removed obsolete tool/portfolio rules, event-rating-note and schedule-tick. Preserved both solar card classes. Kept real gesture vs DOM click tests separate. Updated owner docs. Added optional bounded suite concurrency, default serial. Injected failures still returned nonzero through storage. 192 intermediate views captured; F7 full validation next.

## F7 · release validation
All 37 local regression jobs passed, 112 units, 768 dialog combinations and 192 independent snapshots. Checked exports, protected surfaces, cache migration and paired measurements. Verified remote tree and 270101-339 release hashes. Main advanced from 74bedd7 to 5e93c14 with explicit full validation. Resume by checking Actions 53114131203, comparing deployed bytes and completing the report and ledger before docs-only cleanup. No device claims.

### F7 evidence
Release worktree built using npm run build. Reran storage.py . ../before/dist on 270101-339, verified a single cache and 420 offline options. Both engines retained private data only in backup after changing notes, contact details, schedules and custom calendars. Alternated startup and feature benchmarks, reversed playback order and recorded the variance. The same CSS scan finds 21 duplicated property keys, 174 token candidates, 2 protected class names, 36 high-specificity branches and 35 important declarations. The independent original report and all candidate decisions are archived. Remaining step is online validation, then finalize REFACTOR-REPORT.md and retire this file.
