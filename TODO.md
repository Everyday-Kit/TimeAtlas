# TimeAtlas • Daylight and architecture

Baseline [261230-108](https://github.com/Everyday-Kit/TimeAtlas/tree/988ba23). [Progress and restart instructions](PROGRESS.md). The [earlier migration checklist](TimeAtlas-rewrite-todo.md) is historical. Work only on the current standalone app.

## 1. Shared time and rendering
- [x] Centralize live, fixed, drag preview, playback and range limits in a time controller. Preserve locked shares and both play controls.
- [x] Subscribe to state changes and coalesce visual work. Share the existing ephemeris and bounded caches across sky and map.
- [x] Verify civil time, playback, pause/resume, application smoke and release hashes.

## 2. World daylight
- [x] Lazy bilingual map with local land geometry, daylight, geometric terminator, graduated twilight and subsolar point.
- [x] Geographic group markers, accessible selection, local date, time and solar detail. No inferred coordinates for abstract clocks.
- [x] Follow the ruler, Now and playback. Stop map rendering while closed or hidden. Cache all chunks for offline use.
- [x] Verify solstices, equinoxes, polar and date-line cases, mobile layout, interaction and first offline opening.

## 3. Maintainability and regression
- [x] Extract meeting chart, settings, groups and backup management from application code.
- [x] Defer PNG and QR generation until requested. Preserve offline sharing.
- [x] Record reproducible performance baselines and add automated regression checks.
- [x] Verify production release and document architecture, attribution, limitations and recovery.

## 4. P1 follow-up from 261230-112
- [x] Extract card gestures, date picker and time display.
- [x] Separate the sky renderer, Sun & Moon dialog and altitude chart.
- [x] Centralize runtime changes and expose a read-only session to UI modules.
- [x] Split the application stylesheet without changing the cascade.
- [x] Check production builds, state invariants and Chromium interactions.
- [ ] Remove the completed checklists and progress log.
