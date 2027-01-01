# TimeAtlas — Active TODO

Long-term public holiday evidence maintenance is tracked separately in [HOLIDAY-TODO.md](HOLIDAY-TODO.md).

## Dialogs — physical mobile verification

- [ ] On physical iOS Safari and Android Chrome, exercise City Details → Holiday Edit → Date Picker with the keyboard shown and dismissed. Check focus zoom, viewport resizing, accessible footer, touch backdrop versus drag, parent scroll and draft retention, and final page unlock. No physical devices were available. [Automated coverage and measurements](PERFORMANCE.md) cover Chromium and Linux WebKit only.

## Astronomy visualization — physical device verification

- [ ] Verify 1×–8× continuous drag, pinch anchor, reset during refinement, DPR/orientation changes, background and resume, memory pressure and first offline chart playback on physical iOS Safari and Android Chrome. No devices were available for this release. Chromium 158 and WebKit 26.5 automation passed, with timing and memory limits in [PERFORMANCE.md](PERFORMANCE.md). Record device, OS, frame intervals and settle latency before making hardware performance claims.

## Controls — iOS Safari focus

- [ ] On a physical iPhone, focus and dismiss the keyboard in the 14px city search, profile notes and inline time fields. Check viewport scale, visibility of the focused field and access to the fixed footer before and after focus. The Linux WebKit runner cannot exercise the iOS keyboard or Safari's automatic focus zoom. See [Control Design System](docs/control-design-system.md).

## Duration calculator — physical mobile checks

- [ ] On physical iOS Safari and Android Chrome, check the 14px category, point and H/M inputs with the native keyboard, IME, clipboard, zoom, dismissal, rotation, scrolling and fixed footer. Confirm a tap between H and M stays in one edit, and choosing a preset overrides pending text. The Linux runners cannot verify native keyboards or Safari focus zoom.
- [ ] Separately review the existing Inline Time Editor's select-on-click behavior. In Linux WebKit 26.5 the Work Schedule hour field collapses the selection after click/tap on both a58e493 and the duration candidate. Programmatic focus selects both digits. This control was explicitly outside the duration change.
