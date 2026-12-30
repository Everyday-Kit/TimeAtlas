import type { Site } from "./types";
const x = (lon: number) => (180 + lon) / 360;
const y = (lat: number) => (90 - lat) / 180;
export function project(p: Site) {
  return { x: x(p.lon), y: y(p.lat) };
}
export function unproject(x: number, y: number): Site {
  return { lon: x * 360 - 180, lat: 90 - y * 180 };
}
