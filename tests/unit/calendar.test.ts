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
import { holidayName, sourceName } from "../../src/ui/holiday-name";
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
  assert.deepEqual(countdown("2026-12-31", pr), {
    days: 1,
    work: false,
    estimated: false,
  });
  assert.deepEqual(countdown("2027-02-05", pr), {
    days: 9,
    work: true,
    estimated: false,
  });
  assert.equal(status(parseInput("2027-02-14T10:00")!, pr), "work");
  assert.equal(status(parseInput("2027-02-14T23:00")!, pr), "rest");
  pr.calendar.adjustments = false;
  assert.equal(status(parseInput("2027-02-14T10:00")!, pr), "off");
  const night = { ...pr, start: 1320, end: 360 };
  assert.equal(status({ ...p, hour: 1 }, night), "work");
  assert.equal(status({ ...p, hour: 6 }, night), "off");
  night.calendar.holidays = false;
  assert.equal(status({ ...p, hour: 1 }, night), "work");
  assert.equal(countdown(key, defaultProfile()), undefined);
  assert.equal(countdown("2036-01-01", work("JP")), undefined);
  assert.deepEqual(countdown("2027-03-13", work("US-NY")), {
    days: 2,
    work: true,
    estimated: true,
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
test("recommendations exclude days off but keep eligible shifts crossing local midnight", () => {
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
    ["work"],
  );
  assert.equal(timeline({ start, end }, city, night, true).excluded[60], 0);
  const endsAtMidnight = { ...night, end: 0 };
  assert.deepEqual(
    scheduleRuns(start, end, city, endsAtMidnight, true).map((r) => r.code),
    ["work", "off"],
  );
  assert.equal(timeline({ start, end }, city, endsAtMidnight, true).excluded[60], 30);
});

test("Calendar presentation preserves source, local meaning and compact labels", () => {
  const label = (area: string, date: string) =>
    resolveDay(date, work(area)).label!;
  for (const area of ["HK", "US-NY"]) {
    const entry = label(area, key);
    assert.equal(holidayName(entry, true), "元旦");
    assert.equal(holidayName(entry, false), "New Year's Day");
  }
  assert.match(sourceName(label("HK", key)), /一月一日/);
  assert.equal(label("HK", "2027-12-27")[1], "圣诞节后首个非星期日");
  assert.equal(label("HK", "2027-02-09")[1], "春节（初四）（补假）");
  const sar = label("HK", "2029-07-02");
  assert.equal(holidayName(sar, true, true), "香港特区成立日（补假）");
  assert.equal(holidayName(sar, true), "香港特区成立纪念日（补假）");
  assert.equal(label("HK", "2033-10-01")[1], "重阳节 · 国庆节");
  assert.equal(label("CZ", "2026-01-01")[3]?.flags, "pp");
  assert.equal(label("JP", "2026-09-22")[1], "国民假日");
  assert.deepEqual(label("JP", "2026-05-06").slice(1, 3), ["补假", "observed"]);
  assert.equal(label("KR", "2026-08-17")[2], "observed");
  assert.equal(label("MY-14", "2026-02-02")[3]?.flags, "oo");
  assert.equal(label("ES-MD", "2026-11-02")[2], "observed");
  const estimated = resolveDay("2028-02-28", work("SG"));
  assert.equal(estimated.label?.[1], "开斋节（补假，推定）");
  assert.equal(estimated.quality, "rules");
  for (const area of ["UA", "LK"]) {
    assert.equal(countdown("2030-01-01", work(area)), undefined);
    assert.equal(resolveDay("2030-01-01", work(area)).quality, "unknown");
  }
});

test("Annual coverage is independent of date evidence and private choices", () => {
  const mh = work("IN-MH");
  const day = (s: string) => resolveDay(s, mh);
  assert.equal(day("2027-01-26").basis, "fixed");
  assert.equal(day("2027-01-26").estimated, false);
  assert.equal(day("2027-01-27").known, false);
  assert.equal(day("2027-01-27").working, true);
  assert.equal(day("2027-02-19").known, true);
  assert.equal(day("2027-02-19").estimated, true);
  assert.equal(countdown("2027-01-26", mh), undefined);
  const id = work("ID");
  assert.equal(resolveDay("2027-03-10", id).basis, "tentative");
  assert.equal(countdown("2027-03-09", id), undefined);
  id.calendar.holidays = false;
  assert.equal(resolveDay("2027-03-10", id).basis, "schedule");
  const mm = work("MM");
  assert.equal(resolveDay("2026-01-10", mm).estimated, false);
  assert.equal(resolveDay("2026-01-10", mm).basis, "adjustment");
  mm.calendar.adjustments = false;
  assert.equal(resolveDay("2026-01-10", mm).working, false);
  mm.calendar.adjustments = true;
  mm.calendar.entries.push({
    name: "personal day off",
    id: "off",
    start: "2026-01-10",
    end: "2026-01-10",
    type: "off",
  });
  assert.equal(resolveDay("2026-01-10", mm).working, false);
  assert.equal(resolveDay("2026-01-10", mm).basis, "manual");
  mm.calendar.entries.length = 0;
  mm.calendar.entries.push({
    name: "shift",
    id: "w",
    start: "2026-01-10",
    end: "2026-01-10",
    type: "work",
  });
  assert.equal(resolveDay("2026-01-10", mm).working, true);
  assert.equal(resolveDay("2026-01-10", mm).basis, "manual");
  assert.equal(resolveDay("2026-05-07", work("EG")).basis, "observed");
  assert.equal(resolveDay("2026-05-01", work("EG")).forced, undefined);
});

test("Regional and time-limited evidence stops at local boundaries", () => {
  const index = JSON.parse(readFileSync("public/holidays/index.json", "utf8"));
  for (const [city, area] of Object.entries({
    azores: "PT-20",
    lisbon: "PT",
    "new-delhi": "IN-DL",
    mumbai: "IN-MH",
    "kuala-lumpur": "MY-14",
  }))
    assert.equal(index[city], area);
  assert.equal(resolveDay("2026-05-25", work("PT")).working, true);
  assert.equal(
    resolveDay("2026-05-25", work("PT-20")).label?.[1],
    "亚速尔自治区日",
  );
  const ua = work("UA");
  assert.equal(resolveDay("2026-12-31", ua).quality, "verified");
  assert.equal(resolveDay("2027-01-01", ua).basis, "suspended");
  assert.equal(resolveDay("2027-01-28", ua).estimated, false);
  assert.equal(resolveDay("2027-01-29", ua).known, false);
  assert.equal(countdown("2027-01-28", ua), undefined);
  const end = Date.parse("2027-01-28T22:30Z");
  assert.equal(
    timeline({ start: end - 3600000, end }, { zone: "Europe/Kyiv" }, ua, true)
      .estimated,
    true,
  );
  ua.calendar.holidays = ua.calendar.adjustments = false;
  assert.equal(resolveDay("2027-01-29", ua).estimated, false);
});

test("Older years project only Jan 1 and otherwise use the configured week", () => {
  const cn = work("CN");
  assert.equal(cn.data.years[2025], undefined);
  for (const date of ["1998-01-01", "2025-01-01"]) {
    const jan = resolveDay(date, cn);
    assert.equal(jan.forced, "off");
    assert.equal(jan.estimated, true);
    assert.equal(jan.known, true);
    assert.equal(jan.label?.[1], "元旦");
  }
  assert.equal(resolveDay("2025-01-01", work("EG")).forced, undefined);
  assert.equal(resolveDay("2025-01-01", work("EG")).estimated, true);
  assert.equal(resolveDay("2025-01-29", cn).working, true);
  assert.equal(resolveDay("2025-02-08", cn).working, false);
  assert.equal(resolveDay("2024-02-29", cn).basis, "schedule");
  assert.equal(countdown("2024-12-31", cn)?.estimated, true);
  cn.days = [6];
  assert.equal(resolveDay("2025-02-08", cn).working, true);
  cn.calendar.holidays = false;
  assert.equal(resolveDay("2025-01-01", cn).basis, "schedule");
  cn.calendar.holidays = true;
  cn.calendar.entries.push({
    id: "a",
    name: "Shift",
    type: "work",
    start: "2025-01-01",
    end: "2025-01-01",
  });
  assert.equal(resolveDay("2025-01-01", cn).basis, "manual");
  assert.equal(resolveDay("2025-01-01", cn).working, true);
});

test("Future rule and coverage boundaries remain distinct", () => {
  const cn = work("CN");
  assert.equal(resolveDay("2028-01-01", cn).estimated, true);
  assert.equal(countdown("2028-01-01", cn), undefined);
  assert.equal(resolveDay("2036-01-01", cn).known, false);
  assert.equal(resolveDay("2030-06-10", work("PT-20")).label?.[3]?.flags, "pp");
});

test("Announced calendars retain civil dates, exceptions and tentative components", () => {
  const day = (area: string, key: string) => resolveDay(key, work(area));
  assert.equal(day("KZ", "2026-05-27").basis, "official");
  assert.equal(day("KZ", "2026-08-31").forced, undefined);
  assert.equal(day("KZ", "2027-03-15").basis, "official");
  assert.equal(day("KZ", "2027-05-16").basis, "tentative");
  assert.equal(day("HU", "2026-12-12").forced, undefined);
  assert.equal(day("HU", "2026-12-24").basis, "official");
  assert.equal(day("RU", "2027-02-20").forced, "work");
  assert.match(sourceName(day("RU", "2027-02-22").label!), /02\/20\/2027/);
  assert.equal(day("PH", "2027-02-25").forced, undefined);
  assert.equal(day("PH", "2027-03-09").basis, "tentative");
  assert.equal(countdown("2027-03-08", work("PH")), undefined);
  assert.equal(day("MM", "2026-04-30").label?.[0], "Full Moon Day of Kason");
  assert.equal(day("MM", "2026-11-08").forced, "off");
  assert.equal(day("TW", "2026-02-15").label?.[1], "除夕前一日");
  assert.equal(day("TW", "2026-02-16").label?.[1], "除夕");
  assert.equal(day("TW", "2026-02-20").estimated, true);
  assert.equal(day("MY-14", "2027-06-08").basis, "tentative");
  assert.equal(day("NP", "2027-03-21").estimated, false);
  assert.equal(day("NP", "2027-03-22").known, false);
  assert.equal(day("PK", "2026-07-29").forced, "off");
  assert.equal(day("EG", "2026-08-25").known, false);
  assert.equal(day("EG", "2026-08-27").basis, "observed");
  assert.equal(day("EG", "2026-03-20").estimated, false);
  assert.equal(day("EG", "2026-03-23").estimated, false);
});

test("Dhaka office orders, manual leave and uncertain meeting dates", () => {
  const bd = work("BD");
  for (const key of ["2026-05-23", "2026-10-17"])
    assert.equal(resolveDay(key, bd).basis, "adjustment");
  assert.equal(resolveDay("2026-10-22", bd).forced, "off");
  bd.calendar.entries.push({
    id: "leave",
    name: "Leave",
    type: "off",
    start: "2026-05-23",
    end: "2026-05-23",
  });
  assert.equal(resolveDay("2026-05-23", bd).working, false);
  const start = Date.parse("2027-03-09T19:00Z");
  assert.equal(resolveDay("2027-03-10", bd).basis, "tentative");
  assert.equal(
    timeline({ start, end: start + 3600000 }, { zone: "Asia/Dhaka" }, bd, true)
      .estimated,
    true,
  );
});

test("Regional notices and sector limits apply even to custom weeks", () => {
  const day = (area: string, key: string) => resolveDay(key, work(area));
  assert.equal(day("ES-MD", "2027-05-03").forced, undefined);
  assert.equal(day("ES-MD", "2027-08-16").basis, "observed");
  assert.equal(day("FJ", "2027-05-14").basis, "official");
  assert.equal(day("FJ", "2027-05-17").forced, undefined);
  for (const key of ["2026-01-10", "2026-08-22", "2027-09-03"])
    assert.equal(day("VN", key).known, false);
  assert.equal(day("VN", "2027-09-02").basis, "fixed");
  const br = work("BR-SP");
  br.days = [0];
  assert.equal(resolveDay("2026-10-25", br).working, false);
  assert.equal(resolveDay("2026-10-18", br).working, true);
  assert.equal(day("KE", "2026-05-27").forced, "off");
  assert.equal(day("NG", "2026-05-29").forced, undefined);
  assert.equal(day("GH", "2026-12-28").basis, "observed");
  assert.equal(day("SA", "2027-03-14").basis, "tentative");
  assert.equal(day("IN-MH", "2027-08-15").label?.[3]?.flags, "ppe");
});

test("all-day contact respects work, public holidays, manual overrides and meeting costs", () => {
  const pr = { ...work("CN"), contactAllDay: true };
  const at = (date: string) => status(parseInput(date)!, pr);
  assert.equal(at("2027-01-01T00:00"), "off");
  assert.equal(at("2027-01-03T23:59"), "off");
  assert.equal(at("2027-01-04T00:00"), "contact");
  assert.equal(at("2027-01-04T09:00"), "work");
  assert.equal(at("2027-01-04T23:59"), "contact");
  assert.equal(at("2027-02-14T23:00"), "contact");
  const start = Date.parse("2027-01-04T00:00:00+08:00");
  const track = timeline({ start, end: start + 86400000 }, {zone:"Asia/Shanghai"}, pr, true);
  assert.equal(track.codes[0], 1);
  assert.equal(track.codes[540], 0);
  assert.equal(track.codes[1020], 1);
  assert.equal(track.codes[1439], 1);
  pr.calendar.entries.push({ id: "leave", name: "Leave", start: "2027-01-04", end: "2027-01-04", type: "off" });
  assert.equal(at("2027-01-04T23:59"), "off");
  assert.equal(at("2027-01-04T09:00"), "off");
  const overnight = { ...defaultProfile(), contactStart: 1320, contactEnd: 120 };
  for (const [time, expected] of [["01:59", "contact"], ["02:00", "rest"], ["21:59", "rest"], ["22:00", "contact"]]) {
    assert.equal(status(parseInput("2027-01-04T" + time)!, overnight), expected);
  }
});

test("Friday shift follows its start date through midnight and manual overrides", () => {
  const pr = { ...defaultProfile(), calendar: emptyCalendar(), start: 1380, end: 300,
    days: [5], contactAllDay: true };
  const at = (time: string) => status(parseInput(time)!, pr);
  assert.equal(at("2027-01-08T22:59"), "contact");
  assert.equal(at("2027-01-08T23:00"), "work");
  assert.equal(at("2027-01-09T00:00"), "work");
  assert.equal(at("2027-01-09T04:59"), "work");
  assert.equal(at("2027-01-09T05:00"), "off");
  const off = { id: "sat", type: "off" as const, name: "Leave", start: "2027-01-09", end: "2027-01-09" };
  pr.calendar.entries.push(off);
  assert.equal(at("2027-01-09T04:59"), "work");
  pr.calendar.entries.push({ ...off, id: "fri", start: "2027-01-08", end: "2027-01-08" });
  assert.equal(at("2027-01-09T04:59"), "off");
  const holiday = { ...work("CN"), start: 1380, end: 300 };
  const early = parseInput("2027-01-02T02:00")!;
  assert.equal(status(early, holiday), "off");
  holiday.calendar.entries.push({ ...off, type: "work", start: key, end: key });
  assert.equal(status(early, holiday), "work");
});

test("all-day work ignores retained overnight hours but observes civil eligibility", () => {
  const pr = { ...work("CN"), start: 1380, end: 300, workAllDay: true };
  const at = (time: string) => status(parseInput(time)!, pr);
  assert.equal(at("2027-01-01T00:00"), "off");
  assert.equal(at("2027-01-03T23:59"), "off");
  assert.equal(at("2027-01-04T00:00"), "work");
  assert.equal(at("2027-01-04T23:59"), "work");
  assert.equal(at("2027-02-14T12:00"), "work");
  pr.calendar.entries.push({ id: "leave", name: "Leave", type: "off", start: "2027-01-04", end: "2027-01-04" });
  assert.equal(at("2027-01-04T12:00"), "off");
});

test("New York overnight and all-day meeting tracks span DST gaps and folds", () => {
  const zone = { zone: "America/New_York" };
  for (const [iso, hours] of [["2026-03-08T05:00Z", 23], ["2026-11-01T04:00Z", 25]] as const) {
    const start = Date.parse(iso), end = start + (hours * 60 + 1) * 60000;
    const night = { ...defaultProfile(), start: 1380, end: 300, days: [6] };
    const shift = timeline({ start, end }, zone, night, true);
    const stop = (hours - 19) * 60;
    assert.ok(shift.codes.slice(0, stop).every(code => code === 0));
    assert.equal(shift.codes[stop], 3);
    const all = timeline({ start, end }, zone, { ...night, days: [0], workAllDay: true }, true);
    assert.ok(all.codes.slice(0, -1).every(code => code === 0));
    assert.equal(all.codes.at(-1), 3);
  }
});

import { nextListedHoliday } from "../../src/domain/listed-holiday";
test("card overview and holiday list share the next listed day off", () => {
  const pr = { ...defaultProfile(), calendar: { holidays: false, adjustments: true, entries: [
    { id: "custom", name: "Leave", start: "2027-01-09", end: "2027-01-11", type: "off" as const }
  ] } };
  assert.equal(nextListedHoliday("2027-01-08", pr)?.key, "2027-01-09");
  assert.equal(nextListedHoliday("2027-01-10", pr)?.key, "2027-01-10");
  assert.equal(nextListedHoliday("2027-01-12", pr), undefined);
});

test("listed holidays respect year boundaries, estimates, overrides and disabled data", () => {
  const pr = work("CN");
  const next = (date: string) => nextListedHoliday(date, pr);
  assert.equal(next("2026-12-31")?.key, "2027-01-01");
  assert.equal(next("2024-12-31")?.key, "2025-01-01");
  assert.equal(next("2025-01-01")?.day.estimated, true);
  assert.equal(next("2027-12-31")?.day.estimated, true);
  assert.equal(next("2099-01-01"), undefined);
  const shift = {id:"shift",type:"work" as const, name:"Shift", start:key, end:key};
  pr.calendar.entries.push(shift);
  assert.equal(next(key)?.key, "2027-01-02");
  pr.calendar.holidays = false;
  assert.equal(next(key), undefined);
  const off = {id:"one",type:"off" as const, name:"Leave", start:key, end:"2027-01-05"};
  // A contrary manual entry on the first day is rejected at the model boundary.
  assert.throws(() => validateCalendar({...pr.calendar,entries:[off, shift]}), /overlap/);
  pr.calendar.entries=[off, {...off, id:"two", start:"2027-01-02"}];
  assert.equal(next("2027-01-03")?.day.custom?.length, 2);
  assert.equal(next("2027-01-04")?.key, "2027-01-04");
  assert.equal(next("2027-01-06"), undefined);
});
