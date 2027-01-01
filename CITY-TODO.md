# TimeAtlas — City Expansion Plan (P0–P7)

Status: Planned. Execute against the latest main branch. This document is a separate workstream from TODO.md and other feature TODOs.

## Objectives and non-negotiable constraints

- Expand the existing global city catalogue to include all mainland Chinese county-level administrative divisions (approximately 2,850), their prefecture-level parent locations and municipalities, and all officially designated Polish towns/cities (over 1,000; working estimate 1,038 as of January 2027). Verify exact counts against dated official inventories before implementation; do not treat planning estimates as acceptance counts.
- Preserve every existing selectable location and published city code, saved card order, existing city-card visuals, existing share URL format and export version contracts.
- Use exactly two Base36 characters for each new subordinate code segment, with a dot as the hierarchy separator. **Keep the existing hyphen (-) as the city-list separator in share URLs. No newly allocated location code may contain a hyphen.**
- Retain bilingual UI, scientific accuracy, privacy, offline-first behavior and current performance budgets. Follow AGENTS.md, existing design-system and dialog specifications. Do not add unnecessary dependencies, runtime data services or unrelated refactors.
- Do not raise performance budgets to mask failures. Use actual before/after measurements. Do not claim unexecuted tests passed.
- Use PROGRESS-CITY.md for checkpoints, architecture decisions, source versions, code assignments, tests, commits and interruption recovery. Complete P0–P7 in order without per-stage approval; stop publication of unsafe or unverified features while continuing independent work.

## P0 — Audit and baseline

- [ ] Read latest AGENTS.md, relevant city/search/share/export/calendar/astronomy/offline specifications and current TODOs; identify conflicts and concurrent work.
- [ ] Inventory actual source paths, schemas, all existing city IDs/aliases, illustrations, search components, storage formats and URL codecs. Record existing public share URLs and exported fixtures before any change.
- [ ] Audit every code consumer for fixed three-character assumptions, regexes, substring logic, splitting on hyphen/dot, map keys, persisted selections, route handling, URL/QR/PNG/text exports, calendar rules, groups, home city, scheduling, astronomy, location inference and offline loading.
- [ ] Measure baseline initial JS, initial transfer, city resource raw/gzip sizes, offline cache inventory, search/sort and dialog render latency on representative mobile and desktop profiles.
- [ ] Verify authoritative CN/PL coverage counts and reference dates; check provenance, redistribution/attribution conditions and coordinate datum for all sources. Record gaps instead of inventing locations or translations.
- [ ] Decide migration strategy based on actual schema and code, not illustrative paths in this plan. Preserve existing supported URL syntax and formats.

## P1 — Common location model and permanent code registry

### Code contract (approved direction)

| Property | Rule |
|---|---|
| Existing root codes | Preserve exactly; e.g. CAN, KRK, WAW if already registered |
| New child segment | Exactly two ASCII Base36 characters: 0–9, A–Z |
| Child capacity | 00–ZZ = 1,296 per namespace |
| Hierarchy separator | Dot (.) |
| Share city separator | Hyphen (-), unchanged |
| Case | Canonical new codes uppercase; case-insensitive lookup only after confirming existing aliases cannot conflict |
| Lifetime | Permanent; never recycle any published code |
| Namespace | Stable identifier, not a live administrative hierarchy |
| Future depth | Reserve design capability for further dot segments; only implement needed depth now |

Examples (illustrative, audit existing assignments before allocating):
- CAN = Guangzhou; CAN.TH = Tianhe; CAN.YX = Yuexiu; CAN.HZ = Haizhu; CAN.LW = Liwan; CAN.BY = Baiyun; CAN.HP = Huangpu; CAN.PY = Panyu; CAN.HD = Huadu; CAN.NS = Nansha; CAN.CH = Conghua; CAN.ZC = Zengcheng.
- SHA.PD = Pudong, subject to confirming the existing Shanghai root.
- For a new CN prefecture without a legacy root, allocate a globally unique hyphen-free root, e.g. CNXXX (XXX is Base36), or reuse an existing valid root under the audited registry rules.
- Province-administered county-level locations without a prefectural parent can use a reserved hyphen-free provincial namespace, e.g. CN46.XX. Distinguish selectable locations from namespace-only records.
- Poland: retain all existing standalone city codes. For newly added independent towns use hyphen-free province namespaces: PL12.WI (Wieliczka), PL12.OS (Oświęcim), PL12.ZA (Zakopane), PL22.MA (Malbork), PL22.SO (Sopot). PL12/PL22 are stable namespace labels based on ISO 3166-2 subdivisions PL-12/PL-22; the actual subdivision dictionary may contain hyphens, but serialized location codes must not.
- Never classify a Polish independent town as a district of a nearby major city merely to obtain a short code.
- Prefer meaningful two-character abbreviations when allocating new child segments; resolve collisions deterministically using unused Base36 pairs, including digits. Existing published allocations always win. Do not regenerate assignments from sorted input or rename them for prettier abbreviations.
- Validate capacity per namespace, reserve all existing/historical/alias codes, fail build on unresolved collisions, and design an explicit future overflow policy before reaching capacity.
- Preserve old codes and aliases for renames, transfers, mergers and closures. A change of real parent must not change a published namespace. Preserve historical record/coordinates when necessary; never silently map a removed district to a different location. Document any justified alias and its semantics.

### Data model

- [ ] Extend existing model minimally: permanent code, Chinese and English names, optional native name/search aliases, WGS84 latitude/longitude, country and first-level subdivision references, IANA timezone reference, actual parent reference, location type, optional population, stable rank, optional illustration reference.
- [ ] Use shared dictionaries for country, ISO 3166-2 subdivision, timezone and illustration IDs. Keep namespaces independent of actual parents and current province. Include prefecture/municipality names for disambiguation.
- [ ] Keep official source identifiers, source snapshots/dates, licenses, review notes, aliases/tombstones and allocation history in version-controlled build-side registry. Runtime only needs fields required for behavior.
- [ ] Assign representative coordinates consistently (administrative seat or documented city center). Use WGS84, approximately four decimal places, no GCJ-02/BD-09 values mislabeled as WGS84. Validate range, sign, containment plausibility and source datum; preserve existing coordinates unless a verified correction is needed.
- [ ] Use canonical IANA zones and actual instant-specific offsets, not static UTC offsets. Mainland CN defaults to Asia/Shanghai civil time; Poland Europe/Warsaw. Preserve existing independent/fixed-offset or special locations.
- [ ] Implement deterministic generation and CI checks for code uniqueness (including case folding/aliases), no new hyphens, two-character children, stable mapping, reserved/tombstoned codes, references, namespace capacity and schema validity. Add no runtime service.

## P2 — Mainland China data expansion

- [ ] Source official county-level divisions and prefecture-level/municipality structure from current Ministry of Civil Affairs or other authoritative published lists. Record reference date and scope. Cover districts, county-level cities, counties, autonomous counties, banners, autonomous banners and applicable special county-level units; handle province-administered units and exceptional hierarchies explicitly.
- [ ] Retain four municipalities and existing major-city records; include all targeted prefecture-level administrative seats and approximately 2,850 county-level units, without double-counting prefecture seat/county records unintentionally. A prefecture-level city and a district may legitimately share similar names or coordinates but represent distinct selectable entities.
- [ ] Preserve HK/Macao/Taiwan and other existing locations and their own applicable rules; this mainland expansion does not redefine them.
- [ ] Source coordinates and aliases from licensed authoritative/open sources (e.g. GeoNames as auxiliary data), verify matching via official identifiers and geography, not name alone.
- [ ] Provide reviewed Chinese names, romanized/English display names and pinyin search keys where needed. Keep administrative suffixes where they disambiguate. Distinguish same-name counties using prefecture/province.
- [ ] Assign codes under actual prefectural/municipal roots where suitable, using the permanent registry. Handle special administrative cases without manufacturing false parents.
- [ ] Verify Guangzhou retains CAN and all 11 districts are individually searchable/selectable with distinct correct coordinates (Tianhe, Yuexiu, Haizhu, Liwan, Baiyun, Huangpu, Panyu, Huadu, Nansha, Conghua, Zengcheng).
- [ ] Reconcile every official source row to exactly one intended record or a documented exception. Report covered, duplicate, missing and excluded records with reasons. No fabricated data.

## P3 — Poland data expansion

- [ ] Use current Statistics Poland (GUS) TERYT/SIMC and official legal city-status inventory as coverage authority; use PRNG or verified open geographic sources for representative coordinates. Validate 2027 additions and actual total (working estimate 1,038; source verification controls).
- [ ] Include all legally designated towns/cities across all 16 voivodeships, including newly granted city status; exclude ordinary villages and non-city rural settlements this phase. Avoid duplicate urban-rural gmina records and urban/rural components.
- [ ] Maintain official Polish spelling and diacritics (Kraków, Wrocław, Łódź, Gdańsk), searchable ASCII variants and English/localized names. Use established Chinese exonyms where available; for smaller towns without reliable Chinese names, use consistent reviewed transliteration or local-name fallback rather than inventing official translations.
- [ ] Preserve existing Polish city codes and use PLxx.XX province namespaces for new independent towns. Province names and codes use ISO 3166-2 in the subdivision dictionary; map to hyphen-free permanent namespace labels only when allocating codes.
- [ ] Verify all records use appropriate actual administrative references, independent WGS84 coordinates, Europe/Warsaw civil rules and correct holiday coverage.
- [ ] Reconcile official city-status records and output detailed counts by province. Flag ambiguities, missing coordinates, license issues and coverage gaps; do not silently omit records.

## P4 — City picker, search and contextual sorting

- [ ] Reuse existing selector/search components and AtlasDialog/DialogManager; preserve design tokens, accessibility, keyboard interaction, responsive behavior and all existing selected card ordering.
- [ ] Determine browser IANA timezone via Intl.DateTimeFormat().resolvedOptions().timeZone; normalize supported aliases. No network or geolocation permission needed for timezone ordering.
- [ ] Use available authorized location or explicitly chosen Home City as contextual signals; otherwise use browser timezone and inferred country only when reliable. A timezone is not an exact location and can span several countries. Never infer a precise location from browser language/timezone, request permission just for sorting, or disclose coordinates in exports.
- [ ] Default browse ranking: authorized nearby locations; explicit Home City context; representative browser-timezone city; major cities in inferred country and same timezone; other major cities in that country; smaller locations in that country; major global cities; remaining locations. Document deterministic tie-breaks (importance/administrative class, reliable population, localized name, permanent code). If location or Home City unavailable, skip that tier. Avoid flooding the first screen with every nearby district; prioritize usefulness and deduplicate.
- [ ] Do not rank unrelated places as equivalent just because current UTC offsets match. Do not resort on ruler movement, meeting instant changes, DST simulations or repeated rendering. Recompute/cache only when context or catalogue changes; preserve scroll/focus appropriately.
- [ ] Search relevance overrides geographic ranking: exact code/name, prefix, normalized alternate name or pinyin, substring, administrative-context match; within equal relevance apply contextual ranking. Prioritize exact matches in another country over local weak matches.
- [ ] Support Chinese, pinyin, English, Polish native/ASCII forms (including explicit Ł/ł folding), case-insensitive codes, official/historical aliases, region queries and combined parent + child strings. Examples: 天河, Tianhe, CAN.TH, 广州天河, 广东, Krakow, Wroclaw, Lodz, PL12.
- [ ] Present city name and relevant province/country/parent in search results; disambiguate same names. Keep legacy city labels and existing card visuals unchanged; long labels must fit or truncate safely with accessible full names.
- [ ] Use precomputed normalized keys and straightforward filtering/stable sorting first. Render an initial bounded page (around 50 rows), use existing pagination/virtual list or incremental rendering if needed; do not create thousands of DOM nodes. Avoid unnecessary full-text libraries/workers until profiling warrants them.

## P5 — Share URL, import/export and all location consumers

**Required: retain the existing hyphen-delimited city list.** Illustrative city-list payload:
`CAN.TH-SHA.PD-KRK-PL12.WI`

- [ ] Audit the actual current URL path/fragment, parameters, version, escaping and serializer before editing. Keep all existing parameter names and delimiters; extend location-code handling only. The example above is the city-list field, not an invented full URL format. Generate real full URL examples from tested existing serializer after implementation.
- [ ] Ensure dots are treated literally in lookup and regexes. New codes contain no hyphen; subdivision identifiers containing hyphens stay outside the serialized city token. Support legacy and new tokens mixed in the same list. Do not Base64-wrap or add a new share mode solely for this expansion.
- [ ] Maintain human-readable share links and existing checksum policy, if any. Preserve share order, timezone semantics, existing UTC meeting timestamp/duration conventions and export version contracts. Do not include names, coordinates or region data redundantly in the URL; do not expose private schedules/notes/location.
- [ ] Check both encoding and decoding for every current share type (city/time/meeting and others found in audit), QR generation/scanning, PNG rendering, text/file import/export, persisted storage, groups, home city, working/contact schedules, calendars, maps and astronomy.
- [ ] Deep links and saved selections for newly added locations must await the relevant data shard before resolving, including offline. Avoid rendering a parent location as if it were the requested child.
- [ ] Unknown/malformed/unsupported codes must produce localized, actionable feedback; never silently substitute CAN for CAN.TH. Follow existing atomic/partial import behavior, preserve valid data and avoid destructive writes. Old clients may not recognize newly introduced locations; report limitation, not false forward compatibility.
- [ ] Add round-trip and golden fixtures for existing links, mixed lists, lowercase handling (where safe), duplicate/malformed/unknown codes, delimiter edge cases, historical aliases, long URLs and QR capacity. Use real old URLs captured in P0 and verify exact intended state.
- [ ] Verify location-specific astronomical calculations use independent coordinates even when zones match; use applicable civil dates, local timezone and correct holiday jurisdiction; do not infer regional holidays from code prefix.
- [ ] Add/share/import/export Guangzhou Tianhe + Shanghai Pudong + Kraków + Wieliczka meeting example; expected on 2027-01-04 at 08:00Z for 60 minutes: 16:00–17:00 China, 09:00–10:00 Poland. Also test summer DST, cross-date and existing legacy-city scenarios.

## P6 — Illustrations, resource packaging and offline/performance

### Illustration policy

- [ ] Preserve all existing dedicated city SVGs. Reuse existing renderer/style; no bitmap resources, new font packs or changes to card layout, color, typography, shadow, line width or solar/lunar logic.
- [ ] Fallback order: dedicated location illustration → appropriate actual parent city's illustration → province illustration → country/generic fallback. Keep selection deterministic and not based on a stale namespace prefix; regional artwork is representative, not an assertion that the landmark is located in the selected town.
- [ ] China: cover all 31 mainland provincial-level administrative divisions with shared regional illustrations, reusing verified existing assets when suitable; retain existing dedicated city illustrations. Plan representative, culturally/geographically accurate landmarks for each and record selection.
- [ ] Poland: target **32 illustration assignments: 16 provincial illustrations + 16 dedicated major/characteristic city illustrations (including suitable existing assets)**. Reuse artwork/components where visually and semantically appropriate; no requirement to draw duplicates. Record existing/new/reused/unique counts and actual bytes. Other Polish towns use their province artwork.
- [ ] All new SVGs must be original or appropriately licensed, sanitized, compact and theme-compatible. Verify actual render/PNG export, optical alignment, clipping, line weight and dark/light themes. Keep source artwork maintainable. No external SVG fetches at runtime.

### Poland: 16 province concepts

| Province | Regional artwork concept |
|---|---|
| Mazowieckie | Warsaw old town and Palace of Culture and Science |
| Małopolskie | Wawel Castle and St. Mary's Basilica |
| Wielkopolskie | Poznań town hall |
| Dolnośląskie | Wrocław town hall and cathedral |
| Śląskie | Katowice Spodek and mining headframe |
| Pomorskie | Gdańsk historic crane and Baltic sailboat |
| Zachodniopomorskie | Szczecin waterfront and lighthouse |
| Łódzkie | Red-brick textile factory and chimney |
| Lubelskie | Lublin Castle and Kraków Gate |
| Lubuskie | Vineyards and historic architecture |
| Kujawsko-Pomorskie | Toruń Gothic architecture and Bydgoszcz granaries |
| Opolskie | Piast Tower |
| Podkarpackie | Mountains and traditional wooden church |
| Podlaskie | European bison and primeval forest |
| Świętokrzyskie | Holy Cross Mountains and monastery |
| Warmińsko-Mazurskie | Lakes, sailboats and brick castle |

Dedicated Polish city shortlist (16): Warszawa, Kraków, Wrocław, Poznań, Gdańsk, Łódź, Szczecin, Katowice, Lublin, Toruń, Zakopane, Sopot, Malbork, Wieliczka, Rzeszów, Białystok. Use recognizable, verified city-specific subjects (e.g. mountain architecture in Zakopane, pier in Sopot, castle in Malbork, salt mine in Wieliczka). Audit existing assets first.

### Offline and performance

- [ ] Separate expanded data from startup JS and load core/required selected or linked locations first; background-cache remaining resources once UI is interactive. Use existing build/resource architecture; proposed logical shards: core, CN, PL, shared dictionaries, aliases, illustrations. Do not introduce unnecessary loaders or request waterfalls.
- [ ] Ensure cached offline startup, picker, saved selections, newly added home city and deep-link parsing all work after offline preparation. Prioritize relevant shards for restored state. First-ever offline visit with no previously cached application is outside this guarantee.
- [ ] Integrate all production resources into the existing Service Worker full-resource update inventory/version mechanism; avoid mixing incompatible catalogue and registry versions. Test old-to-new upgrades, interrupted caching, stale tabs and recovery. Communicate incomplete offline preparation honestly.
- [ ] Store compact data with shared dictionaries; use compression delivered by hosting where available, no custom compression dependency without measurable need. Measure raw, gzip transfer, actual cache storage and JS parse/heap costs separately.
- [ ] Planning estimate only: approximately 160–240 KB basic data, 40–100 KB aliases/index, 5–20 KB dictionaries; up to 63 regional/dedicated assignments for CN+PL before existing dedicated Chinese assets (31 CN + 32 PL), about 1–2 KB per newly drawn simple SVG. Rough combined raw resource order of magnitude 270–490 KB and gzip transfer around 90–210 KB; measure actual net delta, not a guaranteed budget.
- [ ] Target search computation under 20 ms and visible update under 100 ms on documented representative mobile profiles (measure cold/warm and p95); keep actual startup budgets unchanged. If targets fail, profile and fix or document remaining blockers; no budget bypass.
- [ ] Provide raw/gzip initial transfer and full offline inventory before/after, actual cached size where measurable, search/sort/render latency, peak memory and SVG counts. Check 320–430 px mobile and desktop, Chinese and English, Chromium/WebKit and applicable existing browser/device tests.

## P7 — Acceptance, release and maintenance

- [ ] Run independent type checks, unit tests, data generator/integrity checks, complete build, scripts/regression.sh and applicable browser suites. Continue independent suites after isolated failures; distinguish real bugs, outdated assertions and environment limitations. Never remove valid tests or weaken assertions to hide defects.
- [ ] Run full catalogue reconciliation against dated authoritative inventories and compare registry to pre-change baseline. Every old selectable location/code remains resolvable; every new canonical code unique; all child segments valid; no new code contains hyphen; all aliases deterministic.
- [ ] Verify all 11 Guangzhou districts, province-administered exceptions, all 16 Polish provinces and official town inventory; sample difficult names, duplicates, coordinates and timezones with independent evidence.
- [ ] Verify browser timezone sorting without permission, optional Home City/location ranking, exact search precedence, bilingual/diacritic/pinyin queries and existing manual card order.
- [ ] Verify actual production-format legacy and new share URLs, QR, PNG, all imports/exports, persisted state, time calculations including DST, calendars, maps, independent astronomy coordinates, privacy and error handling.
- [ ] Verify existing city card visual regression, illustration fallback, theme/accessibility and responsive selector behavior. Validate offline preparation, offline restart/deep links and cache migration.
- [ ] Verify performance against existing budgets and report net resource size and latency; do not publish incorrect or unverified data/features as complete.
- [ ] Increment app version using existing build mechanism for code/data releases only; keep version metadata, resource hashes, SW inventory and footer synchronized. Use full validation for this workstream and verify actual Pages deployment where possible. Documentation-only planning commits do not change VERSION or trigger a release.
- [ ] Generate CITY-REPORT.md with counts by jurisdiction/type, source dates/licenses, coverage exceptions, code migration/compatibility results, tested URL examples, illustrations inventory, measured performance comparison, tests, commit references and deployed version. Mark any unexecuted test or inaccessible deployment honestly.
- [ ] Update durable docs (prefer existing authoritative docs; if absent use docs/city-data-model.md, docs/city-code-spec.md, docs/city-search-ranking.md), relevant share/offline specifications and AGENTS.md. Record intent, invariants, units, provenance and non-obvious tradeoffs in concise English comments.
- [ ] Establish reproducible manual refresh approximately every six months and when important changes warrant it. Diff source inventory and registry, review new/removed/renamed units, preserve published codes and attribution, rerun validation before release. Do not automatically reassign codes or fetch volatile sources during ordinary production builds.
- [ ] Remove completed tasks and temporary PROGRESS-CITY.md only after verified completion; retain genuinely blocked tasks with reasons, next actions and evidence. Do not remove unrelated TODOs.

## Out of scope

Chinese street/town/village coverage, ordinary Polish villages, additional country-wide catalogue expansions, changes to current city-card visuals, new share modes/protocol versions without demonstrated necessity, unrelated architecture rewrites and new runtime APIs. The architecture must permit future countries to be added primarily through data and reviewed namespace allocation rather than country-specific application logic.
