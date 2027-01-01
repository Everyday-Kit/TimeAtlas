# City picker

The picker presents the core immediately and loads both country resources in parallel. It retains the user's query while the remaining rows arrive. Loading, empty results and failed preparation have separate messages. Reopening retries failed requests. The same component serves add, replace, manual Home and calculator selection. The browser Home tab shows representative clocks and the chosen clock. Manual search exposes the whole registry.

## Browse

Keep the existing Recently Used section for an empty query. Deduplicate it against the remainder. In the main list, use the following tie-breaks in order.

1. Up to three cities within 100 km of an already available authorized fix in location mode, ordered by spherical distance.
2. Explicit Home, then the representative city for the browser's canonical IANA zone.
3. Major cities in the reference zone, major cities in the reference country, then its other localities.
4. Remaining major cities and remaining localities.

Home takes precedence as the country reference. Skip country preference when unavailable. Core cities, administrative roots and featured Polish cities are major. Within each band prefer core records, then locale-aware display name and permanent code. No estimated populations. An equal UTC offset confers no preference. The device timezone never supplies coordinates. Ranking makes no permission request. Moving the ruler or entering a DST simulation cannot reorder the list.

## Search

Fold case, combining accents, Ł/ł, whitespace and apostrophes. Normalize once per indexed record. Search buckets contain exact codes or names, prefixes, exact aliases, other name or alias substrings and administrative or other context matches. Keep browse order within each bucket. Chinese short names, romanization, Polish spellings and combined province or parent names are searchable. Try 广州天河, Guangdong, CAN.TH, Krakow, Lodz, Wrocław or PL12.

Cache the index by catalogue size, language, Home, location and picker mode. Browser context belongs to the session. Results use 50-row pages with native buttons. Preserve the draft, focus and scroll on refresh when the option remains visible. A new query or category starts at page one. Use parent, region and country to disambiguate names. Map representatives and annual comparisons include selected places without expanding every specialist control into a thousands-row list. Sorting never changes stored card order.
