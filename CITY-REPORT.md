# TimeAtlas city expansion

Release **270102-359** · [Four-clock meeting](https://everyday-kit.github.io/TimeAtlas/?s=1.CAN.TH-SHA.PD-KRK-PL12.WI:thunxc:d1o) · [Full validation](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/53190557581)

## Scope and decisions

The catalogue grew from 112 to **4,324** selectable places. The two inventories account for 4,220 distinct source rows, including eight existing clocks. The net addition is 3,176 Chinese and 1,036 Polish locations. Another 25 regional clocks, 105 fixed offsets and the browser fallback remain separate.

The owner authorized a separate offline allowance and a pre-launch change to existing links. The original codes remain convenient for core clocks. Timed links that used dots as field separators must be recreated. The city release originally used `-` between clocks, `.` inside a clock token and positional `~` fields. The subsequent pre-launch codec uses tagged `:` fields instead; example links below use that new grammar. The validation figures in this report describe the original city release. The version is still v1. [Code specification](docs/city-code-spec.md) · [Ranking](docs/city-search-ranking.md) · [Source dates, credits and refresh](docs/city-data-model.md)

## Reconciliation

All source counts below refer to the listed snapshots. Source matching used published inventory copies and separate coordinates. This is not a live administrative register. The build and the external reconciliation script found zero missing IDs, duplicate IDs, unresolved codes or missing coordinates in scope. Existing codes, fixed offsets and numeric QR mappings are independent of display order.

### China

The 31-province list as of 31 Dec 2025 matched all 3,209 code/name pairs in an independent second copy. The 27 non-municipal province rows supply region context only. The four municipalities, 333 prefectural units and 2,845 county-level units give 3,182 selectable records. No townships or villages are included. A newer complete annual inventory was unavailable for verification. The numbers below are dated to the verified snapshot.

| County-level kind | Count |
| --- | ---: |
| County | 1301 |
| District | 976 |
| County-level city | 397 |
| Autonomous county | 117 |
| Banner | 49 |
| Autonomous banner | 3 |
| Forest district | 1 |
| Special district | 1 |

The 32 units without a prefecture in this snapshot use provincial namespaces in Henan, Hubei, Hainan and Xinjiang. Four direct municipalities are selectable roots. A shared seat accounts for each of the 60 repeated prefecture/county coordinate pairs. County points are unique within the county set. Keep row 350527 on Taipei civil and public calendar rules. This expansion leaves the existing HK, Macao and Taiwan clocks unchanged.

| ISO | Region | Municipal or prefectural roots | County level | Regional artwork |
| --- | --- | ---: | ---: | --- |
| CN-BJ | Beijing | 1 | 16 | PEK (core) |
| CN-TJ | Tianjin | 1 | 16 | Haihe Bridge |
| CN-HE | Hebei | 11 | 167 | Great Wall |
| CN-SX | Shanxi | 11 | 117 | Ancient City Gate |
| CN-NM | Inner Mongolia | 12 | 103 | Grassland Yurt |
| CN-LN | Liaoning | 14 | 100 | Mukden Palace |
| CN-JL | Jilin | 9 | 60 | Changbai Mountains |
| CN-HL | Heilongjiang | 13 | 121 | Harbin Cathedral |
| CN-SH | Shanghai | 1 | 16 | SHA (core) |
| CN-JS | Jiangsu | 13 | 95 | Canal Bridge |
| CN-ZJ | Zhejiang | 11 | 90 | West Lake Pagoda |
| CN-AH | Anhui | 16 | 104 | Huangshan |
| CN-FJ | Fujian | 9 | 84 | Tulou |
| CN-JX | Jiangxi | 11 | 100 | Tengwang Pavilion |
| CN-SD | Shandong | 16 | 136 | Mount Tai |
| CN-HA | Henan | 17 | 157 | Songyue Pagoda |
| CN-HB | Hubei | 13 | 103 | Yellow Crane Tower |
| CN-HN | Hunan | 14 | 122 | Yuelu Academy |
| CN-GD | Guangdong | 21 | 122 | CAN (core) |
| CN-GX | Guangxi | 14 | 111 | Karst Peaks |
| CN-HI | Hainan | 4 | 25 | South Coast |
| CN-CQ | Chongqing | 1 | 37 | CKG (core) |
| CN-SC | Sichuan | 21 | 183 | CTU (core) |
| CN-GZ | Guizhou | 9 | 88 | Mountain Bridge |
| CN-YN | Yunnan | 16 | 129 | Dali Pagodas |
| CN-XZ | Tibet | 7 | 74 | Palace Terraces |
| CN-SN | Shaanxi | 10 | 107 | Wild Goose Pagoda |
| CN-GS | Gansu | 14 | 86 | Jiayu Pass |
| CN-QH | Qinghai | 8 | 44 | Qinghai Lake |
| CN-NX | Ningxia | 5 | 22 | Western Xia Tombs |
| CN-XJ | Xinjiang | 14 | 110 | Tian Shan |

Guangzhou keeps CAN. All 11 districts are separately selectable with distinct points.

| District | Code | Latitude | Longitude |
| --- | --- | ---: | ---: |
| 荔湾区 | CAN.LW | 23.1156 | 113.2383 |
| 越秀区 | CAN.YX | 23.1253 | 113.2653 |
| 海珠区 | CAN.HZ | 23.1006 | 113.2522 |
| 天河区 | CAN.TH | 23.1200 | 113.3908 |
| 白云区 | CAN.BY | 23.1422 | 113.2606 |
| 黄埔区 | CAN.HP | 23.1069 | 113.4253 |
| 番禺区 | CAN.PY | 22.9357 | 113.3552 |
| 花都区 | CAN.HD | 23.3772 | 113.1961 |
| 南沙区 | CAN.NS | 22.7797 | 113.4514 |
| 从化区 | CAN.CH | 23.6305 | 113.6651 |
| 增城区 | CAN.ZC | 23.3528 | 113.7831 |

### Poland

The 17 Jul 2026 SIMC file yields 1,026 RM 96 localities. Twelve promotions under §3 of Dz.U. 2026 poz. 1023 give **1,038** towns on 1 Jan 2027. This calculation uses the July identifiers and the enacted status changes. It does not claim a January SIMC download. The cities share Europe/Warsaw and national holiday rules. Independent towns have no artificial city parent. A reliable Chinese exonym is used where available. Other labels retain local spelling and Unicode diacritics.

| ISO | Voivodeship | Towns | Included promotions | Regional artwork |
| --- | --- | ---: | --- | --- |
| PL-02 | Dolnośląskie | 93 | — | Twin Cathedral Towers |
| PL-04 | Kujawsko-Pomorskie | 57 | Choceń | Gothic Old Town |
| PL-06 | Lubelskie | 59 | Milejów | Castle Keep |
| PL-08 | Lubuskie | 44 | — | Vineyards |
| PL-10 | Łódzkie | 60 | — | Textile Mill |
| PL-12 | Małopolskie | 64 | — | KRK (core) |
| PL-14 | Mazowieckie | 115 | Rzekuń | WAW (core) |
| PL-16 | Opolskie | 38 | — | Piast Tower |
| PL-18 | Podkarpackie | 58 | Czudec, Wielopole Skrzyńskie, Żołynia, Gorzyce | Carpathian Church |
| PL-20 | Podlaskie | 43 | Mielnik, Bakałarzewo, Filipów | Primeval Forest |
| PL-22 | Pomorskie | 43 | — | Harbour Crane |
| PL-24 | Śląskie | 75 | — | Mining Heritage |
| PL-26 | Świętokrzyskie | 51 | — | Holy Cross Monastery |
| PL-28 | Warmińsko-Mazurskie | 50 | — | Masurian Lakes |
| PL-30 | Wielkopolskie | 122 | Kobyla Góra, Kazimierz Biskupi | Renaissance Town Hall |
| PL-32 | Zachodniopomorskie | 66 | — | Waterfront |

### Coordinate audit and limitations

The manual audit tool matched 3,575 GeoNames administrative or place references and 629 populated-place proxies against GeoNames dumps. It listed eight unchanged core points and eight separately cited coordinate facts for review. Data uses WGS84 rounded to four decimal places for new clocks. This precision does not imply that a point identifies a building or an observer. Some places represent extensive areas. Use an authorized position for site-specific observations.

A separate proximity check found 3,178 matching administrative keys in the older weather reference. Four discrepancies exceeded 50 km. Its 460302 entry names Nansha instead of Xisha. The registry uses the verified code list and separate points for the two districts. Gaize, Zhongba and Urad Rear Banner use GeoNames ADM3 references 1281200, 1279461 and 2034286, about 127, 74 and 61 km from the weather points. These are administrative reference points, not guaranteed seats. No coordinate from the weather list was relabelled as WGS84.

## Artwork

The figures below describe the original city expansion. For the subsequent filled masks, measured pack growth, alias verification and exports, see the [regional artwork acceptance report](ARTWORK-REPORT.md).

Dedicated art wins, followed by an illustrated actual parent and then the current region. All 47 regions have assignments, so the ordinary fallback skyline is unnecessary for a complete pack. Regional motifs identify a representative subject of the region. They do not locate a monument in every town. Namespaces never select a landmark.

The 112 core illustrations remain intact. The 63 requested assignments comprise 31 mainland regional, 16 Polish regional and 16 Polish city assignments. Seven regions and two Polish city assignments reuse core artwork. The new bundle contains 54 lookup entries with 47 distinct paths. Seven Polish regional entries deliberately share city paths. The bundle costs 17,760 bytes raw and 1,972 gzip. These are original path motifs in the existing 360 × 105 outline renderer. No new fonts, bitmap downloads or external SVG resources.

| Dedicated Polish city | Code | Subject |
| --- | --- | --- |
| Białystok | PL20.BI | Branicki Palace |
| Gdańsk | PL22.GD | Harbour Crane |
| Katowice | PL24.KB | Spodek |
| Kraków | KRK | Existing skyline |
| Lublin | PL06.LN | Castle Keep |
| Malbork | PL22.MA | Brick Castle |
| Poznań | PL30.PN | Renaissance Town Hall |
| Rzeszów | PL18.RZ | Town Hall |
| Sopot | PL22.SO | Pier |
| Szczecin | PL32.SN | Waterfront |
| Toruń | PL04.TO | Gothic Old Town |
| Warszawa | WAW | Existing skyline |
| Wieliczka | PL12.WI | Salt Mine |
| Wrocław | PL02.WR | Twin Cathedral Towers |
| Zakopane | PL12.ZA | Mountain Chalet |
| Łódź | PL10.LO | Textile Mill |

## Sharing and offline behavior

- [Live cities](https://everyday-kit.github.io/TimeAtlas/?s=1.CAN.TH-SHA.PD-KRK-PL12.WI) and [fixed meeting](https://everyday-kit.github.io/TimeAtlas/?s=1.CAN.TH-SHA.PD-KRK-PL12.WI:thunxc:d1o) keep Home first. The latter is 08:00–09:00 UTC on 4 Jan 2027. Tianhe and Pudong show 16:00–17:00. Kraków and Wieliczka show 09:00–10:00. The July fixture moves Poland to 10:00–11:00. At 20:00 UTC in January the Chinese civil date is one day ahead.
- The mixed link survives reshare and a scan of the actual exported PNG. QR output for expanded locations keeps the readable URL. Core fragment encoding remains available. The tests include a 501-clock round trip, excess QR capacity, invalid separators, unknown IDs, duplicates, lower case and cross-date instants.
- The picker displays at most 50 city buttons per page. No permission is requested for timezone ranking. Data resolves before restoring a linked or saved locality. A missing required resource prevents destructive session writes. A partial picker can still use a healthy country. The next opening retries. Offline guarantees start only after complete preparation.
- Settings backups remain schema 3. Itineraries remain v1. Public URLs do not carry private profile notes, schedules or device coordinates. Each locality uses its own position and a separately resolved public calendar. Personal calendars retain their own IDs.

## Performance and offline inventory

| Production measure | Before 270102-353 | After 270102-359 | Change |
| --- | ---: | ---: | ---: |
| Entry JS bytes | 191,761 | 190,093 | −1,668 |
| Entry JS gzip | 72,940 | 72,562 | −378 |
| First-screen files | 5 | 5 | 0 |
| First-screen bytes | 421,067 | 419,716 | −1,351 |
| First-screen transfer gzip | 218,020 | 217,530 | −490 |
| Offline resources | 83 | 88 | +5 |
| Offline response bytes | 1,900,833 | 2,208,005 | +307,172 |
| Offline gzip | 950,584 | 1,054,512 | +103,928 |
| Chromium Cache Storage estimate | 1,936,832 | 2,246,136 | +309,304 |
| Original artwork raw / gzip | 144,296 / 38,373 | 144,296 / 38,373 | 0 |

First-screen totals compare the same dependency set, index HTML, entry JS, entry CSS and two fonts. The local server uses Python gzip level 6 per response. The entry and offline gates use Node gzip per file. Cache Storage includes browser overhead and varies by client. The service worker itself sits outside its own inventory. All 88 current response hashes and the six byte-identical core art bundles were independently checked.

| New offline data | Raw bytes | Gzip bytes |
| --- | ---: | ---: |
| CN | 226,759 | 77,770 |
| PL | 52,889 | 19,924 |
| SVG paths | 17,760 | 1,972 |
| Credits | 649 | 431 |
| Total | 298,057 | 100,097 |

Only these four data files receive a separate allowance of 320,000 raw and 120,000 gzip bytes. The extra JS file is the deferred QR codec, charged against the existing application allowance. The first implementation increased the isolated desktop clock median by 18.5 ms and added 2,330 gzip bytes to the initial transfer. Moving sharing actions into the existing tools module and loading QR decoding only for a fragment or export removed that increase in bytes. The entry ceiling was tightened from 210,000 / 82,000 to the pre-change 191,761 / 72,940. A normal launch requests no country shard, tools or QR codec before interaction. A saved group or URL referencing expanded places waits for the relevant countries.

### Picker latency and memory

Chromium 158 used a fresh six-clock session in Shanghai, desktop and 390 × 844 touch emulation. After offline readiness, disconnect, open Add Clocks and force the first list layout. Wait for 87 pages. Issue 36 input events cycling through `an`, `Krakow`, `Tianhe`, `a`, `广东` and `London`. Include layout in the first input metric and wait two animation frames for the visible proxy. Each p95 is the 35th ordered sample. Cold opening and heap samples are diagnostics from a single run per profile.

| Measurement | Desktop before | Desktop after | Mobile before | Mobile after |
| --- | ---: | ---: | ---: | ---: |
| First picker layout, ms | 54.8 | 30.1 | 42.9 | 35.4 |
| Entire cached catalogue ready, ms | 62.7 | 112.1 | 48.8 | 131.3 |
| Input through layout p95, ms | 27.2 | 17.6 | 14.9 | 17.3 |
| Input through two frames p95, ms | 34.8 | 30.0 | 29.4 | 30.2 |
| Script duration by clock paint, ms | 75.6 | 63.1 | 49.5 | 53.9 |
| JS heap before picker, MB | 2.35 | 2.35 | 2.36 | 2.37 |
| Peak sampled JS heap, MB | 3.46 | 9.38 | 3.34 | 9.40 |
| Retained JS heap, MB | 2.43 | 5.88 | 2.45 | 5.91 |

The isolated 60-query Node test measured 1.18 ms p95 for matching. Warm visible results are below 100 ms. On cold open the first page is immediately usable, but completing a search for a newly added place can exceed 100 ms while the two cached files are decoded and indexed. A user who has never cached the files also depends on the connection. The offline four-clock link painted in 139 ms desktop and 171 ms mobile. Heap figures use CDP Runtime.getHeapUsage after each input, with garbage collection before opening and for retained measurements. This is a sampled lower bound on transient JS memory, excluding renderer and GPU memory. CDP V8CompileDuration returned zero, so an isolated compile time could not be determined. The script measurement includes other page work.

### Paired startup measurements

Chromium 158, Shanghai timezone, six clocks, fresh contexts and the repository test server with a 55 ms delay plus compressed bytes / 420,000 seconds per response. Use `python tests/browser/startup.py . ../base/dist` twice, then the same launches with the mobile context flag in the harness. The comparison uses two batches per profile, 12 alternating launches per build per profile. Clock paint is sampled after the first non-empty time and two animation frames.

| Profile | Clock median before → after | Offline ready median before → after |
| --- | ---: | ---: |
| Desktop | 452.5 → 463.0 ms | 2,919 → 3,066.5 ms |
| 390 px touch | 477.5 → 461.0 ms | 2,976.5 → 3,171.5 ms |

Desktop batches separately measured 448 → 448 and 469.5 → 466 ms. The pooled median is sensitive to the middle values. Mobile batches measured 453.5 → 461 and 496.5 → 471 ms. Matching adjacent old/new trials, the median change was +6 ms desktop and +4.5 ms mobile. Exploratory 95% percentile bootstrap intervals for the paired medians were [−13, +18] and [−46, +26.5] ms respectively, using 10,000 resamples of 12 pairs per profile. Neither establishes a directional shift. Initial transfer decreased. Background preparation took about 0.15–0.20 seconds longer. This is an emulation measurement, with no physical iOS or Android timing guarantee.

## Validation and release trail

- [Baseline](https://github.com/Everyday-Kit/TimeAtlas/commit/98b646c) → [audit](https://github.com/Everyday-Kit/TimeAtlas/commit/6956e5f) → [registry](https://github.com/Everyday-Kit/TimeAtlas/commit/8b51723) → [integration](https://github.com/Everyday-Kit/TimeAtlas/commit/38ab333) → [source checks](https://github.com/Everyday-Kit/TimeAtlas/commit/4b4ced1) → [deferred sharing](https://github.com/Everyday-Kit/TimeAtlas/commit/8803f15) → [release](https://github.com/Everyday-Kit/TimeAtlas/commit/782d5f12ddd73bca8d98e625140f8aacebe596a7).
- The final source passed both TypeScript projects, 118 unit tests, deterministic generation, production build, performance gates, 20 baseline hashes and worker verification. Both mobile widths passed on Chromium 158 and WebKit 26.5 with offline navigation, saved order, search, invalid links, calendar download and PNG. The 320 px test checks that long labels clear the clock in both languages. The CSS fix applies only to expanded places. All 54 new path entries fit the SVG viewBox. Light and dark exported images decoded to their respective original URLs.
- Additional checks covered Tianhe as a saved Home, restoring its private note into an unloaded catalogue, atomic rejection of an unknown backup ID, one failed country and retry, rejection of an incorrect pack version, quota repair and the actual 270102-353 → 270102-359 cache transition.
- During development two tests initially failed due to a test helper name. Both passed after the correction. An in-place rebuild during a later local run produced an update notice in cities and picker. Both passed against the isolated final build. The final release job uses a single immutable artifact for testing and deployment.
- [Final GitHub verification](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/53190557581/job/164714697724) passed 118 unit tests and all 37 checks in the regression summary, including the annual data check, Chromium and WebKit cases, city picker, recovery, migration, sharing, calendars, astronomy and storage.
- [Pages deployment](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/53190557581/job/164719482326) and [production audit](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/53190557581/job/164719595481) succeeded on 2 Jan 2027 Hong Kong time. The published worker matched 270102-359. All 88 live resource hashes, 2,208,005 response bytes and the directory entry matched the tested artifact. The live cache, offline fixed link, compact QR, PNG and reload checks passed. A separate request to the public four-clock meeting returned the same version metadata.

## Maintenance

Check the next annual Chinese inventory and full Polish SIMC as they become available, then repeat the [six-month review](docs/city-data-model.md#refresh-about-every-six-months-or-after-a-material-change) around July 2027. Review administrative reference points separately from legal status. Check slow physical devices before making a cold-index latency guarantee. Keep catalogue loading out of ordinary startup.
