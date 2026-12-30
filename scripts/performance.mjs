import { version } from "./version.mjs";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";

// Deterministic gates. Browser wall times are reported separately.
export function checkPerformance(html, files, read, total) {
  const startup = [
    ...html.matchAll(
      /<(?:script|link)\b[^>]*(?:src|href)="\.\/([^"?]+\.js)\?/g,
    ),
  ].map((match) => match[1]);
  assert.equal(startup.length, 1, "Expected a single startup JS file");
  const entry = read(startup[0]);
  const bytes = Buffer.byteLength(entry),
    gzip = gzipSync(entry).length;
  assert.ok(
    bytes <= 210000 && gzip <= 82000,
    `Entry JS grew to ${bytes} bytes (${gzip} gzip)`,
  );
  // Retain the original limit for the application; budget the ODbL database independently.
  const geometry = read("zones.bin", true);
  assert.ok(
    geometry.length <= 330000 && gzipSync(geometry).length <= 305000,
    "Geometry budget",
  );
  assert.ok(
    total - geometry.length <= 1000000 && total <= 1330000,
    `Offline package grew to ${total} bytes`,
  );
  const compressed = files.reduce(
    (sum, path) => sum + gzipSync(read(path, true)).length,
    0,
  );
  assert.ok(compressed <= 780000, "Full offline gzip budget");
  const deferred = (name) => {
    const chunk = files.find(
      (f) => f.startsWith("assets/" + name + "-") && f.endsWith(".js"),
    );
    assert.ok(chunk && !html.includes(chunk), name + " should load on demand");
    return chunk;
  };
  for (const [name, source] of [
    ["daylight", entry],
    ["share-export", entry],
    ["sky-dialog", entry],
    ["annual-chart", read(deferred("sky-dialog"))],
    ["zone-layer", read(deferred("daylight"))],
  ]) {
    const chunk = deferred(name);
    assert.ok(
      source.includes('import("./' + chunk.slice(7) + "?v="),
      name + " needs a versioned dynamic import",
    );
  }
  assert.ok(
    !/zones\.bin|annual-worker-|annual-chart-|zone-layer-|new Worker\(/.test(
      entry,
    ),
    "Heavy work leaked into entry",
  );
  assert.ok(!html.includes("modulepreload"));
  const annual = read(deferred("annual-chart"));
  assert.ok(
    annual.includes(deferred("annual-worker").slice(7)) &&
      annual.includes('+"?v=' + version + '"'),
  );
  assert.ok(read(deferred("zone-layer")).includes("zones.bin?v=" + version));
  assert.ok(read(deferred("daylight")).includes("zones.bin?v=" + version));
  console.log("Total gzip", compressed);
  console.log(
    "Entry JS",
    bytes,
    "bytes,",
    gzip,
    "gzip. All optional chunks deferred.",
  );
}
