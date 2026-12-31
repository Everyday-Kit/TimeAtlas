# Public calendar review · 2026-12-31

Reviewed on 31-Dec-2026. All dates here are local. [Comparison](calendar-comparison.tsv) covers each jurisdiction, including two unmapped UK fixtures. The generator checks catalogue identity. National availability flags are discovery aids only. Even matched subdivision codes can represent different sectors. Cross-check the actual legal scope before accepting any candidate.

## Repeatable triage

Run separately from application builds. Keep the downloaded responses and detailed comparison in a private scratch directory for repeat runs. Network snapshots can change. Save the pin and review date with every report.

```sh
D=$(mktemp -d)
npm install --prefix "$D" --ignore-scripts date-holidays@3.40.1
curl -fsSL https://date.nager.at/api/v3/AvailableCountries -o "$D/na"
curl -fsSL https://openholidaysapi.org/Countries -o "$D/oh"
curl -fsSL 'https://openholidaysapi.org/PublicHolidays?countryIsoCode=PT&languageIsoCode=EN&validFrom=2026-01-01&validTo=2027-12-31' -o "$D/ohpt"
for year in 2026 2027; do
  curl -fsSL "https://date.nager.at/api/v3/PublicHolidays/$year/PT" -o "$D/na$year"
done
NODE_PATH="$D/node_modules" node scripts/calendar-audit.cjs "$D" > "$D/summary.tsv"
```

Review differences.tsv by year and area. Primary-only and other-only are unmatched dates. A moved observance can cause two rows. Type means a public date meets only a non-public category. Observed flags need manual interpretation when a provider omits substitution metadata. Work flags explicit overrides, conflict flags a work/rest disagreement. Estimated counts include any upstream estimate component. Scope and blank years are isolated. The comparator uses local event start dates, so also inspect multi-day spans manually. No API supplies guaranteed negative evidence about workdays, projections or estimates. No comparison source writes app data.

* Vacanza [holidays 0.111](https://github.com/vacanza/holidays/tree/v0.111), MIT, pinned PUBLIC + explicit workdays, 2020–35. Country modules cite laws, websites and secondary sources. Review rules and translation inventory on upgrades.
* [commenthol 3.40.1](https://github.com/commenthol/date-holidays/blob/master/LICENSE), ISC code, CC BY-SA 4.0 data with per-source attribution. 207 country entries. Against the original 102 areas, 91 code matches, 3 national-only, 8 missing. Shared Wikipedia sources and rule projections are weak corroboration. Retain aggregate diagnostics only.
* [Nager](https://date.nager.at/Api) v3 returned 205 country entries, covering country codes of 85 original datasets. County filters and types vary. The [repository MIT license](https://github.com/nager/Nager.Date/blob/main/LICENSE) does not establish terms for all hosted data or licensed offline editions. Use public lookups for comparison only.
* [OpenHolidays](https://www.openholidaysapi.org/en/) returned 36 countries, matching 20 original datasets. [Source register and terms](https://www.openholidaysapi.org/en/faq/) and [ODbL text](https://github.com/openpotato/openholidaysapi.data/blob/main/LICENSE). Treat the database as share-alike, no redistribution here. Coverage starts at different times (Portugal 2020), includes school and local records and has no universal forecast horizon. Filter public full days and precise subdivisions.
* Both API probes cover Portugal 2026–27 only. They are distinct implementations, potentially based on the same notices. Verify the region by law and Easter computation. Never import either service's other-only dates. A country listing says nothing about availability back to 2020 or through 2035.
