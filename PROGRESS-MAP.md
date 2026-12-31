# World map viewport work

## P0 · baseline at 427703c

Reproduce with a production build, an empty profile, six clocks and tests/browser/bench.py's gzip server. Captured .day-world at 1, 2, 4 and 8× at 2026-06-21 12:00 UTC, centered at 0°,0° (temporary PNGs). Headless Chromium 158 Linux, 1280×844 desktop and 390×844 touch emulation. At 8× the Gulf of Guinea coast has obvious square steps and the equator is a blurry band. The 110m outline itself is quantized at 0.1° (1.81 CSS pixels per step on desktop at 8×).

| CSS width / DPR | Backing | Two RGBA surfaces MiB | 8× pan median / p95 ms | Frames/s |
|---|---|---:|---:|---:|
|814 / 1|814×407|2.53|0.2 / 1.2|60|
|340 / 3|1020×510|3.97|0.2 / 4.3|51.7|
|814 / 2|1440×720|7.91|0.2 / 0.5|60|

50 alternating ArrowLeft/Right frames after 5 warmups, measuring rAF callback span and cadence separately. Old pan only submits a bitmap blit. Memory excludes compositor, JS ImageData (4 B/px) and binary mask (1 B/px). At 2× the old zone cache alone could take 15.82 MiB. Entry 178070 raw / 67862 gzip. Five initial responses (HTML, JS, CSS, two fonts) 413649 / 213701 bytes. Mobile also started east.json before first paint, 220257 gzip combined. SW inventory 70 files, 1925816 / 904111 bytes.

daylight-panel loads daylight and styles on demand. daylight scales sunlight's full-world bitmap, thresholding Path2D coverage. zone-layer caches low zoom, culls vector regions above 2×. Keep projection's normalized wrapped longitude, clamped latitude, 1–8× zoom, DOM pins, keyboard, 1× vertical scroll and shared render-scheduler. Keep minute-based subsolar, geometric 0° and sunElevation. Current map only has continuous shading. Reuse the sky overview levels for optional emphasis. No contour interpolation needed with direct per-pixel sampling. Changes retains its chart.

Next: size one visible canvas by CSS and DPR, redraw a cached vector coverage mask only on viewport changes, then assess source detail and profile. Preserve existing automatic asset hashing and background inventory. Leave calendar follow-up intact.

## P1 / P3 · viewport and lighting

Shared projection, sizing and visible bounds, 1.5 MP cap (600k on devices reporting ≤2 GB), one canvas, cached 8-bit coverage, geometric per-pixel lighting and optional band selection. Type checks, build and 15 astronomy/geography tests passed. Intermediate capture resolved square pixels but exposed straight segments and missing Gulf of Guinea islands at 8×. Pan medians 3.7 / 6.1 / 14.7 ms respectively. Evaluate 50m with a single offline shape set within existing limits. Next implement anchored interaction, then acceptance and cleanup.

## P2 · geography

Changed the licensed World Atlas input to land-50m. 0.035° simplification corresponds to 0.63 CSS px at 814 px × 8, plus quantization. One 58,736-byte offline database, shared decoder, cached paths and viewport culling. Verified the Caspian hole, date line, pole and two previously missing islands. Combined fill avoids antialias gaps. Build stayed within limits. Intermediate DPR 2 pan dropped to 23 fps in this run, so bound pixel count during rapid movement and restore on idle.

## P4–P6 · interaction and lifecycle

Pointer and wheel anchoring use the same viewport transform. Above 480k pixels, rapid changes switch to a smaller surface until 140 ms after the last frame with movement. One shared scheduler paints full quality again even after cancellation. Intermediate 8× DPR 2 cadence improved from 23 to 54 fps. Chromium 158 first-offline and WPE WebKit 26.5 mobile emulation zone checks passed. Chromium CDP can change density silently, so a window resize also requests a check even at constant map width. Verified a 2→1 transfer with unchanged map width, zero-size pause, recovery and disposal. Narrow English tabs needed additional room at 320 px. Recheck final build, screen captures and deployment before retiring the work list.
