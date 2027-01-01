import type { EventRow } from "./events-model";

export type EventImportance = 1 | 2 | 3;
export type ImportanceFilter = "all" | "notable" | "major";

// Editorial interest for casual naked-eye observers, not a scientific rank
// or local visibility score. Global eclipse type is not the local phase.
export function eventImportance(row: Pick<EventRow, "type" | "subtype">): EventImportance {
  const { type, subtype } = row;
  if (type === "solar" || type === "lunar") {
    if (subtype === "total" || type === "solar" && (subtype === "annular" || subtype === "hybrid")) return 3;
    return subtype === "partial" ? 2 : 1;
  }
  return type === "meteor" || type === "conjunction" ||
    type === "opposition" && subtype === "Mars" ||
    type === "elongation" && subtype === "Mercury" ? 2 : 1;
}

export function importanceMatches(row: Pick<EventRow, "type" | "subtype">, filter: ImportanceFilter) {
  return filter === "all" || eventImportance(row) >= (filter === "major" ? 3 : 2);
}
