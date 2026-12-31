import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { planets } from "../../src/domain/events-planets";
import refs from "../fixtures/planets.json";
const box = { Date };
vm.runInNewContext(
  fs.readFileSync("public/vendor/astronomy.browser.min.js", "utf8"),
  box,
);
globalThis.Astronomy = box.Astronomy;
test("Moshier opposition, greatest elongation and tight Venus/Jupiter approaches", () => {
  let max = 0,
    angle = 0;
  for (const [year, fixtures] of Object.entries(refs)) {
    const rows = [];
    for (const _ of planets(
      rows,
      Date.UTC(+year, 0, 1),
      Date.UTC(+year + 1, 0, 1),
    )) {
    }
    assert.equal(rows.length, fixtures.length, year);
    for (const [body, at, separation] of fixtures) {
      const e = rows.find(
        (x) => x.subtype === body && Math.abs(x.peak - at) < 86400000,
      );
      assert.ok(e, body + " " + year);
      const seconds = Math.abs(e.peak - at) / 1000;
      if (seconds > 1800) console.log(body, year, seconds);
      max = Math.max(max, seconds);
      if (separation !== null)
        angle = Math.max(angle, Math.abs(e.angle - separation));
    }
  }
  console.log({ max, angle });
  assert.ok(max <= 1800 && angle <= 0.05);
});
