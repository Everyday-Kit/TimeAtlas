import type { Site } from "./types";
export const project = ({ lon, lat }: Site) => ({
  x: (180 + lon) / 360,
  y: (90 - lat) / 180,
});
export const unproject = (x: number, y: number): Site => ({
  lon: x * 360 - 180,
  lat: 90 - y * 180,
});
