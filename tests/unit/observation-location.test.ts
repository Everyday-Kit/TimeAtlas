import test from "node:test";
import assert from "node:assert/strict";
import { validateFix } from "../../src/services/observation-location";
test("one-shot fixes need a valid radius, site and timestamp", () => {
  const coords = { latitude: 0, longitude: 0, accuracy: 200 };
  const pos = { coords, timestamp: 1_000_000 };
  assert.deepEqual(validateFix(pos, pos.timestamp), {
    lat: 0,
    lon: 0,
    accuracy: 200,
    expires: 1_300_000,
  });
  assert.equal(validateFix(pos, 1_300_000), "stale");
  assert.equal(validateFix(pos, 900_000), "stale");
  for (const bad of [{ longitude: 181 }, { latitude: NaN }, { accuracy: -1 }]) {
    assert.equal(
      validateFix({ ...pos, coords: { ...coords, ...bad } }, pos.timestamp),
      "unavailable",
    );
  }
});
