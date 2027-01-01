import test from "node:test";
import assert from "node:assert/strict";
import { education } from "../../src/data/event-education";
import type { EventRow, Category } from "../../src/domain/events-model";

test("all supported educational categories contain useful bilingual content", () => {
  const variants: [Category, string][] = [
    ...["newMoon", "firstQuarter", "fullMoon", "lastQuarter"].map(s => ["phase", s] as [Category, string]),
    ...["total", "partial", "annular", "hybrid"].map(s => ["solar", s] as [Category, string]),
    ...["total", "partial", "penumbral"].map(s => ["lunar", s] as [Category, string]),
    ...["mar_equinox", "jun_solstice", "sep_equinox", "dec_solstice"].map(s => ["season", s] as [Category, string]),
    ["meteor", "QUA"], ["meteor", "PER"], ["meteor", "GEM"], ["opposition", "Jupiter"],
    ["elongation", "Venus"], ["conjunction", "Venus-Jupiter"],
  ];
  for (const [type, subtype] of variants) {
    const row: EventRow = { type, subtype, id: subtype, peak: 0, source: "", coverage: "", precision: "minute" };
    for (const copy of Object.values(education(row))) {
      assert.ok(copy[0].length > 15);
      assert.match(copy[1], /[\u3400-\u9fff]/);
    }
    if (type === "solar") assert.match(education(row).caution[0], /ISO 12312-2/);
    if (type === "elongation") {
      assert.match(education({...row, east:true}).how[0], /After sunset/);
      assert.match(education({...row, east:false}).how[0], /Before sunrise/);
    }
    if (subtype === "fullMoon") assert.match(education({...row, distance: 359000}).what[0], /360,000/);
  }
});
