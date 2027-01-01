import test from "node:test";
import assert from "node:assert/strict";
import {
  compactDuration,
  elapsedText,
  itineraryDuration,
  stepInstant,
} from "../../src/domain/elapsed";
test("relative slots and elapsed steps", () => {
  for (const [days, h, m, s] of [
    [0, 0, 5, "05分"],
    [0, 4, 3, "4时03分"],
    [0, 15, 3, "15时03分"],
    [1, 5, 6, "1天 5时06分"],
    [1, 15, 6, "1天15时06分"],
    [365, 5, 6, "1年 5时06分"],
    [365, 15, 6, "1年15时06分"],
    [368, 5, 6, "1年  3天 5时06分"],
    [464, 5, 6, "1年 99天 5时06分"],
    [465, 15, 6, "1年100天15时06分"],
  ] as const) {
    const n = days * 1440 + h * 60 + m;
    assert.equal(elapsedText(n, true), "+" + s);
    assert.equal(elapsedText(-n, true), "−" + s);
  }
  assert.equal(elapsedText(0, false), "00M");
  assert.equal(elapsedText(368 * 1440 + 306, false), "+1Y   3D  5H 06M");
  for (const stamp of [
    "2026-12-30T23:43:22+08:00",
    "2026-12-31T23:43:22+05:45",
    "2026-03-08T01:30:00-05:00",
    "2026-11-01T01:30:00-04:00",
  ]) {
    const t = Date.parse(stamp);
    assert.equal(stepInstant(t, 120), t + 7200000);
    assert.equal(stepInstant(stepInstant(t, 120), -120), t);
  }
});

test("presentation and v1 share arithmetic but have distinct unit contracts", () => {
  assert.equal(elapsedText(1625, false, true), "1D 3H05M");
  assert.equal(itineraryDuration(1625, false), "1d 3h05m");
  assert.equal(itineraryDuration(1625, true), elapsedText(1625, true, true));
  assert.equal(compactDuration(90, false), "1H30M");
  assert.equal(compactDuration(90, true), "1时30分");
  assert.equal(compactDuration(0, false), "0M");
});
