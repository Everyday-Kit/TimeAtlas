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
test("local eclipse subtype, diameter magnitude, duration and uncertainty constrain the score", () => {
  const e = { ...event("solar", "total", 0), local: { status: "visible" } };
  const shadow = (kind, magnitude) => ({ ...sky, shadow: { kind, magnitude } });
  assert.equal(assess({ ...e, local: { status: "none" } }, sky).stars, 0);
  assert.equal(
    assess({ ...e, local: { status: "uncertain" } }, sky).stars,
    undefined,
  );
  assert.equal(assess(e, shadow("partial", 0.019)).stars, 0);
  assert.equal(assess(e, shadow("partial", 0.02)).stars, 1);
  assert.equal(assess(e, shadow("partial", 0.1)).stars, 2);
  assert.equal(assess(e, shadow("total", 1.01), 4).stars, 1);
  assert.equal(
    assess({ ...e, type: "lunar" }, shadow("penumbral", 0.8)).stars,
    1,
  );
  assert.equal(
    assess({ ...e, type: "lunar" }, shadow("partial", 0.05)).stars,
    1,
  );
});
test("twilight, glare, both targets, radiant and optical constraints", () => {
  const pair = event("conjunction", "Venus-Jupiter", 0);
  assert.equal(assess(pair, sky).status, "unknown");
  const both = {
    ...sky,
    second: { altitude: 30, azimuth: 20 },
    angle: 0.8,
    solarGap: 25,
  };
  assert.equal(assess(pair, both).stars, 4);
  assert.equal(assess(pair, { ...both, solarGap: 14 }).stars, 0);
  assert.equal(
    assess(pair, { ...both, second: { altitude: -1, azimuth: 0 } }).status,
    "hidden",
  );
  const mercury = { ...event("elongation", "Mercury", 0), east: false };
  assert.ok(assess(mercury, both).reasons.includes("morning"));
  assert.equal(assess(mercury, { ...both, sun: -5 }).stars, 1);
  assert.equal(
    assess(
      { ...mercury, subtype: "Venus", east: true },
      { ...both, angle: 40, sun: -5 },
    ).stars,
    2,
  );
  const neptune = event("opposition", "Neptune", 0);
  assert.ok(assess(neptune, sky).reasons.includes("aid"));
  assert.equal(assess(neptune, sky, 20).stars, 2);
  const shower = event("meteor", "PER", 0);
  assert.equal(assess(shower, sky).stars, undefined);
  assert.equal(assess(shower, { ...sky, moon: 16, light: 0.65 }).stars, 2);
  assert.equal(assess(shower, { ...sky, moon: -1, light: 1 }).stars, 5);
  assert.equal(
    assess(shower, { ...sky, sun: -11, moon: -1, light: 1 }).stars,
    0,
  );
  assert.equal(
    assess({ ...full, distance: 350000 }, { ...sky, sun: 1 }).stars,
    2,
  );
});
