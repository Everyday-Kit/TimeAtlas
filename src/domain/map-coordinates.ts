import type { Site } from "./types";
export const project = ({ lon, lat }: Site) => ({
  x: (180 + lon) / 360,
  y: (90 - lat) / 180,
});
export const unproject = (x: number, y: number): Site => ({
  lon: x * 360 - 180,
  lat: 90 - y * 180,
});
export type MapCell = {
  id: string;
  left: number;
  top: number;
  zoom: number;
  priority: number;
};

/** Numeric degrees only. Consent, precision and expiry belong to the caller. */
export function validCoordinates(lat: number, lon: number) {
  return Number.isFinite(lat) && Math.abs(lat) <= 90 &&
    Number.isFinite(lon) && Math.abs(lon) <= 180;
}
