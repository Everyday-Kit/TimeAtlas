# TimeAtlas • Daylight and architecture

Baseline [261230-108](https://github.com/Everyday-Kit/TimeAtlas/tree/988ba23). [Progress and restart instructions](PROGRESS.md). The [earlier migration checklist](TimeAtlas-rewrite-todo.md) is historical. Work only on the current standalone app.

## 1. Shared time and rendering
- [x] Centralize live, fixed, drag preview, playback and range limits in a time controller. Preserve locked shares and both play controls.
- [x] Subscribe to state changes and coalesce visual work. Share the existing ephemeris and bounded caches across sky and map.
- [x] Verify civil time, playback, pause/resume, application smoke and release hashes.

## 2. World daylight
- [ ] Lazy bilingual map with local land geometry, daylight, geometric terminator, graduated twilight and subsolar point.
- [ ] Geographic group markers, accessible selection, local date, time and solar detail. No inferred coordinates for abstract clocks.
- [ ] Follow the ruler, Now and playback. Stop map rendering while closed or hidden. Cache all chunks for offline use.
- [ ] Verify solstices, equinoxes, polar and date-line cases, mobile layout, interaction and first offline opening.

## 3. Maintainability and regression
- [ ] Extract meeting chart, settings, groups and backup management from application code.
- [ ] Defer PNG and QR generation until requested. Preserve offline sharing.
- [ ] Record reproducible performance baselines and add automated regression checks.
- [ ] Verify production release and document architecture, attribution, limitations and recovery.
