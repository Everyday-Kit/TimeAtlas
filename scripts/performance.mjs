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
    // Keep normal launches at or below the last pre-expansion production build.
    bytes <= 191761 && gzip <= 72940,
    `Entry JS grew to ${bytes} bytes (${gzip} gzip)`,
  );
  // Retain the original limit for the application; budget the ODbL database independently.
  const geometry = read("zones.bin", true);
  assert.ok(
    geometry.length <= 330000 && gzipSync(geometry).length <= 305000,
    "Geometry budget",
  );
  // Keep the app and geography budgets. Meter the offline IANA table separately.
  const dataFile = files.find(
    (path) => path.startsWith("assets/tzdb-") && path.endsWith(".js"),
  );
  assert.ok(
    dataFile && !entry.includes(dataFile.slice(7)) && !html.includes(dataFile),
  );
  const data = read(dataFile, true),
    dataGzip = gzipSync(data).length;
  assert.ok(
    data.length <= 28000 && dataGzip <= 12000,
    "Offline civil rules budget",
  );
  // Allow bounded offline feature-growth headroom; keep startup and independent data limits.
  // Chinese region names are a separately bounded, deferred CLDR data asset.
  const localeFile = files.find((p) => /^assets\/zone-names-.*\.js$/.test(p));
  assert.ok(
    localeFile &&
      !entry.includes(localeFile.slice(7)) &&
      !html.includes(localeFile),
  );
  const locale = [read(localeFile, true), read("zone-names-LICENSE.txt", true)];
  const localeBytes = locale.reduce((n, b) => n + b.length, 0);
  const localeGzip = locale.reduce((n, b) => n + gzipSync(b).length, 0);
  assert.ok(
    localeBytes <= 19000 && localeGzip <= 11000,
    "Region translation budget",
  );
  const holidays = files.filter((p) => p.startsWith("holidays/"));
  const holidayBytes = holidays.reduce((n, p) => n + read(p, true).length, 0);
  const holidayGzip = holidays.reduce(
    (n, p) => n + gzipSync(read(p, true)).length,
    0,
  );
  assert.ok(
    holidays.includes("holidays/index.json") &&
      holidayBytes <= 600000 &&
      holidayGzip <= 150000,
    "Holiday data budget",
  );
  console.log(
    "Holidays",
    holidayBytes,
    holidayGzip,
    "geometry",
    geometry.length,
    gzipSync(geometry).length,
    "civil",
    data.length,
    dataGzip,
    "names",
    localeBytes,
    localeGzip,
  );
  // Bound the deferred event panel, worker/fallback and map independently.
  // Preserve the baseline ceilings on all other assets and the initial load.
  const eventFiles = files.filter((p) =>
    /^assets\/events-[\w-]+\.(js|css)$/.test(p),
  );
  const eventRaw = eventFiles.reduce((sum, p) => sum + read(p, true).length, 0);
  const eventGzip = eventFiles.reduce(
    (sum, p) => sum + gzipSync(read(p, true)).length,
    0,
  );
  console.log("Deferred astronomy raw/gzip", eventRaw, eventGzip);
  assert.ok(
    eventRaw <= 52000 &&
      eventGzip <= 22000 &&
      eventFiles.every((p) => !html.includes(p)),
    "Deferred astronomy budget",
  );
  // The educational feature is independently deferred, not a way to relax
  // the calendar/worker/map budget. Bound both the new chunk and its import.
  const educationFiles = files.filter((p) =>
    /^assets\/event-education-content-[\w-]+\.js$/.test(p),
  );
  assert.equal(
    educationFiles.length,
    1,
    "Expected one deferred education chunk",
  );
  const educationFile = educationFiles[0];
  const educationRaw = read(educationFile, true).length;
  const educationGzip = gzipSync(read(educationFile, true)).length;
  console.log("Deferred education raw/gzip", educationRaw, educationGzip);
  assert.ok(
    educationRaw <= 22000 &&
      educationGzip <= 11000 &&
      !html.includes(educationFile) &&
      !entry.includes(educationFile.slice(7)),
    "Deferred education budget",
  );
  // Shared observation and rating controller, loaded after calendar paint or on
  // entering details. Keep both existing ceilings and the versioned lazy edge.
  const observation = files.filter((p) =>
    /^assets\/observation-[\w-]+\.js$/.test(p),
  );
  assert.equal(observation.length, 1);
  const obsFile = observation[0],
    obs = read(obsFile, true),
    obsGzip = gzipSync(obs).length;
  console.log("Deferred observation raw/gzip", obs.length, obsGzip);
  assert.ok(
    obs.length <= 24000 &&
      obsGzip <= 12000 &&
      !html.includes(obsFile) &&
      !entry.includes(obsFile.slice(7)),
    "Observation budget",
  );
  // Calendar presentation is separately lazy and shares the combined budget.
  // User-approved 2 kB gzip allowance for type grouping (measured 34,156 bytes).
  // Raw, startup, individual module and other offline limits remain unchanged.
  const layoutFiles = files.filter((p) => /^assets\/calendar-layout-[\w-]+\.js$/.test(p));
  assert.equal(layoutFiles.length, 1);
  const layoutFile = layoutFiles[0];
  const layout = read(layoutFile, true), layoutGzip = gzipSync(layout).length;
  console.log("Calendar layout raw/gzip", layout.length, layoutGzip);
  assert.ok(
    !html.includes(layoutFile) && !entry.includes(layoutFile.slice(7)) &&
      eventRaw + obs.length + layout.length <= 76000 &&
      eventGzip + obsGzip + layoutGzip <= 36000,
    "Combined deferred calendar and observation budget",
  );
  // The expanded gazetteer and regional paths are independently metered,
  // offline resources. All app JS, CSS and core artwork stay in the old gate.
  const cities=files.filter(p=>p.startsWith("cities/"));
  const cityBytes=cities.reduce((n,p)=>n+read(p,true).length,0);
  const cityGzip=cities.reduce((n,p)=>n+gzipSync(read(p,true)).length,0);
  assert.deepEqual(cities.sort(),["cities/NOTICE.txt","cities/cn.json","cities/in.json","cities/pl.json","cities/regional.json"]);
  assert(cityBytes<=320000 && cityGzip<=120000 && cities.every(p=>!html.includes(p)),"Deferred city resource budget");
  console.log("Deferred city data and illustrations raw/gzip",cityBytes,cityGzip);
  const appBytes =
    total - cityBytes -
    obs.length -
    layout.length -
    eventRaw -
    educationRaw -
    geometry.length -
    data.length -
    localeBytes -
    holidayBytes;
  // User-approved 100 kB raw application growth allowance; geography,
  // compressed transfer, startup and independently metered data limits stay unchanged.
  assert.ok(
    appBytes <= 1200000 &&
      total - cityBytes -
        obs.length -
        layout.length -
        eventRaw -
        educationRaw -
        data.length -
        localeBytes -
        holidayBytes <=
        1530000,
    `Offline package grew to ${total} bytes (application: ${appBytes}, geography: ${geometry.length}, civil rules: ${data.length})`,
  );
  const compressed = files.reduce(
    (sum, path) => sum + gzipSync(read(path, true)).length,
    0,
  );
  assert.ok(
    compressed - cityGzip -
      obsGzip -
      dataGzip -
      localeGzip -
      holidayGzip -
      eventGzip -
      layoutGzip -
      educationGzip <=
      840000,
    "Full offline gzip budget",
  );
  const deferred = (name) => {
    const chunk = files.find(
      (f) =>
        f.startsWith("assets/" + name + "-") &&
        f.endsWith(".js") &&
        !(name === "events" && /^assets\/events-(worker|map|path)-/.test(f)),
    );
    assert.ok(chunk && !html.includes(chunk), name + " should load on demand");
    return chunk;
  };
  for (const [name, source] of [
    ["daylight", entry],
    ["events", entry],
    ["observation", read(deferred("events"))],
    ["calendar-layout", read(deferred("events"))],
    ["event-view", read(deferred("observation"))],
    ["event-education-content", read(deferred("events"))],
    ["qr-codec", entry],
    ["tools", entry],
    ["share-export", read(deferred("tools"))],
    ["share-qr", read(deferred("tools"))],
    ["qr-image", read(deferred("tools"))],
    ["sky-dialog", entry],
    ["card-back", entry],
    ["backup", entry],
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
  assert.ok(
    files.includes("coast.bin") && entry.includes("coast.bin?v=" + version),
  );
  console.log("Total gzip", compressed);
  console.log(
    "Entry JS",
    bytes,
    "bytes,",
    gzip,
    "gzip. All optional chunks deferred.",
  );
}
