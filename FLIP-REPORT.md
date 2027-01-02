# TimeAtlas card flip acceptance · 02-Jan-2027

## Release record

| Milestone | Revision | Evidence |
|---|---|---|
| Previous distribution | [0623955](https://github.com/Everyday-Kit/TimeAtlas/commit/0623955f8e8ec68ec25f03b59cdccbd357a26fbc) | [270102-377](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/53238666654), downloaded Pages artifact matched local rebuild |
| Original flip | [fb19974](https://github.com/Everyday-Kit/TimeAtlas/commit/fb1997498cfe6094206618fc0ba35a2e4567b5cd) | Type correction followed in c539b47 |
| Failed build | [c539b47](https://github.com/Everyday-Kit/TimeAtlas/commit/c539b472e1f9cacd81143a206315067f1ededf39) | [270102-379](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/53240440828/job/164874218131), stopped before browser and deployment |
| Starting main | [be3d063](https://github.com/Everyday-Kit/TimeAtlas/commit/be3d0634af04b2a62d90647e14cc7dc064f8f0a2) | Recovery plan |
| Candidate | [b1436ee](https://github.com/Everyday-Kit/TimeAtlas/commit/b1436ee9631e073ff079c5ab603bdac312c95aee) | 270102-386 |

The [staged changes](https://github.com/Everyday-Kit/TimeAtlas/compare/be3d063...b1436ee) record the baseline (0d3fb77), graph verifier (8f202b4), startup reductions (3a6f7be), interaction lifecycle (7bb3df2), data and offline checks (beb5715) and regression repairs (b1436ee). Each stage retained the recovery log. The final documentation commit retires temporary files.

## What failed and what changed

The failed job passed types and 126 unit tests. On the released files, the entry-only check at verify.mjs line 133 reported missing deferred CSS for `assets/card-back-BVkkBrXl.css`. The lazy renderer owned this URL. A second independent failure was hidden behind the first. Rebuilding c539b47 reproduced the assertion. After the graph fix all 91 resources verified, then the unchanged entry gate rejected 192,161 raw / 73,225 gzip bytes.

- **P0** Stamped nested CSS during release and removed the runtime suffix append. The existing TypeScript parser resolves supported emitted edges from HTML roots. A chunk reached via static and lazy paths counts as eager. Shared nodes and cycles require at most two visits per node. Ten fixtures cover good and bad references, including filename decoys. See [resource rules](PERFORMANCE.md#deferred-resources-and-card-cost).
- **P1** Moved listed-holiday search to a shared deferred module and reset handlers into the existing tools path. The entry retains a template and demand dispatch. Synchronize controls on lifecycle changes. Settings initializes backup once, disables unbound actions and clears failed imports for retry. No added dependencies, budget edits or changes to first-paint information.
- **P2** A card owns its trigger and optional panel. Disconnect obsolete triggers before asynchronous completion. Only swap faces at the midpoint of two 130 ms turns. Cancellation releases the matching animation and leaves a consistent face. The hidden front is inert. Explicit sorting resets the face. Minimal mode and group replacement dispose it. Shares label viewer-local schedules. Public exports remain front-only.
- **P3** Reused calendar decisions, day bounds, schedule runs and the sky observer. Intersect physical solar days with display bounds, including DST disabled. Cache one day per mounted card, refresh minute values separately and skip hidden backs. At 320 px the detailed grid now reserves the full 12-hour contact range. See [the permanent contract](docs/card-overview.md).
- **P4** A preliminary 38/41 run exposed interrupted rotation, a terminal 9 px event-note margin and an artwork test that assumed detailed startup and mounted offscreen skies. Fixed cancellation in P2. Removed the redundant paragraph margin and made the geometry test select detailed mode and scroll each measured skyline into view. Kept the mask assertions, artwork, sky calculations and projection unchanged.

## Release sizes

Values are raw / gzip bytes. Node 24.24.0, full history, npm ci, npm run build. Measure the versioned files after release rewriting. Sum gzipSync per file, including all optional assets in the manifest. The worker itself is separate. The failed build is measured from its local release directory before verification stopped it.

| Scope | 377 | 379 failed | 386 |
|---|---:|---:|---:|
| Entry JS | 190,861 / 72,884 | 192,099 / 73,222 | 190,425 / 72,644 |
| Initial requests | 5 | 5 | 5 |
| Document, fonts, CSS, JS | 420,471 / 218,710 | 422,380 / 219,171 | 420,890 / 218,632 |
| Card back JS | — | 5,550 / 2,761 | 6,545 / 3,232 |
| Card back CSS | — | 2,307 / 782 | 3,230 / 1,027 |
| Listed holiday JS | In other code | In other code | 598 / 412 |
| Backup JS | In other code | 2,136 / 1,192 | 2,210 / 1,204 |
| All non-entry asset JS | 356,799 / 160,122 | 364,127 / 163,975 | 366,825 / 165,318 |
| Worker inventory count | 88 | 91 | 92 |
| Worker inventory bytes | 2,217,961 / 1,056,281 | 2,229,505 / 1,061,377 | 2,231,681 / 1,062,433 |

The entry saves 436 raw and 240 gzip bytes against 377. Startup adds 419 raw bytes and saves 78 gzip bytes. The complete offline set grows by 13,720 raw and 6,152 gzip bytes. The first flip can import 10,373 raw / 4,671 gzip bytes including CSS and the shared listed-holiday module. The worker caches these independently of page demand.

### Unchanged gates

| Gate | Actual raw / gzip | Limit raw / gzip | Remaining raw / gzip |
|---|---:|---:|---:|
| Entry | 190,425 / 72,644 | 191,761 / 72,940 | 1,336 / 296 |
| Application | 1,120,256 / — | 1,200,000 / — | 79,744 / — |
| Application and geography | 1,440,420 / 836,070 | 1,530,000 / 840,000 | 89,580 / 3,930 |
| Geography | 320,164 / 297,692 | 330,000 / 305,000 | 9,836 / 7,308 |
| Civil rules | 26,710 / 8,230 | 28,000 / 12,000 | 1,290 / 3,770 |
| Translated region names | 12,959 / 7,626 | 19,000 / 11,000 | 6,041 / 3,374 |
| Holidays | 356,883 / 68,250 | 600,000 / 150,000 | 243,117 / 81,750 |
| Expanded city assets | 304,814 / 100,668 | 320,000 / 120,000 | 15,186 / 19,332 |
| Astronomy | 48,634 / 21,856 | 52,000 / 22,000 | 3,366 / 144 |
| Education | 14,102 / 6,966 | 22,000 / 11,000 | 7,898 / 4,034 |
| Observation | 23,716 / 10,889 | 24,000 / 12,000 | 284 / 1,111 |
| Astronomy, observation and calendar layout | 75,793 / 34,623 | 76,000 / 36,000 | 207 / 1,377 |

The 3,443 / 1,878 calendar layout is included in the combined gate. The separate data and feature gates follow [performance.mjs](scripts/performance.mjs). Entry gzip and the astronomy group leave little room for growth.

## Interaction measurements

Alternated the same three built distributions in Chromium, first alongside full regression and then in a separate run. The first pass gave median clock times of 584.5, 653 and 642 ms respectively under load. The table uses the separate run. Six new contexts per distribution, six clocks, 55 ms plus gzip bytes at 420,000 bytes/s per request, two frames after the first clock text. The Python server uses gzip level 6 and reports 217,903 / 218,377 / 217,844 compressed startup bytes. The budget table uses Node's compressor.

| Median ms | 377 | 379 failed | 386 |
|---|---:|---:|---:|
| Clock paint | 454 | 445 | 461.5 |
| Clock range | 428–522 | 439–524 | 442–537 |
| Offline ready | 3,126 | 3,178 | 3,234.5 |
| Profile save, 6 clocks | 14.7 / 34.3 | 13 / 34.3 | 13.6 / 35.6 |
| Add, 6 clocks | 15.7 / 43.3 | 21.4 / 45.2 | 18.9 / 43.7 |
| Profile save, 32 clocks | 27.8 / 58.5 | 24 / 53 | 24.9 / 53.9 |
| Add, 32 clocks | 25.3 / 55.1 | 29.6 / 66 | 29.2 / 62.7 |
| First offline flip | — | 24.25 | 28.45 |
| Warm flip | — | 0.20 | 0.175 |
| Time step, back open / closed | — | 33.4 / 33.6 | 33.25 / 33.38 |

Profile and add show synchronous layout / two-frame completion. All existing skyline SVGs were retained. The first turn was timed from button activation to the visible back class and forced layout with reduced motion after offline readiness. Four fresh contexts per flip build in alternating order, eight warm turns and eight next-step actions per face per context. Each step includes two frames and the first schedule segment remained connected. The normal animation adds a separate nominal 260 ms. Release 377 had no turn control.

Relative to 377, clock paint rose by 7.5 ms and offline readiness by 108.5 ms. Ranges overlap. Adding a city with 32 clocks took 7.6 ms longer through two frames. The first offline turn costs 4.2 ms more than 379. These are local observations with scheduling noise, insufficient to infer device-wide changes. The deterministic byte gates and request count remain the release controls.

## Browser and data evidence

The production candidate passed npm ci, npm run check, npm test (140/140), npm run build, 20 baseline hashes and the resource and byte checks. The five holiday name tests passed. The reviewed calendar rebuild reported zero changed files and retained its reminder to check the next China announcement. No data was regenerated for publication.

The independent run used Playwright 1.62.0, Linux Chromium 158.0.8127.0 and WebKit 26.5 with a touch viewport. Chromium used a standalone executable because the local browser download was unavailable. No browser package was added to the project. Reproduction from the candidate with the previous Pages artifact extracted in a sibling directory follows.

```sh
npm ci
npm run check
npm test
npm run build
python scripts/test_holiday_names.py
python scripts/holidays_build.py --check
TIMEATLAS_JOBS=5 sh scripts/regression.sh --built ../official/dist
python tests/browser/startup.py . ../good/dist ../failed/dist
python tests/browser/card_bench.py . ../good/dist ../failed/dist
```

- Both engines passed regular and reduced motion, external interruption, repeated activation, inert keyboard focus, minimal disposal and explicit sort reset. Offline first turn used a refusing server on both engines and Chromium offline mode. Separate runs with the back visible verified clock agreement during stepped playback over New Year, marker movement during ruler drag and long-press drag initiation and release.
- The matrix exercised 320, 360, 390, 430 and 1,280 px, English and Chinese, light and dark, compact and detailed, plus separate minimal checks. Verified live and fixed clocks, one card and multiple cards, long private names, a group switch from 112 clocks, swipe deletion and reordering. A private holiday was absent from the generated link, shared view and PNG drawing calls. Reopening a share preserved restrictions.
- Unit checks cover short, long and half-hour DST transitions, DST disabled, UTC+05:45, overnight and all-day schedules, polar light and darkness, missing observer or engine, unsupported dates, listed holidays, disabled public data, estimates and year boundaries. An overlapping manual work entry inside personal leave is rejected at validation. A valid work override of a public holiday advances the search. The browser confirmed a 23-hour New York day with a 12:30 PM midpoint and stable track nodes.
- Chromium injected separate backup JS, renderer JS and stylesheet failures. A retry succeeded without a partial panel. Verified backup import/export, recovery from quota pressure and a real 377 → 386 upgrade with an offline turn. Synthetic backup tests wait for bound controls. An early test using an uninstrumented context was corrected to install the clock observer.

### Representative browser captures

Guangzhou at 12:30 on 6 January 2027. The detailed capture uses a 390 px viewport and compact uses 320 px. Card heights stayed 220 and 110 px. Compared with the previous Pages artifact, pixel differences on fixed-time fronts at both widths in both modes were confined to the trailing button area. Difference bounding boxes were at most 24 × 24 px. This comparison covers four representative fronts.

![Detailed Guangzhou overview](docs/flip-detailed.png)

![Compact Guangzhou overview](docs/flip-compact.png)

## Publication

All 41 independent checks passed (annual data and 40 browser suite invocations). The full local regression preceded the push. A separate WebKit run also upgraded the downloaded 377 distribution to 386 and opened the back with server access refused.

[Publish TimeAtlas #192](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/53243852609) succeeded at b1436ee. The hosted verification and Pages jobs passed under normal quick publication. The optional hosted audit job was skipped. The following independent checks ran against the published artifact and [Pages site](https://everyday-kit.github.io/TimeAtlas/).

- Downloaded the github-pages artifact (ID 18443671677). ZIP SHA-256 matched the Actions digest `0e46207063ef1a0e15898e2f358e429ae387a7a1080dbfecf9added9f3000eba`.
- In a clean, full-history checkout of b1436ee, ran npm ci, extracted artifact.tar into dist and ran node scripts/verify.mjs without rebuilding. All 92 resources, 20 baseline hashes, graph and size gates passed. Recursive comparison with the local candidate found no different files.
- The live worker SHA-256 was `5983955a69e06ec2704c6e38585f5d48d79e6183f865743fc37e388f31fcfdc1`. The directory entry and all 92 published resources matched the manifest, totaling 2,231,681 bytes. Chromium confirmed the scope, runtime request allowlist and all cached response digests. A fresh offline page opened the overview with inventoried CSS and passed the annual, map, share, QR, PNG and reload checks.
- Chromium and touch WebKit both displayed 270102-386, cached 92 files and passed live detailed, compact, minimal and restore checks. Measured front/back heights were 220/220 and 110/110 px after mode changes settled. The first probe sampled the existing height transition (192.90625 px in Chromium). Waiting for completion confirmed stable geometry. The browser harness used the environment HTTPS proxy, a proxy certificate exception and CSP-compatible readiness polling. An initial string-evaluation wait was rejected by CSP. Production CSP was unchanged. The separate curl hash check used normal certificate verification.

## Scope and remaining limitations

Verified with Linux browser engines. Physical iPhone, Android and native macOS Safari checks were unavailable. Emulated touch does not measure real-device gesture latency. Long names may truncate visually to preserve date and countdown space. The calendar tool still recommends reviewing the next China announcement. No physical-device results or future calendar updates are implied. Documentation-only cleanup leaves deployed release 270102-386 in place.
