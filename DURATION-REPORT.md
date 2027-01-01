# Duration Calculator verification

Release [fad2ebb](https://github.com/Everyday-Kit/TimeAtlas/commit/fad2ebb74b5c9c3e4df402c590ffd5eb2cf5631c), version 270102-351. Compared with a clean full-history build of [a58e493](https://github.com/Everyday-Kit/TimeAtlas/commit/a58e493ad98ce32ca97abf217a7d54460afa0e15), version 270102-345. The public site was serving 270102-344 before this change. The last documentation commit does not publish.

## Behavior and boundaries

- The shared dropdown keeps one listbox, stable machine IDs, localized input text, fresh decorative icons and a separate arrow. Choosing an option supersedes a pending text edit. Six presets remain.
- The user's revised matching rule supersedes the original plan. Typing `flight`, ` Flight ` or `航班` produces the same preset. Restored and imported custom entries follow that rule. Nonmatching custom labels retain spelling. Blank category edits select General. The importer validates the submitted summary before merging categories and regenerating the preview.
- Both drafts use direct point labels and the [compact right-aligned duration editor](docs/inline-duration-editor-models.md). H and M form one session. Only changed minutes create a relative endpoint and clear its fold. Unknown values stay unknown until explicitly edited. Reset affects the confirmed mode only.
- The editor supports 0–120,000,000 minutes. The independent civil range remains 1900–2100. A valid duration that takes an endpoint outside that range stays editable, shows an error and prevents export.
- Calculator summaries, time offsets from now, calendar countdowns, clock-change magnitudes, meeting shortcuts, charts and event details use uppercase compact Latin suffixes. Clock syntax, offsets, prose, rates and serialized v1 units retain their own formats. The only city-card changes concern duration text. No card CSS, clock editor, budget, schema or dependency change.

## Measured bytes

| Surface | Before raw | After raw | Before gzip | After gzip | Gzip change |
| --- | ---: | ---: | ---: | ---: | ---: |
| Startup JS | 190,903 | 191,761 | 72,631 | 72,941 | +310 |
| Startup CSS | 73,344 | 74,495 | 14,675 | 14,839 | +164 |
| Initial transfer, 5 requests | 419,058 | 421,067 | 217,563 | 218,018 | +455 |
| Deferred calculator JS | 19,786 | 23,318 | 9,590 | 10,847 | +1,257 |
| Deferred duration CSS | 4,063 | 5,198 | 1,153 | 1,411 | +258 |
| Offline inventory, 83 resources | 1,894,345 | 1,900,833 | 948,664 | 950,593 | +1,929 |

The initial transfer includes HTML and two fonts. The browser harness uses gzip level 6. Other rows use the build verifier's Node gzip settings. Totals overlap. The calculator JS and its stylesheet stayed deferred. Both builds passed existing budgets and 20 legacy hashes.

Chromium 158, six clocks, 390 × 844, fresh contexts and alternating builds. Six runs per build on the project harness (55 ms plus compressed bytes / 420,000 bytes per second). Median first clock was 641 → 610 ms, offline readiness 3,745 → 3,537 ms and first offline calculator activation through row layout 113.6 → 111.8 ms. Six batches of 40 alternating hour edits gave median commit-to-layout costs of 1.6–2.3 ms per batch with 95th percentiles of 2.2–4.1 ms. These are two-point drafts with concurrent test load. Timings are descriptive and cannot establish a speedup or physical-device latency.

At the 200-point limit, 11 alternating edits of the first interval produced median commit-to-layout times of 171 ms in a continuous timeline and 66.4 ms in 100 independent intervals. Totals were correct (3H20M and 1H41M) and the original input stayed mounted. Large timelines can still show a pause on commit. Recalculation and persistence occur on commit, outside ordinary typing.

## Verification

- Node 24.24.0, TypeScript (app and worker), 115 unit tests (112 at baseline), production build, offline annual data comparison, holiday name tests and unchanged calendar generation. No budget increases.
- Chromium 158 and Linux WebKit 26.5. Isolated dropdown and editor checks cover icon selection, disabled controls, all alignments, compact sizing, hit regions, value normalization, Escape, Tab and single commits. Offline calculator tests cover both modes, synthetic composition, taps, 160-unit labels, maximum hours, negative and zero durations, downstream updates across DST and preset selection. Mobile matrix covers 320, 360, 390, 430, 768 and 1280 CSS px, English and Chinese, light and dark. The separate control snapshot covered 192 configurations. Before/after screenshots inspected at mobile widths.
- Both engines verified v1 round trips and conversion of an imported same-name custom category to a preset. Chromium verified raw download and clipboard equality. Exported English durations still use lowercase d/h/m.
- The complete regression script passed on 270102-350. After the final numeric guard, the separately built 270102-351 passed all 36 checks in `sh scripts/regression.sh --built ../baseline/dist` (annual data and 35 browser suites). This includes both-engine dialog and interaction regressions, real storage upgrade from 270102-345, quota failure and repair, one surviving cache, hash checks, fresh offline use, city interactions, calendar, astronomy, maps and exports.

## Deployment

[Quick publish run 53180653212](https://github.com/Everyday-Kit/TimeAtlas/actions/runs/53180653212) verified and deployed the six stages in a single main update. A fresh build of the published tree reproduced the tested worker byte for byte. The workflow's optional audit job was skipped in quick mode. The following checks ran independently against [GitHub Pages](https://everyday-kit.github.io/TimeAtlas/).

- `tests/browser/live.py` matched the worker, directory entry and 83 SHA-256 resource hashes (1,900,833 bytes) for 270102-351.
- The first automated browser setup failed to install the worker through the environment proxy. With the proxy CA trusted in an isolated test profile, Chromium activated the public worker and verified all 83 cached response hashes against the local manifest. Closing the original page and opening a new tab offline confirmed service worker navigation, first calculator use, bilingual preset matching, 3H00M display and `Flight +3h00m` in v1 export. No application security or cache policy changed.
- The project’s live `distribution.py` audit also passed cached body and request checks, fresh offline astronomy and maps, annual worker, fixed share, QR, PNG and reload.

## Outstanding verification

- Linux WebKit and simulated touch cannot establish native iOS Safari or Android Chrome keyboard, focus zoom, system clipboard and orientation behavior. See [TODO.md](TODO.md).
- The standard Chromium picker regression passed. An additional run of its assertions on WebKit with origin requests rejected failed on the existing Work Schedule hour selection. On both builds a click or tap on `09` left selection 0–0 and programmatic focus selected 0–2. Typing after a tap can therefore edit a single position. This is separate from the new editor. The existing Inline Time Editor and its tests were left unchanged. A diagnostic run using programmatic focus for both actions reached the later profile layout checks and timed out on the Cancel button. It is excluded from the passing suite count.
