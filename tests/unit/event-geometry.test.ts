import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { pair, moonSize, stages } from "../../src/domain/event-geometry";
import { event } from "../../src/domain/events-model";
import { lunar } from "../../src/domain/events-lunar";
import { solarSite } from "../../src/domain/events-solar";
import refs from "../fixtures/event-geometry.json";
import eclipses from "../fixtures/eclipses.json";
const box = { Date };
vm.runInNewContext(
  fs.readFileSync("public/vendor/astronomy.browser.min.js", "utf8"),
  box,
);
globalThis.Astronomy = box.Astronomy;
const site = { lat: 40.7, lon: -74 };
test("angular separations and geocentric disk vs independent Moshier vectors", () => {
  for (const r of refs) {
    const at = Date.UTC(r.year, 5, 4, 1),
      m = moonSize(at);
    const errors = [
      Math.abs(m.km - r.moon),
      Math.abs(m.light - r.light),
      Math.abs(pair("Sun", "Venus", site, at).angle - r.venus),
      Math.abs(pair("Venus", "Jupiter", site, at).angle - r.pair),
    ];
    console.log(r.year, errors);
    assert.ok(
      errors[0] < 150 &&
        errors[1] < 0.001 &&
        errors[2] < 0.03 &&
        errors[3] < 0.03,
    );
    assert.ok(Math.abs(m.ratio - m.minutes / m.reference) < 1e-10);
  }
});
test("renderable shadow and disk contacts, unverified and grazing stages suppressed", () => {
  const phases = new Set();
  for (const [type, peak, , mag] of eclipses.lunar) {
    if (peak < Date.UTC(2023, 0, 1) || peak > Date.UTC(2029, 0, 1)) continue;
    const x = Astronomy.SearchLunarEclipse(new Date(peak - 86400000));
    const e = event("lunar", "eclipse", +x.peak.date);
    lunar(e, x, site);
    const stage = stages(e, site);
    if (e.source.includes("GSFC")) {
      assert.equal(stage, undefined);
      continue;
    }
    assert.ok(stage);
    phases.add(type);
    const d = stage(e.peak);
    assert.ok(
      Math.abs(
        ((type === "penumbral" ? d.outer : d.inner) + d.body - d.gap) /
          (2 * d.body) -
          mag,
      ) < 0.03,
    );
  }
  assert.equal(phases.size, 3);
  const dallas = { lat: 32.78, lon: -96.8 };
  const e = event("solar", "total", Date.UTC(2024, 3, 8, 18, 17));
  assert.equal(stages(e, dallas), undefined);
  const job = solarSite(e.peak, dallas);
  for (;;) {
    const r = job.next();
    if (r.done) {
      e.local = r.value;
      break;
    }
  }
  const stage = stages(e, dallas);
  assert.ok(stage);
  for (const c of e.local.contacts) {
    const d = stage(c.at);
    assert.ok(
      Math.abs(
        d.gap -
          (["C1", "C4"].includes(c.name)
            ? d.outer + d.body
            : Math.abs(d.outer - d.body)),
      ) < 0.000002,
    );
  }
});

import { orbit } from "../../src/domain/event-geometry";
import { conditions, geometry } from "../../src/domain/conditions";
import { sample } from "../../src/domain/observation-sky";
import { assess } from "../../src/domain/observation-rating";
test("heliocentric geometric vectors against Moshier J2000 and geographic tiles against direct observation", () => {
  let worst = 0,
    delta = 0,
    count = 0,
    relative = 0;
  for (const ref of refs) {
    const at = Date.UTC(ref.year, 5, 4, 1);
    for (const [body, [a, b, c]] of Object.entries(ref.orbit)) {
      const { x, y, z } = orbit(body, at);
      const err = Math.hypot(x - a, y - b, z - c);
      worst = Math.max(worst, err);
      relative = Math.max(relative, err / Math.hypot(a, b, c));
    }
    for (const e of [
      event("opposition", "Neptune", at),
      event("conjunction", "Venus-Jupiter", at),
      { ...event("elongation", "Mercury", at), east: true },
      event("meteor", "PER", at),
    ]) {
      const f = conditions(e, at);
      for (const lat of [-90, -66, -1, 0, 23, 67, 90])
        for (const lon of [-180, -90, 0, 48, 120, 180]) {
          const p = { lat, lon },
            a = geometry(f, p),
            b = sample(e, p, at);
          delta = Math.max(
            delta,
            Math.abs(a.altitude - b.altitude),
            Math.abs(a.sun - b.sun),
            Math.abs((a.second?.altitude ?? 0) - (b.second?.altitude ?? 0)),
            Math.abs((a.moon ?? 0) - (b.moon ?? 0)),
          );
          assert.equal(assess(e, a).stars, assess(e, b).stars);
          count++;
        }
    }
  }
  console.log({ worst, relative, delta, count });
  assert.ok(delta < 0.001 && relative < 0.001);
});
