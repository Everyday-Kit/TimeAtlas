import test from "node:test";
import assert from "node:assert/strict";
import { event } from "../../src/domain/events-model";
import { ratingMatches, ratingPriority, recommendation } from "../../src/domain/calendar-rating";
import type { Assessment } from "../../src/domain/observation-rating";
import type { Plan } from "../../src/domain/observation-window";
const unknown: Assessment = { status: "unknown", reasons: ["missing"] };
const zero: Assessment = { status: "hidden", stars: 0, reasons: ["below"] };
const five: Assessment = { status: "visible", stars: 5, reasons: ["clear"] };
test("rating priority and unknown/pending distinction", () => {
  assert.deepEqual(["phase", "meteor", "lunar", "solar"].map(type =>
    ratingPriority(event(type as Parameters<typeof event>[0], "", 0))), [0,0,1,2]);
  assert.ok(ratingMatches(undefined, 5));
  assert.ok(ratingMatches(unknown, 0));
  assert.ok(ratingMatches(zero, 0));
  assert.ok(!ratingMatches(unknown, 1));
  assert.ok(!ratingMatches(zero, 1));
  assert.ok(!ratingMatches(new Error(), 1));
  assert.ok(ratingMatches(five, 5));
});
test("calendar recommendation uses the same detail window score", () => {
  const base: Plan = { event: event("phase","fullMoon",0), instant: zero, searched: true };
  assert.equal(recommendation(base), zero);
  const withBest = { ...base, best: { start: 0, end: 600000, score: five,
    point: { at: 0 } as NonNullable<Plan["best"]>["point"] } };
  assert.equal(recommendation(withBest), five);
});
