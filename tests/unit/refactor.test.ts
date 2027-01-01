import test from "node:test";
import assert from "node:assert/strict";
import { clockDigits, clockPeriod, clockLabel, dateText } from "../../src/domain/preferences";
import { validCoordinates } from "../../src/domain/map-coordinates";
import { downloadBlob } from "../../src/ui/elements";

test("export preferences are values, even across midnight and a language change", async () => {
  let chinese = true;
  const snapshot = (zh: boolean, format: 12 | 24) => (hour: number) =>
    clockLabel(clockDigits({ hour, minute: 5 }, format), format === 12 ? clockPeriod(hour, zh) : "", zh);
  const pending = Promise.resolve(0).then(snapshot(chinese, 12));
  chinese = false;
  assert.equal(await pending, "上午 12:05");
  assert.equal(snapshot(chinese, 12)(12), "12:05 PM");
  assert.equal(snapshot(true, 12)(23), "下午 11:05");
  assert.equal(snapshot(false, 24)(0), "00:05");
  assert.match(dateText({ year: 2026, month: 12, day: 31 }), /2026$/);
  assert.match(dateText({ year: 2027, month: 1, day: 1 }, true), /^2027年/);
});

test("valid latitude and longitude are bounded finite degrees", () => {
  for (const lat of [-90, 0, 90])
    for (const lon of [-180, 0, 180]) assert.ok(validCoordinates(lat, lon));
  for (const n of [NaN, Infinity, -Infinity, 180.01, -181]) {
    assert.ok(!validCoordinates(n, 0));
    assert.ok(!validCoordinates(0, n));
  }
  assert.ok(!validCoordinates(-90.01, 0));
});

test("downloads detach immediately and revoke exactly their own URL after handoff", (t) => {
  const attached = new Set<unknown>();
  const revoked: string[] = [];
  let calls = 0;
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.mock.method(URL, "createObjectURL", () => "blob:" + ++calls);
  t.mock.method(URL, "revokeObjectURL", (url: string) => revoked.push(url));
  Object.defineProperty(globalThis, "document", { configurable: true, value: {
    body: { append: (e: unknown) => attached.add(e) },
    createElement: () => ({
      click() {
        assert.ok(attached.has(this));
        if (calls === 2) throw Error("blocked");
      },
      remove() { attached.delete(this); },
    }),
  } });
  t.after(() => Reflect.deleteProperty(globalThis, "document"));
  const blob = new Blob(["test"]);
  downloadBlob(blob, "a.txt");
  assert.throws(() => downloadBlob(blob, "b.txt"), /blocked/);
  assert.equal(attached.size, 0);
  t.mock.timers.tick(59_999);
  assert.deepEqual(revoked, []);
  t.mock.timers.tick(1);
  assert.deepEqual(revoked, ["blob:1", "blob:2"]);
});
