import { solarSite } from "../domain/events-solar";
import { horizon } from "../domain/events-lunar";
import type { EventRow } from "../domain/events-model";
import type { Site } from "../domain/types";

// Device results must not overwrite the cached annual city row.
export function* atSite(e: EventRow, site?: Site): Generator<void, EventRow> {
  if (!site) return e;
  if (e.type === "solar")
    return { ...e, local: yield* solarSite(e.peak, site) };
  if (e.type === "lunar")
    return { ...e, local: horizon("Moon", site, e.start!, e.peak, e.end!) };
  return e;
}

// Same cooperative slice budget as the annual fallback. Cancellation drops pending work.
export function slices<T>(
  it: Generator<void, T>,
  receive: (data: T | Error) => void,
) {
  function run() {
    const until = performance.now() + 5;
    let step: IteratorResult<void, T>;
    try {
      do {
        step = it.next();
      } while (!step.done && performance.now() < until);
    } catch {
      receive(new Error("Observation unavailable"));
      return;
    }
    if (step.done) receive(step.value);
    else timer = window.setTimeout(run, 0);
  }
  let timer = window.setTimeout(run, 0);
  return () => clearTimeout(timer);
}
