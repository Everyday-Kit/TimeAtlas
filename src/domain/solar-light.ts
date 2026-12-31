import type { Site } from "./types";

// Geometric solar altitudes in degrees. The apparent sunrise used for cards
// is deliberately separate from these map and photography thresholds.
export const levels = {
  astronomical: -18,
  nautical: -12,
  civil: -6,
  blue: -4,
  golden: 6,
};
export const bands = {
  civil: [levels.civil, 0],
  nautical: [levels.nautical, levels.civil],
  astronomical: [levels.astronomical, levels.nautical],
  golden: [levels.blue, levels.golden],
  blue: [levels.civil, levels.blue],
} as const;
export type Band = keyof typeof bands;
const rad = Math.PI / 180;

// Factor the dot product so longitude work is shared across rows and
// latitude work across columns, including at the poles and date line.
export function sunlight(sun: Site) {
  const dec = sun.lat * rad,
    sin = Math.sin(dec),
    cos = Math.cos(dec);
  return {
    column: (lon: number) => cos * Math.cos((lon - sun.lon) * rad),
    row: (lat: number) => ({
      base: Math.sin(lat * rad) * sin,
      scale: Math.cos(lat * rad),
    }),
  };
}
