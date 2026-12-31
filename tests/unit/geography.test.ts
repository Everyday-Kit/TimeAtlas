import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { decode } from "../../src/domain/zone-geometry";
import { Viewport } from "../../src/domain/projection";
import { zoneOffsets } from "../../src/domain/zone-offsets";
import { cities } from "../../src/data/cities";
const g = decode(readFileSync("public/zones.bin"));
test("land-only full IANA dataset, ring counts, islands, enclaves, coast and Navajo boundary", () => {
  assert.equal(g.names.length, 419);
  assert.equal(g.regions.length, 1217);
  assert.equal(
    g.regions.reduce((n, r) => n + r.rings.length - 1, 0),
    306,
  );
  for (const c of cities) assert.ok(g.hit(c).includes(c.zone), c.id);
  for (const [lon, lat, zone] of [
    [28.8, -29.5, "Africa/Maseru"],
    [-111.1, 35.8, "America/Denver"],
    [-111.5, 35.1, "America/Phoenix"],
    [-176.56, -43.95, "Pacific/Chatham"],
    [179.99, -16.8, "Pacific/Fiji"],
    [-179.95, -16.8, "Pacific/Fiji"],
    [7.42, 43.73, "Europe/Monaco"],
    [12.4534, 41.9033, "Europe/Vatican"],
  ] as const)
    assert.deepEqual(g.hit({ lat, lon }), [zone]);
  assert.deepEqual(g.hit({ lon: 0, lat: 0 }), []);
});
test("fractional offsets, DST in either direction and unsupported zones", () => {
  const { update, offsets } = zoneOffsets([
    "Asia/Kolkata",
    "Asia/Kathmandu",
    "Pacific/Chatham",
    "America/New_York",
    "Not/AZone",
  ]);
  update(Date.UTC(2026, 6, 1));
  assert.deepEqual([...offsets.values()], [330, 345, 765, -240]);
  const a = Date.UTC(2026, 2, 8, 7);
  for (const t of [a - 60000, a, a - 60000]) {
    update(t);
    assert.equal(offsets.get("America/New_York"), t === a ? -240 : -300);
  }
});
test("viewport wraps either side of 180 degrees and inverts markers", () => {
  const v = new Viewport();
  v.move(0.5, 0.1, 8);
  for (const lon of [-179.9, 179.9]) {
    const p = v.locate({ lon, lat: -18 });
    assert.ok(Math.abs(p.x - 0.5) < 0.01);
    assert.ok(Math.abs(v.at(p.x, p.y).lon - lon) < 0.00001);
  }
});

test("offline coast preserves the Caspian hole, small islands, date line and south pole", () => {
  const coast = decode(readFileSync("public/coast.bin"));
  assert.equal(coast.regions.length, 1412);
  assert.deepEqual(coast.hit({ lon: 51, lat: 42 }), []);
  for (const [lon, lat] of [
    [6.62, 0.25],
    [8.7, 3.5],
    [-179.99, 68.5],
    [179.99, 68.5],
    [0, -89.99],
  ] as const)
    assert.deepEqual(coast.hit({ lon, lat }), ["land"]);
});

test("normalized viewport keeps the anchor, clamp, coverage and density independent", () => {
  const v = new Viewport();
  assert.equal(v.resize(0, 0, 3), false);
  assert.equal(v.resize(814, 407, 2), true);
  assert.equal(v.ratio, 2);
  const anchor = { x: 0.91, y: 0.67 },
    before = v.at(anchor.x, anchor.y);
  v.gesture(anchor, anchor, 3.125);
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9);
  near(v.locate(before).x, anchor.x);
  near(v.locate(before).y, anchor.y);
  const target = { x: 0.4, y: 0.72 };
  v.gesture(anchor, target, 20);
  assert.equal(v.zoom, 8);
  near(v.locate(before).x, target.x);
  near(v.locate(before).y, target.y);
  const center = v.at(0.5, 0.5);
  v.resize(390, 195, 3);
  assert.deepEqual(v.at(0.5, 0.5), center);
  near(v.bounds.right - v.bounds.left, 1 / 8);
  near(v.bounds.bottom - v.bounds.top, 1 / 8);
  v.move(0, -1);
  near(v.bounds.top, 0);
  v.move(0, 1);
  near(v.bounds.bottom, 1);
  const rev = v.revision;
  v.move(0, 1, 9);
  assert.equal(v.revision, rev);
  v.resize(1800, 900, 4, 600000);
  assert.ok(v.pixelsX * v.pixelsY <= 600000);
  const pixels = v.pixelsX;
  v.reset();
  assert.equal(v.pixelsX, pixels);
  assert.deepEqual(v.at(0.5, 0.5), { lon: 0, lat: 0 });
});
