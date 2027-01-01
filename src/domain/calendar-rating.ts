import type { EventRow } from "./events-model";
import type { Plan } from "./observation-window";
import type { Assessment } from "./observation-rating";

// Prefer the suggested observing window, not the often invisible global peak.
// The detail view exposes the same score; no second scoring algorithm.
export function recommendation(plan: Plan): Assessment {
  return plan.best?.score ?? plan.instant;
}
export function ratingPriority(row: EventRow) {
  return row.type === "solar" ? 2 : row.type === "lunar" ? 1 : 0;
}
// Pending rows remain visible. Resolved unknown, not applicable and failed
// results are distinct from zero-star evidence.
export function ratingMatches(value: Assessment | Error | undefined, minimum: number) {
  return minimum === 0 || value === undefined ||
    (!(value instanceof Error) && value.stars !== undefined && value.stars >= minimum);
}
