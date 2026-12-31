import type { Site } from "./types";
import { model } from "./astronomy";
export const revision = model + "/events-2";
export type Category =
  | "season"
  | "phase"
  | "lunar"
  | "solar"
  | "elongation"
  | "opposition"
  | "conjunction"
  | "meteor";
export type Contact = { name: string; at: number };
export type Circumstances = {
  status: "visible" | "part" | "below" | "none" | "uncertain" | "unsupported";
  peak?: number;
  kind?: string;
  central?: number;
  magnitude?: number;
  altitude?: number;
  contacts?: Contact[];
};
export type EventRow = {
  id: string;
  type: Category;
  subtype: string;
  peak: number;
  source: string;
  coverage: string;
  precision: "minute" | "day" | "hour";
  start?: number;
  end?: number;
  contacts?: Contact[];
  magnitude?: number;
  angle?: number;
  east?: boolean;
  distance?: number;
  local?: Circumstances;
};
export type Job = { year: number; site?: Site };
export function event(type: Category, subtype: string, peak: number): EventRow {
  return {
    id: [type, subtype, Math.round(peak / 60000)].join("/"),
    type,
    subtype,
    peak,
    source: revision,
    coverage: "1900–2100",
    precision: ["opposition", "elongation", "conjunction"].includes(type)
      ? "hour"
      : "minute",
  };
}
