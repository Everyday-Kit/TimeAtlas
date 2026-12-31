import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addMonths,
  grid,
  resolveWall,
  projection,
  current,
  validDay,
  type Source,
} from "../../src/domain/picker";
const zone = projection({ zone: "America/New_York" }, true);
const dt: Source = {
  mode: "datetime",
  value: "2026-12-31T23:59",
  zone,
  now: () => Date.parse("2027-01-01T04:59:55Z"),
};
const date: Source = {
  mode: "date",
  value: "2026-12-31",
  today: () => "2027-01-01",
  min: "2026-12-30",
  max: "2027-06-30",
};
test("civil calendar bounds, Monday grid, leap years and clamping", () => {
  for (const [from, n, to] of [
    ["2027-01-31", 1, "2027-02-28"],
    ["2028-02-29", 12, "2029-02-28"],
    ["2027-08-31", 6, "2028-02-29"],
    ["2026-08-31", 6, "2027-02-28"],
    ["2000-03-31", -1, "2000-02-29"],
    ["2100-03-31", -1, "2100-02-28"],
  ] as const)
    assert.equal(addMonths(from, n), to);
  const cells = grid("2026-12");
  assert.equal(cells.length, 42);
  assert.equal(cells[0], "2026-11-30");
  assert.equal(cells[41], "2027-01-10");
  assert.equal(grid("1900-01")[0], "1900-01-01");
  assert.equal(validDay("2101-01-01", dt), false);
  assert.equal(validDay("2026-12-29", date), false);
  assert.deepEqual(current(date), { mode: "date", date: "2027-01-01" });
});
test("Now rounds the current instant down to the minute", () => {
  assert.deepEqual(current(dt), {
    mode: "datetime",
    at: Date.parse("2027-01-01T04:59Z"),
  });
});
test("explicit gap alternatives, both folds and simulated rules", () => {
  const gap = resolveWall(zone, "2026-03-08T02:30");
  assert.equal(gap.at, undefined);
  assert.deepEqual(gap.choices.map(zone.wall), [
    "2026-03-08T01:30",
    "2026-03-08T03:30",
  ]);
  const fold = resolveWall(zone, "2026-11-01T01:30");
  assert.equal(fold.at, undefined);
  assert.deepEqual(fold.choices.map(zone.offset), [-240, -300]);
  const later = fold.choices[1]!;
  assert.equal(resolveWall(zone, zone.wall(later), later).at, later);
  assert.equal(
    projection({ zone: "America/New_York", standard: -300 }, false).choices(
      "2026-03-08T02:30",
    ).length,
    1,
  );
});
