# Location catalogue and manual refresh

See [allocation and sharing](city-code-spec.md), [ranking](city-search-ranking.md) and the [release audit](../CITY-REPORT.md). The repository is the allocation ledger. Ordinary builds do no online lookup.

## Build inputs

UTF-8, tab-separated, no heading. Preserve leading zeroes and empty columns. Each row in `data/cities/{cn,pl}.tsv` has the following fields in order.

| Field | Meaning |
| --- | --- |
| 1 | Six-digit Chinese administrative code or seven-digit SIMC SYM |
| 2 | Immutable public clock token |
| 3 | Current ISO 3166-2 subdivision, keyed in regions.json |
| 4 | Actual selectable parent token or empty |
| 5 | Municipality, prefecture, county-level kind or independent town |
| 6–7 | Chinese label and English or native label. Empty Chinese labels fall back to native spelling |
| 8–9 | Representative latitude then longitude, decimal degrees WGS84, north and east positive |
| 10 | Point provenance, described below |
| 11 | Optional search synonyms joined by a vertical bar |
| 12 | Polish source WOJ + POW + GMI, two digits each, without urban/rural type |

Shared country tables deduplicate regions, kinds and artwork references. Generation converts coordinates to signed ten-thousandths of a degree. Rounding describes storage resolution only. The original eight core records retain their full runtime coordinates, labels and artwork. The registry rows enrich them for search. Localities carry individual positions for astronomy and maps. Their representative points cannot establish legal boundaries, precise building locations or the user's position.

China uses Asia/Shanghai and the mainland public calendar, Poland Europe/Warsaw and the Polish calendar. Evaluate offsets and holidays at the requested instant in local civil time. Registry row 350527 uses the actual Asia/Taipei civil rules and calendar. An inventory assignment has no effect on political status. Existing HK, Macao and Taiwan data remain independent. No local observance is synthesized.

## Source evidence

- [National Geographical Names Database](https://dmfw.mca.gov.cn/XzqhVersionPublish.html), 31 Dec 2025, via [CC0 code list](https://github.com/yescallop/areacodes/blob/325ae56384fd00cb7debd1889e6118449d11e66b/data/2025.txt). Cross-check the six-digit codes and Chinese names against the [second snapshot](https://github.com/LionixQ/administrative-division-code-of-China/blob/a08e4c87b04687b643c089730a75d89e956d99be/RawData/data.csv) using levels 1–3 and right-padding to six digits. Use the second snapshot for verification only. Scope uses the 31 mainland province codes. Province names are metadata except for the four municipalities. Review the next annual publication when available.
- [Statistics Poland, TERYT](https://eteryt.stat.gov.pl/) via [SIMC reference copy](https://github.com/KGPSP/SGR-ANALIZA/blob/main/materialy_referencyjne/teryt-referencyjny-2026-07-17/csv/SIMC_Urzedowy_2026-07-17.csv), 17 Jul 2026 file, RM 96. The extract includes earlier STAN_NA dates. Retain [credit to GUS](https://stat.gov.pl/copyright/). Apply [Dz.U. 2026 poz. 1023, §3](https://www.dziennikustaw.gov.pl/DU/rok/2026/pozycja/1023) effective 1 Jan 2027. The 12 promotions use the matched earlier locality SYMs. Verify them against the next complete SIMC, including any changes of gmina. Do not count other municipal components or villages.
- [GeoNames dumps](https://download.geonames.org/export/dump/), CN, PL and TW, 1 Jan 2027. Adapted and rounded under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `gn:` identifies a place or administrative reference. `seat:` identifies a nearby populated place selected as a seat proxy. Match by name, administration and geography. QWeather China City List v202506200 supplied a separate AD_code proximity check only. Never copy GCJ-02 or BD-09 numbers as WGS84. Proximity and bounding-box tests cannot prove containment. Duplicate city/district seat positions are valid. Investigate duplicate county or town points.
- `legacy` keeps existing core locations. `zh:` and `en:` cite individual coordinate facts on the corresponding Wikipedia language edition. The remainder of the field is the page title, e.g. [Kokdala](https://en.wikipedia.org/wiki/Kokdala) or [Kangbashi](https://zh.wikipedia.org/wiki/康巴什区). Recheck these exceptions manually. No article text, maps or images are embedded. The build copies NOTICE.txt for offline credits. Regional SVG motifs are original project artwork.

### Local verification inputs

| Input | SHA-256 |
| --- | --- |
| 2025.txt | 73520f533c8e3f1aadb3bb55166656a491fb1e7703b2e2172e5694ec8845bab0 |
| SIMC CSV | 316c6446da15f53fef77ae3f28bda60f9c0300120c217eaa4431e1661a018c5a |
| CN.zip | 613f1920a2885a91de9fc811051f13f5d68f0dbce43cd6b08106f63f327754ab |
| PL.zip | 2e137760f9d0f6f18ae8c6fd021d094d9824e55e2522163daff7c6c8798e95a1 |
| TW.zip | 7d5e5d888ee17e726569ebcad258e94a9ee5e425b2e84d4626c349945324c0aa |

## Refresh about every six months or after a material change

1. Archive dated authoritative inventories and geographic extracts separately. Check credits and terms. Compare source IDs, names, kinds and jurisdictions before editing. Investigate splits, transfers, mergers and duplicate local names. Cross-check ambiguous matches against independent points and parent regions.
2. Update rows manually, retaining allocations and historical aliases. Place parents first. Update the SIMC promotion bridge for the reference date. Recheck all exception points, holiday routing and artwork choices. Review before changing any digest in lock.json. The two hashes cover sorted source-to-token pairs and administrative inventory separately. See scripts/cities.mjs for the exact field selections.
3. Run `python scripts/reconcile-cities.py 2025.txt SIMC.csv CN.zip PL.zip TW.zip` against the relevant extracts without Python optimization. Inspect the manual exceptions. Retain the previous report and diff. Update NOTICE.txt, inventory fixtures, counts and date references together.
4. Run `npm ci`, then `sh scripts/regression.sh /path/to/previous/dist` with Playwright Chromium and WebKit installed. Review the startup comparison, cold and warm picker, QR, long names, artwork and cache upgrade. Use full validation on main. Confirm the deployed worker, manifest, app version, footer and offline restart.

## Loading and updates

The core and the Home inference path remain available synchronously. Resolve referenced countries before validating stored sessions or links. If a required country is missing, retry without saving a partial session. Browser storage, the picker and imports use the same ID map. Other countries are parsed at first use. The service worker caches the complete versioned inventory after first paint. Cache readiness requires every resource. An old page cannot silently consume a different catalogue version. First-ever offline access or evicted data requires a network visit.

## Curated India extension

`scripts/india-cities.mjs` contains six explicitly allocated city reference points and their independently authored outline/mask geometry; `in.json` uses the same versioned shard mechanism as CN/PL. All six use Asia/Kolkata (UTC+05:30), separate reference coordinates, and their actual state labels. Pune reuses the existing Maharashtra calendar through Mumbai. The other five have no reviewed state-specific calendar in this release and must report unavailable coverage rather than inherit Delhi or Maharashtra holidays. Reference points: [GeoNames India](https://www.geonames.org/IN/largest-cities-in-india.html) and [Gurugram](https://www.geonames.org/1270642). The new drawings use the original y=85 baseline, not regional y=86; preserve the old 112 core and 54 regional lookup entries.
