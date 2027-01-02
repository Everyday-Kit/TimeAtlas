import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { checkArtwork, checkPath } from "../../scripts/check-art.mjs";
import { aliases, reuse } from "../../scripts/city-art.mjs";
import { compose } from "../../scripts/art-motif.mjs";

const sha = (s) => createHash("sha256").update(s).digest("hex");
const json = (file) => JSON.parse(readFileSync(file));
const base = json("tests/fixtures/artwork-baseline.json");
const art = json("public/cities/regional.json");
const packs = ["cn", "pl", "in"].map((k) => json("public/cities/" + k + ".json"));

test("regional work preserves every existing skyline, star and city assignment", () => {
  const core = Object.assign(
    {},
    ...readdirSync("public/art").map((name) => json("public/art/" + name)),
  );
  assert.equal(Object.keys(core).length, 112);
  for (const [id, item] of Object.entries(core)) {
    assert(item.maskPath.trim());
    assert.equal(sha(JSON.stringify(item)), base.core[id], id);
  }
  for (const k of ["cn", "pl"])
    assert.equal(
      sha(readFileSync("public/cities/" + k + ".json")),
      base.bindings[k],
    );
  assert.equal(Object.keys(art).length, 60);
  assert.equal(Object.keys(base.visible).length, 54);
  for (const [id, { maskPath, ...drawing }] of Object.entries(art)) {
    if (id.startsWith("in-")) {
      assert(drawing.path.startsWith("M8 85H352"), id);
    } else assert.equal(sha(JSON.stringify(drawing)), base.visible[id], id);
    assert(maskPath.trim());
  }
  for (const field of ["path", "maskPath"])
    assert.equal(
      new Set(Object.values(art).map((item) => item[field])).size,
      53,
    );
  assert.equal(Object.keys(aliases).length, 7);
});

test("relative moves, implicit lines, close, curves, both arc sweeps and nonzero unions", () => {
  assert.throws(() => compose({ path: "M1 1h3v3Z" }));
  checkPath("m1 1 8 0 0 8-8 0zm2 2h5v4h-5z", true);
  checkPath("M45 86Q75-29 119 86Q164-60 215 86Z", true);
  checkPath("M80 40a20 10 0 1 1 1 0M60 70A20 10 0 0 0 100 70");
  assert.deepEqual(
    compose(
      { path: "M1 2", maskPath: "M1 2h2v3Z" },
      { lineOnly: true, path: "M2 3", detailPath: "M3 4" },
    ),
    { path: "M1 2M2 3", maskPath: "M1 2h2v3Z", detailPath: "M3 4" },
  );
  for (const d of [
    undefined,
    "",
    " ",
    "L0 4",
    "M0 0L",
    "M1 1h1v2",
    "M0 0Z",
    "M0 0h8Z",
    "M1 2v5h5Z",
    "M1 1H361V3Z",
    "M4 4l-6 0v3Z",
    "M0 1Q5-8 10 1Z",
    "M2 2a9 4 0 0 1 18 0Z",
    "M2 2a9 4 0 1 1 1 0Z",
    "M3 4A10 8 0 2 1 13 4Z",
    "M2 3hNaNv3Z",
    "M2 3hInfinityv4Z",
    "M1 1h" + "9".repeat(400) + "v3Z",
    "M1 1h5.1.3v3Z",
    "M1 1h4v3Z 9",
    "M1 1h4v3M1 2h4v3Z",
    "M1 1h4v5Z M3 4h0Z",
  ])
    assert.throws(() => checkPath(d, true), undefined, String(d));
});

test("reject missing or substituted masks, alias drift and stale references", () => {
  const validate = (a, p = packs) =>
    checkArtwork(a, p, new Set(Object.values(reuse)));
  validate(art);
  for (const maskPath of ["", undefined, "M1 1h2v2Z"]) {
    assert.throws(() =>
      validate({ ...art, "PL-02": { ...art["PL-02"], maskPath } }),
    );
  }
  const broken = structuredClone(packs);
  broken[0].art["CN-TJ"][0] = "does-not-exist";
  assert.throws(() => validate(art, broken), /Unknown artwork/);
});
