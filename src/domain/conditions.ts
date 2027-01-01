import type { EventRow } from "./events-model";
import { sample } from "./observation-sky";
import { showers } from "./events-planets";
import type { Site } from "./types";
const rad = Math.PI / 180;
// Invariants of one instant only. The local solver uses geocentric angular
// caps and lunar illumination. Do not accidentally reuse a topocentric angle.
export function conditions(e: EventRow, at: number) {
  const date = new Date(at),
    rotation = Astronomy.Rotation_EQJ_EQD(date);
  const point = (name: string) => {
    const { x, y, z } = Astronomy.RotateVector(
      rotation,
      Astronomy.GeoVector(name, date, true),
    );
    return { x, y, z };
  };
  const { angle, solarGap, light } = sample(e, { lat: 0, lon: 0 }, at);
  const pair = e.type === "conjunction",
    meteor = e.type === "meteor";
  function radiant() {
    const [, , , , , , ra, dec] = showers[e.subtype as keyof typeof showers];
    return {
      x: Math.cos(dec * rad) * Math.cos(ra * rad),
      y: Math.cos(dec * rad) * Math.sin(ra * rad),
      z: Math.sin(dec * rad),
    };
  }
  return {
    at,
    sidereal: Astronomy.SiderealTime(date) * 15,
    angle,
    solarGap,
    light,
    sun: point("Sun"),
    target: meteor ? radiant() : point(pair ? "Venus" : e.subtype),
    second: pair ? point("Jupiter") : undefined,
    moon: meteor ? point("Moon") : undefined,
  };
}
export type Frame = ReturnType<typeof conditions>;
export function geometry(f: Frame, { lat, lon }: Site) {
  const a = (f.sidereal + lon) * rad,
    s = Math.sin(a),
    c = Math.cos(a);
  const u = Math.cos(lat * rad),
    v = Math.sin(lat * rad);
  // WGS84 geodetic observer at sea level. Subtract in AU, then project
  // into east, north and up. A fixed radiant has no diurnal parallax.
  const k = 0.996647180302104 ** 2,
    r = 6378.137 / 149597870.7 / Math.sqrt(u * u + k * v * v);
  function horizontal(p: Frame["sun"], scale = r) {
    const east = p.y * c - p.x * s,
      meridian = p.x * c + p.y * s - scale * u,
      z = p.z - scale * k * v;
    const north = z * u - meridian * v,
      up = meridian * u + z * v;
    return {
      altitude: Math.atan2(up, Math.hypot(east, north)) / rad,
      azimuth: (Math.atan2(east, north) / rad + 360) % 360,
    };
  }
  return {
    at: f.at,
    ...horizontal(f.target, f.moon ? 0 : r),
    sun: horizontal(f.sun).altitude,
    second: f.second && horizontal(f.second),
    moon: f.moon && horizontal(f.moon).altitude,
    light: f.light,
    angle: f.angle,
    solarGap: f.solarGap,
    shadow: undefined,
  };
}
