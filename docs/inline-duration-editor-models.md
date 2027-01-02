# Inline Duration Editor Models

Normative design specification for the shared Inline Duration Editor in `src/ui/inline-duration.ts`. See [Control Design System](control-design-system.md) and [Inline Time Editor Models](inline-time-editor-models.md) for existing conventions. This is an elapsed-duration control, not a civil clock. Do not modify the existing Inline Time Editor or introduce an InlineNumericField abstraction for this work.

## Model registry

Use a standalone component, `inlineDuration(alignment, options)`, with a single root `.inline-duration` and `data-duration-align`. The API may be refined during implementation without changing the visual and interaction contract. Model letters are for discussion, not persistent IDs.

| Model | Identifier | Layout | Blank hit area |
|---|---|---|---|
| A | `left` | H and M groups packed at the inline start | Trailing blank belongs to minutes |
| B | `center` | Both groups centered as a single cluster | Leading blank belongs to hours; trailing blank to minutes |
| C | `right` | Both groups packed at the inline end | Leading blank belongs to hours |

Illustrative wide controls (all use the same single border; no divider between H and M):

```text
A  [ 12H30M                         ]
B  [            12H30M              ]
C  [                         12H30M ]
```

Both locales render exactly the same unit order and uppercase Latin suffixes: `12H30M`. There is no AM/PM, colon, day field or 12/24-hour mode. Hour group always precedes minute group; the boundary is between H and the minute digits. Clicking a digit, its suffix or its group's allocated blank focuses the corresponding numeric input and selects its digits. No inactive blank in these three models. Prefer real grid/flex hit areas or associated labels; avoid coordinate-based event forwarding.

## Geometry and style

- Single rounded outer border; no inner borders, independently framed units, colored hit zones or focus backgrounds. Use existing semantic field tokens: 34px minimum height, 14px/400 typography, line height 1.25, 8px outer inline inset, shared control radius and theme colors; tabular digits.
- Both numeric groups must remain tappable with at least 24 CSS px width or larger as appropriate. Units belong to their associated numeric group. Keep digits and suffixes visually close without touching; maintain consistent spacing between groups. The outer field's focus/invalid styling uses existing tokens.
- Default size fills its assigned slot. `compact: true` uses intrinsic content width (including both units, insets, hit area minima and optional prefix) rather than locale-specific fixed widths. Grow for longer hour values and ensure no clipping, overlap or unstable row geometry. In narrow calculator layouts, allow the row to wrap gracefully when long category/hour content cannot fit; do not shrink fonts.
- Use model C + compact in both duration calculator modes. The existing relative `+` prefix is read-only and occupies a reserved position inside the control or immediately adjacent to it; it is not a numeric field and never becomes a minus toggle.
- Dark/light and all supported locales must share the same geometry. Localize accessible field labels and descriptions even though H/M suffixes are invariant.

## Numeric rules and commit contract

- Canonical value: nonnegative safe integer total minutes. For the calculator preserve `D.maxMinutes = 120000000`; the hour component supports 0–2000000, minutes 00–59, and the combined value must not exceed the cap. A reusable component accepts a configurable maximum rather than depending on the calculator domain.
- Hours have no leading zero padding; minutes display two digits; editor always displays both groups, including `0H00M`, `1H00M` and `120H30M`. Do not decompose hours into days inside this editor. Other read-only summaries may retain their established day decomposition and zero-unit policy.
- Use numeric keyboard and real text inputs with numeric input mode (avoid native number steppers). Select digits on focus, support paste and keyboard navigation, do not force focus on modal open. Normalize nonnumeric input to zero; clamp out-of-range hours/minutes and combined values to legal bounds; do not wrap minutes into hours. At maximum hours, minutes normalize to zero. Allow temporary empty input during editing, normalize to zero on commit. Normalize leading zeros on commit, not every keystroke; never trap a user in zero padding while typing.
- Treat both fields as one editing session. Moving focus between H and M does not commit. Enter or leaving the entire control commits once; Escape restores the session's original value without committing. Never rebuild a focused field during typing, paste or IME composition. Handle Tab, pointer/touch, mobile keyboard dismissal, parent dialog closure and focus restoration without duplicate commits. Disable/teardown safely.
- Expose a small contract for value read/write, disabled state and valid committed change (e.g. a callback with total minutes). No cross-feature shared input abstraction is required; reuse existing helpers and CSS tokens where practical, without touching Inline Time Editor behavior.

## Calculator-specific meaning

A displayed elapsed value can represent an absolute endpoint or an explicitly relative endpoint. Focus or cancellation must not change the endpoint type. A changed, valid committed value sets the following point's `plus` to total minutes, clears its fold choice as the old relative editor did, recomputes downstream points and persists only the current draft as appropriate. An unchanged committed value leaves its existing absolute/relative status intact. Preserve relative zero, the + indicator, exact elapsed-time arithmetic across DST, both modes and existing import/export semantics. For an unknown elapsed value (currently an em dash), keep the placeholder until explicitly edited; a valid user-entered zero is distinct from unknown. Do not silently commit an unknown or negative derived duration as zero simply by focusing.

### Integration contract

- Import the shared editor stylesheet through the owning lazy feature. Pass `maxMinutes`, `change` and optional `compact` and `relative`. Read the committed value through `minutes()`. Use `setMinutes(undefined)` for unknown values, `setRelative` for the read-only plus and `setDisabled` to discard unfinished edits when disabling.
- The absolute date range (1900–2100) remains a separate constraint. A valid minute count may produce an out-of-range endpoint. Preserve the entered duration for correction, report the fault and disable export. Do not shift an anchor to make it fit.
- Store presets by kind. Match trimmed input against both localized label sets, ignoring English case. Clear custom text on a match. Empty edits select General. Preserve other custom text exactly. Apply the same rule to restored and imported custom categories. Validate the supplied v1 summary before merging categories and regenerating the preview. Preserve the v1 header.
- Label and category inputs accept up to 160 UTF-16 code units. Escape restores the last displayed value. Keep the text input and arrow in one focus boundary. An explicit list selection supersedes unfinished text. Update derived rows in place so blur cannot remove the next pointer target.

## UI duration capitalization

All Latin-letter elapsed-duration suffixes in application UI are uppercase, e.g. `15M`, `1H00M`, `+2H30M`, `2D03H`, `30S`, `1Y` where an existing display already uses years. Ordinary Chinese read-only durations retain localized 年/天/时/分/秒; the inline editor always uses H/M in both languages. This is presentation only: do not change civil-time notation, UTC offsets, calendar calculations, storage units, user-entered text, or serialized itinerary v1 data. Raw import/export text and its exact preview are protocol content, not UI labels. Separate UI formatting from serialization and preserve lowercase legacy English itinerary round-trips.

## Regression checklist

- All three modes, full and compact sizes, identical H/M order in both languages, light/dark, 320–430px and desktop.
- Verify hit areas including suffixes and blank regions, numeric keyboard, select-on-focus, no double borders, computed height/font, tab navigation, focus zoom and long-value overflow.
- Test 0, 1, 59, 60, 120H30M, max value, max plus 1, invalid paste, temporary empty, leading zeros, unchanged edits, Escape and focus moving between fields; ensure no duplicate callback.
- Both calculator modes: changed/unchanged absolute and relative endpoints, explicit zero, unknown/negative values, DST folds/gaps, downstream updates, persistence/reload and independent reset.
- Verify first offline use, existing Inline Time Editor regression unchanged, and export/import compatibility. Record actual physical-device verification separately; do not claim it if unavailable.

## Itinerary transfer (v1)

Import and export use separate shared child dialogs; parent draft, mode and scroll survive cancellation. Export omits IANA zones only for uniquely resolvable geographic city names in the loaded complete catalogue. Ambiguous cities and non-city clocks retain qualified names and stable IDs where needed; repeated civil times retain the UTC offset. Legacy qualified v1 text remains readable. Export civil dates as zero-padded YYYY年MM月DD日 in Chinese or DD-Mon-YYYY in English, with the existing 24-hour time. Import accepts both syntaxes per point regardless of document language, including legacy Chinese exports with English dates and encrypted equivalents. The header determines the remaining vocabulary. Checksum verification uses the submitted plaintext before date normalization; date-only presentation conversion is not a derived-value correction. Both formats use the same strict civil-date validation and UTC resolution. The optional final checksum line is SHA-256 over UTF-8 text with ECMAScript whitespace removed (including BOM), first 40 bits encoded as eight Crockford Base32 characters. The footer itself is excluded. It detects accidental modifications, not authenticity. Checksum verification is advisory and independent of itinerary validity: absent or blank checksum (including a retained title with no value) is missing; nonempty values outside the eight-character Crockford Base32 alphabet/length are invalid and cannot establish modification; only a well-formed checksum that differs from the calculated digest is a mismatch. Digest failure is unavailable. None of these states blocks a valid itinerary; only invalid itinerary syntax, unresolved city or invalid time arithmetic prevents import. Derived values are recalculated. No network or third-party dependency is needed.

### Optional encrypted export (TAE1)

The export child dialog keeps Cancel and an initially unchecked Encrypted checkbox on the left, Copy and Download on the right. The checkbox changes only the transfer representation, never the draft. During asynchronous encryption disable Copy and Download and discard superseded/closed-session results. Copy and Download use the same displayed value.

The language-independent envelope is `TimeAtlas · Encrypted (v1)`, a blank line, then `TAE1.<iv>.<ciphertext>`. The fixed public passphrase in itinerary-cipher.ts is a permanent v1 protocol constant; SHA-256 of its UTF-8 bytes is the AES-256 key. Generate a fresh 96-bit IV for each encryption, use AES-GCM with a 128-bit authentication tag appended to ciphertext, encode both fields as unpadded canonical Base64URL. Encrypt the complete UTF-8 plaintext export, including its checksum. No user password, storage or network is involved. The public key offers only casual concealment, not confidentiality or provenance. Do not rotate the v1 constant or silently downgrade failed encryption to plaintext.

Import automatically identifies the envelope (or standalone TAE1 token), checks bounds and authenticates/decrypts before ordinary v1 parsing and advisory checksum verification. Malformed/unsupported or unauthentic ciphertext cannot produce a valid preview. The plaintext 512 KiB limit remains unchanged; the outer transfer limit accounts for Base64URL expansion. Plaintext imports continue unchanged.
