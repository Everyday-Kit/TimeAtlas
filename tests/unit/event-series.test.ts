import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { series } from "../../src/domain/event-series";
import { event } from "../../src/domain/events-model";
import { sample } from "../../src/domain/observation-sky";
import { local, effective } from "../../src/domain/engine";
import { polar } from "../../src/domain/paths";
const box = { Date };
vm.runInNewContext(
  fs.readFileSync("public/vendor/astronomy.browser.min.js", "utf8"),
  box,
);
globalThis.Astronomy = box.Astronomy;
const site = { lat: 40.7, lon: -74 };
function build(e, position = site) {
  const job = series({ event: e }, position, false);
  for (;;) {
    const r = job.next();
    if (r.done) return r.value;
  }
}
test("cursor matches the observation solver and Swiss Ephemeris Moshier, sea level without refraction", () => {
  const e = event("elongation", "Venus", Date.UTC(2023, 5, 4, 1));
  const data = build(e),
    s = data.at(e.peak);
  assert.deepEqual(s, sample(e, site, e.peak));
  assert.ok(
    Math.abs(s.altitude - 28.04073) < 0.03 &&
      Math.abs(s.azimuth - 277.18006) < 0.03 &&
      Math.abs(s.sun + 6.74331) < 0.03,
  );
  assert.equal(data.at(data.start - 1), null);
  assert.equal(build(e, null), null);
  assert.equal(build(event("phase", "newMoon", e.peak)).at(e.peak), null);
});
test("cursor keeps both civil 01:30 values, polar darkness, and azimuth wrap", () => {
  const ny = { zone: "America/New_York" },
    e = event("phase", "fullMoon", Date.UTC(2024, 10, 3, 5, 30));
  const data = build(e);
  const times = [data.at(e.peak).at, data.at(e.peak + 3600000).at];
  assert.deepEqual(
    times.map((t) => local(t, ny, true).hour),
    [1, 1],
  );
  assert.notEqual(...times.map((t) => effective(t, ny, true)));
  assert.ok(
    build(event("phase", "fullMoon", Date.UTC(2024, 11, 21)), {
      lat: 89,
      lon: 0,
    }).points.every((p) => p.sun < 0),
  );
  assert.deepEqual(polar(90, 0, 0).x, polar(90, 180, 0).x);
  assert.ok(Math.abs(polar(30, 359.99, 0).x - polar(30, 0.01, 0).x) < 0.1);
});
