import type { Site } from "./types";
import { model } from "./astronomy";
export const revision = model + "/events-1";
export type Category = "season";
export type Contact = { name: string; at: number };
export type Circumstances = {
  status: "visible" | "part" | "below" | "none" | "uncertain" | "unsupported";
  peak?: number;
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
    precision: "minute",
  };
}
export function* calculate({ year }: Job): Generator<void, EventRow[]> {
  if (!Number.isInteger(year) || year < 1900 || year > 2100)
    throw RangeError("year");
  const rows: EventRow[] = [];
  for (const [key, time] of Object.entries(Astronomy.Seasons(year))) {
    rows.push(event("season", key, +time.date));
    yield;
  }
  return rows.sort((a, b) => a.peak - b.peak);
}
