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
