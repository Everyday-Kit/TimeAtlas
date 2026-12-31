# Calendar review · 1 Jan 2027

Start a46e964. User narrowed review to 2026–35. Preserve older records, skip historical triage. P0 in progress. Use docs/calendar-2027.md as source and decision log. Baseline build 270101-247, 70 assets, 1938170 / 934520 bytes. P1, P2, release pending.

User follow-up replaces retention. Ship only 2026–35, Jan 1 estimated from same city's 2026 record before that, configured weekdays otherwise. Shared decoded data per area. P0 passed dry run, generator tests, --check, 11 calendar unit tests and type checks. See decision log. Continue with P1.

P0 tree verified against GitHub commit ee1d9fef9d11426a15fa1e15cf7e6bf2d44a3f39. P1 scope decisions and evidence in docs/calendar-2027.md. Generator names-only and reproducibility clean. P2 rerun prepared in scratch with all five API snapshots. Finish projected checks, release and cleanup.

P1 tree verified against GitHub commit 6ac63ed84b45f4b2a18621f7334f2061594a1bb4. P2 comparison and rule checks complete for 2026–35. See docs/calendar-2027.md and calendar-changes.md. Local type checks, 74 unit tests, 5 generator tests, packed verification, Chromium offline EN/ZH coverage, calendars and upgrade from 270101-247 passed. Verify final release and Pages before cleanup.
