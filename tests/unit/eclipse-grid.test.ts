import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { bessel } from "../../src/domain/bessel";
import { unproject, Viewport } from "../../src/domain/projection";
import { grid, Tiles, tileBytes } from "../../src/domain/eclipse-grid";
test("preview grid wraps once, bounds y and evicts by bytes and recency", () => {
  const v = new Viewport();
  v.resize(390, 195, 3);
  v.move(0.49, 0.49, 2.7);
  const cells = grid("one", v);
  assert.equal(new Set(cells.map((c) => c.id)).size, cells.length);
  assert.ok(cells.some((c) => c.left === 0) && cells.some((c) => c.left > 0.8));
  assert.ok(cells.every((c) => c.top >= 0 && c.top + 1 / c.zoom <= 1));
  const cache = new Tiles<string>(2 * tileBytes);
  cache.add("a", "a");
  cache.add("b", "b");
  cache.get("a");
  cache.add("c", "c");
  assert.equal(cache.get("b"), undefined);
  assert.equal(cache.bytes, 2 * tileBytes);
});
test("full raster matches 260c312 and sampled observer oracle", async () => {
  const w = 321,
    h = 161;
  const Channel = globalThis.MessageChannel;
  globalThis.MessageChannel = class extends Channel {
    constructor() {
      super();
      setImmediate(() => this.port1.unref());
    }
  };
  const worker = (globalThis.self = {} as any);
  await import("../../src/worker/events-path");
  const dates = ["2024-04-08", "2024-10-02", "2023-04-20", "2025-03-29"];
  for (const key of dates) {
    const hash = createHash("sha256"),
      model = bessel(key)!;
    let errors = 0;
    const center = model.axis(0);
    for (const [zoom, left, top] of [
      [1, 0, 0],
      [2, 0.88, 0.5],
      [4, -0.1, 0],
      [
        8,
        center ? (center.lon + 180) / 360 - 0.0625 : 0.4,
        center ? (90 - center.lat) / 180 - 0.0625 : 0,
      ],
    ]) {
      const pixels = await new Promise<Uint32Array>((resolve) => {
        const timeout = setTimeout(() => assert.fail("worker stalled"), 3000);
        worker.postMessage = (d) => {
          clearTimeout(timeout);
          resolve(d.pixels);
        };
        worker.onmessage({
          data: {
            key,
            w,
            h,
            zoom,
            left,
            top,
            palette: [0, 1, 2, 3],
            revision: 1,
          },
        });
      });
      hash.update(pixels);
      for (let i = 0; i < pixels.length; i += 17) {
        const m = model.observer(
          unproject(
            left + ((i % w) + 0.5) / w / zoom,
            top + (Math.floor(i / w) + 0.5) / h / zoom,
          ),
        );
        const value =
          !m || m.dist > m.outer
            ? 0
            : m.dist > Math.abs(m.inner)
              ? 1
              : m.inner < 0
                ? 2
                : 3;
        if (pixels[i] !== value) errors++;
      }
    }
    assert.deepEqual(
      [hash.digest("hex"), errors],
      {
        "2024-04-08": [
          "2a2e1b72616001c49da2ea430f10fc99d0906425885c1333e8453404326ce8ee",
          0,
        ],
        "2024-10-02": [
          "8aab9f58baacba65de180fa29d0be60b4a0178f01e3ac643ae1ae2e73013f72b",
          1,
        ],
        "2023-04-20": [
          "57595655cdfa916cd55d581893e7be404950526ea7daba462834eb87ea711ac3",
          0,
        ],
        "2025-03-29": [
          "636cae5eded4b167c8115fca8035fe5d06683ae7400e6c5b2a8144195f2d38e5",
          8,
        ],
      }[key],
    );
  }
});
