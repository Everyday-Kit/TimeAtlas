import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { event } from "../../src/domain/events-model";
import { plan, spans } from "../../src/domain/observation-window";
import { sample } from "../../src/domain/observation-sky";
import { atSite, cachedObservation, observation, slices } from "../../src/services/observation";
import { local, effective } from "../../src/domain/engine";
import { typical } from "../../src/ui/events-planets";
import refs from "../fixtures/reference.json";
import venusEdges from "../fixtures/observation.json";
import eclipse from "../fixtures/eclipses.json";
const box = { Date };
vm.runInNewContext(
  fs.readFileSync("public/vendor/astronomy.browser.min.js", "utf8"),
  box,
);
globalThis.Astronomy = box.Astronomy;
const zone = { zone: "America/New_York" },
  city = { lat: 40.7, lon: -74 };
function finish(it) {
  for (;;) {
    const s = it.next();
    if (s.done) return s.value;
  }
}
test("Skyfield DE421 sky samples match geometric angles", () => {
  let max = 0;
  for (const r of refs) {
    const s = sample(event("phase", "fullMoon", r.at), r, r.at);
    max = Math.max(
      max,
      Math.abs(s.altitude - r.moon[0]),
      Math.abs(s.azimuth - r.moon[1]),
      Math.abs(s.sun - r.sun[0]),
    );
  }
  console.log("observation angle max °", max);
  assert.ok(max < 0.01);
});
test("independent eclipse contacts constrain windows, event and observer are distinct", () => {
  const [peak, lon, lat, , localPeak, times] = eclipse.local[0];
  const e = event("solar", "total", peak);
  const dallas = { lat, lon };
  const localRow = finish(atSite(e, dallas));
  const { instant, best } = finish(plan(localRow, dallas, zone));
  assert.equal(instant.sample.shadow.kind, "partial");
  assert.equal(best.point.shadow.kind, "total");
  assert.ok(best.start >= times[0] && best.end <= times.at(-1));
  assert.ok(Math.abs(best.point.at - localPeak) < 120000);
  assert.equal(e.local, undefined);
  const china = { lat: 23.1, lon: 113.3 };
  const remote = finish(plan(finish(atSite(e, china)), china, zone));
  assert.equal(remote.instant.stars, 0);
  assert.equal(remote.best, undefined);
  const boston = { lat: 42.36, lon: -71.06 };
  const sunrise = finish(
    atSite(event("solar", "partial", eclipse.local[8][0]), boston),
  );
  const r = finish(plan(sunrise, boston, zone));
  assert.ok(sunrise.local.altitude < 0);
  assert.ok(r.visibleMinutes > 31 && r.visibleMinutes < 33);
  assert.equal(r.best, undefined);
  const ny = finish(
    atSite(event("solar", "annular", eclipse.local[11][0]), city),
  );
  const clipped = finish(plan(ny, city, zone)).best;
  assert.ok(
    clipped.start >= ny.local.contacts.find((c) => c.name === "rise").at,
  );
  assert.ok(clipped.end <= eclipse.local[11][5][1]);
  assert.deepEqual(
    spans({
      ...event("lunar", "total", 10),
      start: 0,
      end: 20,
      local: {
        status: "part",
        contacts: [
          { at: 2, name: "set" },
          { at: 15, name: "rise" },
        ],
      },
    }),
    [
      { start: 0, end: 2 },
      { start: 15, end: 20 },
    ],
  );
});
test("geometric maximum may be hidden while the evening window is useful", () => {
  const e = { ...event("elongation", "Venus", 1685876454055), east: true };
  const site = city;
  const r = finish(plan(e, site, zone));
  const errors = [r.best.start - venusEdges[0], r.best.end - venusEdges[1]];
  console.log("New York Venus window vs Moshier, ms", errors);
  assert.ok(errors.every((ms) => Math.abs(ms) < 60000));
  assert.equal(r.instant.status, "hidden");
  assert.ok(r.best.point.sun <= -4);
  assert.ok(sample(e, site, r.best.point.at + 60000).sun < r.best.point.sun);
  const morning = {
    ...event("elongation", "Venus", 1798999076762),
    east: false,
  };
  const m = finish(plan(morning, city, zone));
  assert.ok(
    sample(morning, city, m.best.point.at + 60000).sun > m.best.point.sun,
  );
});
test("nominal dates, polar day/night, DST changes, year boundaries and absent coordinates", () => {
  const shower = typical(2027, zone)[0];
  assert.equal(shower.precision, "day");
  const polar = { lat: 89, lon: 0 };
  assert.ok(finish(plan(shower, polar, zone)).best);
  assert.equal(
    finish(plan(typical(2027, zone)[1], polar, zone)).best,
    undefined,
  );
  assert.equal(finish(plan(shower, undefined, zone)).instant.status, "unknown");
  for (const at of [
    Date.UTC(2017, 2, 12, 14, 54),
    Date.UTC(2020, 9, 31, 14, 49),
  ]) {
    const e = event("phase", "fullMoon", at);
    const [{ start, end }] = spans(e);
    assert.notEqual(effective(start, zone, true), effective(end, zone, true));
    const r = finish(plan(e, city, zone));
    assert.ok(r.best.start <= r.best.point.at && r.best.point.at <= r.best.end);
    assert.equal(r.best.score.minutes, (r.best.end - r.best.start) / 60000);
  }
  const fixed = { fixedOffset: 330, zone: "UTC" };
  const [{ start, end }] = spans(
    event("opposition", "Mars", Date.UTC(2027, 0, 1)),
  );
  assert.notEqual(local(start, fixed, true).year, local(end, fixed, true).year);
});
test("cancellation drops pending work and cached city plans are site-specific", async () => {
  globalThis.window = globalThis;
  try {
    let calls = 0;
    const e = event("phase", "fullMoon", Date.UTC(2026, 11, 24));
    const stop = slices(plan(e, city, zone), () => calls++);
    stop();
    const run = (site) =>
      new Promise((resolve) => observation(e, site, zone, false, resolve));
    const a = await run(city);
    assert.equal(await run(city), a);
    assert.equal(cachedObservation(e, city, zone), a);
    assert.notEqual(await run({ ...city, lon: 111 }), a);
    assert.equal(calls, 0);
  } finally {
    delete globalThis.window;
  }
});
