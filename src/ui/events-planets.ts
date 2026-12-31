import { showers, skyContext } from "../domain/events-planets";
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
const body = (key: string) => t(key, names[key]!);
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
  city: Clock,
  stamp: (ms: number) => string,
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
  if (city.type !== "city") {
    p(
      t(
        "No geographic coordinates for local estimates.",
        "缺少地理坐标，无法估计当地观测条件。",
      ),
    );
    return;
  }
  const { altitude, radiant } = skyContext(city, e.peak);
  const sun = altitude("Sun"),
    degrees = (v: number) => Math.round(v) + "°";
  const twilight =
    sun >= 0
      ? t("Daylight", "白昼")
      : sun >= -6
        ? t("Civil Twilight", "民用晨昏")
        : sun >= -12
          ? t("Nautical Twilight", "航海晨昏")
          : sun >= -18
            ? t("Astronomical Twilight", "天文晨昏")
            : t("Dark Sky", "天文夜");
  if (e.type === "meteor") {
    const [, , , , , , ra, dec] = showers[e.subtype as Shower];
    p(t("Observing Sample · ", "观测样本 · ") + stamp(e.peak));
    p(
      t("Radiant Altitude", "辐射点高度") +
        " " +
        degrees(radiant(ra, dec)) +
        " · " +
        t("Moon", "月亮") +
        " " +
        degrees(altitude("Moon")) +
        " · " +
        t("Illuminated", "照明比例") +
        " " +
        Math.round(
          100 * Astronomy.Illumination("Moon", new Date(e.peak)).phase_fraction,
        ) +
        "%",
    );
  } else
    p(
      e.subtype
        .split("-")
        .map((b) => body(b) + " " + degrees(altitude(b)))
        .join(" · "),
    );
  p(t("Solar Altitude", "太阳高度") + " " + degrees(sun) + " · " + twilight);
  p(t("Geometric estimates at sea level.", "按海平面几何高度估算。"));
}
