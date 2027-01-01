# Control Design System

This specification covers dialogs, ordinary form fields, functional panels, and independent toolbars. City-card visuals and their click/swipe targets are deliberately excluded.

## Geometry and typography (CSS px)

| Role | Minimum height | Font size / weight | Radius | Icon |
|---|---:|---|---:|---:|
| Compact button | 28 | 12 / 600 | 8 | 16 |
| Normal button | 34 | 13 / 600 | 8 | 17 |
| Main toolbar | 40 | 13 / 600 | 10 | 20 |
| Dialog footer | 34 | 13 / 600 | 8 | 17 |
| Ordinary field / dropdown / time / date | 34 | 14 / 400 | 8 | 17 |
| Compact dropdown | 28 | 13 / 500 | 8 | 16 |

Use the semantic CSS tokens in `src/styles/atlas/base.css`. Field line-height is 1.25, field horizontal inset 8px. Normal buttons use 8px horizontal padding, compact buttons 6px and fixed footer buttons 4px; short footer buttons share the date picker's responsive preferred width (64–80px). Buttons and fields on one row should align; allow wrapping/growth for long translations. Icon-only ordinary actions use square targets. Center ordinary action labels and icon-label groups horizontally and vertically, including equal-width share actions and dialog footers; left/start and split alignment are reserved for data, selection and navigation controls. Button content alignment is independent of the parent action group's placement. Preserve responsive toolbar sizes 34 and 28, and any necessary space-constrained exceptions. Dropdown option selection may use stronger weight. Multi-line fields grow with content; sliders, calendar day grids, card surfaces, map pins and content links have their own interaction geometry.

The paired Clock Format / Offset Basis settings use concise English labels (24-Hour / 12-Hour and Home / UTC) and Chinese labels (24小时 / 12小时 and 当前城市 / UTC). Legends use 14px/600 and options 13px/600 at all widths. At viewport widths up to 360px, reduce only the group gap and horizontal option padding (to 8px and 1px respectively). Keep equal-width 34px-minimum controls and accessible radio targets; do not reintroduce a narrow-screen font-size exception.

## Elapsed durations and editable dropdowns

Follow [Inline Duration Editor Models](inline-duration-editor-models.md) for elapsed minutes. Calculator rows use compact right alignment, one 34px field and uppercase H/M in both languages. Keep compact Latin unit suffixes uppercase in the UI. Preserve localized Chinese summaries, clock notation, UTC offsets and literal itinerary v1 text.

Use `dropdown` for both text-only selections and editable combinations. A choice or trigger icon factory supplies a fresh decorative SVG for each use. Use 17px icons (16px compact) and 6px gaps. The button stores the machine value. The left input edits the caption, the divided arrow opens the shared listbox. Only a matching machine value gets the selection mark. For custom entries supply the caption and fallback icon to the returned writer.

## Dialog heading

Build application modals with [AtlasDialog and DialogManager](dialog-component.md). Keep shell layout in the initial dialog-layout.css and feature-specific layout inside the content slots.

Use shared `.atlas-dialog-header`, 18px/600 title, line-height 1.25, 8px top/right/bottom padding, body-aligned left inset, 28px square close button with 16px icon. Minimum single-line height 45px including separator; never set a fixed header height. Keep fixed header/footer and independent body scrolling. Use the shared `--dialog-chrome-spacing` (8px) for the top, right, bottom and action gap. The title starts at the body's `--dialog-inline-inset`, derived from `--dialog-body-inset` (14px). All modal bodies use 14px on every side at every viewport width, including while loading. Preserve the close button's equal top/right/bottom inset.

### Content edges

The shared 14px body inset is the only outer content spacing. The first and last visible direct content boxes have zero outer block-start/end margins respectively; hidden alternatives and empty paragraph/status placeholders do not establish a content edge. Transparent nested stacks and active tab panels must also avoid duplicate edge padding or margins. Prefer `gap` for spacing between siblings; retain intentional padding inside bordered components and space between distinct controls (for example, year navigation and its results). Centered loading states and deliberately flexible empty space are not additional content margins. Browser tests measure the first content box relative to the body and check the edge margins, including known nested wrappers.

## Fixed dialog footer

Use shared `.atlas-fixed-footer` on direct dialog children: 8px uniform padding, 8px action gap, opaque background and a 1px top separator. A single row of 34px buttons yields a 51px footer; allow growth when content needs it. Use the shared `--dialog-footer-button-width` (clamp(64px, 20vw, 80px)) and 4px padding; long labels may grow to fit. Use `.atlas-footer-split` and `.atlas-footer-group` for left auxiliary and right primary actions. Final dialog actions live outside the scrolling body; genuine body-local actions and dialogs without a footer retain their semantics.

## Calendar date controls

The shared Date and DateTime picker displays the same localized year in its trigger and options (2027年 in Chinese; 2027 in English). Adjacent-month day numbers blend the muted foreground toward the paper background; preserve the selected date, today outline and disabled states. Calendar entry start/end dates use equal-width columns with aligned labels and triggers, retaining complete dates and allowing wrapping on narrow screens.

## Time ruler

The dock date trigger uses shared button weight (600); midnight date labels inherit the ruler tick weight (450). The status label reserves a centered 4.5em slot in both languages for Live / Fixed / Playing (实时 / 固定 / 播放中), scaling with its existing compact font size without moving neighboring controls on status changes. The English relative-time suffix is From Now. Preserve date formatting, midnight accent color and interaction geometry.

## Implementation and verification

Do not introduce a new control size solely for one screen. Use shared SVG paths, semantic size tokens, accessible labels, and focus/disabled states. Preserve the inline-time hit area contract in [Inline Time Editor Models](inline-time-editor-models.md). Use browser-computed styles to verify paired fields, dialog footer/header, square buttons, and content overflow at 320, 360, 390, 430, 768 and 1280px in both languages. Check dark/light themes, keyboard and first offline use. 14px native text input is the chosen visual standard; test iOS Safari focus zoom explicitly, because disabling pinch zoom does not guarantee focus zoom is disabled. Do not claim device validation without executing it.

## CSS ownership

- Keep theme and sizing tokens, ordinary buttons and native field typography in base.css. Ordinary labels, icons and their combined group center in the control. Use the shared 6px gap, with 4px in compact contexts. Parent containers choose start/end/split. Keep data rows (city results, holiday jumps, event entries and duration names), reorder navigation and dropdown values distinct. Calendar days, interactive charts and map markers retain their own hit areas.
- Use --danger for validation text and single invalid outlines (#bc2836 light, #ff929d dark). Keep error descriptions, accessible invalid state and commit guards. Destructive actions have a separate palette. Filled primary and selected radio buttons use deep blue. Tabs, checkmarks, switches, links and focus indicators retain their own state accents.
- dialog-layout owns the shell and 14px edges. dialog-fields owns paired time columns (8px gap through 360px, 10px otherwise). Preserve its order-dependent card compatibility rules. segmented-radio owns the shared native control. The host sets --segments when it needs a count other than six. Preserve the 10px segmented shell and 32px inner span within a 34px control. Ordinary 8px action padding excludes square icons, footers, dense shortcuts and compact controls.
- toolbar-settings owns the square toolbar. Sizes change at 365/366 and 460/461. Labels remain accessible on both sides of 920/921 and in coarse landscape. time-dock owns the dock including collapsed controls and safe areas. The 102px step is 13px, switching to 90px and 12px through 700px. Through 390px the head gap is 4px. playback owns the five-control row.
- Keep meeting SVG and interaction layers in the lazy meeting-chart sheet. Year navigation belongs to daylight, calculator actions to duration. Preserve independent lazy entry points. Verify via tests/browser/control_snapshot.py and dialogs.py using both engines.
