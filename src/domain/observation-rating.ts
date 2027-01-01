import type { EventRow } from "./events-model";
import type { Sample } from "./observation-sky";

export type Status = "visible" | "poor" | "hidden" | "unknown" | "na";
export type Reason =
  | "season"
  | "new"
  | "missing"
  | "edge"
  | "below"
  | "low"
  | "clear"
  | "limited"
  | "data";
export type Assessment = {
  status: Status;
  stars?: number;
  reasons: Reason[];
  sample?: Sample;
  minutes?: number;
};

// A zero is evidence against observing. Missing evidence must never be converted to zero.
// Caps are intentionally conjunctive: a high target cannot compensate for an unsafe sky.
export function assess(e: EventRow, s?: Sample, minutes?: number): Assessment {
  const result = (
    status: Status,
    reason: Reason,
    stars?: number,
  ): Assessment => ({ status, stars, reasons: [reason], sample: s, minutes });
  if (e.type === "season") return result("na", "season");
  if (e.type === "phase" && e.subtype === "newMoon") return result("na", "new");
  if (!s) return result("unknown", "missing");
  if (![s.at, s.altitude, s.sun, s.azimuth].every(Number.isFinite))
    return result("unknown", "data");
  const h = Math.min(s.altitude, s.second?.altitude ?? 90);
  if (h < -0.5) return result("hidden", "below", 0);
  if (h <= 0.5) return result("unknown", "edge");
  const reasons: Reason[] = [];
  let stars = 5;
  function cap(limit: number, reason: Reason) {
    stars = Math.min(stars, limit);
    reasons.push(reason);
  }
  if (h < 10) cap(h < 5 ? 1 : 2, "low");
  else if (h < 35) cap(h < 20 ? 3 : 4, "limited");
  if (!reasons.length) reasons.push("clear");
  return {
    status: stars < 2 ? "poor" : "visible",
    stars,
    reasons,
    sample: s,
    minutes,
  };
}
