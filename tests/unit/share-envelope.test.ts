import test from "node:test";
import assert from "node:assert/strict";
import { parseShareEnvelope, MAX_SHARE_LENGTH } from "../../src/domain/share-envelope";

test("share envelope identifies countries without resolving the clock registry", () => {
  assert.deepEqual(parseShareEnvelope("1.can.th-LON-pl24.kb"), {
    codes: ["CAN.TH", "LON", "PL24.KB"], fields: [],
  });
  assert.deepEqual(parseShareEnvelope("1.CAN.TH-PL24.KB:nAb_-c:t-1:f1"), {
    codes: ["CAN.TH", "PL24.KB"], fields: ["nAb_-c", "t-1", "f1"],
  });
  const url = new URL("https://example.org/?s=1.CAN.TH-PL24.KB%3At1");
  assert.deepEqual(parseShareEnvelope(url.searchParams.get("s")!), {
    codes: ["CAN.TH", "PL24.KB"], fields: ["t1"],
  });
});

test("invalid envelopes are harmless during catalogue discovery", () => {
  for (const invalid of ["", "2.CAN", "1.", "1.:t1", "1.CAN--PL24.KB",
    "1.CAN-", "1.CAN~1", "1.ß", "1.CAN:t1:d1:f1:zYQ:nYQ:cYQ:x1",
    "1." + "A".repeat(MAX_SHARE_LENGTH),
    "1." + Array(502).fill("CAN").join("-")])
    assert.equal(parseShareEnvelope(invalid), null, invalid.slice(0, 80));
  assert.equal(parseShareEnvelope("1." + Array(501).fill("CAN").join("-"))?.codes.length, 501);
  // Membership, duplicate clocks and tag semantics are intentionally deferred.
  assert.deepEqual(parseShareEnvelope("1.UNKNOWN-CAN-CAN:x1"), {
    codes: ["UNKNOWN", "CAN", "CAN"], fields: ["x1"],
  });
});
