# TimeAtlas performance and release gates

## Deferred resources and card cost

Use the final release output for byte gates. The startup set stays at the document, two fonts, entry CSS and one entry script on an ordinary six-clock launch. Keep card-back rendering, its CSS, listed-holiday search and backup UI off this path. Precache them in the complete versioned worker inventory after interaction is available. Check browser demand separately from worker traffic. Keep backup controls disabled until handlers are bound and allow another open to retry.

The [graph verifier](scripts/resource-graph.mjs) roots generated JS and CSS in the released HTML. Follow static imports, re-exports, literal dynamic imports, supported Vite URL expressions and worker launches. Parse once and promote a lazy node at most once if also reached statically. Require the current version and inventory membership at each edge. Reject unresolved edges, unreachable bundles and eager card-back or backup paths. A preload table or a filename in a string cannot establish reachability.

Stamp CSS URLs in the emitting module at release time. Pass the resulting URL unchanged to toolStyle. Keep worker launch suffixes, stylesheet dependencies, manifest hashes, baseline hashes and budget checks independent. Extend [fixtures](tests/unit/resource-graph.test.mjs) when emitted syntax changes. Verify a downloaded Pages artifact from the exact deployment commit with full history and npm ci. Compare the worker and every deployed response with that inventory and exercise the first offline turn.

See [flip acceptance](FLIP-REPORT.md) for release sizes, browser timings and remaining margins.

## City catalogue release 270102-359

[Full measurements and methodology](CITY-REPORT.md#performance-and-offline-inventory). Five normal startup files total 419,716 raw and 217,530 gzip bytes, down 1,351 and 490 bytes. The JS entry alone is 190,093 / 72,562. Its gate is now 191,761 / 72,940. The two country tables, shared artwork and notice have their own 320,000 / 120,000 allowance. The QR codec is ordinary deferred code. Neither it nor the share dialog or expanded tables load on a normal first screen. Saved or shared expanded clocks require the relevant country tables for safe restoration.

The 88 offline responses total 2,208,005 raw and 1,054,512 gzip bytes. Across 12 launches per build per profile, median desktop paint changed by +10.5 ms and mobile by −16.5 ms, within observed timing variation. Offline readiness increased by 148–195 ms. On the 390 px profile the initial picker layout took 35.4 ms, the cached expanded catalogue was ready after 131.3 ms and warm input through two frames measured 30.2 ms p95. The full cold index is a separate cost from the first page.


## Project refactoring (1 January 2027, 270101-339)

See the [release report](REFACTOR-REPORT.md) and [paired samples](docs/refactor-measurements.json) for the 74bedd7 to 5e93c14 comparison. Initial CSS fell from 83,106 to 73,344 bytes. Entry JS moved from 191,024 / 72,589 to 190,890 / 72,632 bytes raw / gzip. The offline manifest still contains 83 items, now 1,893,514 bytes in total. All original budgets apply. Observation has only 175 bytes of raw headroom.

Six alternating fresh contexts per build gave median first clock times of 468 and 464 ms. Timing ranges overlap. Playback results at 32 clocks changed direction when the order was reversed. Keep real-device follow-ups open and avoid inferring a speedup from these samples.

## AtlasDialog and DialogManager (1 January 2027)

Compared main d7940ec (270101-318) with the migrated code (270101-325). Bytes below use the production verifier and independent gzip compression per resource. No budget, preload, remote data or service worker policy changed.

| Metric | Before | After |
| --- | ---: | ---: |
| Startup JS, raw / gzip | 187,712 / 71,344 | 191,024 / 72,588 |
| Deferred JS, raw / gzip (34 files) | 342,901 / 154,358 | 341,162 / 154,082 |
| Offline inventory, raw / gzip (83 files) | 1,905,632 / 949,525 | 1,903,762 / 950,068 |

The 210,000 / 82,000 entry limits and the application, geometry and feature gates all passed. Native shell setup stays in the initial bundle. Four templates, chart code, educational content, data and workers remain lazy. Rebuilding a documentation commit stamps a new version, which can slightly change gzip sizes.

Measured on Chromium 158 using tests/browser/startup.py with six clocks and six alternating fresh-context launches per build. Median first clock paint moved from 599.5 to 623.5 ms. Median offline readiness moved from 3,946 to 3,942 ms. The first candidate trace fetched 428,696 raw / 219,145 gzip bytes over five requests by paint, versus 428,519 / 218,230 for the five-request baseline trace. A slower baseline launch included an extra request by paint (448,250 / 224,323 total). Clock paint ranged from 481 to 1,334 ms before and 590 to 704 ms after. These shared-runner samples cannot establish a speed change.

Offline feature_bench.py measured the first Sun & Moon activation at 111.9 ms before and 99.3 ms after. The median of four warm activations moved from 39.45 to 50.3 ms. A follow-up isolated the dialog from annual charts and map interactions. Two offline contexts alternated order across 30 paired warm opens, forcing layout of the Sky Path tab before closing. Median / p95 was 23.6 / 34.9 ms before and 21.65 / 28.4 ms after, so this larger check did not reproduce the slowdown. In two batches of 100 synchronous settings opens (click through first layout) the baseline medians were 14.05 and 15.8 ms, versus 15.45 and 16.65 ms after migration. No hardware performance claim follows from these small, variable samples.

On Chromium 158, after 10 warm-up settings visits, CDP reported 1,764 DOM nodes and 208 JS listeners after garbage collection. Counts were identical after another 100 and 200 open/close cycles. The baseline held at 1,769 nodes and 249 listeners. This bounds the observed growth for that path only. The API suite separately exercises native close, rapid reopen, removal, six nested children, replaced triggers and teardown.

The offline dialog matrix exercises 16 real hosts in English and Chinese, light and dark, at 320, 360, 390, 430, 768 and 1280 CSS px in Chromium and WebKit. It includes a 390px-high viewport and a 320 × 360 nested editor. Chromium uses offline mode. WebKit uses the existing test server's unavailable-origin simulation because Playwright's WebKit offline mode can fail before navigation reaches the worker. Neither measures actual iOS keyboard zoom or Android soft-keyboard resizing.

All 109 unit tests and 32 browser invocations in the regression runner passed across independent runs and focused reruns. Two concurrent WebKit event-view runs hit a local 430-second wrapper limit. The unchanged suite passed separately without that outer limit. The three-level WebKit test initially exposed scroll drift. It now forces drift while the parent is inert and checks the exact restored offset. The corrected matrix passed in both engines.

[Pages run 53103647057](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/53103647057) deployed 270101-325. The worker and all 83 published SHA-256 hashes matched the build. A fresh browser verified real cached bodies, then reopened offline for astronomy, charts, zones, fixed links, QR fragments, image export and reload. Local storage tests also upgraded a real 270101-318 cache and repaired a simulated quota failure.

## 2027-01-01: offline application budget

The user approved 100,000 additional raw bytes for application growth after the compact-control redesign. The failed 270101-305 build measured 1,100,989 application bytes against the 1,100,000-byte limit (989 bytes over). The new raw application ceiling is 1,200,000 bytes; the corresponding application-plus-geography ceiling is 1,530,000 bytes (previously 1,430,000). This is a budget change, not a claim of measured performance improvement. The 840,000-byte independently adjusted gzip ceiling, startup JS ceilings (210,000 raw / 82,000 gzip), and all independent data and deferred-feature limits remain unchanged. Offline completeness and release integrity checks remain mandatory.

## Holiday calendars and deferred tools

Production measurements on Chromium 158, six default clocks in Asia/Shanghai. Three fresh contexts per variant with tests/browser/bench.py, 55 ms plus gzip bytes / 420,000 seconds per request. Cold and warm use the second animation frame after clock text. The network column sums encoded HTTP bodies completed by then, including fonts, excluding headers. Long tasks are observed from navigation through offline readiness. Numbers describe these builds, with small gzip variations expected after release metadata changes.

| Metric | Main 172 | After P2 | Optimized P3 |
|---|---:|---:|---:|
| Entry JS raw / gzip | 207,242 / 79,950 | 196,196 / 76,465 | 176,197 / 67,017 |
| Initial HTML raw | 54,010 | 55,315 | 34,268 |
| Initial CSS raw | 101,828 | 104,985 | 76,168 |
| Initial network bytes (5 requests) | 233,203 | 230,414 | 212,433 |
| Median cold / warm cards (ms) | 578 / 146 | 546 / 168 | 514 / 162 |
| Median offline ready (ms) | 2,395 | 4,638 | 3,012 |
| Median long task count / worst observed (ms) | 3 / 274 | 3 / 207 | 2 / 169 |
| Application raw / gzip | 1,012,339 / 475,675 | 1,031,889 / 484,080 | 1,033,686 / 489,337 |
| Holidays raw / gzip | 0 | 526,111 / 129,855 | 527,920 / 98,627 |
| Offline resources | 40 | 146 | 68 |
| Full inventory raw / summed gzip | 1,372,172 / 789,223 | 1,917,833 / 927,483 | 1,921,439 / 901,512 |
| Cold server requests / gzip including worker and duplicate URLs | 42 / 804,365 | 148 / 947,424 | 70 / 914,752 |

Geometry (320,164 / 297,692), IANA rules (26,710 / 8,230) and region names (12,959 / 7,626) were unchanged. Warm cards used cached responses, with zero or one background worker script request. The cold waterfall is HTML then the two preloaded fonts, entry and stylesheet in parallel. After paint, artwork, ephemeris and calendar index start. Only selected area files are parsed. The worker verifies the entire inventory. Each update still reloads every resource. Offline totals exclude the worker. Wall times are noisy and do not establish a warm-start speedup.

The 600,000 raw / 150,000 gzip holiday gate includes index, names, official replacements and attribution. It allows roughly two extra annual cycles over the original 16-year per-area output. The release packer leaves six common areas separate and batches the rest at roughly 48 KB raw per request. Verification compares shipped records to unbundled inputs. Existing core and accuracy budgets remain in place.

Regional artwork, meeting logic, the city, reset, share and meeting templates and tool styles are deferred. External CSS loads with each tool under the existing content security policy. The shared close icon is created once per control. Essential settings remain available for the dock, appearance and offline status. At P3 the initial stylesheet exceeded the aspirational target by 1,168 bytes. Retaining shared layout and clock rules avoids fragmenting the cascade. The existing two subset fonts account for 122,898 network bytes. Further cuts risk missing characters. City outlines are already compressed and deferred. No geometry, astronomy or civil ranges were reduced.

### Release verification

The [261231-178 deployment](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/52866151133) matched the local worker, directory entry and SHA-256 of all 68 assets (1,921,461 bytes, 901,530 summed gzip). Entry JS reached 176,319 bytes (67,060 gzip), HTML 34,268 and initial CSS 75,917, leaving CSS 917 bytes above the target. The timing table above measures P3, before the final compatibility fixes.

Type checks, 58 unit tests and Chromium smoke checks passed. Offline checks included first use of the city calendar at 320px, annual daylight, maps, duration, meeting filters and share exports. Simulated quota exhaustion prevented a false offline-ready state. A 176 to 178 worker upgrade retained private calendar data. These checks did not include a physical iOS device.

## Sky Path, Annual Daylight and World Map

Paired production builds of [main 261230-116](https://github.com/Everyday-Kit/TimeAtlas/tree/054fd64) and [P4 261230-121](https://github.com/Everyday-Kit/TimeAtlas/tree/18a33dc) with identical dependencies. Development began at 6152efa (115). Main added a standalone SVG during the work. It does not enter the build. Later documentation and validation releases advance the version and change hashes and a few compressed bytes.

| Bytes unless specified | 116 | 121 |
| --- | ---: | ---: |
| Entry JS, raw | 201,345 | 193,882 |
| Entry JS, gzip | 78,427 | 75,435 |
| HTML + entry JS + CSS, gzip | 104,934 | 102,604 |
| Initial requests including Manrope and Inter | 5 | 5 |
| Initial raw | 455,649 | 451,360 |
| Initial gzip | 227,830 | 225,500 |
| Full offline inventory, responses | 25 | 30 |
| Full offline raw | 907,740 | 1,262,881 |
| Full offline gzip | 432,311 | 747,099 |
| First clock median, ms | 583 | 554 |
| Ready for offline median, ms | 1,624 | 2,187 |

Size columns use Node zlib default gzip on each response independently. The inventory excludes sw.js and HTTP headers. Raw body size is distinct from transfer estimates and disk allocation. Python’s test server uses a different gzip implementation. The table uses deterministic Node counts for both builds. The actual transfer depends on the server and browser.

The first five requests are the document, one JS entry, one stylesheet and two local fonts. Only after controls and clocks render does the page enhance the cards with the ephemeris (46,706 gzip bytes) and selected artwork. Worker initialization waits for selected art or 1.5 seconds. The first installation caches the shell, then runs up to three low-priority requests at once, largest raw assets first. Demand requests can jump the queue. The build rejects eager optional modules. The browser tests separately inspect request order, cache hashes and worker creation.

| Deferred resource | 121 gzip bytes | First execution or decoding |
| --- | ---: | --- |
| Sun & Moon dialog | 7,648 | Daily details |
| Annual chart + worker | 6,445 | Annual tab |
| World Map | 28,954 | Open globe |
| Time-zone renderer + land database | 3,395 + 297,692 | Switch to Time Zones |
| PNG/QR export | 8,014 | Image export |

The land database accounts for 94.6% of the extra compressed inventory. [Geography](GEOGRAPHY.md) compares three simplification levels. The smaller candidate had a sampled maximum error of 0.05990° versus 0.03499° for the chosen one. The larger alternative cost nearly 489 kB gzip. The app excluding geometry uses 942,717 raw bytes. The build retains the original 1,000,000-byte raw ceiling for that portion. The whole-package raw ceiling increases to 1,330,000 bytes, including a separate 330,000 raw / 305,000 gzip geometry allowance. The total gzip ceiling is 780,000 bytes. The startup JS limits remain 210,000 raw and 82,000 gzip.

## Test environment and reproduction

Linux x86_64, Node 24.24.0, Python 3.12.16, Playwright 1.62.0, headless Chromium 158.0.8127.0, Shanghai time zone. The startup test uses six clocks and six fresh contexts per build, alternating order. The server delays each response by 55 ms plus its level-6 gzip length divided by 420,000 bytes/s. Concurrent transfers are allowed with independent bandwidth. First clock is the second animation frame after first time text. It approximates usability. A separate assertion checks the controls. Offline time is measured from navigation through the verified ready status. Shared-host measurements are diagnostic.

Build both revisions with full history, npm ci and npm run build. Keep the older revision in a sibling reference directory. Run from the newer revision.

```sh
node scripts/size.mjs ../reference/dist
node scripts/size.mjs
python tests/browser/startup.py . ../reference/dist
python tests/browser/frames.py . ../reference/dist
python tests/browser/feature_bench.py .
python tests/browser/storage.py . ../reference/dist
sh scripts/regression.sh ../reference/dist
```

## Reading the results

First clock improved by 29 ms (5.0%) in this sample. The six 116 readings were 582, 616, 584, 580, 558 and 608 ms. The 121 readings were 644, 549, 516, 503, 580 and 559 ms. The ranges overlap. The consistent saving is 2,992 gzip bytes of entry JS. Additional CSS reduces the five-request saving to 2,330 gzip bytes. Full readiness took another 563 ms (34.7%) from navigation, even after prioritizing large transfers. A separate earlier trial before reordering reached readiness in 2,632 ms against 1,774.5 ms for the reference that run. Variation prevents attributing the entire difference to queue order.

## Playback and chart interaction

Three seconds of continuous playback per build gave these frame intervals. The heap column is Chromium JS used size at the end of that sample, without a forced collection.

| Clocks | 116 p50 / p95 ms | 121 p50 / p95 ms | 116 / 121 heap bytes |
| --- | ---: | ---: | ---: |
| 6 | 33.3 / 50.1 | 16.7 / 33.4 | 5,221,032 / 3,904,760 |
| 32 | 83.3 / 183.3 | 133.3 / 200.0 | 5,202,248 / 4,870,724 |

The 32-clock run slowed down. The browser logged 23 long tasks versus 19 for the reference. This workload exceeds the 60 fps target in both versions. The measurements are single traces on a shared host, so avoid extrapolating the frame rates to real phones. The map and annual worker were closed throughout playback.

To check sensitivity to run order, repeat only the 32-clock case in the order 116, 121, 121, 116 twice, using the same three-second protocol. Across those four additional samples per build the median p50 rose from 83.3 to 99.9 ms, while median p95 fell from 166.7 to 150.0 ms. Performance under sustained high clock counts remains a limitation. The direction of the p95 difference was sensitive to trial order and host load.

The following offline measurements use a fresh tab after preparation and no previous online use of these views. Times measure from the control action to the specified DOM state. They exclude compositor completion. Warm columns give the range over four more open/close cycles.

| Action | Cold ms | Warm ms |
| --- | ---: | ---: |
| Open Sun & Moon to tab creation | 142.4 | 41.5–62.3 |
| Switch to Sky Path | 71.0 | 12.4–21.7 |
| Annual chart to complete results | 2,329.2 | 23.2–39.0 |
| Open map to canvas container | 30.4 | 6.3–11.3 |
| Switch to zones to region list | 173.7 | 92.6–134.0 |

The year calculation exceeded the 2 s diagnostic goal. A different run using Playwright select actions during regression measured 94 ms to cancel and switch on Chromium and 42 ms on WebKit. In that run the first year took 3,679 / 3,458 ms and cached selections took 55 / 99 ms. A separate 122 run measured cold times of 1,938 / 3,012 ms, cancel-and-switch times of 31 / 24 ms and cache hits of 45 / 90 ms. Cached actions do not consistently stay under 50 ms. An additional Chromium check disabled the Worker constructor in a fresh offline tab and verified completion through the batched fallback.

During scripted drags, p50 / p95 frame intervals were 16.7 / 49.9 ms for Sky Path, 16.7 / 33.4 ms for Annual Daylight and 16.7 / 16.8 ms for a 2× zone pan. The latter had reached 100 ms p95 before reusing the map raster. Zoom actions to 2×, 4×, 8×, 4× and 2× took 63.1, 33.6, 31.6, 33.1 and 33.3 ms through two frames. JS heap after forced collection rose from 2,137,380 bytes before loading the tools to 4,264,520 after one cycle and 4,524,360 after five. Modules and bounded caches remain resident. This small sample cannot exclude a leak. Graphics buffers and worker process memory are outside the JS heap measurement.

## Update and recovery

The local upgrade harness counted 27 requests and 438,851 compressed bytes for 115 → 116. The 116 → 121 update made 32 requests and used 754,276 compressed bytes. These Python gzip counts include the update protocol. The cache ended with exactly one version, containing 30 verified responses. No resource is carried forward from an old cache. Download interruption, response corruption, eviction and simulated quota denial exercise repair and incomplete status. Clearing browser data requires a new online visit.

## Validation scope

The local full suite includes type checks, unit fixtures, release verification, a worker/source comparison and 18 browser scripts including storage. Chromium exercises network-offline contexts. Mobile WebKit uses a failing local origin for first-use scenarios. The distribution audit compares every cached response hash with the manifest, closes the original tab and tests first opening charts and zones offline, plus shares, QR and PNG. Installation guidance and clipboard output are covered with browser automation, including a clipboard stub. Physical iPhone Safari, actual OS permissions, installation and VoiceOver remain manual acceptance items. Use a real device to check pan and path gestures, focus announcements, low-storage recovery, thermal effects and background suspension.

## Historical measurements before expansion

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

### Card editing

Each measurement forces layout after the save action. The comparison alternates two runs per build, discards a warm-up and takes the median over six saves per case. These are synchronous times. The test also prints elapsed time through two frames.

| Clocks | Action | 108 ms | Checkpoint 3 ms | Original skylines retained |
| ---: | --- | ---: | ---: | ---: |
| 6 | Edit profile | 19.6 | 8.5 | 6 |
| 6 | Add city | 18.7 | 14.3 | 6 |
| 32 | Edit profile | 63.0 | 25.7 | 32 |
| 32 | Add city | 87.1 | 29.9 | 32 |

An earlier trial before deferring offscreen layout showed a slowdown for large groups. Rows past the first eight now allow browsers to skip offscreen work. Sorting always enables full measurement. Wall times varied considerably between runs. For six clocks the two-frame times actually increased in the comparison (77 to 108 ms for editing and 99 to 125 ms for adding). Use repeated device tests before drawing conclusions about animation smoothness.

## Duration and clock changes

Compared with da72f00, the production entry changed from 76,638 to about 79,280 gzip bytes. The full offline inventory changed from 30 to 36 files (749,712 to about 777,650 gzip bytes). This includes the new IANA table in a separately bounded deferred chunk. No increase to the startup JS limit. These are local production build sizes, not wall-time benchmarks. Run `CHROMIUM=/path/to/chrome python tests/browser/duration.py .` after building to check first offline use, rollover, itinerary transfer and the forecast.


### Standalone QR export budget (31-Dec-2026)

The standalone QR export and share action layout measured 1,008,179 application bytes (1,368,012 bytes across the full offline inventory, including separate geography, civil-rule and region-name assets). Increase the raw application-only ceiling from 1,005,000 to 1,010,000 bytes to accommodate this feature. Keep the combined raw ceiling excluding civil rules and region names at 1,330,000 bytes, the existing gzip ceiling at 780,000 bytes on the same basis, and startup JS ceilings at 210,000 raw / 82,000 gzip. QR encoding and QR image rendering remain independently deferred and are verified as versioned dynamic imports. No runtime dependency or initial preload is added.

### Shared button sizing (31-Dec-2026)

The preceding UI copy and astronomy refinements measured 1,010,256 application bytes, 1,370,089 total offline bytes (build 261231-169; run 52857912252), exceeding the previous application-only ceiling by 256 bytes and the combined core/geometry ceiling by 420 bytes. Allow a limited 2,000-byte increase to the application ceiling (1,012,000) and a 3,000-byte increase to the combined core/geometry ceiling (1,333,000) for these changes and centralized control tokens. Keep the startup JS, compressed inventory and separately bounded dataset limits unchanged. Actual post-change measurements must come from the new build; the planned P3 performance optimization remains in TODO.md.

### Offline feature-growth headroom (31-Dec-2026)

Build 261231-171 (Actions run 52861960032) measured 1,012,415 application-only raw bytes and 1,372,248 total offline raw bytes; the application ceiling was exceeded by 415 bytes. At the maintainer's request, replace repeated tiny adjustments with bounded headroom: application raw 1,100,000 bytes (previously 1,012,000); combined core and geometry raw 1,430,000 (previously 1,333,000); combined core and geometry gzip 840,000 (previously 780,000). As before, civil-rule and region-name assets are excluded from these combined limits and separately checked. Startup JS (210,000 raw / 82,000 gzip), geography, civil rules, region translation, deferred-import and integrity checks remain unchanged. These are ceilings, not measured new bundle sizes. P3 startup and package optimization remains planned in TODO.md; reassess the ceilings after that work rather than treating this allowance as a size target.

### Astronomy panel (01-Jan-2027)

Compared with `3385500` (270101-269), the integrated 270101-275 distribution has the following sizes in bytes. Node 24.24.0 uses each resource's own gzip stream. The simulated browser connection separately uses Python gzip level 6.

| Resource | Before raw | After raw | Before gzip | After gzip |
| --- | ---: | ---: | ---: | ---: |
| Entry JavaScript | 186,725 | 187,660 | 71,093 | 71,335 |
| Deferred events JS, CSS and workers | 0 | 36,312 | 0 | 18,076 |
| Full offline inventory | 1,803,227 | 1,841,582 | 916,504 | 935,347 |

The inventory grows from 68 to 75 resources (+2.13% raw, +2.06% gzip). The baseline had 13,489 raw application bytes and 7,602 compressed bytes of combined headroom. Keeping the year worker, interruptible fallback, path renderer and verified coefficients available on first use offline costs more than that headroom. The release checks isolate only deferred `events-*` JS and CSS under a new 52,000 raw / 22,000 gzip cap with no HTML preload. All prior ceilings still apply to their existing scopes, including shared modules and the launcher. The initial script retains its 210,000 / 82,000 limits. The map uses the existing coastline data. No ephemeris dependency or test fixtures are added to the initial download.

In Chromium 158, the five required responses (HTML, entry CSS and JS, two fonts) changed from 423,450 / 217,309 to 425,380 / 217,685 raw / gzip. The first candidate trial also logged an early background artwork request before the second animation frame, totaling 447,193 / 224,241 over six responses. The difference matches east.json (21,813 / 6,556). This timing-based request count can vary. No event computation is required for clock paint.

Run `python tests/browser/events_bench.py .` after building to exercise a fresh offline tab. The two uncached year responses took 178 and 411 ms. The first two solar viewport responses took 154 and 153 ms, followed by 46, 28, 27, 25, 25 and 43 ms during two keyboard zooms and four pans. These are worker message times, excluding final composition. Reopening reused the home result. Six other years evicted it, and zero workers remained after close. A single viewport is capped at 1.5 million pixels (600,000 on reported devices at or below 2 GB) with at most one path computation in flight. This bounds raster work, without claiming a measured browser heap ceiling.

Run `python tests/browser/startup.py . /path/to/previous/dist` with six clocks, 55 ms simulated latency and 420,000 compressed bytes/s per response. Six alternating cold profiles per build gave a median two-frame clock paint of 533.5 → 535.5 ms (+2 ms, within trial variation). Offline readiness was 2,905 → 3,090.5 ms (+185.5 ms). Clock paint is a startup proxy. These timings measure neither physical phones nor user-input latency.

### Astronomy education split (01-Jan-2027)

Run 53063464938 (build 270101-280) passed TypeScript and all 91 unit tests and produced the Vite bundle, but failed the deferred astronomy size gate. The combined calendar, workers, map, educational prose and diagrams measured 57,220 raw / 26,643 gzip bytes against 52,000 / 22,000. The startup script was 187.49 kB raw / 71.31 kB gzip in Vite's report. The integrity check covered 76 resources and 1,861,106 raw bytes before the size failure. The new education content is now dynamically imported from the already deferred calendar when About is opened; its shell appears immediately with a loading state. All output files remain versioned and included in the offline manifest. Keep the original 52,000 / 22,000 astronomy gate and all initial/core/dataset limits unchanged. Allocate the new, independently deferred educational content a maximum 22,000 raw / 11,000 gzip bytes (including the bilingual text and SVG renderers), based on the measured combined overage and the source content size, not a new measured bundle. Verify the versioned dynamic import, absence from HTML/entry, and the separate gate; account for both chunks in the offline total without charging them twice to the baseline app budget. Recheck actual split sizes in CI before declaring release success. No static images, additional libraries or initial-load content are added.

### Observation visibility (01-Jan-2027)

Compared with f4cbf7e (270101-282), the staged release 75c7caa (270101-288) adds one offline resource. Production byte counts include versioned URLs. Rebuilding after a documentation commit can shift compressed totals slightly.

| Resource | Before raw | After raw | Before gzip | After gzip |
| --- | ---: | ---: | ---: | ---: |
| Entry JS | 187,660 | 187,660 | 71,335 | 71,338 |
| Deferred calendar, CSS, maps and workers | 43,609 | 42,874 | 20,614 | 19,876 |
| Deferred education | 14,102 | 14,102 | 6,964 | 6,965 |
| Deferred observation | 0 | 20,088 | 0 | 9,459 |
| Full offline inventory | 1,861,597 | 1,880,950 | 925,551 | 934,296 |

The observation chunk contains the visibility view, bilingual reasons, position lifecycle, scoring and time search. An intermediate build reached 1,102,725 bytes charged to the 1,100,000 core gate before window search. As with education, measure this independently deferred module once in the total and separately enforce 24,000 raw / 12,000 gzip. This allows about 4 kB raw for changes to explanations and edge handling. The verifier requires one versioned dynamic import and excludes the module from HTML and entry. All existing entry, core, calendar, education, geometry and data ceilings are unchanged.

Chromium 158, six clocks, six alternating cold trials per build with 55 ms latency and 420,000 compressed bytes/s per response (tests/browser/startup.py, baseline and final code before the release counter advanced). The first trial logged five initial requests on both builds, 425,397 raw bytes each, 217,697 → 217,703 gzip. Median two-frame clock paint was 431 → 433 ms and offline readiness 2,711.5 → 2,740 ms. These small changes are within observed variation. No observation resource was required for clock paint.

In tests/browser/observation.py at 320 px after offline readiness, a single full Moon click to rendered results took 119 ms in Chromium 158 and 189 ms in WebKit 26.5. Reopening the cached event took 11 ms and 6 ms respectively. These include module loading and scheduling, measured with a fixed date and mocked permissions. They do not measure physical phone performance or GPS acquisition. The storage test upgraded a real 270101-282 cache to 270101-288 with 78 resources and one surviving application cache. The offline distribution test compares cached response bodies with the manifest and opens an eclipse, observation and education in a new tab without network.

[Release validation](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/53066976194) passed. The published worker, directory entry and all 78 versioned response digests matched the local production build. A separate Chromium run against Pages verified all actual cached bodies and first offline use including the visibility and About panels, solar map, annual chart, zone picker, locked link, QR fragment and PNG export. Browser automation used the environment proxy with its CA in a temporary profile and a longer readiness wait. No changes to application network policy were needed.

## Solar map interaction and event graphics (270101-300)

Compare [260c312](https://github.com/Everyday-Kit/TimeAtlas/commit/260c312) with [06e66f5](https://github.com/Everyday-Kit/TimeAtlas/commit/06e66f5). Measurements use headless Chromium 158.0.8127.0 on Linux. WebKit 26.5 also ran offline chart, location and lifecycle checks. Viewports emulate devices. Physical phone GPU, touch latency, thermal throttling and OS memory pressure remain unmeasured.

### Reproducing the gesture test

Build each checkout with full history. Run the new `PATH_TRACE=1 python tests/browser/path_bench.py /path/to/checkout` against each production build sequentially. Each starts offline after precaching, in Asia/Shanghai at 390×844 DPR 3 with touch enabled and 1280×844 DPR 1. The four solar event IDs end in 28543337 (total), 28798245 (annular), 28032737 (hybrid) and 29054087 (partial). At nominal 1×, 2×, 4× and 8×, use 36 animation ticks with a six-pixel pan, reversal, opposite wheel deltas on ticks 10 and 12 (zero-based), then two-pointer zoom and cancellation. Include the preparatory keyboard zoom in job totals. Cold time starts at worker creation and ends at the last observed first-view paint before input. First reply includes worker startup. Settle time starts at the last input and ends at the final full-density paint. A revision counts a distinct displayed view, including the starting one. RAF intervals measure scheduling, independent of canvas updates. A separate pixel test compares PNG data on the first tick and after reset during refinement.

| Metric | 270101-293 | 270101-300 |
|---|---:|---:|
| Median cold / first reply (ms) | 304.9 / 151.0 | 156.0 / 148.5 |
| Distinct views per 36 ticks (median) | 1.0 | 36.0 |
| Mobile RAF p50 / p95 (ms) and intervals over 25 ms | 16.7 / 16.7 · 0/560 | 16.7 / 16.8 · 3/560 |
| Desktop RAF p50 / p95 (ms) and intervals over 25 ms | 16.7 / 16.7 · 1/560 | 16.7 / 16.7 · 3/560 |
| All RAF p50 / p95 (ms) and intervals over 25 ms | 16.7 / 16.7 · 1/1120 | 16.7 / 16.7 · 6/1120 |
| 1× median settle / full viewport reply (ms) | 350.2 / 118 | 196.8 / 105.0 |
| 2× median settle / full viewport reply (ms) | 208.7 / 55.5 | 137.3 / 50.0 |
| 4× median settle / full viewport reply (ms) | 179.0 / 23.5 | 112.8 / 23.0 |
| 8× median settle / full viewport reply (ms) | 156.2 / 5 | 93.6 / 2.5 |
| Median / worst settle (ms) | 193.8 / 537.2 | 127.5 / 281.5 |
| Submitted / unused jobs | 612 / 524 | 449 / 0 |
| Full viewport jobs | 612 | 56 |
| Observer calls | 6,015,210 | 1,091,363 |
| Peak accounted raster bytes (mobile / desktop) | 3,594,816 / 1,317,904 | 8,303,744 / 3,225,632 |

The median final wait fell by 34%. Worker startup changed little. Most of the visible improvement comes from painting during input and avoiding obsolete full jobs. A valid preview cell counts as used when admitted to the cache. The new 449 submissions include 393 small cells. The baseline had no call counter, so replay its recorded requests unchanged with a counter around Bessel observer in the synchronous worker. The new worker counts calls directly in returned results. These 32 runs discarded no jobs on the new build, with 82% fewer calls. Cancellation still matters during slow requests. The baseline memory number includes the display and one transferred buffer, a lower bound. The new estimate also includes previews, staging and cached cells.

At a nominal 60 Hz, summing max(0, round(interval × 60 / 1000) − 1) gives one missed display interval before and nine after. Old RAF timers continued while map content was frozen. This estimate cannot measure actual presentation on the GPU. Under competing regression workloads, p95 rose to 33.3 ms overall and 50 ms for mobile on the new build. One initial 140 ms quiet-period run settled in 222 ms median vs 204 ms before. The 90 ms setting retained 36 distinct revisions and the full pixel budget. The sequential comparison above avoids those competing browser suites. Timing is host dependent.

### Work and memory bounds

In five 960×480 centered runs for 08-Apr-2024 at 1× in Node, median coverage work took 163.92 ms for 82,171 observer calls. Axis generation took 2.43 ms. Cache the model and the 1,601 projected axis samples (if present) for the map worker lifetime. Reproject coast, axis and observer separately every frame. Leave the input surface stationary. The worker yields after about 8 ms, checking every 256 calls. Cancellation invalidates the old batch. A valid tile can outlive its requesting viewport within the same event. A stale full viewport cannot paint.

The preview draws the immutable world and latest raster plus cached geographic cells, never the destination itself. Missing coverage is neutral. Nearest-neighbor blits share rounded edges. The grid has n cells per axis, with n = 2^clamp(round(log2(backing width × zoom / 256)), 1, 5). DPR and fractional zoom influence the bucket. Canonical x wraps, y stops at the poles. Keys include GSFC dataset version, event date, grid version, n, x and y. Request only visible cells finer than the complete world, nearest first. Each 128×64 RGBA cell occupies 32,768 bytes. One cell can be in flight. The solar LRU holds 1 MiB below 600 CSS px at open and 2 MiB otherwise. The independent Conditions layer retains only the selected instant, event, model and criteria version in a separate 4 MiB LRU. Close or replacement terminates the worker and drops the cache. No persistent tiles or position data are added.

The solar map budgets four RGBA buffers for destination, world, recent exact frame and transfer, plus two cell staging buffers and the LRU. At 1.5 million pixels this is at most 26,162,688 bytes of planned raster storage, or 11,762,688 at the 600,000-pixel low-memory cap with the larger LRU. Actual browser allocations also include JS, coast paths, driver surfaces and delayed reclamation. These estimates are not heap measurements.

Full frames retain the adaptive viewport classifier. The 16 renders in [eclipse-grid.test.ts](tests/unit/eclipse-grid.test.ts) match the baseline byte for byte including date-line, polar and narrow central views. For every 17th pixel across those 321×161 rasters, 9 of 48,656 classifications differ from direct center-point evaluation in both versions (one annular event probe and eight partial event probes). At 1× each pixel spans about 1.12° longitude and 1.12° latitude, decreasing with zoom. Use the direct solver for local visibility. Reference maxima were 2.876 km for the axis, 0.218 km for inner limits and 6.853 km for partial limits, rounded up. The 5/10 km gates apply to the model within the verified 2023–2028 catalog, independently of screen resolution. See [ASTRONOMY.md](ASTRONOMY.md) for chart, stage and planet validation.

### Launch and offline cost

| Metric | 270101-293 | 270101-300 |
|---|---:|---:|
| Entry JS raw / gzip bytes | 187,660 / 71,337 | 187,674 / 71,346 |
| Initial requests | 5 | 5 |
| Initial raw / gzip bytes | 425,626 / 217,728 | 425,640 / 217,737 |
| Median clock paint (ms) | 456.5 | 467 |
| Median offline ready (ms) | 2,788.5 | 2,973.5 |
| Offline resources | 78 | 82 |
| Full inventory raw / gzip bytes | 1,880,701 / 934,329 | 1,893,864 / 945,601 |

Six alternating fresh contexts per build in [startup.py](tests/browser/startup.py), six clocks, 55 ms plus gzip bytes / 420,000 seconds per request. Paint uses two frames after clock text. Launch times overlap (430–491 vs 422–543 ms). Offline readiness increased by 185 ms in this run. The first request set stays constant. New modules load on demand and enter the verified background cache. Compressed sizes can vary slightly with release metadata. No budget or dependency changes. To stay within the existing core limit, release packaging removes unused sky and terrain fields and redundant SVG separators, saving 16,417 raw bytes. The source artwork stays intact. Production verification compares all retained path tokens and star fields.


### Release checks

All 107 unit tests passed. The full regression suite ran in stages across the code releases, including both browser engines for updates, solar, observation and chart flows. The old daylight assertion also failed on unmodified 260c312. Controls with distinct 28 and 34 px tokens share a center, so the regression now compares centers within the same tolerance. The real 293 → 299 cache migration, quota recovery, offline first opening, permission revocation and locked-share cases passed. After tuning, type, unit, production and targeted map checks passed again. [Pages run 53074572448](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/53074572448) passed. The published 300 worker, directory entry and 82 resource hashes matched the production build.
