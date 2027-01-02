import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { overviewDay, lightMinutes } from "../../src/domain/overview-day";
import { defaultProfile } from "../../src/domain/planner";
import { MIN, local } from "../../src/domain/engine";
import { emptyCalendar } from "../../src/domain/calendar";

const ny = { zone: "America/New_York", standard: -300, lat: 40.71, lon: -74 };
const pr = {
  ...defaultProfile(),
  days: [0, 1, 2, 3, 4, 5, 6],
  calendar: emptyCalendar(),
};
test("solar loading, unsupported dates, no observer and polar days are distinct", () => {
  const day = (date: string, site = ny) =>
    overviewDay(date, site, true, pr, site);
  assert.equal(day("2027-06-01").intervals, null);
  const context = { Date } as {
    Date: typeof Date;
    Astronomy: typeof globalThis.Astronomy;
  };
  runInNewContext(
    readFileSync("public/vendor/astronomy.browser.min.js", "utf8"),
    context,
  );
  globalThis.Astronomy = context.Astronomy;
  const pole = { zone: "UTC", standard: 0, lat: 89, lon: 0 };
  assert.equal(day("2027-06-21", pole).total, 1440);
  assert.equal(day("2027-12-21", pole).total, 0);
  assert.equal(day("2101-01-02").bounds, null);
  assert.equal(
    overviewDay("2027-06-01", ny, true, pr, { zone: "UTC" }).total,
    undefined,
  );
});
test("elapsed schedule runs and physical light share the displayed bounds", () => {
  const howe = {
    zone: "Australia/Lord_Howe",
    standard: 630,
    lat: -31.55,
    lon: 159.08,
  };
  for (const [site, date, dst, minutes] of [
    [ny, "2027-03-14", true, 1380],
    [ny, "2027-11-07", true, 1500],
    [ny, "2027-03-14", false, 1440],
    [ny, "2027-11-07", false, 1440],
    [howe, "2027-04-04", true, 1470],
    [howe, "2027-10-03", true, 1410],
    [
      { zone: "Asia/Kathmandu", standard: 345, lat: 27.7, lon: 85.3 },
      "2027-06-21",
      true,
      1440,
    ],
  ] as const) {
    const { bounds, runs, intervals, total } = overviewDay(
      date,
      site,
      dst,
      pr,
      site,
    );
    assert(bounds && intervals && total);
    const { start, end } = bounds;
    assert.equal((end - start) / MIN, minutes);
    assert.equal(local(start, site, dst).hour, 0);
    assert.equal(runs[0]?.start, start);
    assert.equal(runs.at(-1)?.end, end);
    assert.equal(
      runs.reduce((m, r) => m + (r.end - r.start) / MIN, 0),
      minutes,
    );
    assert.deepEqual(
      runs.map((r) => r.code),
      ["rest", "contact", "work", "contact", "rest"],
    );
    assert(intervals.every(([s, e]) => start <= s && s < e && e <= end));
    assert.equal(lightMinutes(intervals, end), 0);
    assert.equal(lightMinutes(intervals, start), total);
    assert.equal(lightMinutes(intervals, intervals[0]![0] + MIN), total - 1);
  }
});
test("adjusted workdays, overnight work, overnight availability and days off", () => {
  const city = { zone: "UTC" };
  const monday = "2027-01-04";
  const profile = {
    ...pr,
    start: 1380,
    end: 300,
    contactStart: 1200,
    contactEnd: 480,
    calendar: {
      ...emptyCalendar(),
      entries: [
        {
          id: "1",
          name: "Leave",
          type: "off" as const,
          start: monday,
          end: monday,
        },
      ],
    },
  };
  const runs = () =>
    overviewDay(monday, city, true, profile, city).runs.map((r) => r.code);
  assert.deepEqual(runs(), ["work", "off"]);
  profile.calendar.entries = [];
  assert.deepEqual(runs(), ["work", "contact", "rest", "contact", "work"]);
  const adjusted = {
    ...profile,
    days: [],
    workAllDay: true,
    calendar: {
      ...emptyCalendar(),
      entries: [
        {
          id: "2",
          name: "Shift",
          type: "work" as const,
          start: monday,
          end: monday,
        },
      ],
    },
  };
  assert.deepEqual(
    overviewDay(monday, city, true, adjusted, city).runs.map((r) => r.code),
    ["work"],
  );
});
