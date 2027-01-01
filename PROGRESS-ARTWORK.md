# Regional artwork remediation progress • 2027-01-02

Resume from [plan](ARTWORK-TODO.md) and [contract](docs/artwork-design-system.md). Check main and local changes before continuing. Keep the original build for comparison and the real worker upgrade.

- P0 • Baseline 4bdc10db1b81d4b5a65c0a4197606ce68b41bd45, npm ci + npm run build (270102-366, 88 assets, 2,208,789 / 1,054,796 bytes). Six existing bundle locks plus individual SHA-256 fixtures for 112 entries, 54 visible records and both complete catalogues. Original regional 17,760 / 1,972 bytes. Browser capture of real SVG cards and seasonal controls at 390×844, compact Chromium 158. Katowice 2027-12-21 10:40Z projects the sun to (178.97,32.40), with its lower arc inside the arena roof. No filled regional masks. Separate export viewport check pending P4.
- Next P1–P2 • Build-only composition with clockwise nonzero solids and explicit apertures. Leave shared renderer and projection alone. P3 validation, P4 browser/PNG, P5 release outstanding.
- P1 • P0 local 55ab1e7. Pure layer composer and canonical alias lookup, no change to generated outputs (node scripts/cities.mjs and diff -rq against P0). Next convert the authoring definitions.
