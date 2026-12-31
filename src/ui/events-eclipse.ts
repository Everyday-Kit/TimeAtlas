import { t } from "./dom";
import { el } from "./elements";
import type { EventRow, Contact } from "../domain/events";
import type { Site } from "../domain/types";
export function solarName(kind: string) {
  return kind === "total"
    ? t("Total Solar Eclipse", "日全食")
    : kind === "annular"
      ? t("Annular Solar Eclipse", "日环食")
      : kind === "hybrid"
        ? t("Hybrid Solar Eclipse", "全环食")
        : t("Partial Solar Eclipse", "日偏食");
}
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
  const year = new Date(e.peak).getUTCFullYear();
  const path = e.type === "solar" && year >= 2023 && year <= 2028;
  if (e.type === "solar") {
    p(
      t(
        "Always use a certified solar viewer (ISO 12312-2). Never look through unfiltered optics or use this estimate to remove protection.",
        "全程使用符合 ISO 12312-2 的日食观测镜。严禁通过未装专用滤镜的光学设备观日，切勿依此预测摘下防护。",
      ),
    );
    if (v.status === "uncertain")
      p(
        t(
          "Too close to a model limit to classify locally.",
          "接近模型边界，无法可靠判定当地食象。",
        ),
      );
    if (v.peak !== undefined) {
      p(
        t("Local Geometry", "当地几何食象") +
          " · " +
          solarName(v.kind!) +
          " · " +
          t("Magnitude", "食分") +
          " ≈ " +
          v.magnitude!.toFixed(2),
      );
      p(t("Local Maximum", "当地食甚") + " · " + stamp(v.peak));
      const contacts = v.contacts!.filter((c) => c.name.startsWith("C"));
      p(
        "C1–C4 · " +
          Math.round((contacts.at(-1)!.at - contacts[0]!.at) / 60000) +
          t("m", "分"),
      );
      if (v.central)
        p(
          t("Central Phase", "中心食阶段") +
            " ≈ " +
            Math.round(v.central / 10000) * 10 +
            t("s", "秒"),
        );
    }
    if (path)
      p(
        t(
          "GSFC model at sea level. Narrow segments can be smaller than a pixel. Use local estimates away from the limits.",
          "按 GSFC 海平面模型计算。狭窄食带可能小于一个像素，边界附近请勿据图判断。",
        ),
      );
    else
      p(
        t(
          "Verified paths cover 2023–2028 only.",
          "仅提供 2023–2028 年已验证的全球路径。",
        ),
      );
  }
  p(status[v.status]);
  if (v.altitude !== undefined)
    p(
      t("Altitude at Maximum", "食甚高度") +
        " " +
        v.altitude.toFixed(1) +
        "° · " +
        (v.altitude >= 0
          ? t("Above", "在地平线上方")
          : t("Below", "在地平线下方")),
    );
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
  }
  if (e.type === "lunar" || path) {
    import("./events-map")
      .then((m) => {
        if (!controller.signal.aborted) dispose = m.eclipseMap(panel, e, site);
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
