import { plan, type Plan } from "../domain/observation-window";
import { revision } from "../domain/events-model";
import { requests } from "./requests";
import type { Zone, Site } from "../domain/types";

import { solarSite } from "../domain/events-solar";
import { horizon } from "../domain/events-lunar";
import type { EventRow } from "../domain/events-model";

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

const cityPlans = requests<Plan>(12);
export function observation(
  e: EventRow,
  site: Site | undefined,
  zone: Zone,
  device: boolean,
  receive: (result: Plan | Error) => void,
) {
  function* job() {
    const row = yield* atSite(e, device ? site : undefined);
    return yield* plan(row, site, zone);
  }
  // Sharing a long-lived city LRU with exact device fixes would outlive consent.
  if (device) return slices(job(), receive);
  const key = [
    revision,
    "obs1",
    e.id,
    e.peak,
    site?.lat,
    site?.lon,
    zone.zone,
    zone.fixedOffset,
  ].join("/");
  return cityPlans(
    key,
    (id, emit) => slices(job(), (data) => emit(id, data, true)),
    receive,
  );
}
