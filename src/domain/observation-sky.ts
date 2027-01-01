import type { EventRow } from "./events-model";
import { showers } from "./events-planets";
import type { Site } from "./types";

export function sample(e: EventRow, site: Site, at: number) {
  const time = new Date(at),
    o = new Astronomy.Observer(site.lat, site.lon, 0);
  function point(body: string) {
    const eq = Astronomy.Equator(body, time, o, true, true);
    return Astronomy.Horizon(time, o, eq.ra, eq.dec);
  }
  const sun = point("Sun");
  function target() {
    if (e.type === "meteor") {
      const [, , , , , , ra, dec] = showers[e.subtype as keyof typeof showers];
      return Astronomy.Horizon(time, o, ra / 15, dec);
    }
    if (e.type === "solar") return sun;
    if (e.type === "phase" || e.type === "lunar") return point("Moon");
    return point(e.type === "conjunction" ? "Venus" : e.subtype);
  }
  return {
    at,
    ...target(),
    sun: sun.altitude,
    second: e.type === "conjunction" ? point("Jupiter") : undefined,
    moon: e.type === "meteor" ? point("Moon").altitude : undefined,
    light:
      e.type === "meteor"
        ? Astronomy.Illumination("Moon", time).phase_fraction
        : undefined,
  };
}
export type Sample = ReturnType<typeof sample>;
