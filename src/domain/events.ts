import { planets } from "./events-planets";
import { globalSolar, solarSite } from "./events-solar";
import { lunar } from "./events-lunar";
import type { Site } from "./types";
import { model } from "./astronomy";
export const revision = model + "/events-1";
export type Category =
  | "season"
  | "phase"
  | "lunar"
  | "solar"
  | "elongation"
  | "opposition"
  | "conjunction"
  | "meteor";
export type Contact = { name: string; at: number };
export type Circumstances = {
  status: "visible" | "part" | "below" | "none" | "uncertain" | "unsupported";
  peak?: number;
  kind?: string;
  central?: number;
  magnitude?: number;
  altitude?: number;
  contacts?: Contact[];
};
export type EventRow = {
  id: string;
  type: Category;
  subtype: string;
  peak: number;
  source: string;
  coverage: string;
  precision: "minute" | "day" | "hour";
  start?: number;
  end?: number;
  contacts?: Contact[];
  magnitude?: number;
  angle?: number;
  east?: boolean;
  distance?: number;
  local?: Circumstances;
};
export type Job = { year: number; site?: Site };
export function event(type: Category, subtype: string, peak: number): EventRow {
  return {
    id: [type, subtype, Math.round(peak / 60000)].join("/"),
    type,
    subtype,
    peak,
    source: revision,
    coverage: "1900–2100",
    precision: ["opposition", "elongation", "conjunction"].includes(type)
      ? "hour"
      : "minute",
  };
}
export function* calculate({ year, site }: Job): Generator<void, EventRow[]> {
  if (!Number.isInteger(year) || year < 1900 || year > 2100)
    throw RangeError("year");
  const rows: EventRow[] = [];
  for (const [key, time] of Object.entries(Astronomy.Seasons(year))) {
    rows.push(event("season", key, +time.date));
    yield;
  }
  const from = Date.UTC(year, 0, 0),
    until = Date.UTC(year + 1, 0, 2);
  for (
    let q = Astronomy.SearchMoonQuarter(new Date(from));
    +q.time.date < until;
    q = Astronomy.NextMoonQuarter(q)
  ) {
    const e = event(
      "phase",
      ["newMoon", "firstQuarter", "fullMoon", "lastQuarter"][q.quarter]!,
      +q.time.date,
    );
    if (q.quarter === 2) {
      const { x, y, z } = Astronomy.GeoMoon(q.time);
      e.distance = Math.hypot(x, y, z) * 149597870.7;
    }
    rows.push(e);
    yield;
  }
  for (let at = from - 86400000; at < until; ) {
    const x = Astronomy.SearchLunarEclipse(new Date(at)),
      peak = +x.peak.date;
    if (peak >= until) break;
    if (peak >= from) {
      const e = event("lunar", "eclipse", peak);
      lunar(e, x, site);
      rows.push(e);
    }
    at = peak + 86400000 * 10;
    yield;
  }
  for (let at = from - 86400000; at < until; ) {
    const x = Astronomy.SearchGlobalSolarEclipse(new Date(at)),
      peak = +x.peak.date;
    if (peak >= until) break;
    if (peak >= from) {
      const e = event("solar", "eclipse", peak);
      globalSolar(x, e);
      e.local = site
        ? yield* solarSite(e.peak, site)
        : { status: "unsupported" };
      rows.push(e);
    }
    at = peak + 86400000 * 10;
    yield;
  }
  yield* planets(rows, from, until);
  return rows.sort((a, b) => a.peak - b.peak);
}

export const supermoon = (e: EventRow) =>
  e.subtype === "fullMoon" && (e.distance ?? Infinity) <= 360000;
export const upcoming = (rows: EventRow[], at: number) =>
  rows.find((e) => e.peak >= at);
