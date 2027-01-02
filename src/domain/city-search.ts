import type { Clock } from "./types";
import { shareCode } from "../data/share-codes";

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\s'’]/g, "")
    .replaceAll("ł", "l");
const short = (s: string) => s.replace(/(?:区|市|县|省)$/, "");
// Only multi-city countries need a secondary grouping among core clocks.
const countries: Record<string, string> = {
  PPG: "US",
  HNL: "US",
  ANC: "US",
  LAX: "US",
  DEN: "US",
  CHI: "US",
  NYC: "US",
  SFO: "US",
  SEA: "US",
  BOS: "US",
  WAS: "US",
  HOU: "US",
  MIA: "US",
  PHX: "US",
  LAS: "US",
  YVR: "CA",
  YTO: "CA",
  YHZ: "CA",
  YYT: "CA",
  YMQ: "CA",
  YYC: "CA",
  SAO: "BR",
  FEN: "BR",
  RIO: "BR",
  AZO: "PT",
  LIS: "PT",
  KRK: "PL",
  WAW: "PL",
  MIL: "IT",
  ROM: "IT",
  JNB: "ZA",
  CPT: "ZA",
  DEL: "IN",
  BOM: "IN",
  PEK: "CN",
  SHA: "CN",
  CAN: "CN",
  SZX: "CN",
  CTU: "CN",
  CKG: "CN",
  TYO: "JP",
  OSA: "JP",
  PER: "AU",
  ADL: "AU",
  DRW: "AU",
  SYD: "AU",
  BNE: "AU",
  EUC: "AU",
  LDH: "AU",
  MEL: "AU",
  AKL: "NZ",
  CHT: "NZ",
};
const country = (c: Clock) => c.iso?.slice(0, 2) ?? countries[shareCode(c.id)];
export function cityIndex(
  available: Clock[],
  byId: ReadonlyMap<string, Clock>,
  cn: boolean,
  manual: string,
  browser: string,
  nearby: string[],
) {
  const local = byId.get(manual) || byId.get(browser);
  const preferred = local?.type === "city" ? country(local) : undefined;
  const collator = new Intl.Collator(cn ? "zh-CN" : "en", {
    sensitivity: "base",
  });
  const sorted = available
    .map((c) => {
      const code = shareCode(c.id),
        parent = c.parent ? byId.get(c.parent) : null;
      const near = nearby.indexOf(c.id);
      const major =
        !c.kind ||
        c.kind === "municipality" ||
        c.kind === "prefecture" ||
        !!c.artId?.startsWith("town-") ||
        !c.id.startsWith("loc-");
      const cc = country(c);
      const domestic = preferred && cc === preferred;
      const tier =
        near >= 0
          ? near
          : c.id === manual
            ? 5
            : c.id === browser
              ? 6
              : major && c.zone === local?.zone
                ? 7
                : major && domestic
                  ? 8
                  : domestic
                    ? 9
                    : major
                      ? 10
                      : 11;
      const names = [code, c.en, c.zh].map(fold);
      if (c.kind && c.iso?.startsWith("CN-"))
        names.push(fold(short(c.zh)), fold(c.en.split(" ")[0]!));
      const aliases = c.alias ? c.alias.split("|").map(fold) : [];
      const context = [
        c.region,
        c.regionZh,
        c.iso,
        c.zone,
        c.landmark,
        c.landmarkZh,
        parent?.en,
        parent?.zh,
        parent && short(parent.zh) + c.zh,
        parent && parent.en + c.en,
        c.regionZh && short(c.regionZh) + c.zh,
        c.region && c.region + c.en,
        cc === "CN" ? "China|中国" : cc === "PL" ? "Poland|Polska|波兰" : cc === "IN" ? "India|भारत|印度" : "",
      ]
        .filter(Boolean)
        .join("|");
      return {
        c,
        tier,
        code,
        names,
        aliases,
        context: fold(context),
        label: cn ? c.zh : c.en,
        rank: c.id.startsWith("loc-") ? 1 : 0,
      };
    })
    .sort(
      (a, b) =>
        a.tier - b.tier ||
        a.rank - b.rank ||
        collator.compare(a.label, b.label) ||
        a.code.localeCompare(b.code),
    );
  // Bucket instead of sorting per keypress. Ties retain the cached context order.
  return (query: string) => {
    const q = fold(query);
    if (!q) return sorted.map((r) => r.c);
    const buckets: Clock[][] = [[], [], [], [], []];
    for (const { c, names, aliases, context } of sorted) {
      const n = names.includes(q)
        ? 0
        : names.some((s) => s.startsWith(q))
          ? 1
          : aliases.includes(q)
            ? 2
            : names.some((s) => s.includes(q)) ||
                aliases.some((s) => s.includes(q))
              ? 3
              : context.includes(q)
                ? 4
                : -1;
      if (n >= 0) buckets[n]!.push(c);
    }
    return buckets.flat();
  };
}
