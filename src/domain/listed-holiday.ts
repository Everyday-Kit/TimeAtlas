import {
  firstCalendarYear,
  projectedJanuary,
  resolveDay,
  type Schedule,
} from "./calendar";

// Next recorded day off, not the next weekend. Use the same eligibility and
// evidence rules as the calendar, including personal overrides.
export function nextListedHoliday(selected: string, pr: Schedule) {
  const keys = new Set(
    (pr.calendar?.entries ?? [])
      .filter((e) => e.type === "off" && e.end >= selected)
      .map((e) => (e.start < selected ? selected : e.start)),
  );
  if (
    projectedJanuary(pr.data) !== undefined &&
    pr.calendar?.holidays !== false
  ) {
    const from = +selected.slice(0, 4) + (selected.endsWith("-01-01") ? 0 : 1);
    for (let n = from; n < firstCalendarYear; n++) {
      const key = String(n).padStart(4, "0") + "-01-01";
      if (resolveDay(key, pr).forced === "off") {
        keys.add(key);
        break;
      }
    }
  }
  for (const year of Object.values(pr.data?.years ?? {}))
    for (const key of Object.keys(year.days))
      if (key >= selected) keys.add(key);
  for (const key of [...keys].sort()) {
    const day = resolveDay(key, pr);
    if (day.forced === "off") return { key, day };
  }
}
