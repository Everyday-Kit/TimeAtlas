import { bessel } from "../domain/bessel";
import { unproject, project } from "../domain/map-coordinates";
// Each map owns a worker and its immutable versioned catalog. Never retain a site.
let current = "",
  cached: ReturnType<typeof bessel>,
  line: ReturnType<typeof centerline> | undefined;
self.onmessage = ({ data }) => {
  const { key, w, h, left, top, zoom, palette, revision } = data;
  if (key !== current) {
    current = key;
    cached = bessel(key);
    line = cached ? centerline(cached) : undefined;
  }
  const model = cached;
  let calls = 0;
  if (!model) {
    self.postMessage({ revision });
    return;
  }
  const pixels = new Uint32Array(w * h);
  // Subdivide near a limit or a low Sun. Only the viewport is retained.
  function tile(x: number, y: number, width: number, height: number) {
    const point = unproject(
      left + (x + width / 2) / w / zoom,
      top + (y + height / 2) / h / zoom,
    );
    calls++;
    const m = model!.observer(point);
    const radius = (Math.PI * Math.hypot(width / w, height / h / 2)) / zoom;
    const delta = m
      ? Math.min(
          Math.abs(m.dist - m.outer),
          Math.abs(m.dist - Math.abs(m.inner)),
        )
      : 1;
    if (
      (width > 1 || height > 1) &&
      (radius > 0.05 ||
        delta < radius * (m && m.alt >= 0 && m.alt < 0.05 ? 10 : 1.6) ||
        (!m && radius > 0.025))
    ) {
      const a = Math.floor(width / 2),
        b = Math.floor(height / 2);
      if (a && b) tile(x, y, a, b);
      if (a) tile(x, y + b, a, height - b);
      if (b) tile(x + a, y, width - a, b);
      tile(x + a, y + b, width - a, height - b);
      return;
    }
    const color =
      palette[
        !m || m.dist > m.outer
          ? 0
          : m.dist > Math.abs(m.inner)
            ? 1
            : m.inner < 0
              ? 2
              : 3
      ];
    for (let j = y; j < y + height; j++)
      pixels.fill(color, j * w + x, j * w + x + width);
  }
  tile(0, 0, w, h);
  self.postMessage({ revision, pixels, line, calls }, [pixels.buffer]);
  line = undefined;
};
function centerline(model: NonNullable<ReturnType<typeof bessel>>) {
  // Sample axis intersections with extra resolution near the two limbs.
  const line = [];
  if (model.axis(0)) {
    function end(sign: number) {
      let a = 0,
        b = 3 * sign;
      for (let i = 0; i < 28; i++) {
        const t = (a + b) / 2;
        if (model!.axis(t)) a = t;
        else b = t;
      }
      return a;
    }
    const a = end(-1),
      b = end(1);
    for (let i = 0; i <= 1600; i++) {
      const m = model.axis(
        a + ((b - a) * (1 - Math.cos((Math.PI * i) / 1600))) / 2,
      )!;
      const p = project(m);
      const x = p.x;
      line.push([x - Math.floor(x), p.y, m.annular]);
    }
  }
  return line;
}
