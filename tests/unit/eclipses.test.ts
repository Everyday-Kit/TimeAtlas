import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { event } from "../../src/domain/events";
import {
  horizon,
  lunar,
  moonFrame,
  rowLimits,
} from "../../src/domain/events-lunar";
import refs from "../fixtures/eclipses.json";
const box = { Date };
vm.runInNewContext(
  fs.readFileSync("public/vendor/astronomy.browser.min.js", "utf8"),
  box,
);
globalThis.Astronomy = box.Astronomy;
test("all lunar eclipses, geometric moonrise/set, horizon limits and polar cases", () => {
  let at = Date.UTC(1899, 11, 30),
    peak = 0,
    contact = 0,
    magnitude = 0,
    edge = 0,
    rise = 0,
    count = 0;
  for (const [kind, ms, times, mag, sites, limits] of refs.lunar) {
    const x = Astronomy.SearchLunarEclipse(new Date(at));
    const e = event("lunar", "eclipse", +x.peak.date);
    lunar(e, x);
    at = e.peak + 864000000;
    assert.equal(e.subtype, kind);
    magnitude = Math.max(magnitude, Math.abs(e.magnitude - mag));
    peak = Math.max(peak, Math.abs(e.peak - ms) / 1000);
    assert.equal(e.contacts.length, times.length);
    e.contacts.forEach(
      (c, i) => (contact = Math.max(contact, Math.abs(c.at - times[i]) / 1000)),
    );
    for (const [lon, lat, alt, hits] of sites ?? []) {
      const v = horizon("Moon", { lon, lat }, e.start, e.peak, e.end);
      assert.equal(
        v.status,
        hits.length ? "part" : alt >= 0 ? "visible" : "below",
      );
      assert.equal(v.altitude >= 0, alt >= 0);
      assert.equal(v.contacts.length, hits.length);
      hits.forEach((t, i) => {
        rise = Math.max(rise, Math.abs(t - v.contacts[i].at) / 1000);
        count++;
      });
    }
    for (const [lat, lon] of limits ?? []) {
      const m = moonFrame(ms);
      edge = Math.max(
        edge,
        Math.abs(
          Math.abs(((lon - m.lon + 900) % 360) - 180) - rowLimits(lat)(m),
        ),
      );
    }
  }
  assert.ok(
    +Astronomy.SearchLunarEclipse(new Date(at)).peak.date >=
      Date.UTC(2101, 0, 2),
  );
  console.log({ peak, contact, rise, edge, count, magnitude });
  assert.ok(magnitude < 0.01);
  assert.ok(
    peak <= 120 && contact <= 180 && edge <= 0.1 && rise <= 120 && count > 0,
  );
});
import { globalSolar, solarSite } from "../../src/domain/events-solar";
test("global solar catalog, noncentral and hybrid corrections", () => {
  let at = Date.UTC(1899, 11, 30),
    max = 0;
  for (const [kind, ms] of refs.solar) {
    const x = Astronomy.SearchGlobalSolarEclipse(new Date(at)),
      e = event("solar", "eclipse", +x.peak.date);
    globalSolar(x, e);
    at = e.peak + 864000000;
    // GSFC lists these borderline events as annular, Swiss as hybrid.
    const key = x.peak.date.toISOString().slice(0, 10);
    assert.equal(
      e.subtype,
      ["1927-01-03", "1948-05-09"].includes(key) ? "annular" : kind,
      key,
    );
    max = Math.max(max, Math.abs(e.peak - ms) / 1000);
  }
  assert.ok(
    +Astronomy.SearchGlobalSolarEclipse(new Date(at)).peak.date >=
      Date.UTC(2101, 0, 2),
  );
  console.log({ max });
  assert.ok(max < 120);
});
test("local solar geometry, sunrise/set, uncertain edge and below-horizon cases", () => {
  let maximum = 0,
    contact = 0,
    magnitude = 0;
  for (const [at, lon, lat, kind, peak, times, mag, cut] of refs.local) {
    const it = solarSite(at, { lon, lat });
    let step;
    do {
      step = it.next();
    } while (!step.done);
    const v = step.value;
    if (kind === "none") {
      assert.ok(["none", "below"].includes(v.status));
      continue;
    }
    if (lon === -21.94 && kind === "total") {
      assert.equal(v.status, "uncertain");
      continue;
    }
    assert.equal(v.kind, kind);
    assert.equal(v.status, cut ? "part" : "visible");
    const contacts = v.contacts.filter((c) => c.name.startsWith("C"));
    assert.equal(contacts.length, times.length);
    contacts.forEach(
      (c, i) => (contact = Math.max(contact, Math.abs(c.at - times[i]) / 1000)),
    );
    // Swiss reports the visible maximum clipped at sunrise for Boston.
    if (v.altitude >= 0) {
      maximum = Math.max(maximum, Math.abs(v.peak - peak) / 1000);
      magnitude = Math.max(magnitude, Math.abs(v.magnitude - mag));
    } else assert.ok(cut);
  }
  console.log({ maximum, contact, magnitude });
  assert.ok(maximum < 120 && contact < 180 && magnitude < 0.01);
});
