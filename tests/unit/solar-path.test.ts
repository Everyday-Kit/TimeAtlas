import test from "node:test";
import assert from "node:assert/strict";
import { bessel } from "../../src/domain/bessel";
import paths from "../fixtures/solar-path.json";
import partial from "../fixtures/partial.json";
import catalog from "../../src/data/bessel.json";
import eclipses from "../fixtures/eclipses.json";
test("the advertised map interval is complete and has no unverified entries", () => {
  const dates = eclipses.solar
    .map(([, ms]) => new Date(Number(ms)).toISOString().slice(0, 10))
    .filter((date) => date >= "2023" && date < "2029");
  assert.equal(dates.length, 12);
  assert.deepEqual(Object.keys(catalog).sort(), dates);
  assert.deepEqual(Object.keys(partial).sort(), dates);
  for (const [kind, ms] of eclipses.solar) {
    const key = new Date(Number(ms)).toISOString().slice(0, 10);
    if (dates.includes(key)) assert.equal(key in paths, kind !== "partial");
  }
});
const cos = (lat: number) => Math.cos((lat * Math.PI) / 180);
function root(f: (x: number) => number, limit = 10) {
  let a = -limit,
    b = limit;
  assert.notEqual(f(a) > 0, f(b) > 0);
  for (let n = 0; n < 18; n++) {
    const x = (a + b) / 2;
    if (f(x) > 0 === f(a) > 0) a = x;
    else b = x;
  }
  return Math.abs((a + b) / 2);
}
test("published GSFC path limits and axis, including polar and hybrid segments", () => {
  let axisError = 0,
    edgeError = 0;
  for (const [key, points] of Object.entries(paths)) {
    const { axis, observer, t0, dt } = bessel(key)!;
    const phases = new Set();
    for (const [minute, y1, x1, y2, x2, lat, lon] of points) {
      const pt = axis(minute / 60 + dt / 3600 - t0)!;
      phases.add(pt.annular);
      const diff =
        Math.hypot(
          pt.lat - lat,
          cos(lat) * (((pt.lon - lon + 900) % 360) - 180),
        ) * 111.32;
      axisError = Math.max(axisError, diff);
      for (const [x, y] of [
        [x1, y1],
        [x2, y2],
      ]) {
        const measure = (la: number, lo: number) => {
          const m = observer({ lat: la, lon: lo })!;
          return m.dist - Math.abs(m.inner);
        };
        const a = measure(y + 0.0001, x) - measure(y - 0.0001, x),
          b = (measure(y, x + 0.0001) - measure(y, x - 0.0001)) / cos(y);
        const norm = Math.hypot(a, b) * 111.32;
        const err = root(
          (k) => measure(y + (k * a) / norm, x + (k * b) / norm / cos(y)),
          0.5,
        );
        edgeError = Math.max(edgeError, err);
      }
    }
    assert.equal(phases.size, key === "2023-04-20" ? 2 : 1);
  }
  console.log({ axisError, edgeError });
  assert.ok(axisError < 5 && edgeError < 10);
});
test("independent partial limits, geometric sunrise and sunset clipping", () => {
  for (const [key, points] of Object.entries(partial)) {
    const { observer } = bessel(key)!;
    let worst = 0;
    for (const [lon, lat, before] of points) {
      const score = (x: number, y: number) => {
        const m = observer({
          lon: lon + x / 111.32 / cos(lat),
          lat: lat + y / 111.32,
        });
        return m ? m.dist - m.outer : 1;
      };
      const f = (k: number) => score(0, k);
      const a = score(1, 0) - score(-1, 0),
        b = f(1) - f(-1),
        norm = Math.hypot(a, b);
      const distance = root((k) => score((k * a) / norm, (k * b) / norm), 70);
      assert.equal(f(-100) > 0, before);
      worst = Math.max(worst, distance);
      assert.ok(distance < 10);
    }
    console.log(key, worst);
  }
});
