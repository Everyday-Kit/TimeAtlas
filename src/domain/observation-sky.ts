import { solarDisks } from "./events-solar";
import { magnitude } from "./events-lunar";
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
  function angle(a: string, b: string) {
    return Astronomy.AngleBetween(
      Astronomy.GeoVector(a, time, true),
      Astronomy.GeoVector(b, time, true),
    );
  }
  function shadow() {
    if (e.type === "solar") {
      const { outer, inner, sun, moon } = solarDisks(site)(at);
      if (outer >= 0) return;
      return {
        kind: inner >= 0 ? "partial" : moon > sun ? "total" : "annular",
        magnitude: inner >= 0 ? -outer / (2 * sun) : moon / sun,
      };
    }
    if (e.type !== "lunar" || !e.contacts) return;
    // The contact table (including GSFC grazing corrections) takes precedence
    // over the approximate shadow cone when choosing a phase.
    const between = (a: string, b: string) =>
      at >= (e.contacts!.find((c) => c.name === a)?.at ?? Infinity) &&
      at <= (e.contacts!.find((c) => c.name === b)?.at ?? -Infinity);
    if (!between("P1", "P4")) return;
    const kind = between("U2", "U3")
      ? "total"
      : between("U1", "U4")
        ? "partial"
        : "penumbral";
    const value =
      at === e.peak ? e.magnitude : magnitude(time, kind === "penumbral");
    return { kind, magnitude: value };
  }
  return {
    at,
    shadow: shadow(),
    angle:
      e.type === "elongation"
        ? angle(e.subtype, "Sun")
        : e.type === "conjunction"
          ? angle("Venus", "Jupiter")
          : undefined,
    solarGap:
      e.type === "conjunction"
        ? Math.min(angle("Venus", "Sun"), angle("Jupiter", "Sun"))
        : undefined,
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
