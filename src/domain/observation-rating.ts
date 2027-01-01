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
  | "data"
  | "none"
  | "outside"
  | "tiny"
  | "partial"
  | "penumbra"
  | "brief"
  | "twilight"
  | "sun"
  | "aid"
  | "mercury"
  | "wide"
  | "moonlight"
  | "dayMoon"
  | "bright"
  | "nearSun"
  | "evening"
  | "morning";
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
  const eclipse = e.type === "solar" || e.type === "lunar";
  if (eclipse) {
    const state = e.local?.status;
    if (!state || state === "unsupported") return result("unknown", "data");
    if (state === "uncertain") return result("unknown", "edge");
    if (state === "none") return result("hidden", "none", 0);
    if (state === "below") return result("hidden", "below", 0);
    if (!s.shadow) return result("hidden", "outside", 0);
    if (!Number.isFinite(s.shadow.magnitude)) return result("unknown", "data");
  }
  if (
    e.type === "conjunction" &&
    ![s.second?.altitude, s.second?.azimuth, s.solarGap, s.angle].every(
      Number.isFinite,
    )
  )
    return result("unknown", "data");
  if (
    e.type === "meteor" &&
    (!Number.isFinite(s.moon) || !Number.isFinite(s.light))
  )
    return result("unknown", "data");
  if (
    e.type === "elongation" &&
    (!Number.isFinite(s.angle) || e.east === undefined)
  )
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
  if (eclipse) {
    const m = s.shadow!.magnitude!;
    if (s.shadow!.kind === "penumbral") cap(m < 0.3 ? 0 : 1, "penumbra");
    else if (m < 0.1) cap(m < 0.02 ? 0 : 1, "tiny");
    else if (s.shadow!.kind === "partial")
      cap(m < 0.3 ? 2 : m < 0.6 ? 3 : 4, "partial");
    if (minutes !== undefined && minutes < 15)
      cap(minutes < 5 ? 1 : 2, "brief");
  } else if (e.type === "phase") {
    if (s.sun > 0) cap(2, "dayMoon");
    else if (s.sun > -6) cap(4, "twilight");
  } else if (e.type === "meteor") {
    if (s.sun > -12) cap(0, "bright");
    else if (s.sun > -18) cap(3, "twilight");
    if (s.moon! > 0 && s.light! >= 0.25)
      cap(s.light! >= 0.65 && s.moon! >= 15 ? 2 : 4, "moonlight");
  } else {
    if (s.sun > -4) cap(0, "sun");
    else if (s.sun > -6) cap(2, "twilight");
    else if (s.sun > -12) cap(4, "twilight");
    if (e.type === "opposition") {
      if (["Neptune", "Uranus"].includes(e.subtype))
        cap(s.sun > -12 ? 1 : 3, "aid");
      if (minutes !== undefined && minutes < 120)
        cap(minutes < 30 ? 2 : 4, "brief");
    }
    if (e.type === "elongation") {
      reasons.push(e.east ? "evening" : "morning");
      if (e.subtype === "Mercury") cap(s.sun > -6 || h < 8 ? 1 : 4, "mercury");
      if (s.angle! < 18) cap(2, "nearSun");
    }
    if (e.type === "conjunction") {
      if (s.solarGap! < 15) cap(0, "nearSun");
      if (s.angle! > 1) cap(s.angle! > 3 ? 1 : 4, "wide");
    }
  }
  if (!reasons.length) reasons.push("clear");
  return {
    status: stars < 2 ? "poor" : "visible",
    stars,
    reasons,
    sample: s,
    minutes,
  };
}
