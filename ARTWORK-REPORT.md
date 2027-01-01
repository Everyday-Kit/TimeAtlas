# Regional artwork occlusion remediation report

**Status: template only — remediation and acceptance have not been executed.**
Static audit source: `11932261e59b5351206cd658eab122fd5dcb2fb6`.
Implementation baseline / release / commit / CI / deployment: pending.
Plan: ARTWORK-TODO.md. Contract: [Artwork Design System](docs/artwork-design-system.md).

## Findings and remediation
Static audit: 112/112 core entries have maskPath; the regional generator supplies none for 54 entries / 47 distinct drawings. The existing mask clips outline strokes but lacks filled interior occlusion for these drawings. Record reproducible failures and exact fixes here.

## Quantitative acceptance
| Metric | Audited / historical baseline | Measured after | Evidence |
| --- | --- | --- | --- |
| Core mask coverage | 112/112 | Pending | |
| Regional unique masks | 0/47 | Pending | |
| Regional entry masks | 0/54 | Pending | |
| Shared aliases matching | 7 drawing aliases; masks absent | Pending | |
| Core asset hashes unchanged | Baseline to record | Pending | |
| Regional visible paths/IDs unchanged | Baseline to record | Pending | |
| Unexpected leakage / overmasking | Reproduction pending | Pending | |
| Regional raw/gzip bytes | 17,760 / 1,972 historical | Pending | |
| Expanded data raw/gzip bytes | 298,057 / 100,097 historical | Pending | |
| Entry JS / initial transfer | Remeasure baseline | Pending | |
| Offline inventory / raw / gzip | Remeasure baseline | Pending | |
| Interaction / frame / cache preparation | Remeasure baseline | Pending | |
| New runtime dependencies / collision cost | None | Pending | |
| Astronomy and public code changes | None intended | Pending | |

## Per-drawing verification
Attach a 47-row ID/subject/representative city/solid/void/outside/geometry/browser/PNG result ledger, with the seven alias checks. Link before/after contact sheets or CI artifacts; identify browser, sizes, modes, theme, time and fixture coordinates.

## Test and release evidence
Record exact commands, engine versions, actual pass/fail/skipped counts, antialiasing tolerance and fixture coverage. Include build gates, unchanged hashes, offline/SW upgrade, export verification, CI URL and deployed version. No test results yet.

## Remaining limitations and acceptance
Document unresolved defects, untested devices, coverage limits, and decisions. Do not infer universal absence of overlap from sampled rendering. Pending final acceptance.
