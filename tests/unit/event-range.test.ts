import test from "node:test";
import assert from "node:assert/strict";
import { eventRange } from "../../src/domain/event-range";
import type { EventRow } from "../../src/domain/events-model";

const city = { zone: "UTC", fixedOffset: 0 };
const at = (s: string) => Date.parse(s);
const row = (s: string, precision: EventRow["precision"] = "minute"): EventRow => ({
  id: s, type: precision === "day" ? "meteor" : "phase",
  subtype: "test", peak: at(s), precision, source: "test", coverage: "test",
});

test("three calendar months cross years and clamp month end", () => {
  const r = eventRange("next3", 2027, at("2027-11-30T12:00:00Z"), city);
  assert.deepEqual(r.years, [2027, 2028]);
  assert.equal(r.includes(row("2027-11-30T11:59:59Z")), false);
  assert.equal(r.includes(row("2027-11-30T12:00:00Z")), true);
  assert.equal(r.includes(row("2028-02-29T11:59:59Z")), true);
  assert.equal(r.includes(row("2028-02-29T12:00:00Z")), false);
  const ordinary = eventRange("next3", 2026, at("2026-11-30T12:00:00Z"), city);
  assert.equal(ordinary.includes(row("2027-02-28T12:00:00Z")), false);
});

test("civil month cutoff tracks DST and fixed-offset year boundaries", () => {
  const r = eventRange("next3", 2027, at("2027-01-31T17:00:00Z"), { zone: "America/New_York" });
  assert.equal(r.includes(row("2027-04-30T15:59:59Z")), true);
  assert.equal(r.includes(row("2027-04-30T16:00:00Z")), false);
  const fixed = eventRange("next3", 2027, at("2027-12-31T20:00:00Z"), { zone: "UTC", fixedOffset: 480 });
  assert.deepEqual(fixed.years, [2028]);
});

test("all, upcoming, typical dates and coverage boundary", () => {
  const reference = at("2027-01-04T18:00:00Z");
  const all = eventRange("all", 2026, reference, city);
  assert.equal(all.includes(row("2026-01-01T00:00:00Z")), true);
  const upcoming = eventRange("upcoming", 2027, reference, city);
  assert.equal(upcoming.includes(row("2027-01-04T02:00:00Z", "day")), true);
  assert.equal(upcoming.includes(row("2027-01-04T02:00:00Z")), false);
  assert.equal(upcoming.includes(row("2028-01-01T00:00:00Z")), false);
  const limited = eventRange("next3", 2100, at("2100-12-01T00:00:00Z"), city);
  assert.deepEqual(limited.years, [2100]);
  assert.equal(limited.truncated, true);
});
