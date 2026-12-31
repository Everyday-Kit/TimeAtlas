import test from "node:test";
import assert from "node:assert/strict";
import { placement } from "../../src/ui/dropdown-placement";

test("dropdown fits its content, flips or shrinks within the visual viewport", () => {
  const view = { left: 18, top: 48, right: 318, bottom: 548 };
  const box = { left: 210, right: 300, top: 120, bottom: 154 };
  const short = { width: 185, height: 80 },
    tall = { width: 500, height: 900 };
  assert.deepEqual(placement(box, view, short), {
    left: 210,
    top: 158,
    width: 90,
    height: 80,
  });
  assert.deepEqual(placement(box, view, tall, { width: "fit" }), {
    left: 18,
    top: 158,
    width: 300,
    height: 300,
  });
  const low = { ...box, top: 460, bottom: 494 };
  assert.deepEqual(placement(low, view, short, { width: "fit" }), {
    left: 133,
    top: 376,
    width: 185,
    height: 80,
  });
  assert.deepEqual(
    placement(low, view, tall, { width: 210, maxWidth: 150, maxHeight: 120 }),
    { left: 168, top: 336, width: 150, height: 120 },
  );
  assert.equal(
    placement({ ...box, top: 300, bottom: 334 }, view, tall)?.height,
    248,
  );
  assert.equal(placement(box, { ...view, bottom: 100 }, short), undefined);
  assert.equal(
    placement(box, { ...view, top: 118, bottom: 156 }, short),
    undefined,
  );
});
