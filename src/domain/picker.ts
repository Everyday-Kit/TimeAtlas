import * as E from "./engine";
import { dateKey } from "./planner";
import type { CalendarDate, Zone } from "./types";

export type Projection = {
  wall: (at: number) => string;
  choices: (wall: string) => number[];
  offset: (at: number) => number;
};
export function projection(city: Zone, dst: boolean): Projection {
  return {
    wall: (at) => E.inputValue(E.local(at, city, dst)),
    choices: (wall) => {
      const p = E.parseInput(wall);
      return p ? E.fromWall(p, city, dst) : [];
    },
    offset: (at) => E.effective(at, city, dst),
  };
}
export type Source =
  | {
      mode: "date";
      value: string;
      today: () => string;
      min?: string;
      max?: string;
    }
  | { mode: "time"; value: string; now: () => string }
  | {
      mode: "datetime";
      value: string;
      at?: number;
      zone: Projection;
      min?: string;
      max?: string;
      now?: () => number;
    };
export type Selection =
  | { mode: "date"; date: string }
  | { mode: "time"; time: string }
  | { mode: "datetime"; at: number };
export const increments = (mode: Source["mode"]) =>
  mode === "date"
    ? ([-12, -6, -1, 1, 6, 12] as const)
    : ([-60, -30, -15, 15, 30, 60] as const);
export const pad = (n: number) => String(n).padStart(2, "0");
export const minuteFloor = (ms: number) => Math.floor(ms / E.MIN) * E.MIN;
export function timeStep(time: string, delta: number) {
  const n =
    (+time.slice(0, 2) * 60 + +time.slice(3) + (delta % 1440) + 1440) % 1440;
  return pad(Math.floor(n / 60)) + ":" + pad(n % 60);
}
export const civilDate = (key: string): CalendarDate => ({
  year: +key.slice(0, 4),
  month: +key.slice(5, 7),
  day: +key.slice(8, 10),
});
function days(year: number, month: number) {
  if (month === 2)
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}
export function addMonths(key: string, delta: number) {
  const p = civilDate(key),
    index = p.month - 1 + delta,
    year = p.year + Math.floor(index / 12),
    month = (((index % 12) + 12) % 12) + 1;
  return dateKey({ year, month, day: Math.min(p.day, days(year, month)) });
}
// Pure calendar arithmetic. The host's timezone cannot skip a date in this grid.
export function grid(month: string) {
  const first = month + "-01",
    prev = addMonths(first, -1),
    next = addMonths(first, 1);
  const { year, month: m } = civilDate(first),
    y = year - 1;
  const before =
    y * 365 + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400);
  let start = before; // 1 January 1 was a Monday
  for (let i = 1; i < m; i++) start += days(year, i);
  const prevDays = days(civilDate(prev).year, civilDate(prev).month),
    count = days(year, m);
  return Array.from({ length: 42 }, (_, i) => {
    const d = 1 + i - (start % 7);
    return d < 1
      ? prev.slice(0, 8) + pad(prevDays + d)
      : d > count
        ? next.slice(0, 8) + pad(d - count)
        : first.slice(0, 8) + pad(d);
  });
}
export function bounds(s: Source) {
  return {
    min: (s.mode !== "time" && s.min) || "1900-01-01",
    max: (s.mode !== "time" && s.max) || "2100-12-31",
  };
}
export function validDay(day: string, s: Source) {
  const { min, max } = bounds(s),
    p = civilDate(day);
  return (
    /^\d{4}-\d\d-\d\d$/.test(day) &&
    day >= min &&
    day <= max &&
    p.month >= 1 &&
    p.month <= 12 &&
    p.day > 0 &&
    p.day <= days(p.year, p.month)
  );
}
export function current(s: Source): Selection {
  switch (s.mode) {
    case "date":
      return { mode: s.mode, date: s.today() };
    case "time":
      return { mode: s.mode, time: s.now() };
    case "datetime":
      return { mode: s.mode, at: minuteFloor(s.now?.() ?? Date.now()) };
  }
}
export function step(
  s: Source,
  v: Selection,
  delta: number,
): Selection | undefined {
  if (v.mode === "time") return { mode: v.mode, time: timeStep(v.time, delta) };
  if (v.mode === "date") {
    const date = addMonths(v.date, delta);
    if (validDay(date, s)) return { mode: v.mode, date };
  } else if (s.mode === "datetime") {
    const at = v.at + delta * E.MIN;
    if (validDay(s.zone.wall(at).slice(0, 10), s)) return { mode: v.mode, at };
  }
}
export function resolveWall(zone: Projection, wall: string, prior?: number) {
  const choices = zone.choices(wall);
  const at =
    choices.length === 1
      ? choices[0]
      : prior !== undefined && choices.includes(prior)
        ? prior
        : undefined;
  if (choices.length) return { at, choices, gap: false };
  // Project through both offsets around the gap (also handles non-hour transitions).
  const p = E.parseInput(wall);
  if (p) {
    const nominal = E.utc(p);
    for (const side of [-1, 1]) {
      const alt = nominal - zone.offset(nominal + side * 2 * E.DAY) * E.MIN;
      const local = zone.wall(alt);
      if (
        local !== wall &&
        zone.choices(local).includes(alt) &&
        !choices.includes(alt)
      )
        choices.push(alt);
    }
  }
  return { at: undefined, choices: choices.sort((a, b) => a - b), gap: true };
}
