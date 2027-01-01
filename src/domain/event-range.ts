import { local, utc } from "./engine";
import type { Zone } from "./types";
import type { EventRow } from "./events-model";

export type EventRange = "all" | "next3" | "upcoming";

// Calendar-relative months in the selected clock's civil time. Clamp the
// day at month end instead of overflowing into the following month.
export function eventRange(mode: EventRange, year: number, reference: number, city: Zone) {
  const start = local(reference, city, true);
  const target = new Date(Date.UTC(start.year, start.month - 1 + 3, 1));
  const endYear = target.getUTCFullYear(), endMonth = target.getUTCMonth() + 1;
  const day = Math.min(start.day, new Date(Date.UTC(endYear, endMonth, 0)).getUTCDate());
  const end = utc({ ...start, year: endYear, month: endMonth, day });
  const first = mode === "next3" ? start.year : year;
  const last = mode === "next3" ? endYear : year;
  const years = Array.from(
    { length: Math.max(0, Math.min(2100, last) - Math.max(1900, first) + 1) },
    (_, i) => Math.max(1900, first) + i,
  );
  const startDay = utc({ year: start.year, month: start.month, day: start.day });
  return {
    years,
    truncated: first < 1900 || last > 2100,
    includes(e: EventRow) {
      const wall = local(e.peak, city, true);
      if (!years.includes(wall.year)) return false;
      // A typical meteor date is not an actual peak instant. Compare civil
      // dates rather than excluding it after its nominal observing sample.
      const typicalDay = utc({ year: wall.year, month: wall.month, day: wall.day });
      const future = e.precision === "day" ? typicalDay >= startDay : e.peak >= reference;
      if (mode === "all") return true;
      if (!future) return false;
      // The end is exclusive in civil time; a repeated DST wall time is
      // consistently compared by its displayed civil value.
      return mode === "upcoming" || (e.precision === "day" ? typicalDay : utc(wall)) < end;
    },
  };
}
