import { unproject, type Viewport } from "../domain/projection";
import { sunlight, levels, bands, type Band } from "../domain/solar-light";
import type { Site } from "../domain/types";
import { mapPaths } from "./map-paths";
const radians = Math.PI / 180;
const rgb = (hex: string) =>
  [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
// Two color ramps indexed by the solar zenith cosine. The thin light line
// marks the geometric horizon. Sunset on the cards uses an apparent horizon.
function palette(land: boolean) {
  const stops: [number, string, string][] = [
    [-90, "09162e", "1b3960"],
    [levels.astronomical, "142747", "30567a"],
    [levels.nautical, "324265", "596c91"],
    [levels.civil, "785d79", "ab8091"],
    [-1, "d8916f", "fac396"],
    [0, "ffd9a1", "fff4ce"],
    [1, "e5b189", "ffdfab"],
    [9, "86b9d5", "dceddb"],
    [35, "6aaacf", "c3e3d4"],
    [90, "4896c0", "a8d6cd"],
  ];
  const colors = new Uint8ClampedArray(4097 * 4);
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1]!,
      b = stops[i]!;
    const start = Math.round(2048 * (1 + Math.sin(a[0] * radians))),
      end = Math.round(2048 * (1 + Math.sin(b[0] * radians)));
    const from = rgb(a[land ? 2 : 1]),
      to = rgb(b[land ? 2 : 1]);
    for (let j = start; j <= end; j++) {
      for (let k = 0; k < 3; k++)
        colors[j * 4 + k] =
          from[k]! + ((to[k]! - from[k]!) * (j - start)) / (end - start);
      colors[j * 4 + 3] = 255;
    }
  }
  return new Uint32Array(colors.buffer);
}
const sea = palette(false),
  land = palette(true);

function blend(a: number, b: number, t: number) {
  // Blend the byte lanes separately. Alpha is always opaque.
  const other = 255 - t;
  return (
    (255 << 24) |
    (((a & 255) * other + (b & 255) * t) / 255) |
    (((((a >>> 8) & 255) * other + ((b >>> 8) & 255) * t) / 255) << 8) |
    (((((a >>> 16) & 255) * other + ((b >>> 16) & 255) * t) / 255) << 16)
  );
}

function graticule(ctx: CanvasRenderingContext2D, view: Viewport) {
  ctx.strokeStyle = "rgba(255,255,255,.17)";
  ctx.lineWidth = 0.7 / (view.width * view.zoom);
  ctx.beginPath();
  for (let n = 1; n < 12; n++) {
    ctx.moveTo(n / 12, 0);
    ctx.lineTo(n / 12, 1);
  }
  for (let n = 1; n < 6; n++) {
    ctx.moveTo(0, n / 6);
    ctx.lineTo(1, n / 6);
  }
  ctx.stroke();
}

export function terrain(
  ctx: CanvasRenderingContext2D,
  view: Viewport,
  coast: Uint8Array,
) {
  const { visible } = mapPaths(coast);
  let revision = -1;
  let mask = new Uint8Array(0),
    hour = new Float64Array(0);
  let image: ImageData;
  return (sun: Site, band?: Band) => {
    const { pixelsX: w, pixelsY: h } = view;
    if (revision !== view.revision) {
      // Reuse the visible surface for the vector pass. Save fractional edge
      // coverage, then overwrite the readback in place with the lit pixels.
      ctx.clearRect(0, 0, w, h);
      // Fill both halves together so antialiasing never cuts a hairline
      // through a polygon that continues across the date line.
      const maskPath = new Path2D();
      view.paint(ctx, (bounds) => {
        const transform = ctx.getTransform();
        for (const { path } of visible(bounds))
          maskPath.addPath(path, transform);
      });
      ctx.fill(maskPath, "evenodd");
      image = ctx.getImageData(0, 0, w, h);
      if (mask.length !== w * h) mask = new Uint8Array(w * h);
      if (hour.length !== w) hour = new Float64Array(w);
      for (let i = 0; i < mask.length; i++) mask[i] = image.data[4 * i + 3]!;
      revision = view.revision;
    }
    const pixels = new Uint32Array(image.data.buffer),
      light = sunlight(sun);
    const { left, top } = view.bounds;
    const dx = 1 / (w * view.zoom),
      dy = 1 / (h * view.zoom);
    for (let x = 0; x < w; x++)
      hour[x] = light.column(unproject(left + (x + 0.5) * dx, 0).lon);
    const low = band ? Math.sin(bands[band][0] * radians) : 2;
    const high = band ? Math.sin(bands[band][1] * radians) : 2;
    // Feather the selected interval across one projected pixel. Work in
    // sine space so the center of each edge stays at its exact threshold.
    const step = 2 * Math.PI * dx;
    const tint = band === "golden" ? 0xff47caff : 0xffffb65b;
    let i = 0;
    for (let y = 0; y < h; y++) {
      const { base, scale } = light.row(unproject(0, top + (y + 0.5) * dy).lat);
      for (let x = 0; x < w; x++, i++) {
        const dot = base + scale * hour[x]!;
        const index = (2048.5 + dot * 2048) | 0;
        const coverage = mask[i]!;
        const color =
          coverage === 255
            ? land[index]!
            : coverage === 0
              ? sea[index]!
              : blend(sea[index]!, land[index]!, coverage);
        if (band && dot >= low - step / 2 && dot <= high + step / 2) {
          const weight = Math.min(
            1,
            0.5 + Math.min(dot - low, high - dot) / step,
          );
          pixels[i] = blend(color, tint, 130 * weight);
        } else pixels[i] = color;
      }
    }
    ctx.putImageData(image, 0, 0);
    view.paint(ctx, () => graticule(ctx, view));
  };
}
