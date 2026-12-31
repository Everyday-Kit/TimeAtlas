import { decode } from "../domain/zone-geometry";
import { project, unproject, type Viewport } from "../domain/projection";

// Both local databases use the same ring format. Keep projection out of
// the frame loop, and test polygon boxes, never just individual vertices.
export function mapPaths(bytes: Uint8Array) {
  const { regions, names, hit } = decode(bytes);
  const shapes = regions.map((region) => {
    const path = new Path2D();
    for (const ring of region.rings) {
      for (let i = 0; i < ring.length; i += 2) {
        const { x, y } = project({ lon: ring[i]!, lat: ring[i + 1]! });
        if (i === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
      path.closePath();
    }
    return { path, zone: region.zone, region };
  });
  function visible(bounds: Viewport["bounds"]) {
    const { lon: west, lat: north } = unproject(bounds.left, bounds.top);
    const { lon: east, lat: south } = unproject(bounds.right, bounds.bottom);
    return shapes.filter(
      ({ region: r }) =>
        r.east >= west &&
        r.west <= east &&
        r.south <= north &&
        r.north >= south,
    );
  }
  return { names, hit, visible };
}
