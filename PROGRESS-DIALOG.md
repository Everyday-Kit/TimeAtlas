# Shared dialogs — recovery log

Base d7940ec (main, Pages run 53100328608 successful). Keep commits local until the full gate. Restore from this log and TODO.md. Rebuild with full git history. Compare to the base dist for the offline upgrade.

## P0 audit

- Static: sky (lazy charts/geolocation), events (workers → education), settings (→ backup/reset), groups, remove, backup, city (async location and replacement), location review (Escape keeps city), duration (lazy → city/date), date/date-time. Lazy tools HTML: meeting (→ date/share), share, profile (→ city/remove/holiday), reset. Dynamic: holiday edit (→ date) and education (→ visibility). World map is an inline section. Browser confirm prompts remain native.
- Keep control/title/body IDs, tab strips, bilingual spans, footer action order and body-local controls. Repeated header/close markup and per-dialog close handlers, independent dynamic showModal calls, queued close cleanup, and the profile 12px narrow override need consolidation. Preserve explicit action confirmations and draft semantics.
- Build 270101-318: 83 resources 1,905,632 / 949,525 gzip bytes. Single entry 187,712 / 71,344 (limits 210,000 / 82,000). Deferred JS 342,901 bytes. Keep scripts/performance.mjs gates unchanged. Offline feature_bench Chromium 158 first sky 90.5 ms, warm median 44.3 ms (4 trials, shared host). Retest with final build.
- Next P1 component and chrome, P2 manager, P3 date → static/lazy → dynamic, P4 acceptance and audits, P5 publish/verify/clean. No physical hardware available.

## P1 shell

Baseline checks, 109 unit tests, picker and UI passed. Deferred JS gzip 154,358. Central shell owns geometry, optional heading/close/footer, named focus target and localized status. Retain native elements and bilingual title spans. Removed competing group, profile and sky insets. Type check passed. Next connect manager and migrate templates.

## P2 lifecycle

Type check and isolated dialog_api.py passed Chromium 158 and WebKit 26.5 (six children, abort order, duplicate open, same-task reopen, removal, focus, teardown). Each native open owns the stack suffix above it. The mutation observer watches only open flags and ancestor membership during sessions. Next replace old mountDialogs with the manager, starting with the picker.

## P3a template adoption

Migrated date first, then the remaining static/lazy HTML to slots. Removed per-button closures. Check/build passed. Picker initially exposed intrinsic width collapse in the 320px split footer. Using the actual preferred minimum instead of a percentage-dependent minimum restored the 136px button pair. Unmodified offline picker suite passed. Next integrate dynamic shells and per-session cleanup.

## P3b session ownership

All 16 shells now use the manager. Picker, interaction, UI and astronomy filters passed after dynamic adoption. Converted queued feature cleanup to session abort, scoped the meeting timer, protected async import/location/file/export updates, removed legacy footer CSS and retained shared caches. Final type check and build passed. Next run each full suite separately, add bilingual geometry and cascade tests, compare startup and deferred sizes, verify deployed hashes and offline use before removing checklists.

## P4 geometry and lifecycle acceptance

The first sweep exposed a short calculator body leaving its fixed footer above the bottom edge. Let tool bodies grow. Both engines then passed all 384 language, theme and viewport cases per engine, including three levels, parent removal, Escape, drag, draft, focus and restored scrolling. A replaced-trigger test exposed a stale restoration microtask. Scope it to the last open and connected trigger. Both API tests passed. WebKit uses an unavailable test origin after caching because its network-offline switch failed navigation before dispatch. Re-run all suites on the corrected tree, measure startup and audit release.

### P4 follow-up

A repeated WebKit run lost the holiday editor scroll offset on one close. A narrower reproduction alone kept the offset, so do not assume a specific browser cause. Snapshot the owning body at child entry and restore it after native focus. Force drift in the three-level test and keep exact equality. Check the final build with both engines.
