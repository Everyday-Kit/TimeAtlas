# TimeAtlas — Astronomy Development TODO

## Scope and execution

Implement P0–P5 in order in one Work task, without waiting for user approval at each stage. Follow [AGENTS.md](AGENTS.md), [ASTRONOMY.md](ASTRONOMY.md), and the latest main branch. This is an independent astronomy feature plan; do not add a fourth tab to World Maps or disturb unrelated holiday/map tasks.

- [ ] Before changing code, inspect the latest implementation, existing astronomy-engine 2.1.19 APIs, astronomy services, worker protocol, map renderer, shared UI, tests and release rules. Establish performance baselines and identify already completed work. Do not duplicate existing features.
- [ ] Create PROGRESS-ASTRONOMY.md before implementation. Record the current stage, completed checklist items, decisions, reference datasets and licenses, test commands/results, performance measurements, commit SHAs, blockers, next action and recovery instructions. Resume from the latest main and progress file; never overwrite unrelated or newer work.
- [ ] Complete focused verification and a coherent commit after each stage. Continue automatically when its acceptance criteria pass. If a feature cannot meet its scientific or engineering criteria, retain the specific unchecked task and reason, disable/unship the unverified feature, and continue independent work. Never substitute plausible-looking visual output for numerical validation.
- [ ] Follow AGENTS.md for application-code/data release versioning and full-resource Service Worker updates. Intermediate stages must remain buildable and safe if deployed by CI; keep incomplete features inaccessible. Complete integrated verification before the final release. Documentation-only changes need no application version bump.

## P0 — Architecture and standalone Astronomy panel

- [ ] Add an independent bilingual Astronomy (天文) panel with an accessible toolbar entry consistent with existing icons and dialog controls. Reuse shared components, tokens, loading states, date/time formatting, custom selects, fixed footer/scrolling-body layout and responsive patterns. Do not crowd the city cards with event lists; leave existing Sun & Moon and World Maps functions intact.
- [ ] Provide an Events view (upcoming events and year browsing), Calendar view (chronological monthly/yearly grouping; reuse existing controls rather than building a new calendar engine), and Visibility view (event-specific local circumstances and maps as supported). Use selected city, selected year and the application's selected instant consistently. Default to Home City and the selected instant's local year. Make filters, time zone and reference instant clear; allow switching cities without resetting unrelated settings. On event details provide an explicit Use Time action when appropriate, preserving locked-share rules.
- [ ] Define a typed event model with stable IDs, type/subtype, UTC epoch-millisecond instants, optional start/peak/end/contact times, source/model version, coverage, uncertainty/precision and separately computed local circumstances. Distinguish missing, unsupported, not visible and not applicable. Use actual geographic city coordinates and civil IANA time-zone rules, not a fabricated point for fixed-offset/regional clocks.
- [ ] Reuse the bundled Astronomy Engine and existing request/cache infrastructure. Add lazy event calculation and a versioned worker or extend the existing worker coherently. Deduplicate requests, key caches by relevant model/data versions, year and observer as needed, cancel stale work on city/year/filter changes or close, bound memory and provide a safe fallback that cannot freeze the UI. Keep observer-specific data local.
- [ ] Preserve existing supported local dates (1900–2100) where validated; declare narrower coverage explicitly for any event or reference-data-dependent feature. Correctly handle UTC/local-year boundaries, leap days, DST, skipped/repeated dates and the date line. Do not extrapolate beyond validated coverage without labeling it.
- [ ] Do not load event computation, heavy catalogs or maps into the initial critical path. Cache all supported deferred resources in the background after the clock is interactive, and ensure first opening of an unvisited astronomy view works offline once background caching completes.

**Acceptance:** type checks, unit/build and relevant browser smoke tests pass; existing clocks/cards/maps remain unchanged; bilingual narrow/desktop layouts and loading/cancellation are functional; offline first-use succeeds after caching; record startup and resource baseline comparisons.

## P1 — Fundamental astronomical events

- [ ] Predict the four principal lunar phases (New Moon, First Quarter, Full Moon, Last Quarter). List chronological occurrences and next events relative to the selected instant. Distinguish exact phase instants from the currently displayed phase/illumination.
- [ ] Expose the March/September equinoxes and June/December solstices using the existing seasonal calculations; label local spring/autumn/summer/winter appropriately for hemisphere or use unambiguous global month names. Handle equatorial/no-coordinate cases without misleading seasonal labels.
- [ ] Add Supermoon (full-moon events) only with a documented, reproducible distance-based convention, including the threshold and its rationale, lunar distance and explanatory text. Clearly label it as a conventional definition, not an official astronomical category. Do not imply an exact universal definition or guaranteed visibly larger Moon.
- [ ] Provide event detail, local date/time, UTC when useful, relative time and event filtering. Reuse existing date/time formatters; distinguish global instant from local calendar date.
- [ ] Compare event times against independent published almanacs or independently generated ephemeris fixtures, not only another call into the same library. Include multiple years, boundary instants and both hemispheres. Record accuracy limits; do not display more precision than justified.

**Acceptance:** reproducible independent reference comparisons meet documented tolerances, with correct local dates, ordering, next-event behavior and offline support.

## P2 — Lunar eclipses and global visibility

- [ ] Predict penumbral, partial and total lunar eclipses, global greatest eclipse and available phase contacts (P1/P4, U1/U4, U2/U3 as applicable), magnitudes where valid, durations and event-specific details. Do not manufacture absent contacts.
- [ ] Determine local observability using the Moon's topocentric horizon crossings throughout each eclipse interval, including moonrise/moonset during the event, partial visibility and visibility at greatest eclipse. Distinguish geometric/apparent horizon conventions and theoretical visibility from actual weather, elevation and terrain.
- [ ] Add an event-specific global lunar eclipse visibility map. Reuse the existing projection, coastline, viewport rendering, zoom/pan and marker infrastructure. Represent full/partial/no visibility using a clearly defined legend; provide visibility at relevant contacts or a selected instant where useful. Do not equate a single instant's visible hemisphere with visibility throughout the entire eclipse.
- [ ] Handle poles, antimeridian, grazing events, clipping, map boundaries, light/dark themes and selected-city markers; use stable rendering during time changes.
- [ ] Independently validate global eclipse type/contact times and local visibility against authoritative reference data (e.g. NASA/GSFC eclipse catalogs, published circumstances or independent ephemeris computation). Include total, partial, penumbral, moonrise/set and boundary cases. Establish numerical tolerances before final implementation; quantify time and boundary errors and record reference provenance.

**Acceptance:** reference checks pass for event times and visibility classifications/boundaries; maps are scientifically defensible, responsive and fully available offline after caching.

## P3 — Solar eclipses and global paths

- [ ] Predict partial, total, annular and hybrid solar eclipses globally. Distinguish global greatest eclipse from a given observer's greatest eclipse. Include available local contacts C1–C4, local subtype, duration, altitude and correctly defined magnitude/obscuration when supported. Distinguish eclipse geometry from above-horizon observability.
- [ ] Implement local eclipse circumstances for selected geographic cities, including no eclipse, sunrise/sunset interruption, locations close to central/partial boundaries and hybrid transitions. Add eye-safety guidance for solar eclipse observation; do not suggest unprotected viewing outside verified totality.
- [ ] Investigate an accurate global eclipse path solution before implementation. Prefer proven licensed algorithms or compact validated offline reference geometry/Besselian elements when suitable; inspect actual Astronomy Engine capabilities instead of assuming its global eclipse search yields path polygons. Choose the smallest defensible solution, record model, data provenance, coverage, licensing and tradeoffs.
- [ ] Render validated central line, total/annular/hybrid central path where applicable and partial visibility boundaries with unambiguous legends. Represent hybrid transitions, daylight clipping, polar/antimeridian cases and projection discontinuities. Never draw an approximate decorative path as an exact umbral/antumbral boundary. Reuse viewport-level map rendering and shared map controls rather than introducing a second map engine.
- [ ] Validate against independent authoritative reference catalogs and path coordinates (e.g. NASA/GSFC or published eclipse path tables). Include central and boundary sites, partial-only events, total/annular/hybrid cases, high latitudes and antimeridian cases where available. Set explicit numerical acceptance criteria for contact-time, central-line, path-edge and local classification errors before implementation; record achieved errors in seconds and kilometers, supported range and limitations. Do not use the same engine to generate both implementation and purported independent truth.
- [ ] If reliable path geometry cannot be implemented or licensed within scope, ship only independently validated event prediction/local circumstances and keep the global path task open. Hide unsupported or unverified geometry and explicitly explain the limitation; do not silently substitute an illustrative path.

**Acceptance:** locally exposed results pass independent checks, and any published global path meets documented numerical criteria; no unverified geometry is released. Offline calculations/data and map interaction are verified.

## P4 — Additional high-value events

- [ ] Add planetary opposition for applicable outer planets, greatest eastern/western elongation for Mercury and Venus, and selected useful conjunctions (explicitly define bodies, geocentric angular criterion, event selection and any separation threshold). Reuse supported ephemeris searches and provide event-specific local altitude/twilight context; conjunction alone does not imply naked-eye visibility.
- [ ] Add a compact, licensed catalog of major recurring meteor showers (e.g. Quadrantids, Perseids, Geminids) with source/version, nominal activity windows and typical peak information. Clearly identify modeled/typical rather than exact annual predictions, and avoid guaranteed meteor counts or exact peak times unsupported by the data.
- [ ] Estimate local meteor-shower observing conditions using darkness, lunar illumination/altitude and radiant altitude when reliable data are available; label assumptions and unknowns. Do not predict weather, light pollution, individual meteors or exact hourly counts offline. Avoid inventing a numerical score without a defensible definition.
- [ ] Validate representative planetary events against independent almanacs and review meteor catalog fields against authoritative sources (e.g. International Meteor Organization). Show model/data coverage and limitations. Keep datasets small, locally bundled and versioned; no runtime network dependency.

**Acceptance:** event definitions, reference comparisons, local observing context, filters and offline use pass tests; unsupported precision is never implied.

## P5 — Integration, performance, verification and release

- [ ] Run full type checks, unit tests, production build, existing astronomical regression fixtures, new independent event/map regressions and relevant integration/browser checks. Cover bilingual UI, 12/24-hour formats, themes, narrow screens (320–430 px), desktop, keyboard/accessibility, city and year switching, rapid scrubbing, loading, error/empty states, locked shares, reopening dialogs and cancellation. Verify existing city cards, Sun & Moon, world map, holidays, meeting and time calculator regressions as relevant.
- [ ] Verify first-use offline after background precaching in a fresh browser profile, previously cached upgrade, offline reopening, worker assets and complete service-worker inventory; test that no feature requires a network request at runtime. Check privacy: no exact observer location or private data is sent externally.
- [ ] Compare before/after startup JS and initial transfer, first-interactive performance, raw/gzip offline package size, worker latency, cache/memory behavior and event-map pan/zoom responsiveness. Respect measured budgets; document and justify any changes, no arbitrary budget inflation.
- [ ] Update ASTRONOMY.md with algorithms, definitions, models and data versions, licenses, supported ranges, independent references, numerical error measurements, limitations, offline/caching architecture and reproducible tests. Update README and other documentation only where necessary.
- [ ] Apply the existing application version/hash and full-resource cache update mechanism to the final verified release; verify GitHub Pages deployment and live resource versions when available. Record actual checks and distinguish automated/headless coverage from untested physical devices; preserve any remaining device checks as explicit tasks.
- [ ] Summarize completed features, outstanding issues, tests, reference errors, performance deltas and deployment status. Remove verified completed TODO entries and temporary progress content only after verification. If unresolved tasks remain, preserve their specific reasons, recovery instructions and evidence in ASTRONOMY-TODO.md / PROGRESS-ASTRONOMY.md. If all work is complete, clean up the temporary files according to repository conventions.

## Explicit non-goals

No interactive star atlas, 3D solar-system simulator, satellite/ISS passes, comet forecasting, lunar occultation catalog, Mercury/Venus transit catalog, exact meteor-shower peak or individual meteor prediction, lunar calendar, or a new general-purpose map engine. No unrelated UI/architecture rewrite. No mandatory online astronomy API or telemetry.

## Final release gate

Scientific accuracy, transparent limits and offline/first-paint behavior take precedence over completeness. An unvalidated feature is not complete; an unavailable test is not a passed test. Do not pause for routine stage-by-stage user approval. Present the integrated result for final user experience acceptance, with any genuine blockers and limitations clearly identified.
