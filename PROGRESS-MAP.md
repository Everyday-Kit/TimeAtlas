# World map viewport verification · 31 Dec 2026

Measured production builds 261231-231 and 261231-235 before this documentation commit. The build advances the version with each first-parent commit. Hashes and compressed lengths can vary slightly.

## Visual checks

[Zoom comparison](docs/map-zoom.webp) shows 1×, 2×, 4× and 8× left to right. Rows are desktop before and after, then mobile before and after. Map center 0°, 0°, 21 June 2026 at 12:00 UTC. The overview is reduced. These 8× crops preserve native pixels, with desktop above mobile and the new renderer on the right.

![Gulf of Guinea coast and equator at maximum zoom](docs/map-edge.webp)

The old raster thresholded edge coverage, then magnified the result. A viewport redraw removed the steps, but the 110m outline still omitted São Tomé and Bioko. The 50m source now retains them. At 814 CSS pixels and 8×, 0.035° simplification represents 0.63 px before rounding. One local shape set suffices. No progressive detail downloads, external tiles or new runtime dependencies. See [geometry](GEOGRAPHY.md) and [solar thresholds](ASTRONOMY.md).

## Timing and memory

Headless Chromium 158 on shared Linux, desktop 1280×844 and touch emulation 390×844. Alternate left and right arrow events once per animation frame at 8×, discard 5 warmups and measure 50 frames. Callback times bracket the scheduled draw and exclude compositor work. The old pan just submitted a bitmap blit. The new pan renders physical samples and restores full density after motion. Rates vary by host load. Another run gave 51–54 fps. The uncapped intermediate 2 DPR desktop run fell to 23 fps.

| CSS width / DPR | Resting backing before → after | Canvas MiB before → after | Median / p95 ms before → after | Frames/s before → after |
|---|---|---|---|---|
|814 / 1|814×407 → 814×407|2.53 → 1.26|0.2 / 1.2 → 4.3 / 11.3|60 → 60|
|340 / 3|1020×510 → 1020×510|3.97 → 1.98|0.2 / 4.3 → 10.1 / 26.5|51.7 → 54.5|
|814 / 2|1440×720 → 1628×814|7.91 → 5.06|0.2 / 0.5 → 8.1 / 23.7|60 → 55.6|

Canvas estimates count two old daylight surfaces and one new surface at four bytes per pixel. Both implementations also hold five JS bytes per pixel for image and mask. At rest the new 2 DPR case uses about 11.4 MiB together at any zoom. Browser overhead and paths are additional. The old zone bitmap alone could take 15.82 MiB.

| Transfer or inventory | Before raw / gzip bytes | After raw / gzip bytes |
|---|---:|---:|
| Entry JS |178070 / 67862|178596 / 68134|
| Initial HTML, JS, CSS and two fonts |413649 / 213701|414175 / 213986|
| Background inventory |1925816 / 904111 (70 files)|1930599 / 932003 (71 files)|

Initial transfer uses the gzip test server. An east.json request also started before the first two frames in one run per build, bringing those totals to 220257 and 220542 compressed bytes. The release script measures entry and inventory. Original budgets remain in place.

## Coverage and limitations

Type checks, 69 unit tests, production build and versioned asset verification passed. Chromium daylight and viewport tests covered first offline use, all bands, unchanged coverage during option changes, wheel anchor, simulated pinch, pan, reset, marker clicks, playback, resize, hiding, reopening, languages and theme. Tested 320, 390 and 430 px English layout. Chromium and mobile-emulated Linux WebKit 26.5 passed offline zone selection and switching. No native Safari or physical phone measurements. The DPR test changes window height by 1 px to signal a display transfer while the map CSS box stays fixed. CDP can silently change an emulated DPR without emitting a browser event. Such changes are picked up on the next scheduled map frame.
