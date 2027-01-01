import { MIN } from "./engine";
import { sample, type Sample } from "./observation-sky";
import { spans, type Plan } from "./observation-window";
import type { Site, UTCMillis } from "./types";
import { clampTime } from "../services/time-controller";

// UTC milliseconds and geometric topocentric degrees. Null is a gap, never
// a zero. Keep the device site in the owning dialog closure, out of caches.
export type Series = {
  basis: "device" | "city" | "global";
  source: string;
  precision: Plan["event"]["precision"];
  start: UTCMillis;
  end: UTCMillis;
  above: ReturnType<typeof spans>;
  points: (Sample | null)[];
  at: (ms: UTCMillis) => Sample | null;
};
export function* series(
  plan: Plan,
  site: Site | undefined,
  device: boolean,
): Generator<void, Series | null> {
  const e = plan.event;
  if (e.type === "season" || e.subtype === "newMoon")
    return {
      basis: "global",
      source: e.source,
      precision: e.precision,
      start: e.peak - 720 * MIN,
      end: e.peak + 720 * MIN,
      points: [],
      above: [],
      at: () => null,
    };
  if (!site) return null;
  const above = e.local ? spans(e) : [];
  const contacts = [...(e.contacts ?? []), ...(e.local?.contacts ?? [])].map(
    (c) => c.at,
  );
  const center = e.type === "meteor" ? (plan.best?.point.at ?? e.peak) : e.peak;
  const pad = (e.local ? 60 : 720) * MIN;
  const start = clampTime(
    Math.min(e.peak, center, plan.best?.start ?? center, ...contacts) - pad,
  );
  const end = clampTime(
    Math.max(e.peak, center, plan.best?.end ?? center, ...contacts) + pad,
  );
  const at = (ms: number) => {
    if (ms < start || ms > end || !Number.isFinite(ms)) return null;
    try {
      const s = sample(e, site, ms);
      return [
        s.sun,
        s.altitude,
        s.azimuth,
        s.second?.altitude ?? 0,
        s.second?.azimuth ?? 0,
      ].every(Number.isFinite)
        ? s
        : null;
    } catch {
      return null;
    }
  };
  const points: (Sample | null)[] = [];
  const n = Math.min(480, Math.ceil((end - start) / ((e.local ? 2 : 5) * MIN)));
  for (let i = 0; i <= n; i++) {
    points.push(at(Math.round(start + ((end - start) * i) / n)));
    yield;
  }
  return {
    basis: device ? "device" : "city",
    source: e.source,
    precision: e.precision,
    start,
    end,
    above,
    points,
    at,
  };
}
