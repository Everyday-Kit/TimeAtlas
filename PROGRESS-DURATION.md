# TimeAtlas duration and civil time
Baseline main da72f003eb6ba8e1abef3315b95ab0cf0b465e50 (261231-138), previous TODO/PROGRESS retired. Local branch duration. See TODO-DURATION.md for acceptance. Baseline npm run build passed (entry gzip 76,638 B). Version from first-parent count + release.mjs full cache.
P0 in progress. P1–P9 pending in order. Next: fix relative step and shared format. No blockers.

P0 • elapsed.ts, ruler, time-display, typography and tests. Reproduced by the old floor(wall/step)+1 calculation (23:43 → 00:00). Relative arrows now take one instant plus elapsed minutes. Absolute snapping unchanged. Zero minute remainder still omitted except standalone zero and itineraries. Run npm run check, npm test, npm run build per stage. Next P1.
