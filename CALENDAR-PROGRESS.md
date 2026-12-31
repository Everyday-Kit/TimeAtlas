## Calendar picker
- P0 audited main d881c6a. Standalone clock/dock and calculator anchors use the existing modal stack. Work/contact pairs, holiday range and meeting use controlled inline fields. Keep duration inputs, meeting alignment/notice and slider, schedule overnight validation, export formats and unrelated TODO.md. Use engine rules including simulation for clocks and meetings, calculator's civil rules for anchors.
- Baseline 261231-224, 178816/68138 entry JS, 1912046/897713 offline raw/gzip. Use a deferred module and stylesheet shared by tools and the standalone editor.
- Next: arithmetic and DST tests, panels and adapters, host integration, focused browser and release checks.
- P1–P3 domain added. Focused arithmetic, bounds, reset, fold and gap cases passed with node --import tsx --test tests/unit/picker.test.ts.
- P1–P4 shared panels, controlled content and standalone modal integrated. Picker and CSS deferred. Build passed with 67789 gzip entry JS. Remaining: inline consumers, browser exercises, release.
