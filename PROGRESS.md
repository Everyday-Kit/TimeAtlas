# Time Atlas — UI Refinement Progress

## Current checkpoint

- Status: **Not started — plan approved for implementation.**
- Target: `main`; inspect latest HEAD and concurrent changes before beginning.
- Planning commit: `23d0bcfe8d9637ee55534db12c9a5a2c777dccb8` (TODO.md).
- Implementation baseline/version: record actual HEAD and application version at start of implementation.
- Application changes: none.
- Tests/deployment: not run; documentation-only preparation.

| Stage | Status |
| --- | --- |
| P0 — Card entry points and toolbar | Pending |
| P1 — Card-specific City Details and city replacement | Pending |
| P2 — Swipe-to-reveal deletion and gesture arbitration | Pending |
| P3 — Sun & Moon details layout | Pending |
| P4 — Necessary testing, release and cleanup | Pending |

## Decisions and constraints

- Preserve the existing UI style, data/astronomy behavior, lazy loading and offline support.
- Toolbar order: Meeting → World Maps (existing `world-maps.svg`) → Add City.
- Home City is not removable; preserve existing home source choices.
- Picker changes are drafts until outer Save; swipe reveals Delete but never directly deletes.
- Run necessary targeted checks only; expand testing only for affected regressions. Follow existing version/cache update rules for application commits.

## Resume instructions

1. Read TODO.md and this file, inspect latest branch, HEAD, pending/concurrent changes and app version.
2. Start P0; if P0 and P1 are tightly coupled, implement together before publishing a working checkpoint.
3. Update this file with completed checklist references, changed files, decisions, exact test results, blockers, commit SHA and next action at each stage.
4. Finish P4, verify deployment where possible, report results and remove this file only after all requested work is complete. Retain unresolved items if interrupted.

## Log

- 2026-12-30: Detailed plan committed. No app code touched; no application version change or implementation test performed.
