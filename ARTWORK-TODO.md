# Regional artwork occlusion remediation — P0–P5

Status: planned; no implementation or browser validation has been performed by this planning commit.
Baseline source audited: `11932261e59b5351206cd658eab122fd5dcb2fb6`. Start from the latest main, record its SHA and verify the baseline still holds. Follow AGENTS.md and [Artwork Design System](docs/artwork-design-system.md). Track stages, evidence, decisions, commits and interruptions in PROGRESS-ARTWORK.md. Fill ARTWORK-REPORT.md with measured results, not assumptions.

## Scope and confirmed static findings

- The city expansion added 26 mainland Chinese and 21 Polish distinct drawings (14 dedicated Polish cities plus seven other regional motifs). Seven regional aliases reuse dedicated Polish drawings: 54 generated entries, 47 distinct visible paths. Seven regions reuse core artwork. All 112 core JSON entries inspected contain nonempty maskPath; the regional generator emits none. See CITY-REPORT.md.
- src/data/artwork.ts outlineSky creates a luminance mask: white background, optional black filled maskPath, and black strokes for path/detailPath. Buildings render above the masked sky. Without filled geometry only the lines occlude, allowing sunlight/moonlight/stars/clouds through solid interiors.
- src/domain/sky.ts project is a decorative projection, not physical angular scale. Sun center x 38–322, moon x 88–272, y 13–40; sun rays reach radius 12 (plus stroke), moon disk radius 7.5. src/ui/sky.ts uses shared masked groups; sky-overflow.css adds -21 CSS px normal mode and 0 compact mode, including transition. Keep these rules. Measure transforms in actual SVG coordinates rather than assuming CSS pixels equal SVG units.
- src/ui/share-image.ts clones and rasterizes the shared SVG, copies computed styling and celestial offset. PNG parity, overflow/clipping and mask references must be verified, not assumed.
- scripts/cities.mjs currently checks allowed drawing-path characters, not filled occlusion coverage. Existing tests check projection and city integration, not systematic regional occlusion. Confirm actual failure with deterministic rendered baseline fixtures before implementation.
- Previous city report measured regional art at 17,760 raw / 1,972 gzip bytes, and four expanded data files at 298,057 raw / 100,097 gzip against 320,000 / 120,000 allowances. These are historical figures; remeasure on current baseline. Do not raise budgets to pass.

## P0 — Baseline and reproduction
- [ ] Read relevant generator, render, export, build, release and test code; map resource ownership and all 54 generated IDs to 47 drawing identities.
- [ ] Record exact baseline commit, build version, six core art bundle hashes, individual core data hashes, regional path/detail/stars/IDs, city assignments and size metrics.
- [ ] Reproduce transparent solid interiors with deterministic synthetic solar/lunar positions and real time examples; include Spodek, mountain, tree, temple, bridge and mining structures. Record browser, viewport, mode and coordinates. Distinguish missing filled masks from intentional holes, clipping and foreground text overlap.
- [ ] Capture before images/fixtures; identify independent export defects if any. Do not claim all paths exhibit the same overlap at all times.

## P1 — Build-time motif contract and composition
- [ ] Upgrade the generator's reusable motifs to carry drawing path, explicit maskPath and optional detailPath; use a small pure composer that preserves visible path order and existing detail styling. No runtime geometry engine, path parser dependency or per-frame collision detection.
- [ ] Close solid silhouettes deliberately, e.g. mountain to ground; distinguish structural edges from water, windows, decorative lines and cables. Preserve real openings in bridges, gates and mine frames; mask solid supports and roofs, not open air. Do not simply fill or close all visible paths.
- [ ] Define consistent winding/fill-rule semantics. Overlapping opaque shapes must union, not accidentally cancel; use appropriate winding or separate shapes if necessary. Prefer the current single-path format where robust; justify any schema change and keep core assets/rendering unchanged.
- [ ] Keep original visible drawing coordinates, line widths, detail paths, stars, IDs and city bindings unchanged. Reuse the shared renderer; only make a narrowly scoped renderer/export fix if tests prove it necessary.
- [ ] Document invariants and trade-offs alongside the relevant code and long-term specification.

## P2 — Complete all masks
- [ ] Cover China (26): CN-TJ, CN-HE, CN-SX, CN-NM, CN-LN, CN-JL, CN-HL, CN-JS, CN-ZJ, CN-AH, CN-FJ, CN-JX, CN-SD, CN-HA, CN-HB, CN-HN, CN-GX, CN-HI, CN-GZ, CN-YN, CN-XZ, CN-SN, CN-GS, CN-QH, CN-NX, CN-XJ.
- [ ] Cover Poland dedicated (14): Wrocław, Poznań, Gdańsk, Łódź, Szczecin, Katowice, Lublin, Toruń, Zakopane, Sopot, Malbork, Wieliczka, Rzeszów, Białystok.
- [ ] Cover Poland independent regional (7): PL-08, PL-16, PL-18, PL-20, PL-24, PL-26, PL-28.
- [ ] Preserve matching masks for aliases PL-02/04/06/10/22/30/32 (shared with Wrocław/Toruń/Lublin/Łódź/Gdańsk/Poznań/Szczecin respectively).
- [ ] Review each unique geometry for solid interior, genuine opening and outside sky; record evidence by ID. Use a representative locality per drawing from the actual catalogue; preserve all 54 entries and 47 distinct visible paths.
- [ ] Regenerate assets deterministically; do not edit generated outputs by hand or touch the six core bundles, catalogue, public tokens or existing share formats.

## P3 — Build gates and geometry tests
- [ ] Reject missing/blank masks for new opaque artwork, malformed or nonfinite path geometry, unexpected out-of-bounds geometry, empty fill, unresolved art IDs and alias mismatches. Ensure parser/validator handles the SVG commands actually used and true geometric bounds (not raw control-point limits); explicitly test relative paths, arcs and closed subpaths.
- [ ] Add deterministic per-motif/illustration fixtures with independently reviewed solid/void/outside sample points; assert filled masks cover required interior, retain openings and avoid overmasking. Validate rendered mask geometry, not just nonempty fields.
- [ ] Sweep synthetic sun/moon centers over the projected band, including partial/full occlusion, tangent/stroke margins, moon rotations and open structures. Test normal/compact offsets and animation intermediate transforms; use actual user-space transforms. Compare masked output to independently specified expected regions, allowing documented antialiasing tolerance; fail meaningful pixel leakage and overmasking. Ensure tests detect the original defect and representative intentionally broken masks.
- [ ] Check all 54 generated entries, 47 unique paths, 7 aliases and 112 unchanged core entries. Extend existing generator/verification and unit/browser harnesses; no duplicated runtime solver.

## P4 — Rendering, export and offline regression
- [ ] Chromium and WebKit, ordinary and compact modes, minimal mode (art hidden), light/dark, representative 320/390/768/1280 viewport widths. Use a pragmatic matrix: exhaustive synthetic geometry across 47 drawings and representative browser combinations plus at least one before/after render per drawing; avoid a redundant full Cartesian product.
- [ ] Real astronomical examples spanning spring/autumn equinox, summer/winter solstice, horizon/transit, lunar phases/limb rotation; include both countries, time scrubbing, playback and mode transition. Preserve projected coordinates/opacity and numerical astronomy.
- [ ] Verify actual PNG output for both modes/themes, partial/full occlusion, unique mask IDs across cards, offscreen cities and SVG clipping/overflow. Reuse shared export path; if parity fails, fix narrowly with regression evidence. Verify existing core visuals with unchanged resources and representative screenshots; distinguish intentional foreground clipping from defects.
- [ ] Test deferred artwork load, fallback and retry, first offline use after complete caching, resource upgrade and mixed shared links. Compare 47 before/after images or contact sheets, link artifacts in report; do not put bulky generated images into production assets.
- [ ] Run independent suites so one failure does not hide others. Record actual commands, environment, result and blockers; never weaken valid tests.

## P5 — Release and final acceptance
- [ ] Complete type checks, units, deterministic generation, production build, verification and appropriate full regression via existing scripts. Record browser/engine coverage and any unavailable physical-device checks.
- [ ] Measure current baseline vs candidate startup entry/transfer, offline raw/gzip, regional pack size, inventory, interaction/frame cost and cache preparation. No extra startup request or runtime collision cost; meet existing gates without increasing budgets. Reduce redundant mask data if necessary without compromising geometry.
- [ ] Acceptance: 47/47 unique masks and 54/54 entries validated; 112/112 core masks and original resource hashes unchanged; original visible regional paths/IDs unchanged; zero unexpected leakage/overmasking in documented coverage; no changes to astronomical results, card geometry, public codes, dependencies or budgets. Record explicit limitations, not universal guarantees.
- [ ] Use existing version/SW mechanism; verify released version, asset inventory/hashes and live representative CN/PL cards and PNG. Do not publish unverified defective functionality. Update CITY-REPORT.md if needed without rewriting historical measurements.
- [ ] Finalize ARTWORK-REPORT.md, design system and applicable AGENTS rules. Remove completed TODO/PROGRESS only after verification; keep unresolved items with reasons. Commit coherent stages; no stage-by-stage confirmation required.

## Non-goals

No redesign of astronomy, global sky position/size/offset, existing 112 artworks, card layout, palette, city metadata, sharing protocol or unrelated features. No dynamic avoidance, arbitrary hiding/relocation of visible objects, raster artwork or new dependency. If a broader defect is proved, record scope and make the smallest compatible fix; do not silently extend the task.
