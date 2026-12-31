export type PanelSize = {
  width?: "match" | "fit" | number;
  maxWidth?: number;
  maxHeight?: number;
};
type Box = { left: number; top: number; right: number; bottom: number };

// Both rectangles use layout viewport coordinates. The viewport already
// excludes the keyboard, safe areas and the outer edge clearance.
export function placement(
  anchor: Box,
  view: Box,
  natural: { width: number; height: number },
  size: PanelSize = {},
) {
  const { left, right, top, bottom } = view;
  if (
    anchor.right <= left ||
    anchor.left >= right ||
    anchor.bottom <= top ||
    anchor.top >= bottom
  )
    return;
  const parent = anchor.right - anchor.left;
  const preferred =
    typeof size.width === "number"
      ? size.width
      : size.width === "fit"
        ? Math.max(parent, natural.width)
        : parent;
  const width = Math.min(preferred, size.maxWidth ?? Infinity, right - left);
  const below = bottom - anchor.bottom - 4,
    above = anchor.top - top - 4;
  const limit = Math.min(
    natural.height,
    size.maxHeight ?? (bottom - top) * 0.6,
  );
  const flip = below < limit && above > below;
  const height = Math.min(limit, flip ? above : below);
  if (width < 4 || height < 4) return;
  return {
    width,
    height,
    left: Math.max(left, Math.min(anchor.left, right - width)),
    top: flip ? anchor.top - 4 - height : anchor.bottom + 4,
  };
}
