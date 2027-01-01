import type { EventRow } from "./events-model";

export type EventImportance = 1 | 2 | 3;
export type ImportanceFilter = "all" | "notable" | "major";

// Editorial interest for casual naked-eye observers, not a scientific rank
// or local visibility score. Global eclipse type is not the local phase.
export function eventImportance(row: Pick<EventRow, "type" | "subtype">): EventImportance {
  switch (row.type) {
    case "solar":
      return ["total", "annular", "hybrid"].includes(row.subtype) ? 3
        : row.subtype === "partial" ? 2 : 1;
    case "lunar":
      return row.subtype === "total" ? 3 : row.subtype === "partial" ? 2 : 1;
    case "meteor":
    case "conjunction":
      return 2;
    case "opposition":
      return row.subtype === "Mars" ? 2 : 1;
    case "elongation":
      return row.subtype === "Mercury" ? 2 : 1;
    default:
      return 1;
  }
}

export function importanceMatches(row: Pick<EventRow, "type" | "subtype">, filter: ImportanceFilter) {
  return filter === "all" || eventImportance(row) >= (filter === "major" ? 3 : 2);
}
