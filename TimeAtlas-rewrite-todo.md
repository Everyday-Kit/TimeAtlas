# TimeAtlas — Full TypeScript Rewrite & Standalone Migration

Status: planned; no implementation started.
Target: Everyday-Kit/TimeAtlas, main; https://everyday-kit.github.io/TimeAtlas/
Legacy baseline: [7a0a2ba9939ccec3e18817906b37e489f8b9de92](https://github.com/Doc-Weave-Kit/doc-weave-kit.github.io/tree/7a0a2ba9939ccec3e18817906b37e489f8b9de92/tools/time-atlas), release 20261229-88, reported raw precached bytes 821635 (excluding service worker).
Target baseline: 21e8d15f72a5752fab8f1aa53527286c42228c60, LICENSE only.
This plan is temporarily in the legacy repository because the integration cannot write the target repository (403). Once access is granted, copy it to Everyday-Kit/TimeAtlas/TODO.md, preserving its contents; use that file as the source of truth.

## 0. Scope and non-negotiable requirements

- Rewrite the complete application directly in TypeScript in the new repository. No intermediate production JavaScript port, no dual production implementations, no cosmetic extension rename.
- Reuse verified algorithms, existing artwork, SVG paths/masks, city/zone data, styles, fonts, icons, astronomy vendor and test fixtures. Preserve the current UI, interaction refinements, settings, defaults and behavior. Correct known defects with tests rather than blindly reproduce them.
- Use vanilla TypeScript + Vite + native DOM/SVG/CSS, strict type checking, pinned dependencies and npm lockfile. Do not introduce React/Vue or unnecessary runtime frameworks. Keep offline-first, private and independent of online APIs.
- All application-owned executable browser code, including SW source, must be typed. Unmodified vendor JS, compiled JS and build/test scripts are permitted. No blanket any, @ts-nocheck or unsafe casts to bypass checks.
- No new features (including global day/night map) or unrelated redesign. Preserve existing LICENSE and third-party notices.
- Each application release must have a unique monotonically increasing version and synchronized resource URLs, package bytes and SHA-256 inventory. Full refresh of every resource on update, including unchanged files.
- Leave the legacy site operational until new site passes verification and cutover is approved. Do not delete legacy source or touch unrelated tools.

## 1. Baseline and inventory (P0)

- [ ] Create PROGRESS.md, recording baseline SHAs, current phase, completed tasks, commands/results, blockers and next step. Check for changes after the pinned legacy commit; incorporate newer fixes and record the actual source baseline.
- [ ] Inventory all legacy files in tools/time-atlas/, assets/site.css, assets/site.js, scripts/timeatlas-release.cjs, scripts/subset-timeatlas-fonts.py, tests and docs. Map every source path to its destination; record public URLs, storage keys/schema, share formats, DOM controls, translations and default preferences.
- [ ] Capture reference screenshots and behavior in Chromium/WebKit across mobile/desktop, bilingual, light/dark, 12/24-hour, live/fixed, normal/compact and playback. Verify the latest altitude chart, rapid language switches, dynamic celestial rendering and date-label reflow. Record baseline failures independently.
- [ ] Run legacy test suite and establish reproducible performance baseline. Check expected 112 geographic cities, 25 regional zones, 105 fixed-offset clocks and six artwork bundles against actual final catalog.
- [ ] Verify new repository permissions, Pages/Actions settings and licensing/provenance. Record admin-only blockers instead of bypassing controls.

## 2. Architecture (P0)

Suggested structure:

    src/
      main.ts                 # bootstrap/composition
      domain/                 # time, clocks, settings, astronomy, meeting
      data/                   # cities, zones, artwork loading
      state/                  # store, persistence, share
      services/               # playback, geolocation, clock-change, render-scheduler, pwa
      ui/
        cards/
        ruler/
        sky/
        dialogs/
        meeting/
        controls/
        i18n.ts
        theme.ts
      styles/
      worker/                 # typed service worker
    public/
      art/
      fonts/
      icons/
      vendor/
    scripts/
      release.mjs
      subset-timeatlas-fonts.py
    tests/
      unit/
      browser/
      fixtures/
    .github/workflows/
      ci.yml
      deploy.yml
    index.html
    package.json
    package-lock.json
    tsconfig.json
    vite.config.ts

- [ ] Enable strict and noUncheckedIndexedAccess, explicit optional/null handling, exhaustive discriminated unions for city/regional/fixed clocks. Separate browser/worker TS configurations. Validate persisted/imported/share inputs at runtime.
- [ ] Explicit units and types for UTC milliseconds, durations, offsets and degrees; branded units where helpful. Separate domain computation from rendering and formatting.
- [ ] Single authoritative state for selected instant, live/fixed, settings and playback. Domain modules do not depend on DOM or storage; composition root wires services and views. Avoid oversized main.ts and global mutable state.
- [ ] Typed DOM/SVG helpers and view references; mount/update/dispose contracts; cleanup listeners, observers, pointer capture, timers and animation frames. Preserve card/SVG identity on ticks, locale and theme changes.
- [ ] Central render scheduler with dirty flags and visible-card prioritization. Smooth rAF movement; write text/styles/attributes only when needed; cache events by civil day/site, bound all caches. Profile before introducing interpolation or Web Workers.
- [ ] Bundle shared UI/i18n/theme locally at build time. No runtime dependency on either organization's homepage. Preserve native accessibility and reduced-motion behavior.

## 3. Phase A — Project foundation and domain (P0)

- [ ] Initialize Vite/TS, relative base compatible with /TimeAtlas/ and local preview, explicit supported Safari/WebKit target, pinned Node/toolchain and lockfile. Provide npm run dev (watch), check, test, build, preview. Do not commit dist or generated JS.
- [ ] Port timezone engine and clock/date formatting; IANA rules, DST on/off, skipped/repeated civil times, fractional/historical offsets, range limits, civil-day boundaries.
- [ ] Port complete city/zone/fixed catalog, aliases/search, artwork metadata and default clock selection.
- [ ] Port preferences, groups, profiles, notes/contacts, work/contact hours, overnight work, extra days off, recent cities, reset behavior and schema-2 backup validation. Preserve existing defaults and field semantics.
- [ ] Port all supported shares (fixed instant, meeting, group-only, standalone), validation and locked-view protections; shared sessions do not overwrite local settings. Port UTC ICS metadata, escaping and folding.
- [ ] Port meeting scoring, schedules, alignment, preferred time and alternatives, earliest eligible start and chart data. Reuse pure logic/test fixtures.
- [ ] Gate: strict typecheck and domain tests pass; record evidence and commit.

## 4. Phase B — UI and time interaction (P0)

- [ ] Recreate existing responsive UI with original visual language, bilingual labels, dark/light, typography and controls. Update normal-mode Everyday-Kit brand and nav; preserve independent TimeAtlas standalone icon/name.
- [ ] Preserve card actions, current city, city details/profile, location pin, status/clock-change indicators, notes/contacts, sorting, removal and animation.
- [ ] Preserve default six-clock policy; browser/manual/location home modes, nearest-city selection, saved browser choice, review thresholds, explicit confirmation and fallbacks.
- [ ] Restore all settings, groups, reset scopes, import/export, sharing and storage warnings. Fixed modal headers, close controls, scroll locking, no automatic input focus, accessible keyboard/touch handling.
- [ ] Implement shared time state, live/fixed, full drag area, date picker, prev/next day, signed steps through 1440 minutes, Now, collapsed/expanded ruler and continuous playback (one selected step per real second). Respect range and background limits; compact toggle must not stop playback.
- [ ] Retain full Yesterday/Tomorrow (no abbreviations); same date line height when badge appears, no information truncation to avoid reflow. Preserve elapsed durations in home card and both dock modes: 365-day years, days/hours/minutes, sign, omit zero units; Chinese no spaces, 时/分, bottom suffix (距今). Verify narrow layouts.
- [ ] Restore meeting dialog with interactive preview, preferred/alternative scoring, durations, alignment, timeline chart and sharing/ICS; preserve read-only mode.
- [ ] Locale/theme changes must not destroy card/SVG instances, reset astronomical palette, replay old static celestial artwork or interrupt selected time.
- [ ] Gate: UI parity checklist and browser comparison pass; commit.

## 5. Phase C — Astronomy and artwork (P0)

- [ ] Reuse pinned Astronomy Engine 2.1.19 vendor unchanged with typed adapter and MIT notice, GeoNames WGS84 attribution and reference fixtures, font OFL notices.
- [ ] Port phase/illumination, topocentric sun/moon altitude/azimuth/limb, solar palette interpolation, rise/set, moonrise/set, civil dawn/dusk, solar noon, daylight duration, missing crossings and polar conditions. Preserve true local civil-day boundaries (IANA even when display DST off), supported dates 1900–2100.
- [ ] Copy artwork JSON, fonts and icons byte-for-byte except brand-specific assets; verify binary hashes. Reuse all skyline geometry, masks, regional/fixed art, stars and clouds. Preserve compact/expanded opacity, animation preferences, corrected celestial projection and masking.
- [ ] No obsolete static sun/moon/dawn/dusk shapes; geographic clocks use calculated dynamic objects only. Non-geographic clocks must not fabricate coordinates. Preserve lunar orientation and no outline/clipping regression.
- [ ] Preserve city-reference/device location selection, ephemeral exact coordinates, rounded local anchors and privacy/error behavior. No GPS leakage into shares.
- [ ] Preserve card sunrise/sunset option (all cities), moon phase option (home only) and existing Sun & Moon detail event lists.
- [ ] Reimplement v88 daily altitude chart: -90°..+90° geometric altitude, 0° horizon, real 5-minute samples, exact minute cursor calculation, bounded 16-series cache, actual 23/24/25 and fractional-hour civil day, local-time/UTC-offset readout, pointer/touch/keyboard, separate preview and explicit Use Time action. Hide without coordinates; enforce locked-share restrictions. Test repeated local times and pointer cancellation.
- [ ] Deferred astronomy and selected artwork priority, complete background offline preparation, reuse event caches, avoid redundant render work.
- [ ] Gate: independent astronomy reference tests, sky/art regression and browser behavior pass; commit.

## 6. Phase D — Build, versioning, Pages and PWA (P0)

- [ ] CI for PR/main: npm ci -> strict typecheck -> unit tests -> Vite build -> release finalization -> browser acceptance against exact dist. PR checks never deploy. Production deploy uses official Pages artifact workflow with minimal permissions.
- [ ] Establish durable monotonic YYYYMMDD-N release identity continuing after 20261229-88; one authoritative build metadata value. Serialize production deploys; prevent stale builds overwriting newer ones; define retry/rollback (new monotonic release of verified content). No manual metadata or hash maintenance.
- [ ] Compile typed SW, scope and manifest id/start_url/scope within /TimeAtlas/, unique cache namespace. Support standalone and shared URL launches; no collisions with other apps.
- [ ] Generate synchronized versioned resource URLs, metadata/footer, icons/fonts, manifest, CSS/JS chunks, artwork, vendor, worker registration and SW version. Inventory actual final dist and runtime-discovered assets, not regex-only guesses. All runtime resources local, project-relative, available offline.
- [ ] Generate package-byte metadata before hashing final bytes (fixed-width or equivalent deterministic method); sum precached bodies excluding SW itself. SHA-256 every required final resource and independently verify references, byte counts and hashes. Explain raw vs compressed size.
- [ ] Every update downloads/verifies every resource, unchanged included. Keep old active cache on failure, activate only full verified update, remove superseded caches after activation and reload clients safely. Preserve initial-install shell-first behavior and truthful readiness; recovery from interrupted install/cache corruption.
- [ ] Preserve clickable version-check footer, version/package-size display, waiting-update and manual apply, offline navigation retaining URL parameters, storage safety, CSP and privacy. Avoid external runtime assets or analytics.
- [ ] Port font subset/release scripts and adjust hard-coded paths in all docs/tests/workflows. Clean clone must build without manual generated file edits.
- [ ] Gate: deterministic build, independent cache-inventory verification and offline lifecycle tests pass; commit. Do not cut over yet.

## 7. Phase E — Quality and deployment gate (P0)

- [ ] Reuse astronomy.test.cjs, sky.test.cjs, solar-settings.test.cjs, zone-art.test.cjs, acceptance.py, recovery.py, ui.py, solar.py, bench.py, live.py and reference fixtures. Adapt test paths/formats; correct stale assertions with reasons, not weaker accuracy requirements.
- [ ] Core regression: leap year, midnight/year/date-line, historical/fractional offsets, DST gaps/folds/skipped dates, invalid input, long elapsed offsets, polar events, geometric vs apparent horizon, altitude cache/cursor accuracy.
- [ ] Browser matrix: Chromium/WebKit, desktop/mobile, English/Chinese, dark/light, 12/24h, normal/compact, live/fixed; midnight/year rollover, every playback step, fast scrubbing, compact toggle while playing, full text, stable badges, no static celestial flash/color reset, chart drag/Use Time, modal scroll/focus, permissions/fallbacks, keyboard/touch/pointer cancellation and locked shares.
- [ ] Offline matrix: first install, offline readiness, reopen/refresh, offline add city, normal/shared/standalone, update wait/apply, interrupted download, corrupt/missing assets, cache deletion/recovery, settings after upgrade, project-base and cross-app cache isolation.
- [ ] Compare old/new under equivalent conditions with 6 and 32 cards: cold/warm/offline startup, readiness, requests, compressed/raw bytes, update transfer, frame-time distribution, long tasks and memory if measurable. Record actual measurements, samples and environment; investigate material regressions.
- [ ] Update README, ASTRONOMY.md and PERFORMANCE.md, preserve independent reference methodology and distinguish old benchmarks from new.
- [ ] Deploy only complete TS build; verify actual Actions result, live Pages URL, deployed file bytes/hashes, offline functionality and version. Distinguish browser-engine tests from physical iPhone Safari/installed PWA tests; disclose untested cases.
- [ ] Gate: strict checks, feature parity, critical regression suite and live deployment pass. High-severity defects block cutover.

## 8. Phase F — Cutover (P0, owner approval required)

- [ ] Keep old origin https://doc-weave-kit.github.io/tools/time-atlas/ operating during development; preserve known-good legacy commit and rollback path.
- [ ] New origin cannot access old localStorage or CacheStorage. Maintain schema-2 export/import compatibility, verify backups, document settings not included in old schema (such as shared theme/language). No private settings or exact GPS in URLs.
- [ ] Provide bilingual old-to-new migration notice, export/import and reinstall instructions for installed PWA users. Handle old SW and offline visits safely.
- [ ] After new deployment verified and approved, update legacy navigation and links, preserving share query/fragment and standalone parameters. Retain old-origin settings export access before redirect. No redirect loop or silent data loss.
- [ ] Update Everyday-Kit homepage/directory when available; standalone tool must work without homepage. Update references while retaining legitimate provenance.
- [ ] Do not delete old implementation or unrelated projects. Legacy cleanup is separate and requires verification.

## 9. Work protocol and definition of done

- [ ] Work sequentially A -> B -> C -> D -> E -> F with atomic commits and resumable PROGRESS.md. Direct TS rewrite means no intermediate JS deployment, not no development checkpoints.
- [ ] Preserve source provenance via pinned baseline. Optionally extract path history to a reference branch without overwriting LICENSE/history or force-pushing main.
- [ ] Record exact test commands and outcomes, changed files, blockers and next step for every checkpoint. Never report unexecuted tests as passed.
- [ ] Final report: architecture, reused resources/hash verification, parity matrix, test results, performance comparison, release/commit SHAs, live deployment, offline cache verification, migration instructions and remaining device tests/risks.
- [ ] Remove completed TODO entries only after acceptance; preserve final verification and migration report. Delete temporary PROGRESS.md only after implementation, verification and approved cutover are truly complete; otherwise retain pending status.

Done means a clean clone builds and passes strict typecheck/tests, complete original functionality is verified, browser receives compiled static JS from independent Pages deployment, offline integrity and upgrade flow pass, existing shares/backups have working migration paths, and legacy site remains safe until approved cutover. No new features or premature deletion.
