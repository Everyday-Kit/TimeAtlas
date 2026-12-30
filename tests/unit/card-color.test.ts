import test from "node:test";
import assert from "node:assert/strict";
import { anchors, sample, cardColor } from "../../src/domain/card-color";
import { contrast } from "../../src/domain/sky";
test("short day and nautical fallback, exact anchors, white contrast and fixed offset", () => {
  const H = 3600000;
  const stops = anchors([
    { rise: 6 * H, set: 7 * H, dawn: 5 * H, dusk: null },
    { rise: 9 * H, set: 22 * H, dawn: null, dusk: 23 * H },
  ]);
  for (const [h, hex] of [
    [5, "17233f"],
    [6, "6b4e71"],
    [6.5, "2f6690"],
    [7, "8a4f4a"],
    [8, "17233f"],
  ] as const)
    assert.equal(Buffer.from(sample(stops, h * H)).toString("hex"), hex);
  for (let m = 0; m < 1440; m++)
    assert.ok(contrast(sample(stops, m * 60000), [255, 255, 255]) >= 4.5);
  assert.deepEqual(
    cardColor(Date.UTC(2027, 0, 1, 0, 15), { zone: "UTC", fixedOffset: 345 }),
    [107, 78, 113],
  );
});
