// Keep each layer in author order. Every constituent starts a new absolute
// subpath so a relative command can never inherit another motif's endpoint.
// The shared SVG mask uses nonzero fill. Trace solids clockwise in screen
// space, cutting openings into the perimeter rather than subtracting holes
// that could inadvertently erase another motif behind them.
export function compose(...parts) {
  const layer = (key) => parts.map((part) => part[key] ?? "").join("");
  return {
    path: layer("path"),
    maskPath: layer("maskPath"),
    detailPath: layer("detailPath"),
  };
}
