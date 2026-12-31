# TimeAtlas — City Details and date/time controls

- Base b8e4c76, release 270101-258. Initial build verified 68 resources, 1,801,834 bytes. Entry JS 70,946 bytes gzip.
- P0 implemented. Type checks and picker unit tests passed. A 320px Chinese layout test exposed a 1px overlap, so the inner period padding was removed for a repeat check. Date and DateTime use titled dialogs. DateTime and Work Schedule share numeric entry, including automatic upper bounds without warnings. Contact Hours keeps linked half-hour options.
- P1 pending. Apply work eligibility on the shift start date. Legacy validation rejects equal endpoints for both schedules. Preserve existing valid times, including off-grid contact minutes.
- P2 pending. Check type safety, unit tests, offline hosts, quick smoke, resource hashes and Pages. Holiday evidence maintenance is separate.
