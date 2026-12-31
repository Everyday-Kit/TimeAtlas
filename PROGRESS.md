# Calendar reliability recovery log
Base main 93994736c34db1cf4ef63a2e62f5af63daa02195, 261231-191. See TODO.md for acceptance gates.
Baseline npm ci/build + hashes passed. Entry 176780/67254, calendars 595612/119027, inventory 1990795/922335 raw/gzip bytes. Generator 0.111 --check + inventory reproduced 23319 dates across 102 datasets, 1221 rules / 387 partial / 3 confirmed / 21 unknown area-years. Save per-city baseline from base public/holidays/index.json and annual data.
Next P0 cold map and sky order, then P1 comparison, P2 notices, P3 confidence, P4 history, P5 presentation and release. Never infer a holiday or certainty from missing records.
