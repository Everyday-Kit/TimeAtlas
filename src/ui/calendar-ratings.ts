import { cachedObservation, observation } from "../services/observation";
import { ratingMatches, ratingPriority, recommendation } from "../domain/calendar-rating";
import type { Assessment } from "../domain/observation-rating";
import type { EventRow } from "../domain/events-model";
import type { Clock } from "../domain/types";
import { calendarRating } from "./observation-rating";
import { t } from "./dom";

export type RatingEntry = {
  row: EventRow;
  element: HTMLElement;
  score: HTMLElement;
  month: HTMLElement;
};
type Context = {
  body: HTMLElement;
  entries: RatingEntry[];
  empty: HTMLElement;
  status: HTMLElement;
  signal: AbortSignal;
  city: () => Clock;
  minimum: () => number;
  calendar: () => boolean;
};
export type CalendarRatings = ReturnType<typeof createCalendarRatings>;

// One city job at a time, using the same bounded cache and cancelable
// ephemeris slices as details. No map drawing or precise-device coordinates.
export function createCalendarRatings(c: Context) {
  const values = new Map<string, Assessment | Error>();
  let active: { id: string; stop: () => void } | undefined;
  let timer = 0;
  const site = (city: Clock) =>
    city.type === "city" ? { lat: city.lat, lon: city.lon } : undefined;
  function stop(keep?: string) {
    clearTimeout(timer);
    if (active && active.id !== keep) {
      active.stop();
      active = undefined;
    }
  }
  function reset() {
    stop();
    values.clear();
  }
  function apply() {
    if (!c.calendar() || c.signal.aborted) return;
    const visibleMonths = new Map<HTMLElement, number>();
    let count = 0, pending = 0;
    for (const entry of c.entries) {
      const value = values.get(entry.row.id);
      const show = ratingMatches(value, c.minimum());
      entry.element.hidden = !show;
      if (show) {
        count++;
        visibleMonths.set(entry.month, (visibleMonths.get(entry.month) ?? 0) + 1);
      }
      if (value === undefined) pending++;
    }
    for (const group of new Set(c.entries.map(e => e.month))) {
      const matches = visibleMonths.get(group) ?? 0;
      group.hidden = !matches;
      const label = group.querySelector(".event-group-count");
      if (label) label.textContent = String(matches);
    }
    c.empty.hidden = count !== 0;
    c.status.textContent = pending
      ? t("Calculating observing ratings…", "正在计算观测评分…")
      : "";
  }
  function schedule() {
    clearTimeout(timer);
    if (c.signal.aborted || !c.calendar() || active) return;
    timer = window.setTimeout(run, 0);
  }
  function run() {
    if (c.signal.aborted || !c.calendar() || active) return;
    const bounds = c.body.getBoundingClientRect();
    // Snapshot layout once per row, not during each sort comparison.
    const next = c.entries.filter(e => !values.has(e.row.id)).map(entry => {
      const r = entry.element.getBoundingClientRect();
      return { entry, visible: r.height > 0 && r.bottom > bounds.top && r.top < bounds.bottom };
    }).sort((a, b) =>
      ratingPriority(a.entry.row) - ratingPriority(b.entry.row) ||
      Number(b.visible) - Number(a.visible) ||
      a.entry.row.peak - b.entry.row.peak
    )[0]?.entry;
    if (!next) return;
    const task = { id: next.row.id, stop: () => {} };
    active = task;
    const city = c.city();
    task.stop = observation(next.row, site(city), city, false, result => {
      if (active !== task || c.signal.aborted) return;
      active = undefined;
      const value = result instanceof Error ? result : recommendation(result);
      values.set(task.id, value);
      const entry = c.entries.find(e => e.row.id === task.id);
      if (entry) calendarRating(entry.score, value);
      apply();
      schedule();
    });
  }
  function refresh() {
    if (c.signal.aborted || !c.calendar()) return;
    const city = c.city();
    for (const entry of c.entries) {
      const cached = cachedObservation(entry.row, site(city), city);
      if (cached) values.set(entry.row.id, recommendation(cached));
      calendarRating(entry.score, values.get(entry.row.id));
    }
    apply();
    schedule();
  }
  return { stop, reset, apply, refresh };
}
