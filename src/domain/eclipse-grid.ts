import type { Viewport } from "./projection";
export const tileBytes = 128 * 64 * 4;
// Density is bucketed in backing pixels per world. A square in normalized
// coordinates is 2:1 in the raster. Round shared edges only at composition.
export function grid(date: string, view: Viewport, level?: number) {
  const { left, right, top, bottom } = view.bounds;
  const n =
    level ??
    2 **
      Math.max(
        1,
        Math.min(5, Math.round(Math.log2((view.pixelsX * view.zoom) / 256))),
      );
  const cells = new Map<
    string,
    { id: string; left: number; top: number; zoom: number; priority: number }
  >();
  for (
    let y = Math.max(0, Math.floor(top * n));
    y < Math.min(n, Math.ceil(bottom * n));
    y++
  )
    for (let x = Math.floor(left * n); x < Math.ceil(right * n); x++) {
      const u = (x + n) % n,
        id = [date, "grid1", n, u, y].join("/");
      cells.set(id, {
        id,
        left: u / n,
        top: y / n,
        zoom: n,
        priority: Math.hypot(x + 0.5 - view.cx * n, y + 0.5 - view.cy * n),
      });
    }
  return [...cells.values()].sort((a, b) => a.priority - b.priority);
}
export class Tiles<T> {
  private cache = new Map<string, T>();
  constructor(private budget: number) {}
  get bytes() {
    return this.cache.size * tileBytes;
  }
  get(id: string) {
    const item = this.cache.get(id);
    if (item) {
      this.cache.delete(id);
      this.cache.set(id, item);
    }
    return item;
  }
  add(id: string, item: T) {
    this.cache.set(id, item);
    while (this.bytes > this.budget)
      this.cache.delete(this.cache.keys().next().value!);
  }
  clear() {
    this.cache.clear();
  }
}
