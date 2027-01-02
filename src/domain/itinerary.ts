import * as D from "./duration";
import { decryptItinerary, plaintextLimit } from "./itinerary-cipher";
import { itineraryDuration } from "./elapsed";
import { offsetLabel, parseInput } from "./engine";
import type { Clock } from "./types";
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
// Keep the civil date independent of browser locale and timezone.
function exportDate(wall: string, cn: boolean) {
  const year = wall.slice(0, 4), month = wall.slice(5, 7), day = wall.slice(8, 10);
  return cn ? year + "年" + month + "月" + day + "日"
    : day + "-" + months[Number(month) - 1] + "-" + year;
}
const utc = (m: number) => "UTC" + offsetLabel(m).replace("−", "-");
const zone = (c: Clock) =>
  c.fixedOffset == null ? c.zone : utc(c.fixedOffset);
const city = (c: Clock, cn: boolean) => (cn ? c.zh : c.en);
function locations(catalog: D.Catalog, cn: boolean) {
  const map = new Map<string, Clock[]>();
  for (const c of catalog.values()) {
    const qualified = city(c, cn) + " [" + zone(c) + "]";
    // Bare names are a convenience for uniquely resolvable geographic cities.
    // Keep the qualified key for ambiguous names, zones and older v1 exports.
    for (const key of [qualified, city(c, cn)]) {
      map.set(key, [...(map.get(key) ?? []), c]);
    }
  }
  return map;
}
const header = (d: D.Draft, cn: boolean) =>
  "TimeAtlas · " + D.modeName(d, cn) + " (v1)";
const kind = (p: D.Point, cn: boolean) =>
  D.labels[p.kind][+cn]! +
  (p.kind === "custom" ? " " + JSON.stringify(p.custom) : "");
function summaries(
  d: D.Draft,
  s: NonNullable<ReturnType<typeof D.calculate>["summary"]>,
  cn: boolean,
): [string, number][] {
  const lines: [string, number][] = [
    [cn ? (d.independent ? "累计时长" : "总耗时") : "Total", s.sum],
  ];
  if (d.independent)
    lines.push(
      [cn ? "完整跨度" : "Overall span", s.span],
      [cn ? "空闲时间" : "Idle time", s.idle],
    );
  else for (const g of s.totals) lines.push([kind(g.p, cn), g.minutes]);
  return lines;
}
export function serialize(d: D.Draft, catalog: D.Catalog, cn: boolean) {
  const { rows, summary } = D.calculate(d, catalog);
  if (!summary) throw Error("Invalid timeline");
  const lines = [header(d, cn), ""],
    names = locations(catalog, cn);
  for (const [j, row] of rows.entries()) {
    if (d.independent) lines.push("#" + (j + 1) + " " + kind(row[1]!.p, cn));
    for (const [i, { p, at, elapsed }] of row.entries()) {
      if (i)
        lines.push(
          "  ↓ " +
            (d.independent ? "" : kind(p, cn) + " ") +
            (p.plus === undefined ? "" : "+") +
            itineraryDuration(elapsed!, cn),
        );
      const c = catalog.get(p.city)!,
        wall = D.timeAt(c, at!),
        name = city(c, cn),
        qualified = name + " [" + zone(c) + "]",
        key = c.type === "city" &&
          names.get(name)?.filter((item) => item.type !== "browser").length === 1
          ? name : qualified;
      let line =
        exportDate(wall, cn) +
        " " +
        wall.slice(11) +
        " " +
        key;
      if (
        c.type === "browser" ||
        names.get(key)!.filter((item) => item.type !== "browser").length > 1
      )
        line += " {#" + p.city + "}";
      if (D.choices(c, wall).length > 1)
        line += " (" + utc(D.offset(c, at!)) + ")";
      if (p.name) line += " · " + JSON.stringify(p.name);
      lines.push(line);
    }
    lines.push("");
  }
  for (const [k, m] of summaries(d, summary, cn))
    lines.push(k + (cn ? "：" : ": ") + itineraryDuration(m, cn));
  return lines.join("\n");
}
export const limit = plaintextLimit;
export function parse(text: string, catalog: D.Catalog, localChinese = false) {
  let n = 0,
    count = 0;
  function fail(en: string, cn: string, line = n + 1): never {
    throw Error(
      localChinese ? "第 " + line + " 行：" + cn : "Line " + line + ": " + en,
    );
  }
  if (text.length > limit || new TextEncoder().encode(text).length > limit)
    fail("File exceeds 512 KiB", "文件超过 512 KiB");
  const clean = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\n$/, "");
  const lines = clean.split("\n"),
    cn = lines[0]?.includes("时间轴") || lines[0]?.includes("独立") || false;
  const d: D.Draft = {
    independent: /Independent|独立/.test(lines[0] ?? ""),
    blocks: [],
  };
  const names = locations(catalog, cn),
    sources = new Map<D.Point, number>(),
    normalizedLines = [...lines];
  function expect(value: string) {
    if (lines[n] !== value)
      fail("Expected " + (value || "a blank line"), "应为" + (value || "空行"));
    n++;
  }
  expect(header(d, cn));
  expect("");
  function label(raw: string) {
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      fail("Check quoted text and escapes", "请检查引号和转义字符");
    }
    if (
      typeof value !== "string" ||
      !value ||
      value.length > 160 ||
      JSON.stringify(value) !== raw
    )
      fail("Invalid label (1–160 characters)", "名称需要 1–160 个字符");
    return value;
  }
  function category(raw: string) {
    const key = D.types.find((k) => D.labels[k][+cn] === raw && k !== "custom");
    if (key) return { kind: key, custom: "" };
    const prefix = D.labels.custom[+cn] + " ";
    if (raw.startsWith(prefix)) {
      const custom = label(raw.slice(prefix.length));
      if (custom.trim()) return { kind: "custom" as const, custom };
    }
    return fail("Unknown or missing category", "分类未知或缺失");
  }
  function duration(raw: string, summary = false) {
    const match = (
      cn
        ? /^(?:(\d+)天)?(?: *(\d+)时)?([0-5]\d)分$/
        : /^(?:(\d+)d)?(?: *(\d+)h)?([0-5]\d)m$/
    ).exec(raw);
    const value = match
      ? Number(match[1] ?? 0) * 1440 +
        Number(match[2] ?? 0) * 60 +
        Number(match[3])
      : NaN;
    if (
      !Number.isSafeInteger(value) ||
      value > D.maxMinutes * (summary ? 100 : 1) ||
      itineraryDuration(value, cn) !== raw
    )
      fail(
        "Check elapsed units, range and spacing",
        "请检查时长单位、范围和空格",
      );
    return value;
  }
  function readPoint(plus?: number) {
    if (++count > D.maxPoints) fail("Too many points", "时间点过多");
    const line = lines[n] ?? "";
    // Accept either date syntax in either document language, including legacy
    // Chinese exports with English dates. The header still selects city names
    // and category labels; dates always resolve through the same civil rules.
    const date = /^(?:(\d{4})年(\d{2})月(\d{2})日|(\d{2})-([A-Z][a-z]{2})-(\d{4})) /.exec(line);
    const rest = date ? line.slice(date[0].length) : "";
    const m = /^(\d\d:\d\d) (.+?)(?: \{#([\w-]+)\})?(?: \((UTC[+-]\d\d:\d\d)\))?(?: · (.+))?$/.exec(rest);
    if (!date || !m)
      fail("Expected date, time and city", "应为日期、时间和城市");
    const year = date[1] ?? date[6]!,
      month = date[2] ?? String(months.indexOf(date[5]!) + 1).padStart(2, "0"),
      day = date[3] ?? date[4]!,
      time = year + "-" + month + "-" + day + "T" + m[1];
    if (!parseInput(time)) fail("Invalid date or time", "日期或时间无效");
    // A date-only presentation migration is not a derived-value correction.
    // The original body, not this normalized comparison, is checksum input.
    normalizedLines[n] = exportDate(time, cn) + " " + rest;
    const list = names.get(m[2]!) ?? [],
      c = m[3]
        ? list.find((v) => v.id === m[3])
        : list.filter((item) => item.type !== "browser").length === 1
          ? list.find((item) => item.type !== "browser")
          : undefined;
    if (!c || (m[2] === city(c, cn) && c.type !== "city"))
      fail("Unknown or ambiguous city or zone", "城市或时区未知或有歧义");
    const p = D.point(count, c.id, time);
    if (m[5]) p.name = label(m[5]);
    if (plus !== undefined) p.plus = plus;
    const possible = D.choices(c, time);
    if (m[4]) {
      const at = possible.find((v) => utc(D.offset(c, v)) === m[4]);
      if (at === undefined)
        fail("UTC offset does not match local time", "UTC 偏移与当地时间不一致");
      if (plus === undefined && possible.length > 1) p.fold = D.offset(c, at);
    } else if (plus === undefined && possible.length > 1)
      fail("Specify the repeated time’s UTC offset", "请指定重复时刻的 UTC 偏移");
    sources.set(p, ++n);
    return p;
  }
  do {
    let type: Pick<D.Point, "kind" | "custom"> = {
      kind: "general",
      custom: "",
    };
    if (d.independent) {
      const prefix = "#" + (d.blocks.length + 1) + " ",
        line = lines[n] ?? "";
      if (!line.startsWith(prefix))
        fail("Expected " + prefix, "应为 " + prefix);
      type = category(line.slice(prefix.length));
      n++;
    }
    const block = [readPoint()];
    d.blocks.push(block);
    do {
      const line = lines[n] ?? "";
      if (!line.startsWith("  ↓ "))
        fail("Missing interval arrow", "缺少时段箭头");
      let raw = line.slice(4);
      if (!d.independent) {
        const parts =
          /^("(?:[^"\\]|\\.)*"|[^ ]+(?: "(?:[^"\\]|\\.)*")?) (.+)$/.exec(raw);
        if (!parts) fail("Expected category and duration", "需要分类和时长");
        type = category(parts[1]!);
        raw = parts[2]!;
      }
      const relative = raw.startsWith("+"),
        value = duration(relative ? raw.slice(1) : raw);
      n++;
      block.push(Object.assign(readPoint(relative ? value : undefined), type));
    } while (!d.independent && lines[n] !== "");
    expect("");
  } while (d.independent && lines[n]?.startsWith("#"));
  const result = D.calculate(d, catalog);
  for (const r of result.rows.flat())
    if (r.error)
      fail(
        r.error === "negative"
          ? "End precedes start"
          : "Check local time, clock change or duration",
        r.error === "negative"
          ? "结束早于开始"
          : "请检查当地时间、时钟变更或时长",
        sources.get(r.p),
      );
  for (const [key] of summaries(d, result.summary!, cn)) {
    const prefix = key + (cn ? "：" : ": ");
    if (!lines[n]?.startsWith(prefix))
      fail("Expected " + prefix, "应为 " + prefix);
    duration(lines[n]!.slice(prefix.length), true);
    n++;
  }
  if (n !== lines.length) fail("Unexpected extra line", "多余的行");
  // Validate the submitted summary in its original grouping first. Merging
  // same-name categories earlier would change the expected v1 line count.
  for (const block of d.blocks)
    for (const p of block)
      if (p.kind === "custom") D.setCategory(p, p.custom);
  const preview = serialize(d, catalog, cn);
  return { draft: d, count, preview, changed: preview !== normalizedLines.join("\n") };
}


// SHA-256 is available offline through Web Crypto on the HTTPS application.
// Forty digest bits detect accidental changes; this is not authentication.
export async function checksum(body: string) {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body.replace(/\s/gu, ""))),
  );
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  let value = 0, code = "";
  for (const byte of digest.slice(0, 5)) value = value * 256 + byte;
  for (let i = 0; i < 8; i++) {
    code = alphabet[value % 32]! + code;
    value = Math.floor(value / 32);
  }
  return code;
}
export async function exportText(d: D.Draft, catalog: D.Catalog, cn: boolean) {
  const body = serialize(d, catalog, cn);
  return body + "\n\n" + (cn ? "校验码：" : "Checksum: ") + await checksum(body);
}
export async function importText(text: string, catalog: D.Catalog, cn = false) {
  text = await decryptItinerary(text, cn);
  // Bound the whole plaintext document, including the optional checksum footer.
  if (text.length > limit || new TextEncoder().encode(text).length > limit)
    return { ...parse(text, catalog, cn), integrity: "missing" as const };
  const clean = text.replace(/\r\n/g, "\n").trimEnd();
  // A recognized footer is advisory even when its value or colon was deleted.
  // Do not pass a damaged checksum line to the strict itinerary parser.
  const footer = /\n(?:[ \t]*\n)*(?:Checksum|校验码)[ \t]*(?:[:：][ \t]*([^\n]*))?$/i.exec(clean);
  const body = footer ? clean.slice(0, footer.index) : clean;
  const result = parse(body, catalog, cn);
  let integrity: "valid" | "mismatch" | "invalid" | "missing" | "unavailable" = "missing";
  if (footer) {
    const code = (footer[1] ?? "").trim().toUpperCase();
    // Missing or malformed input cannot establish a digest mismatch.
    if (!code) integrity = "missing";
    else if (!/^[0-9A-HJKMNP-TV-Z]{8}$/.test(code)) integrity = "invalid";
    else {
      try {
        integrity = code === await checksum(body) ? "valid" : "mismatch";
      } catch {
        integrity = "unavailable";
      }
    }
  }
  return { ...result, integrity };
}
