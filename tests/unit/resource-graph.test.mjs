import test from "node:test";
import assert from "node:assert/strict";
import { verifyGraph } from "../../scripts/resource-graph.mjs";

const html = '<script src="./assets/main.js?v=1"></script>';
const css = 'new URL("card-back-a.css?v=1",import.meta.url).href';
const fixture = {
  "main.js": 'import "./shared.js?v=1";import("./lazy.js?v=1")',
  "shared.js": 'export * from "./main.js?v=1"',
  "lazy.js": 'import "./shared.js?v=1";import("./card-back-a.js?v=1")',
  "card-back-a.js": css,
  "card-back-a.css": "",
};
function check(files) {
  verifyGraph(
    html,
    Object.keys(files).map((f) => "assets/" + f),
    (f) => files[f.slice(7)],
    "1",
  );
}
test("entry CSS, nested CSS, shared cycles and workers", () => {
  check({
    ...fixture,
    "main.js":
      fixture["main.js"] +
      ";" +
      css.replace("card-back-a", "tool") +
      ';const w=""+new URL("worker.js",import.meta.url).href;new Worker(w+"?v=1")',
    "tool.css": "",
    "worker.js": "",
  });
});
for (const [name, change] of Object.entries({
  missing: { "card-back-a.js": css.replace("card-back-a", "missing") },
  stale: { "card-back-a.js": css.replace("v=1", "v=0") },
  unversioned: { "card-back-a.js": css.replace("?v=1", "") },
  orphan: { "other.js": css },
  string: { "card-back-a.js": JSON.stringify(css) },
  broken: { "lazy.js": 'import("./absent.js?v=1")' },
  unresolved: { "lazy.js": "import(variable)" },
  eager: { "main.js": fixture["main.js"] + ';import "./card-back-a.js?v=1"' },
  worker: { "lazy.js": 'new Worker(w+"?v=0")' },
}))
  test("reject " + name, () =>
    assert.throws(
      () => check({ ...fixture, ...change }),
      assert.AssertionError,
    ),
  );
