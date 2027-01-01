import { phase } from "./astronomy";
import { solarDisks } from "./events-solar";
import { shadowCone } from "./events-lunar";
import type { EventRow } from "./events-model";
import type { Site } from "./types";
const rad = Math.PI / 180;
// Topocentric true equator of date. The bearing is eastward from celestial
// north at the first object, independent of horizontal compass azimuth.
export function pair(first: string, second: string, site: Site, at: number) {
  const o = new Astronomy.Observer(site.lat, site.lon, 0);
  const eq = (body: string) =>
    Astronomy.Equator(body, new Date(at), o, true, true);
  const a = eq(first),
    b = eq(second),
    d = (b.ra - a.ra) * 15 * rad,
    u = a.dec * rad,
    v = b.dec * rad;
  const east = Math.cos(v) * Math.sin(d);
  const north =
    Math.cos(u) * Math.sin(v) - Math.sin(u) * Math.cos(v) * Math.cos(d);
  const dot =
    Math.sin(u) * Math.sin(v) + Math.cos(u) * Math.cos(v) * Math.cos(d);
  return {
    angle: Math.atan2(Math.hypot(east, north), dot) / rad,
    bearing: Math.atan2(east, north),
  };
}
export function moonSize(at: number) {
  const v = Astronomy.GeoMoon(new Date(at));
  const km = Math.hypot(v.x, v.y, v.z) * 149597870.7;
  const diameter = (d: number) => (120 * Math.asin(1737.4 / d)) / rad;
  const reference = diameter(384400),
    minutes = diameter(km);
  return { ...phase(at), km, reference, minutes, ratio: minutes / reference };
}
// Draw the separation along a fixed radius. Never infer the phase from the
// raster. Suppress corrected grazing cases where the simple cone is inadequate.
export function stages(e: EventRow, site: Site) {
  if (
    e.type === "solar" &&
    e.local?.kind &&
    e.local.contacts?.some((c) => c.name === "C1")
  ) {
    const disks = solarDisks(site);
    return (at: number) => {
      const d = disks(at);
      return {
        outer: d.sun,
        inner: 0,
        body: d.moon,
        gap: d.separation,
        scale: 170 / rad,
        unit: 1 / rad,
      };
    };
  }
  if (e.type === "lunar" && !e.source.includes("GSFC") && e.contacts?.length) {
    for (const c of e.contacts) {
      const { penumbra, umbra, miss } = shadowCone(new Date(c.at));
      const limit =
        (c.name.startsWith("P") ? penumbra : umbra) +
        (["U2", "U3"].includes(c.name) ? -1737.4 : 1737.4);
      if (Math.abs(limit - miss) > 70) return;
    }
    return (at: number) => {
      const { penumbra, umbra, miss } = shadowCone(new Date(at));
      return {
        outer: penumbra,
        inner: umbra,
        body: 1737.4,
        gap: miss,
        scale: 1 / 175,
        unit: 1,
      };
    };
  }
}

// Geometric heliocentric AU, not apparent light-time-corrected directions.
// Rotate all bodies to the same fixed mean J2000 ecliptic before dropping Z.
export function orbit(body: string, at: number) {
  return Astronomy.RotateVector(
    Astronomy.Rotation_EQJ_ECL(),
    Astronomy.HelioVector(body, new Date(at)),
  );
}
