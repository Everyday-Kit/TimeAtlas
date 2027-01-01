import type { Site } from "../domain/types";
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

export async function coastlines(signal: AbortSignal) {
  const response = await fetch(
    "./coast.bin?v=" + import.meta.env.VITE_VERSION,
    { signal },
  );
  if (!response.ok) throw Error();
  const coast = new Uint8Array(await response.arrayBuffer());
  return mapPaths(coast).visible;
}
export function paintCoast(
  ctx: CanvasRenderingContext2D,
  view: Viewport,
  visible: ReturnType<typeof mapPaths>["visible"],
) {
  const { pixelsX: w, zoom } = view;
  view.paint(ctx, (bounds) => {
    ctx.lineWidth = 1 / (w * zoom);
    ctx.strokeStyle = "#ffffffbc";
    ctx.fillStyle = "#1425382b";
    for (const { path } of visible(bounds)) {
      ctx.fill(path, "evenodd");
      ctx.stroke(path);
    }
  });
}
export function marker(
  ctx: CanvasRenderingContext2D,
  view: Viewport,
  site: Site,
  color = "#1749b2",
) {
  const { pixelsX: w, pixelsY: h } = view;

  const { x, y } = view.locate(site);
  ctx.beginPath();
  ctx.arc(x * w, y * h, 5 * view.ratio, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2 * view.ratio;
  ctx.strokeStyle = "white";
  ctx.stroke();
}
export function blit(
  view: Viewport,
  ctx: CanvasRenderingContext2D,
  {
    image,
    left,
    top,
    zoom,
  }: { image: HTMLCanvasElement; left: number; top: number; zoom: number },
) {
  const { pixelsX: w, pixelsY: h, bounds } = view;
  const x = left - bounds.left,
    y = Math.round((top - bounds.top) * h * view.zoom),
    bottom = Math.round((top + 1 / zoom - bounds.top) * h * view.zoom);
  for (const i of [-1, 0, 1]) {
    const l = Math.round((x + i) * w * view.zoom),
      r = Math.round((x + i + 1 / zoom) * w * view.zoom);
    if (l < w && r > 0) ctx.drawImage(image, l, y, r - l, bottom - y);
  }
}
