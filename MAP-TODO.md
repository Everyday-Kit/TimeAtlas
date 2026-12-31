# TimeAtlas — World Map Viewport Rendering TODO

Status: Planned (2026-12-31)

## Goal and scope

Replace bitmap magnification where present with viewport-resolution rendering of the global daylight map. Keep coastlines, borders, solar/twilight boundaries and markers sharp at supported zoom levels, including Retina displays. Preserve astronomical accuracy, existing projection, visual design, responsive layout, time playback, gestures, bilingual UI, and offline-first behavior. Share infrastructure with the Time Zones map where useful; leave the Changes chart outside this renderer.

Preferred approach: Canvas 2D viewport redraw, vector geometry, logical layer separation, and adaptive geometry precision where measurements justify it. Confirm the current renderer first; retain existing SVG/vector paths if they already meet the goals. Do not introduce a GIS framework, online tile service, WebGL, Worker or OffscreenCanvas without evidence of need.

Follow AGENTS.md and work from the latest main. Use PROGRESS-MAP.md for checkpoints, baseline measurements, architectural decisions, completed tasks, test results and interruption recovery. Keep unrelated TODO files and ongoing changes intact. Use small coherent commits.

## P0 — Audit and baseline

- [ ] Locate the existing daylight/time-zone rendering, projection, map interaction, astronomical calculation and data-loading modules. Identify whether zoom uses CSS transforms, bitmap scaling, SVG, or actual redraw.
- [ ] Inspect CSS dimensions vs canvas backing dimensions, devicePixelRatio, source geometry resolution, twilight sampling and antimeridian handling. Distinguish pixel-resolution defects from insufficient source geometry.
- [ ] Record baseline screenshots at 1×, 2×, 4× and maximum supported zoom; compare mobile Retina and desktop. Record render/frame cost, approximate backing-store memory, first-load JS/transfer and offline inventory sizes.
- [ ] Identify current zoom bounds, pan/wrapping rules, marker hit testing, playback and modal lifecycle. Preserve their intended semantics.
- [ ] Choose the smallest coherent implementation; record findings in PROGRESS-MAP.md before restructuring.

## P1 — Viewport-level rendering and HiDPI

- [ ] Introduce or reuse a single viewport model with CSS width/height, zoom, pan offsets, effective pixel ratio and visible bounds. Keep map-world coordinates separate from CSS screen coordinates and physical pixels.
- [ ] Centralize projection, inverse projection, worldToScreen, screenToWorld and visible-bounds calculations; reuse the existing map projection rather than creating a conflicting one.
- [ ] Render geometry directly into the visible viewport at its current transform. Do not allocate a zoom-scaled full-world bitmap or rely on CSS magnification as the final rendered state.
- [ ] Size canvas backing buffers from CSS viewport size × effective DPR, with a measured pixel-budget limit and graceful fallback on memory-constrained devices. Reallocate only when backing size changes; reset transforms safely after resize. Keep CSS sizes stable.
- [ ] Observe actual container size and DPR changes, including orientation, desktop browser/window changes and reopening dialogs. Handle initially hidden or zero-sized containers.
- [ ] Keep line widths, city markers, subsolar marker, labels and hit targets consistent in screen space at different zoom levels. Preserve clipping, zoom limits and pan bounds.
- [ ] Verify the visible geographic position remains stable through zoom and resize. Reassess after P1: if clarity, geometry accuracy and performance already meet targets, avoid unnecessary LOD or complex refactors.

## P2 — Geographic geometry and adaptive detail (conditional)

- [ ] Prefer existing vector geography. Only add more detailed licensed, attributed local data if source simplification is visibly limiting supported zoom levels.
- [ ] If needed, precompute topology-safe LOD geometries during the build, e.g. low detail around 1–2×, medium around 2–4×, high above 4×; choose thresholds from screen-space error and measured cost, not arbitrary zoom alone. Avoid cracks at shared borders and disruptive LOD switching.
- [ ] Cache decoded geometry and reusable paths; use bounding-box culling before expensive projection/drawing. Correctly handle polygons enclosing the viewport, holes, antimeridian crossings and any supported world wrapping.
- [ ] Keep data local and versioned. Precache every required LOD in the background; use available coarser geometry while a higher level loads without blocking interaction.
- [ ] Do not implement a tile server, complex spatial index or browser-side repeated simplification unless profiling demonstrates a real need.

## P3 — Astronomical overlays and adaptive precision

- [ ] Use the existing tested astronomical domain module as the single source of solar position and twilight definitions. Rendering precision must not change the underlying physical result.
- [ ] Reproject daylight/night masks, civil/nautical/astronomical twilight, golden-hour and blue-hour overlays at the current viewport transform. Preserve current thresholds, layer colors, selected options and legend semantics.
- [ ] If existing boundary sampling is insufficient, adaptively subdivide geometry using projected screen-space error (target approximately 0.5–1 CSS px over supported zooms). Use robust clipping and bounded subdivision; avoid incorrect chords across the date line, gaps or unintended overlaps between regions.
- [ ] Preserve full-day/full-night behavior, polar geometry and transitions at equinoxes/solstices; verify both hemispheres and seam cases. Avoid treating sunrise/refraction and geometric solar-altitude thresholds as interchangeable.
- [ ] Draw the subsolar point and existing city/selection markers using the same transform, with constant screen-space sizes and accurate hit testing.
- [ ] Keep calculations and drawing separate. Cache results by relevant instant/options/geometry precision; invalidate on actual changes, not every unrelated UI event.

## P4 — Scheduling and interaction performance

- [ ] Reuse or implement a single requestAnimationFrame scheduler that merges dirty flags and renders the latest viewport/time snapshot at most once per frame per active map.
- [ ] Separate logical layers: geography (viewport/theme/data), astronomy (time/viewport/options), markers (viewport/time as needed/city configuration). Cache the static base where beneficial; choose a shared canvas or separate backing surfaces based on measurements, accounting for total memory.
- [ ] Keep wheel zoom anchored to the pointer, pinch zoom to the gesture center and pan smooth. Preserve existing gesture limits, scroll behavior and accessibility; do not re-enable page zoom or interrupt playback.
- [ ] During rapid interactions use temporary lower geometry detail only when necessary; always schedule a full-quality redraw at the end, even if no further events arrive.
- [ ] Prevent stale asynchronous geometry/calculation results from overwriting newer view/time state. Cancel or ignore obsolete work and release event listeners, observers, frame callbacks and temporary resources when the map closes/unmounts.
- [ ] Avoid redundant base-map redraw on time-only updates. Keep time-axis playback, language/theme changes, tab changes and modal geometry stable.
- [ ] Escalate to Worker/OffscreenCanvas/WebGL only if baseline and post-change profiling justify the extra complexity and cross-browser compatibility cost.

## P5 — Shared architecture

- [ ] Reuse viewport, projection, interaction, DPR sizing, geometry cache and render scheduling between Daylight and Time Zones where compatible. Keep astronomy and time-zone boundaries as separate domain layers.
- [ ] Prefer existing modules; suggested responsibilities (not mandatory filenames): viewport, projection, interaction, render-scheduler, renderer, geometry-cache, geography-layer, daylight-layer, timezone-layer, marker-layer.
- [ ] Keep the Changes forecast chart on its existing chart architecture. Avoid unrelated visual changes or redesign of map controls.
- [ ] Preserve TypeScript architecture, shared CSS tokens, localized Title Case labels and existing modal behavior under AGENTS.md. Remove superseded code only after verification.

## P6 — Startup, loading and offline

- [ ] Keep the main page lightweight: lazy-load the map implementation, cache map modules and all required geometry levels in the background once the initial UI is interactive.
- [ ] Preserve stable modal geometry and existing centered localized loading/calculating feedback when data is not ready. Never show an empty title-only dialog.
- [ ] All supported zoom levels and map features must work offline after initial background caching completes, including a first opening of the map while offline.
- [ ] No runtime external map/CDN requests; preserve privacy and versioned local resources. Add all required assets to the existing Service Worker inventory and settings offline-package size accounting.
- [ ] Measure startup JS, initial transfer, offline raw/gzip sizes and interaction cost before/after. Justify any budget changes; do not raise budgets simply to bypass build failures.

## P7 — Focused acceptance, release and cleanup

- [ ] Run type checks, focused unit tests, production build and necessary browser smoke tests; avoid excessive or unrelated testing.
- [ ] Verify visual sharpness at 1×, 2×, 4× and maximum zoom on ordinary and high-DPR screens. Distinguish visible geometry simplification from raster blur. Check stable strokes, marker sizes and no seams.
- [ ] Test projection round trips, viewport bounds, zoom anchor preservation, pan, wheel, pinch, reset, resize, DPR changes, hidden/reopened dialog and marker hit testing.
- [ ] Test twilight contours and subsolar position against existing domain calculations at representative equinox/solstice times, polar day/night and antimeridian cases. Check all supported twilight display modes.
- [ ] Verify continuous time playback during drag/zoom, no stale frames or persistent low-detail state, no layout shifts on tab/theme/language changes and no unnecessary rendering while hidden.
- [ ] Target smooth 60 FPS on a representative capable device and at least 30 FPS on slower test devices where practical. Report measured frame/render costs with device/browser context; these are goals, not unconditional guarantees. Verify backing-store memory scales with viewport pixels and number of surfaces, not zoom squared.
- [ ] Focus browser checks on Chrome desktop, Safari macOS and iOS Safari where available. Clearly record unavailable platforms or unexecuted tests; never claim they passed.
- [ ] Verify offline after cache completion, including first map open, max zoom, twilight options and shared Time Zones map. Verify app shell remains interactive without loading the map.
- [ ] For application changes, increment version using existing mechanisms; synchronize HTML metadata, footer, hashed resource URLs and Service Worker version/inventory. Preserve full-resource updates and verify GitHub Pages deployment when possible. Documentation-only updates do not require a version bump.
- [ ] Record before/after evidence and remaining limitations in PROGRESS-MAP.md. Remove completed TODO/PROGRESS entries only after verification, retain any blocked tasks with reasons, and leave unrelated task files intact.

## Stop condition

Deliver sharp, responsive, accurate, lightweight offline maps, not a general-purpose GIS engine. If the existing geometry and P1 improvements already meet the acceptance criteria, mark optional optimizations as unnecessary with evidence instead of implementing them mechanically. Prioritize P0/P1 and correctness before optimization. 
