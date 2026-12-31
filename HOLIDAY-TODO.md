# Holiday TODO — Calendar evidence and data quality

## Execution contract

Work against the latest main branch and follow [AGENTS.md](AGENTS.md), [HOLIDAYS.md](HOLIDAYS.md), the [evidence ledger and comparison procedure](docs/calendar-review.md), and [date and grade changes](docs/calendar-changes.md).

- Execute P0 → P1 → P2 in this run. Do not wait for future government publications. Check the Waiting section once for newly available evidence; implement any now-actionable item in its corresponding phase.
- Use `HOLIDAY-PROGRESS.md` for resumable progress, source URLs, jurisdiction/year/scope, decisions, unresolved conflicts, tests and commits. Resume an existing holiday progress file if present. Keep unrelated TODO/progress files and concurrent changes intact. Commit coherent verified batches.
- Prioritize primary laws, gazettes, annual orders and dated official notices; use independent comparisons for discovery and corroboration, never as automatic imports. Check publication/effective dates, amendments, local civil dates, sector and subdivision scope. Record unsuccessful searches and access limitations. Do not equate missing records with working days or provider agreement with official confirmation.
- Preserve the existing annual confidence definitions, date-level estimates, historical boundaries, full-day suspension rules, names and substitution/workday semantics. Never promote grades without meeting the existing evidence criteria. An annual announcement supersedes upstream for its scope; do not patch a complete announcement table. Keep employer-specific arrangements in personal calendars.
- Keep the pinned source, generator, packed data contract and offline-first architecture unless a concrete correctness defect requires a narrowly scoped change. Do not add runtime APIs, new calendar libraries, guessed dates, universal holiday assumptions, UI redesigns or unrelated refactors. Preserve licensing constraints.
- An investigation can be closed when the supported correction or documented no-change decision is verified. Where adequate evidence is unavailable, retain the existing conservative data/grade and move the precise unresolved item to Waiting with reason, source to check and next review trigger. Do not loop indefinitely or treat speculative coverage as success.

## P0 — Published 2026–2027 evidence and known conflicts

- [ ] Almaty: retrieve a dated, archived 2026 Kazakhstan official annual work/rest calendar; cross-check transfers and applicable five-day schedule. Review published 2027 nonconditional dates and retain conditional religious dates as estimates until determined.
- [ ] Moscow and Budapest: obtain consolidated 2026–2027 replacement/workday orders and amendments, including Hungary's Christmas Eve provision and 2027 work-order decree. Confirm original and replacement dates, including weekend work.
- [ ] Taipei and Kuala Lumpur: verify the applicable annual holiday and replacement rules for 2026–2027, Taiwan's statutory versus civil-service scope, Malaysia's federal territory overlaps and replacement/additional Eid days; do not adopt government-only schedules as universal.
- [ ] Yangon: resolve the 2026 April/May Kason discrepancy and Deepavali against authoritative dated notices; search for the 2027 gazette and check announced periods and explicit workdays.
- [ ] Dhaka and Manila: obtain any published 2027 official annual or supplementary notices, check 2026 amendments, scope and special working/non-working days. Keep undetermined moon-based dates tentative.
- [ ] Cairo: investigate already-issued 2026–2027 Eid extensions and sector-specific transfers; preserve correct statutory/observed-date distinctions. Check any currently available relevant moon determinations in Jakarta, Almaty and other affected areas.
- [ ] Check the remaining currently available 2026–2027 evidence gaps in the jurisdiction ledger, particularly Karachi and Kathmandu (Sindh scope; Bikram Sambat year boundaries), and any documented one-off or substitute-day conflict. Prioritize actual errors and ambiguous work/rest status over grade counts.

## P1 — Legal scope and difficult jurisdiction evidence

- [ ] Tehran: seek applicable official Solar Hijri 1404–1406 calendars and adjacent boundaries, moon decisions and closure scope. Kabul: obtain current applicable labor law and holiday directives, including later Eid notices. Do not upgrade from secondary lists alone.
- [ ] Delhi, Mumbai, Bangkok and Ho Chi Minh City: verify generally applicable legal/public holiday scope and already published annual choices; distinguish state, bank, civil-service and private-sector calendars, individual agreements and employer-selected days. Apply the same scope review to other employer-dependent areas in the ledger, including Gulf jurisdictions and Morocco where relevant.
- [ ] Review other documented jurisdiction-specific discrepancies and available primary evidence (e.g. Ontario Easter Monday, Swiss/Greek Sunday rules, Spanish observed Mondays, Brazilian election days, US state-office dates, Fiji/Ghana/Kenya/Nigeria ad hoc announcements). Correct only comparable scope; do not blindly merge providers.
- [ ] Review Kyiv's already verified historical suspension boundaries against applicable evidence; check whether any new martial-law decision or amendment is published. Preserve the existing conservative cutoff unless authoritative evidence supports a change.

## P2 — Historical and long-horizon audit

- [ ] Re-run the reproducible comparison for remaining 2020–2025 historical and 2028–2035 projected discrepancies, using the existing pinned sources and documented comparator; retain useful reproducible diagnostics without redistributing third-party datasets.
- [ ] Investigate historical conflicts in priority order: explicit work/rest disagreement, missing mandatory/substitute days, temporary orders, then names or observed flags. Correct evidenced errors and document investigated no-change decisions. Do not apply recent rules retroactively.
- [ ] Validate long-horizon fixed statutory dates, deterministic movable holidays and legally defined observance rules where possible. Verify rule computations and known effective-date boundaries; keep future annual confidence and date-level estimates conservative. Do not invent future work swaps, discretionary holidays, moon decisions or Sri Lankan Poya schedules. No extension beyond the supported 2020–2035 coverage.
- [ ] Audit the resulting annual evidence and grade distribution, per-area changes and unresolved gaps. Report both cities and unique jurisdictions where relevant; a higher grade count is not an acceptance target.

## Waiting for Official Publication / Evidence — not a blocker for P0–P2

Review in June and December, or when the relevant notice is published. If new evidence is already available at execution time, process it now rather than deferring it. The following boundaries reflect the 31-Dec-2026 evidence ledger and must be checked against the latest applicable sources.

- [ ] Kyiv: next martial-law decision and any amendments to 2136-IX. Only complete local days through 28-Jan-2027 are currently verified; check the transition date separately and preserve historical boundaries.
- [ ] Mainland China: official annual work swaps and complete break periods from 2028 onward; wait for each State Council annual notice. Keep statutory projections distinct from published schedules.
- [ ] Sri Lanka: gazetted annual Poya/public days from 2028 onward; wait for applicable official gazettes; do not interpolate.
- [ ] Jakarta and Almaty: final 2027 conditional Eid/Qurban Ait determinations; also check outstanding official moon decisions for other affected jurisdictions when issued.
- [ ] Yangon 2027 gazette, Manila supplementary proclamations, Cairo Eid extensions/sector orders and other pending annual or one-off notices if not yet available during P0–P2. Track the exact missing publication rather than deferring already published parts.
- [ ] Add precise evidence-blocked items identified during P0–P2 with jurisdiction, year, reason, last checked date, publisher/source and next review trigger.

## Acceptance, release and cleanup

- Update the existing source evidence, official tables, targeted corrections and name mappings only as warranted. Regenerate through the documented generator; never hand-edit generated JSON. Update the evidence ledger, comparison/changes documentation and source attribution with dated findings, scope, unresolved conflicts and grade rationale.
- Run focused generator tests, inventory/translation validation (no unresolved names), reproducibility, confirmed-year protection, decoded-record and hash checks, and before/after date/grade diffs. Verify affected local-day work status, countdowns, meeting warnings, substitution/explicit workdays, personal overrides and conservative handling of partial/estimated data; test bilingual display only where labels changed.
- For application/data changes, use the normal quick release: relevant type/unit/build checks, focused browser and offline smoke tests, version and full Service Worker inventory synchronization, and GitHub Pages deployment verification. Record actual results. Check package/offline budgets; no full application performance or cross-browser matrix unless material runtime/architecture changes or a regression warrants it. Documentation-only changes need no version bump.
- Report corrections, sources, coverage/grade changes, no-change decisions, remaining publication blockers, tests, commits and deployment status. Remove completed entries only after verification; keep actionable unresolved entries or move evidence-blocked ones to Waiting with reasons. Clean up `HOLIDAY-PROGRESS.md` after verified completion (retain it if execution is interrupted or actionable work remains). Do not delete this file while Waiting items remain.
