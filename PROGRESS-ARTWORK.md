# Regional artwork remediation progress

Status: planning complete; implementation not started.
Static audit source: `11932261e59b5351206cd658eab122fd5dcb2fb6`.
Implementation baseline SHA/version: pending P0 (latest main at execution).
Plan: [ARTWORK-TODO.md](ARTWORK-TODO.md). Contract: [Artwork Design System](docs/artwork-design-system.md).

| Phase | Status | Commit / evidence | Next action |
| --- | --- | --- | --- |
| P0 Baseline | Not started | Static audit only | Reproduce and record baseline |
| P1 Motif contract | Not started | — | After P0 |
| P2 All masks | Not started | — | After P1 |
| P3 Build and geometry gates | Not started | — | Develop alongside P1/P2 |
| P4 Browser/export | Not started | — | After geometry gates |
| P5 Release | Not started | — | After acceptance |

## Decisions already made
- Retain shared luminance-mask rendering and astronomical projection; fill opaque foreground interiors, do not route celestial objects around them.
- Fix source generator, not generated files. Keep core art and public city assignments intact.
- No new runtime collision logic or budget increases.

## Resume checklist
Read AGENTS.md and task plan, check latest main and working tree, locate last verified commit, rerun incomplete checks, continue outstanding items. Never mark a stage complete without evidence.

## Work log
Add dated entries with phase, changes, affected IDs, decisions, commands/results, commit, remaining blockers and next step. Record actual browser and offline evidence. No execution results yet.
