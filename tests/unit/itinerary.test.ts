import { encryptItinerary, decryptItinerary, looksEncrypted, plaintextLimit } from "../../src/domain/itinerary-cipher";
import test from "node:test";
import assert from "node:assert/strict";
import { cities } from "../../src/data/cities";
import { fixed } from "../../src/data/zones";
import {
  initial,
  calculate,
  point,
  setCategory,
} from "../../src/domain/duration";
import { parse, serialize, limit, checksum, exportText, importText } from "../../src/domain/itinerary";
import { restore, saveDrafts } from "../../src/state/duration";
const clocks = new Map([...cities, ...fixed].map((c) => [c.id, c]));
test("v1 bilingual itinerary, fold, labels, manual edits and strict rejection", () => {
  for (const cn of [true, false])
    for (const ind of [true, false]) {
      const d = initial(
        clocks.get("new-york")!,
        Date.parse("2026-11-01T06:30Z"),
        ind,
      );
      const b = d.blocks[0]![1]!;
      b.plus = 1620;
      b.city = "fixed-utc-p345";
      b.kind = "custom";
      b.custom = '自定义 · "Flight"\n 🛬';
      b.name = "\\ · #1\n→";
      const text = serialize(d, clocks, cn);
      const result = parse(
        "\uFEFF" + text.replaceAll("\n", "\r\n") + "\r\n",
        clocks,
        !cn,
      );
      assert.equal(serialize(result.draft, clocks, cn), text);
      assert.equal(result.changed, false);
      const changed = parse(text.replace("01:30", "01:31"), clocks);
      assert.ok(changed.changed);
      assert.equal(calculate(changed.draft, clocks).summary!.sum, 1620);
      for (const bad of [
        text + "\nextra",
        text.replace("v1", "v2"),
        text.replace("UTC-05", "UTC+05"),
        text.replace("↓ +", "↓ -").replace(" +1", " -1"),
        cn ? text.replace("2026年11月01日", "2026年02月31日") : text.replace("01-Nov", "31-Feb"),
        text.replace(cn ? clocks.get("new-york")!.zh : clocks.get("new-york")!.en, "Unknown Place"),
        text.replace("\\n", "\\q"),
      ])
        assert.throws(() => parse(bad, clocks), /Line/);
    }
  assert.throws(() => parse("a".repeat(limit + 1), clocks));
});
test("both drafts survive storage and failed import", () => {
  const d = initial(clocks.get("guangzhou")!, Date.UTC(2027, 0, 2, 15, 30));
  const b = point(2, "doha", "");
  b.plus = 540;
  b.kind = "flight";
  const c = point(3, "doha", "");
  c.plus = 210;
  c.kind = "layover";
  const e = point(4, "london", "2027-01-03T11:30");
  e.kind = "flight";
  d.blocks[0]!.splice(1, 1, b, c, e);
  const text = serialize(d, clocks, false);
  assert.match(text, /Flight: 16h30m/);
  const edited = parse(
    text
      .replace("07:00", "08:00")
      .replace("7h30m", "8h30m")
      .replace("20h00m", "01m"),
    clocks,
  );
  assert.equal(edited.preview, text);
  let data = "";
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: () => data,
      setItem: (_: string, v: string) => (data = v),
    },
  });
  const drafts = [d, initial(clocks.get("london")!, Date.now(), true)];
  saveDrafts(1, drafts);
  assert.throws(() => parse(text.replace("11:30", "00:30"), clocks));
  assert.deepEqual(restore(clocks), { mode: 1, drafts });
  data = "{}";
  assert.equal(restore(clocks), undefined);
});

test("typed and imported preset names share one v1 category across languages", () => {
  for (const cn of [true, false])
    for (const ind of [true, false]) {
      const d = initial(clocks.get("guangzhou")!, Date.UTC(2027, 0, 2), ind);
      const end = d.blocks[0]![1]!;
      for (const text of [" Flight ", "航班", "fLiGhT"]) {
        setCategory(end, text);
        assert.deepEqual([end.kind, end.custom], ["flight", ""]);
      }
      setCategory(end, "  ");
      assert.equal(end.kind, "general");
      setCategory(end, "Flight A");
      assert.equal(end.custom, "Flight A");
      end.custom = " FLIGHT ";
      if (!ind)
        d.blocks[0]!.push({
          ...end,
          id: 2,
          kind: "flight",
          custom: "",
          plus: 60,
        });
      const result = parse(serialize(d, clocks, cn), clocks);
      assert.equal(result.draft.blocks[0]![1]!.kind, "flight");
      assert.equal(calculate(result.draft, clocks).summary!.totals.length, 1);
      assert.match(result.preview, /\(v1\)/);
      assert.doesNotMatch(result.preview, /Custom|自定义/);
      assert.equal(parse(result.preview, clocks).changed, false);
    }
});


test("optional checksum is advisory, and unique cities omit IANA zone", async () => {
  const d = initial(clocks.get("guangzhou")!, Date.UTC(2027, 0, 2));
  const city = clocks.get("guangzhou")!;
  for (const cn of [false, true]) {
    const body = serialize(d, clocks, cn);
    assert.ok(!body.includes("[Asia/Shanghai]"));
    const text = await exportText(d, clocks, cn);
    assert.match(text, /[0-9A-HJKMNP-TV-Z]{8}$/);
    assert.equal((await importText(text, clocks)).integrity, "valid");
    assert.equal((await importText("\uFEFF" + text.replaceAll("\n", "\r\n") + "\r\n", clocks)).integrity, "valid");
    assert.equal((await importText(body, clocks)).integrity, "missing");
    assert.equal((await importText(text.replace(/.$/, text.endsWith("0") ? "1" : "0"), clocks)).integrity, "mismatch");
    const title = cn ? "校验码" : "Checksum";
    for (const missing of [
      text.slice(0, -8),
      text.slice(0, -8) + "   ",
      body + "\n\n" + title,
    ]) {
      const result = await importText(missing, clocks);
      assert.equal(result.integrity, "missing");
      assert.equal(result.preview, body);
    }
    for (const damaged of [
      text.slice(0, -2),
      text + "AB",
      text.slice(0, -8) + "!@#",
      text.slice(0, -8) + "IIIIIIII",
    ]) {
      const result = await importText(damaged, clocks);
      assert.equal(result.integrity, "invalid");
      assert.equal(result.preview, body);
    }
    assert.equal(await checksum(" a \n b\tc "), await checksum("abc"));
    const edited = text.replace("08:00", "07:59");
    assert.equal((await importText(edited, clocks)).integrity, "mismatch");
    await assert.rejects(importText(cn ? text.replace("2027年01月02日", "2027年02月31日") : text.replace("02-Jan", "31-Feb"), clocks));
    const qualified = body.replaceAll(cn ? city.zh : city.en, (cn ? city.zh : city.en) + " [Asia/Shanghai]");
    assert.equal((await importText(qualified, clocks)).integrity, "missing");
    const other = {...city, id: "duplicate-guangzhou", zone: "Asia/Tokyo"};
    const ambiguous = new Map([...clocks, [other.id, other]]);
    assert.throws(() => parse(body, ambiguous), /Line/);
    assert.match(serialize(d, ambiguous, cn), /\[Asia\/Shanghai\]/);
    assert.equal(parse(serialize(d, ambiguous, cn), ambiguous).draft.blocks[0]![0]!.city, city.id);
  }
});


test("TAE1 fixed-key encrypted itinerary, bilingual round trips and tamper rejection", async () => {
  for (const cn of [false, true]) for (const ind of [false, true]) {
    const d = initial(clocks.get("guangzhou")!, Date.UTC(2027, 0, 2), ind);
    d.blocks[0]![0]!.name = "机场 🛫";
    const plain = await exportText(d, clocks, cn);
    const encrypted = await encryptItinerary(plain);
    assert.ok(looksEncrypted(encrypted));
    assert.match(encrypted, /\n\nTAE1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/);
    assert.notEqual(encrypted, await encryptItinerary(plain));
    assert.equal(await decryptItinerary(encrypted), plain);
    assert.equal(await decryptItinerary(encrypted.split("\n").at(-1)!), plain);
    assert.equal(await decryptItinerary("\uFEFF" + encrypted.replaceAll("\n", "\r\n") + "\n"), plain);
    const result = await importText(encrypted, clocks, !cn);
    assert.equal(result.integrity, "valid");
    assert.equal(result.preview, serialize(d, clocks, cn));
    const token = encrypted.split(".").at(-1)!;
    const corrupted = encrypted.slice(0, -token.length) + (token[0] === "A" ? "B" : "A") + token.slice(1);
    for (const bad of [corrupted, encrypted + "!", encrypted.replace("TAE1.", "TAE2."), encrypted.slice(0, -5)])
      await assert.rejects(importText(bad, clocks), /Cannot decrypt/);
  }
  const max = "x".repeat(plaintextLimit);
  assert.equal(await decryptItinerary(await encryptItinerary(max)), max);
  await assert.rejects(encryptItinerary(max + "x"));
});


test("localized date export, mixed date imports and legacy encrypted checksum", async () => {
  const d = initial(clocks.get("guangzhou")!, Date.UTC(2027, 0, 2));
  for (const ind of [false, true]) {
    d.independent = ind;
    for (const cn of [false, true]) {
      const body = serialize(d, clocks, cn);
      const canonical = cn ? "2027年01月02日" : "02-Jan-2027";
      const alternate = cn ? "02-Jan-2027" : "2027年01月02日";
      assert.equal(body.split(canonical).length - 1, 2);
      const mixed = body.replace(canonical, alternate);
      for (const input of [mixed, body.replaceAll(canonical, alternate)]) {
        const text = input + "\n\n" + (cn ? "校验码：" : "Checksum: ") + await checksum(input);
        for (const payload of [text, await encryptItinerary(text)]) {
          const result = await importText(payload, clocks, !cn);
          assert.equal(result.integrity, "valid");
          assert.equal(result.changed, false);
          assert.equal(result.preview, body);
          assert.deepEqual(calculate(result.draft, clocks).rows.map(row => row.map(r => r.at)),
            calculate(d, clocks).rows.map(row => row.map(r => r.at)));
        }
      }
      for (const invalid of ["2027年02月29日", "31-Feb-2027", "2027年13月02日", "02-Abc-2027"])
        assert.throws(() => parse(body.replace(canonical, invalid), clocks), /Line/);
    }
  }
});
