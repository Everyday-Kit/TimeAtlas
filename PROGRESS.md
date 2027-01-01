# Astronomy visualization recovery
Baseline 260c312, full first-parent history, release 270101-293. Work locally in order and publish the verified commit chain atomically. Run npm ci, npm run check, npm test, npm run build, sh scripts/regression.sh --built. Preserve other tracking files.
P0 measuring before application changes. Entry 187660/71337, inventory 78 resources 1880701/934329 raw/gzip. Test Chromium via tests/browser/path_bench.py . on each build.

P0 baseline: 960×480 at 1×, centered 2024-04-08, five Node runs median 82171 observer calls, raster 163.92 ms, axis 2.43 ms. Browser 390 DPR3 showed one revision in 36 ticks despite 16.7 ms median RAF. Keep the validated renderer for final pixels. Project the axis once per worker, preview only from immutable raster, redraw all overlays. Type checks, six eclipse/path tests and production verification passed. Fixed an existing browser check to accept CSS flex blockification of centered inline-grid buttons.
