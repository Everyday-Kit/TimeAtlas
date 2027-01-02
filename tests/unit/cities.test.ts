import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cities } from "../../src/data/cities";
import { unpack, calendarSource } from "../../src/data/catalogue";
import { cityIndex } from "../../src/domain/city-search";
import { shareCode, clockId } from "../../src/data/share-codes";
import { encodeShare, decodeShare } from "../../src/domain/share-codec";
import { selectShareQr, shareQr } from "../../src/domain/share-qr";
import { local } from "../../src/domain/engine";
import { sunElevation } from "../../src/domain/astronomy";
import { initial } from "../../src/domain/duration";
import { serialize, parse } from "../../src/domain/itinerary";
const data = (key: string) =>
  JSON.parse(readFileSync("public/cities/" + key + ".json", "utf8"));
const cn = unpack("cn", data("cn")),
  pl = unpack("pl", data("pl")),
  india = unpack("in", data("in")),
  all = [...cities, ...cn, ...pl, ...india];
const byId = new Map(all.map((c) => [c.id, c])),
  has = (id: string) => byId.has(id);
const get = (code: string) => byId.get(clockId(code))!;
const url = "1.CAN.TH-SHA.PD-KRK-PL12.WI:thunxc:d1o";
test("complete registry, parent and art coverage, calendar exceptions", () => {
  assert.deepEqual([cn.length, pl.length, byId.size], [3176, 1036, 4330]);
  const art = data("regional"),
    codes = new Set();
  for (const c of all) {
    const code = shareCode(c.id);
    assert(!codes.has(code));
    codes.add(code);
    assert.equal(clockId(code.toLowerCase()), c.id);
    if (c.parent) assert.equal(byId.get(c.parent)?.iso, c.iso);
    if (c.bundle === "regional") assert(art[c.artId!].outline);
    if (c.id.startsWith("loc-")) assert(calendarSource.has(c.id));
  }
  const gz = cn.filter((c) => c.parent === "guangzhou");
  assert.equal(gz.length, 11);
  assert.equal(new Set(gz.map((c) => [c.lat, c.lon].join())).size, 11);
  assert(
    gz.every(
      (c) =>
        c.lat > 22.5 &&
        c.lat < 23.95 &&
        c.lon > 112.9 &&
        c.lon < 114.1 &&
        c.artId === "guangzhou",
    ),
  );
  assert.equal(get("CAN.TH").zh, "天河区");
  assert.equal(get("SHA.PD").zh, "浦东新区");
  assert.equal(calendarSource.get(get("CN2PD.JM").id), "taipei");
  assert.equal(get("CN42.SN").parent, undefined);
  assert.equal(new Set(pl.map((c) => c.iso)).size, 16);
  assert(
    pl.every(
      (c) =>
        !c.parent &&
        c.zone === "Europe/Warsaw" &&
        calendarSource.get(c.id) === "warsaw",
    ),
  );
  assert.equal(pl.filter((c) => c.artId?.startsWith("town-")).length, 14);
  assert.notEqual(
    sunElevation(get("CAN.TH"), { lat: 0, lon: 25 }),
    sunElevation(get("CAN"), { lat: 0, lon: 25 }),
  );
});
test("dotted shares use tagged fields, exact discovery and safe QR fallback", () => {
  const s = decodeShare(url, has);
  assert.equal(encodeShare(s), url);
  assert.equal(s.instant, Date.UTC(2027, 0, 4, 8));
  assert.equal(s.duration, 60);
  assert.deepEqual(decodeShare(url.toLowerCase(), has), s);
  const ids = [s.home, ...s.others];
  for (const [ms, expected] of [
    [s.instant!, [16, 16, 9, 9]],
    [Date.UTC(2027, 6, 4, 8), [16, 16, 10, 10]],
  ] as const) {
    for (const h of [0, 1])
      assert.deepEqual(
        ids.map((id) => local(ms + 3600000 * h, byId.get(id)!, true).hour),
        expected.map((n) => n + h),
      );
  }
  assert.equal(local(Date.UTC(2027, 0, 4, 20), get("CAN.TH"), true).day, 5);
  assert.equal(local(Date.UTC(2027, 0, 4, 20), get("PL12.WI"), true).day, 4);
  const root = "https://everyday-kit.github.io/TimeAtlas/";
  assert.equal(
    selectShareQr(root, root + "?s=" + url, s).url,
    root + "?s=" + url,
  );
  for (const bad of [
    "CAN.T",
    "CAN.TH-",
    "CAN..TH",
    "CAN.TH-CAN.th",
    "CAN.ZZ",
    "CAN.TH:tx:dz:f9",
    "PL-12.WI",
    "CAN.TH--CAN",
    "CAN.TH:thunxc:d1o:n!",
  ])
    assert.throws(() => decodeShare("1." + bad, has));
  const long =
    "1." +
    cn
      .slice(0, 501)
      .map((c) => shareCode(c.id))
      .join("-");
  assert.equal(encodeShare(decodeShare(long, has)), long);
  assert.throws(() => shareQr(root + "?s=" + long), RangeError);
  assert.throws(() => decodeShare(long + "-KRK", has));
  for (const zh of [true, false]) {
    const draft = initial(get("CAN.TH"), s.instant!, false);
    draft.blocks[0] = ids.map((id, i) => ({
      ...draft.blocks[0]![0]!,
      id: i,
      city: id,
      time: i ? "" : draft.blocks[0]![0]!.time,
      ...(i ? { plus: 60 } : {}),
    }));
    const text = serialize(draft, byId, zh);
    assert.deepEqual(
      parse(text, byId, zh).draft.blocks[0]!.map((p) => p.city),
      ids,
    );
  }
});
test("location ranking and combined searches do not mutate the catalogue", () => {
  const before = all.map((c) => c.id);
  const index = cityIndex(all, byId, false, "", "shanghai", []);
  assert.equal(index("")[0]?.id, "shanghai");
  for (const q of ["天河", "Tianhe", "can.th", "广州天河", "Guangzhou Tianhe"])
    assert.equal(index(q)[0]?.id, get("CAN.TH").id, q);
  for (const [q, en] of [
    ["Lodz", "Łódź"],
    ["Wroclaw", "Wrocław"],
    ["Krakow", "Kraków"],
    ["Warszawa", "Warsaw"],
    ["Cracow", "Kraków"],
  ])
    assert.equal(index(q!)[0]?.en, en);
  assert(index("PL12").length >= 63);
  assert(index("广东").length > 120);
  assert.equal(
    cityIndex(all, byId, true, "krakow", "shanghai", [])("")[0]?.id,
    "krakow",
  );
  assert.equal(
    cityIndex(all, byId, true, "krakow", "shanghai", ["warsaw"])("")[0]?.id,
    "warsaw",
  );
  assert.deepEqual(
    all.map((c) => c.id),
    before,
  );
  const times = [];
  for (let i = 0; i < 60; i++) {
    const start = performance.now();
    index(["广", "Tianhe", "PL12", "广东", "lo", "a"][i % 6]!);
    times.push(performance.now() - start);
  }
  console.log("warm p95 ms", times.sort((a, b) => a - b)[56]);
});

test("six curated Indian clocks have independent IDs, local points and accurate calendar routing", () => {
  assert.deepEqual(india.map(c => shareCode(c.id)), ["INPNQ","INHYD","INBLR","INMAA","INCCU","INGGN"]);
  assert.equal(new Set(india.map(c => [c.lat,c.lon].join())).size,6);
  for (const c of india) {
    assert.equal(c.zone,"Asia/Kolkata");
    assert.equal(c.standard,330);
    assert.equal(c.bundle,"regional");
    assert(c.landmarkZh && c.artId?.startsWith("in-"));
    assert.equal(calendarSource.get(c.id),c.iso==="IN-MH"?"mumbai":c.id);
    for (const month of [0,6])
      assert.equal(local(Date.UTC(2027,month,4,8),c,true).hour,13);
  }
  const s="1.INPNQ-INHYD-INBLR-INMAA-INCCU-INGGN";
  assert.equal(encodeShare(decodeShare(s,has)),s);
  const index=cityIndex(all,byId,false,"","shanghai",[]);
  for (const [query,code] of [["Bangalore","INBLR"],["Madras","INMAA"],["Calcutta","INCCU"],["Gurgaon","INGGN"]])
    assert.equal(index(query!)[0]?.id,get(code!).id);
});
