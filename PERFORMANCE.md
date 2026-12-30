# Performance checks

Compare [261230-108](https://github.com/Everyday-Kit/TimeAtlas/tree/988ba23) with the production build for checkpoint 3. Both builds use the same dependency lockfile. Byte counts below are measured on the local build before the release number advances. The version stamp can change gzip lengths slightly.

| Metric | 108 | Checkpoint 3 |
| --- | ---: | ---: |
| Entry JS, bytes | 214,628 | 199,375 |
| Entry JS, gzip bytes | 83,212 | 77,667 |
| HTML + entry JS + CSS, gzip bytes | 108,663 | 104,173 |
| Offline cache, raw bytes excluding worker | 830,733 | 905,770 |
| Offline resources | 22 | 25 |
| First clock, median ms | 619.5 | 549 |
| Offline ready, median ms | 1,594 | 1,675.5 |

The three-file subtotal excludes fonts, artwork and background requests. gzip uses Node's default settings, independent of CDN transport. Optional JS includes the map and local coastline (about 27 kB gzip) and PNG/QR export (8 kB gzip). The application executes those modules on demand. Initial offline preparation fetches the full set in the background. A version change still refreshes every resource, including optional ones. The extra offline storage is about 75 kB.

The startup test uses Chromium 158, six clocks, fresh contexts and six alternating trials per build. The local server adds 55 ms plus compressed bytes divided by 420,000 bytes/s per request. It permits concurrent transfers. First clock measures two animation frames after the first time text appears. Offline ready uses the service worker status. Machine load affects timing, and these measurements do not predict iPhone performance.

## Card editing

Each measurement forces layout after the save action. The comparison alternates two runs per build, discards a warm-up and takes the median over six saves per case. These are synchronous times. The test also prints elapsed time through two frames.

| Clocks | Action | 108 ms | Checkpoint 3 ms | Original skylines retained |
| ---: | --- | ---: | ---: | ---: |
| 6 | Edit profile | 19.6 | 8.5 | 6 |
| 6 | Add city | 18.7 | 14.3 | 6 |
| 32 | Edit profile | 63.0 | 25.7 | 32 |
| 32 | Add city | 87.1 | 29.9 | 32 |

An earlier trial before deferring offscreen layout showed a slowdown for large groups. Rows past the first eight now allow browsers to skip offscreen work. Sorting always enables full measurement. Wall times varied considerably between runs. For six clocks the two-frame times actually increased in the comparison (77 to 108 ms for editing and 99 to 125 ms for adding). Use repeated device tests before drawing conclusions about animation smoothness.

## Reproduce

Build both revisions from full clones using npm ci and npm run build. Install Playwright as described in README. Run the following from the newer clone with the previous distribution in a sibling directory.

```sh
python tests/browser/startup.py . ../reference108/dist
python tests/browser/card_bench.py . ../reference108/dist
python tests/browser/daylight.py .
python tests/browser/distribution.py .
```

The initial budgets in scripts/performance.mjs cap entry JS at 210,000 bytes raw and 82,000 bytes gzip, with a 1,000,000 byte offline package. Every build checks the two deferred module boundaries. Full validation checks card reuse, scrolling and sorting, plus offline first use. Timing is diagnostic and has no hard threshold.
