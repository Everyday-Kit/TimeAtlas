# TimeAtlas • Implementation log

Baseline 988ba23, 261230-108. Clean main. No changes from older working directories. The [previous progress log](https://github.com/Everyday-Kit/TimeAtlas/blob/988ba23/PROGRESS.md) covers the original migration.

## Resume
1. Fetch main and check for newer work. Read TODO.md and this file. Use the first unchecked item. Do not replace newer files with previous working copies.
2. Use a full clone and Node from .nvmrc. Run npm ci, npm run check, npm test and npm run build. Run TIMEATLAS_SMOKE_ONLY=1 python tests/browser/interaction.py with Playwright and Chromium. Additional targeted checks are recorded below.
3. Check off only verified work. Commit source and logs together. A main commit increments release metadata and the complete cache manifest automatically. Verify the latest [publish run](https://github.com/Everyday-Kit/TimeAtlas/actions/workflows/deploy.yml). Revert through a new commit if required.

## Checkpoint 0
Plan saved. Next is the time controller and scheduler. Default quick publish remains enabled. Existing production behavior stays in place until each checkpoint passes its tests.

## Checkpoint 1
Shared TimeController handles selection and playback, including pause on background and range limits. State changes synchronously refresh controls and schedule one shared visual frame. The astronomy adapter now computes cached apparent subsolar points. npm run check, npm test (26 passed), npm run build, quick Chromium interaction and playback tests passed including all 11 speeds, both dock states and rollover. Next is the offline map.

## Checkpoint 2
Added offline world daylight, city selection and Sun & Moon details. Type checks, 26 unit tests, production manifest checks, interaction, playback and tests/browser/daylight.py passed locally in Chromium. Verified first open offline, summer solstice UTC and London DST, raster brightness, 320/390/768/1280 layouts, language and theme, playback after closing, Now and a locked share containing only abstract zones. Next are feature boundaries, lazy export and performance budgets.

Published milestones on main are [plan](https://github.com/Everyday-Kit/TimeAtlas/commit/71670e7), [time controller](https://github.com/Everyday-Kit/TimeAtlas/commit/bfeab60) and [daylight map](https://github.com/Everyday-Kit/TimeAtlas/commit/1f852ee). [Map deployment](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/52655930822) passed, and the live HTML showed 261230-111 and the map toggle.

## Checkpoint 3
Separated settings, groups, backups, profile editing and the meeting chart. The chart owns its bounded aggregate cache. Added lazy PNG and QR export, offscreen layout deferral for long lists, and [performance measurements and budgets](PERFORMANCE.md). Verified the production build, versioned chunk imports, 25 cached bodies, 28 unit tests, quick Chromium interaction, playback, daylight, migration, distribution and 6/32-card benchmarks. First offline PNG and map use, group switching, QR reload, cache repair, scroll and sort passed. The navigation smoke test now uses Playwright locator assertions to avoid intermittent string evaluation under CSP.

All planned implementation items are checked. On resume, check the [publication record for this commit](https://github.com/Everyday-Kit/TimeAtlas/actions/workflows/deploy.yml) and match the footer and worker version to the current main build. If the publish step failed, inspect its logs before retrying. Full WebKit validation is still an optional manual workflow. Keep this log and add future work as new unchecked items.

## P1
Started from 1385186. Scope is section 4 of TODO.md. Preserve current features, UI and offline distribution. User requested deletion of the working checklist and progress log after validation.

The UI now has a read-only session and typed command subsets. Extracted card interaction, civil time selection, time display and formatting, altitude chart, Sun & Moon dialog and shared sky labels. Vite produced CSS identical to 261230-112. Five new state tests cover normalization, group isolation, failed writes, locked shares and timeline persistence. Browser regression added for pointer cancellation, saved order, DST gap and fold.

Passed type checks, all 33 unit tests, production build, CSS byte comparison, Chromium interaction, 11 playback speeds, solar, UI, daylight, migration, card interaction and distribution checks. Browser cache verified for all 25 resources, including offline fixed links, QR fragments, PNG downloads and cache recovery. Next is cleanup, release verification and publishing. No full WebKit run requested.
