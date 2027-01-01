import { showers } from "../domain/events-planets";
import { fromWall } from "../domain/engine";
import { event, type EventRow } from "../domain/events";
import type { Clock } from "../domain/types";
import { el } from "./elements";
import { t } from "./dom";

const names: Record<string, string> = {
  Venus: "金星",
  Mercury: "水星",
  Mars: "火星",
  Jupiter: "木星",
  Saturn: "土星",
  Uranus: "天王星",
  Neptune: "海王星",
};
export const body = (key: string) => t(key, names[key]!);
type Shower = keyof typeof showers;
export function planetTitle(e: EventRow) {
  const b = body(e.subtype);
  switch (e.type) {
    case "opposition":
      return b + t(" at Opposition", "冲日");
    case "elongation":
      return (
        b +
        (e.east
          ? t(" · Greatest Eastern Elongation", "东大距")
          : t(" · Greatest Western Elongation", "西大距"))
      );
    case "conjunction":
      return t("Venus–Jupiter Close Approach", "金木近合");
    case "meteor":
      return {
        QUA: t("Quadrantids", "象限仪座流星雨"),
        PER: t("Perseids", "英仙座流星雨"),
        GEM: t("Geminids", "双子座流星雨"),
      }[e.subtype as Shower];
  }
}
// The sort key is a local observing sample. Never display it as a peak.
export function typical(year: number, city: Clock) {
  const rows: EventRow[] = [];
  for (const [name, [month, day]] of Object.entries(showers)) {
    for (const hour of [2, 3, 1, 0, 4, 12]) {
      const at = fromWall({ year, month, day, hour, minute: 0 }, city, true)[0];
      if (at === undefined) continue;
      const e = event("meteor", name, at);
      e.precision = "day";
      e.source = "IMO 2027 · " + e.source;
      rows.push(e);
      break;
    }
  }
  return rows;
}
export function context(
  root: HTMLElement,
  e: EventRow,

) {
  const p = (s: string) => root.append(el("p", s));
  if (e.type === "meteor") {
    const [, , sm, sd, em, ed] = showers[e.subtype as Shower];
    p(
      t("Typical activity (month/day)", "典型活跃期（月/日）") +
        " · " +
        sm +
        "/" +
        sd +
        " – " +
        em +
        "/" +
        ed,
    );
    p(
      t(
        "Typical peak date only. The sample uses the peak radiant without daily drift. No weather, skyglow or meteor counts are predicted.",
        "仅列典型高峰日期。观测样本采用高峰辐射点，不计逐日漂移，不预测天气、光污染或流星数量。",
      ),
    );
  } else {
    if (e.type === "conjunction")
      p(
        t(
          "Closest geocentric approach within 3°. This alone does not imply naked-eye visibility.",
          "地心视角距不超过 3° 的局部极小值，不代表肉眼一定可见。",
        ),
      );
    if (e.angle)
      p(t("Angular Separation", "角距") + " ≈ " + e.angle.toFixed(2) + "°");
  }
}
