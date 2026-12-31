# TimeAtlas — City Details and date/time controls

- Baseline b8e4c76 (270101-258). Initial build verified 68 resources, 1,801,834 bytes. Entry JS 70,946 bytes gzip.
- P0 complete. Offline Chromium checks covered every picker host and bilingual 12/24-hour layouts at 320–1280px. Fixed the narrow Chinese period hit area. Nonnumeric edits become 00. Numeric overflow is capped before validation. Invalid fields use the existing outer border and screen-reader feedback.
- P1 implemented. Work and contact hours use independent all-day flags. Stored times stay valid, including legacy off-grid contact minutes. Previous-day shift eligibility now applies across holidays and private overrides on cards and meeting tracks. Calendar unit tests passed, including midnight and DST.
- P2 final quick build, tests, Pages verification and task cleanup pending. Keep HOLIDAY-TODO.md separate.
