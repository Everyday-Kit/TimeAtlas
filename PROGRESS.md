# Astronomy visualization recovery
Baseline 260c312, full first-parent history, release 270101-293. Work locally in order and publish the verified commit chain atomically. Run npm ci, npm run check, npm test, npm run build, sh scripts/regression.sh --built. Preserve other tracking files.
P0 measuring before application changes. Entry 187660/71337, inventory 78 resources 1880701/934329 raw/gzip. Test Chromium via tests/browser/path_bench.py . on each build.

P0 baseline: 960×480 at 1×, centered 2024-04-08, five Node runs median 82171 observer calls, raster 163.92 ms, axis 2.43 ms. Browser 390 DPR3 showed one revision in 36 ticks despite 16.7 ms median RAF. Keep the validated renderer for final pixels. Project the axis once per worker, preview only from immutable raster, redraw all overlays. Type checks, six eclipse/path tests and production verification passed. Fixed an existing browser check to accept CSS flex blockification of centered inline-grid buttons.

P1: geographic preview cells, canonical wrapped keys, 1/2 MiB LRU, full-density original viewport refinement after 140 ms. One map owns its worker. Exact results stay independent of tiles. Compared 16 final raster hashes against 260c312 with nine pre-existing adaptive differences across 48,656 direct pixel probes. Five focused tests, type checks, production build and P0 offline events passed. Browser matrix ongoing.

P2: UTC series isolated to one cancellable view, sharing sample/spans, polar, chartInput and a private time controller. No device series persistence. Eleven focused cases passed (Moshier, DE421, DST fold, polar, observation windows), type/build passed. Browser checks include 320px offline charts, independent preview and Escape.
