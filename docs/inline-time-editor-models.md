# Inline Time Editor Models

This document is the normative UI/interaction specification. The [diagram](inline-time-editor-models.svg) is a visual aid; the rules below override any illustrative colors or button outlines.

## Model registry

Use the shared `inlineTime(mode, change, options)` in `src/ui/picker-panels.ts` and `src/styles/atlas/picker.css`. The actual CSS configuration is `data-time-mode` on `.inline-time`; the value is the identifier below. Do not add separate per-screen layout implementations. Model letters are for discussion only, not persistent IDs.

| Model | Identifier | Layout | English blank hit area | Chinese blank hit area |
|---|---|---|---|---|
| A | `24-center` | Colon at whole-control center | Left hour; right minute | Same |
| B | `24-left` | All digits left | Right blank → minute | Same |
| C | `24-right` | All digits right | Left blank → hour | Same |
| D | `12-time-center` | Colon centered in area excluding period | Hour/minute split around colon | Same |
| E | `12-full-center` | Colon at whole-control center | Hour/minute split around colon; period at right edge | Same; period at left edge |
| F | `12-left` | All content left | Right blank inactive | Right blank → minute |
| G | `12-right` | All content right | Left blank → hour | Left blank inactive |
| H | `12-space-between` | Time and period at opposite edges | **Entire middle gap → minute** | **Entire middle gap → hour** |

For H there is no inactive middle region, even immediately adjacent to the period button. This is an explicit exception to the outside-blank rule of F/G. No coordinate-based event forwarding is needed: grid tracks extend the actual numeric input over its intended hit area. Inactive blank is outside all inputs and buttons.

## Shared component contract

- One outer rounded border. Hour, colon, minute and period are inside it; no inner borders, separators, individually framed period buttons or colored click zones in the real UI. Diagram highlights are annotations only.
- English order: HH:mm AM/PM. Chinese order: 上午/下午 HH:mm. Period text is centered in its own button; only the button toggles period. Equal horizontal padding, configurable with `periodPadding` (CSS variable `--inline-time-period-padding`). 
- Hour text right-aligned toward colon; minute text left-aligned toward colon. Tabular numerals. Numeric inputs keep at least 24 CSS px of hit width and the shared normal control height. Default minimum digit tracks are 27px (or 2ch + 5px when larger), adding 3px of breathing room at each edge of the compact clock without introducing inactive outer padding. Left-aligned leading hour tracks reserve the shared 8px field inset (or the minimum hit width if larger); the colon and digits use the same 16px/400/1.25 typography as dropdown time values. Period text uses the secondary field typography (14px/500). Period padding defaults to 8px per side in both regular and compact modes, matching the dropdown caption inset. The full-center model uses 6px; explicit period padding overrides remain supported. Keep period padding independent of digit track spacing. Do not trade tap usability or readable digits for a few pixels.
- Default size fills its layout slot. `compact: true` sets `data-size="compact"` and uses intrinsic localized period width, minimum digit tracks and colon width; no flexible outer blank. Do not fix a separate width for each language.
- Preserve digit selection on focus, numeric keyboard, no focused input background, invalid state as a single red outer border, and disabled handling. 12-hour 00 or invalid nonnumeric hour normalizes to 12; 24-hour invalid nonnumeric hour and nonnumeric minute normalize to 00. Upper bounds 12/23/59. A lone leading zero remains editable until blur. Empty input remains invalid. Preserve DST validation and host save logic.

## Current host choices

| Host | 24-hour | 12-hour | Size |
|---|---|---|---|
| Work Schedule (start and end) | B / `24-left` | F / `12-left` | Existing equal-width columns, unchanged |
| DateTime modal | C / `24-right` | G / `12-right` | Compact; Time/时间 label and editor right-aligned together |

Changing a host's model is a parameter change, not a new component. The other models are retained for future layout experiments.

## Regression checklist

Test all eight configurations in English and Chinese, including 320px and desktop layouts. Verify colon geometry in A/D/E, edge alignment in B/C/F/G/H, native input hit areas and inactive areas, period text centering and symmetric padding, no inner borders, compact width equals content tracks plus border, and no clipping/overlap. Verify keyboard focus, disabled state, validation, overnight schedule, DateTime draft/Set/Cancel and first offline use. See `tests/browser/picker.py`.
