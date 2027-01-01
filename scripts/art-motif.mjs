// Keep each layer in author order. Every constituent starts a new absolute
// subpath so a relative command can never inherit another motif's endpoint.
// The shared SVG mask uses nonzero fill. Trace solids clockwise in screen
// space, cutting openings into the perimeter rather than subtracting holes
// that could inadvertently erase another motif behind them.
export function compose(...parts) {
  for (const { path, maskPath, lineOnly } of parts) {
    if (!path?.startsWith("M") || (!lineOnly && !maskPath?.trim()))
      throw Error("Expected an absolute motif with a mask or explicit lineOnly");
  }
  const layer = (key) => parts.map((part) => part[key] ?? "").join("");
  return {
    path: layer("path"),
    maskPath: layer("maskPath"),
    detailPath: layer("detailPath"),
  };
}
