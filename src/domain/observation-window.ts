import { local, MIN } from "./engine";
import type { EventRow } from "./events-model";
import { showers } from "./events-planets";
import { sample, type Sample } from "./observation-sky";
import { assess, type Assessment } from "./observation-rating";
import type { Site, Zone } from "./types";

type Interval = { start: number; end: number };
type Candidate = Interval & { score: Assessment; point: Sample };
export type Plan = {
  event: EventRow;
  instant: Assessment;
  best?: Candidate;
  visibleMinutes?: number;
  searched: boolean;
};

// Contact and horizon times are solved independently by the calendar.
// Split at *every* crossing, including the rare two-crossing polar case.
export function spans(e: EventRow): Interval[] {
  if (e.type !== "solar" && e.type !== "lunar") {
    const hours =
      e.type === "phase"
        ? 18
        : e.type === "opposition"
          ? 48
          : e.type === "conjunction"
            ? 24
            : 36;
    return [
      { start: e.peak - hours * 60 * MIN, end: e.peak + hours * 60 * MIN },
    ];
  }
  const v = e.local;
  if (!v || !["part", "visible"].includes(v.status)) return [];
  const contacts = v.contacts ?? [];
  let start =
    e.type === "solar" ? contacts.find((c) => c.name === "C1")?.at : e.start;
  const end =
    e.type === "solar" ? contacts.find((c) => c.name === "C4")?.at : e.end;
  if (start === undefined || end === undefined) return [];
  const crossings = contacts.filter(
    (c) => c.name === "rise" || c.name === "set",
  );
  let up = crossings[0]?.name !== "rise";
  const result: Interval[] = [];
  for (const c of crossings) {
    if (up) result.push({ start, end: c.at });
    start = c.at;
    up = c.name === "rise";
  }
  if (up) result.push({ start, end });
  return result;
}

function inRange(e: EventRow, at: number, zone: Zone) {
  const d = local(at, zone, true);
  if (d.year < 1900 || d.year > 2100) return false;
  if (e.type !== "meteor") return true;
  const [, , sm, sd, em, ed] = showers[e.subtype as keyof typeof showers];
  const date = d.month * 100 + d.day,
    from = sm * 100 + sd,
    to = em * 100 + ed;
  return from <= to ? date >= from && date <= to : date >= from || date <= to;
}

// Search elapsed UTC time. Never add a civil day or assume a unique local hour.
// Yield after each ephemeris evaluation so modal cleanup can abandon even refinement.
export function* plan(
  e: EventRow,
  site: Site | undefined,
  zone: Zone,
): Generator<void, Plan> {
  const applicable = e.type !== "season" && e.subtype !== "newMoon";
  const ranges = site && applicable ? spans(e) : [];
  const visibleMinutes =
    e.local && ["visible", "part", "below"].includes(e.local.status)
      ? ranges.reduce((n, r) => n + (r.end - r.start) / MIN, 0)
      : undefined;
  const sky = site && applicable ? sample(e, site, e.peak) : undefined;
  const output: Plan = {
    event: e,
    instant: assess(e, sky, visibleMinutes),
    visibleMinutes,
    searched: ranges.length > 0,
  };
  if (!site || !ranges.length) return output;
  const observer = site;
  const step = (e.local ? 2 : e.type === "opposition" ? 10 : 5) * MIN;
  const center = e.local?.peak ?? e.peak;
  const test = (at: number) => {
    if (!inRange(e, at, zone)) return;
    const s = sample(e, observer, at);
    const stars = assess(e, s, visibleMinutes).stars ?? 0;
    if (stars < 2) return;
    // Prefer a dark Moon view. Check solar motion instead of clock hours
    // for western (dawn) and eastern (dusk) elongations.
    if (e.type === "phase" && s.sun > 0) return;
    if (e.type === "elongation") {
      const rising = sample(e, observer, at + MIN).sun > s.sun;
      if (rising === e.east) return;
    }
    return { s, stars };
  };
  function* edge(inside: number, outside: number) {
    while (Math.abs(inside - outside) > MIN) {
      const mid = Math.round((inside + outside) / 2);
      if (test(mid)) inside = mid;
      else outside = mid;
      yield;
    }
    return inside;
  }
  for (const { start, end } of ranges) {
    let previous = start,
      first = start,
      last = start;
    let pick: ReturnType<typeof test>;
    const times = new Set<number>([end]);
    if (center > start && center < end) times.add(center);
    for (let at = start; at < end; at += step) times.add(at);
    const merit = (x: Sample) =>
      e.local
        ? -Math.abs(x.at - center)
        : Math.min(x.altitude, x.second?.altitude ?? 90);
    for (const at of [...times].sort((a, b) => a - b)) {
      const point = test(at);
      yield;
      if (point) {
        if (!pick) first = yield* edge(at, previous);
        last = at;
        if (
          !pick ||
          point.stars > pick.stars ||
          (point.stars === pick.stars && merit(point.s) > merit(pick.s))
        )
          pick = point;
      }
      if (pick && (!point || at === end)) {
        const until = yield* edge(last, at);
        const duration = (until - first) / MIN;
        const score = assess(e, pick.s, duration);
        if (e.type === "opposition" && first <= e.peak && until >= e.peak)
          output.instant = assess(e, sky, duration);
        const best = output.best;
        if (
          duration >= (e.local ? 5 : 10) &&
          (score.stars ?? 0) >= 2 &&
          (!best ||
            score.stars! > best.score.stars! ||
            (score.stars === best.score.stars &&
              Math.abs(pick.s.at - center) < Math.abs(best.point.at - center)))
        ) {
          output.best = { start: first, end: until, score, point: pick.s };
        }
        pick = undefined;
      }
      previous = at;
    }
  }
  return output;
}
