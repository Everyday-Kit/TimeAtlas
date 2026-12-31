import { t } from "./dom";
import { el } from "./elements";
import type { EventRow, Contact } from "../domain/events";
import type { Site } from "../domain/types";
export function eclipseDetails(
  root: HTMLElement,
  e: EventRow,
  stamp: (ms: number) => string,
  site?: Site,
) {
  const v = e.local!;
  const status = {
    visible: t("Above Throughout", "全程在地平线上方"),
    part: t("Partly Above", "部分时段在地平线上方"),
    below: t("Below Throughout", "全程在地平线下"),
    none: t("No Local Eclipse", "当地无食"),
    uncertain: t("Near the Boundary", "接近边界"),
    unsupported: t("No Geographic Coordinates", "无地理坐标"),
  };
  const p = (text: string) => root.append(el("p", text));
  function times(contacts: Contact[] = []) {
    for (const c of contacts) {
      const name =
        c.name === "rise"
          ? t("Rise", "升起")
          : c.name === "set"
            ? t("Set", "落下")
            : c.name;
      p(name + " · " + stamp(c.at));
    }
  }
  p(status[v.status]);
  if (v.altitude !== undefined)
    p(t("Altitude at Maximum", "食甚高度") + " " + v.altitude.toFixed(1) + "°");
  times(v.contacts);
  p(
    t(
      "Geometric center above 0° at sea level. Refraction, weather, elevation and terrain are excluded.",
      "按海平面上天体中心的几何高度大于 0° 判断，不含折射、天气、海拔和地形。",
    ),
  );
  const panel = el("div");
  root.append(panel);
  const controller = new AbortController();
  let dispose: (() => void) | undefined;
  if (e.type === "lunar") {
    const magnitude =
      e.subtype === "penumbral"
        ? t("Penumbral Magnitude", "半影食分")
        : t("Umbral Magnitude", "本影食分");
    p(magnitude + " ≈ " + e.magnitude!.toFixed(3));
    for (const [i, c] of e
      .contacts!.slice(0, e.contacts!.length / 2)
      .entries()) {
      const end = e.contacts!.at(-1 - i)!;
      p(
        c.name +
          "–" +
          end.name +
          " · " +
          Math.round((end.at - c.at) / 60000) +
          t("m", "分"),
      );
    }
    times(e.contacts);
    import("./events-map")
      .then((m) => {
        if (!controller.signal.aborted) dispose = m.lunarMap(panel, e, site);
      })
      .catch(() => {
        panel.textContent = t("Map unavailable.", "地图暂不可用。");
      });
  }
  return () => {
    controller.abort();
    dispose?.();
  };
}
