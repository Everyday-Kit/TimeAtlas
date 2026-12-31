import type { Site } from "./types";

type Point = { x: number; y: number };
const wrap = (x: number) => x - Math.floor(x);
export const project = ({ lon, lat }: Site) => ({
  x: (180 + lon) / 360,
  y: (90 - lat) / 180,
});
export const unproject = (x: number, y: number): Site => ({
  lon: x * 360 - 180,
  lat: 90 - y * 180,
});
export const maxZoom = 8;
const clampZoom = (z: number) => Math.max(1, Math.min(maxZoom, z));

// Screen fractions are relative to the CSS box. Only the paint transform
// and pixel sampling depend on the backing store.
export class Viewport {
  zoom = 1;
  cx = 0.5;
  cy = 0.5;
  revision = 0;
  width = 0;
  height = 0;
  pixelsX = 0;
  pixelsY = 0;
  get ratio() {
    return this.pixelsX / this.width;
  }
  resize(width: number, height: number, dpr: number, budget = 1500000) {
    if (width <= 0 || height <= 0) return false;
    const ratio = Math.min(dpr || 1, Math.sqrt(budget / (width * height)));
    const w = Math.max(1, Math.floor(width * ratio)),
      h = Math.max(1, Math.floor(height * ratio));
    if (
      width !== this.width ||
      height !== this.height ||
      w !== this.pixelsX ||
      h !== this.pixelsY
    ) {
      this.width = width;
      this.height = height;
      this.pixelsX = w;
      this.pixelsY = h;
      this.revision++;
    }
    return true;
  }
  move(dx: number, dy: number, zoom = this.zoom) {
    const z = clampZoom(zoom),
      half = 0.5 / z;
    const x = wrap(this.cx + dx),
      y = Math.max(half, Math.min(1 - half, this.cy + dy));
    if (this.zoom === z && x === this.cx && y === this.cy) return;
    this.zoom = z;
    this.cx = x;
    this.cy = y;
    this.revision++;
  }
  reset() {
    this.move(0.5 - this.cx, 0.5 - this.cy, 1);
  }
  // Move the world point under 'from' to 'to', even when zoom is clamped.
  gesture(from: Point, to: Point, zoom = this.zoom) {
    const z = clampZoom(zoom);
    this.move(
      (from.x - 0.5) / this.zoom - (to.x - 0.5) / z,
      (from.y - 0.5) / this.zoom - (to.y - 0.5) / z,
      z,
    );
  }
  worldToScreen({ x, y }: Point) {
    const dx = x - this.cx;
    return {
      x: 0.5 + (dx - Math.round(dx)) * this.zoom,
      y: 0.5 + (y - this.cy) * this.zoom,
    };
  }
  screenToWorld(x: number, y: number) {
    return {
      x: this.cx + (x - 0.5) / this.zoom,
      y: this.cy + (y - 0.5) / this.zoom,
    };
  }
  get bounds() {
    const a = this.screenToWorld(0, 0),
      b = this.screenToWorld(1, 1);
    return { left: a.x, top: a.y, right: b.x, bottom: b.y };
  }
  locate(p: Site) {
    return this.worldToScreen(project(p));
  }
  at(x: number, y: number) {
    const p = this.screenToWorld(x, y);
    return unproject(wrap(p.x), p.y);
  }
  // Visit each visible world copy, in normalized coordinates. Bounds stay
  // unwrapped across ±180° so even polygons enclosing the box are included.
  paint(
    ctx: CanvasRenderingContext2D,
    draw: (bounds: Viewport["bounds"]) => void,
  ) {
    const { left, top, right, bottom } = this.bounds;
    const w = this.pixelsX * this.zoom,
      h = this.pixelsY * this.zoom;
    for (let i = Math.floor(left); i < right; i++) {
      ctx.save();
      ctx.setTransform(w, 0, 0, h, (i - left) * w, -top * h);
      draw({ left: left - i, right: right - i, top, bottom });
      ctx.restore();
    }
  }
}
