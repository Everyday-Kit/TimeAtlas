import type { Site } from "./types";
import { event, type EventRow } from "./events-model";
const day = 86400000;
export function* planets(rows: EventRow[], from: number, until: number) {
  const A = Astronomy;
  for (const body of ["Mars", "Jupiter", "Saturn", "Uranus", "Neptune"]) {
    for (let t = from - day; t < until; ) {
      const guess = +A.SearchRelativeLongitude(body, 0, new Date(t)).date;
      let lo = guess - day,
        hi = guess + day;
      while (hi - lo > 1000) {
        const mid = Math.round((hi + lo) / 2);
        if (A.PairLongitude(body, "Sun", new Date(mid)) > 180) lo = mid;
        else hi = mid;
      }
      if (lo >= from && lo < until) rows.push(event("opposition", body, lo));
      t = guess + 100 * day;
      yield;
    }
  }
  for (const body of ["Mercury", "Venus"]) {
    for (let t = from; t < until; ) {
      const x = A.SearchMaxElongation(body, new Date(t)),
        peak = +x.time.date;
      if (peak >= until) break;
      const e = event("elongation", body, peak);
      e.east = x.visibility === "evening";
      e.angle = x.elongation;
      rows.push(e);
      t = peak + 10 * day;
      yield;
    }
  }
  const angle = (ms: number) =>
    A.AngleBetween(
      A.GeoVector("Venus", new Date(ms), true),
      A.GeoVector("Jupiter", new Date(ms), true),
    );
  let previous = Infinity,
    last = Infinity;
  for (let t = from - 4 * day; t <= until + 4 * day; t += 2 * day) {
    const value = angle(t);
    if (last < 6 && previous >= last && last < value) {
      let lo = t - 4 * day,
        hi = t;
      while (hi - lo > 5000) {
        const d = (hi - lo) / 3;
        if (angle(lo + d) < angle(hi - d)) hi -= d;
        else lo += d;
      }
      const peak = Math.round((lo + hi) / 2);
      if (peak >= from && peak < until && angle(peak) <= 3) {
        const e = event("conjunction", "Venus-Jupiter", peak);
        e.angle = angle(peak);
        rows.push(e);
      }
    }
    previous = last;
    last = value;
    yield;
  }
}
// Typical windows and peak radiants from IMO 2027 Table 5.
export const showers = {
  QUA: [1, 4, 12, 28, 1, 12, 230, 49],
  PER: [8, 13, 7, 17, 8, 24, 48, 58],
  GEM: [12, 14, 12, 4, 12, 20, 112, 33],
} as const;
export function skyContext(site: Site, ms: number) {
  const time = new Date(ms),
    o = new Astronomy.Observer(site.lat, site.lon, 0);
  const altitude = (body: string) => {
    const eq = Astronomy.Equator(body, time, o, true, true);
    return Astronomy.Horizon(time, o, eq.ra, eq.dec).altitude;
  };
  return {
    altitude,
    radiant: (ra: number, dec: number) =>
      Astronomy.Horizon(time, o, ra / 15, dec).altitude,
  };
}
