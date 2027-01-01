import test from "node:test";
import assert from "node:assert/strict";
import { eventImportance, importanceMatches } from "../../src/domain/event-importance";
import type { Category } from "../../src/domain/events-model";

test("editorial importance and inclusive filters cover all supported event types", () => {
  const cases: [Category, string, number][] = [
    ["solar", "total", 3], ["solar", "annular", 3], ["solar", "hybrid", 3],
    ["solar", "partial", 2], ["lunar", "total", 3], ["lunar", "partial", 2],
    ["lunar", "penumbral", 1], ["meteor", "QUA", 2], ["meteor", "PER", 2],
    ["meteor", "GEM", 2], ["conjunction", "Venus-Jupiter", 2],
    ["opposition", "Mars", 2], ["opposition", "Jupiter", 1],
    ["opposition", "Saturn", 1], ["opposition", "Uranus", 1],
    ["opposition", "Neptune", 1], ["elongation", "Mercury", 2],
    ["elongation", "Venus", 1], ["phase", "fullMoon", 1], ["phase", "newMoon", 1],
    ["phase", "firstQuarter", 1], ["phase", "lastQuarter", 1],
    ["season", "mar_equinox", 1], ["season", "jun_solstice", 1],
    ["season", "sep_equinox", 1], ["season", "dec_solstice", 1],
  ];
  for (const [type, subtype, level] of cases) {
    const row = { type, subtype };
    assert.equal(eventImportance(row), level, subtype);
    assert.ok(importanceMatches(row, "all"));
    assert.equal(importanceMatches(row, "notable"), level >= 2);
    assert.equal(importanceMatches(row, "major"), level === 3);
  }
});
