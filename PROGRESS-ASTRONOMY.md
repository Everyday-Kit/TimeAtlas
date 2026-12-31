# Astronomy Follow-Up Evidence

Start from current main. See [remaining checks](ASTRONOMY-TODO.md), [model and references](ASTRONOMY.md#astronomy-panel) and [performance](PERFORMANCE.md). No pending code migration or observer data is required.

## Device Checks

Headless Chromium 158 and WebKit 26.5 cannot establish physical Safari standalone behavior, GPU memory limits or touch ergonomics. Reproduce with a clean profile, wait for offline readiness without visiting Astronomy, disconnect and relaunch. Open the 2023 hybrid and 2024 total events, change cities, pinch, rotate mid-draw and close. Test an older cached build through upgrade, then repeat offline. Log physical results here before closing the device item.

## Additional Solar Maps

The current 12 maps pass 878 GSFC central points, 1,756 inner limits and 80 Moshier partial roots. No other path has that evidence. To extend, update scripts/eclipse-elements.py, regenerate tests/fixtures/partial.py data and verify each new UTC event in tests/unit/solar-path.test.ts. Require agreement within 5 km on the axis and 10 km on inner and partial limits. Check transition, daylight clipping, pole and date-line cases. Extend the UI coverage gate and its bilingual copy only after all checks pass. Remeasure deferred assets and repeat offline upgrade verification. Keep unverified dates disabled.
