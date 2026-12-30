# TimeAtlas duration and civil time
Baseline main da72f003eb6ba8e1abef3315b95ab0cf0b465e50 (261231-138), previous TODO/PROGRESS retired. Local branch duration. See TODO-DURATION.md for acceptance. Baseline npm run build passed (entry gzip 76,638 B). Version from first-parent count + release.mjs full cache.
P0 in progress. P1–P9 pending in order. Next: fix relative step and shared format. No blockers.

P0 • elapsed.ts, ruler, time-display, typography and tests. Reproduced by the old floor(wall/step)+1 calculation (23:43 → 00:00). Relative arrows now take one instant plus elapsed minutes. Absolute snapping unchanged. Zero minute remainder still omitted except standalone zero and itineraries. Run npm run check, npm test, npm run build per stage. Next P1.

P0 passed check, 44 tests, build 139 (2f3df5f). P1 • card-swipe, card-grid, card-interactions, profiles, application, CSS and footer. Sort-only pointer handling now also starts on a 420ms hold. Details order is a Save/Cancel draft. npm run check/build and Chromium card_interactions.py + additional swipe-to-bottom, reload, hold/cancel/commit passed. Recovery branch duration-261231. Next P2.

P1 build 140 (ce1ce4c). P2 • card-color, sky, astronomy, profiles, solar-cards, application. Reused OKLab conversion, cached nautical crossings separately, used adjacent civil days and estimated clocks. Sampled white contrast at 1440 positions, short day/night and fixed offset tests passed. Next P3.

P2 build 141 (c800f13). P3 • scripts/civil.py, civil.json, civil.ts, GEOGRAPHY and tests. Pinned public-domain 2026f compressed into 85 sequences, 26,750 B raw. Explicit transitions and future POSIX tail, alias resolution, gap/fold and DST metadata. Device Intl remains separate on the original screens. check passed, verified transitions including Casablanca's third (non-seasonal) 2026 change. Next P4.

P3 build 142 (d764b31). P4 • domain/duration and unit tests. Minute precision, absolute versus elapsed inputs, union-based idle, unchanged pair categories, device offset-only fallback outside published years. Route, propagation, fold, overlap, negative/zero and idle tests passed. Next P5.

P4 build 143 (08d388c). P5 • calculator, elements, dialog template, application, picker adapters, styles. Shared city/date dialogs with isolated callbacks. Narrow Chromium verified both modes, linked +2h, add/reorder/remove, change city, edit time. check/build passed, entry 78,760 B gzip. Next P6.

P5 build 144 (a0932ad). P6 • itinerary, state/duration, calculator, elements, README, Vite and performance gates. Isolated v1 storage and 512 KiB / 200 point text import. Added separate IANA offline budget (26.7 kB, 8.23 kB gzip) with no entry dependency. check, itinerary tests and build passed. Chromium offline first use after cache preparation, relative and independent edits, invalid chronology blocking export, copy/download, malformed input, file preview/cancel, paste/confirm, reload and Chinese export passed. Next P7.

P6 build 145 (3b97e6f). P7 • daylight, daylight-panel, zone-layer, clock-map and daylight.css. Reused existing canvas paths, retained bitmap cache, pinned rules loaded on demand. UTC years and per-zone events avoid regional timing assumptions. npm run check/build and Chromium offline map switch, London details, calendar group filter and jump to event passed. Next P8.

P7 build 146 (9dc6023). P8 • domain/forecast, clock-labels, clock-map, forecast UI, meeting, profiles, application and daylight.css. UTC year for aligned charts/calendar, exact transition union and per-zone deduplication, folded .ics lines and per-meeting warnings. check/build, forecast unit tests and offline Chromium verified five default group rows, .ics download, City Details chart and meeting warning. Next P9 final focused release checks.

P8 build 147 (d7e250b). P9 • Hardened edge dates, catalog ambiguity, chart selection and mobile hit areas. npm run check, npm test (52 passed), npm run build (36 versioned resources), tests/browser/interaction.py in quick mode, tests/browser/duration.py offline and CDP touch drag passed in Chromium. Entry gzip 79,278 B vs 76,638 B baseline. No open implementation blockers. Next: verify Pages action and live entries, then retire this log and the backlog.
