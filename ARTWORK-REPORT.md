# Regional artwork occlusion · acceptance

[47 before/after pairs](docs/artwork/README.md) · [Drawing ledger](#drawing-ledger) · [Design contract](docs/artwork-design-system.md) · [Katowice, Tianjin and Wieliczka at the winter test instant](https://everyday-kit.github.io/TimeAtlas/?s=1.PL24.KB-CN0XC-PL12.WI:ti5i1s)

## What changed

The regional generator previously provided only foreground strokes. The pre-existing SVG luminance mask hid the stroke itself but left the interior transparent to the entire sky layer. At 2027-12-21 10:40 UTC, Katowice's compact card placed the Sun at (178.97, 32.40) with opacity 0.96. The arena roof at x=180 is y=35.5. The lower solar arc crossed directly into the arena. That is a real projection case. Several lower structures require synthetic probes, and not every drawing leaked at ordinary sky positions.

On original 390 × 844 Chromium cards a 4× raster test light returned alpha 255 at Spodek (179,39), Huangshan (121,41), a pine (75,58), West Lake Pagoda (180,34) and Haihe Bridge (170,50). Each returned 0 after the change. A Wieliczka brace at (171,50) was already opaque and stayed opaque. Through-openings remain visible. Ground lines, water, spokes and decorative strokes do not acquire a solid enclosing polygon.

Build-only composition now emits clockwise nonzero solid contours. Real apertures follow the silhouette perimeter. A mountain behind a gate can still obscure the sky there. The renderer, SVG strokes, artwork loader, celestial transforms, astronomical calculations, projected sizes, card styles, catalogues and public codes are unchanged. The one runtime edit is in lazy PNG export. No collision loop or dependency was added.

A separate bug was reproduced in **expanded PNG** at 1280 px on 2027-06-21 04:00 UTC. Guangzhou's Sun started at screen y=420.76, while the outline image started at y=444.55. The card showed the Sun, but a standalone image clipped approximately 23.79 CSS px. The serialized viewport now extends to the card top at the original measured scale with its bottom fixed. This restores missing sky above the illustration for core and regional exports. It does not change the core drawings or on-screen card. The rounded card boundary still clips the result.

## Quantitative checks

| Measure | Original | Candidate |
|---|---:|---:|
| Core entries with masks | 112/112 | 112/112 |
| Distinct regional drawings with masks | 0/47 | 47/47 |
| Regional records with masks | 0/54 | 54/54 |
| Identical city and regional aliases | 7/7 outlines | 7/7 complete records |
| Solid probes leaking per engine | 138/146 | 0/146 |
| Clear probes unexpectedly covered per engine | 0/194 | 0/194 |
| Entry JS, bytes raw / gzip | 190,516 / 72,723 | 190,516 / 72,724 |
| Initial requests, raw / gzip | 5 · 420,177 / 217,696 | 5 · 420,177 / 217,695 |
| Regional JSON, raw / gzip | 17,760 / 1,972 | 24,517 / 2,544 |
| All four deferred city files, raw / gzip | 298,057 / 100,097 | 304,814 / 100,668 |
| Offline inventory, raw / gzip | 88 · 2,208,789 / 1,054,796 | 88 · 2,215,792 / 1,055,455 |
| Cold clocks / cache ready, median ms | 607.5 / 3,668 | 529 / 3,546 |
| Six-card profile save / add, median synchronous ms | 18.8 / 17.3 | 11.9 / 16.9 |
| 32-card profile save / add, median synchronous ms | 33.7 / 28.0 | 29.0 / 29.1 |

The entry and expanded data gates remain 191,761 / 72,940 and 320,000 / 120,000 bytes. No budgets changed. The six gallery files are under docs only. Measured cache growth is 7,003 raw bytes and 659 gzip bytes. Individual gzip values include build-version noise. The regional pack adds exactly 572 compressed bytes.

### Performance method

Production builds on the same Linux host, Node 24.24.0, Chromium 158.0.8127.0. Run from the candidate checkout with the original build at `../before/dist`. `python tests/browser/startup.py . ../before/dist` alternates six cold contexts per build with the harness latency and bandwidth model. `python tests/browser/card_bench.py . ../before/dist` checks edit/add costs and reuse. All 6 or 32 original SVG nodes survived. Timing is sensitive to host scheduling. The small data-only change does not establish a startup speedup.

Time scrubbing and 25 step clicks on six regional cards (Katowice, Tianjin, Hangzhou, Wieliczka, Nanning, Wrocław) were followed by 3 s of playback at 1280 × 1200. In baseline/candidate/candidate/baseline order, synchronous click medians were 12.0 / 16.5 / 8.9 / 11.1 ms. Frame p50 was 16.7 ms in all four runs. Frame p95 was 33.4 / 33.4 / 16.8 / 33.3 ms. All six mask nodes were reused. The checks include layout and scheduling overhead, not an isolated cost for mask composition.

Two runs of `python tests/browser/frames.py . ../before/dist` during other tests gave six-core-card p95 of 50.0 → 33.4 ms and 33.4 → 33.4 ms. At 32 core cards, p95 went from 66.7 → 83.3 ms and 83.3 → 66.7 ms, with long task counts of 13 → 18 and 14 → 12. This variance warrants reporting both runs. These core controls do not load regional artwork.

An isolated repeat after the other suites exited measured six cards at 141 → 140 frames over 3 s, p50 16.7 → 16.7 ms and p95 33.4 → 33.4 ms. At 32 cards, 73 → 70 frames, p50 33.4 → 33.4 ms, p95 50.1 → 66.7 ms and 6 → 5 long tasks. These figures do not establish an improvement in heavy-grid tail latency. The regional data is deferred, and the export viewport runs only during PNG export.

## Geometry and browser evidence

- Generation and release verification check M/L/H/V/Q/A/Z in the supported authoring subset, including relative coordinates, subpaths, actual quadratic and arc bounds, signed area, closed solids, catalogue resolution and alias equality. Unit negatives cover missing, blank, truncated, invalid, reverse-wound, degenerate and out-of-bounds shapes, mismatched aliases and missing references. The signed area check alone cannot certify shape semantics.
- In Chromium 158.0.8127.0 and Playwright WebKit 26.5, each of the 47 real card SVGs was checked with a uniform light across [independent points](tests/fixtures/artwork-points.json). Removing the fill reproduced failures on 46 drawings. Wieliczka's thin structural members are already inside stroke coverage. Replacing the arched bridge by a solid cap failed the independently marked opening control.
- A separate 3× raster sweep used the card's actual rays, lunar icon and phase path at 11 horizontal positions per body, four y values (13, 27, 35.5, 40) and three measured offsets. The screen CTM relative to the SVG yielded 0, −17.040224 and −21 user units in compact, half-time animation and ordinary states. Four lunar rotations were sampled. The 12,408 placements per engine were batched into composite sweeps. A second Canvas paint of the same source paths checked the SVG compositor, not the artistic choice of the paths. The hand-picked points address the latter.
- Among bright reference pixels (alpha ≥220), check clear and opaque neighborhoods away from antialiasing edges with one raster-pixel cardinal margin and tolerance 10/255. Chromium checked 131,729 hidden and 3,500,608 clear pixels. WebKit checked 131,973 hidden and 3,504,746 clear pixels. Zero unexpected leaks or overmasking in this coverage. Independent point bounds are ≤10 and ≥245.
- PNG pairs use the real download twice, first unmodified and then with colored test lights inside the same mask. Check decoded pixel changes at DOM-projected coordinates, ≤3 channel levels for covered points and ≥12 for clear controls. Verify distinct IDs, local references, exact masks, offsets and offscreen cards. Chromium sampled every drawing. WebKit repeated Katowice, Tianjin, Lhasa, Wieliczka, Taiyuan and Sopot at every width. The first export run exposed an invalid sky control exactly on the Harbin spire. The replacement at (153,12) is open sky, and no tolerance was relaxed.
- The matrix uses 1280 expanded light (June 21 04:00), 320 compact dark (December 21 10:40), 768 expanded dark (March 20 22:15) and 390 compact light (September 23 16:30), all in 2027 UTC. Real captures include Hangzhou's near-horizon Sun at (38.12,39.02), Guangzhou near transit at (163.73,13.18), Wieliczka's March Moon at (197.98,21.07) and Fuzhou's September Moon at (97.59,33.25). Dates sample seasonal conditions and changing lunar limbs, not exact equinox or solstice instants.
- The six-city core control used CAN, LON, NYC, PAR, SYD and WAW. Settled full-grid and sky-only screenshots matched byte for byte at 390 and 1280 in both modes, with reduced motion and the pointer outside the cards. A first unsynchronized compact capture differed despite identical SVG markup. The fixed-state repeat matched in all eight comparisons.
- Both engines exercised a regional-only fetch failure, stable fallback heights, online retry, first offline mixed core/CN/PL/alias navigation, PNG and minimal-mode hiding. Chromium used network-offline mode. WebKit used a failing local origin. A real cache upgrade from the baseline loaded the new Tianjin and Katowice masks in a fresh offline tab. No physical iOS or Android hardware was tested. This is sampled browser evidence, not a universal guarantee across devices or every celestial position.

## Verification and release

Baseline [4bdc10d](https://github.com/Everyday-Kit/TimeAtlas/commit/4bdc10db1b81d4b5a65c0a4197606ce68b41bd45) built locally as 270102-366. The preceding live version was 270102-365 because the planning commit was documentation only. Stages on main were [P0](https://github.com/Everyday-Kit/TimeAtlas/commit/2fced2da82dc43b17aec0bc078418b79d24d2a3d), [P1](https://github.com/Everyday-Kit/TimeAtlas/commit/2534d96109f5c8d8475fe7464a3ccb57877ef10e), [P2](https://github.com/Everyday-Kit/TimeAtlas/commit/205aa40b8565ab8f88771ce4140824b0b874f2ee), [P3](https://github.com/Everyday-Kit/TimeAtlas/commit/4592cb589da4f01bf865db461071fbd481fd747b) and [P4 release](https://github.com/Everyday-Kit/TimeAtlas/commit/6f3599e8d0b8664f1812de7bab49dbe5d376f8bb). P5 records acceptance and cleans up planning files without another application release.

| Check | Result |
|---|---|
| `npm ci`, `npm run check`, `npm test` | Both TypeScript projects passed. 123/123 unit tests, 0 skipped |
| `node scripts/cities.mjs` twice | Four identical generated files, 3,182 CN and 1,038 PL rows |
| `npm run build`, `node scripts/verify.mjs` | 270102-371 passed. Rebuilt release tree and candidate dist matched byte for byte, including worker |
| `python scripts/test_holiday_names.py`, `python scripts/holidays_build.py --check` | 5/5 tests. No changed calendar files. Existing announcement and coverage warnings remain unrelated to artwork |
| `TIMEATLAS_JOBS=3 sh scripts/regression.sh --built ../before/dist` | 38/38 including annual data, geometry, update and both event engines. Independent scheduling, no skips |
| `python tests/browser/artwork_export.py .` and `python tests/browser/artwork_offline.py .` | 2/2 new suites run independently and added to the runner, giving 40/40 in total |

The full runner started with P4 application changes in the working tree at 270102-370. Its 88 payloads matched the committed release after normalizing version labels and generated chunk filenames. The complete committed build, worker upgrade from 270102-366, geometry, decoded PNGs, regional recovery and offline distribution were rechecked with 270102-371. Local browser commands used the existing Chromium executable through `CHROMIUM` and the installed Playwright WebKit engine. No test was removed or budget raised.

**Published and verified on 2027-01-02 (UTC+8).** [Publish TimeAtlas #184](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/53201711772) completed verification and Pages deployment. The quick workflow skips the optional hosted audit. The independent live audit (`python tests/browser/live.py`) matched all 88 published SHA-256 digests, 2,215,792 bytes, directory entry and exact service worker for 270102-371. Worker SHA-256 was `dc221ab1c95f90c79e5bfffb7de8f8cce489ded54578c4b1ad85116b41cb95d8`.

Chromium opened the [live six-city fixture](https://everyday-kit.github.io/TimeAtlas/?s=1.CN0XC-PL24.KB-CN461-PL12.WI-CN12X-PL22.SO:ti5i1s) at 1280 × 850, compared all six DOM fills with the release pack, and passed expanded PNG pixel checks. The first offline attempt timed out because the test browser did not trust the workspace proxy certificate for worker installation. A fresh, isolated browser profile with the workspace CA trusted and TLS verification enabled reached 88/88 cached responses. With the original tab closed and network disabled, the worker served the same link in a new tab. All six fills and the compact PNG download passed again. No production workaround was needed.


## Drawing ledger

Each row passed the structural and clear reference points in Chromium and WebKit and the paired Chromium PNG test. The two outside-sky controls (18,12) and (337,76) apply to every row. A point on a post may be covered by the stroke alone. The clear samples include air and actual openings. The [six contact sheets](docs/artwork/README.md) use the diagnostic Sun and Moon centers below. The PNG column identifies the viewport and layout for the per-drawing download. See the separate six-subject WebKit matrix above.

| # | ID | Subject | Locality · token | Solid probes | Clear probes | Sun / Moon | PNG |
|---:|---|---|---|---|---|---|---|
| [01](docs/artwork/sheet-1.webp) | CN-TJ | Haihe Bridge | Tianjin · CN0XC | 170,50 · 134,60 | 180,69 · 160,39 | 170,44 / 180,69 | 1280 E light |
| [02](docs/artwork/sheet-1.webp) | CN-HE | Great Wall | Shijiazhuang · CN105 | 121,40 · 243,41 · 180,76 | 183,48 · 103,34 | 121,34 / 243,41 | 1280 E light |
| [03](docs/artwork/sheet-1.webp) | CN-SX | Ancient City Gate | Taiyuan · CN12X | 180,44 · 75,58 · 275,72 · 301,59 | 180,78 · 89,55 | 180,38 / 180,78 | 1280 E light |
| [04](docs/artwork/sheet-1.webp) | CN-NM | Grassland Yurt | Hohhot · CN15P | 180,48 · 180,35 · 122,71 | 158,34 · 96,57 | 180,42 / 146,61 | 1280 E light |
| [05](docs/artwork/sheet-1.webp) | CN-LN | Mukden Palace | Shenyang · CN1MD | 180,45 · 80,59 | 180,78 · 102,61 | 180,39 / 180,78 | 1280 E light |
| [06](docs/artwork/sheet-1.webp) | CN-JL | Changbai Mountains | Changchun · CN1P5 | 121,42 · 75,58 · 301,59 | 96,43 · 184,50 | 121,36 / 75,58 | 1280 E light |
| [07](docs/artwork/sheet-1.webp) | CN-HL | Harbin Cathedral | Harbin · CN1RX | 173,33 · 116,38 · 244,38 | 135,51 · 216,38 | 173,27 / 116,38 | 1280 E light |
| [08](docs/artwork/sheet-1.webp) | CN-JS | Canal Bridge | Nanjing · CN2GX | 170,50 · 63,58 | 180,72 · 85,62 | 170,44 / 180,72 | 1280 E light |
| [09](docs/artwork/sheet-1.webp) | CN-ZJ | West Lake Pagoda | Hangzhou · CN2JP | 180,35 · 180,52 · 166,73 | 151,47 · 204,51 | 180,29 / 166,73 | 320 C dark |
| [10](docs/artwork/sheet-2.webp) | CN-AH | Huangshan | Hefei · CN2MH | 121,40 · 242,43 · 98,60 | 155,48 · 223,38 | 121,34 / 242,43 | 320 C dark |
| [11](docs/artwork/sheet-2.webp) | CN-FJ | Tulou | Fuzhou · CN2P9 | 180,39 · 109,65 · 239,51 | 141,26 · 276,56 | 180,33 / 109,65 | 320 C dark |
| [12](docs/artwork/sheet-2.webp) | CN-JX | Tengwang Pavilion | Nanchang · CN2S1 | 180,36 · 180,50 · 148,73 · 180,80 | 148,43 · 216,39 | 180,30 / 148,73 | 320 C dark |
| [13](docs/artwork/sheet-2.webp) | CN-SD | Mount Tai | Jinan · CN2UT | 180,44 · 121,40 · 180,77 | 145,37 · 229,32 | 180,38 / 121,40 | 320 C dark |
| [14](docs/artwork/sheet-2.webp) | CN-HA | Songyue Pagoda | Zhengzhou · CN35X | 180,34 · 240,59 | 211,49 · 221,75 | 180,28 / 240,59 | 320 C dark |
| [15](docs/artwork/sheet-2.webp) | CN-HB | Yellow Crane Tower | Wuhan · CN38P | 180,34 · 275,58 · 75,72 | 225,60 · 103,69 | 180,28 / 275,58 | 320 C dark |
| [16](docs/artwork/sheet-2.webp) | CN-HN | Yuelu Academy | Changsha · CN3BH | 180,45 · 275,59 | 180,78 · 259,62 | 180,39 / 180,78 | 320 C dark |
| [17](docs/artwork/sheet-2.webp) | CN-GX | Karst Peaks | Nanning · CN3H1 | 166,21 · 79,38 · 244,49 · 300,64 | 119,56 · 215,45 | 166,15 / 79,38 | 768 E dark |
| [18](docs/artwork/sheet-2.webp) | CN-HI | South Coast | Haikou · CN3JT | 252,39 · 210,40 · 91,60 · 108,67 · 241,60 | 98.5,68 · 185,51 · 214,60 | 252,33 / 210,40 | 768 E dark |
| [19](docs/artwork/sheet-3.webp) | CN-GZ | Mountain Bridge | Guiyang · CN40H | 170,50 · 72,59 · 287,59 | 180,71 · 102,62 | 170,44 / 180,71 | 768 E dark |
| [20](docs/artwork/sheet-3.webp) | CN-YN | Dali Pagodas | Kunming · CN439 | 180,36 · 118,39 · 242,39 | 142,55 · 215,45 | 180,30 / 118,39 | 768 E dark |
| [21](docs/artwork/sheet-3.webp) | CN-XZ | Palace Terraces | Lhasa · CN461 | 180,35 · 139,56 · 102,77 | 140,37 · 99,58 | 180,29 / 139,56 | 768 E dark |
| [22](docs/artwork/sheet-3.webp) | CN-SN | Wild Goose Pagoda | Xi'an · CN4PH | 180,21 · 161,48 · 180,60 | 162,21 · 202,35 | 180,15 / 170,59 | 768 E dark |
| [23](docs/artwork/sheet-3.webp) | CN-GS | Jiayu Pass | Lanzhou · CN4S9 | 180,45 · 118,66 · 216,58 | 180,79 · 120,46 | 180,39 / 180,79 | 768 E dark |
| [24](docs/artwork/sheet-3.webp) | CN-QH | Qinghai Lake | Xining · CN4V1 | 121,40 · 242,41 | 139,40 · 182,51 | 121,34 / 242,41 | 768 E dark |
| [25](docs/artwork/sheet-3.webp) | CN-NX | Western Xia Tombs | Yinchuan · CN4XT | 180,34 · 168,50 · 194,67 | 160,32 · 207,44 | 180,28 / 177,59 | 390 C light |
| [26](docs/artwork/sheet-3.webp) | CN-XJ | Tian Shan | Urumqi · CN50L | 121,40 · 45,58 · 312,59 | 131,35 · 295,46 | 121,34 / 45,58 | 390 C light |
| [27](docs/artwork/sheet-4.webp) | PL-08 | Vineyards | Lubniewice · PL08.LU | 132,53 · 182,70 | 75,75 · 148,50 | 132,47 / 182,70 | 390 C light |
| [28](docs/artwork/sheet-4.webp) | PL-16 | Piast Tower | Branice · PL16.BR | 180,28 · 75,59 · 275,59 | 150,43 · 208,26 | 180,22 / 75,59 | 390 C light |
| [29](docs/artwork/sheet-4.webp) | PL-18 | Carpathian Church | Kołaczyce · PL18.KO | 148,37 · 121,41 · 192,53 | 165,43 · 202,39 | 148,31 / 121,41 | 390 C light |
| [30](docs/artwork/sheet-4.webp) | PL-20 | Primeval Forest | Kleszczele · PL20.KL | 166,49 · 199,61 · 115,59 · 227,59 · 75,71 | 171,76 · 136,67 · 205,43 | 166,43 / 171,76 | 390 C light |
| [31](docs/artwork/sheet-4.webp) | PL-24 | Mining Heritage | Janów · PL24.JA | 232,36 · 114,61 · 162,72 · 180,36 | 175,20 · 182,42 · 199,49 | 232,30 / 114,61 | 390 C light |
| [32](docs/artwork/sheet-4.webp) | PL-26 | Holy Cross Monastery | Bodzentyn · PL26.BO | 86,36 · 132,53 · 284,59 | 105,67 · 180,52 | 86,30 / 132,53 | 390 C light |
| [33](docs/artwork/sheet-4.webp) | PL-28 | Masurian Lakes | Miłakowo · PL28.MI | 91,59 · 112,68 · 130,62 · 231,56 | 180,79 · 193,48 | 91,53 / 180,79 | 1280 E light |
| [34](docs/artwork/sheet-5.webp) | town-Białystok | Branicki Palace | Białystok · PL20.BI | 180,31 · 98,77 · 257,76 · 301,59 | 132,55 · 217,41 | 180,25 / 98,77 | 1280 E light |
| [35](docs/artwork/sheet-5.webp) | town-Malbork | Brick Castle | Malbork · PL22.MA | 180,33 · 137,59 · 231,69 | 180,79 · 151,32 | 180,27 / 180,79 | 1280 E light |
| [36](docs/artwork/sheet-5.webp) | town-Gdańsk | Harbour Crane | Gdańsk · PL22.GD | 170,41 · 232,41 · 201,51 · 91,62 | 201,82 · 201,38 | 170,35 / 232,41 | 1280 E light |
| [37](docs/artwork/sheet-5.webp) | town-Sopot | Pier | Sopot · PL22.SO | 180,37 · 181,58 · 83,67.5 | 76,77 · 133,55 | 180,31 / 76,77 | 1280 E light |
| [38](docs/artwork/sheet-5.webp) | town-Katowice | Spodek | Katowice · PL24.KB | 179,39 · 164,56 · 180,74 | 180,83 · 137,32 | 179,33 / 200,54 | 1280 E light |
| [39](docs/artwork/sheet-5.webp) | town-Wieliczka | Salt Mine | Wieliczka · PL12.WI | 180,36 · 165,61 · 152,66 | 175,20 · 185,30 · 181,42 · 164,49 · 170,73 | 180,24 / 169,52 | 1280 E light |
| [40](docs/artwork/sheet-5.webp) | town-Lublin | Castle Keep | Lublin · PL06.LN | 180,30 · 170,52 · 129,63 | 180,79 · 152,51 | 180,24 / 180,79 | 1280 E light |
| [41](docs/artwork/sheet-6.webp) | town-Łódź | Textile Mill | Łódź · PL10.LO | 232,33 · 113,61 · 156,73 | 141,44 · 199,53 | 232,27 / 113,61 | 320 C dark |
| [42](docs/artwork/sheet-6.webp) | town-Zakopane | Mountain Chalet | Zakopane · PL12.ZA | 180,35 · 121,44 · 80,58 · 180,73 | 211,42 · 149,47 | 180,29 / 121,44 | 320 C dark |
| [43](docs/artwork/sheet-6.webp) | town-Poznań | Renaissance Town Hall | Poznań · PL30.PN | 180,23 · 180,41 · 132,52 | 166,33 · 214,48 | 180,17 / 132,52 | 320 C dark |
| [44](docs/artwork/sheet-6.webp) | town-Rzeszów | Town Hall | Rzeszów · PL18.RZ | 178,36 · 178,72 · 132,54 | 191,38 · 153,47 | 178,30 / 178,72 | 320 C dark |
| [45](docs/artwork/sheet-6.webp) | town-Szczecin | Waterfront | Szczecin · PL32.SN | 273,37 · 91,61 · 132,54 | 253,64 · 110,49 | 273,31 / 91,61 | 320 C dark |
| [46](docs/artwork/sheet-6.webp) | town-Toruń | Gothic Old Town | Toruń · PL04.TO | 100,38 · 257,38 · 132,54 | 116,42 · 243,47 | 100,32 / 257,38 | 320 C dark |
| [47](docs/artwork/sheet-6.webp) | town-Wrocław | Twin Cathedral Towers | Wrocław · PL02.WR | 126,37 · 234,37 · 180,47 | 180,73 · 148,39 | 126,31 / 180,73 | 320 C dark |


The additional aliases PL-02 → Wrocław, PL-04 → Toruń, PL-06 → Lublin, PL-10 → Łódź, PL-22 → Gdańsk, PL-30 → Poznań and PL-32 → Szczecin passed deep equality including filled masks. Seven other regions continue to use core illustrations.

## Resource fingerprints

The [six archival hashes](tests/fixtures/legacy.sha256) and [112 individual core, 54 visible and two catalogue fingerprints](tests/fixtures/artwork-baseline.json) are SHA-256. Record hashes use compact JSON serialization in original field order. Country files are measured before the release version field is appended. The six **distributed** JSON bundles below are byte-identical across the two builds after the existing release compaction.

| Bundle | SHA-256 |
|---|---|
| africa.json | `a37d6b960fdbd64cf2576c5633369dcbce8b78010af68a5e1dd6c114f77467dc` |
| america.json | `ceb89f111293ef8e74f70655f47cbb3e92201c0603ab0c424535c2de35659c2a` |
| asia.json | `ff95494836ed08305654dd230369675cb2cc32b1a116705cc9ba22a335a77aab` |
| east.json | `301a01dfa696fee443f9712604b50ef2721e9978b5c44311689b7095043c6bc4` |
| europe.json | `5a7f27b73a3e0ac463da31a1e37cfa8509190076e0de1495c3db2449d2e7e0b0` |
| pacific.json | `172764b479bbbe129071edadc24eaea64ff4aad206ad53ef50d1bbad8fd5c060` |
