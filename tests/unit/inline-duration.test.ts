import test from "node:test";
import assert from "node:assert/strict";
import { durationMinutes } from "../../src/ui/inline-duration";
import { maxMinutes } from "../../src/domain/duration";

test("elapsed editor clamps independently before enforcing the total", () => {
  for (const [h, m, expected] of [
    ["", "", 0],
    ["-1", "1", 1],
    ["1e2", "99", 59],
    ["0001", "00", 60],
    ["120", "30", 7230],
    ["1999999", "59", maxMinutes - 1],
    ["2000000", "00", maxMinutes],
    ["2000000", "01", maxMinutes],
    ["9".repeat(400), "invalid", maxMinutes],
  ] as const)
    assert.equal(durationMinutes(h, m, maxMinutes), expected);
  assert.equal(durationMinutes("3", "22", 191), 191);
});
