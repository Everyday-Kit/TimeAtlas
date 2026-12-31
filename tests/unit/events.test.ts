import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { calculate, supermoon, upcoming } from "../../src/domain/events";
import { local } from "../../src/domain/engine";
import refs from "../fixtures/events.json";
const box = { Date };
vm.runInNewContext(
  fs.readFileSync("public/vendor/astronomy.browser.min.js", "utf8"),
  box,
);
globalThis.Astronomy = box.Astronomy;
function rows(year, site?) {
  const it = calculate({ year, site });
  while (true) {
    const s = it.next();
    if (s.done) return s.value;
  }
}
test("Moshier phase and season roots, UTC edges, dates and next instant", () => {
  const keys = {
    phase: ["newMoon", "firstQuarter", "fullMoon", "lastQuarter"],
    season: ["mar_equinox", "jun_solstice", "sep_equinox", "dec_solstice"],
  };
  for (const type of ["phase", "season"]) {
    let max = 0;
    for (const [year, ref] of Object.entries(refs)) {
      const all = rows(+year),
        got = all.filter(
          (e) => e.type === type && new Date(e.peak).getUTCFullYear() === +year,
        );
      assert.equal(got.length, ref[type].length);
      assert.equal(new Set(all.map((e) => e.id)).size, all.length);
      for (const [i, e] of got.entries()) {
        const [q, ms] = ref[type][i];
        assert.equal(e.subtype, keys[type][q]);
        max = Math.max(max, Math.abs(ms - e.peak) / 1000);
        assert.equal(upcoming(got, e.peak), e);
        assert.equal(upcoming(got, e.peak + 1), got[i + 1]);
      }
    }
    console.log(type, max);
    assert.ok(max < 180);
  }
  const all = rows(2024);
  assert.ok(all.some(supermoon));
  for (const zone of [
    "Pacific/Kiritimati",
    "Pacific/Pago_Pago",
    "Australia/Sydney",
    "America/New_York",
  ]) {
    const actual = all.filter(
      (e) => e.type === "phase" && local(e.peak, { zone }, true).year === 2024,
    );
    assert.equal(actual.length, 50);
  }
});
