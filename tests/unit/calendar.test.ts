import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  countdown,
  resolveDay,
  validateCalendar,
  weekdays,
  emptyCalendar,
  type Dataset,
} from "../../src/domain/calendar";
import { defaultProfile, status } from "../../src/domain/planner";
import { parseInput } from "../../src/domain/engine";
import { timeline } from "../../src/domain/meeting";
const data = (area: string): Dataset =>
  JSON.parse(readFileSync("public/holidays/" + area + ".json", "utf8"));
const work = (area: string) => ({
  ...defaultProfile(),
  data: data(area),
  calendar: emptyCalendar(),
});
const key = "2027-01-01",
  p = parseInput(key + "T10:00")!;
test("New Year, observed dates and jurisdictions", () => {
  for (const [area, zone] of [
    ["CN", "Asia/Shanghai"],
    ["HK", "Asia/Hong_Kong"],
    ["JP", "Asia/Tokyo"],
    ["US-NY", "America/New_York"],
    ["GB-ENG", "Europe/London"],
  ]) {
    const pr = work(area!);
    assert.equal(status(p, pr), "off");
    const start = Date.parse(key + "T10:00Z");
    assert.equal(
      timeline({ start, end: start + 60000 }, { zone: zone! }, pr, true)
        .codes[0],
      3,
    );
  }
  assert.equal(resolveDay("2027-12-27", work("GB-ENG")).label?.[2], "observed");
  assert.equal(resolveDay("2027-01-04", work("GB-SCT")).working, false);
  assert.equal(resolveDay("2027-01-04", work("GB-WLS")).working, true);
  assert.equal(resolveDay("2027-02-12", work("HK")).working, true);
  assert.ok(!weekdays("riyadh").includes(5) && weekdays("riyadh").includes(0));
  assert.ok(
    !weekdays("dubai", 2021).includes(5) && weekdays("dubai", 2022).includes(5),
  );
});
test("Calendar days, overnight shifts, adjustments and missing data", () => {
  const pr = work("CN");
  assert.deepEqual(countdown("2026-12-31", pr), { days: 1, work: false });
  assert.deepEqual(countdown("2027-02-05", pr), { days: 9, work: true });
  assert.equal(status(parseInput("2027-02-14T10:00")!, pr), "work");
  assert.equal(status(parseInput("2027-02-14T23:00")!, pr), "rest");
  pr.calendar.adjustments = false;
  assert.equal(status(parseInput("2027-02-14T10:00")!, pr), "off");
  const night = { ...pr, start: 1320, end: 360 };
  assert.equal(status({ ...p, hour: 1 }, night), "off");
  night.calendar.holidays = false;
  assert.equal(status({ ...p, hour: 1 }, night), "work");
  assert.equal(countdown(key, defaultProfile()), undefined);
  assert.equal(countdown("2036-01-01", work("JP")), undefined);
  assert.deepEqual(countdown("2027-03-13", work("US-NY")), {
    days: 2,
    work: true,
  });
});
test("City overrides are inclusive, conflict checked and never change source data", () => {
  const pr = work("CN");
  const e = {
    id: "a",
    type: "work",
    start: "2026-12-31",
    end: key,
    name: "Shift",
  };
  pr.calendar = validateCalendar({
    ...pr.calendar,
    entries: [e, { ...e, id: "b" }],
  });
  assert.equal(status(p, pr), "work");
  assert.equal(status({ ...p, hour: 23 }, pr), "rest");
  assert.throws(
    () =>
      validateCalendar({
        ...pr.calendar,
        entries: [e, { ...e, id: "b", type: "off" }],
      }),
    /overlap/,
  );
  assert.throws(() =>
    validateCalendar({ ...pr.calendar, entries: [{ ...e, name: " " }] }),
  );
  assert.equal(status(p, work("CN")), "off");
});

import { recommend, scheduleRuns } from "../../src/domain/meeting";
test("recommendations reject days off, including meetings crossing local midnight", () => {
  const pr = work("CN"),
    city = { zone: "Asia/Shanghai" },
    target = Date.parse("2027-01-01T02:00Z");
  const b = { start: target - 6 * 3600000, end: target + 7 * 3600000 };
  const suggest = (allow: boolean) =>
    recommend(
      b,
      [timeline(b, city, pr, true, allow)],
      target,
      30,
      b.start - 3600000,
    );
  assert.equal(suggest(false).earlier.length + suggest(false).later.length, 0);
  assert.ok(suggest(true).later.length);
  pr.calendar.entries = [
    { id: "leave", name: "Leave", type: "off", start: key, end: "2027-01-04" },
  ];
  assert.equal(suggest(true).later.length, 0);
  assert.equal(status(parseInput("2027-01-04T12:00")!, pr), "off");
  const start = Date.parse("2026-12-31T15:30Z"),
    end = start + 3600000;
  const night = { ...pr, start: 1320, end: 300 };
  assert.deepEqual(
    scheduleRuns(start, end, city, night, true).map((r) => r.code),
    ["work", "off"],
  );
  assert.equal(timeline({ start, end }, city, night, true).excluded[60], 30);
});
