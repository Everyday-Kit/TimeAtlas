# Astronomy checkpoints

Base main 3385500 (270101-269). Recover by fetching main and the last astronomy commit, reviewing ASTRONOMY-TODO.md and rerunning npm ci, npm run check, npm test, npm run build and tests/browser/events.py against dist. Keep release on main until integration passes. Do not replace unrelated changes.

P0 in progress. Inspected existing annual worker, requests, shared dialogs, tabs, dropdowns, civil formats, Viewport, coastline renderer and versioned manifest. Reuse AE 2.1.19 MIT, Natural Earth coast and reference cities. No new startup data. Baseline verified 68 resources 1803227/916504 raw/gzip, entry 186725/71093. Stage commits advance the first-parent counter. Next: worker and panel, then fixtures.

Acceptance limits set before implementing predictions (sample comparisons, not error guarantees). Phase/season 180 s, opposition/elongation/minimum separation 30 min and 0.05°. Eclipses: type must match, greatest 120 s, contacts 180 s, local crossing 120 s, lunar boundary 0.1° before rasterization. Solar geometry: require independent centerline within 5 km and edges within 10 km including transitions and polar sites. No local centrality assertion for grazing contacts within model uncertainty. Independent Swiss Ephemeris/Moshier checks run separately from the application. AE global solar search has a single greatest point, no path polygons or hybrid kind.

P0 verified. npm run check, 79 unit tests, production hash/build and Chromium tests/browser/events.py passed in both languages at 320/1280, first open offline, Escape/reopen and city/year changes. Initial five responses 423450/217309 bytes, median cold clock 577 ms (3 runs). Stage entry 187647/71327, offline 1811906/920705. Global year computation with observer key and six-entry request LRU, filtered locally without refetch. Next P1.

P0 GitHub eeff59b. P1 implementation uses a 360000 km geocentric cutoff at full phase, geocentric quarters and the existing Seasons API. Independent Moshier five-year maximum errors 80.228 s phase, 125.621 s seasons.
P1 verified: npm run check, 80 tests, build and offline events browser passed. 1813625/921660 bytes. Next lunar contacts, horizon and map.
