import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addMonths,
  grid,
  step,
  resolveWall,
  projection,
  current,
  increments,
  timeStep,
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
const time: Source = { mode: "time", value: "14:30", now: () => "23:59" };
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
  assert.equal(step(date, current(date), 6), undefined);
  assert.deepEqual(increments("date"), [-12, -6, -1, 1, 6, 12]);
});
test("wall time wraps, datetime carries, shared shortcuts and minute reset", () => {
  for (const mode of ["time", "datetime"] as const)
    assert.deepEqual(increments(mode), [-60, -30, -15, 15, 30, 60]);
  assert.deepEqual(step(time, current(time), 1), {
    mode: "time",
    time: "00:00",
  });
  assert.equal(timeStep("00:00", -1), "23:59");
  assert.equal(timeStep(timeStep(time.value, 30), -15), "14:45");
  assert.deepEqual(step(dt, current(dt), 1), {
    mode: "datetime",
    at: Date.parse("2027-01-01T05:00Z"),
  });
});
test("explicit gap alternatives, both folds, elapsed steps and simulated rules", () => {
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
  for (const { choices } of [fold, gap])
    assert.deepEqual(step(dt, { mode: "datetime", at: choices[0]! }, 60), {
      mode: "datetime",
      at: choices[1],
    });
  assert.equal(
    projection({ zone: "America/New_York", standard: -300 }, false).choices(
      "2026-03-08T02:30",
    ).length,
    1,
  );
});
