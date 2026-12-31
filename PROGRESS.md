# Calendar reliability recovery log
Base main 93994736c34db1cf4ef63a2e62f5af63daa02195, 261231-191. See TODO.md for acceptance gates.
Baseline npm ci/build + hashes passed. Entry 176780/67254, calendars 595612/119027, inventory 1990795/922335 raw/gzip bytes. Generator 0.111 --check + inventory reproduced 23319 dates across 102 datasets, 1221 rules / 387 partial / 3 confirmed / 21 unknown area-years. Save per-city baseline from base public/holidays/index.json and annual data.
Next P0 cold map and sky order, then P1 comparison, P2 notices, P3 confidence, P4 history, P5 presentation and release. Never infer a holiday or certainty from missing records.

P0 after 1a1f590. Cold baseline Chromium showed display:block and identical tab backgrounds. Shared CSS imported by both entry controllers fixes first paint, preserves scoped chart and map overrides. Grouped tools (meeting, sharing, city/holidays) await tools.css, calculator awaits duration.css, common clock rows are eager. No other demonstrated order conflict. Build and tab_order.py . passed with Chromium (EN/ZH light/dark, 320/390, cold + offline), 5 initial requests 410784/212787 -> 411253/212860 bytes. Next P1.
