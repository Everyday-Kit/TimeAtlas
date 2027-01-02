import { dayBounds, scheduleRuns } from "./meeting";
import { MIN } from "./engine";
import { nextListedHoliday } from "./listed-holiday";
import { dateKey, hasPoint, solar, type ObserverInput } from "./astronomy";
import type { Schedule } from "./calendar";
import type { Bounds, Zone } from "./types";

// Astronomical intervals follow the physical zone even when the user disables
// DST. Intersect every touched date with the displayed half-open interval.
// An empty list is polar night. Null means no scientifically supported result.
export function daylightIn(bounds: Bounds, point: ObserverInput) {
  if (!globalThis.Astronomy || !hasPoint(point)) return null;
  const intervals: [number, number][] = [];
  try {
    let at = bounds.start;
    while (at < bounds.end) {
      const day = solar(dateKey(at, point.zone), point);
      if (day.end <= at) return null;
      for (const [start, end] of day.intervals) {
        const from = Math.max(at, start),
          to = Math.min(end, bounds.end);
        if (from < to) intervals.push([from, to]);
      }
      at = day.end;
    }
    return intervals;
  } catch {
    return null;
  }
}

export function lightMinutes(
  intervals: ReturnType<typeof daylightIn>,
  at: number,
) {
  return intervals?.reduce(
    (n, [start, end]) => n + Math.max(0, end - Math.max(start, at)) / MIN,
    0,
  );
}

export function overviewDay(
  date: string,
  city: Zone,
  dst: boolean,
  pr: Schedule,
  point: ObserverInput,
) {
  let bounds: Bounds | null;
  try {
    bounds = dayBounds(date, city, dst);
  } catch {
    // A selected instant at the supported limit can project into an
    // unsupported local year. Never substitute a synthetic 24-hour span.
    bounds = null;
  }
  const intervals = bounds && daylightIn(bounds, point);
  return {
    bounds,
    intervals,
    total: bounds ? lightMinutes(intervals, bounds.start) : undefined,
    runs: bounds ? scheduleRuns(bounds.start, bounds.end, city, pr, dst) : [],
    holiday: bounds ? nextListedHoliday(date, pr) : undefined,
  };
}
