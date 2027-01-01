# TimeAtlas — Active TODO

Long-term public holiday evidence maintenance is tracked separately in [HOLIDAY-TODO.md](HOLIDAY-TODO.md).

## Astronomy visualization — physical device verification

- [ ] Verify 1×–8× continuous drag, pinch anchor, reset during refinement, DPR/orientation changes, background and resume, memory pressure and first offline chart playback on physical iOS Safari and Android Chrome. No devices were available for this release. Chromium 158 and WebKit 26.5 automation passed, with timing and memory limits in [PERFORMANCE.md](PERFORMANCE.md). Record device, OS, frame intervals and settle latency before making hardware performance claims.

## Controls — iOS Safari focus

- [ ] On a physical iPhone, focus and dismiss the keyboard in the 14px city search, profile notes and inline time fields. Check viewport scale, visibility of the focused field and access to the fixed footer before and after focus. The Linux WebKit runner cannot exercise the iOS keyboard or Safari's automatic focus zoom. See [Control Design System](docs/control-design-system.md).
