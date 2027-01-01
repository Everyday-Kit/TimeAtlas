import type { Site } from "./types";
import type { Contact, Circumstances, EventRow } from "./events-model";

const rad = Math.PI / 180,
  au = 149597870.7;
// GSFC Five Millennium Catalog. Penumbral, partial and total durations
// in minutes and the applicable (penumbral or umbral) magnitude.
const grazing: Record<string, number[]> = {
  "1900-06-13": [261.9, 0, 0, 1.001],
  "1988-03-03": [293.8, 0, 0, 1.0907],
  "2015-04-04": [357.5, 209, 4.7, 1.0008],
  "2027-07-18": [11.8, 0, 0, 0.0014],
  "2042-09-29": [238.5, 0, 0, 0.9528],
  "2082-02-13": [247.2, 25.5, 0, 0.0134],
  "2096-06-06": [21.2, 0, 0, 0.0047],
  "2097-10-21": [323.1, 195.2, 15.2, 1.0097],
};
export function shadowCone(at: Date) {
  const s = Astronomy.GeoVector("Sun", at, true),
    m = Astronomy.GeoMoon(at);
  const u =
    -(m.x * s.x + m.y * s.y + m.z * s.z) / (s.x * s.x + s.y * s.y + s.z * s.z);
  const miss = au * Math.hypot(m.x + u * s.x, m.y + u * s.y, m.z + u * s.z);
  return {
    miss,
    penumbra: 6459 * (1 + u) + 695700 * u,
    umbra: 6459 * (1 + u) - 695700 * u,
  };
}
export function magnitude(at: Date, penumbra: boolean) {
  const cone = shadowCone(at),
    miss = cone.miss,
    shadow = penumbra ? cone.penumbra : cone.umbra;
  return (shadow + 1737.4 - miss) / 3474.8;
}
export function horizon(
  body: "Moon" | "Sun",
  site: Site,
  start: number,
  peak: number,
  end: number,
): Circumstances {
  const o = new Astronomy.Observer(site.lat, site.lon, 0);
  const alt = (ms: number) => {
    const at = new Date(ms),
      eq = Astronomy.Equator(body, at, o, true, true);
    return Astronomy.Horizon(at, o, eq.ra, eq.dec).altitude;
  };
  const contacts: Contact[] = [];
  let at = start,
    up = alt(at) >= 0;
  const altitude = alt(peak);
  while (at < end) {
    const cross = Astronomy.SearchAltitude(
      body,
      o,
      up ? -1 : 1,
      new Date(at),
      (end - at) / 86400000,
      0,
    );
    if (!cross || +cross.date > end) break;
    contacts.push({ name: up ? "set" : "rise", at: +cross.date });
    at = Math.max(at, +cross.date) + 1000;
    up = !up;
  }
  return {
    status: contacts.length ? "part" : altitude >= 0 ? "visible" : "below",
    altitude,
    contacts,
  };
}
export function lunar(
  e: EventRow,
  x: ReturnType<typeof Astronomy.SearchLunarEclipse>,
  site?: Site,
) {
  const fix = grazing[x.peak.date.toISOString().slice(0, 10)];
  const durations = fix ?? [2 * x.sd_penum, 2 * x.sd_partial, 2 * x.sd_total];
  if (fix) e.source += " + GSFC";
  e.subtype = durations[2] ? "total" : durations[1] ? "partial" : "penumbral";
  e.magnitude =
    durations[3] ?? magnitude(x.peak.date, e.subtype === "penumbral");
  e.contacts = [];
  for (const [i, pair] of [
    ["P1", "P4"],
    ["U1", "U4"],
    ["U2", "U3"],
  ].entries()) {
    const delta = Math.round(durations[i]! * 30000);
    if (delta)
      e.contacts.splice(
        i,
        0,
        { name: pair[0]!, at: e.peak - delta },
        { name: pair[1]!, at: e.peak + delta },
      );
  }
  e.start = e.contacts[0]!.at;
  e.end = e.contacts.at(-1)!.at;
  e.local = site
    ? horizon("Moon", site, e.start, e.peak, e.end)
    : { status: "unsupported" };
}
// At geometric altitude zero the geocentric lunar vector projected on
// the ellipsoid normal equals the WGS84 support radius at this latitude.
export function moonFrame(ms: number) {
  const time = new Date(ms);
  const m = Astronomy.RotateVector(
    Astronomy.Rotation_EQJ_EQD(time),
    Astronomy.GeoMoon(time),
  );
  const { ra, dec } = Astronomy.EquatorFromVector(m);
  return {
    lon: (ra - Astronomy.SiderealTime(time)) * 15,
    sin: Math.sin(dec * rad),
    cos: Math.cos(dec * rad),
    ratio: 6378.137 / (au * Math.hypot(m.x, m.y, m.z)),
  };
}
export function rowLimits(lat: number) {
  const y = Math.sin(lat * rad),
    x = Math.cos(lat * rad),
    r = Math.sqrt(1 - 0.00669438 * y * y);
  return (m: ReturnType<typeof moonFrame>) => {
    const h = (r * m.ratio - y * m.sin) / (x * m.cos);
    return h >= 1 ? 0 : h <= -1 ? 180 : Math.acos(h) / rad;
  };
}
