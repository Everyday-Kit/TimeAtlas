# TimeAtlas astronomy

The physical catalog uses [GeoNames](https://www.geonames.org/about.html) WGS84 coordinates under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), matched to existing clock IDs, rounded to at most five decimal places. See tests/fixtures/geonames.json for record IDs. Data from geonamescache 3.0.2 cities500 and GeoNames NZ, AU and KI extracts. Island reference settlements include Waitangi (Chatham), London Village (Kiritimati), Taiohae (Marquesas), Lord Howe and Vila dos Remédios. A reference city is not an inferred GPS fix. Regional zones and fixed offsets have no coordinates.

The unmodified browser build of [astronomy-engine 2.1.19](https://www.npmjs.com/package/astronomy-engine/v/2.1.19) is bundled with its MIT notice in public/vendor. It adds 116424 bytes (about 46.7 kB gzip), loaded after the first clock paint. Its planetary and lunar series yield apparent equatorial coordinates of date with topocentric parallax. Altitudes are geometric unless marked apparent, azimuth runs clockwise from north. Standard sea-level solar center crossings at −0.833° and civil twilight at −6° use no additional refraction. Visibility estimates cannot account for atmosphere, weather, elevation or terrain. Phase is the geocentric ecliptic longitude difference, 0° new, 90° first quarter, 180° full. Illuminated fraction comes from Sun–Moon–Earth geometry.

Supported local dates are 1900–2100 with small UTC margins for date-line offsets. Local boundaries use the browser's IANA rules even for standard-time-only clock displays. Dates with no local instants are rejected. Daylight is the sum of lit intervals clipped to the actual day, including partial days and repeated crossings. Missing events are null. Always above/below are reported separately. Model and observer caches are in-memory only.

## Independent regression

Run tests/fixtures/reference.py with the versions in its header to regenerate the fixtures. Skyfield uses built-in timescale data and JPL DE421, without external Earth orientation updates. Run npm test from the repository root. The 26 site/date cases include both solstices, equinoxes, fractional offset transitions, leap day, opposite sides of the date line and Arctic and Antarctic sites. This sample measures model agreement, not observed accuracy.

SunCalc 1.9.0 getMoonIllumination sampled at the same instants missed by up to 1.180 percentage points and 2.170° (phase × 360), exceeding 1 point and 1°. Its direct getTimes call also returned an adjacent date in the sample. For the bundled adapter the maximum rise/set differences were 0.163 seconds at latitudes up to 60° and 0.387 seconds above 60° (target 120 seconds), phase 0.00556°, illumination 0.00319 percentage points, horizontal coordinates 0.00262°. Grazing events can be much more sensitive to the observer and horizon model.

## Sky rendering

Cards near the viewport use the exact selected UTC instant on the next animation frame. The browser calculates exact positions on the main thread. Solar eastward component scaled by latitude gives the sign of rising versus setting and smoothly blends around transit. OKLab interpolates night (−12°), twilight (halfway at −6°), dawn/dusk (0°), and day (+6°). Foreground polarity switches where needed for contrast. Geographic samples bypass the clock-hour CSS transition to avoid lag during scrubbing.

The artwork is a decorative projection, never a compass. In a 360 × 105 SVG the center is x = 180 − (142 for Sun, 92 for Moon) sin(azimuth) cos(apparent altitude), y = 40 − 27 sin(max(0, apparent altitude)). Buildings mask objects. Apparent center altitude fades across −0.3° to +0.9° without a rise/set event dependency. Starlight fades between −12° and −3°. A daytime moon is possible. The separate disk stays available even below the horizon. It rotates the bright side toward the projected Sun in the Moon's local tangent plane with increasing azimuth to the right and zenith up. Without an observer, waxing is right-lit and waning left-lit.

## Daily altitude

The real civil day is sampled every five UTC minutes plus its end. The chart spans −90° to +90° with the geometric horizon at zero. A 16-entry LRU separates these series from the live cache. The cursor recomputes exact topocentric angles for the selected minute. UTC offsets distinguish repeated wall times. The selection stays in the dialog until Use Time. Locked shares allow preview only. Without coordinates the chart and local crossings stay hidden.

## World daylight

The map uses an equirectangular projection. Astronomy Engine supplies the apparent geocentric equatorial position of the Sun and sidereal time. The surface normal dotted with the solar direction gives the sine of geometric solar altitude, including polar day and night without a special case. The bright horizon marks 0°. The gradient includes civil, nautical and astronomical twilight down to −6°, −12° and −18°. Apparent rise and set on the cards include atmospheric and disk corrections, so they can differ near the boundary.

Map time is rounded down to the minute. Selecting a geographic clock displays its reference location, local time and UTC offset. The selector also works for overlapping markers. Region aliases and fixed offsets have no unique point. Closing the map removes the frame subscription and releases its raster.

Land outlines come from [Natural Earth](https://www.naturalearthdata.com/) via [world-atlas 2.0.2](https://github.com/topojson/world-atlas) land-50m, simplified at 0.035° and rounded to 0.01°. Regenerate with [the coastline script](scripts/coastline.py) and its pinned dependencies. The single local shape set retains São Tomé and Bioko at 8×. The Twilight selector highlights one geometric interval on the continuous gradient, using the same thresholds as the overview. Civil covers −6° to 0°, nautical −12° to −6°, astronomical −18° to −12°, blue −6° to −4° and golden −4° to +6°. See [license](public/world-atlas-LICENSE.txt). These are illustrative coastlines. No map tiles or location data are sent to a map provider.

## Sky Path

The [path model](src/domain/paths.ts) reuses the altitude samples and retains 32 body/day paths. For geometric altitude h in degrees, azimuth A and plot radius R, the distance from zenith is R × (90 − h) / 90. East is right and north is up. The screen displacement is (r sin A, −r cos A). At |h| > 89.99° the readout suppresses the unstable azimuth. The disk rotates by lunar azimuth minus the local bright-limb angle. Both Sun and Moon can be visible together.

Only centers at or above 0° appear. Open circles mark geometric crossings, arrows show motion and the diamond marks the highest plotted point. The event list can show different times because the almanac uses −0.833° for the Sun and Astronomy Engine's apparent upper-limb rise/set search for the Moon. A Moon crossing outside this civil day remains blank. The path refines bracketed extrema to a one-second interval before bisecting crossings to millisecond resolution. Search resolution does not imply measurement accuracy. A grazing arc without a bracket near a day boundary may be missed.

The pointer projects onto visible segments. Within 0.25 SVG units of a tie, the prior preview selects the nearest branch in time. The cursor recomputes positions at the selected instant. Seasonal overlays use the local dates of Astronomy Engine's equinoxes and solstices. Seasons shift six months for southern observers.

## Annual Daylight

[Annual rows](src/domain/annual.ts) use the same daily calculations as the cards. For each real local day [start, end), test solar altitude just before the boundary and search alternately for ascending and descending crossings of each threshold. Advance one second beyond each crossing. Clip and sum all daylight intervals, retaining separate intervals for civil twilight. A fully lit or dark day needs no fabricated event time. Solar noon uses upper transit. The chart's time action falls back to the interval midpoint when transit is absent.

The band is plotted in elapsed hours since local midnight, so 23-hour, 25-hour and repeated dates can have different extents. Discontinuities break the duration trace. Null rows mark skipped dates. Changes compare the previous valid date, including across year boundaries when in range. The first date of 1900 has no preceding comparison. Up to four locations share a calendar axis, each using its own civil dates.

The first annual request starts a versioned worker, importing the same cached Astronomy Engine file as the cards. It emits 14-day batches. Small rows have variable-length intervals, optional events and skipped dates, so structured cloning keeps these explicit. If worker creation or loading fails, a timer advances three days per slice. The [request service](src/services/requests.ts) ignores stale IDs, shares outstanding work and cancels a producer when its last subscriber leaves. The cache holds ten complete years keyed by coordinates, zone, year, model, thresholds and civil rules. No year result or precise location is written to disk. Closing or hiding the view stops unfinished work.

Run `node --import tsx scripts/check-annual.mjs` after building to compare the bundled worker's first batch with source calculations at four latitudes, including both poles. This tests packaging and transport. The independent ephemeris fixtures described above check the underlying model separately.

### Sun & Moon overview

The overview reuses the daily geometric altitude search for nautical (−12°) and astronomical (−18°) twilight. Photography uses the [PhotoPills convention](https://www.photopills.com/articles/sunrise-photography-guide) of −6° to −4° for blue hour and −4° to +6° for golden hour. These are solar elevation ranges. Weather and terrain can change the light you see. When either endpoint is missing or the interval crosses the local date boundary, the table reports no full interval. The daylight bar spans the actual local day, including DST changes.

## Astronomy Panel

**Calendar** groups matching events by civil month and displays the year in cross-year ranges. Next 3 Mo (default) starts at the reference instant, adds three calendar months in the selected clock's civil time (clamping the day at month end), and uses an exclusive civil-time endpoint. Year selection is disabled in this mode. All includes the chosen civil year; Upcoming includes the remaining events in that year and disables prior years. Nominal meteor dates use civil dates rather than pretending the observing sample is a predicted peak instant. Cross-year queries reuse the yearly cache, discard UTC-margin duplicates and indicate the 1900–2100 coverage limit. **Visibility** shares the filters and gives geometry or observing conditions for the selected clock. Use Time changes the shared timeline only on explicit selection in an unlocked session. A global eclipse maximum and a city's geometric maximum can differ. The latter can be below the horizon.

The model identifier is `AE-2.1.19/events-2`. Global rows use UTC epoch milliseconds with a one-day margin on either side of 1900–2100 year queries, then pass through the city's civil-year filter. Region and fixed clocks still get global events without a made-up observer. Calendar calculations use catalog positions. Visibility can separately use an explicitly selected device fix, as described below. Predictions depend on the ephemeris, Earth rotation (ΔT) and civil rules. Historic dates, far-future times, near-horizon and grazing events have additional uncertainty. Times are planning estimates.

### Definitions

- Principal lunar phases use successive geocentric quarter crossings. Equinoxes and solstices use the existing Seasons calculation with global month names. A supermoon here is a full Moon with center-to-center distance at most 360,000 km at that instant. This round cutoff selects near-perigee full Moons. It is a convention without a guaranteed perceptible change.
- Lunar eclipses use the engine's greatest eclipse and symmetric semi-durations for P1/P4, U1/U4 and U2/U3 when present. Magnitude is the fraction of the lunar diameter inside the relevant shadow at maximum, potentially above one. The similar-triangle shadow uses radii of 6,459 km (Earth including an atmospheric allowance), 695,700 km (Sun) and 1,737.4 km (Moon). Eight grazing cases use catalog durations and magnitudes in `events-lunar.ts`.
- Solar classification supplements the global search with catalog hybrid and noncentral cases. GSFC takes precedence for the 1927-01-03 and 1948-05-09 annular events classified as hybrid by Swiss Ephemeris. The 2098-10-24 maximum uses catalog TT minus 200 seconds. Local search minimizes outer disk clearance within five hours of greatest eclipse and brackets external and internal contacts. Within 0.0015° of either limit the panel withholds a definitive local classification. Partial magnitude measures the covered fraction of the solar diameter. Central magnitude is the lunar to solar angular radius ratio. Neither is obscured area.
- Local visibility uses topocentric center crossings of 0° throughout the contact interval at sea level. It excludes refraction, weather, terrain and elevation. Never use a prediction or a map as a cue to remove eye protection. See [NASA eclipse safety](https://science.nasa.gov/eclipses/safety/).
- Mars through Neptune use apparent geocentric longitude difference of 180° refined around the heliocentric opposition. Mercury and Venus use greatest elongation. Venus–Jupiter approaches are local minima of geocentric angular separation within 3°, bracketed at two-day intervals and refined numerically. Times are approximate to the hour. Sun and planet altitudes describe conditions at the modeled instant.
- The three recurring showers use nominal activity dates, peak dates and peak radiants from the [IMO 2027 Meteor Shower Calendar, Table 5](https://www.imo.net/files/meteor-shower/cal2027.pdf). Only the numerical facts are transcribed. No calendar text, graphics or annual forecasts are bundled. For each year the sample uses local 02:00 on the nominal date, first occurrence in a fold, then 03:00, 01:00, 00:00, 04:00 or noon if skipped. The sample is omitted if none exist. It describes twilight, lunar altitude and illumination and a fixed radiant without daily drift. No hourly rates, weather or skyglow estimates are implied.

### Eclipse Maps and Sources

Eclipse Predictions by Fred Espenak, NASA's GSFC. The [solar](https://eclipse.gsfc.nasa.gov/SEcat5/SEcatalog.html) and [lunar](https://eclipse.gsfc.nasa.gov/LEcat5/LEcatalog.html) catalogs, Besselian elements and path tables are used with the requested acknowledgment. See the source URLs in `scripts/eclipse-elements.py`. The application ships numeric coefficients and selected catalog facts. The much larger verification tables stay in tests.

Lunar layers evaluate the Moon's direction and distance against the WGS84 geodetic horizon at intervals of at most two minutes from P1 to P4. All, some or no samples above the horizon determine the three map classes. Single-contact and maximum layers are instantaneous. Brief grazing crossings can be missed between samples. The local readout solves crossings separately.

Solar maps cover **all 12 UTC events in 2023–2028**. Outside those dates only the global and local calculations are available. A global greatest point alone cannot supply a shadow footprint. The map worker projects the observer onto the Besselian fundamental plane, finds closest approach within daylight including sunrise/set limits, and compares distance with the outer and signed inner radii. The sign distinguishes total and annular segments of a hybrid. Intersecting the axis with the near side of WGS84 gives the central line where applicable. The map shares projection, coastlines, viewport and pan/zoom controls with World Maps. It refines screen tiles near the limits. The figures below are **model errors before rasterization**. Narrow bands can disappear below a pixel. The compact map and the separate topocentric calculation can disagree near an edge.

### Verification

Independent numerical fixtures use pyswisseph 2.10.3.2 with the Moshier ephemeris and SciPy 1.17.0. Swiss Ephemeris is used in standalone validation under its AGPL terms. No Swiss engine or ephemeris files are linked into the app. These are maximum differences on the specified samples, not guaranteed bounds.

| Check | Sample | Maximum difference | Test limit |
| --- | --- | ---: | ---: |
| Quarters / seasons | 1900, 2000, 2024, 2027, 2100 | 80.228 / 125.621 s | 180 s |
| Lunar maximum / contacts | 459 eclipses | 112.628 / 175.627 s | 120 / 180 s |
| Lunar magnitude | Same catalog | 0.00699 | 0.01 |
| Lunar rise/set and horizon longitude | 2022–2025, 8 sites including poles and date line, 22 crossings | 2.95 s / 0.00460° | 120 s / 0.1° |
| Solar greatest eclipse | 454 eclipses | 116.607 s | 120 s |
| Solar local maximum / contacts / magnitude | 13 cases including no visibility, sunrise and uncertain limits | 8.417 s / 10.646 s / 0.00024 | 120 s / 180 s / 0.01 |
| Solar axis / inner limits | 878 / 1,756 published GSFC points | 2.876 / 0.218 km | 5 / 10 km |
| Solar partial limits | 80 independent Moshier roots | 6.853 km | 10 km |
| Planet times / separation | 63 events across five years | 1,234.414 s / 0.00185° | 1,800 s / 0.05° |

The GSFC path tables independently check implementation of the published elements but share their underlying model. Partial limits use independently solved topocentric disk contacts. Local maxima exclude the below-horizon Boston case where the reference clips at sunrise. Near-edge Reykjavík is explicitly indeterminate.

For regeneration run `python scripts/eclipse-elements.py` with English month parsing and network access to GSFC. Then run `python tests/fixtures/NAME.py` for events, eclipses, partial and planets from the repository root. Normal verification is offline with committed fixtures. Run `npm run check`, `npm test`, `npm run build` and `sh scripts/regression.sh --built /path/to/previous/dist` with Playwright Chromium and WebKit installed.

### Offline Execution

The initial page only installs the launcher. The service worker precaches versioned deferred modules, both workers, engine and map resources after the clock is interactive. Annual requests share a six-entry in-memory LRU keyed by model, year and observer. Filters reuse results. The last subscriber cancels obsolete work. Worker startup failure or timeout falls back to yielding calculation slices with a 5 ms target between generator steps. A failed path worker reports unavailability. The path renderer keeps only the current viewport and coalesces input while a frame is running. Closing the dialog terminates workers and cancels pending requests.

### Event explanations

Calendar rows use two consistent lines: the event name and a separate left-aligned timestamp, with an independent About action. The nested explanation dialog presents bilingual definitions, practical observing value, general observing tips and limitations. It uses original inline SVG diagrams, created only when opened, marked conceptual and not to scale. No photographs, extra astronomy libraries, network calls or new ephemeris data are required. The explanation shell ships with the deferred astronomy panel. Bilingual content and SVG renderers load through a separate versioned dynamic import only when About is opened, and are included in the offline cache. Returning restores the original calendar and focus; Local Visibility explicitly changes to the selected event. General educational reference: NASA Science (https://science.nasa.gov/skywatching/ and https://science.nasa.gov/eclipses/). Solar viewing advice remains conservative; never use app timing to remove eye protection.

### Observation guidance

The default observer is the city reference point. Locate requests one high-accuracy fix with zero permitted cache age and a 12 s timeout. Use Current Location is a separate confirmation even near the city. No geocoding or time-zone inference occurs. All displayed civil times, including meteor dates, use the selected clock and real DST. Device radii above 100 m are flagged approximate (a UI convention). A fix expires after five minutes or on view disposal. Permission changes discard it where the browser supports permission notifications. OS location services may require connectivity. Coordinates never enter application state, calendar caches, links, QR, PNG or other exports.

TimeAtlas stars are ordinal planning heuristics, with no weather, probability, skyglow, atmospheric extinction, local obstructions or equipment model. 0–5 mean Not Recommended, Poor, Fair, Suitable, Recommended, Excellent. These cutoffs favor usable time, altitude and contrast. They are intentionally coarse. See [USNO twilight](https://aa.usno.navy.mil/faq/RST_defs), [NASA planetary geometry](https://science.nasa.gov/learn/basics-of-space-flight/chapter1-2/), [observing faint planets](https://science.nasa.gov/solar-system/planetary-alignments-and-planet-parades/), [GSFC eclipse definitions](https://eclipse.gsfc.nasa.gov/SEhelp/SEglossary.html) and the IMO table above for physical context. None assigns these ratings.

- Seasons and new Moon have no direct rating. Missing inputs or a model limit have no stars. No local eclipse, entirely below, outside contacts or a target below −0.5° means Not Visible (0). Otherwise ±0.5° around the geometric horizon is indeterminate. All subsequent caps combine by minimum. 0–1 for an accessible target means Poor Conditions. Higher values mean geometrically Visible.
- Start at 5. Target elevation below 5°, 10°, 20° or 35° caps at 1, 2, 3 or 4 respectively. Use the lower planet for a pair and the nominal radiant for a shower. For the Moon above a sunlit horizon cap at 2 when Sun >0°, 4 when Sun >−6°. No bonus for distance.
- Eclipse phases are sampled locally using the same solar disk geometry and lunar contact table as the calendar. Use the instantaneous relevant diameter magnitude (catalog correction at lunar maximum), never an area percentage. Partial below 0.02, 0.10, 0.30, 0.60 or above caps at 0, 1, 2, 3 or 4. Penumbral below 0.30 caps at 0, otherwise 1. Brief usable intervals under 5/15 minutes cap at 1/2. Protection is mandatory throughout solar viewing.
- Planets with Sun above −4°, −6°, −12° cap at 0, 2, 4. Mercury caps at 4, or 1 below 8° or with Sun above −6°. Elongation below 18° caps at 2. A Venus–Jupiter gap above 1°/3° caps at 4/1. Either planet within 15° of the Sun caps at 0. These are contrast and caution thresholds, never instrument safety guarantees. Uranus and Neptune assume optical aid and cap at 3 (1 with Sun above −12°). Opposition windows under 30/120 minutes cap at 2/4.
- Meteor samples use the fixed IMO radiant and a moonlight proxy. Sun above −12°/−18° caps at 0/3. An above-horizon Moon at least a quarter illuminated caps at 4, tightened to 2 at ≥65% illumination and ≥15° altitude. These are visibility proxies only. No drift, annual intensity, hourly count or peak time is inferred.
