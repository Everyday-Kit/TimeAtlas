import test from "node:test";
import assert from "node:assert/strict";
import { assess } from "../../src/domain/observation-rating";
import { event } from "../../src/domain/events-model";
const full = event("phase", "fullMoon", 0);
const sky = { at: 0, altitude: 60, azimuth: 30, sun: -25 };
test("confidence boundary, absent data and non-targets stay separate from zero", () => {
  assert.equal(assess(full).stars, undefined);
  assert.equal(assess(full, { ...sky, sun: NaN }).status, "unknown");
  for (const [altitude, stars] of [
    [-1, 0],
    [-0.5, undefined],
    [0.5, undefined],
    [1, 1],
    [5, 2],
    [10, 3],
    [20, 4],
    [35, 5],
  ]) {
    const a = assess(full, { ...sky, altitude });
    assert.equal(a.stars, stars);
    assert.equal(
      a.status,
      stars === undefined
        ? "unknown"
        : stars === 0
          ? "hidden"
          : stars === 1
            ? "poor"
            : "visible",
    );
  }
  for (const e of [
    event("season", "mar_equinox", 0),
    event("phase", "newMoon", 0),
  ]) {
    assert.equal(assess(e, sky).status, "na");
    assert.equal(assess(e).stars, undefined);
  }
});
