import { cities } from "./cities";
import { shareCode } from "./share-codes";
import type { City, Clock } from "../domain/types";
import { parseShareEnvelope } from "../domain/share-envelope";
type Country = "cn" | "pl" | "in";
type Row = [
  string,
  number,
  string,
  number,
  string,
  string,
  number,
  number,
  string?,
  string?,
];
interface Shard {
  art: Record<string, [string, string?, string?]>;
  areas: [string, string, string][];
  kinds: string[];
  rows: Row[];
}
const templates = new Map(cities.map((c) => [c.id, c]));
const core = new Map(cities.map((c) => [shareCode(c.id), c]));
export const calendarSource = new Map<string, string>();
const tasks = new Map<Country, Promise<City[]>>();
const ready = new Map<Country, City[]>();
// The lookup table belongs to this release. Never infer a calendar from a
// namespace, which remains fixed if the location changes jurisdiction.
export function unpack(country: Country, { areas, kinds, rows, art }: Shard) {
  const base = country === "cn" ? "guangzhou" : country === "pl" ? "warsaw" : "new-delhi";
  const result: City[] = [],
    codes = new Map(core);
  for (const [
    code,
    area,
    parent,
    k,
    zh,
    en,
    lat,
    lon,
    alias,
    override,
  ] of rows) {
    const [iso, region, regionZh] = areas[area]!;
    const kind = kinds[k]!;
    const template = templates.get(override ?? base)!;
    const [artId, subject, subjectZh] = art[code] ?? art[iso]!;
    const inherited = core.get(parent) ?? core.get(artId);
    const id = "loc-" + country + "-" + code.replace(".", "-");
    const old = core.get(code);
    const c: City = old ?? {
      id,
      type: "city",
      en,
      zh: zh || en,
      zone: template.zone,
      standard: template.standard,
      lat: lat / 10000,
      lon: lon / 10000,
      bundle: inherited?.bundle ?? "regional",
      artId: inherited?.id ?? artId,
      landmark: inherited?.landmark ?? subject ?? region,
      landmarkZh: inherited?.landmarkZh ?? subjectZh ?? regionZh,
    };
    Object.assign(c, {
      iso,
      region,
      regionZh,
      kind,
      parent: codes.get(parent)?.id,
      alias: [
        alias,
        old && en !== old.en ? en : "",
        old && zh !== old.zh ? zh : "",
      ]
        .filter(Boolean)
        .join("|"),
    });
    if (!old) {
      if (
        !kind ||
        !en ||
        !Number.isFinite(c.lat + c.lon) ||
        codes.has(code) ||
        (parent && !codes.has(parent))
      )
        throw Error("Invalid city shard");
      codes.set(code, c);
      result.push(c);
      // Only Maharashtra already has a reviewed regional calendar for these cities.
      // Other Indian states must not silently inherit Delhi holidays.
      calendarSource.set(id, country === "in" ? (iso === "IN-MH" ? "mumbai" : id) : template.id);
    }
  }
  return result;
}
function load(key: Country) {
  let job = tasks.get(key);
  if (!job) {
    job = fetch("./cities/" + key + ".json?v=" + import.meta.env.VITE_VERSION)
      .then(async (r) => {
        if (!r.ok) throw Error("City data unavailable");
        const shard = await r.json();
        if (
          import.meta.env.PROD &&
          shard.version !== import.meta.env.VITE_VERSION
        )
          throw Error("Stale city data");
        const list = unpack(key, shard);
        ready.set(key, list);
        return list;
      })
      .catch((e) => {
        tasks.delete(key);
        throw e;
      });
    tasks.set(key, job);
  }
  return job;
}
export function attachCatalogue(list: City[], map: Map<string, Clock>) {
  function attach() {
    for (const group of ready.values()) {
      if (group.length && map.has(group[0]!.id)) continue;
      for (const city of group) {
        list.push(city);
        map.set(city.id, city);
      }
    }
  }
  attach();
  return async () => {
    // A failed request may finish first. Publish all healthy rows before
    // the picker renders a partial result and offers retry.
    const results = await Promise.allSettled([load("cn"), load("pl"), load("in")]);
    attach();
    for (const result of results)
      if (result.status === "rejected") throw result.reason;
  };
}
// A stored draft or linked clock must be resolved before session validation.
// All other launches stay synchronous. QR binary IDs only reference the core.
export function requiredCatalogue() {
  let saved = "";
  try {
    saved = localStorage.getItem("dwk-time-atlas-v1") ?? "";
  } catch {}
  const params = new URLSearchParams(location.search),
    data = saved + (params.get("atlas") ?? "");
  // Invalid envelopes must not interrupt startup; session validation reports them.
  const codes = parseShareEnvelope(params.get("s") ?? "")?.codes ?? [];
  const needed: Promise<City[]>[] = [];
  if (/"loc-cn-/.test(data) || codes.some((c) => /^CN|^[A-Z]{3}\./.test(c)))
    needed.push(load("cn"));
  if (/"loc-pl-/.test(data) || codes.some((c) => /^PL\d/.test(c)))
    needed.push(load("pl"));
  if (/"loc-in-/.test(data) || codes.some((c) => /^IN[A-Z]{3}$/.test(c)))
    needed.push(load("in"));
  return needed.length ? Promise.all(needed) : null;
}
