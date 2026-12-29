# TimeAtlas migration

## Inventory • 2026-12-30

Target main 0981053a98cac779a3ac93ef29046f1f6f98b663 (Apache-2.0 retained). Original roadmap copied to TODO.md. Source Doc-Weave-Kit/doc-weave-kit.github.io 7a0a2ba9939ccec3e18817906b37e489f8b9de92, 20261229-88. Compared HEAD 1a07523, roadmap only. GitHub reports push/admin. Pages settings still to verify. No changes to old origin.

- tools/time-atlas/{engine,preferences,planner,meeting,clock-change,astronomy,sky}.js → src/domain, cities/zones/zone-art → src/data. app.js → composition, state, UI and interaction services. assets/site.js → theme and locale. pwa.js → services. sw.js → worker.
- index.html retains bilingual controls by ID. style.css and assets/site.css → local styles. manifest, icons, fonts and notices, vendor and art → public. scripts/timeatlas-release.cjs → release/verify. Font tooling → scripts. Tests → unit, fixtures and browser. README, ASTRONOMY and PERFORMANCE → project root.
- https://doc-weave-kit.github.io/tools/time-atlas/ → https://everyday-kit.github.io/TimeAtlas/ with ?view=standalone and atlas JSON for group, fixed instant or meeting. Storage dwk-time-atlas-v1, -recent-cities, -location-anchor-* and dwk-lang/theme. Schema 2 exports groups. Default browser home plus New York, London, Sydney, Tokyo, Hong Kong deduplicated, 24 h, 30 min, DST, compact, modern, solar on, phase off.
- Legacy node --test tests/*.test.cjs reports stale CSS inventory, projection bounds and missing defaults in snapshot/reset expectations. Keep reference tolerances and verify independently.

Next • Phase A. No distribution or cutover at this checkpoint.

## A • domain

src/domain, src/data, strict browser and worker configs, Vite, pinned npm dependencies and tests/unit. npm run check passed, npm test 7/7. Catalog 112/25/105, six bundles. Snapshot tests now include the v88 homeMode and showPhase defaults in old records and reset data. Captured desktop Chromium and mobile WebKit screenshots for light/English/live and dark/Chinese/12h/fixed, playback, sky dialog and repeated locale switches. Legacy bench.py old 2 underway. Next • UI, then astronomical layer. No Pages workflow yet.

## B • UI (90)

src/state/session, src/ui, styles, template, icons and fonts. Built with vite build and ran python tests/browser/interaction.py against /TimeAtlas/ with Chromium 158 and WebKit 26.5. Passed defaults, dialog focus and lock, language/theme, compact playback, meeting preview and search, keyboard sorting. Legacy bench.py finished two runs per configuration. Artwork hooks are inactive at this checkpoint, so visual comparison is deferred to C. No deployment.

## C • sky and standalone entry (91)

Owner clarification supersedes the dual-mode layout in the roadmap. Root /TimeAtlas/ is always the app. No site header, back link or view parameter. Language and theme are in the title row. Launch and tool-only share use ./ and group or fixed shares use ?atlas=.

src/data/artwork and zone-art, domain/astronomy and sky, ui/sky, original local assets and fixtures. sha256sum -c tests/fixtures/legacy.sha256 verified 20 files. npm run check, npm test (19/19), vite build. The formula y=40−27 sin(max(0,h)) gives [13,40], correcting the stale [15,55] assertion. Independent event errors ≤0.45 s, position ≤0.00262°. Browser screenshots matched corresponding standalone baseline, dynamic chart and language switches rendered. Production checks for bundled zone geometry replace the old script-order test. Next • offline build and upgrade tests.

## D • offline and release (92)

Typed worker and registration, version from first-parent Git history, scripts/release.mjs, verify.mjs, font subsetting, tests/browser, CI. The worker URL stays stable for browser update discovery. Its bytes, embedded release and complete asset inventory change with every release. All 22 bodies including HTML use versioned cache keys. npm run check, npm run build twice and sha256sum --check on both outputs. At this checkpoint 776793 raw bytes excluding worker. Python Playwright interaction, ui and acceptance passed. Recovery checks both engines. Tested failed preparation, 112 cities offline, groups, corrupted/evicted data, failed upgrade, full verified re-download and explicit activation. No cutover. Next • extended browser matrix, measurements, production workflow and live audit.

## E1 • harden recovery and broaden acceptance

The first remote run at 222a2b3 passed check, tests, inventory, interaction and offline sharing. Its recovery test reported 20/22 after reconnect. Queue another repair after a failed in-flight scan and retry incomplete caches sooner. Local solar.py passed both engines for 320/390/720/1280 layouts, locale/theme identity, DST fold, cursor, pointer cancellation and locked shares. Added deterministic playback coverage, isolated city and share views, and abortable listeners. Next • rerun all CI checks before publishing.

## E2 • Pages gate

Remote CI [52605123142](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/52605123142) passed at 8561544, including the previous 20/22 failure case. Local python tests/browser/migration.py . ../old exported a real v88 schema-2 file on a separate origin, rejected invalid schema, then imported and exported identical data. Browser cache hashes, scope, full cache deletion, offline navigation and shared URL reload passed. Deferred offscreen preview work and preloaded default fonts for the next build. Added explicit publication and live audit using the exact artifact. Owner instruction keeps the new app standalone in all contexts. Legacy origin unchanged. Next • verify release workflow and document final measurements.
