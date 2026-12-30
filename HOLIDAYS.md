# Local work calendars

TimeAtlas maps the 112 catalogue IDs to jurisdictions in [holiday-areas.txt](scripts/holiday-areas.txt). Browser or location detection uses the selected catalogue city. No rules are inferred from translated names, UTC offsets, regional clocks or raw GPS. Scotland and Wales are separate data fixtures for UK comparisons. London uses England. Generic clocks can still use their saved weekly schedule and legacy extra rest dates.

## What the data means

- [python-holidays](https://github.com/vacanza/holidays) 0.111 supplies public holidays only, including subdivisions, substitutes and explicit weekend workdays. See the bundled [license](public/holidays/LICENSE.txt) and [contributors](public/holidays/CONTRIBUTORS.txt). Its public category, weekend workdays and available English and Chinese translations fit the offline generator. [date-holidays](https://github.com/commenthol/date-holidays) also supports regional rules and substitutes. We use one source to avoid conflicting holiday classifications and keep both libraries out of the browser.
- The 2020–2035 window is a coverage target. Confirmed means an annual notice was checked against the full replacement table in [holiday-official.json](scripts/holiday-official.json). See the State Council [2026](https://www.gov.cn/zhengce/zhengceku/202511/content_7047091.htm) and [2027](https://www.gov.cn/zhengce/content/202611/content_7085101.htm) schedules and Hong Kong's [2027 statutory holidays](https://www.labour.gov.hk/eng/news/latest_holidays2027.htm). Hong Kong follows statutory holidays, with Christmas Day used for the employer choice. General bank closures may differ.
- Rules are estimates even for historical years. Partial years may miss regional closures, lunar dates or future adjustments. Announcements take precedence over generated rules. Ukraine 2023–35 and Sri Lanka 2028–35 currently have unknown coverage. Outside coverage and while loading, unlisted days use the regular schedule. A question mark or ellipsis indicates uncertainty. Optional, half-day and commemorative categories are excluded. No employer, municipal or exchange schedule is implied.
- The index resolves city IDs. Each dataset contains an area, update date, source, label dictionary and years with quality, optional source and ISO date to label-index mappings. Labels contain English or original text, optional Chinese and public/observed/work type. Coincident names stay together. Each file is fetched once per release as needed after first paint and cached by the verified service worker. No runtime calendar API is used.

## Work and privacy

Each city has one private calendar above the group level. Named inclusive ranges override legacy extra rest dates, official working days, public holidays and configured weekdays, in that order. Opposite private ranges must be resolved before saving. Same-type records stay editable. Existing hours and weekdays stay per group. Configured weekdays override regional defaults. Examples include Friday–Saturday in Riyadh and the change in Dubai in 2022. An overnight shift belongs to its starting date, but an explicit day off or holiday stops it at midnight. Forced work still uses the configured window. The countdown walks local dates and hides on unresolved dates or after the search limit of 3,660 dates. Adjusted working days can interrupt a run of days off.

City Details keeps edits in memory until Save. The year is local to the selected city. Date jumps ask to save and select local noon. The Clock Changes chart always uses actual civil rules. Meeting suggestions exclude days off unless allowed for this query, and private leave stays excluded. The preferred preview remains inspectable. Schema 3 backups include calendars and private profiles. Importing schema 2 preserves existing city calendars. Removing a card or changing official data leaves its private calendar intact. Public shares, QR, PNG and meeting calendar files exclude private calendars.

## June and December refresh

Run from the repository root every June and December and when announcements change.

```sh
python3 -m venv /tmp/timeatlas-calendar
. /tmp/timeatlas-calendar/bin/activate
python -m pip install -r scripts/holiday-requirements.txt
python scripts/holidays_build.py
python scripts/holidays_build.py --write
python scripts/holidays_build.py --check
npm ci
npm run check
npm test
npm run build
```

Review upstream releases and pins together, update UPDATED and extend LAST only with evidence. Verify missing years and the partial list. To confirm a jurisdiction-year, enter a full annual source URL, inclusive MMDD periods with names, optional observed dates and an explicit work list. Use the dry run to review dates, provenance, warnings and sizes. The generator refuses lost confirmations and contradictions. For a verified correction to a confirmed year, review the diff with --correct-confirmed before adding --write. Commit generator, sources and output together. Build with full git history after committing to derive the version, rewrite URLs and verify the complete cache. Check Pages and offline readiness after publishing.
