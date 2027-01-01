import type { Site } from "./types";
import type { Circumstances, EventRow } from "./events-model";
import { horizon } from "./events-lunar";
// Five Millennium Catalog types include noncentral eclipses that miss the
// axis-intersection test. Keep the catalog's annular 1927 and 1948 cases.
const hybrids = [
  "1908-12-23",
  "1909-06-17",
  "1912-04-17",
  "1930-04-28",
  "1986-10-03",
  "1987-03-29",
  "2005-04-08",
  "2013-11-03",
  "2023-04-20",
  "2031-11-14",
  "2049-11-25",
  "2050-05-20",
  "2067-12-06",
];
const totals = ["1928-05-19", "1957-10-23", "1967-11-02", "2043-04-09"];
const annular = ["1950-03-18", "1957-04-30", "2014-04-29", "2043-10-03"];
export function globalSolar(
  x: ReturnType<typeof Astronomy.SearchGlobalSolarEclipse>,
  e: EventRow,
) {
  const key = x.peak.date.toISOString().slice(0, 10);
  e.subtype = hybrids.includes(key)
    ? "hybrid"
    : totals.includes(key)
      ? "total"
      : annular.includes(key)
        ? "annular"
        : x.kind;
  if (key === "2098-10-24") e.peak = Date.parse(key + "T10:32:51Z");
  if (e.subtype !== x.kind || e.peak !== +x.peak.date) e.source += " + GSFC";
}
// Topocentric disks, including below-horizon contacts. Do not search for
// the next *visible* eclipse, which can skip this lunation altogether.
export function* solarSite(
  global: number,
  site: Site,
): Generator<void, Circumstances> {
  const disks = solarDisks(site),
    rad = Math.PI / 180;
  let lo = global - 5 * 3600000,
    hi = global + 5 * 3600000;
  while (hi - lo > 250) {
    const d = (hi - lo) / 3;
    if (disks(lo + d).outer < disks(hi - d).outer) hi -= d;
    else lo += d;
    yield;
  }
  const peak = Math.round((lo + hi) / 2);
  const { outer, inner, sun, moon } = disks(peak);
  // Roughly a ten-kilometre margin in the fundamental plane.
  const margin = 0.0015 * rad;
  if (outer > margin) return { status: "none" };
  if (Math.abs(outer) < margin || Math.abs(inner) < margin)
    return { status: "uncertain" };
  function contact(key: "outer" | "inner", direction: number) {
    let a = peak,
      b = peak + direction * 5 * 3600000;
    if (disks(b)[key] < 0) throw RangeError("Unbracketed contact");
    while (Math.abs(a - b) > 250) {
      const m = Math.round((a + b) / 2);
      if (disks(m)[key] < 0) a = m;
      else b = m;
    }
    return a;
  }
  const start = contact("outer", -1);
  yield;
  const end = contact("outer", 1);
  yield;
  const v = horizon("Sun", site, start, peak, end);
  v.peak = peak;
  v.kind = inner >= 0 ? "partial" : moon > sun ? "total" : "annular";
  v.magnitude = inner < 0 ? moon / sun : -outer / (2 * sun);
  v.contacts!.push({ name: "C1", at: start }, { name: "C4", at: end });
  if (inner < 0) {
    const c2 = contact("inner", -1);
    yield;
    const c3 = contact("inner", 1);
    v.contacts!.push({ name: "C2", at: c2 }, { name: "C3", at: c3 });
    v.central = c3 - c2;
  }
  v.contacts!.sort((a, b) => a.at - b.at);
  return v;
}

// Share the same apparent radii and centre separation with per-sample ratings.
export function solarDisks(site: Site) {
  const o = new Astronomy.Observer(site.lat, site.lon, 0),
    rad = Math.PI / 180;
  return function disks(t: number) {
    const at = new Date(t);
    const a = Astronomy.Equator("Sun", at, o, true, true),
      b = Astronomy.Equator("Moon", at, o, true, true);
    const sun = Math.asin(695700 / (a.dist * 149597870.7)),
      moon = Math.asin(1737.4 / (b.dist * 149597870.7));
    const h =
      Math.sin(((a.dec - b.dec) * rad) / 2) ** 2 +
      Math.cos(a.dec * rad) *
        Math.cos(b.dec * rad) *
        Math.sin(((a.ra - b.ra) * 15 * rad) / 2) ** 2;
    const separation = 2 * Math.asin(Math.sqrt(h));
    return {
      outer: separation - sun - moon,
      inner: separation - Math.abs(moon - sun),
      sun,
      moon,
      separation,
    };
  };
}
