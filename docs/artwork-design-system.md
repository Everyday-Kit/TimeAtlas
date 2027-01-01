# Artwork Design System

This is the long-term contract for TimeAtlas outline skyline artwork. The current regional remediation is tracked in ARTWORK-TODO.md; existing noncompliance is not a claim of completed work.

## Coordinates, layers and responsibility

Use the common 360 × 105 SVG viewBox and existing aspect ratio. Drawings are decorative regional or local subjects, not physical elevation maps. Keep path (visible outline), detailPath (visible detail), maskPath (opaque foreground silhouette), outline and sky.stars semantically distinct. For an opaque motif maskPath must be explicit, nonempty, reviewed and in the same coordinate space. Transparent decorative lines need no filled interior. Do not change core artwork merely to conform to a new generator abstraction.

The shared outlineSky renderer in src/data/artwork.ts places clouds/stars and dynamic celestial objects in a luminance-masked group before the foreground. White reveals sky, black filled mask hides it; existing stroke masks hide visible lines. Keep the actual building outline visible. Partial occultation is correct; do not arbitrarily shift a sun or moon to stay visible. Astronomy values and projected display coordinates are independent of foreground geometry. Preserve current projection, radii, mode offsets, transitions and card clipping unless explicitly required by a separate task.

## Geometry and reusable generation

Build reusable motifs as a small data contract: path, maskPath, optional detailPath. Compose at build time without changing visible geometry or stroke treatment. Solid roofs/walls/mountains/trees use closed, filled silhouettes; retain genuinely transparent bridge openings, arches and structural gaps. Water ripples, decorative windows and internal lines must not create arbitrary filled shapes. Do not blindly close/copy the visible path to maskPath. Use consistent winding so intersecting solid shapes union and real holes survive; verify the fill actually rendered. Prefer compact SVG paths over external assets or runtime collision engines. Keep duplicate regional/city entries on the same canonical motif definition.

## Validation and integration

Check path syntax and finite numbers, geometric bounds, nonempty required fill, catalogue references, and alias agreement during generation/build. Use independently reviewed solid, opening and outside reference points and actual rendered masks; nonempty fields alone do not prove correctness. Include partial/total occultation, edges and antialiasing, overlapping foreground shapes, and known transparent structures. Check synthetic sky positions as well as real-time examples. Test viewport transforms, compact/normal and transition states; minimal mode hides artwork. Preserve existing art opacity and color inheritance.

Cards and PNG exports must reuse the shared rendering and mask semantics; ensure unique mask IDs, local references and correct clipping during serialization. Check Chromium/WebKit, light/dark, representative viewport sizes, delayed load, fallback, offline cache and updates. Never claim real-device validation without execution. Add regression tests for the original failure and future additions. Preserve core art hashes when work is regional only. Do not increase startup or offline budgets to bypass a gate; measure raw/gzip and relevant interaction costs. Do not add bitmap downloads or new third-party dependencies to solve a path-data defect.

See [city data model](city-data-model.md) for catalogue identity and [control design system](control-design-system.md) for presentation constraints.
