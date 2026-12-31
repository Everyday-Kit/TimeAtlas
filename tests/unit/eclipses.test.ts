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
    edge = 0,
    rise = 0,
    count = 0;
  for (const [kind, ms, times, sites, limits] of refs.lunar) {
    const x = Astronomy.SearchLunarEclipse(new Date(at));
    const e = event("lunar", "eclipse", +x.peak.date);
    lunar(e, x);
    at = e.peak + 864000000;
    assert.equal(e.subtype, kind);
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
  console.log({ peak, contact, rise, edge, count });
  assert.ok(
    peak <= 120 && contact <= 180 && edge <= 0.1 && rise <= 120 && count > 0,
  );
});
