import { artwork, artFor } from "./city-art.mjs";
import { indiaPack } from "./india-cities.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { checkArtwork } from "./check-art.mjs";
const packs = [];
const read = (name) => readFileSync("data/cities/" + name, "utf8");
const regions = JSON.parse(read("regions.json"));
const old = [
  ...readFileSync("src/data/share-codes.ts", "utf8").matchAll(
    /\["([\w-]+)", "([A-Z]+)", (\d+)\]/g,
  ),
];
const reserved = new Map(old.map(([, id, code]) => [code, id]));
const unique = new Set(),
  sources = new Set();
const ledger = JSON.parse(read("lock.json"));
const digest = (s) => createHash("sha256").update(s).digest("hex");
assert.equal(old.length, 138);
assert.equal(digest(JSON.stringify(old.map((x) => x.slice(1)))), ledger.core);
assert.equal(new Set(regions.map((r) => r[0])).size, 47);
mkdirSync("public/cities", { recursive: true });
writeFileSync("public/cities/NOTICE.txt", read("NOTICE.txt"));
for (const key of ["cn", "pl"]) {
  const cn = key === "cn",
    country = key.toUpperCase(),
    areas = regions.filter(([iso]) => iso.startsWith(country + "-"));
  const data = read(key + ".tsv")
    .trim()
    .split("\n")
    .map((line) => line.split("\t"));
  const hash = (cols) =>
    digest(
      data
        .map((row) => cols.map((c) => row[c]).join("|"))
        .sort()
        .join("\n"),
    );
  // Never generate IDs from a sorted list. Review snapshot and assignment deltas independently.
  assert.equal(hash([0, 1]), ledger[key].codes);
  assert.equal(hash([0, 2, 3, 4, cn ? 5 : 6, 11]), ledger[key].inventory);
  const roots = new Map(
    data.filter((row) => !row[1].includes(".")).map((row) => [row[1], row[2]]),
  );
  const pointKeys = new Set();
  const kinds = [...new Set(data.map((r) => r[4]))];
  const rows = data.map(
    ([id, code, iso, parent, kind, zh, en, lat, lon, src, alias = "", adm]) => {
      assert.match(id, cn ? /^\d{6}$/ : /^\d{7}$/);
      assert(
        !sources.has(id) &&
          !unique.has(code) &&
          !ledger.tombstones.includes(code),
        code,
      );
      unique.add(code);
      sources.add(id);
      const area = areas.findIndex((a) => a[0] === iso);
      assert(area >= 0 && en && (!cn || zh) && src, code);
      assert(parent === "" || roots.get(parent) === iso, code);
      if (src === "legacy") assert(reserved.has(code));
      else {
        assert(!reserved.has(code));
        // Namespaces and subdivision IDs have independent lifetimes.
        assert.match(
          code,
          cn
            ? /^(?:CN[A-Z0-9]{3}|(?:[A-Z]{3}|CN[A-Z0-9]{2,3})\.[A-Z0-9]{2})$/
            : /^PL\d{2}\.[A-Z0-9]{2}$/,
        );
      }
      if (!cn) assert(!parent && adm.slice(0, 2) === iso.slice(3));
      assert(
        cn
          ? +lat >= 9 && +lat <= 54 && +lon >= 73 && +lon <= 136
          : +lat >= 49 && +lat <= 55 && +lon >= 14 && +lon <= 24.2,
        code,
      );
      // A prefecture can legitimately share its seat with a county.
      if (!["prefecture", "municipality"].includes(kind)) {
        const point = lat + "," + lon;
        assert(!pointKeys.has(point), "Duplicate locality point " + id);
        pointKeys.add(point);
      }
      const row = [
        code,
        area,
        parent,
        kinds.indexOf(kind),
        zh,
        en,
        Math.round(+lat * 1e4),
        Math.round(+lon * 1e4),
      ];
      if (alias || id === "350527") row.push(alias);
      if (id === "350527") row.push("taipei");
      return row;
    },
  );
  const art = Object.fromEntries(areas.map(([iso]) => [iso, artFor(iso, "")]));
  for (const row of rows) {
    const [id, subject] = artFor(areas[row[1]][0], row[5]);
    assert(id);
    if (id.startsWith("town-")) art[row[0]] = [id, subject];
  }
  const pack = { areas, kinds, rows, art };
  packs.push(pack);
  writeFileSync("public/cities/" + key + ".json", JSON.stringify(pack));
  console.log(country, rows.length, "records,", areas.length, "regions");
}
const india = indiaPack(artwork, reserved, unique, ledger.tombstones);
packs.push(india);
writeFileSync("public/cities/in.json", JSON.stringify(india));
checkArtwork(artwork, packs, reserved);
writeFileSync("public/cities/regional.json", JSON.stringify(artwork));
